"use client";
/* Aerospace Propulsion — Unit III visuals (Compressors & Combustion Chambers).
 * Accent #84cc16. Numbers come from lib/propulsion/fragments/unit3.js DETAIL_3:
 * 3.2 worked example U2 = 400 m/s, σ = 0.9 → 144 kJ/kg, PR ≈ 3.44;
 * 3.4 worked check U = 250 m/s, ΔCw = 70 m/s → 17.5 kJ/kg, PR ≈ 1.20 per stage;
 * 3.12 worked example T03 = 700 K, T04 = 1400 K, Tmax = 1540 K → PF = 0.20. */
import { useState } from "react";
import { PlayPill, VStage, Seg, useTick, usePlay, heat } from "./index";

/* ══════════════ 3.1 · Centrifugal compressor — principle ══════════════ */
export function CentrifugalPrinciple({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [on, setOn] = usePlay(true);
  const [rpm, setRpm] = useState(25000);
  const t = useTick(on, 1);
  // tip speed U2 = ω·r with r = 0.15 m; at 25,000 rpm ≈ 393 m/s, near the lesson's 400 m/s
  const u2 = Math.round((rpm * 2 * Math.PI) / 60 * 0.15);
  const w = u2 * 0.9 * u2; // σ = 0.9, no inlet whirl: W = U2·Cw2
  const dT = w / 1005;
  const pr = Math.pow((288 + 0.85 * dT) / 288, 3.5);
  return (
    <div>
      <div className="v-slider"><span>Impeller speed</span>
        <input type="range" min="10000" max="50000" step="1000" value={rpm} onChange={(e) => setRpm(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{(rpm / 1000).toFixed(0)}k rpm</b></div>
      <VStage pill={<PlayPill on={on} set={setOn} label="Spin" />}
        label={`Air enters at the eye, is flung outward by the spinning impeller, then slowed in the diffuser so speed becomes pressure. Tip speed ${u2} m/s → pressure ratio ≈ ${pr.toFixed(2)}.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          <circle cx="110" cy="75" r="58" fill="#141a0c" stroke={accent} opacity="0.7" />
          <g transform="translate(110,75)">
            {Array.from({ length: 10 }).map((_, i) => (
              <path key={i} d="M0 0 Q16 -4 34 6" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.85"
                transform={`rotate(${(t * (rpm / 150) + i * 36) % 360})`} />
            ))}
            <circle r="10" fill="#1c2410" stroke={accent2} />
            <text y="3" fontSize="7" fill={accent2} textAnchor="middle">eye</text>
          </g>
          {Array.from({ length: 10 }).map((_, i) => {
            const f = ((t * 0.7 + i / 10) % 1);
            const ang = (i / 10) * Math.PI * 2 + t * 0.6;
            const rad = 12 + f * 48;
            return <circle key={i} cx={110 + Math.cos(ang) * rad} cy={75 + Math.sin(ang) * rad} r={1.6 + f * 1.4} fill={heat(0.1 + f * 0.35)} opacity={1 - f * 0.3} />;
          })}
          <path d="M168 30 L252 42 L252 108 L168 120 Z" fill="#10160a" stroke={accent2} />
          <text x="210" y="24" fontSize="7.5" fill={accent2} textAnchor="middle">diffuser — slows air, raises pressure</text>
          <text x="210" y="140" fontSize="7.5" fill="#8aa06a" textAnchor="middle">manifold → combustor</text>
          {Array.from({ length: 5 }).map((_, i) => {
            const f = ((t * 0.5 + i / 5) % 1);
            return <circle key={"d" + i} cx={172 + f * 76} cy={75 + Math.sin(i * 2) * 10} r={2 + f} fill={heat(0.45 + f * 0.2)} opacity="0.9" />;
          })}
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Tip speed <b style={{ color: accent }}>{u2} m/s</b></span>
        <span className="v-chip">Work <b style={{ color: accent }}>{(w / 1000).toFixed(0)} kJ/kg</b></span>
        <span className="v-chip">Pressure ratio <b style={{ color: accent }}>{pr.toFixed(2)}</b></span>
      </div>
    </div>
  );
}

/* ══════════════ 3.2 · Centrifugal compressor — performance ══════════════ */
export function CentrifugalPerf({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [sigma, setSigma] = useState(0.9);
  const U2 = 400; // m/s, lesson worked example
  const cw2 = sigma * U2;
  const w = U2 * cw2 / 1000; // kJ/kg
  const dT = (U2 * cw2) / 1005;
  const pr = Math.pow((288 + 0.85 * dT) / 288, 3.5);
  return (
    <div>
      <div className="v-slider"><span>Slip factor σ</span>
        <input type="range" min="0.8" max="1" step="0.01" value={sigma} onChange={(e) => setSigma(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{sigma.toFixed(2)}</b></div>
      <VStage label={`Lesson example: tip speed 400 m/s, no inlet whirl. The air never quite keeps up with the blade tips — slip trims the whirl velocity, the work and the pressure ratio.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          <line x1="40" y1="130" x2="300" y2="130" stroke="#3a4a22" />
          <text x="300" y="144" fontSize="7.5" fill="#8aa06a" textAnchor="end">slip factor σ →</text>
          <text x="46" y="16" fontSize="7.5" fill="#8aa06a">work / pressure ratio</text>
          {/* work bar */}
          <rect x="50" y={130 - (w / 180) * 100} width="70" height={(w / 180) * 100} rx="4" fill={accent} opacity="0.9" />
          <text x="85" y={120 - (w / 180) * 100} fontSize="8" fill={accent} textAnchor="middle">{w.toFixed(0)} kJ/kg</text>
          <text x="85" y="144" fontSize="7" fill="#8aa06a" textAnchor="middle">work</text>
          {/* pressure ratio bar */}
          <rect x="170" y={130 - (pr / 4.5) * 100} width="70" height={(pr / 4.5) * 100} rx="4" fill={accent2} opacity="0.9" />
          <text x="205" y={120 - (pr / 4.5) * 100} fontSize="8" fill={accent2} textAnchor="middle">{pr.toFixed(2)}</text>
          <text x="205" y="144" fontSize="7" fill="#8aa06a" textAnchor="middle">pressure ratio</text>
          {/* σ = 1 marker note */}
          <text x="160" y="30" fontSize="7.5" fill="#c8b9af" textAnchor="middle">σ = 1 would mean no slip — air leaves at full tip speed</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Cw2 = σ × 400 = <b style={{ color: accent }}>{cw2.toFixed(0)} m/s</b></span>
        <span className="v-chip">Work <b style={{ color: accent }}>{w.toFixed(0)} kJ/kg</b></span>
        <span className="v-chip">ΔT₀ <b style={{ color: accent }}>{dT.toFixed(1)} K</b></span>
        <span className="v-chip">Pressure ratio <b style={{ color: accent }}>{pr.toFixed(2)}</b></span>
      </div>
      <p className="v-fact">At σ = 0.90 the lesson's worked example gives exactly 144 kJ/kg and a pressure ratio of 3.44.</p>
    </div>
  );
}

/* ══════════════ 3.3 · Axial compressor — principle ══════════════ */
export function AxialPrinciple({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [stages, setStages] = useState(6);
  const perStage = 1.2; // lesson: one axial stage gives ≈ 1.15–1.25
  const overall = Math.pow(perStage, stages);
  return (
    <div>
      <div className="v-slider"><span>Number of stages</span>
        <input type="range" min="1" max="10" step="1" value={stages} onChange={(e) => setStages(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{stages}</b></div>
      <VStage label={`One stage = one rotor (does the work) + one stator (diffuses and straightens). Each stage adds only a small rise, so stages stack — ${stages} stage${stages > 1 ? "s" : ""} at 1.20 each give an overall ratio of ${overall.toFixed(2)}.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          <path d="M20 55 L300 62 L300 88 L20 95 Z" fill="#141a0c" stroke={accent} opacity="0.7" />
          {Array.from({ length: stages }).map((_, i) => {
            const x = 28 + i * (268 / stages);
            const w = 268 / stages;
            return (
              <g key={i}>
                <rect x={x + 1} y="58" width={Math.max(6, w / 2 - 3)} height="34" rx="2" fill={accent} opacity="0.85" />
                <rect x={x + w / 2 + 1} y="62" width={Math.max(6, w / 2 - 3)} height="26" rx="2" fill={accent2} opacity="0.85" />
                <text x={x + w / 4} y="52" fontSize="7" fill={accent} textAnchor="middle">R{i + 1}</text>
                <text x={x + (3 * w) / 4} y="52" fontSize="7" fill={accent2} textAnchor="middle">S{i + 1}</text>
              </g>
            );
          })}
          {Array.from({ length: 8 }).map((_, i) => {
            const f = ((i / 8) + 0) % 1;
            return <circle key={i} cx={26 + f * 270} cy={75 + Math.sin(i * 2.4) * 4} r={1.8 + f * 1.6} fill={heat(0.1 + f * 0.35)} opacity="0.9" />;
          })}
          <text x="160" y="120" fontSize="7.5" fill="#8aa06a" textAnchor="middle">air flows straight through, parallel to the shaft</text>
          <text x="160" y="136" fontSize="7.5" fill="#8aa06a" textAnchor="middle">R = rotor (spins, adds energy) · S = stator (fixed, diffuses)</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Per stage <b style={{ color: accent }}>≈ 1.20</b></span>
        <span className="v-chip">Overall ratio <b style={{ color: accent }}>{overall.toFixed(2)}</b></span>
        <span className="v-chip">LP + HP spools let each group run at its best speed</span>
      </div>
    </div>
  );
}

/* ══════════════ 3.4 · Axial compressor — analysis ══════════════ */
export function AxialAnalysis({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [dcw, setDcw] = useState(70); // ΔCw in m/s, lesson worked check = 70
  const U = 250; // m/s blade speed at mean radius
  const w = U * dcw / 1000; // kJ/kg
  const dT = (U * dcw) / 1005;
  const pr = Math.pow((288 + 0.9 * dT) / 288, 3.5);
  const tri = (x0, y0, scale, flip) => {
    // velocity triangle: axial velocity Ca (vertical), whirl change (horizontal)
    const ca = 60, cw = dcw * scale;
    return (
      <g transform={`translate(${x0},${y0})`}>
        <line x1="0" y1="0" x2="0" y2={-ca} stroke="#60a5fa" strokeWidth="2.5" />
        <text x="-6" y={-ca / 2} fontSize="7" fill="#60a5fa" textAnchor="end">Ca</text>
        <line x1="0" y1={-ca} x2={flip ? -cw : cw} y2={-ca} stroke={accent} strokeWidth="2.5" />
        <text x={flip ? -cw / 2 : cw / 2} y={-ca - 5} fontSize="7" fill={accent} textAnchor="middle">ΔCw</text>
        <line x1="0" y1="0" x2={flip ? -cw : cw} y2={-ca} stroke={accent2} strokeWidth="1.5" strokeDasharray="3 2" />
        <text x={flip ? -cw / 2 - 4 : cw / 2 + 4} y={-ca / 2 + 10} fontSize="7" fill={accent2} textAnchor="middle">relative</text>
      </g>
    );
  };
  return (
    <div>
      <div className="v-slider"><span>Whirl change ΔCw across the rotor</span>
        <input type="range" min="30" max="110" step="5" value={dcw} onChange={(e) => setDcw(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{dcw} m/s</b></div>
      <VStage label={`Stage work = blade speed × whirl change: W = U × ΔCw. At the lesson's U = 250 m/s and ΔCw = 70 m/s, one stage gives 17.5 kJ/kg and a pressure ratio of 1.20.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {tri(70, 120, 0.55, false)}
          <text x="70" y="140" fontSize="7.5" fill="#8aa06a" textAnchor="middle">rotor inlet</text>
          {tri(220, 120, 0.55, true)}
          <text x="220" y="140" fontSize="7.5" fill="#8aa06a" textAnchor="middle">rotor outlet</text>
          <text x="160" y="24" fontSize="7.5" fill="#c8b9af" textAnchor="middle">bigger ΔCw → wider triangle → more work per stage</text>
          <text x="160" y="40" fontSize="7.5" fill="#8aa06a" textAnchor="middle">50% reaction splits the pressure rise equally: rotor + stator</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Work <b style={{ color: accent }}>{w.toFixed(1)} kJ/kg</b></span>
        <span className="v-chip">ΔT <b style={{ color: accent }}>{dT.toFixed(1)} K</b></span>
        <span className="v-chip">Stage pressure ratio <b style={{ color: accent }}>{pr.toFixed(2)}</b></span>
      </div>
    </div>
  );
}

/* ══════════════ 3.7 · Atomization ══════════════ */
export function AtomizationSpray({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [size, setSize] = useState(40); // droplet diameter in microns
  const evap = Math.round((size / 40) ** 2 * 10) / 10; // evaporation time scales with d², relative
  const fine = size <= 40;
  const cone = 18 + (100 - size) * 0.35; // finer spray → wider cone
  return (
    <div>
      <div className="v-slider"><span>Droplet size</span>
        <input type="range" min="10" max="100" step="5" value={size} onChange={(e) => setSize(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{size} µm — {fine ? "fine" : "coarse"}</b></div>
      <VStage label={fine
        ? "Fine mist: huge total surface area, so droplets evaporate in milliseconds and mix before the flame reaches them — clean, complete burn."
        : "Coarse drops: small surface area for their volume, so they evaporate slowly, burn late, smoke, and can reach the turbine still burning."}>
        <svg viewBox="0 0 320 150" className="v-svg">
          <rect x="20" y="66" width="26" height="18" rx="4" fill="#1c2410" stroke={accent} />
          <text x="33" y="77" fontSize="7" fill={accent2} textAnchor="middle">nozzle</text>
          <path d={`M46 70 L46 80 L${46 + 190} ${75 - cone} L${46 + 190} ${75 + cone} Z`} fill={accent} opacity="0.08" stroke={accent} strokeDasharray="3 3" />
          {Array.from({ length: 26 }).map((_, i) => {
            const f = ((i * 37) % 26) / 26;
            const spread = (f * cone) * (0.4 + ((i * 13) % 10) / 14);
            return <circle key={i} cx={50 + f * 190} cy={75 + (i % 2 ? spread : -spread)} r={Math.max(1, size / 22)} fill={heat(0.55 + f * 0.25)} opacity={0.9 - f * 0.4} />;
          })}
          <text x="230" y="140" fontSize="7.5" fill="#8aa06a" textAnchor="middle">spray cone — finer drops spread wider</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Droplets <b style={{ color: accent }}>{size} µm</b></span>
        <span className="v-chip">Relative evaporation time <b style={{ color: accent }}>×{evap}</b></span>
        <span className="v-chip">{fine ? "Burns cleanly" : "Smoky, late burn, carbon on liner"}</span>
      </div>
      <p className="v-fact">Higher fuel pressure and faster atomizing air give smaller droplets; cold, thick fuel gives larger ones — one reason cold starts are smokier.</p>
    </div>
  );
}

/* ══════════════ 3.9 · Types of combustion chambers ══════════════ */
const CHAMBERS = {
  can: {
    label: "Can (tubular)", pros: ["Easiest to develop — one can tested alone", "Damaged can replaced without touching the others", "Simple, rugged"],
    cons: ["Heaviest and longest", "Least uniform outlet temperature", "Needs interconnecting tubes"],
    note: "Separate cylindrical chambers in a ring, each with its own nozzle — the oldest design, still on small engines.",
  },
  cannular: {
    label: "Can-annular", pros: ["Lighter than pure cans", "Flame spreads can-to-can via cross-over tubes", "Still serviceable one tube at a time"],
    cons: ["Heavier than annular", "Less uniform than annular", "More parts than a single ring"],
    note: "Separate flame tubes inside one common annular casing — the compromise that powered many early jets.",
  },
  annular: {
    label: "Annular", pros: ["Lightest and shortest", "Most uniform temperature to the turbine", "Least cooling air for its size"],
    cons: ["Whole ring designed and tested as one piece", "A local problem affects the whole chamber", "Hardest to repair"],
    note: "One continuous ring-shaped chamber — the modern standard on airliner engines.",
  },
};
export function ChamberTypes({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [k, setK] = useState("annular");
  const c = CHAMBERS[k];
  return (
    <div>
      <Seg accent={accent} value={k} onChange={setK} options={Object.entries(CHAMBERS).map(([v, x]) => ({ v, label: x.label }))} />
      <VStage label={c.note}>
        <svg viewBox="0 0 320 130" className="v-svg">
          {k === "can" && Array.from({ length: 8 }).map((_, i) => {
            const ang = (i / 8) * Math.PI * 2;
            return <circle key={i} cx={160 + Math.cos(ang) * 46} cy={65 + Math.sin(ang) * 46} r="13" fill="#141a0c" stroke={accent} strokeWidth="2" />;
          })}
          {k === "cannular" && <>
            <circle cx="160" cy="65" r="56" fill="none" stroke={accent} strokeWidth="2" />
            {Array.from({ length: 8 }).map((_, i) => {
              const ang = (i / 8) * Math.PI * 2;
              return <circle key={i} cx={160 + Math.cos(ang) * 42} cy={65 + Math.sin(ang) * 42} r="11" fill="#141a0c" stroke={accent2} strokeWidth="1.5" />;
            })}
          </>}
          {k === "annular" && <>
            <circle cx="160" cy="65" r="56" fill="#141a0c" stroke={accent} strokeWidth="2" />
            <circle cx="160" cy="65" r="36" fill="#0d1206" stroke={accent2} strokeWidth="2" />
            <ellipse cx="160" cy="65" rx="46" ry="46" fill="none" stroke={accent2} strokeWidth="6" opacity="0.25" />
          </>}
          <text x="160" y="20" fontSize="8" fill={accent} textAnchor="middle">{c.label}</text>
        </svg>
      </VStage>
      <div className="v-row">
        <div><b style={{ color: accent }}>Strengths</b><ul>{c.pros.map((p) => <li key={p}>{p}</li>)}</ul></div>
        <div><b style={{ color: "#ff8a65" }}>Trade-offs</b><ul>{c.cons.map((p) => <li key={p}>{p}</li>)}</ul></div>
      </div>
    </div>
  );
}

/* ══════════════ 3.10 · Flame stabilization ══════════════ */
export function FlameHolder({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [vel, setVel] = useState(35); // combustor air velocity m/s
  const blowout = 60; // flame spreads at only a few m/s; recirculation holds it up to ~60 m/s here
  const margin = Math.max(0, Math.round((1 - vel / blowout) * 100));
  const stable = vel < blowout;
  return (
    <div>
      <div className="v-slider"><span>Air velocity through the combustor</span>
        <input type="range" min="10" max="80" step="5" value={vel} onChange={(e) => setVel(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: stable ? accent : "#ff5722" }}>{vel} m/s</b></div>
      <VStage label={stable
        ? `Stable: the swirler's recirculation zone carries hot gas back to light the fresh mixture. Stability margin ${margin}%.`
        : "Blow-out! The airflow overwhelms the recirculation zone and the flame is carried out of the chamber — a flame-out."}>
        <svg viewBox="0 0 320 150" className="v-svg">
          <path d="M30 45 L290 52 L290 98 L30 105 Z" fill="#141a0c" stroke={accent} opacity="0.7" />
          {/* swirler vanes */}
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={66 + i * 4} y1={62 - i * 3} x2={78 + i * 4} y2={88 - i * 3} stroke={accent2} strokeWidth="2.5" />
          ))}
          <text x="72" y="120" fontSize="7" fill={accent2} textAnchor="middle">swirler</text>
          {/* recirculation zone */}
          <ellipse cx="120" cy="75" rx="30" ry="18" fill={stable ? accent : "#ff5722"} opacity={stable ? 0.18 : 0.08} />
          <path d="M100 75 Q120 58 140 75 Q120 92 100 75" fill="none" stroke={stable ? accent : "#ff5722"} strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="120" y="78" fontSize="7" fill={stable ? accent : "#ff5722"} textAnchor="middle">recirculation</text>
          {/* flame */}
          {stable && <ellipse cx="122" cy="75" rx={16 + Math.sin(vel) * 2} ry="11" fill={heat(0.75)} opacity="0.85" />}
          {!stable && <text x="200" y="79" fontSize="9" fill="#ff5722" textAnchor="middle">flame blown out →</text>}
          {/* fast air arrows, speed scales with slider */}
          {Array.from({ length: 6 }).map((_, i) => (
            <line key={i} x1={180 + i * 18} y1={60 + (i % 2) * 30} x2={180 + i * 18 + vel / 4} y2={60 + (i % 2) * 30} stroke="#60a5fa" strokeWidth="2" />
          ))}
          <text x="250" y="135" fontSize="7.5" fill="#8aa06a" textAnchor="end">flame spreads at only a few m/s — air races at tens of m/s</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Status <b style={{ color: stable ? accent : "#ff5722" }}>{stable ? "Stable flame" : "Flame-out"}</b></span>
        <span className="v-chip">Stability margin <b style={{ color: stable ? accent : "#ff5722" }}>{margin}%</b></span>
        <span className="v-chip">Anchor: swirler / bluff-body recirculation zone</span>
      </div>
    </div>
  );
}

/* ══════════════ 3.11 · Effect of operating variables ══════════════ */
export function CombustorVars({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [tin, setTin] = useState(350); // K, combustor inlet air temperature
  const [pin, setPin] = useState(500); // kPa, combustor inlet pressure
  const [far, setFar] = useState(65); // air per unit fuel (overall ratio ~1:60–70 at cruise)
  // illustrative trend model from the lesson: pressure & temperature help, velocity/leanness hurt
  const eff = Math.max(82, Math.min(99.5,
    97 + (tin - 350) / 100 * 1.2 + (pin - 500) / 500 * 1.5 - Math.abs(65 - far) * 0.18));
  const Slider = ({ label, value, set, min, max, step, unit }) => (
    <div className="v-slider"><span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} style={{ accentColor: accent }} />
      <b style={{ color: accent }}>{value} {unit}</b></div>
  );
  return (
    <div>
      <Slider label="Inlet air temperature" value={tin} set={setTin} min={250} max={500} step={10} unit="K" />
      <Slider label="Inlet pressure" value={pin} set={setPin} min={100} max={1000} step={25} unit="kPa" />
      <Slider label="Air per unit fuel (lean ↔ rich)" value={far} set={setFar} min={40} max={100} step={1} unit=":1" />
      <VStage label="Pressure and temperature help combustion; a leaner mixture weakens the flame. A good combustor reaches 98–99% efficiency at cruise, but much less at idle.">
        <svg viewBox="0 0 320 120" className="v-svg">
          <rect x="40" y={100 - (eff - 75) * 3.2} width="240" height={(eff - 75) * 3.2} rx="4" fill={eff >= 98 ? accent : eff >= 94 ? accent2 : "#ff8a65"} opacity="0.9" />
          <line x1="30" y1="100" x2="290" y2="100" stroke="#3a4a22" />
          <text x="160" y="30" fontSize="11" fill={eff >= 98 ? accent : "#ff8a65"} textAnchor="middle">{eff.toFixed(1)}% combustion efficiency</text>
          <text x="160" y="48" fontSize="7.5" fill="#8aa06a" textAnchor="middle">{far < 55 ? "rich side — more smoke, wasted fuel" : far > 75 ? "lean side — weak flame, blow-out risk" : "near the ideal ratio — strong, complete burn"}</text>
          <line x1="40" y1={100 - 23 * 3.2} x2="280" y2={100 - 23 * 3.2} stroke={accent} strokeDasharray="3 3" />
          <text x="284" y={100 - 23 * 3.2 + 3} fontSize="7" fill={accent}>98%</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Higher pressure → denser air, faster evaporation</span>
        <span className="v-chip">Higher temperature → mixture closer to burning</span>
        <span className="v-chip">High-altitude relight is the hardest case: thin, cold air</span>
      </div>
      <p className="v-fact">Trend model is illustrative — it follows the lesson's directions (pressure and temperature help, leanness hurts), not a test-rig measurement.</p>
    </div>
  );
}

/* ══════════════ 3.12 · Combustion chamber performance — pattern factor ══════════════ */
export function PatternFactorCalc({ accent = "#84cc16", accent2 = "#d9f99d", session }) {
  const [tin, setTin] = useState(700); // T03, K
  const [tmean, setTmean] = useState(1400); // T04, K
  const [tmax, setTmax] = useState(1540); // K
  const pf = (tmax - tmean) / (tmean - tin);
  const verdict = pf <= 0.2 ? "Typical and acceptable" : pf <= 0.3 ? "Edge of acceptable" : "Above 0.30 — investigate (blocked nozzle / damaged liner)";
  const Slider = ({ label, value, set, min, max, step }) => (
    <div className="v-slider"><span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} style={{ accentColor: accent }} />
      <b style={{ color: accent }}>{value} K</b></div>
  );
  return (
    <div>
      <Slider label="Inlet temperature T03" value={tin} set={setTin} min={600} max={800} step={10} />
      <Slider label="Mean outlet temperature T04" value={tmean} set={setTmean} min={1200} max={1600} step={10} />
      <Slider label="Maximum outlet temperature Tmax" value={tmax} set={setTmax} min={1400} max={1750} step={10} />
      <VStage label={`Pattern factor PF = (Tmax − Tmean) ÷ (Tmean − Tin) = (${tmax} − ${tmean}) ÷ (${tmean} − ${tin}) = ${pf.toFixed(2)}. ${verdict}. Real chambers score about 0.15–0.30.`}>
        <svg viewBox="0 0 320 130" className="v-svg">
          <line x1="30" y1="105" x2="290" y2="105" stroke="#3a4a22" />
          <text x="160" y="16" fontSize="8" fill="#8aa06a" textAnchor="middle">outlet temperature across the turbine face</text>
          {Array.from({ length: 12 }).map((_, i) => {
            const f = i / 11;
            const spot = Math.exp(-Math.pow((f - 0.62) * 4, 2)); // hot spot off-centre
            const temp = tmean + (tmax - tmean) * spot;
            const h = ((temp - tin) / (tmax - tin)) * 80;
            return <rect key={i} x={36 + i * 21} y={105 - h} width="15" height={h} rx="2" fill={heat(0.35 + ((temp - tmean) / (tmax - tmean)) * 0.6)} opacity="0.9" />;
          })}
          <line x1="30" y1={105 - ((tmean - tin) / (tmax - tin)) * 80} x2="290" y2={105 - ((tmean - tin) / (tmax - tin)) * 80} stroke={accent2} strokeDasharray="3 3" />
          <text x="286" y={105 - ((tmean - tin) / (tmax - tin)) * 80 - 4} fontSize="7" fill={accent2} textAnchor="end">mean {tmean} K</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">PF <b style={{ color: pf <= 0.3 ? accent : "#ff5722" }}>{pf.toFixed(2)}</b></span>
        <span className="v-chip">Pressure loss is typically 3–5% (e.g. 1000 → 960 kPa = 4%)</span>
      </div>
      <p className="v-fact">Defaults are the lesson's worked example: T03 = 700 K, T04 = 1400 K, Tmax = 1540 K → PF = 0.20. At Tmax = 1610 K, PF = 0.30.</p>
    </div>
  );
}
