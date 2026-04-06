import { useState, useEffect, useCallback, useRef } from "react";

// ─── MATH ENGINE (Modular) ─────────────────────────────────────────
const MathModules = {
  Fractions: {
    label: "שברים",
    icon: "🧮",
    generate: (difficulty) => {
      const max = Math.min(2 + difficulty, 12);
      const n1 = Math.floor(Math.random() * max) + 1;
      const d1 = Math.floor(Math.random() * (max - 1)) + 2;
      const n2 = Math.floor(Math.random() * max) + 1;
      const d2 = Math.floor(Math.random() * (max - 1)) + 2;
      const correct = (n1 * n2) / (d1 * d2);
      const text = `${n1}/${d1} × ${n2}/${d2} = ?`;
      return { text, correct: Math.round(correct * 100) / 100, category: "Fractions" };
    },
  },
  Percentages: {
    label: "אחוזים",
    icon: "💹",
    generate: (difficulty) => {
      const percents = [10, 15, 20, 25, 30, 40, 50, 60, 75, 80];
      const p = percents[Math.min(difficulty - 1, percents.length - 1)];
      const base = (Math.floor(Math.random() * 20) + 5) * 10;
      const correct = (p / 100) * base;
      const text = `כמה זה ${p}% מתוך ${base}?`;
      return { text, correct, category: "Percentages" };
    },
  },
  Volume: {
    label: "נפח",
    icon: "📦",
    generate: (difficulty) => {
      const max = 3 + difficulty;
      const L = Math.floor(Math.random() * max) + 2;
      const W = Math.floor(Math.random() * max) + 2;
      const H = Math.floor(Math.random() * max) + 2;
      const correct = L * W * H;
      const text = `נפח תיבה: אורך=${L} רוחב=${W} גובה=${H}`;
      return { text, correct, category: "Volume" };
    },
  },
  Ratio: {
    label: "יחס",
    icon: "⚖️",
    generate: (difficulty) => {
      const a = Math.floor(Math.random() * (3 + difficulty)) + 1;
      const b = Math.floor(Math.random() * (3 + difficulty)) + 1;
      const mult = Math.floor(Math.random() * 5) + 2;
      const text = `אם היחס הוא ${a}:${b} וחלק אחד = ${a * mult}, מה החלק השני?`;
      return { text, correct: b * mult, category: "Ratio" };
    },
  },
};

function generateQuestion(category, difficulty) {
  const mod = MathModules[category];
  if (!mod) return null;
  const q = mod.generate(difficulty);
  const correct = q.correct;
  const options = [correct];
  while (options.length < 4) {
    const offset = (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 5) + 1);
    const wrong = Math.round((correct + offset) * 100) / 100;
    if (wrong > 0 && !options.includes(wrong)) options.push(wrong);
  }
  options.sort(() => Math.random() - 0.5);
  return { ...q, options, correctAnswer: correct, difficulty };
}

// ─── BUILDING DATA ──────────────────────────────────────────────────
const BUILDING_TEMPLATES = [
  { id: "farm", name: "חוות פירות", emoji: "🌴", baseIncome: 2, baseCost: 50, mathFocus: "Fractions", description: "מייצרת מטבעות מפירות טרופיים" },
  { id: "market", name: "שוק האי", emoji: "🏪", baseIncome: 5, baseCost: 200, mathFocus: "Percentages", description: "מוכרת סחורות בהנחות" },
  { id: "warehouse", name: "מחסן", emoji: "🏗️", baseIncome: 10, baseCost: 800, mathFocus: "Volume", description: "מאחסנת סחורות יקרות" },
  { id: "port", name: "נמל", emoji: "⚓", baseIncome: 20, baseCost: 3000, mathFocus: "Ratio", description: "סוחרת עם איים אחרים" },
];

// ─── PARTICLE SYSTEM ─────────────────────────────────────────────────
function Particles({ active, type }) {
  const [particles, setParticles] = useState([]);
  useEffect(() => {
    if (!active) return;
    const newP = Array.from({ length: type === "success" ? 20 : 8 }, (_, i) => ({
      id: Date.now() + i,
      x: 50 + (Math.random() - 0.5) * 60,
      y: 50 + (Math.random() - 0.5) * 40,
      emoji: type === "success"
        ? ["🪙", "💰", "✨", "⭐"][Math.floor(Math.random() * 4)]
        : ["💥", "❌"][Math.floor(Math.random() * 2)],
      delay: Math.random() * 0.3,
      angle: Math.random() * 360,
    }));
    setParticles(newP);
    const t = setTimeout(() => setParticles([]), 1500);
    return () => clearTimeout(t);
  }, [active, type]);

  if (!particles.length) return null;
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9999 }}>
      {particles.map((p) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${p.y}%`,
            fontSize: "28px",
            animation: `particleFly 1.2s ease-out ${p.delay}s forwards`,
            opacity: 0,
          }}
        >
          {p.emoji}
        </div>
      ))}
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────
export default function IslandTycoonMath() {
  // Game State
  const [coins, setCoins] = useState(100);
  const [diamonds, setDiamonds] = useState(5);
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [buildings, setBuildings] = useState(
    BUILDING_TEMPLATES.map((b) => ({ ...b, currentLevel: 0, cooldown: 0 }))
  );
  const [gameState, setGameState] = useState("idle"); // idle | quiz | reward | cooldown
  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [activeBuilding, setActiveBuilding] = useState(null);
  const [feedbackType, setFeedbackType] = useState(null);
  const [feedbackActive, setFeedbackActive] = useState(false);
  const [screenShake, setScreenShake] = useState(false);
  const [streak, setStreak] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [totalWrong, setTotalWrong] = useState(0);
  const [view, setView] = useState("island"); // island | stats | leaderboard
  const [pendingIncome, setPendingIncome] = useState({});
  const [showUpgrade, setShowUpgrade] = useState(null);
  const [comboText, setComboText] = useState("");
  const incomeTimerRef = useRef(null);

  const xpForLevel = (lvl) => lvl * 100;
  const mastery = Math.min((totalCorrect / Math.max(totalCorrect + totalWrong, 1)) * 100, 100);

  // Idle income generator
  useEffect(() => {
    incomeTimerRef.current = setInterval(() => {
      setPendingIncome((prev) => {
        const next = { ...prev };
        buildings.forEach((b) => {
          if (b.currentLevel > 0 && b.cooldown <= 0) {
            const income = b.baseIncome * b.currentLevel;
            next[b.id] = (next[b.id] || 0) + income;
          }
        });
        return next;
      });
    }, 3000);
    return () => clearInterval(incomeTimerRef.current);
  }, [buildings]);

  // Cooldown tick
  useEffect(() => {
    const t = setInterval(() => {
      setBuildings((prev) =>
        prev.map((b) => (b.cooldown > 0 ? { ...b, cooldown: b.cooldown - 1 } : b))
      );
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Level up check
  useEffect(() => {
    if (xp >= xpForLevel(level)) {
      setXp((prev) => prev - xpForLevel(level));
      setLevel((prev) => prev + 1);
      setDiamonds((prev) => prev + 1);
    }
  }, [xp, level]);

  const collectIncome = (buildingId) => {
    const amount = pendingIncome[buildingId] || 0;
    if (amount > 0) {
      setCoins((p) => p + amount);
      setPendingIncome((prev) => ({ ...prev, [buildingId]: 0 }));
    }
  };

  const handleBuildingTap = (building) => {
    if (building.cooldown > 0) return;
    collectIncome(building.id);
    if (building.currentLevel === 0) {
      setShowUpgrade(building);
      return;
    }
    setActiveBuilding(building);
    setShowUpgrade(building);
  };

  const startUpgrade = (building) => {
    const cost = Math.floor(building.baseCost * Math.pow(1.5, building.currentLevel));
    if (coins < cost) return;
    setActiveBuilding(building);
    setShowUpgrade(null);
    const difficulty = Math.min(building.currentLevel + 1, 10);
    const q = generateQuestion(building.mathFocus, difficulty);
    setCurrentQuiz({ ...q, upgradeCost: cost, buildingId: building.id });
    setGameState("quiz");
  };

  const handleAnswer = (answer) => {
    if (!currentQuiz) return;
    const isCorrect = answer === currentQuiz.correctAnswer;
    if (isCorrect) {
      const cost = currentQuiz.upgradeCost;
      setCoins((p) => p - cost);
      setBuildings((prev) =>
        prev.map((b) =>
          b.id === currentQuiz.buildingId
            ? { ...b, currentLevel: b.currentLevel + 1 }
            : b
        )
      );
      const bonusXp = 25 * (1 + streak * 0.2);
      setXp((p) => p + bonusXp);
      setStreak((p) => p + 1);
      setTotalCorrect((p) => p + 1);
      setFeedbackType("success");
      setFeedbackActive((p) => !p);
      if (streak >= 2) {
        setComboText(`🔥 קומבו x${streak + 1}!`);
        setTimeout(() => setComboText(""), 1500);
      }
    } else {
      setBuildings((prev) =>
        prev.map((b) =>
          b.id === currentQuiz.buildingId ? { ...b, cooldown: 10 } : b
        )
      );
      setStreak(0);
      setTotalWrong((p) => p + 1);
      setFeedbackType("fail");
      setFeedbackActive((p) => !p);
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 500);
    }
    setGameState("idle");
    setCurrentQuiz(null);
    setActiveBuilding(null);
  };

  const upgradeCost = (b) => Math.floor(b.baseCost * Math.pow(1.5, b.currentLevel));

  // ─── FAKE LEADERBOARD ──────────────
  const leaderboard = [
    { name: "🏆 אתה", score: totalCorrect * 100 + level * 500, isPlayer: true },
    { name: "נועה מ-ו׳2", score: 4200 },
    { name: "עידו מ-ו׳1", score: 3800 },
    { name: "מאיה מ-ה׳3", score: 3100 },
    { name: "יובל מ-ו׳4", score: 2500 },
    { name: "שירה מ-ה׳1", score: 1900 },
  ]
    .sort((a, b) => b.score - a.score)
    .map((e, i) => ({ ...e, rank: i + 1 }));

  return (
    <div
      style={{
        maxWidth: 430,
        margin: "0 auto",
        minHeight: "100vh",
        fontFamily: "'Rubik', 'Segoe UI', sans-serif",
        background: "linear-gradient(170deg, #0a1628 0%, #0f2847 40%, #1a4a6e 70%, #2d7d9a 100%)",
        color: "#fff",
        position: "relative",
        overflow: "hidden",
        direction: "rtl",
        animation: screenShake ? "shake 0.4s ease-in-out" : "none",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rubik:wght@400;600;700;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
        @keyframes shake { 0%,100%{transform:translateX(0)} 10%{transform:translateX(-8px)} 20%{transform:translateX(8px)} 30%{transform:translateX(-6px)} 40%{transform:translateX(6px)} 50%{transform:translateX(-4px)} 60%{transform:translateX(4px)} }
        @keyframes particleFly { 0%{opacity:1;transform:translateY(0) scale(1)} 100%{opacity:0;transform:translateY(-120px) scale(0.3)} }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.05)} }
        @keyframes slideUp { from{opacity:0;transform:translateY(30px)} to{opacity:1;transform:translateY(0)} }
        @keyframes glow { 0%,100%{box-shadow:0 0 15px rgba(255,215,0,0.3)} 50%{box-shadow:0 0 30px rgba(255,215,0,0.6)} }
        @keyframes waveMove { 0%{background-position-x:0} 100%{background-position-x:200px} }
        @keyframes comboIn { 0%{opacity:0;transform:scale(0.3) rotate(-10deg)} 50%{opacity:1;transform:scale(1.2) rotate(5deg)} 100%{opacity:1;transform:scale(1) rotate(0deg)} }
        @keyframes bobble { 0%,100%{transform:translateY(0) rotate(0deg)} 25%{transform:translateY(-3px) rotate(1deg)} 75%{transform:translateY(1px) rotate(-1deg)} }
        @keyframes incomeFloat { 0%{opacity:1;transform:translateY(0)} 100%{opacity:0;transform:translateY(-30px)} }
        body { background: #0a1628; }
      `}</style>

      <Particles active={feedbackActive} type={feedbackType} />

      {comboText && (
        <div style={{
          position: "fixed", top: "30%", left: "50%", transform: "translateX(-50%)",
          fontSize: 32, fontWeight: 900, color: "#FFD700",
          textShadow: "0 0 20px rgba(255,165,0,0.8), 0 2px 8px rgba(0,0,0,0.5)",
          zIndex: 9998, animation: "comboIn 0.5s ease-out",
          pointerEvents: "none",
        }}>
          {comboText}
        </div>
      )}

      {/* ═══ TOP HUD ═══ */}
      <div style={{
        padding: "12px 16px 8px",
        background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, transparent 100%)",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{
            background: "linear-gradient(135deg, #FFD700, #FFA500)",
            borderRadius: 20, padding: "4px 12px",
            display: "flex", alignItems: "center", gap: 4,
            boxShadow: "0 2px 8px rgba(255,165,0,0.3)",
            fontSize: 14, fontWeight: 700,
          }}>
            🪙 {Math.floor(coins).toLocaleString()}
          </div>
          <div style={{
            background: "linear-gradient(135deg, #00BFFF, #1E90FF)",
            borderRadius: 20, padding: "4px 12px",
            display: "flex", alignItems: "center", gap: 4,
            boxShadow: "0 2px 8px rgba(30,144,255,0.3)",
            fontSize: 14, fontWeight: 700,
          }}>
            💎 {diamonds}
          </div>
        </div>
        <div style={{
          background: "rgba(255,255,255,0.1)", borderRadius: 20,
          padding: "4px 14px", fontSize: 13, fontWeight: 600,
          border: "1px solid rgba(255,255,255,0.15)",
        }}>
          ⭐ רמה {level}
        </div>
      </div>

      {/* ═══ XP BAR ═══ */}
      <div style={{ padding: "0 16px 4px" }}>
        <div style={{
          background: "rgba(255,255,255,0.08)", borderRadius: 10, height: 8,
          overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)",
        }}>
          <div style={{
            height: "100%", borderRadius: 10,
            background: "linear-gradient(90deg, #FFD700, #FF8C00)",
            width: `${(xp / xpForLevel(level)) * 100}%`,
            transition: "width 0.5s ease",
            boxShadow: "0 0 10px rgba(255,215,0,0.4)",
          }} />
        </div>
        <div style={{ fontSize: 10, opacity: 0.5, textAlign: "center", marginTop: 2 }}>
          {xp}/{xpForLevel(level)} XP
        </div>
      </div>

      {/* ═══ MASTERY BAR ═══ */}
      <div style={{ padding: "0 16px 8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, opacity: 0.6, whiteSpace: "nowrap" }}>🧠 מומחיות</span>
          <div style={{
            flex: 1, background: "rgba(255,255,255,0.08)",
            borderRadius: 10, height: 6, overflow: "hidden",
          }}>
            <div style={{
              height: "100%", borderRadius: 10,
              background: "linear-gradient(90deg, #00E676, #00BFA5)",
              width: `${mastery}%`,
              transition: "width 0.5s ease",
            }} />
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, minWidth: 35 }}>
            {Math.round(mastery)}%
          </span>
        </div>
      </div>

      {/* ═══ NAV TABS ═══ */}
      <div style={{
        display: "flex", justifyContent: "center", gap: 6,
        padding: "0 16px 12px",
      }}>
        {[
          { key: "island", label: "🏝️ האי שלי" },
          { key: "stats", label: "📊 סטטיסטיקה" },
          { key: "leaderboard", label: "🏆 דירוג" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setView(tab.key)}
            style={{
              flex: 1, padding: "8px 6px", fontSize: 12, fontWeight: 700,
              border: "none", borderRadius: 12, cursor: "pointer",
              fontFamily: "inherit",
              background: view === tab.key
                ? "linear-gradient(135deg, rgba(255,215,0,0.25), rgba(255,165,0,0.15))"
                : "rgba(255,255,255,0.06)",
              color: view === tab.key ? "#FFD700" : "rgba(255,255,255,0.5)",
              border: view === tab.key
                ? "1px solid rgba(255,215,0,0.3)"
                : "1px solid rgba(255,255,255,0.06)",
              transition: "all 0.3s ease",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ═══ MAIN CONTENT ═══ */}
      <div style={{ padding: "0 12px 100px", minHeight: "60vh" }}>

        {/* ──── ISLAND VIEW ──── */}
        {view === "island" && (
          <div>
            {/* Ocean decoration */}
            <div style={{
              textAlign: "center", fontSize: 14, marginBottom: 16,
              opacity: 0.4, letterSpacing: 2,
            }}>
              🌊🐚🌊🐠🌊🐚🌊
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {buildings.map((b, i) => {
                const income = pendingIncome[b.id] || 0;
                const cost = upgradeCost(b);
                const canAfford = coins >= cost;
                const isBuilt = b.currentLevel > 0;
                const onCooldown = b.cooldown > 0;

                return (
                  <button
                    key={b.id}
                    onClick={() => handleBuildingTap(b)}
                    style={{
                      background: onCooldown
                        ? "linear-gradient(145deg, rgba(255,50,50,0.12), rgba(100,20,20,0.15))"
                        : isBuilt
                          ? "linear-gradient(145deg, rgba(255,255,255,0.1), rgba(255,255,255,0.04))"
                          : "linear-gradient(145deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))",
                      border: onCooldown
                        ? "1px solid rgba(255,80,80,0.3)"
                        : income > 0
                          ? "1px solid rgba(255,215,0,0.4)"
                          : "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 18, padding: 14,
                      cursor: onCooldown ? "not-allowed" : "pointer",
                      textAlign: "center", fontFamily: "inherit",
                      color: "#fff", position: "relative",
                      animation: income > 0 ? "glow 2s ease-in-out infinite" : isBuilt ? "bobble 4s ease-in-out infinite" : "none",
                      animationDelay: `${i * 0.3}s`,
                      transition: "all 0.3s ease",
                      opacity: onCooldown ? 0.6 : 1,
                    }}
                  >
                    {income > 0 && (
                      <div style={{
                        position: "absolute", top: -8, left: "50%", transform: "translateX(-50%)",
                        background: "linear-gradient(135deg, #FFD700, #FFA500)",
                        borderRadius: 12, padding: "2px 10px", fontSize: 11,
                        fontWeight: 700, color: "#1a1a2e", whiteSpace: "nowrap",
                        boxShadow: "0 2px 8px rgba(255,165,0,0.4)",
                      }}>
                        +{Math.floor(income)} 🪙
                      </div>
                    )}

                    <div style={{
                      fontSize: 40,
                      filter: isBuilt ? "none" : "grayscale(0.8) opacity(0.4)",
                      animation: isBuilt ? "float 3s ease-in-out infinite" : "none",
                      animationDelay: `${i * 0.5}s`,
                    }}>
                      {b.emoji}
                    </div>

                    <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6 }}>
                      {b.name}
                    </div>

                    {isBuilt && (
                      <div style={{
                        fontSize: 11, opacity: 0.6, marginTop: 2,
                      }}>
                        רמה {b.currentLevel} • {b.baseIncome * b.currentLevel} 🪙/3ש׳
                      </div>
                    )}

                    {onCooldown && (
                      <div style={{
                        fontSize: 12, color: "#FF6B6B", fontWeight: 700,
                        marginTop: 4,
                      }}>
                        ⏳ {b.cooldown} שניות
                      </div>
                    )}

                    {!isBuilt && (
                      <div style={{
                        fontSize: 11, opacity: 0.5, marginTop: 4,
                      }}>
                        🔒 {b.baseCost} 🪙
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Streak indicator */}
            {streak > 0 && (
              <div style={{
                textAlign: "center", marginTop: 16,
                fontSize: 14, fontWeight: 700,
                color: "#FFD700",
                animation: "pulse 1.5s ease-in-out infinite",
              }}>
                🔥 רצף נכונות: {streak} ברצף!
              </div>
            )}
          </div>
        )}

        {/* ──── STATS VIEW ──── */}
        {view === "stats" && (
          <div style={{ animation: "slideUp 0.3s ease-out" }}>
            <div style={{
              background: "rgba(255,255,255,0.06)",
              borderRadius: 20, padding: 20,
              border: "1px solid rgba(255,255,255,0.08)",
            }}>
              <h3 style={{ fontSize: 18, fontWeight: 900, marginBottom: 16, textAlign: "center" }}>
                📊 הסטטיסטיקה שלי
              </h3>
              {[
                { label: "תשובות נכונות", value: totalCorrect, icon: "✅", color: "#00E676" },
                { label: "תשובות שגויות", value: totalWrong, icon: "❌", color: "#FF5252" },
                { label: "רצף מקסימלי", value: streak, icon: "🔥", color: "#FFD700" },
                { label: "רמה", value: level, icon: "⭐", color: "#00BFFF" },
                { label: "מטבעות", value: Math.floor(coins), icon: "🪙", color: "#FFA500" },
                { label: "יהלומים", value: diamonds, icon: "💎", color: "#1E90FF" },
              ].map((stat, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex", justifyContent: "space-between",
                    alignItems: "center", padding: "10px 0",
                    borderBottom: i < 5 ? "1px solid rgba(255,255,255,0.06)" : "none",
                  }}
                >
                  <span style={{ fontSize: 14, opacity: 0.8 }}>
                    {stat.icon} {stat.label}
                  </span>
                  <span style={{
                    fontSize: 18, fontWeight: 900,
                    color: stat.color,
                  }}>
                    {stat.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {/* Per-module stats */}
            <div style={{
              background: "rgba(255,255,255,0.06)",
              borderRadius: 20, padding: 20, marginTop: 12,
              border: "1px solid rgba(255,255,255,0.08)",
            }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, textAlign: "center" }}>
                🧮 רמות נושאים
              </h3>
              {Object.entries(MathModules).map(([key, mod]) => {
                const bld = buildings.find((b) => b.mathFocus === key);
                const lvl = bld ? bld.currentLevel : 0;
                return (
                  <div key={key} style={{ marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                      <span>{mod.icon} {mod.label}</span>
                      <span style={{ opacity: 0.6 }}>רמה {lvl}</span>
                    </div>
                    <div style={{
                      background: "rgba(255,255,255,0.08)", borderRadius: 8,
                      height: 8, overflow: "hidden",
                    }}>
                      <div style={{
                        height: "100%", borderRadius: 8,
                        background: `linear-gradient(90deg, #FFD700, #FF6B35)`,
                        width: `${Math.min(lvl * 10, 100)}%`,
                        transition: "width 0.5s ease",
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Share button */}
            <button
              onClick={() => {
                const text = `🏝️ אני שחקן/ת Island Tycoon Math!\n⭐ רמה ${level}\n✅ ${totalCorrect} תשובות נכונות\n🧠 מומחיות: ${Math.round(mastery)}%\nבואו לשחק!`;
                if (navigator.share) {
                  navigator.share({ title: "Island Tycoon Math", text });
                } else {
                  navigator.clipboard.writeText(text);
                }
              }}
              style={{
                width: "100%", marginTop: 12, padding: 14,
                background: "linear-gradient(135deg, #25D366, #128C7E)",
                border: "none", borderRadius: 16, color: "#fff",
                fontSize: 15, fontWeight: 700, cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              📤 שתף בוואטסאפ
            </button>
          </div>
        )}

        {/* ──── LEADERBOARD VIEW ──── */}
        {view === "leaderboard" && (
          <div style={{ animation: "slideUp 0.3s ease-out" }}>
            <div style={{
              background: "rgba(255,255,255,0.06)",
              borderRadius: 20, padding: 16,
              border: "1px solid rgba(255,255,255,0.08)",
            }}>
              <h3 style={{
                fontSize: 18, fontWeight: 900, marginBottom: 16, textAlign: "center",
              }}>
                🏆 טבלת דירוג - כיתה ו׳
              </h3>
              {leaderboard.map((entry, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "10px 12px", borderRadius: 14, marginBottom: 6,
                    background: entry.isPlayer
                      ? "linear-gradient(135deg, rgba(255,215,0,0.15), rgba(255,165,0,0.08))"
                      : "rgba(255,255,255,0.03)",
                    border: entry.isPlayer
                      ? "1px solid rgba(255,215,0,0.3)"
                      : "1px solid transparent",
                  }}
                >
                  <div style={{
                    width: 30, height: 30, borderRadius: "50%",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: entry.rank <= 3 ? 18 : 14,
                    fontWeight: 900,
                    background: entry.rank === 1
                      ? "linear-gradient(135deg, #FFD700, #FFA500)"
                      : entry.rank === 2
                        ? "linear-gradient(135deg, #C0C0C0, #A0A0A0)"
                        : entry.rank === 3
                          ? "linear-gradient(135deg, #CD7F32, #A0522D)"
                          : "rgba(255,255,255,0.1)",
                    color: entry.rank <= 3 ? "#1a1a2e" : "#fff",
                  }}>
                    {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : entry.rank}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: 14, fontWeight: entry.isPlayer ? 800 : 600,
                      color: entry.isPlayer ? "#FFD700" : "#fff",
                    }}>
                      {entry.name}
                    </div>
                  </div>
                  <div style={{
                    fontSize: 15, fontWeight: 800,
                    color: entry.isPlayer ? "#FFD700" : "rgba(255,255,255,0.7)",
                  }}>
                    {entry.score.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ═══ UPGRADE MODAL ═══ */}
      {showUpgrade && gameState === "idle" && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
            display: "flex", alignItems: "flex-end", justifyContent: "center",
            zIndex: 200, padding: 12,
          }}
          onClick={(e) => e.target === e.currentTarget && setShowUpgrade(null)}
        >
          <div style={{
            width: "100%", maxWidth: 400,
            background: "linear-gradient(160deg, #1a2a4a, #0f1f3a)",
            borderRadius: "24px 24px 20px 20px",
            padding: 24, animation: "slideUp 0.3s ease-out",
            border: "1px solid rgba(255,255,255,0.1)",
          }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 56, marginBottom: 8 }}>{showUpgrade.emoji}</div>
              <h3 style={{ fontSize: 20, fontWeight: 900 }}>{showUpgrade.name}</h3>
              <p style={{ fontSize: 13, opacity: 0.5, marginTop: 4 }}>
                {showUpgrade.description}
              </p>
              <p style={{ fontSize: 12, opacity: 0.4, marginTop: 4 }}>
                נושא: {MathModules[showUpgrade.mathFocus]?.icon} {MathModules[showUpgrade.mathFocus]?.label}
              </p>

              {showUpgrade.currentLevel > 0 && (
                <div style={{
                  display: "flex", justifyContent: "center", gap: 20, margin: "16px 0",
                }}>
                  <div>
                    <div style={{ fontSize: 11, opacity: 0.5 }}>רמה נוכחית</div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: "#00E676" }}>
                      {showUpgrade.currentLevel}
                    </div>
                  </div>
                  <div style={{ fontSize: 24, alignSelf: "center", opacity: 0.3 }}>→</div>
                  <div>
                    <div style={{ fontSize: 11, opacity: 0.5 }}>רמה הבאה</div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: "#FFD700" }}>
                      {showUpgrade.currentLevel + 1}
                    </div>
                  </div>
                </div>
              )}

              <div style={{
                background: "rgba(255,255,255,0.06)", borderRadius: 14,
                padding: 12, margin: "12px 0",
              }}>
                <div style={{ fontSize: 12, opacity: 0.5, marginBottom: 4 }}>
                  {showUpgrade.currentLevel === 0 ? "מחיר בנייה" : "מחיר שדרוג"}
                </div>
                <div style={{
                  fontSize: 22, fontWeight: 900,
                  color: coins >= upgradeCost(showUpgrade) ? "#FFD700" : "#FF5252",
                }}>
                  {upgradeCost(showUpgrade).toLocaleString()} 🪙
                </div>
              </div>

              <button
                onClick={() => startUpgrade(showUpgrade)}
                disabled={coins < upgradeCost(showUpgrade)}
                style={{
                  width: "100%", padding: 14,
                  background: coins >= upgradeCost(showUpgrade)
                    ? "linear-gradient(135deg, #FFD700, #FF8C00)"
                    : "rgba(255,255,255,0.1)",
                  border: "none", borderRadius: 16, color: "#1a1a2e",
                  fontSize: 16, fontWeight: 900, cursor: "pointer",
                  fontFamily: "inherit",
                  opacity: coins >= upgradeCost(showUpgrade) ? 1 : 0.4,
                }}
              >
                {coins >= upgradeCost(showUpgrade)
                  ? `🧮 פתור תרגיל ושדרג!`
                  : `אין מספיק מטבעות`}
              </button>

              <button
                onClick={() => setShowUpgrade(null)}
                style={{
                  width: "100%", marginTop: 8, padding: 10,
                  background: "transparent", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 14, color: "rgba(255,255,255,0.5)",
                  fontSize: 14, cursor: "pointer", fontFamily: "inherit",
                }}
              >
                סגור
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ QUIZ MODAL ═══ */}
      {gameState === "quiz" && currentQuiz && (
        <div style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.85)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 300, padding: 16,
        }}>
          <div style={{
            width: "100%", maxWidth: 380,
            background: "linear-gradient(160deg, #1a2a4a, #0f1830)",
            borderRadius: 24, padding: 24,
            border: "1px solid rgba(255,215,0,0.2)",
            animation: "slideUp 0.3s ease-out",
          }}>
            <div style={{
              textAlign: "center", fontSize: 11, opacity: 0.5,
              marginBottom: 8, letterSpacing: 1,
            }}>
              {MathModules[currentQuiz.category]?.icon} {MathModules[currentQuiz.category]?.label} • רמה {currentQuiz.difficulty}
            </div>

            <div style={{
              background: "rgba(255,255,255,0.06)",
              borderRadius: 18, padding: 20, marginBottom: 20,
              textAlign: "center",
              border: "1px solid rgba(255,255,255,0.08)",
            }}>
              <div style={{
                fontSize: 13, opacity: 0.5, marginBottom: 8,
              }}>
                פתור את התרגיל:
              </div>
              <div style={{
                fontSize: 26, fontWeight: 900,
                direction: "ltr",
                background: "linear-gradient(135deg, #FFD700, #FFF)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                lineHeight: 1.4,
              }}>
                {currentQuiz.text}
              </div>
            </div>

            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10,
            }}>
              {currentQuiz.options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => handleAnswer(opt)}
                  style={{
                    padding: 16,
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 16, color: "#fff",
                    fontSize: 20, fontWeight: 800,
                    cursor: "pointer", fontFamily: "inherit",
                    transition: "all 0.15s ease",
                    direction: "ltr",
                  }}
                  onMouseDown={(e) => {
                    e.currentTarget.style.transform = "scale(0.95)";
                    e.currentTarget.style.background = "rgba(255,215,0,0.15)";
                  }}
                  onMouseUp={(e) => {
                    e.currentTarget.style.transform = "scale(1)";
                    e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                  }}
                  onTouchStart={(e) => {
                    e.currentTarget.style.transform = "scale(0.95)";
                    e.currentTarget.style.background = "rgba(255,215,0,0.15)";
                  }}
                  onTouchEnd={(e) => {
                    e.currentTarget.style.transform = "scale(1)";
                    e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div style={{
              textAlign: "center", marginTop: 14,
              fontSize: 12, opacity: 0.4,
            }}>
              💰 מחיר שדרוג: {currentQuiz.upgradeCost.toLocaleString()} מטבעות
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
