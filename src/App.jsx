import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { Analytics } from '@vercel/analytics/react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine
} from "recharts";
import {
  Sword, Shield, Crown, Flame, Map, Clock, BookOpen, BarChart2,
  ChevronDown, ChevronUp, Plus, Trash2, Download, Upload, LogOut,
  Star, Heart, Trophy, CheckCircle, Zap, Swords, Scroll, Activity,
  Volume2, VolumeX, Snowflake, Wind, Award, Target, Castle, Moon
} from "lucide-react";

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════
const TIER1_DATE = new Date("2026-08-10T00:00:00");
const TIER2_DATE = new Date("2026-12-10T00:00:00");

const RANKS = [
  { min: 0,     label: "Page at Casterly Rock",            icon: "⚔️",  next: 500 },
  { min: 500,   label: "Sworn Sword to Winterfell",        icon: "🐺",  next: 1500 },
  { min: 1500,  label: "Captain of the Gold Cloaks",       icon: "🛡️",  next: 3000 },
  { min: 3000,  label: "Commander of the Night's Watch",   icon: "🌑",  next: 5000 },
  { min: 5000,  label: "Lord Paramount of the Stormlands", icon: "⛈️",  next: 10000 },
  { min: 10000, label: "The King Beyond the Wall",         icon: "❄️",  next: 15000 },
  { min: 15000, label: "Protector of the Realm",           icon: "🔱",  next: null },
];

const GOT_QUOTES = [
  { char: "Jon Snow",     quote: "The Long Night is coming, but your preparation is strong." },
  { char: "Tyrion",       quote: "I drink and I know things — and what I know is: you will pass." },
  { char: "Daenerys",     quote: "I will take what is mine — with fire and blood and marks above 150." },
  { char: "Ned Stark",    quote: "Winter is coming. Study now, or regret later." },
  { char: "Cersei",       quote: "When you play the game of thrones, you win or you miss cutoffs." },
  { char: "Arya",         quote: "Not today — not today will I skip revision." },
  { char: "Bran",         quote: "I am the Three-Eyed Raven. I have seen your success." },
  { char: "Sansa",        quote: "The Starks still endure — and so shall your streak." },
];

const INITIAL_SYLLABUS = [
  {
    id: "quant", name: "The Iron Islands", lord: "Lord Bhutesh's Quant",
    icon: "⚓", color: "#dc2626", bgColor: "#1a0505",
    topics: ["Number System","Percentages","Ratio & Proportion","Averages","SI / CI","Profit & Loss","Time & Work","TSD","Algebra","Geometry","Mensuration","Trigonometry","Statistics & DI"]
      .map((t,i) => ({ id:`q${i}`, name:t, done:false, completedAt:null }))
  },
  {
    id: "reasoning", name: "King's Landing", lord: "Lord Kamal's Reasoning",
    icon: "🏰", color: "#d97706", bgColor: "#1a1000",
    topics: ["Analogies","Coding-Decoding","Number Series","Blood Relations","Syllogism","Venn Diagrams","Directions","Non-Verbal","Missing Numbers"]
      .map((t,i) => ({ id:`r${i}`, name:t, done:false, completedAt:null }))
  },
  {
    id: "english", name: "The Reach", lord: "Maester Aman's English",
    icon: "📜", color: "#16a34a", bgColor: "#051a0a",
    topics: ["Grammar Rules","Synonyms & Antonyms","Idioms & Phrases","One Word Substitution","Fill in Blanks","Cloze Test","Reading Comprehension","Active/Passive Voice","Direct/Indirect Speech"]
      .map((t,i) => ({ id:`e${i}`, name:t, done:false, completedAt:null }))
  },
  {
    id: "gk", name: "The North", lord: "Warden Parmar's GK",
    icon: "🐺", color: "#3b82f6", bgColor: "#050a1a",
    topics: ["Ancient & Medieval History","Modern History","Indian Geography","World Geography","Polity & Constitution","Economy","Physics & Chemistry","Biology","Current Affairs","Static GK"]
      .map((t,i) => ({ id:`g${i}`, name:t, done:false, completedAt:null }))
  },
  {
    id: "computer", name: "The Citadel", lord: "Computer Knowledge",
    icon: "🗼", color: "#8b5cf6", bgColor: "#0a051a",
    topics: ["CPU Basics","RAM & ROM","MS Office (Excel/Word)","Internet & Email","Cyber Security"]
      .map((t,i) => ({ id:`c${i}`, name:t, done:false, completedAt:null }))
  }
];

const DEFAULT_STATE = {
  renown:0, willpower:100, streak:0,
  lastLogin:null, lastTier1Mock:null, lastTier2Mock:null,
  highScoreTier1:0, highScoreTier2:0,
  historyLog:[], inventory:[],
  syllabus: INITIAL_SYLLABUS,
  dailyBounties:[], bountyDate:null, completedBounties:[],
  pomodoroSessions:0, revisedLog:{}, azorAhaiClaimed:false,
};

// ═══════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════
const saveKey = u => `${u}_cgl_ultimate`;
const today = () => new Date().toDateString();
const isSunday = () => new Date().getDay() === 0;

const loadState = (user) => {
  try {
    const raw = localStorage.getItem(saveKey(user));
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_STATE), ...parsed };
  } catch { return structuredClone(DEFAULT_STATE); }
};

const getRank = (xp) => RANKS.reduce((acc, r) => xp >= r.min ? r : acc, RANKS[0]);

const getNextRank = (xp) => RANKS.find(r => xp < r.min) || null;

const fmtTime = s => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

const countdown = (target) => {
  const diff = Math.max(0, target - new Date());
  return {
    d: Math.floor(diff/86400000),
    h: Math.floor((diff%86400000)/3600000),
    m: Math.floor((diff%3600000)/60000),
    s: Math.floor((diff%60000)/1000),
  };
};

// ═══════════════════════════════════════════════════════════════════════════
// WEB AUDIO API
// ═══════════════════════════════════════════════════════════════════════════
const audioCtx = { current: null };

const getCtx = () => {
  if (!audioCtx.current) {
    try { audioCtx.current = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
  }
  return audioCtx.current;
};

const playSwordStrike = () => {
  const ctx = getCtx(); if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain); gain.connect(ctx.destination);
  osc.frequency.setValueAtTime(1200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.15);
  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  osc.type = "sawtooth";
  osc.start(); osc.stop(ctx.currentTime + 0.3);
  // Metal ring overtone
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.connect(gain2); gain2.connect(ctx.destination);
  osc2.frequency.setValueAtTime(3000, ctx.currentTime);
  osc2.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.1);
  gain2.gain.setValueAtTime(0.15, ctx.currentTime);
  gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
  osc2.type = "square";
  osc2.start(); osc2.stop(ctx.currentTime + 0.2);
};

const playDamageThud = () => {
  const ctx = getCtx(); if (!ctx) return;
  const bufferSize = ctx.sampleRate * 0.5;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random()*2-1) * Math.pow(1 - i/bufferSize, 3);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 120;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(1.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
  source.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  source.start(); source.stop(ctx.currentTime + 0.5);
};

const playAchievementChime = () => {
  const ctx = getCtx(); if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.value = freq;
    osc.type = "sine";
    const t = ctx.currentTime + i * 0.12;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.start(t); osc.stop(t + 0.6);
  });
};

// ═══════════════════════════════════════════════════════════════════════════
// CANVAS CONFETTI (inline lightweight)
// ═══════════════════════════════════════════════════════════════════════════
const fireConfetti = (opts = {}) => {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const colors = opts.colors || ["#fbbf24","#dc2626","#d97706","#f59e0b","#ef4444","#fcd34d","#fff"];
  const count = opts.count || 80;
  const particles = Array.from({length:count}, () => ({
    x: opts.x ? opts.x * canvas.width : Math.random() * canvas.width,
    y: opts.y ? opts.y * canvas.height : -10,
    vx: (Math.random()-0.5) * (opts.spread || 8),
    vy: Math.random() * 4 + 2,
    rot: Math.random() * 360,
    vrot: (Math.random()-0.5) * 10,
    color: colors[Math.floor(Math.random()*colors.length)],
    w: Math.random()*8+4, h: Math.random()*5+3,
    alpha: 1,
  }));
  let frame;
  const tick = () => {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    let alive = false;
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vrot; p.alpha -= 0.012;
      if (p.alpha > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot * Math.PI/180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
        ctx.restore();
      }
    });
    if (alive) frame = requestAnimationFrame(tick);
    else { canvas.remove(); cancelAnimationFrame(frame); }
  };
  frame = requestAnimationFrame(tick);
};

// ═══════════════════════════════════════════════════════════════════════════
// PARTICLE WEATHER SYSTEM
// ═══════════════════════════════════════════════════════════════════════════
function WeatherParticles({ hp }) {
  const isEmbers = hp > 50;
  const count = 30;
  const particles = useMemo(() => Array.from({length: count}, (_,i) => ({
    id: i,
    x: Math.random() * 100,
    duration: isEmbers ? Math.random()*8+6 : Math.random()*4+3,
    delay: Math.random()*5,
    size: Math.random()*4+2,
    drift: (Math.random()-0.5)*30,
  })), [isEmbers]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {particles.map(p => (
        <motion.div
          key={`${p.id}-${isEmbers}`}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`,
            width: p.size, height: p.size,
            background: isEmbers
              ? `radial-gradient(circle, #fbbf24, #f97316, transparent)`
              : `radial-gradient(circle, #e0f2fe, #bae6fd, transparent)`,
            filter: isEmbers ? "blur(1px)" : "blur(0.5px)",
          }}
          animate={isEmbers ? {
            y: [window.innerHeight + 20, -20],
            x: [`${p.x}%`, `${p.x + p.drift}%`],
            opacity: [0, 0.7, 0.5, 0],
            scale: [0.5, 1, 0.7],
          } : {
            y: [-10, window.innerHeight + 10],
            x: [`${p.x}%`, `${p.x + p.drift * 0.5}%`],
            opacity: [0, 0.8, 0.6, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: isEmbers ? "easeOut" : "linear",
          }}
        />
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ACHIEVEMENT TOAST
// ═══════════════════════════════════════════════════════════════════════════
function AchievementToast({ toasts, onDismiss }) {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id}
            initial={{ x: 120, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 120, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #0f0a00, #1a0f05)",
              border: "1px solid #d97706",
              boxShadow: "0 0 24px #d9770640, 0 8px 32px #00000080",
              minWidth: 280,
            }}
            onClick={() => onDismiss(t.id)}
          >
            <div className="text-3xl shrink-0">{t.icon}</div>
            <div>
              <div className="text-xs text-amber-600 font-bold tracking-widest uppercase" style={{fontFamily:"'Cinzel',serif"}}>
                {t.type}
              </div>
              <div className="text-sm text-amber-200" style={{fontFamily:"'Cinzel',serif"}}>{t.title}</div>
              {t.sub && <div className="text-xs text-gray-500 mt-0.5">{t.sub}</div>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════
export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem("cgl_active_user") || null);
  const [nameInput, setNameInput] = useState("");
  const [state, setState] = useState(null);
  const [tab, setTab] = useState("command");
  const [toasts, setToasts] = useState([]);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [celebration, setCelebration] = useState(false);
  const prevRankRef = useRef(null);

  const addToast = useCallback((icon, type, title, sub) => {
    const id = Date.now() + Math.random();
    setToasts(p => [...p, {id, icon, type, title, sub}]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 5000);
    if (audioEnabled) playAchievementChime();
  }, [audioEnabled]);

  const dismissToast = useCallback(id => setToasts(p => p.filter(t => t.id !== id)), []);

  useEffect(() => {
    if (user) {
      localStorage.setItem("cgl_active_user", user);
      setState(loadState(user));
    }
  }, [user]);

  useEffect(() => {
    if (user && state) {
      localStorage.setItem(saveKey(user), JSON.stringify(state));
      // Rank-up detection
      const rank = getRank(state.renown);
      if (prevRankRef.current && prevRankRef.current !== rank.label) {
        addToast(rank.icon, "RANK ASCENSION", rank.label, `You have ascended, ${user}!`);
        fireConfetti({ count: 120, spread: 12 });
      }
      prevRankRef.current = rank.label;
    }
  }, [user, state]);

  const patch = useCallback((up) => {
    setState(prev => {
      const next = typeof up === "function" ? up(prev) : {...prev, ...up};
      if (next.willpower > 100) next.willpower = 100;
      if (next.willpower < 0) next.willpower = 0;
      return next;
    });
  }, []);

  const addXP = useCallback((amount, label) => {
    setState(prev => {
      const hasBlade = (prev.inventory||[]).includes("valyrian_blade");
      const bonus = hasBlade ? Math.floor(amount * 0.1) : 0;
      const total = amount + bonus;
      const newRenown = prev.renown + total;
      const entry = { date: new Date().toISOString(), label: label + (bonus ? ` (+${bonus} steel bonus)` : ""), xp: total };
      return { ...prev, renown: newRenown, historyLog: [entry, ...(prev.historyLog||[])].slice(0,200) };
    });
  }, []);

  const addHP = useCallback((amount) => {
    setState(prev => ({...prev, willpower: Math.min(100, Math.max(0, prev.willpower + amount))}));
  }, []);

  const playSound = useCallback((fn) => { if (audioEnabled) fn(); }, [audioEnabled]);

  if (!user) return <LoginScreen onLogin={setUser} nameInput={nameInput} setNameInput={setNameInput} />;
  if (!state) return <div className="min-h-screen bg-black flex items-center justify-center text-amber-400">Loading…</div>;

  return (
    <div className="min-h-screen relative" style={{background:"#050508", fontFamily:"'Georgia',serif"}}>
      <GlobalStyles />
      <WeatherParticles hp={state.willpower} />
      <AchievementToast toasts={toasts} onDismiss={dismissToast} />
      {celebration && <AzorAhaiOverlay onClose={() => setCelebration(false)} />}

      <MainDash
        user={user} state={state} patch={patch} addXP={addXP} addHP={addHP}
        tab={tab} setTab={setTab}
        audioEnabled={audioEnabled} setAudioEnabled={setAudioEnabled}
        addToast={addToast} playSound={playSound}
        setCelebration={setCelebration}
        onSwitchUser={() => { setUser(null); setState(null); }}
      />
      <Analytics />
    </div>
  );
}

function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;900&family=Cinzel+Decorative:wght@400;700&family=IM+Fell+English:ital@0;1&display=swap');
      .cinzel{font-family:'Cinzel',serif}
      .cinzel-dec{font-family:'Cinzel Decorative',serif}
      .fell{font-family:'IM Fell English',serif}
      @keyframes shimmer{0%{transform:translateX(-200%)}100%{transform:translateX(200%)}}
      @keyframes flicker{0%,100%{opacity:1}45%{opacity:.85}55%{opacity:.9}}
      @keyframes glow-pulse{0%,100%{box-shadow:0 0 8px #92400e60}50%{box-shadow:0 0 24px #d97706,0 0 48px #d9770630}}
      @keyframes azor{0%{transform:scale(0) rotate(-15deg);opacity:0}60%{transform:scale(1.1) rotate(3deg);opacity:1}100%{transform:scale(1) rotate(0deg);opacity:1}}
      @keyframes enemy-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
      .glow-btn:hover{box-shadow:0 0 20px #92400e60!important}
      .tab-active{background:linear-gradient(135deg,#7f1d1d18,#92400e18)!important;border-bottom:2px solid #d97706!important}
      ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0a0a0f}::-webkit-scrollbar-thumb{background:#7f1d1d;border-radius:2px}
      input[type=number],input[type=text]{background:#0f0f18;color:#fde68a;border:1px solid #374151;border-radius:8px;padding:6px 12px;outline:none;width:100%;font-family:'Georgia',serif}
      input[type=number]:focus,input[type=text]:focus{border-color:#d97706}
    `}</style>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// LOGIN SCREEN
// ═══════════════════════════════════════════════════════════════════════════
function LoginScreen({ onLogin, nameInput, setNameInput }) {
  const [loading, setLoading] = useState(false);

  const handleLogin = () => {
    if (!nameInput.trim()) return;
    setLoading(true);
    setTimeout(() => onLogin(nameInput.trim()), 600);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{background:"radial-gradient(ellipse at 50% 40%, #1a0500 0%, #0a0008 50%, #000 100%)"}}>
      <GlobalStyles />
      {/* Animated rune border */}
      <div className="absolute inset-0 opacity-10" style={{backgroundImage:`url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23d97706' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`}} />

      <motion.div
        initial={{opacity:0, scale:0.85, y:30}}
        animate={{opacity:1, scale:1, y:0}}
        transition={{duration:0.8, ease:"easeOut"}}
        className="relative z-10 text-center px-8 py-14 rounded-2xl mx-4"
        style={{
          background:"linear-gradient(145deg, #0f0a00ee, #100510ee)",
          border:"1px solid #d9770640",
          boxShadow:"0 0 80px #92400e30, inset 0 0 40px #d9770608",
          maxWidth:440, width:"100%"
        }}
      >
        <motion.div
          animate={{y:[0,-8,0], filter:["drop-shadow(0 0 8px #d97706)","drop-shadow(0 0 24px #dc2626)","drop-shadow(0 0 8px #d97706)"]}}
          transition={{duration:3, repeat:Infinity, ease:"easeInOut"}}
          className="text-7xl mb-5"
        >⚔️</motion.div>

        <h1 className="cinzel-dec text-3xl font-black mb-1" style={{color:"#fbbf24", textShadow:"0 0 20px #d97706"}}>
          THE IRON THRONE
        </h1>
        <p className="cinzel text-amber-700 text-sm mb-1 tracking-widest">SSC CGL 2026</p>
        <p className="fell italic text-gray-600 text-sm mb-8">Fire & Blood · Knowledge is Power</p>

        <div className="h-px mb-8" style={{background:"linear-gradient(90deg, transparent, #92400e, #d97706, #92400e, transparent)"}} />

        <p className="cinzel text-gray-300 text-sm mb-4 tracking-wide">Who claims the Iron Throne?</p>

        <input
          value={nameInput}
          onChange={e => setNameInput(e.target.value)}
          onKeyDown={e => e.key==="Enter" && handleLogin()}
          placeholder="Enter your name, Claimant…"
          className="mb-4 text-center text-sm"
          style={{color:"#fbbf24", letterSpacing:"0.05em"}}
        />

        <motion.button
          whileHover={{scale:1.04}} whileTap={{scale:0.97}}
          onClick={handleLogin}
          disabled={!nameInput.trim() || loading}
          className="w-full py-3 rounded-xl cinzel font-bold text-sm tracking-widest disabled:opacity-40 glow-btn transition-all"
          style={{
            background:"linear-gradient(135deg, #7f1d1d, #991b1b, #7f1d1d)",
            color:"#fbbf24", border:"1px solid #dc262660",
            boxShadow:"0 0 12px #7f1d1d60"
          }}
        >
          {loading ? "🔥 Marching to the Throne…" : "🔥 Claim the Throne"}
        </motion.button>

        <p className="text-xs text-gray-700 mt-6 cinzel">Progress saved per name · Switch users anytime</p>
      </motion.div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// AZOR AHAI CELEBRATION
// ═══════════════════════════════════════════════════════════════════════════
function AzorAhaiOverlay({ onClose }) {
  useEffect(() => {
    fireConfetti({ count: 200, spread: 16, colors: ["#fbbf24","#dc2626","#f97316","#fcd34d","#fff"] });
    setTimeout(onClose, 8000);
  }, []);
  return (
    <motion.div
      initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{background:"radial-gradient(ellipse, #92400e50 0%, #dc262620 50%, transparent 80%)"}}
    >
      <motion.div
        style={{animation:"azor 0.8s ease-out both"}}
        className="text-center p-10 rounded-2xl mx-4"
        style2={{background:"linear-gradient(135deg, #1a0500, #1a0010)", border:"2px solid #d97706", boxShadow:"0 0 60px #d97706, 0 0 120px #dc262640"}}
      >
        <div className="text-8xl mb-4" style={{animation:"flicker 1.2s infinite"}}>🔥</div>
        <div className="cinzel-dec text-4xl font-black mb-2" style={{color:"#fbbf24", textShadow:"0 0 30px #d97706"}}>AZOR AHAI</div>
        <div className="cinzel-dec text-2xl text-red-400 mb-3">REBORN IN FIRE</div>
        <div className="fell italic text-amber-300 text-lg mb-2">All Kingdoms Conquered!</div>
        <div className="cinzel text-amber-500 text-xl font-bold">+5,000 RENOWN AWARDED</div>
        <button onClick={onClose} className="mt-6 px-8 py-2 rounded-xl cinzel text-sm bg-amber-900 text-amber-200 hover:bg-amber-800">
          ⚔️ Accept Destiny
        </button>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN DASHBOARD SHELL
// ═══════════════════════════════════════════════════════════════════════════
function MainDash({ user, state, patch, addXP, addHP, tab, setTab, audioEnabled, setAudioEnabled, addToast, playSound, setCelebration, onSwitchUser }) {
  const rank = getRank(state.renown);
  const TABS = [
    {id:"command", label:"Command Center", icon:Crown},
    {id:"warmap",  label:"War Map",        icon:Map},
    {id:"timer",   label:"Night's Watch",  icon:Clock},
    {id:"archives",label:"Archives",       icon:BookOpen},
    {id:"whispers",label:"Whisperers",     icon:BarChart2},
  ];

  // Badge unlock watcher
  useEffect(() => {
    const inv = state.inventory || [];
    const newInv = [...inv];
    let changed = false;
    const check = (cond, id, icon, title, sub) => {
      if (cond && !inv.includes(id)) { newInv.push(id); addToast(icon, "ARMORY UNLOCK", title, sub); changed = true; }
    };
    check(state.streak > 10, "direwolf", "🐺", "Direwolf Companion", "Streak >10 — HP penalties halved");
    check(state.highScoreTier1 > 140, "valyrian_blade", "⚔️", "Valyrian Steel Blade", "T1 >140 — +10% XP on all deeds");
    check(state.highScoreTier2 > 300, "crown_conqueror", "👑", "Crown of the Conqueror", "T2 >300 — Supreme warrior");
    if (changed) patch({inventory: newInv});
  }, [state.streak, state.highScoreTier1, state.highScoreTier2]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {type:"application/json"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `${user}_iron_bank.json`; a.click();
  };
  const fileRef = useRef();
  const handleImport = e => {
    const file = e.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = ev => { try { patch(JSON.parse(ev.target.result)); } catch { alert("Invalid save!"); } };
    r.readAsText(file);
  };

  return (
    <div className="relative z-10 min-h-screen">
      {/* TOP NAV */}
      <div className="sticky top-0 z-40 border-b border-gray-800/60" style={{background:"#050508ee", backdropFilter:"blur(16px)"}}>
        <div className="max-w-7xl mx-auto px-3 py-2.5 flex items-center gap-3 justify-between">
          <div className="flex items-center gap-2.5">
            <motion.span className="text-2xl" animate={{rotate:[0,5,-5,0]}} transition={{duration:4,repeat:Infinity}}>{rank.icon}</motion.span>
            <div>
              <div className="cinzel text-amber-400 font-bold text-sm leading-none">{user}</div>
              <div className="cinzel text-xs text-amber-800 leading-none mt-0.5">{rank.label}</div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1"><Flame size={11} className="text-orange-400"/>{state.streak}d</span>
            <span className="flex items-center gap-1"><Heart size={11} className="text-red-500"/>{state.willpower}HP</span>
            <span className="flex items-center gap-1"><Star size={11} className="text-amber-500"/>{state.renown.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setAudioEnabled(p=>!p)} className="p-1.5 rounded text-gray-500 hover:text-amber-500 border border-gray-800 hover:border-amber-800 transition-colors">
              {audioEnabled ? <Volume2 size={13}/> : <VolumeX size={13}/>}
            </button>
            <label className="cursor-pointer px-2 py-1 rounded text-xs text-gray-500 border border-gray-800 hover:border-amber-800 transition-colors flex items-center gap-1">
              <Upload size={11}/><span className="hidden sm:inline">Import</span>
              <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport}/>
            </label>
            <button onClick={handleExport} className="px-2 py-1 rounded text-xs text-gray-500 border border-gray-800 hover:border-amber-800 transition-colors flex items-center gap-1">
              <Download size={11}/><span className="hidden sm:inline">Export</span>
            </button>
            <button onClick={onSwitchUser} className="px-2 py-1 rounded text-xs text-red-500 border border-red-900 hover:border-red-500 transition-colors flex items-center gap-1">
              <LogOut size={11}/><span className="hidden sm:inline">Switch</span>
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-3 flex overflow-x-auto scrollbar-hide">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs cinzel whitespace-nowrap transition-all border-b-2 border-transparent ${tab===t.id ? "tab-active text-amber-400" : "text-gray-600 hover:text-gray-300"}`}>
              <t.icon size={12}/><span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* PAGE CONTENT */}
      <div className="max-w-7xl mx-auto px-3 py-5">
        <AnimatePresence mode="wait">
          <motion.div key={tab}
            initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-10}}
            transition={{duration:0.22}}
          >
            {tab==="command"  && <CommandCenter state={state} patch={patch} addXP={addXP} addHP={addHP} user={user} addToast={addToast} playSound={playSound}/>}
            {tab==="warmap"   && <WarMap state={state} patch={patch} addXP={addXP} addToast={addToast} playSound={playSound} setCelebration={setCelebration}/>}
            {tab==="timer"    && <NightsWatch state={state} patch={patch} addXP={addXP} addHP={addHP} playSound={playSound}/>}
            {tab==="archives" && <CitadelArchives state={state} patch={patch} addXP={addXP}/>}
            {tab==="whispers" && <MasterWhisperers state={state} patch={patch} addXP={addXP} addHP={addHP} playSound={playSound} addToast={addToast}/>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMMAND CENTER
// ═══════════════════════════════════════════════════════════════════════════
function CommandCenter({ state, patch, addXP, addHP, user, addToast, playSound }) {
  const rank = getRank(state.renown);
  const nextRank = getNextRank(state.renown);
  const pct = nextRank ? Math.min(100, ((state.renown - rank.min) / (nextRank.min - rank.min)) * 100) : 100;
  const inv = state.inventory || [];

  const isLoggedToday = state.lastLogin === today();
  const bounties = state.bountyDate === today() ? (state.dailyBounties || []) : [];
  const completed = state.completedBounties || [];
  const [cdT1, setCdT1] = useState(countdown(TIER1_DATE));
  const [cdT2, setCdT2] = useState(countdown(TIER2_DATE));

  useEffect(() => {
    const t = setInterval(() => { setCdT1(countdown(TIER1_DATE)); setCdT2(countdown(TIER2_DATE)); }, 1000);
    return () => clearInterval(t);
  }, []);

  const handleSurvive = () => {
    if (isLoggedToday) return;
    const q = GOT_QUOTES[Math.floor(Math.random() * GOT_QUOTES.length)];
    const allUndone = (state.syllabus || []).flatMap(k => k.topics.filter(t => !t.done).map(t => ({kingdom:k.name,topic:t.name,id:t.id})));
    const bounties = allUndone.sort(() => Math.random()-.5).slice(0,2);
    patch({ lastLogin: today(), streak: state.streak + 1, dailyBounties: bounties, bountyDate: today(), completedBounties: [] });
    addXP(50, "Survived the Night");
    addHP(5);
    addToast("🌙", "MAESTER'S WORD", `${q.char}`, `"${q.quote}"`);
    playSound(playAchievementChime);
  };

  const handleBounty = (id) => {
    if (completed.includes(id)) return;
    patch({ completedBounties: [...completed, id] });
    addXP(200, "Small Council Bounty Claimed");
    fireConfetti({ count: 40, y: 0.5 });
  };

  const CountCard = ({ label, sub, cd, color }) => (
    <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} className="rounded-2xl p-4 border" style={{borderColor:`${color}40`, background:`${color}08`}}>
      <div className="flex items-center gap-2 mb-2">
        <Swords size={13} style={{color}}/>
        <span className="cinzel font-bold text-xs" style={{color}}>{label}</span>
      </div>
      <div className="text-xs text-gray-500 mb-3 fell italic">{sub}</div>
      <div className="flex gap-3">
        {[["d","Days"],["h","Hrs"],["m","Min"],["s","Sec"]].map(([k,l]) => (
          <div key={k} className="text-center">
            <div className="font-mono text-2xl font-black tabular-nums" style={{color}}>{String(cd[k]).padStart(2,"0")}</div>
            <div className="text-xs text-gray-600">{l}</div>
          </div>
        ))}
      </div>
    </motion.div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Profile */}
      <div className="space-y-4">
        <motion.div initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}}
          className="rounded-2xl p-5 border border-amber-900/30"
          style={{background:"linear-gradient(145deg,#0f0a00,#100508)"}}>
          <div className="text-center mb-5">
            <motion.div className="text-5xl mb-2" animate={{scale:[1,1.08,1]}} transition={{duration:2.5,repeat:Infinity}}
              style={{filter:"drop-shadow(0 0 16px #d97706)"}}>{rank.icon}</motion.div>
            <div className="cinzel-dec text-xl text-amber-400 font-bold leading-tight">{user}</div>
            <div className="cinzel text-xs text-amber-800 mt-1">{rank.label}</div>
            <div className="flex justify-center gap-3 mt-2 text-xs">
              <span className="flex items-center gap-1 text-orange-400"><Flame size={11}/>{state.streak} day streak</span>
            </div>
          </div>

          {/* HP */}
          <div className="mb-3">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500 flex items-center gap-1"><Heart size={10}/>Willpower</span>
              <span style={{color: state.willpower>60?"#22c55e":state.willpower>30?"#f59e0b":"#ef4444"}}>{state.willpower}/100</span>
            </div>
            <div className="h-2.5 rounded-full bg-gray-900 overflow-hidden">
              <motion.div className="h-full rounded-full" animate={{width:`${state.willpower}%`}} transition={{duration:0.7}}
                style={{background:state.willpower>60?"linear-gradient(90deg,#16a34a,#22c55e)":state.willpower>30?"linear-gradient(90deg,#b45309,#f59e0b)":"linear-gradient(90deg,#7f1d1d,#ef4444)"}}/>
            </div>
          </div>

          {/* XP */}
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-amber-600 flex items-center gap-1"><Star size={10}/>Renown</span>
              <span className="text-amber-400">{state.renown.toLocaleString()} XP</span>
            </div>
            <div className="h-3 rounded-full bg-gray-900 overflow-hidden relative">
              <motion.div className="h-full rounded-full relative" animate={{width:`${pct}%`}} transition={{duration:0.9}}
                style={{background:"linear-gradient(90deg,#78350f,#d97706,#fbbf24)"}}>
                <div className="absolute inset-0 overflow-hidden">
                  <div style={{position:"absolute",top:0,left:0,right:0,bottom:0,background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.3),transparent)",animation:"shimmer 2.5s infinite"}}/>
                </div>
              </motion.div>
            </div>
            {nextRank && <div className="text-xs text-gray-700 mt-1 cinzel">{Math.round(pct)}% → {nextRank.label}</div>}
          </div>

          <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}}
            onClick={handleSurvive} disabled={isLoggedToday}
            className="w-full py-2.5 rounded-xl cinzel text-sm font-bold glow-btn transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{background:isLoggedToday?"#1f1f1f":"linear-gradient(135deg,#7f1d1d,#991b1b)", color:"#fbbf24", border:"1px solid #dc262650"}}>
            {isLoggedToday ? "✓ Night Survived" : isSunday() ? "☮️ Day of Peace" : "🌙 Survive the Night"}
          </motion.button>
          {isSunday() && <p className="text-xs text-center text-blue-400 mt-1.5 fell italic">The King's Truce — No penalties today</p>}
        </motion.div>

        {/* Armory */}
        <motion.div initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}} transition={{delay:0.1}}
          className="rounded-2xl p-4 border border-gray-800" style={{background:"#080810"}}>
          <div className="cinzel text-amber-700 text-xs font-bold mb-3 flex items-center gap-2"><Shield size={12}/>THE ARMORY</div>
          <div className="space-y-2">
            {[
              {id:"direwolf",     icon:"🐺", label:"Direwolf Companion",   desc:"Streak >10 · HP penalties halved"},
              {id:"valyrian_blade",icon:"⚔️", label:"Valyrian Steel Blade", desc:"T1 >140 · +10% XP bonus"},
              {id:"crown_conqueror",icon:"👑",label:"Crown of Conqueror",   desc:"T2 >300 · Supreme warrior"},
            ].map(b => (
              <div key={b.id} className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${inv.includes(b.id)?"border-amber-700/60 bg-amber-900/10":"border-gray-800 bg-gray-900/20 opacity-40 grayscale"}`}>
                <span className="text-xl">{b.icon}</span>
                <div>
                  <div className="cinzel text-xs font-bold text-amber-400">{b.label}</div>
                  <div className="text-xs text-gray-600">{b.desc}</div>
                </div>
                {inv.includes(b.id) && <CheckCircle size={14} className="ml-auto text-amber-500 shrink-0"/>}
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right */}
      <div className="lg:col-span-2 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <CountCard label="Battle of the Trident" sub="Tier 1 Qualifier · Out of 200" cd={cdT1} color="#dc2626"/>
          <CountCard label="Siege of King's Landing" sub="Tier 2 Mains · Out of 390" cd={cdT2} color="#d97706"/>
        </div>

        {/* Bounties */}
        <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:0.1}}
          className="rounded-2xl p-4 border border-amber-900/30" style={{background:"linear-gradient(135deg,#1a1200,#0f0a00)"}}>
          <div className="flex items-center justify-between mb-3">
            <span className="cinzel text-amber-600 text-xs font-bold flex items-center gap-2"><Scroll size={12}/>SMALL COUNCIL BOUNTIES</span>
            <span className="text-xs text-gray-600">+200 XP each</span>
          </div>
          {bounties.length === 0 ? (
            <div className="text-center py-6 text-gray-700 fell italic text-sm">
              {isLoggedToday ? "No uncompleted topics. Conquer topics on the War Map." : "Survive the Night to reveal your bounties."}
            </div>
          ) : bounties.map(b => (
            <div key={b.id} className={`flex items-center justify-between p-3 rounded-xl border mb-2 ${completed.includes(b.id)?"border-green-900/40 bg-green-900/10":"border-gray-800 bg-gray-900/40"}`}>
              <div>
                <div className="text-sm text-amber-200">{b.topic}</div>
                <div className="text-xs text-gray-600">{b.kingdom}</div>
              </div>
              <button onClick={() => handleBounty(b.id)} disabled={completed.includes(b.id)}
                className={`px-3 py-1 rounded-lg cinzel text-xs transition-all ${completed.includes(b.id)?"bg-green-900 text-green-400":"bg-amber-900 text-amber-300 hover:bg-amber-800"}`}>
                {completed.includes(b.id) ? "✓ Claimed" : "Claim +200"}
              </button>
            </div>
          ))}
        </motion.div>

        {/* History */}
        <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:0.15}}
          className="rounded-2xl p-4 border border-gray-800" style={{background:"#080810"}}>
          <div className="cinzel text-gray-600 text-xs font-bold mb-3 flex items-center gap-2"><Activity size={12}/>MAESTER'S CHRONICLE</div>
          <div className="max-h-44 overflow-y-auto space-y-1">
            {(state.historyLog||[]).slice(0,25).map((l,i) => (
              <div key={i} className="flex justify-between text-xs px-2.5 py-1.5 rounded-lg" style={{background:"#0f0f18"}}>
                <span className="text-gray-500 truncate max-w-xs">{l.label}</span>
                <span className="text-amber-600 shrink-0 ml-2">+{l.xp}</span>
              </div>
            ))}
            {!(state.historyLog||[]).length && <div className="text-center text-gray-700 py-4 fell italic">No deeds recorded yet.</div>}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// WAR MAP
// ═══════════════════════════════════════════════════════════════════════════
function WarMap({ state, patch, addXP, addToast, playSound, setCelebration }) {
  const [open, setOpen] = useState(null);
  const [newT, setNewT] = useState({});
  const syl = state.syllabus || INITIAL_SYLLABUS;

  const total = syl.reduce((a,k)=>a+k.topics.length,0);
  const done  = syl.reduce((a,k)=>a+k.topics.filter(t=>t.done).length,0);

  const checkAzor = (ns) => {
    const t = ns.reduce((a,k)=>a+k.topics.length,0);
    const d = ns.reduce((a,k)=>a+k.topics.filter(t=>t.done).length,0);
    if (t===d && !state.azorAhaiClaimed) {
      addXP(5000,"⚔️ Azor Ahai — All Kingdoms Conquered!");
      patch({azorAhaiClaimed:true});
      setCelebration(true);
      fireConfetti({count:200,spread:18});
      playSound(playAchievementChime);
    }
  };

  const toggle = (kid, tid) => {
    const ns = syl.map(k => k.id!==kid?k:{...k, topics:k.topics.map(t => {
      if (t.id!==tid) return t;
      const nowDone = !t.done;
      if (nowDone) { addXP(100,`Conquered: ${t.name}`); playSound(playSwordStrike); fireConfetti({count:50,y:0.6}); }
      return {...t, done:nowDone, completedAt:nowDone?new Date().toISOString():null};
    })});
    patch({syllabus:ns});
    checkAzor(ns);
  };

  const addTopic = (kid) => {
    const name = (newT[kid]||"").trim(); if(!name) return;
    const ns = syl.map(k=>k.id!==kid?k:{...k,topics:[...k.topics,{id:`${kid}_${Date.now()}`,name,done:false,completedAt:null}]});
    patch({syllabus:ns});
    setNewT(p=>({...p,[kid]:""}));
  };

  const delTopic = (kid, tid) => {
    const ns = syl.map(k=>k.id!==kid?k:{...k,topics:k.topics.filter(t=>t.id!==tid)});
    patch({syllabus:ns});
  };

  const daysLeft = Math.max(0,Math.ceil((TIER1_DATE-new Date())/86400000));

  return (
    <div>
      {/* Banner */}
      <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}}
        className="rounded-2xl p-4 mb-4 border border-red-900/30" style={{background:"linear-gradient(135deg,#1a0500,#0f0a00)"}}>
        <div className="flex items-center justify-between mb-2">
          <span className="cinzel font-bold text-sm text-red-400">⚔️ CAMPAIGN PROGRESS</span>
          <span className="tabular-nums text-amber-400 text-sm">{done}/{total}</span>
        </div>
        <div className="h-3 rounded-full bg-gray-900 overflow-hidden">
          <motion.div className="h-full rounded-full" animate={{width:`${total?(done/total)*100:0}%`}} transition={{duration:0.8}}
            style={{background:"linear-gradient(90deg,#7f1d1d,#dc2626,#fbbf24)"}}/>
        </div>
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>{total?Math.round((done/total)*100):0}% Conquered</span>
          <span className="text-orange-600">{daysLeft}d until Tier 1</span>
        </div>
      </motion.div>

      <div className="space-y-2.5">
        {syl.map((k,ki) => {
          const kd=k.topics.filter(t=>t.done).length, kt=k.topics.length;
          const isOpen=open===k.id;
          return (
            <motion.div key={k.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:ki*.06}}
              className="rounded-2xl border overflow-hidden" style={{borderColor:`${k.color}40`,background:`${k.bgColor}`}}>
              <button onClick={()=>setOpen(isOpen?null:k.id)}
                className="w-full flex items-center justify-between p-4 hover:bg-white/3 transition-colors">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{k.icon}</span>
                  <div className="text-left">
                    <div className="cinzel font-bold text-sm" style={{color:k.color=="#dc2626"?"#fca5a5":k.color=="#d97706"?"#fcd34d":k.color=="#16a34a"?"#86efac":k.color=="#3b82f6"?"#93c5fd":"#c4b5fd"}}>{k.name}</div>
                    <div className="text-xs text-gray-600">{k.lord}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-xs text-right">
                    <div className="text-gray-400">{kd}/{kt}</div>
                    <div style={{color:kd===kt?"#22c55e":"#d97706"}}>{kt?Math.round((kd/kt)*100):0}%</div>
                  </div>
                  <div className="w-14 h-1.5 rounded-full bg-gray-800">
                    <div className="h-full rounded-full transition-all duration-500" style={{width:`${kt?(kd/kt)*100:0}%`,background:k.color}}/>
                  </div>
                  {isOpen?<ChevronUp size={14} className="text-gray-600"/>:<ChevronDown size={14} className="text-gray-600"/>}
                </div>
              </button>
              <AnimatePresence>
                {isOpen && (
                  <motion.div initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0}} transition={{duration:0.2}} className="overflow-hidden">
                    <div className="px-4 pb-4">
                      <div className="border-t border-gray-800/60 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {k.topics.map(t => (
                          <motion.div key={t.id} layout
                            className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-all ${t.done?"border-green-900/50 bg-green-900/8":"border-gray-800/40 bg-gray-900/20"}`}>
                            <div className="flex items-center gap-2 min-w-0">
                              <button onClick={()=>toggle(k.id,t.id)}
                                className={`shrink-0 w-4.5 h-4.5 rounded border-2 flex items-center justify-center transition-all ${t.done?"border-green-500 bg-green-500":"border-gray-700 hover:border-amber-500"}`}
                                style={{width:18,height:18}}>
                                {t.done && <CheckCircle size={10} className="text-white"/>}
                              </button>
                              <span className={`text-xs truncate ${t.done?"text-gray-600 line-through":"text-gray-300"}`}>{t.name}</span>
                            </div>
                            <button onClick={()=>delTopic(k.id,t.id)} className="ml-2 text-gray-700 hover:text-red-500 transition-colors shrink-0"><Trash2 size={11}/></button>
                          </motion.div>
                        ))}
                      </div>
                      <div className="flex gap-2 mt-3">
                        <input value={newT[k.id]||""} onChange={e=>setNewT(p=>({...p,[k.id]:e.target.value}))}
                          onKeyDown={e=>e.key==="Enter"&&addTopic(k.id)} placeholder="Recruit new forces…" className="text-xs flex-1"/>
                        <button onClick={()=>addTopic(k.id)}
                          className="px-3 py-1.5 rounded-xl cinzel text-xs bg-amber-900/80 text-amber-300 hover:bg-amber-800 flex items-center gap-1 shrink-0">
                          <Plus size={11}/>Recruit
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// NIGHT'S WATCH
// ═══════════════════════════════════════════════════════════════════════════
function NightsWatch({ state, patch, addXP, addHP, playSound }) {
  const TOTAL = 50 * 60;
  const [left, setLeft] = useState(TOTAL);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [penalty, setPenalty] = useState(false);
  const intRef = useRef(null);

  const pct = ((TOTAL-left)/TOTAL)*100;
  const R = 90, C = 2*Math.PI*R;

  const start = () => { setRunning(true); setDone(false); setPenalty(false); setLeft(TOTAL); };

  const stop = () => {
    setRunning(false); clearInterval(intRef.current);
    if (!done && !penalty) { addHP(-10); setPenalty(true); playSound(playDamageThud); }
  };

  useEffect(() => {
    if (running) {
      intRef.current = setInterval(() => {
        setLeft(p => {
          if (p <= 1) {
            clearInterval(intRef.current); setRunning(false); setDone(true);
            addXP(150,"Night's Watch — 50min Oath Kept");
            patch(prev=>({...prev,pomodoroSessions:(prev.pomodoroSessions||0)+1}));
            return 0;
          }
          return p-1;
        });
      },1000);
    }
    return () => clearInterval(intRef.current);
  }, [running]);

  useEffect(() => {
    const onHide = () => { if(running && !penalty) { addHP(-10); setPenalty(true); playSound(playDamageThud); } };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [running, penalty]);

  return (
    <div className="flex flex-col items-center py-8">
      <motion.div initial={{opacity:0}} animate={{opacity:1}} className="text-center mb-8">
        <div className="cinzel-dec text-2xl font-black text-blue-400 mb-1">THE NIGHT'S WATCH</div>
        <div className="fell italic text-gray-600">50 Minutes of Oath · 150 Renown Awaits</div>
      </motion.div>

      {/* Timer Ring */}
      <div className="relative mb-8">
        <svg width={240} height={240}>
          <defs>
            <linearGradient id="ring-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={done?"#22c55e":running?"#3b82f6":"#374151"}/>
              <stop offset="100%" stopColor={done?"#16a34a":running?"#7c3aed":"#374151"}/>
            </linearGradient>
          </defs>
          <circle cx={120} cy={120} r={R} fill="none" stroke="#0f172a" strokeWidth={12}/>
          <motion.circle cx={120} cy={120} r={R} fill="none" stroke="url(#ring-grad)" strokeWidth={12}
            strokeLinecap="round" strokeDasharray={C}
            animate={{strokeDashoffset: C - (pct/100)*C}}
            transform="rotate(-90 120 120)" transition={{duration:0.5}}/>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-mono text-4xl font-black text-blue-300 tabular-nums">{fmtTime(left)}</div>
          <div className="text-xs text-gray-600 mt-1 cinzel">{running?"🌑 OATH TAKEN":done?"✅ WATCH KEPT":"⚔️ READY"}</div>
          <div className="text-xs text-gray-700 mt-0.5">{state.pomodoroSessions||0} sessions</div>
        </div>
      </div>

      <AnimatePresence>
        {done && (
          <motion.div initial={{scale:0}} animate={{scale:1}} exit={{scale:0}}
            className="mb-4 px-8 py-4 rounded-2xl border border-green-700 text-center" style={{background:"#052e16"}}>
            <div className="cinzel font-bold text-green-400">⚔️ Watch Kept! +150 Renown</div>
            <div className="text-xs text-green-700 mt-1 fell italic">The realm rests safer for your vigilance.</div>
          </motion.div>
        )}
        {penalty && !done && (
          <motion.div initial={{scale:0}} animate={{scale:1}} exit={{scale:0}}
            className="mb-4 px-8 py-4 rounded-2xl border border-red-800 text-center" style={{background:"#1c0505"}}>
            <div className="cinzel font-bold text-red-400">Oath Broken! −10 Willpower</div>
            <div className="text-xs text-red-800 mt-1 fell italic">A deserter faces the Wall.</div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-3">
        {!running && !done && (
          <motion.button whileHover={{scale:1.05}} whileTap={{scale:0.97}} onClick={start}
            className="px-10 py-3 rounded-2xl cinzel font-bold text-blue-200"
            style={{background:"linear-gradient(135deg,#1e3a5f,#1e40af)",border:"1px solid #3b82f660"}}>
            ⚔️ Take the Oath
          </motion.button>
        )}
        {running && (
          <motion.button whileHover={{scale:1.05}} whileTap={{scale:0.97}} onClick={stop}
            className="px-10 py-3 rounded-2xl cinzel font-bold text-red-300"
            style={{background:"linear-gradient(135deg,#7f1d1d,#991b1b)",border:"1px solid #dc262660"}}>
            ✗ Break Oath (−10 HP)
          </motion.button>
        )}
        {done && (
          <motion.button whileHover={{scale:1.05}} whileTap={{scale:0.97}}
            onClick={()=>{setDone(false);setLeft(TOTAL);setPenalty(false);}}
            className="px-10 py-3 rounded-2xl cinzel font-bold text-green-300"
            style={{background:"linear-gradient(135deg,#14532d,#166534)",border:"1px solid #22c55e60"}}>
            🔄 Another Watch
          </motion.button>
        )}
      </div>
      <div className="mt-6 text-xs text-gray-700 cinzel text-center">Switching tabs or stopping early costs −10 Willpower</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CITADEL ARCHIVES
// ═══════════════════════════════════════════════════════════════════════════
function CitadelArchives({ state, patch, addXP }) {
  const now = new Date();
  const syl = state.syllabus||[];
  const rl = state.revisedLog||{};

  const allDone = syl.flatMap(k => k.topics.filter(t=>t.done&&t.completedAt).map(t=>({...t,kingdom:k.name})));

  const getStatus = t => {
    const lastRev = rl[t.id] ? new Date(rl[t.id]) : null;
    const base = lastRev ? lastRev : new Date(t.completedAt);
    const diff = Math.floor((now-base)/86400000);
    if (diff>=30) return {label:"30-Day Overdue",color:"#ef4444",urgency:3};
    if (diff>=7)  return {label:"7-Day Revision", color:"#f59e0b",urgency:2};
    if (diff>=3)  return {label:"3-Day Revision", color:"#3b82f6",urgency:1};
    return null;
  };

  const needsRev = allDone.filter(t=>getStatus(t)).sort((a,b)=>getStatus(b).urgency-getStatus(a).urgency);

  const revise = (id) => {
    patch({revisedLog:{...rl,[id]:new Date().toISOString()}});
    addXP(50,"Revision Complete");
  };

  return (
    <div>
      <motion.div initial={{opacity:0}} animate={{opacity:1}}
        className="p-4 rounded-2xl border border-blue-900/40 mb-4" style={{background:"linear-gradient(135deg,#050a1a,#080810)"}}>
        <div className="cinzel-dec text-lg text-blue-400 font-bold">CITADEL ARCHIVES</div>
        <div className="text-xs text-gray-600 mt-1 fell italic">Spaced repetition · 3d, 7d, 30d cycles · +50 XP per revision</div>
      </motion.div>

      {needsRev.length===0 ? (
        <div className="text-center py-20 text-gray-700">
          <BookOpen size={44} className="mx-auto mb-3 text-gray-800"/>
          <div className="cinzel text-sm">The Archives rest peacefully.</div>
          <div className="text-xs mt-1 fell italic">Conquer topics on the War Map to populate revision cycles.</div>
        </div>
      ) : (
        <div className="space-y-2">
          {needsRev.map((t,i) => {
            const s = getStatus(t);
            return (
              <motion.div key={t.id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*.04}}
                className="flex items-center justify-between p-3.5 rounded-xl border"
                style={{borderColor:`${s.color}35`,background:`${s.color}05`}}>
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{background:s.color}}/>
                    <span className="text-sm text-gray-200">{t.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold cinzel" style={{color:s.color,background:`${s.color}20`}}>{s.label}</span>
                  </div>
                  <div className="text-xs text-gray-600 ml-4 mt-0.5">{t.kingdom}</div>
                </div>
                <button onClick={()=>revise(t.id)}
                  className="px-3 py-1.5 rounded-xl cinzel text-xs shrink-0 ml-3"
                  style={{background:`${s.color}20`,color:s.color,border:`1px solid ${s.color}50`}}>
                  ✓ Revised +50
                </button>
              </motion.div>
            );
          })}
        </div>
      )}

      <div className="mt-6">
        <div className="cinzel text-gray-700 text-xs font-bold mb-3">ALL CONQUERED ({allDone.length})</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {allDone.map(t => (
            <div key={t.id} className="p-2 rounded-xl border border-green-900/30 bg-green-900/5">
              <div className="text-xs text-green-500 truncate">{t.name}</div>
              <div className="text-xs text-gray-700 truncate">{t.kingdom}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MASTER OF WHISPERERS
// ═══════════════════════════════════════════════════════════════════════════
function MasterWhisperers({ state, patch, addXP, addHP, playSound, addToast }) {
  const [tier, setTier] = useState(1);
  const [score, setScore] = useState("");
  const [flash, setFlash] = useState(false);

  const td = today();
  const t1Used = state.lastTier1Mock===td;
  const t2Used = state.lastTier2Mock===td;
  const maxScore = tier===1?200:390;
  const sNum = parseInt(score);
  const valid = !isNaN(sNum) && sNum>=0 && sNum<=maxScore;

  // Boss HP bar: full at score 0, empty at maxScore
  const bossHP = valid ? Math.max(0, 100 - Math.round((sNum/maxScore)*100)) : 100;

  const scoreColor = !score||!valid ? "#6b7280"
    : tier===1 ? (sNum>=150?"#22c55e":sNum>=140?"#f59e0b":"#ef4444")
    : (sNum>=300?"#22c55e":sNum>=250?"#f59e0b":"#ef4444");

  const handleSubmit = () => {
    if (!valid) return;
    const used = tier===1?t1Used:t2Used;
    if (used) return;

    let xp = tier===1?100:250;
    let hp = tier===1?20:30;
    let notes = [];

    if (tier===1) {
      if (sNum>state.highScoreTier1) { xp+=150; notes.push("New PB! +150"); patch({highScoreTier1:sNum}); }
      if (sNum>130) { xp+=200; notes.push("Safe Zone! +200"); }
      patch({lastTier1Mock:td});
    } else {
      if (sNum>state.highScoreTier2) { xp+=300; notes.push("New PB! +300"); patch({highScoreTier2:sNum}); }
      if (sNum>300) { xp+=500; notes.push("Elite! +500"); }
      patch({lastTier2Mock:td});
    }

    addXP(xp,`Tier ${tier} Mock — Score: ${sNum}/${maxScore}${notes.length?` [${notes.join(",")}]`:""}`);
    addHP(hp);
    setFlash(true); setScore("");
    setTimeout(()=>setFlash(false),2500);
    fireConfetti({count:60,y:0.7});
    playSound(playAchievementChime);
    if (notes.length) addToast("⚔️","TRIAL VICTORY",`Tier ${tier} Mock Logged`,notes.join(" · "));
  };

  // Chart data
  const chartData = useMemo(() => {
    const logs = [...(state.historyLog||[])].filter(l=>l.label.includes("Mock")).reverse();
    const map = {};
    logs.forEach(l => {
      const m = l.label.match(/Score: (\d+)/); if (!m) return;
      const s = parseInt(m[1]);
      const d = new Date(l.date).toLocaleDateString("en-IN",{day:"2-digit",month:"short"});
      if (!map[d]) map[d]={date:d};
      if (l.label.includes("Tier 1")) map[d].t1=s;
      else map[d].t2=s;
    });
    return Object.values(map).slice(-20);
  }, [state.historyLog]);

  return (
    <div className="space-y-4">
      <motion.div initial={{opacity:0}} animate={{opacity:1}}
        className="p-4 rounded-2xl border border-purple-900/40" style={{background:"linear-gradient(135deg,#0f0518,#080810)"}}>
        <div className="cinzel-dec text-lg text-purple-400 font-bold">MASTER OF WHISPERERS</div>
        <div className="fell italic text-xs text-gray-600 mt-0.5">Intelligence, analytics, and Trial by Combat</div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Boss Battle UI */}
        <motion.div initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}}
          className="rounded-2xl p-5 border border-gray-800" style={{background:"#080810"}}>
          <div className="cinzel text-red-500 text-xs font-bold mb-4 flex items-center gap-2"><Swords size={12}/>TRIAL BY COMBAT</div>

          {/* Tier toggle */}
          <div className="flex rounded-xl overflow-hidden border border-gray-800 mb-5">
            {[1,2].map(t=>(
              <button key={t} onClick={()=>{setTier(t);setScore("");}}
                className={`flex-1 py-2 text-xs cinzel font-bold transition-all ${tier===t?"bg-red-900/80 text-red-200":"text-gray-600 hover:text-gray-400"}`}>
                Tier {t} (/{t===1?200:390})
              </button>
            ))}
          </div>

          {/* BOSS HP BAR */}
          <div className="mb-5">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="cinzel text-red-500 flex items-center gap-1"><Target size={11}/>ENEMY STRENGTH</span>
              <span className="text-red-400 tabular-nums">{bossHP}%</span>
            </div>
            <div className="h-5 rounded-full bg-gray-900 overflow-hidden border border-red-900/40" style={{animation: score&&valid&&bossHP<30?"enemy-shake 0.3s infinite":"none"}}>
              <motion.div className="h-full rounded-full flex items-center"
                animate={{width:`${bossHP}%`}} transition={{duration:0.4}}
                style={{background:`linear-gradient(90deg,#7f1d1d,#dc2626)`, boxShadow:"inset 0 0 12px #000"}}>
                {bossHP>15&&<span className="text-xs ml-2 text-red-200 cinzel font-bold opacity-70">☠️ BOSS</span>}
              </motion.div>
            </div>
            {valid&&bossHP===0&&<div className="text-xs text-green-400 cinzel mt-1">⚔️ Boss Defeated!</div>}
          </div>

          {/* Score input */}
          <div className="mb-4">
            <div className="text-xs text-gray-600 mb-1 cinzel">Your Score (0–{maxScore})</div>
            <input type="number" min="0" max={maxScore} value={score}
              onChange={e=>setScore(e.target.value)} placeholder={`Score out of ${maxScore}…`}
              style={{color:scoreColor, fontSize:18, fontWeight:"bold", textAlign:"center"}}/>
            {valid&&score&&(
              <motion.div initial={{opacity:0,y:-4}} animate={{opacity:1,y:0}} className="mt-2 text-xs flex items-center gap-1.5" style={{color:scoreColor}}>
                {tier===1
                  ?(sNum>=150?"🟢 Safe Zone (≥150) — Inspector eligible!":sNum>=140?"🟡 Good — Push to 150+":"🔴 Danger zone — Below 140")
                  :(sNum>=300?"🟢 Elite Score (≥300)":sNum>=250?"🟡 Decent — Push harder":"🔴 Needs work")}
              </motion.div>
            )}
          </div>

          {/* Submit / Cooldown */}
          {(tier===1?t1Used:t2Used) ? (
            <div className="p-3 rounded-xl bg-gray-900 text-center text-xs text-gray-600 cinzel border border-gray-800">
              ⚔️ Trial completed for today · Return at dawn
            </div>
          ) : (
            <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} onClick={handleSubmit}
              disabled={!valid}
              className="w-full py-3 rounded-xl cinzel font-bold text-purple-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              style={{background:"linear-gradient(135deg,#4c1d95,#6d28d9)",border:"1px solid #7c3aed60"}}>
              ⚔️ Submit Trial
            </motion.button>
          )}

          <AnimatePresence>
            {flash && (
              <motion.div initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} exit={{opacity:0}}
                className="mt-2 p-2 rounded-xl bg-green-900/30 border border-green-800 text-center text-xs text-green-400 cinzel">
                ✓ Trial recorded — Renown awarded!
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bests */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            {[{t:1,score:state.highScoreTier1,max:200},{t:2,score:state.highScoreTier2,max:390}].map(({t,score,max})=>(
              <div key={t} className="p-3 rounded-xl bg-gray-900/80 text-center border border-gray-800">
                <div className="text-xs text-gray-600 cinzel">Tier {t} Best</div>
                <div className="text-2xl font-black tabular-nums mt-0.5"
                  style={{color:t===1?(score>=150?"#22c55e":score>=140?"#f59e0b":"#ef4444"):(score>=300?"#22c55e":score>=250?"#f59e0b":"#ef4444")}}>
                  {score||"—"}
                </div>
                <div className="text-xs text-gray-700">/{max}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Chart */}
        <motion.div initial={{opacity:0,x:20}} animate={{opacity:1,x:0}}
          className="rounded-2xl p-5 border border-gray-800" style={{background:"#080810"}}>
          <div className="cinzel text-purple-400 text-xs font-bold mb-4 flex items-center gap-2"><BarChart2 size={12}/>SCORE CHRONICLE</div>
          {chartData.length<2 ? (
            <div className="flex flex-col items-center justify-center h-52 text-gray-800">
              <Activity size={36} className="mb-2"/>
              <div className="cinzel text-xs text-center">Log at least 2 mocks<br/>to see the chronicle</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <LineChart data={chartData} margin={{top:5,right:8,left:-18,bottom:5}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937"/>
                <XAxis dataKey="date" tick={{fontSize:9,fill:"#6b7280"}}/>
                <YAxis tick={{fontSize:9,fill:"#6b7280"}}/>
                <Tooltip contentStyle={{background:"#0f0f18",border:"1px solid #374151",borderRadius:10,fontSize:11}} labelStyle={{color:"#9ca3af"}}/>
                <Legend wrapperStyle={{fontSize:10}}/>
                {tier===1&&<ReferenceLine y={150} stroke="#22c55e" strokeDasharray="4 3" label={{value:"Safe Zone",fontSize:8,fill:"#22c55e"}}/>}
                {tier===1&&<ReferenceLine y={140} stroke="#f59e0b" strokeDasharray="4 3" label={{value:"140",fontSize:8,fill:"#f59e0b"}}/>}
                <Line type="monotone" dataKey="t1" name="Tier 1" stroke="#dc2626" strokeWidth={2} dot={{r:3,fill:"#dc2626"}} connectNulls/>
                <Line type="monotone" dataKey="t2" name="Tier 2" stroke="#d97706" strokeWidth={2} dot={{r:3,fill:"#d97706"}} connectNulls/>
              </LineChart>
            </ResponsiveContainer>
          )}

          {/* Battle Records */}
          <div className="mt-3 border-t border-gray-800 pt-3">
            <div className="cinzel text-gray-700 text-xs font-bold mb-2">BATTLE RECORDS</div>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {(state.historyLog||[]).filter(l=>l.label.includes("Mock")).slice(0,12).map((l,i)=>{
                const m=l.label.match(/Score: (\d+)/); const s=m?parseInt(m[1]):null;
                const it1=l.label.includes("Tier 1");
                const c=s===null?"#6b7280":it1?(s>=150?"#22c55e":s>=140?"#f59e0b":"#ef4444"):(s>=300?"#22c55e":s>=250?"#f59e0b":"#ef4444");
                return (
                  <div key={i} className="flex justify-between text-xs px-2 py-1.5 rounded-lg bg-gray-900/40">
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{background:c}}/>
                      <span className="text-gray-500 truncate max-w-xs">{l.label}</span>
                    </div>
                    <span className="text-amber-600 shrink-0 ml-2">+{l.xp}</span>
                  </div>
                );
              })}
              {!(state.historyLog||[]).some(l=>l.label.includes("Mock"))&&(
                <div className="text-gray-800 text-center py-3 fell italic text-xs">No battles fought yet.</div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
