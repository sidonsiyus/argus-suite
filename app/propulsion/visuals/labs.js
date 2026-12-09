"use client";
/* Propulsion labs — 16 interactive lab components (green theme, accent #22c55e / #86efac).
 * Assembled from labs-part-a/b/c.js (Units I–II / III–IV / V + overview).
 * Numbers are grounded in the lesson fragments (DETAIL_1..DETAIL_5).
 * Shared kit imported from ./index: PlayPill, VStage, Seg, useTick, usePlay, heat. */
import { useState, useEffect } from "react";
import { PlayPill, VStage, Seg, useTick, usePlay, heat } from "./index";

/* Propulsion labs, part A — interactive lab components (accent #22c55e / #86efac).
 * Numbers come from lib/propulsion/fragments/unit1.js (DETAIL_1) and
 * lib/propulsion/fragments/unit2.js (DETAIL_2).
 * Shared kit imported from ./index: PlayPill, VStage, Seg, useTick, usePlay, heat. */

/* ══════════════ 1.1 · Four-stroke simulator — drag the crank ══════════════ */
const STROKES = [
  { name: "Intake", range: [0, 180], note: "Intake valve open — fresh mixture drawn in as the piston falls." },
  { name: "Compression", range: [180, 360], note: "Both valves closed — the piston squeezes the mixture to 1/8 of its volume." },
  { name: "Power", range: [360, 540], note: "Spark fires near TDC — burning gas drives the piston down. The only stroke that makes power." },
  { name: "Exhaust", range: [540, 720], note: "Exhaust valve open — the rising piston pushes burnt gas out." },
];
export function FourStrokeSim({ accent = "#22c55e", accent2 = "#86efac" }) {
  const [on, setOn] = usePlay(false);
  const [deg, setDeg] = useState(0);
  const t = useTick(on, 1);
  useEffect(() => { if (on) setDeg(Math.floor((t * 90) % 720)); }, [t, on]);
  const a = (deg * Math.PI) / 180;
  const stroke = STROKES.find((s) => deg >= s.range[0] && deg < s.range[1]) || STROKES[3];
  // slider-crank: piston height from TDC, 0..1 (0 = TDC, 1 = BDC)
  const f = (1 - Math.cos(a)) / 2;
  const pistonY = 62 + f * 52; // svg y of piston crown
  const intakeOpen = deg < 180, exhaustOpen = deg >= 540;
  // P–V point: V from piston position, P from the stroke (adiabatic γ=1.4 on compression/expansion)
  const V = 1 + f * 7; // clearance 1 + swept 7 (r = 8)
  const P = stroke.name === "Intake" ? 1 : stroke.name === "Exhaust" ? 1.1
    : stroke.name === "Compression" ? Math.pow(8 / V, 1.4)
    : 6.5 * Math.pow(8 / V, 1.4) * (deg < 450 ? 1 : 0.55);
  const px = 34 + ((V - 1) / 7) * 92, py = 108 - Math.min(9, P) / 9 * 82;
  const crankX = 60 + Math.sin(a) * 26, crankY = 168 + Math.cos(a) * 26;
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Crank angle</label>
        <input type="range" min="0" max="719" value={deg} onChange={(e) => { setOn(false); setDeg(+e.target.value); }} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>{deg}°</span>
        <PlayPill on={on} set={setOn} label="Crank" />
      </div>
      <VStage label={`${stroke.name} stroke — ${stroke.note}`}>
        <svg viewBox="0 0 320 200" className="v-svg">
          {/* cylinder + head */}
          <rect x="30" y="18" width="70" height="14" rx="3" fill="#1c1613" stroke={accent} />
          <rect x="30" y="32" width="70" height="96" fill="#120d0b" stroke="#463831" />
          {/* valves */}
          <rect x="40" y="20" width="9" height={intakeOpen ? 16 : 10} fill={intakeOpen ? accent2 : "#463831"} />
          <rect x="81" y="20" width="9" height={exhaustOpen ? 16 : 10} fill={exhaustOpen ? "#ff8a65" : "#463831"} />
          <text x="44" y="12" fontSize="6.5" fill="#8f8078">in</text><text x="85" y="12" fontSize="6.5" fill="#8f8078">ex</text>
          {/* spark at start of power stroke */}
          {deg >= 355 && deg < 385 && <circle cx="65" cy="38" r="5" fill="#fff3d0" stroke={accent} />}
          {/* piston + rod + crank */}
          <rect x="34" y={pistonY} width="62" height="16" rx="3" fill="#2b221d" stroke={accent} strokeWidth="1.5" />
          <line x1="65" y1={pistonY + 16} x2={crankX} y2={crankY} stroke={accent2} strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="168" r="26" fill="none" stroke="#463831" strokeDasharray="3 3" />
          <circle cx="60" cy="168" r="4" fill="#31261f" stroke={accent} />
          <circle cx={crankX} cy={crankY} r="5" fill={accent} />
          {/* charge colour in cylinder */}
          <rect x="34" y="34" width="62" height={Math.max(2, pistonY - 34)} fill={heat(stroke.name === "Power" ? 0.85 : stroke.name === "Compression" ? 0.45 + f * 0.2 : 0.15)} opacity="0.35" />
          <text x="65" y="196" fontSize="7" fill="#8f8078" textAnchor="middle">crankshaft</text>
          {/* P–V diagram */}
          <g transform="translate(160,0)">
            <text x="60" y="12" fontSize="7.5" fill="#8f8078" textAnchor="middle">P–V diagram (Otto)</text>
            <line x1="14" y1="108" x2="134" y2="108" stroke="#463831" /><text x="134" y="120" fontSize="7" fill="#8f8078" textAnchor="end">V →</text>
            <line x1="14" y1="108" x2="14" y2="18" stroke="#463831" /><text x="18" y="16" fontSize="7" fill="#8f8078">P</text>
            <path d="M26 100 L26 34 Q60 30 118 96 Q80 104 26 100" fill={accent} fillOpacity="0.08" stroke={accent} strokeWidth="1.5" />
            <circle cx={px} cy={py} r="5" fill="#fff3d0" stroke={accent} />
            <text x="60" y="136" fontSize="7.5" fill={accent} textAnchor="middle">η Otto = 1 − 8^(1−1.4) = 56.5% (r=8, γ=1.4)</text>
            <text x="60" y="150" fontSize="7.5" fill="#a99a91" textAnchor="middle">P ≈ {P.toFixed(1)} atm · V ≈ {V.toFixed(1)} units</text>
          </g>
        </svg>
      </VStage>
      <div className="v-cap">Simplified teaching model — not a real engine deck.</div>
    </div>
  );
}

/* ══════════════ 1.10 · Carburettor mixture tuner ══════════════ */
export function MixtureTuner({ accent = "#22c55e", accent2 = "#86efac" }) {
  const [mix, setMix] = useState(62); // 0 lean … 100 rich; 50 ≈ stoichiometric
  const afr = (17.5 - mix * 0.09).toFixed(1); // ~17.5:1 lean → ~8.5:1 rich
  // power peaks slightly rich of stoich (best power ≈ 12.5:1), economy peaks lean (≈ 15.5:1)
  const power = Math.max(0, Math.round(100 * Math.exp(-Math.pow((mix - 62) / 34, 2))));
  const egt = Math.round(700 - Math.abs(mix - 50) * 6.5); // EGT peaks near stoich
  const plug = mix < 38 ? { label: "White — too hot / lean", color: "#e5e7eb", risk: "Detonation & overheating risk" }
    : mix <= 72 ? { label: "Tan — healthy", color: "#d97706", risk: "Clean burn, plugs stay clean" }
    : { label: "Sooty — too rich", color: "#1f2937", risk: "Carbon fouling, plugs misfire" };
  const curve = (cx) => Math.max(0, 100 * Math.exp(-Math.pow((cx - 62) / 34, 2)));
  const pts = Array.from({ length: 40 }, (_, i) => `${20 + (i / 39) * 260},${120 - curve(i / 39 * 100) * 0.9}`).join(" ");
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Mixture</label>
        <input type="range" min="0" max="100" value={mix} onChange={(e) => setMix(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>{mix < 50 ? "Lean" : mix > 50 ? "Rich" : "Stoich"} · {afr}:1</span>
      </div>
      <VStage label={`Air–fuel ${afr}:1 — ${plug.risk}. Lean the mixture as the air thins with altitude; richen it for full power.`}>
        <svg viewBox="0 0 300 160" className="v-svg">
          <line x1="20" y1="120" x2="288" y2="120" stroke="#463831" />
          <text x="288" y="133" fontSize="7" fill="#8f8078" textAnchor="end">lean → rich</text>
          <text x="20" y="16" fontSize="7" fill="#8f8078">power %</text>
          <polyline points={pts} fill="none" stroke={accent} strokeWidth="2.5" />
          {/* best-power / best-economy markers */}
          <line x1={20 + 0.62 * 260} y1="28" x2={20 + 0.62 * 260} y2="120" stroke={accent2} strokeDasharray="3 3" />
          <text x={20 + 0.62 * 260} y="24" fontSize="7" fill={accent2} textAnchor="middle">best power</text>
          <line x1={20 + 0.42 * 260} y1="28" x2={20 + 0.42 * 260} y2="120" stroke="#22d3ee" strokeDasharray="3 3" />
          <text x={20 + 0.42 * 260} y="36" fontSize="7" fill="#22d3ee" textAnchor="middle">best economy</text>
          <circle cx={20 + (mix / 100) * 260} cy={120 - power * 0.9} r="5" fill="#fff3d0" stroke={accent} />
          {/* spark plug */}
          <g transform="translate(30,140)">
            <rect x="0" y="0" width="10" height="14" rx="2" fill="#31261f" stroke="#463831" />
            <circle cx="5" cy="18" r="6" fill={plug.color} stroke="#8f8078" />
          </g>
          <text x="48" y="150" fontSize="8" fill={plug.color === "#1f2937" ? "#a99a91" : plug.color}>plug: {plug.label}</text>
          <text x="230" y="150" fontSize="8" fill="#ff8a65">EGT {egt}°C</text>
          <text x="230" y="162" fontSize="8" fill={accent}>power {power}%</text>
        </svg>
      </VStage>
      <div className="v-cap">Simplified teaching model — not a real engine deck.</div>
    </div>
  );
}

/* ══════════════ 1.12 · Cylinder compression check ══════════════ */
const CYL_TARGET = [76, 75, 48, 77]; // psi held of an 80 psi supply — cylinder 3 is weak
export function CompressionTestSim({ accent = "#22c55e", accent2 = "#86efac" }) {
  const [cranks, setCranks] = useState([0, 0, 0, 0]);
  const [shown, setShown] = useState([0, 0, 0, 0]);
  const [reveal, setReveal] = useState(false);
  const crank = (i) => setCranks((c) => c.map((v, j) => (j === i ? Math.min(6, v + 1) : v)));
  const reset = () => { setCranks([0, 0, 0, 0]); setShown([0, 0, 0, 0]); setReveal(false); };
  useEffect(() => {
    const id = setInterval(() => setShown((s) => s.map((v, i) => {
      const target = cranks[i] === 0 ? 0 : CYL_TARGET[i] * (1 - Math.exp(-cranks[i] / 2.2));
      return Math.abs(target - v) < 0.3 ? target : v + (target - v) * 0.25;
    })), 60);
    return () => clearInterval(id);
  }, [cranks]);
  const weak = 2; // cylinder 3 (index 2)
  const tested = cranks.some((c) => c > 0);
  const allDone = cranks.every((c) => c >= 4);
  return (
    <div>
      <div className="ge-top">
        <span style={{ fontSize: 12, color: "#a99a91" }}>Supply 80 psi · piston at TDC, both valves closed</span>
        <button className="v-play" onClick={() => setReveal((v) => !v)}>{reveal ? "Hide diagnosis" : "Reveal diagnosis"}</button>
        <button className="v-play" onClick={reset}>Reset</button>
      </div>
      <VStage label={reveal
        ? `Cylinder 3 holds only ${Math.round(shown[weak])}/80 psi — about 60% of the others. A single low cylinder means one faulty part: listen at the exhaust (leaking exhaust valve), the intake (intake valve) or the breather (worn rings / blow-by).`
        : allDone ? "All four tested — one cylinder is clearly lower than the rest. Which one, and where would you listen for the leak?"
        : "Crank each cylinder (4–5 presses) and watch its gauge build. A healthy cylinder holds ~75/80 psi."}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {CYL_TARGET.map((tgt, i) => {
            const p = shown[i], x = 28 + i * 74, pct = p / 80;
            const col = reveal && i === weak ? "#ff5722" : p > 0 && p < 60 ? "#f59e0b" : accent;
            return (
              <g key={i}>
                <text x={x + 26} y="14" fontSize="8" fill="#c8b9af" textAnchor="middle">Cyl {i + 1}</text>
                {/* gauge arc */}
                <path d={`M${x} 110 A26 26 0 0 1 ${x + 52} 110`} fill="none" stroke="#3a2e29" strokeWidth="7" />
                <path d={`M${x} 110 A26 26 0 0 1 ${x + 52} 110`} fill="none" stroke={col} strokeWidth="7"
                  strokeDasharray={`${pct * 82} 82`} strokeLinecap="round" />
                <text x={x + 26} y="100" fontSize="10" fill={col} textAnchor="middle" fontWeight="700">{Math.round(p)}</text>
                <text x={x + 26} y="112" fontSize="7" fill="#8f8078" textAnchor="middle">/ 80 psi</text>
                <text x={x + 26} y="126" fontSize="7" fill="#8f8078" textAnchor="middle">{cranks[i]} cranks</text>
                {reveal && i === weak && <text x={x + 26} y="142" fontSize="8" fill="#ff5722" textAnchor="middle">⚠ weak — ~60%</text>}
              </g>
            );
          })}
        </svg>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          {CYL_TARGET.map((_, i) => (
            <button key={i} className="v-play" onClick={() => crank(i)} style={{ flex: 1 }}>
              Crank Cyl {i + 1}
            </button>
          ))}
        </div>
      </VStage>
      <div className="v-cap">Simplified teaching model — not a real engine deck. {tested && !reveal ? "Reading as 72/80 means the cylinder held 72 psi of an 80 psi supply." : ""}</div>
    </div>
  );
}

/* ══════════════ 2.10 · Ram effect flight-condition lab ══════════════ */
export function FlightConditionLab({ accent = "#22c55e", accent2 = "#86efac" }) {
  const [alt, setAlt] = useState(6);   // km
  const [mach, setMach] = useState(0.8);
  // ISA: T = 288.15 − 6.5·h, p/p0 = (1 − 2.25577e-5·h)^5.2559, a = 340.3·√(T/288.15)
  const T = 288.15 - 6.5 * alt; // K (6.5 K per km)
  const pRatio = Math.pow(1 - 2.25577e-5 * alt * 1000, 5.2559);
  const rho = 1.225 * pRatio * (288.15 / T);
  const a = 340.3 * Math.sqrt(T / 288.15);
  const V = mach * a;
  const q = 0.5 * rho * V * V; // dynamic pressure, Pa
  const q0 = 0.5 * 1.225 * Math.pow(0.8 * 340.3, 2);
  // ram recovery: subsonic pitot ~97%; supersonic normal-shock loss grows with Mach
  const recovery = mach <= 1 ? 98 - 2.5 * mach * mach : Math.max(52, 96 - 26 * Math.pow(mach - 1, 1.4));
  const designMach = 1.6; // fixed-geometry inlet matched here
  const shock = mach < 1 ? "none" : mach <= designMach ? "inside" : "outside";
  const mismatch = mach > designMach;
  const lipX = 120;
  const shockX = shock === "inside" ? lipX + 40 + (mach - 1) * 60 : shock === "outside" ? lipX - 34 : null;
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 6 }}>
        <label>Altitude</label>
        <input type="range" min="0" max="12" step="0.5" value={alt} onChange={(e) => setAlt(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>{alt.toFixed(1)} km</span>
      </div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Mach</label>
        <input type="range" min="0" max="2" step="0.05" value={mach} onChange={(e) => setMach(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>M {mach.toFixed(2)}</span>
      </div>
      <VStage label={mismatch
        ? `Mismatched inlet: at Mach ${mach.toFixed(2)} the normal shock is pushed outside the cowl lip — air spills around the inlet, drag rises and recovery falls to ${recovery.toFixed(0)}%. A fixed inlet is only right at its design Mach.`
        : shock === "inside"
          ? `Supersonic: the normal shock sits inside the inlet, swallowed past the lip — recovery ${recovery.toFixed(0)}%.`
          : `Subsonic: no shock — the diffuser simply slows the air and converts dynamic pressure into static pressure. Recovery ${recovery.toFixed(0)}%.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {/* incoming flow */}
          {Array.from({ length: 8 }).map((_, i) => {
            const f = ((i / 8) % 1);
            return <circle key={i} cx={20 + f * 90} cy={70 + Math.sin(i * 2.4) * 12} r="2" fill="#60a5fa" opacity="0.8" />;
          })}
          <text x="14" y="30" fontSize="7.5" fill="#60a5fa">free stream M {mach.toFixed(2)}</text>
          {/* inlet duct */}
          <path d={`M${lipX} 52 L${lipX + 60} 60 L290 62 L290 92 L${lipX + 60} 90 L${lipX} 98 Z`} fill="#101a1c" stroke={accent} />
          <text x="292" y="80" fontSize="7" fill="#7fb0b8">compressor face</text>
          <text x={lipX} y="112" fontSize="7" fill="#8f8078" textAnchor="middle">cowl lip</text>
          {/* normal shock */}
          {shockX !== null && (
            <g>
              <line x1={shockX} y1="48" x2={shockX} y2="102" stroke={mismatch ? "#ff5722" : accent2} strokeWidth="2.5" strokeDasharray="5 3" />
              <text x={shockX} y="40" fontSize="7.5" fill={mismatch ? "#ff5722" : accent2} textAnchor="middle">
                normal shock {shock === "inside" ? "— INSIDE inlet" : "— OUTSIDE lip"}
              </text>
            </g>
          )}
          {shock === "none" && <text x="200" y="40" fontSize="7.5" fill={accent2} textAnchor="middle">no shock — subsonic diffuser</text>}
          {/* readouts */}
          <text x="14" y="132" fontSize="8" fill="#a99a91">q = {(q / 1000).toFixed(1)} kPa ({(q / q0).toFixed(1)}× sea-level M 0.8)</text>
          <text x="14" y="146" fontSize="8" fill={accent}>ram recovery {recovery.toFixed(0)}% · p/p₀ {(pRatio).toFixed(2)} · ρ {rho.toFixed(2)} kg/m³</text>
        </svg>
      </VStage>
      <div className="v-cap">Simplified teaching model — not a real engine deck. Dynamic pressure grows with speed squared: double the speed, four times the ram pressure.</div>
    </div>
  );
}

/* ══════════════ 2.12 · Subsonic & supersonic inlet — shock position ══════════════ */
export function ShockPositionSim({ accent = "#22c55e", accent2 = "#86efac" }) {
  const [mode, setMode] = useState("super"); // "sub" | "super"
  const [mach, setMach] = useState(1.8);
  const m = mode === "sub" ? Math.min(mach, 0.9) : Math.max(1.1, mach);
  // oblique shock angle falls as Mach rises; normal shock walks downstream toward the throat
  const oblDeg = mode === "super" ? Math.max(18, 52 - (m - 1) * 22) : null;
  const throatX = 190;
  const normalX = mode === "super" ? 150 + (m - 1.1) * 46 : null; // moves toward throat as Mach rises
  const buzz = mode === "super" && m < 1.35; // shock expelled ahead of lip → buzz risk
  const recovery = mode === "sub" ? 98
    : Math.max(52, Math.round(97 - 14 * (m - 1) - 9 * Math.pow(m - 1, 2)));
  const lipX = 96;
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={mode} onChange={(v) => { setMode(v); setMach(v === "sub" ? 0.7 : 1.8); }}
          options={[{ v: "sub", label: "Subsonic (pitot)" }, { v: "super", label: "Supersonic (spike)" }]} />
      </div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>{mode === "sub" ? "Flight Mach" : "Throttle / Mach"}</label>
        <input type="range" min={mode === "sub" ? 0.3 : 1.1} max={mode === "sub" ? 0.9 : 2.5} step="0.05" value={m}
          onChange={(e) => setMach(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>M {m.toFixed(2)}</span>
      </div>
      <VStage label={mode === "sub"
        ? `Pitot inlet: a rounded lip and diverging diffuser slow the air to about Mach 0.4–0.5 at the compressor face. No shocks — recovery ${recovery}%.`
        : buzz
          ? `Buzz risk: at Mach ${m.toFixed(2)} the normal shock is expelled ahead of the lip and oscillates — the inlet shakes and thrust surges. Push the Mach up to swallow the shock.`
          : `Oblique shocks (${oblDeg.toFixed(0)}°) turn the flow gradually, then a small normal shock finishes the job. Recovery ${recovery}%.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {mode === "sub" ? (
            <>
              {/* pitot lip + diffuser */}
              <path d="M40 55 Q30 75 40 95 L110 88 L260 82 L260 68 L110 62 Z" fill="#101a1c" stroke={accent} />
              <text x="44" y="48" fontSize="7" fill="#8f8078">rounded lip</text>
              <text x="255" y="78" fontSize="7" fill="#7fb0b8">compressor</text>
              {Array.from({ length: 8 }).map((_, i) => {
                const f = ((i / 8) % 1);
                return <circle key={i} cx={44 + f * 210} cy={75 + Math.sin(i * 2) * (4 + f * 6)} r={1.6 + f * 1.4} fill={accent} opacity="0.85" />;
              })}
              <text x="150" y="120" fontSize="7.5" fill={accent2} textAnchor="middle">diffuser slows air to M ≈ 0.4–0.5</text>
            </>
          ) : (
            <>
              {/* spike cone */}
              <path d="M40 75 L96 66 L96 84 Z" fill="#1c1613" stroke={accent} />
              <text x="60" y="62" fontSize="7" fill="#8f8078">spike</text>
              {/* cowl + duct */}
              <path d={`M${lipX} 52 L150 58 L290 62 L290 88 L150 92 L${lipX} 98 Z`} fill="#101a1c" stroke={accent} />
              {/* oblique shocks from spike tip */}
              {[0, 1].map((i) => {
                const ang = (oblDeg + i * 6) * Math.PI / 180;
                const len = 34 + i * 6;
                return <line key={i} x1={40} y1={75 - i * 4} x2={40 + Math.cos(ang) * len} y2={75 - i * 4 - Math.sin(ang) * len} stroke={accent2} strokeWidth="1.5" opacity="0.8" />;
              })}
              <text x="78" y="28" fontSize="7" fill={accent2}>oblique shocks {oblDeg.toFixed(0)}°</text>
              {/* normal shock — position moves with Mach */}
              <line x1={normalX} y1="52" x2={normalX} y2="98" stroke={buzz ? "#ff5722" : "#ff8a65"} strokeWidth="2.5" strokeDasharray="5 3" />
              <text x={normalX} y="44" fontSize="7" fill={buzz ? "#ff5722" : "#ff8a65"} textAnchor="middle">normal shock</text>
              {/* throat marker */}
              <line x1={throatX} y1="52" x2={throatX} y2="98" stroke="#463831" strokeDasharray="2 3" />
              <text x={throatX} y="112" fontSize="7" fill="#8f8078" textAnchor="middle">throat</text>
              <text x="292" y="80" fontSize="7" fill="#7fb0b8">compressor</text>
            </>
          )}
          {/* recovery bar */}
          <rect x="20" y="132" width="200" height="8" rx="4" fill="#16292d" />
          <rect x="20" y="132" width={recovery * 2} height="8" rx="4" fill={buzz ? "#ff5722" : accent} />
          <text x="228" y="140" fontSize="8" fill={buzz ? "#ff5722" : accent}>recovery {recovery}%</text>
        </svg>
      </VStage>
      <div className="v-cap">Simplified teaching model — not a real engine deck. Oblique shocks lose far less pressure than one big normal shock — that is why supersonic inlets use a spike or ramps.</div>
    </div>
  );
}

/* Aerospace Propulsion — Labs Part B (Units III–IV, second set).
 * Accent #22c55e. Numbers are grounded in lib/propulsion/fragments/unit3.js
 * (DETAIL_3) and unit4.js (DETAIL_4):
 * 3.4: one axial stage PR ≈ 1.15–1.25; worked check U = 250 m/s, ΔCw = 70 m/s
 *   → 17.5 kJ/kg, PR 1.20. 3.5: surge = whole-engine flow reversal, bang,
 *   throttle retarded to recover; surge margin = gap to the surge line.
 * 3.11: overall fuel–air ratio ≈ 1:60–70 at cruise; efficiency 98–99% at
 *   cruise, much lower at idle; lean weakens the flame, rich smokes.
 * 3.12: PF = (Tmax − Tmean) ÷ (Tmean − Tin); 0.15–0.30 typical.
 * 4.2: U = 300 m/s, whirl 800 → 130 m/s → 201 kJ/kg, 10.05 MW at 50 kg/s,
 *   stage η 90.9% (ideal 221.1 kJ/kg). 4.9: gas hotter than blade metal;
 *   convection + impingement cooling through internal passages. */

/* ══════════════ 3.4 · Stage stacker — pressure ratio builds stage by stage ══════════════ */
export function StageStacker({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [stages, setStages] = useState(6);
  const [prStage, setPrStage] = useState(1.2); // per-stage ratio, lesson: 1.15–1.25
  const overall = Math.pow(prStage, stages);
  const work = 17.5 * (prStage - 1) / 0.2; // scaled from the lesson check: 1.20 → 17.5 kJ/kg
  const step = (d) => setStages((n) => Math.max(1, Math.min(10, n + d)));
  return (
    <div>
      <div className="ge-top">
        <span className="v-chip">Stages <b style={{ color: accent }}>{stages}</b></span>
        <span>
          <button className="v-play" onClick={() => step(-1)} disabled={stages <= 1}>− stage</button>{" "}
          <button className="v-play" onClick={() => step(1)} disabled={stages >= 10}>+ stage</button>
        </span>
      </div>
      <div className="v-slider"><span>Per-stage pressure ratio</span>
        <input type="range" min="1.15" max="1.3" step="0.01" value={prStage} onChange={(e) => setPrStage(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{prStage.toFixed(2)}</b></div>
      <VStage label={`${stages} stage${stages > 1 ? "s" : ""} at ${prStage.toFixed(2)} each multiply to an overall ratio of ${overall.toFixed(2)} — one stage alone gives only ~1.20, which is why axial compressors are long.`}>
        <svg viewBox="0 0 340 160" className="v-svg">
          <line x1="30" y1="138" x2="330" y2="138" stroke="#463831" />
          {Array.from({ length: stages }).map((_, i) => {
            const cum = Math.pow(prStage, i + 1);
            const h = Math.min(118, (Math.log(cum) / Math.log(Math.pow(1.3, 10))) * 118);
            const w = Math.min(26, 280 / stages - 4);
            const x = 36 + i * (280 / stages);
            return (
              <g key={i}>
                <rect x={x} y={138 - h} width={w} height={h} rx="3" fill={i === stages - 1 ? accent : accent2} opacity={i === stages - 1 ? 1 : 0.75} />
                <text x={x + w / 2} y={138 - h - 5} fontSize="7.5" fill="#f3e9e2" textAnchor="middle">{cum.toFixed(2)}</text>
                <text x={x + w / 2} y="150" fontSize="7" fill="#a99a91" textAnchor="middle">S{i + 1}</text>
              </g>
            );
          })}
          <text x="170" y="16" fontSize="8" fill="#a99a91" textAnchor="middle">cumulative pressure ratio after each stage</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Per stage <b style={{ color: accent }}>{prStage.toFixed(2)}</b></span>
        <span className="v-chip">Overall <b style={{ color: accent }}>{overall.toFixed(2)}:1</b></span>
        <span className="v-chip">Work / stage ≈ <b style={{ color: accent }}>{work.toFixed(1)} kJ/kg</b></span>
        <span className="v-chip">Lesson check: 1.20 → 17.5 kJ/kg</span>
      </div>
      <div className="v-chips" style={{ marginTop: 6 }}>
        {Array.from({ length: stages }).map((_, i) => (
          <span key={i} className="v-chip">After S{i + 1} <b style={{ color: accent }}>{Math.pow(prStage, i + 1).toFixed(2)}×</b></span>
        ))}
      </div>
      <p className="v-fact">Airliner turbofans stack 10–15 axial stages to reach overall pressure ratios above 30:1 — at 1.20 a stage that takes 15 stages, which is why the compressor is the longest part of the engine. A single centrifugal stage, by contrast, gives about 3.4 in one step (session 3.2).</p>
      <div className="v-chips">
        <span className="v-chip">At this per-stage ratio, 10 stages give <b style={{ color: accent }}>{Math.pow(prStage, 10).toFixed(1)}:1</b></span>
        <span className="v-chip">15 stages give <b style={{ color: accent }}>{Math.pow(prStage, 15).toFixed(1)}:1</b></span>
        <span className="v-chip">50% reaction splits the rise equally between rotor and stator</span>
      </div>
      <p className="v-fact">Simplified teaching model — not a real engine deck.</p>
    </div>
  );
}

/* ══════════════ 3.5 · Compressor map — throttle, surge line, surge & recovery ══════════════ */
export function CompressorMapLab({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [thr, setThr] = useState(55); // throttle %, moves the operating point
  const [surged, setSurged] = useState(false);
  const [on, setOn] = usePlay(true);
  const t = useTick(on && surged, 1);
  // Retarding the throttle is the lesson's immediate surge action — it recovers the engine.
  useEffect(() => { if (surged && thr <= 30) setSurged(false); }, [thr, surged]);
  const X = (f) => 40 + (f / 100) * 260;          // corrected mass flow 0–100 →
  const Y = (p) => 150 - ((p - 1) / 3.5) * 120;   // pressure ratio 1–4.5 →
  const surgePR = (f) => 4.2 - (f / 100) * 2.2;   // surge line: high PR at low flow
  const flow = surged ? 28 : 25 + thr * 0.65;
  const pr = surged ? surgePR(28) + 0.25 : 1.3 + thr * 0.018;
  const margin = surgePR(flow) - pr;
  const surgeLine = Array.from({ length: 30 }, (_, i) => { const f = 15 + (i / 29) * 80; return `${X(f)},${Y(surgePR(f))}`; }).join(" ");
  const workLine = Array.from({ length: 30 }, (_, i) => { const f = 25 + (i / 29) * 70; return `${X(f)},${Y(1.3 + ((f - 25) / 0.65) * 0.018)}`; }).join(" ");
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Throttle</label>
        <input type="range" min="20" max="100" value={thr} onChange={(e) => setThr(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: surged ? "#ff5722" : accent }}>{thr}%</span>
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={surged
        ? "SURGE! The point crossed the surge line — flow reverses through the compressor with a bang, thrust collapses and EGT spikes. Retard the throttle (below 30%) or press Recover."
        : `Operating point on the working line, ${margin.toFixed(2)} below the surge line — that gap is the surge margin. Push the throttle up and watch the margin shrink.`}>
        <svg viewBox="0 0 340 175" className="v-svg">
          <line x1="40" y1="150" x2="330" y2="150" stroke="#463831" /><text x="330" y="164" fontSize="7.5" fill="#a99a91" textAnchor="end">corrected mass flow →</text>
          <line x1="40" y1="150" x2="40" y2="16" stroke="#463831" /><text x="44" y="14" fontSize="7.5" fill="#a99a91">pressure ratio</text>
          <polyline points={surgeLine} fill="none" stroke="#ff5722" strokeWidth="2" strokeDasharray="4 3" />
          <text x={X(78)} y={Y(surgePR(78)) - 6} fontSize="7.5" fill="#ff5722">surge line</text>
          <polyline points={workLine} fill="none" stroke={accent} strokeWidth="2" />
          <text x={X(82)} y={Y(1.3 + 85 * 0.018) + 14} fontSize="7.5" fill={accent}>working line</text>
          {surged && Array.from({ length: 6 }).map((_, i) => {
            const f = ((t * 1.4 + i / 6) % 1);
            return <circle key={i} cx={X(flow) - f * 110} cy={Y(pr) + Math.sin(i * 2) * 6} r={2 + f * 2} fill="#ff8a65" opacity={1 - f} />;
          })}
          <circle cx={X(flow)} cy={Y(pr)} r="6" fill={surged ? "#ff5722" : "#fff3d0"} stroke={surged ? "#ff5722" : accent} strokeWidth="2" />
          {surged && <text x={X(flow)} y={Y(pr) - 12} fontSize="9" fill="#ff5722" textAnchor="middle">💥 surge — flow reversed</text>}
        </svg>
      </VStage>
      <div className="ge-top">
        <button className="v-play" onClick={() => setSurged(true)} disabled={surged} style={surged ? undefined : { borderColor: "#ff5722", color: "#ff8a65" }}>⚠ Cause a surge</button>
        <button className="v-play" onClick={() => { setSurged(false); setThr(40); }} disabled={!surged}>↺ Recover (retard throttle)</button>
        <span className="v-chip">Surge margin <b style={{ color: surged ? "#ff5722" : accent }}>{surged ? "gone — negative" : `${margin.toFixed(2)}`}</b></span>
      </div>
      <div className="pc-panel">
        <div className="pc-row"><span className="pc-lab">Surge margin</span>
          <div className="pc-track"><div className="pc-fill" style={{ width: `${Math.max(0, Math.min(100, (margin / 1.5) * 100))}%`, background: surged || margin < 0.2 ? "#ff5722" : accent }} /></div>
          <span className="pc-val" style={{ color: surged ? "#ff5722" : accent }}>{surged ? "0" : margin.toFixed(2)} <em>PR</em></span></div>
        <div className="v-chips" style={{ marginTop: 8 }}>
          <span className="v-chip">Operating point <b style={{ color: accent }}>PR {pr.toFixed(2)} · flow {Math.round(flow)}</b></span>
          <span className="v-chip">Surge line at this flow <b style={{ color: "#ff8a65" }}>PR {surgePR(flow).toFixed(2)}</b></span>
          <span className="v-chip">{surged ? "Flow reversed — bang, shake, thrust loss, EGT spike" : "Bleed valves + variable vanes widen this margin at low speed"}</span>
        </div>
      </div>
      <p className="v-fact">Stall is local blade separation; surge is the whole-engine flow reversal that can follow. On the ground, engineers hunt the cause — dirty blades, a stuck bleed valve or vane — before the engine flies again.</p>
      <p className="v-fact">Simplified teaching model — not a real engine deck.</p>
    </div>
  );
}

/* ══════════════ 3.11 · Fuel–air ratio — flame temperature, pattern factor, NOx / CO ══════════════ */
export function FuelAirLab({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [far, setFar] = useState(0.05); // fuel–air ratio by mass; stoichiometric ≈ 0.067
  const stoich = 0.067;
  const flameT = Math.round(900 + 1450 * Math.exp(-Math.pow((far - stoich) / 0.035, 2))); // K, peaks at stoich
  const pf = Math.min(0.45, 0.15 + Math.abs(far - stoich) * 3.5); // pattern factor, 0.15–0.30 typical
  const nox = Math.round(100 * Math.exp(-Math.pow((far - 0.06) / 0.025, 2))); // peaks near stoich (hot)
  const co = Math.round(Math.max(8, far > stoich ? 20 + (far - stoich) * 1400 : 90 - far * 900)); // rises rich & very lean
  const eff = Math.max(82, Math.min(99.5, 99 - Math.abs(far - stoich) * 220));
  const status = far < 0.03 ? "Lean blow-out risk — flame weakens" : far > 0.085 ? "Rich — smoke & unburned fuel" : "Burning well — near the ideal ratio";
  const Bar = ({ label, val, color }) => (
    <div className="pc-row"><span className="pc-lab">{label}</span>
      <div className="pc-track"><div className="pc-fill" style={{ width: `${Math.min(100, val)}%`, background: color }} /></div>
      <span className="pc-val" style={{ color }}>{val} <em>/ 100</em></span></div>
  );
  return (
    <div>
      <div className="v-slider"><span>Fuel–air ratio (lean ↔ rich)</span>
        <input type="range" min="0.02" max="0.1" step="0.001" value={far} onChange={(e) => setFar(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>1:{Math.round(1 / far)} · φ {(far / stoich).toFixed(2)}</b></div>
      <VStage label={`${status}. Flame temperature peaks at the stoichiometric ratio (1:15, marked) and falls on both sides; the overall engine ratio at cruise is far leaner, about 1:60–70 — only the primary zone burns near stoichiometric.`}>
        <svg viewBox="0 0 340 130" className="v-svg">
          <line x1="30" y1="105" x2="320" y2="105" stroke="#463831" />
          <text x="30" y="16" fontSize="7.5" fill="#a99a91">flame temperature vs fuel–air ratio</text>
          <polyline points={Array.from({ length: 40 }, (_, i) => {
            const f = 0.02 + (i / 39) * 0.08;
            const T = 900 + 1450 * Math.exp(-Math.pow((f - stoich) / 0.035, 2));
            return `${30 + ((f - 0.02) / 0.08) * 290},${105 - ((T - 800) / 1600) * 80}`;
          }).join(" ")} fill="none" stroke={accent} strokeWidth="2.5" />
          <line x1={30 + ((stoich - 0.02) / 0.08) * 290} y1="20" x2={30 + ((stoich - 0.02) / 0.08) * 290} y2="105" stroke={accent2} strokeDasharray="3 3" />
          <text x={30 + ((stoich - 0.02) / 0.08) * 290} y="30" fontSize="7.5" fill={accent2} textAnchor="middle">stoichiometric 0.067</text>
          <circle cx={30 + ((far - 0.02) / 0.08) * 290} cy={105 - ((flameT - 800) / 1600) * 80} r="5.5" fill="#fff3d0" stroke={accent} strokeWidth="2" />
          <text x="30" y="122" fontSize="7.5" fill="#a99a91">lean 0.02</text>
          <text x="320" y="122" fontSize="7.5" fill="#a99a91" textAnchor="end">rich 0.10</text>
        </svg>
      </VStage>
      <div className="pc-panel">
        <Bar label="NOx (hot flame)" val={nox} color="#ff8a65" />
        <Bar label="CO (incomplete burn)" val={co} color="#fbbf24" />
        <Bar label="Combustion efficiency" val={Math.round(eff)} color={accent} />
        <div className="v-chips" style={{ marginTop: 8 }}>
          <span className="v-chip">Status <b style={{ color: far < 0.03 || far > 0.085 ? "#ff8a65" : accent }}>{status}</b></span>
          <span className="v-chip">Equivalence ratio φ <b style={{ color: accent }}>{(far / stoich).toFixed(2)}</b> (φ = 1 is stoichiometric)</span>
        </div>
      </div>
      <div className="v-chips">
        <span className="v-chip">Flame temp <b style={{ color: accent }}>{flameT.toLocaleString()} K</b></span>
        <span className="v-chip">Pattern factor <b style={{ color: pf <= 0.3 ? accent : "#ff5722" }}>{pf.toFixed(2)}</b></span>
        <span className="v-chip">Combustion η <b style={{ color: accent }}>{eff.toFixed(1)}%</b></span>
      </div>
      <p className="v-fact">The trade-off: the hot, near-stoichiometric flame that burns most completely also makes the most NOx; going rich cuts NOx but raises CO and smoke. Pattern factor 0.15–0.30 is typical; above 0.30, investigate.</p>
      <div className="v-chips">
        <span className="v-chip">Primary zone burns near stoichiometric — that is where the flame lives</span>
        <span className="v-chip">Dilution air cools the gas to a turbine-safe temperature</span>
        <span className="v-chip">Higher pressure helps; higher velocity hurts — the diffuser slows the air first</span>
      </div>
      <p className="v-fact">Simplified teaching model — not a real engine deck.</p>
    </div>
  );
}

/* ══════════════ 4.2 · Velocity-triangle builder — blade angles set the stage work ══════════════ */
export function TriangleBuilder({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [a1, setA1] = useState(69); // inlet absolute angle from axial, °
  const [a2, setA2] = useState(23); // outlet absolute angle from axial, °
  const [u, setU] = useState(300); // blade speed, m/s — lesson default 300
  const CA = 307; // axial velocity, m/s (chosen so the defaults give the lesson's 800 → 130 m/s)
  const cw1 = CA * Math.tan((a1 * Math.PI) / 180);
  const cw2 = CA * Math.tan((a2 * Math.PI) / 180);
  const work = (u * (cw1 - cw2)) / 1000; // kJ/kg — Euler turbine equation
  const power = (work * 50) / 1000; // MW at the lesson's 50 kg/s
  const eff = Math.min(100, (work / 221.1) * 100); // vs ideal 221.1 kJ/kg
  const s = 0.13; // m/s → px scale for whirl
  const Tri = ({ ox, cw, label }) => {
    const O = { x: ox, y: 150 }, Ux = ox + u * 0.26, Cx = ox + cw * s;
    return (
      <g>
        <text x={ox + 40} y="18" fontSize="8" fill="#a99a91" textAnchor="middle">{label}</text>
        <line x1={O.x} y1={O.y} x2={Ux} y2={O.y} stroke={accent} strokeWidth="3" />
        <line x1={O.x} y1={O.y} x2={Cx} y2="52" stroke="#f3e9e2" strokeWidth="2" />
        <line x1={Ux} y1={O.y} x2={Cx} y2="52" stroke={accent2} strokeWidth="2" strokeDasharray="3 2" />
        <line x1={Cx} y1="52" x2={Cx} y2={O.y} stroke="#463831" strokeDasharray="3 3" />
        <text x={(O.x + Ux) / 2} y="164" fontSize="7.5" fill={accent}>U = {u} m/s</text>
        <text x={Cx + 5} y="58" fontSize="7.5" fill="#f3e9e2">C · whirl {Math.round(cw)}</text>
      </g>
    );
  };
  return (
    <div>
      <div className="v-slider"><span>Inlet blade angle α₁ (from axial)</span>
        <input type="range" min="50" max="75" step="1" value={a1} onChange={(e) => setA1(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{a1}°</b></div>
      <div className="v-slider"><span>Outlet blade angle α₂ (from axial)</span>
        <input type="range" min="5" max="45" step="1" value={a2} onChange={(e) => setA2(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{a2}°</b></div>
      <div className="v-slider"><span>Blade speed U</span>
        <input type="range" min="200" max="400" step="10" value={u} onChange={(e) => setU(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{u} m/s</b></div>
      <VStage label={`Work = U × (Cw₁ − Cw₂) = ${u} × (${Math.round(cw1)} − ${Math.round(cw2)}) = ${work.toFixed(0)} kJ/kg. Steepen the inlet angle (more whirl in) or flatten the outlet angle (less whirl out) and the work grows. Lesson reference: 201 kJ/kg at α₁ 69°, α₂ 23°, U 300 m/s.`}>
        <svg viewBox="0 0 340 175" className="v-svg">
          <Tri ox={20} cw={cw1} label="rotor inlet" />
          <Tri ox={190} cw={cw2} label="rotor outlet" />
          <text x="170" y="34" fontSize="7.5" fill="#a99a91" textAnchor="middle">white = absolute velocity C · green = blade speed U · pale = relative velocity W</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Work <b style={{ color: accent }}>{work.toFixed(0)} kJ/kg</b></span>
        <span className="v-chip">Power @ 50 kg/s <b style={{ color: accent }}>{power.toFixed(2)} MW</b></span>
        <span className="v-chip">Stage η <b style={{ color: accent }}>{eff.toFixed(1)}%</b></span>
        <span className="v-chip">Reference <b style={{ color: accent }}>201 kJ/kg · 10.05 MW · 90.9%</b></span>
      </div>
      <div className="v-chips" style={{ marginTop: 6 }}>
        <span className="v-chip">Cw₁ <b style={{ color: accent }}>{Math.round(cw1)} m/s</b></span>
        <span className="v-chip">Cw₂ <b style={{ color: accent }}>{Math.round(cw2)} m/s</b></span>
        <span className="v-chip">ΔCw <b style={{ color: accent }}>{Math.round(cw1 - cw2)} m/s</b></span>
        <span className="v-chip">Axial velocity Ca <b style={{ color: accent }}>{CA} m/s</b> (fixed)</span>
      </div>
      <p className="v-fact">Simplified teaching model — not a real engine deck.</p>
    </div>
  );
}

/* ══════════════ 4.9 · Blade cooling — internal + film cooling vs gas temperature ══════════════ */
export function BladeCoolingLab({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [internal, setInternal] = useState(true); // convection + impingement passages
  const [film, setFilm] = useState(true); // film cooling through surface holes (on by default: both systems together hold the blade safe at 1500 K gas)
  const [tgas, setTgas] = useState(1500); // K, turbine entry gas temperature
  const [on, setOn] = usePlay(true);
  const t = useTick(on && (internal || film), 1);
  const drop = (internal ? 150 : 0) + (film ? 120 : 0);
  const tmetal = tgas - drop;
  const limit = 1250; // illustrative metal limit, K
  const life = Math.min(10, Math.pow(2, drop / 75)); // each ~75 K cooler ≈ doubles creep life
  const safe = tmetal <= limit;
  const Toggle = ({ label, val, set }) => (
    <button className={"v-play" + (val ? " on" : "")} onClick={() => set((v) => !v)}>{label}: {val ? "ON" : "OFF"}</button>
  );
  return (
    <div>
      <div className="ge-top">
        <Toggle label="Internal cooling" val={internal} set={setInternal} />
        <Toggle label="Film cooling" val={film} set={setFilm} />
        <PlayPill on={on} set={setOn} label="Coolant" />
      </div>
      <div className="v-slider"><span>Gas temperature</span>
        <input type="range" min="1300" max="1700" step="10" value={tgas} onChange={(e) => setTgas(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: "#ff8a65" }}>{tgas} K</b></div>
      <VStage label={safe
        ? `Blade metal ${tmetal} K — ${limit - tmetal} K below the metal limit. Cooling lets the engine run in gas hundreds of degrees hotter than the metal could survive alone.`
        : `Blade metal ${tmetal} K — ${tmetal - limit} K OVER the metal limit. Uncooled, this blade would soften and creep-stretch within minutes. Switch cooling on.`}>
        <svg viewBox="0 0 340 170" className="v-svg">
          <path d="M150 12 Q196 50 186 110 Q180 150 150 158 Q120 150 114 110 Q104 50 150 12 Z" fill={heat(Math.min(1, Math.max(0, (tmetal - 1100) / 600)))} opacity="0.85" stroke={safe ? accent : "#ff5722"} strokeWidth="2" />
          {internal && <polyline points="140,150 140,60 160,60 160,120 140,120 140,30" fill="none" stroke="#60a5fa" strokeWidth="2" />}
          {internal && Array.from({ length: 6 }).map((_, i) => {
            const f = ((t * 0.5 + i / 6) % 1);
            return <circle key={i} cx={150 + Math.sin(i * 2.4) * 7} cy={148 - f * 112} r="2.5" fill="#60a5fa" />;
          })}
          {film && <path d="M114 60 Q104 100 122 140" fill="none" stroke="#60a5fa" strokeWidth="6" strokeLinecap="round" opacity="0.7" />}
          {film && <path d="M186 60 Q196 100 178 140" fill="none" stroke="#60a5fa" strokeWidth="6" strokeLinecap="round" opacity="0.7" />}
          <text x="60" y="80" fontSize="7.5" fill="#ff8a65">hot gas {tgas} K</text>
          <text x="60" y="94" fontSize="7.5" fill="#ff8a65">hotter than the metal</text>
          <text x="250" y="80" fontSize="7.5" fill="#60a5fa">bleed air</text>
          <text x="250" y="94" fontSize="7.5" fill="#60a5fa">from compressor</text>
          <text x="170" y="166" fontSize="7.5" fill="#a99a91" textAnchor="middle">blade metal {tmetal} K</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Gas <b style={{ color: "#ff8a65" }}>{tgas} K</b></span>
        <span className="v-chip">Blade metal <b style={{ color: safe ? accent : "#ff5722" }}>{tmetal} K</b></span>
        <span className="v-chip">Cooling drop <b style={{ color: accent }}>−{drop} K</b></span>
        <span className="v-chip">Blade life <b style={{ color: accent }}>×{life.toFixed(1)}</b></span>
      </div>
      <div className="pc-panel">
        <div className="pc-row"><span className="pc-lab">Metal temp vs limit ({limit} K)</span>
          <div className="pc-track"><div className="pc-fill" style={{ width: `${Math.min(100, (tmetal / 1700) * 100)}%`, background: safe ? accent : "#ff5722" }} /></div>
          <span className="pc-val" style={{ color: safe ? accent : "#ff5722" }}>{tmetal} <em>K</em></span></div>
        <div className="v-chips" style={{ marginTop: 8 }}>
          <span className="v-chip">No cooling <b style={{ color: "#ff8a65" }}>×1 life</b></span>
          <span className="v-chip">Internal only <b style={{ color: accent }}>×4 life</b></span>
          <span className="v-chip">Film only <b style={{ color: accent }}>×3 life</b></span>
          <span className="v-chip">Both together <b style={{ color: accent }}>×10 life</b></span>
          <span className="v-chip">Bleed-air cost: cooling air skips the combustor, so it costs a little thrust</span>
        </div>
      </div>
      <p className="v-fact">Cooling is never free — the bleed air does not go through the combustor, so it costs a little efficiency. That is why engineers cool only where it is needed, and only as much as is needed. Life is relative to the uncooled blade at the same gas temperature (×1).</p>
      <p className="v-fact">Simplified teaching model — not a real engine deck.</p>
    </div>
  );
}

/* Propulsion labs, part C — session labs for Unit V (5.3, 5.8, 5.9) plus the
 * overview "Engine Labs" (FullEngineSim, FaultGame, OrderGame).
 * Numbers are grounded in lib/propulsion/fragments/unit5.js DETAIL_5:
 *   5.3: CD nozzle Me = 2.0, p0 = 195.6 kPa, T0 = 900 K, mdot = 40 kg/s,
 *        At = 0.10 m², Ae = 0.169 m², Te = 500 K, Ve = 896 m/s, pe = 25.0 kPa,
 *        ideally expanded at pa = 25 kPa, F ≈ 35.9 kN.
 *   5.2: critical pressure ratio (2/(γ+1))^(γ/(γ−1)) = 0.528 for air (γ = 1.4).
 *   5.9: reheat adds up to ~50% thrust for several times the fuel flow.
 *   FullEngineSim anchor (5.2 worked example): 17.5 kN at 50 kg/s,
 *        jet 600 m/s, inlet 250 m/s (50 × (600 − 250) = 17,500 N).
 * Where a model is simplified, the caption says so. */

/* ══════════════ 5.3 · CD nozzle — expansion states ══════════════ */
export function NozzleFlowLab({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [on, setOn] = usePlay(true);
  const [npr, setNpr] = useState(7.82); // nozzle pressure ratio p0/pa; 7.82 = ideally expanded
  const t = useTick(on, 1);
  const T0 = 900, MDOT = 40, AE = 0.169;
  const pa = 25.0; // fixed outside air at the design altitude; NPR varies because p0 varies
  const P0 = npr * pa; // 7.82 × 25 = 195.6 kPa at the design point
  const choked = npr >= 1 / 0.528; // critical ratio 0.528 → choking at p0/pa ≈ 1.89
  const me = choked ? 2.0 : Math.sqrt(5 * (Math.pow(npr, 0.2857) - 1)); // fixed-geometry CD nozzle: Me is fixed at 2.0 once choked
  const te = T0 / (1 + 0.2 * me * me);
  const ve = Math.round(me * Math.sqrt(1.4 * 287 * te)); // Me 2.0 → 896 m/s, Me 1.0 → 549 m/s
  const pe = choked ? P0 * Math.pow(1 + 0.2 * 4, -3.5) : pa; // choked: pe from the fixed area ratio; unchoked: pe adapts to pa
  const thrust = ((MDOT * ve + (pe - pa) * 1000 * AE) / 1000).toFixed(1);
  const state = Math.abs(pe - pa) < 1 ? "ideal" : pe > pa ? "under" : "over";
  const STATE = {
    under: { label: "UNDER-EXPANDED", color: "#22d3ee", note: `Exit pressure (${pe.toFixed(1)} kPa) is above the outside air (${pa.toFixed(1)} kPa) — the jet keeps expanding outside the nozzle in a wide plume, wasting thrust. Thrust ≈ ${thrust} kN.` },
    ideal: { label: "IDEALLY EXPANDED", color: accent, note: `Exit pressure equals the outside air (${pe.toFixed(1)} kPa). Clean jet, no shocks, no wasted expansion. Thrust ≈ ${thrust} kN.` },
    over: { label: "OVER-EXPANDED", color: "#ff8a65", note: `Exit pressure (${pe.toFixed(1)} kPa) is below the outside air (${pa.toFixed(1)} kPa) — the jet is squeezed too far, shock diamonds form and the flow can separate from the wall. Thrust ≈ ${thrust} kN.` },
  };
  const st = STATE[state];
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Nozzle pressure ratio p₀ / pₐ</label>
        <input type="range" min="1.2" max="10" step="0.05" value={npr} onChange={(e) => setNpr(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>{npr.toFixed(2)} : 1</span>
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={`${st.note} Choking starts at p₀/pₐ = 1/0.528 ≈ 1.89.`}>
        <svg viewBox="0 0 340 150" className="v-svg">
          <path d="M20 50 L120 66 L150 71 L230 58 L230 92 L150 79 L120 84 L20 100 Z" fill="#141a10" stroke={accent} />
          <line x1="150" y1="68" x2="150" y2="82" stroke={accent2} strokeWidth="2" />
          <text x="150" y="96" fontSize="7" fill={accent2} textAnchor="middle">throat (Mach 1)</text>
          <text x="20" y="40" fontSize="7.5" fill="#9fb38a">p₀ = {P0.toFixed(1)} kPa · T₀ = 900 K · ṁ = 40 kg/s</text>
          {Array.from({ length: 12 }).map((_, i) => {
            const f = ((t * 0.5 + i / 12) % 1);
            return <circle key={i} cx={24 + f * 202} cy={75 + Math.sin(i * 2) * (6 + f * 2)} r={1.6 + f * 1.8} fill={heat(0.3 + f * 0.5)} opacity="0.9" />;
          })}
          {/* plume: flares when under-expanded, pinched with shock diamonds when over */}
          {state === "over" && [0, 1, 2].map((i) => (
            <path key={i} d={`M${246 + i * 22} 66 L${258 + i * 22} 75 L${246 + i * 22} 84 L${234 + i * 22} 75 Z`} fill="none" stroke="#ff8a65" strokeWidth="1.5" opacity="0.9" />
          ))}
          {Array.from({ length: 6 }).map((_, i) => {
            const f = ((t * 0.9 + i / 6) % 1);
            const spread = state === "under" ? 14 * f : state === "over" ? -5 * f : 5 * f;
            return <circle key={"p" + i} cx={234 + f * 96} cy={75 + Math.sin(i * 1.8) * (2 + Math.abs(spread) * 0.4)} r={2 + f * 2} fill={heat(0.85)} opacity={1 - f * 0.6} />;
          })}
          <g transform="translate(20,124)">
            <rect x="0" y="-11" width="118" height="15" rx="7" fill={st.color} />
            <text x="59" y="0" fontSize="8" fill="#141a10" textAnchor="middle" fontWeight="700">{st.label}</text>
            <text x="126" y="0" fontSize="8" fill="#c8d6b8">Me {me.toFixed(2)} · Ve {ve} m/s · pe {pe.toFixed(1)} · pa {pa.toFixed(1)} kPa · F {thrust} kN</text>
          </g>
        </svg>
      </VStage>
      <div className="v-cap">Simplified teaching model — not a real engine deck.</div>
    </div>
  );
}

/* ══════════════ 5.8 · Thrust reverser — deploy it ══════════════ */
const REV = {
  cascade: { label: "Cascade", rev: 38, fwd: 25, note: "Cowl slides back, blocker doors close the bypass duct, cold fan air turns forward through cascades — the modern airliner standard." },
  clamshell: { label: "Clamshell", rev: 48, fwd: 0, note: "Two doors swing across the hot exhaust and deflect the whole core jet forward. Simple, strong — but heavy and hot." },
  bucket: { label: "Bucket", rev: 44, fwd: 5, note: "Two half-bucket doors close behind the nozzle and scoop the hot jet forward — business jets and older aircraft." },
};
export function ReverserDeploy({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [type, setType] = useState("cascade");
  const [target, setTarget] = useState(0); // 0 stowed, 1 deployed
  const [p, setP] = useState(0); // animated deployment 0..1
  const [on, setOn] = usePlay(true);
  const t = useTick(on, 1);
  useEffect(() => {
    const id = setInterval(() => setP((v) => {
      const d = target - v;
      return Math.abs(d) < 0.03 ? target : v + Math.sign(d) * 0.04;
    }), 40);
    return () => clearInterval(id);
  }, [target]);
  const cfg = REV[type];
  const revPct = Math.round(cfg.rev * p); // reverse thrust, % of landing thrust
  const fwdPct = Math.round(100 - (100 - cfg.fwd) * p); // forward thrust remaining, %
  const net = fwdPct - revPct; // negative = retarding
  const status = p === 0 ? "STOWED" : p === 1 ? "DEPLOYED — ground only" : target === 1 ? "DEPLOYING…" : "STOWING…";
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={type} onChange={setType} options={Object.entries(REV).map(([v, c]) => ({ v, label: c.label }))} />
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={`${cfg.note} ${status}. Reverse thrust ${revPct}% · forward thrust remaining ${fwdPct}% · net ${net >= 0 ? "+" : ""}${net}% (${net < 0 ? "retarding the aircraft" : "still pushing forward"}).`}>
        <svg viewBox="0 0 340 150" className="v-svg">
          <rect x="90" y="55" width="130" height="40" rx="8" fill="#141a10" stroke={accent} />
          <text x="155" y="79" fontSize="7.5" fill="#9fb38a" textAnchor="middle">engine</text>
          {/* translating cowl slides back as it deploys (cascade) */}
          <rect x={220 + p * 22} y="55" width="46" height="40" fill="none" stroke={accent2} strokeDasharray="4 3" opacity={0.4 + p * 0.6} />
          {/* blocker doors / buckets swing across the duct with deployment */}
          <g transform={`translate(220,75) rotate(${-p * 68})`}>
            <line x1="0" y1="0" x2="34" y2="0" stroke={accent} strokeWidth="5" strokeLinecap="round" />
          </g>
          <g transform={`translate(220,75) rotate(${p * 68})`}>
            <line x1="0" y1="0" x2="34" y2="0" stroke={accent} strokeWidth="5" strokeLinecap="round" />
          </g>
          {/* cascade vanes appear when deployed */}
          {p > 0.3 && [228, 240, 252].map((x) => (
            <line key={x} x1={x} y1="58" x2={x - 8} y2="72" stroke={accent} strokeWidth="2.5" opacity={p} />
          ))}
          {/* reversed flow, forward — grows with deployment */}
          {p > 0.05 && Array.from({ length: 6 }).map((_, i) => {
            const f = ((t * 0.8 + i / 6) % 1);
            return <circle key={i} cx={225 - f * 110 * p} cy={52 - f * 10} r="2.2" fill={type === "cascade" ? "#60a5fa" : heat(0.75)} opacity={(1 - f * 0.6) * p} />;
          })}
          {/* residual forward jet shrinks as the reverser deploys */}
          {Array.from({ length: 4 }).map((_, i) => {
            const f = ((t * 0.9 + i / 4) % 1);
            return <circle key={"f" + i} cx={266 + f * 60} cy={75 + Math.sin(i) * 3} r={1 + f * (1 + fwdPct / 60)} fill={heat(0.7)} opacity={(1 - f * 0.6) * (fwdPct / 100)} />;
          })}
          <text x="20" y="132" fontSize="8" fill="#c8d6b8">weight-on-wheels unlocks it · fail-safe stows · stow before taxi speed</text>
        </svg>
      </VStage>
      <div className="ge-thr" style={{ marginTop: 8 }}>
        <button className="gtem-btn" disabled={target === 1} onClick={() => setTarget(1)} style={{ background: target === 1 ? undefined : accent }}>Deploy reverser</button>
        <button className="gtem-btn" disabled={target === 0} onClick={() => setTarget(0)}>Stow</button>
        <span style={{ color: p === 1 ? "#ff8a65" : accent }}>{status}</span>
      </div>
      <div className="v-cap">Simplified teaching model — not a real engine deck.</div>
    </div>
  );
}

/* ══════════════ 5.9 · Afterburner — light the reheat ══════════════ */
export function AfterburnerLab({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [lit, setLit] = useState(false);
  const [thr, setThr] = useState(100);
  const [on, setOn] = usePlay(true);
  const t = useTick(on, 1);
  const dryF = (20 * thr) / 100; // dry thrust, kN (20 kN at full dry power)
  const thrust = lit ? dryF * 1.5 : dryF; // lesson: reheat adds up to ~50%
  const fuel = lit ? 2.9 * (thr / 100) : 0.9 * (thr / 100); // kg/s — several times the dry rate
  const egt = Math.round(lit ? 940 : 620); // °C, jet-pipe gas temperature
  const Bar = ({ label, val, max, unit, color }) => (
    <div className="pc-row">
      <span className="pc-lab">{label}</span>
      <div className="pc-track"><div className="pc-fill" style={{ width: `${Math.min(100, (val / max) * 100)}%`, background: color }} /></div>
      <span className="pc-val" style={{ color }}>{val.toFixed(val < 10 ? 1 : 0)} <em>{unit}</em></span>
    </div>
  );
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Throttle (dry)</label>
        <input type="range" min="40" max="100" value={thr} onChange={(e) => setThr(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>{thr}%</span>
        <button className="gtem-btn" onClick={() => setLit((v) => !v)} style={{ background: lit ? "#ff5722" : accent }}>
          {lit ? "Cut reheat" : "Light afterburner"}
        </button>
      </div>
      <VStage label={lit
        ? `REHEAT LIT — thrust ${thrust.toFixed(1)} kN (+50% on dry ${dryF.toFixed(1)} kN), but fuel flow ${fuel.toFixed(1)} kg/s is ${((2.9 / 0.9)).toFixed(1)}× the dry rate. Short bursts only.`
        : `Dry thrust ${dryF.toFixed(1)} kN. Light the afterburner and the jet pipe burns the turbine exhaust's unused oxygen — up to ~50% more thrust for several times the fuel.`}>
        <svg viewBox="0 0 340 130" className="v-svg">
          <rect x="20" y="45" width="120" height="40" rx="8" fill="#141a10" stroke="#3a4a2e" />
          <text x="80" y="69" fontSize="7.5" fill="#9fb38a" textAnchor="middle">turbine</text>
          {/* jet pipe with spray bars + flame holders */}
          <rect x="140" y="50" width="150" height="30" fill="#101a1c" stroke={accent} />
          {[160, 190, 220].map((x) => <line key={x} x1={x} y1="50" x2={x} y2="80" stroke={accent2} strokeWidth="1.5" opacity="0.7" />)}
          <text x="215" y="42" fontSize="7" fill="#9fb38a" textAnchor="middle">spray bars · flame holders</text>
          {/* reheat flame, flickering, only when lit */}
          {lit && <ellipse cx="215" cy="65" rx={52 + Math.sin(t * 9) * 4} ry={11 + Math.sin(t * 7) * 2} fill="#ff7a1a" opacity="0.75" />}
          {lit && Array.from({ length: 7 }).map((_, i) => {
            const f = ((t * 1.1 + i / 7) % 1);
            return <circle key={i} cx={250 + f * 80} cy={65 + Math.sin(i * 2) * 5} r={2.5 + f * 2.5} fill={heat(0.85)} opacity={1 - f * 0.5} />;
          })}
          {!lit && Array.from({ length: 4 }).map((_, i) => {
            const f = ((t * 0.7 + i / 4) % 1);
            return <circle key={"d" + i} cx={250 + f * 70} cy={65 + Math.sin(i) * 3} r={2} fill={heat(0.6)} opacity={1 - f * 0.6} />;
          })}
          {/* nozzle opens wide with reheat */}
          <line x1="290" y1="50" x2={290 + (lit ? 14 : 6)} y2="44" stroke={accent} strokeWidth="3" />
          <line x1="290" y1="80" x2={290 + (lit ? 14 : 6)} y2="86" stroke={accent} strokeWidth="3" />
          <text x="20" y="108" fontSize="8" fill="#c8d6b8">the variable nozzle must open in step with reheat, or back pressure surges the engine</text>
        </svg>
      </VStage>
      <div className="pc-panel" style={{ marginTop: 8 }}>
        <Bar label="Thrust" val={thrust} max={30} unit="kN" color={accent} />
        <Bar label="Fuel flow" val={fuel} max={3} unit="kg/s" color="#ff8a65" />
        <Bar label="EGT" val={egt} max={1000} unit="°C" color="#ffb020" />
      </div>
      <div className="v-cap">Simplified teaching model — not a real engine deck.</div>
    </div>
  );
}

/* ══════════════ Overview · Full-engine simulator ══════════════ */
const STN = [
  { k: "intake", label: "Intake", go: "2.1" },
  { k: "comp", label: "Compressor", go: "3.1" },
  { k: "comb", label: "Combustor", go: "3.6" },
  { k: "turb", label: "Turbine", go: "4.1" },
  { k: "noz", label: "Nozzle", go: "5.1" },
];
export function FullEngineSim({ accent = "#22c55e", accent2 = "#86efac", go }) {
  const [thr, setThr] = useState(100);
  const [alt, setAlt] = useState(0); // metres
  const [mach, setMach] = useState(0.735); // 0.735 × 340 ≈ 250 m/s inlet — the lesson anchor
  const rho = Math.pow(1 - alt / 44300, 4.26); // density ratio vs sea level
  const pa = 101.3 * Math.pow(1 - alt / 44300, 5.26); // ambient pressure, kPa
  const a = 340 - alt * 0.004; // speed of sound, m/s (approx)
  const vi = Math.round(mach * a); // inlet velocity
  const mdot = 50 * (thr / 100) * rho; // kg/s — 50 kg/s at full throttle, sea level
  const vj = 250 + (thr / 100) * 350; // jet velocity — 600 m/s at full throttle
  const thrust = Math.max(0, ((mdot * (vj - vi)) / 1000)); // kN; 17.5 kN at the lesson anchor
  const sfc = 0.85 - thr * 0.0025; // kg fuel / kgf·h, improves with throttle
  const fuel = Math.round(sfc * (thrust * 1000 / 9.81)); // kg/h
  const egt = Math.round(380 + thr * 5.2); // °C
  const pr = 1 + (thr / 100) * 19; // compressor pressure ratio, up to 20:1
  const pIn = pa * Math.pow(1 + 0.2 * mach * mach, 3.5); // ram pressure at the intake
  const pStn = [
    { ...STN[0], P: pIn },
    { ...STN[1], P: pIn * pr },
    { ...STN[2], P: pIn * pr * 0.96 },
    { ...STN[3], P: pIn * pr * 0.35 },
    { ...STN[4], P: pa * 1.05 },
  ];
  const maxP = Math.max(...pStn.map((s) => s.P));
  const Slider = ({ label, v, set, min, max, step, fmt }) => (
    <label className="pc-ctl"><span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(+e.target.value)} style={{ accentColor: accent }} />
      <b style={{ color: accent }}>{fmt(v)}</b>
    </label>
  );
  return (
    <div>
      <div className="pc-panel" style={{ marginBottom: 8 }}>
        <Slider label="Throttle" v={thr} set={setThr} min={20} max={100} step={1} fmt={(v) => `${v}%`} />
        <Slider label="Altitude" v={alt} set={setAlt} min={0} max={12000} step={500} fmt={(v) => `${(v / 1000).toFixed(1)} km`} />
        <Slider label="Mach" v={mach} set={setMach} min={0} max={0.9} step={0.005} fmt={(v) => `M ${v.toFixed(2)}`} />
      </div>
      <VStage label={`Thrust ${thrust.toFixed(1)} kN = ${mdot.toFixed(0)} kg/s × (${vj.toFixed(0)} − ${vi} m/s). At full throttle, sea level, Mach 0.74 this is the lesson anchor: 50 kg/s, 600 m/s jet, 250 m/s inlet → 17.5 kN.`}>
        <svg viewBox="0 0 340 150" className="v-svg">
          {pStn.map((s, i) => {
            const x = 24 + i * 64;
            const w = Math.max(6, (Math.log10(s.P) / Math.log10(maxP)) * 100);
            return (
              <g key={s.k}>
                <rect x={x} y={130 - w} width="34" height={w} rx="4" fill={i === 2 ? "#ff8a65" : accent} opacity="0.9" />
                <text x={x + 17} y={130 - w - 5} fontSize="7.5" fill="#f3e9e2" textAnchor="middle" fontWeight="700">{s.P.toFixed(0)}</text>
                <text x={x + 17} y="144" fontSize="7" fill="#9fb38a" textAnchor="middle">{s.label}</text>
              </g>
            );
          })}
          <line x1="14" y1="130" x2="330" y2="130" stroke="#3a4a2e" />
          <text x="170" y="14" fontSize="8" fill="#c8d6b8" textAnchor="middle">station pressures, kPa (log scale) — tap a station to open its session</text>
        </svg>
      </VStage>
      <div className="ge-thr" style={{ marginTop: 8, flexWrap: "wrap" }}>
        {pStn.map((s) => go
          ? <button key={s.k} className="gtem-btn" onClick={() => go(s.go)}>{s.label} → {s.go}</button>
          : <span key={s.k} className="v-chip">{s.label}</span>)}
      </div>
      <div className="pc-panel" style={{ marginTop: 8 }}>
        <div className="pc-out">
          <div className="pc-row"><span className="pc-lab">Thrust</span><span className="pc-val" style={{ color: accent }}>{thrust.toFixed(1)} <em>kN</em></span></div>
          <div className="pc-row"><span className="pc-lab">SFC</span><span className="pc-val" style={{ color: accent2 }}>{sfc.toFixed(2)} <em>kg/kgf·h</em></span></div>
          <div className="pc-row"><span className="pc-lab">Fuel flow</span><span className="pc-val">{fuel.toLocaleString()} <em>kg/h</em></span></div>
          <div className="pc-row"><span className="pc-lab">EGT</span><span className="pc-val" style={{ color: "#ff8a65" }}>{egt} <em>°C</em></span></div>
        </div>
      </div>
      <div className="v-cap">Simplified teaching model — not a real engine deck.</div>
    </div>
  );
}

/* ══════════════ Overview · Fault-finding game (4 scenarios) ══════════════ */
const FAULTS = [
  { title: "Hot start", gauges: [["EGT", "980 °C — rising fast", 0.95], ["N2", "28% — slow", 0.28], ["Fuel flow", "high", 0.8], ["Oil pressure", "55 psi — normal", 0.7]],
    options: ["Too much fuel at light-up — over-fuelling", "Oil pump failure", "Compressor surge from a rapid throttle slam", "Weak starter motor"], correct: 0, diag: "Hot start",
    why: "Excess fuel (or a late light-up) burns in a slow-spooling engine, so EGT rockets past the limit while N2 is still low. Cut the fuel, motor the engine to cool it, then retry." },
  { title: "Surge on acceleration", gauges: [["EGT", "spiking", 0.9], ["N2", "fluctuating", 0.5], ["Thrust", "falling", 0.2], ["Sound", "loud bang", 1]],
    options: ["Oil leak", "Compressor surge — the operating point crossed the surge line", "Weak starter motor", "Fuel contamination"], correct: 1, diag: "Compressor surge",
    why: "A rapid throttle push (or a bleed/valve fault) pushed the operating point over the surge line — flow reverses with a bang, EGT spikes and thrust falls. Retard the throttle and stabilise." },
  { title: "Hung start", gauges: [["N2", "25% — stuck", 0.25], ["EGT", "450 °C — steady", 0.45], ["Fuel flow", "normal", 0.5], ["Oil pressure", "50 psi — normal", 0.65]],
    options: ["Weak starter / low bleed-air pressure", "Over-fuelling at light-up", "Oil leak", "Blocked fuel nozzle"], correct: 0, diag: "Hung start",
    why: "The starter (or its bleed air) cannot spin the engine fast enough for it to self-sustain, so N2 hangs below idle speed with a steady, moderate EGT. Abort, then check the starter and bleed supply." },
  { title: "Low oil pressure", gauges: [["Oil pressure", "15 psi — LOW", 0.15], ["Oil temperature", "rising", 0.8], ["N2", "98% — normal", 0.98], ["EGT", "640 °C — normal", 0.6]],
    options: ["Oil leak or oil-pump failure", "Hot start", "Compressor surge", "Hung start"], correct: 0, diag: "Low oil pressure",
    why: "Bearings live on oil pressure — a leak or a failing pump starves them. Shut down before the bearings are damaged; do not run it to 'see if it recovers'." },
];
export function FaultGame({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const done = idx >= FAULTS.length;
  const sc = FAULTS[idx];
  const restart = () => { setIdx(0); setPicked(null); setScore(0); };
  const pick = (i) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === sc.correct) setScore((s) => s + 1);
  };
  if (done) {
    return (
      <VStage label={`Final score: ${score} / 4. ${score === 4 ? "Clean sheet — you read every gauge right." : score >= 2 ? "Solid — review the ones you missed and run it again." : "Keep practising — the gauges tell the story before the damage does."}`}>
        <div className="pc-panel">
          <div style={{ fontSize: 28, fontWeight: 700, color: accent }}>{score} / 4</div>
          <button className="gtem-btn" onClick={restart} style={{ background: accent }}>Play again</button>
        </div>
      </VStage>
    );
  }
  return (
    <div>
      <VStage label={`Scenario ${idx + 1} of 4: ${sc.title} — read the gauges, then pick the cause. Score so far: ${score}.`}>
        <div className="pc-panel">
          {sc.gauges.map(([lab, val, f]) => (
            <div className="pc-row" key={lab}>
              <span className="pc-lab">{lab}</span>
              <div className="pc-track"><div className="pc-fill" style={{ width: `${f * 100}%`, background: f > 0.85 ? "#ff5722" : accent }} /></div>
              <span className="pc-val" style={{ color: f > 0.85 ? "#ff8a65" : undefined }}>{val}</span>
            </div>
          ))}
        </div>
      </VStage>
      <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
        {sc.options.map((o, i) => {
          const isRight = picked !== null && i === sc.correct;
          const isWrong = picked === i && i !== sc.correct;
          return (
            <button key={i} className="gtem-opt" onClick={() => pick(i)} disabled={picked !== null}
              style={{ background: isRight ? accent : isWrong ? "#ff5722" : undefined, color: isRight || isWrong ? "#141a10" : undefined, textAlign: "left" }}>
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="pc-panel" style={{ marginTop: 8 }}>
          <div style={{ fontWeight: 700, color: picked === sc.correct ? accent : "#ff8a65" }}>
            {picked === sc.correct ? "✓ Correct" : "✗ Not that one"} — {sc.diag}
          </div>
          <div style={{ fontSize: 13 }}>{sc.why}</div>
          <button className="gtem-btn" onClick={() => { setIdx((v) => v + 1); setPicked(null); }} style={{ background: accent }}>
            {idx === FAULTS.length - 1 ? "See my score" : "Next scenario"}
          </button>
        </div>
      )}
      <div className="v-cap">Simplified teaching model — not a real engine deck.</div>
    </div>
  );
}

/* ══════════════ Overview · Order game: airflow order + label the cross-section ══════════════ */
const PARTS = ["Intake", "Compressor", "Combustor", "Turbine", "Nozzle"];
const SHUFFLED = ["Turbine", "Intake", "Nozzle", "Combustor", "Compressor"];
const PROMPTS = ["Combustor", "Nozzle", "Intake", "Turbine", "Compressor"];
const ZONES = [
  { k: "Intake", x: 20, w: 52, d: "M20 55 L72 62 L72 88 L20 95 Z" },
  { k: "Compressor", x: 78, w: 58, d: "M78 58 L136 62 L136 88 L78 92 Z" },
  { k: "Combustor", x: 142, w: 56, d: "M142 52 L198 56 L198 94 L142 98 Z" },
  { k: "Turbine", x: 204, w: 56, d: "M204 58 L260 62 L260 88 L204 92 Z" },
  { k: "Nozzle", x: 266, w: 54, d: "M266 64 L320 70 L320 80 L266 86 Z" },
];
export function OrderGame({ accent = "#22c55e", accent2 = "#86efac", session }) {
  const [placed, setPlaced] = useState([]);
  const [round, setRound] = useState(1);
  const [r2i, setR2i] = useState(0); // labelling prompt index
  const [r2Score, setR2Score] = useState(0);
  const [fb, setFb] = useState("");
  const score1 = placed.filter((p, i) => p === PARTS[i]).length;
  const done1 = placed.length === PARTS.length;
  const done2 = r2i >= PROMPTS.length;
  const restart = () => { setPlaced([]); setRound(1); setR2i(0); setR2Score(0); setFb(""); };
  const tapZone = (k) => {
    if (done2) return;
    const target = PROMPTS[r2i];
    if (k === target) { setR2Score((s) => s + 1); setFb(`✓ Correct — that is the ${target}.`); }
    else setFb(`✗ That is the ${k} — the ${target} is elsewhere.`);
    setR2i((v) => v + 1);
  };
  return (
    <div>
      {round === 1 && (
        <>
          <VStage label={done1
            ? `Round 1 done — you placed ${score1} of 5 in the right slot. Air flows: ${PARTS.join(" → ")}.`
            : "Round 1 — tap the parts in airflow order, first to last. Air enters at the front and leaves at the back."}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {SHUFFLED.map((p) => {
                const used = placed.includes(p);
                return <button key={p} className="gtem-btn" disabled={used} onClick={() => setPlaced((v) => [...v, p])}
                  style={{ opacity: used ? 0.35 : 1 }}>{p}</button>;
              })}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {PARTS.map((_, i) => (
                <span key={i} className="v-chip" style={{ borderColor: placed[i] ? accent : undefined, color: placed[i] === PARTS[i] ? accent : placed[i] ? "#ff8a65" : undefined }}>
                  {i + 1}. {placed[i] || "…"}
                </span>
              ))}
            </div>
          </VStage>
          {done1 && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 13, marginBottom: 6 }}>Correct order: {PARTS.join(" → ")}</div>
              <button className="gtem-btn" onClick={() => setRound(2)} style={{ background: accent }}>Round 2 — label the cross-section →</button>
            </div>
          )}
        </>
      )}
      {round === 2 && !done2 && (
        <VStage label={`Round 2 — tap the ${PROMPTS[r2i]} on the engine diagram. (${r2i} of 5 labelled · round-2 score ${r2Score})`}>
          <svg viewBox="0 0 340 130" className="v-svg">
            {ZONES.map((z, i) => (
              <g key={z.k} onClick={() => tapZone(z.k)} style={{ cursor: "pointer" }}>
                <path d={z.d} fill="#141a10" stroke={accent} strokeWidth="1.5" />
                {z.k === "Combustor" && <ellipse cx="170" cy="75" rx="12" ry="8" fill="#ff7a1a" opacity="0.8" />}
                {z.k === "Compressor" && [92, 108, 124].map((x) => <line key={x} x1={x} y1="62" x2={x} y2="88" stroke={accent2} strokeWidth="2" />)}
                {z.k === "Turbine" && [218, 234, 250].map((x) => <line key={x} x1={x} y1="62" x2={x} y2="88" stroke="#ff8a65" strokeWidth="2" />)}
                <text x={z.x + z.w / 2} y="116" fontSize="10" fill={accent2} textAnchor="middle" fontWeight="700">{i + 1}</text>
              </g>
            ))}
          </svg>
          {fb && <div style={{ fontSize: 13, marginTop: 4 }}>{fb}</div>}
        </VStage>
      )}
      {round === 2 && done2 && (
        <VStage label={`Finished! Round 1 (airflow order): ${score1} / 5 · Round 2 (labelling): ${r2Score} / 5 · Total ${score1 + r2Score} / 10. Correct airflow order: ${PARTS.join(" → ")}.`}>
          <div className="pc-panel">
            <div style={{ fontSize: 28, fontWeight: 700, color: accent }}>{score1 + r2Score} / 10</div>
            <button className="gtem-btn" onClick={restart} style={{ background: accent }}>Play again</button>
          </div>
        </VStage>
      )}
      {round === 1 && <button className="gtem-btn" onClick={restart} style={{ marginTop: 8 }}>Restart</button>}
      {round === 2 && !done2 && <button className="gtem-btn" onClick={restart} style={{ marginTop: 8 }}>Restart</button>}
    </div>
  );
}
