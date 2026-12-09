"use client";
/* Aerospace Propulsion — Unit IV visuals (Turbines for Jet Engines).
 * Accent #10b981 (emerald). Numbers come from lib/propulsion/fragments/unit4.js
 * DETAIL_4 — the lesson's worked examples, not invented figures:
 * 4.2: U=300 m/s, whirl 800→130 m/s, work 201 kJ/kg, 10.05 MW at 50 kg/s, η 90.9%
 * 4.7: 40 kg/s, compressor 160 kJ/kg = 6.4 MW, turbine drop 159 K from 1,200 K
 * 4.12: 5 kg/s, 180 kJ/kg = 900 kW; turbine 200 K drop = 1,005 kW, 105 kW spare. */
import { useState } from "react";
import { PlayPill, VStage, Seg, useTick, usePlay, heat } from "./index";

/* ══════════════ 4.2 · Velocity triangles & Euler work ══════════════ */
export function StageTriangles({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [U, setU] = useState(300);      // blade speed, m/s
  const [cw1, setCw1] = useState(800);  // inlet whirl, m/s
  const cw2 = 130;                       // outlet whirl, m/s (lesson value)
  const work = (U * (cw1 - cw2)) / 1000;        // kJ/kg — Euler turbine equation
  const power = (work * 50) / 1000;             // MW at the lesson's 50 kg/s
  const eff = Math.min(100, (work / 221.1) * 100); // vs ideal 221.1 kJ/kg
  const sU = 0.26, sC = 0.13;
  const tri = (ox) => ({
    O: { x: ox, y: 152 },
    U: { x: ox + U * sU, y: 152 },
    C: { x: ox + (ox === 24 ? cw1 : cw2) * sC, y: 54 },
  });
  const tin = tri(24), tout = tri(196);
  const Arrow = ({ a, b, color, w = 2 }) => (
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={w} markerEnd={`url(#st4-a${color === accent ? "g" : "w"})`} />
  );
  return (
    <div>
      <div className="v-slider"><span>Blade speed U</span>
        <input type="range" min="200" max="400" step="10" value={U} onChange={(e) => setU(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{U} m/s</b></div>
      <div className="v-slider"><span>Inlet whirl Cw₁</span>
        <input type="range" min="600" max="900" step="10" value={cw1} onChange={(e) => setCw1(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{cw1} m/s</b></div>
      <VStage label={`Euler work = U × (Cw₁ − Cw₂) = ${U} × ${cw1 - cw2} = ${work.toFixed(0)} kJ/kg. At 50 kg/s that is ${power.toFixed(2)} MW. The lesson's stage: 201 kJ/kg, 10.05 MW, 90.9% efficient.`}>
        <svg viewBox="0 0 340 175" className="v-svg">
          <defs>
            <marker id="st4-ag" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill={accent} /></marker>
            <marker id="st4-aw" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#f3e9e2" /></marker>
          </defs>
          {/* inlet triangle */}
          <text x="24" y="18" fontSize="8" fill="#a99a91">rotor inlet</text>
          <Arrow a={tin.O} b={tin.U} color={accent} w={3} />
          <Arrow a={tin.O} b={tin.C} color="#f3e9e2" />
          <Arrow a={tin.U} b={tin.C} color={accent2} />
          <line x1={tin.C.x} y1={tin.C.y} x2={tin.C.x} y2="152" stroke="#463831" strokeDasharray="3 3" />
          <text x={tin.U.x / 2 + 12} y="166" fontSize="7.5" fill={accent}>U = {U} m/s</text>
          <text x={tin.C.x + 4} y="60" fontSize="7.5" fill="#f3e9e2">C₁ · whirl {cw1}</text>
          <text x={tin.U.x + 8} y="100" fontSize="7.5" fill={accent2}>W₁ relative</text>
          {/* outlet triangle */}
          <text x="196" y="18" fontSize="8" fill="#a99a91">rotor outlet</text>
          <Arrow a={tout.O} b={tout.U} color={accent} w={3} />
          <Arrow a={tout.O} b={tout.C} color="#f3e9e2" />
          <Arrow a={tout.U} b={tout.C} color={accent2} />
          <line x1={tout.C.x} y1={tout.C.y} x2={tout.C.x} y2="152" stroke="#463831" strokeDasharray="3 3" />
          <text x={tout.U.x / 2 + 98} y="166" fontSize="7.5" fill={accent}>U = {U} m/s</text>
          <text x={tout.C.x + 4} y="60" fontSize="7.5" fill="#f3e9e2">C₂ · whirl {cw2}</text>
          <text x={tout.U.x - 46} y="100" fontSize="7.5" fill={accent2}>W₂ relative</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Work <b style={{ color: accent }}>{work.toFixed(0)} kJ/kg</b></span>
        <span className="v-chip">Power @ 50 kg/s <b style={{ color: accent }}>{power.toFixed(2)} MW</b></span>
        <span className="v-chip">Stage η <b style={{ color: accent }}>{eff.toFixed(1)}%</b></span>
      </div>
    </div>
  );
}

/* ══════════════ 4.3 · Impulse vs 50%-reaction ══════════════ */
export function ImpulseReaction({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [mode, setMode] = useState("impulse");
  const imp = mode === "impulse";
  // pressure after stator / after rotor, % of inlet pressure
  const pStator = imp ? 55 : 77, pRotor = 55;
  const Bar = ({ x, label, val }) => (
    <g>
      <rect x={x} y={118 - val * 0.7} width="46" height={val * 0.7} rx="3" fill={val === 100 ? accent2 : accent} opacity="0.9" />
      <text x={x + 23} y={132} fontSize="7.5" fill="#a99a91" textAnchor="middle">{label}</text>
      <text x={x + 23} y={112 - val * 0.7} fontSize="8" fill="#f3e9e2" textAnchor="middle">{val}%</text>
    </g>
  );
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={mode} onChange={setMode} options={[
          { v: "impulse", label: "Impulse (0% reaction)" },
          { v: "reaction", label: "50% reaction" },
        ]} />
      </div>
      <VStage label={imp
        ? "Impulse: all the pressure drop happens in the nozzle guide vanes. The rotor only turns the fast jet — pressure is the same on both sides of it, so sealing is easy."
        : "50% reaction: the pressure drop is shared evenly — half in the nozzle, half in the rotor, which acts like a nozzle itself. Triangles are symmetrical, and the stage runs smoother and more efficiently."}>
        <svg viewBox="0 0 340 150" className="v-svg">
          {/* gas path: stator then rotor */}
          <text x="30" y="16" fontSize="8" fill="#a99a91">gas →</text>
          <g transform="translate(70,45)">
            <path d="M0 0 L14 8 L14 34 L0 42 Z" fill={accent} opacity="0.9" />
            <path d="M22 0 L36 8 L36 34 L22 42 Z" fill={accent} opacity="0.9" />
            <text x="18" y="58" fontSize="7.5" fill={accent2} textAnchor="middle">nozzle vanes</text>
          </g>
          <g transform="translate(190,45)">
            <path d="M0 6 L16 0 L22 20 L8 42 L0 38 Z" fill={imp ? "#5f544d" : accent} opacity="0.95" />
            <path d="M30 6 L46 0 L52 20 L38 42 L30 38 Z" fill={imp ? "#5f544d" : accent} opacity="0.95" />
            <text x="26" y="58" fontSize="7.5" fill={imp ? "#a99a91" : accent2} textAnchor="middle">rotor blades</text>
          </g>
          {/* pressure drop arrows */}
          <text x="88" y="30" fontSize="8" fill={imp ? "#ff8a65" : accent2}>{imp ? "big drop here ↓" : "half the drop ↓"}</text>
          <text x="216" y="30" fontSize="8" fill={imp ? "#a99a91" : accent2}>{imp ? "no drop" : "half the drop ↓"}</text>
          {/* pressure bars */}
          <Bar x={30} label="inlet" val={100} />
          <Bar x={140} label="after nozzle" val={pStator} />
          <Bar x={250} label="after rotor" val={pRotor} />
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Degree of reaction <b style={{ color: accent }}>{imp ? "0" : "0.50"}</b></span>
        <span className="v-chip">{imp ? "First hot stages often near-impulse" : "Later, cooler stages usually 50% reaction"}</span>
      </div>
    </div>
  );
}

/* ══════════════ 4.4 · Radial (inward-flow) turbine ══════════════ */
const RADIAL_APPS = {
  apu: { label: "APU", note: "A parked airliner's APU: one small radial turbine drives the generator and the bleed-air compressor." },
  heli: { label: "Helicopter", note: "Small helicopter engines use a radial power turbine — compact shaft power in a tight airframe." },
  turbo: { label: "Turbocharger", note: "Exhaust gas spins the radial turbine, which drives a centrifugal compressor to boost a piston engine." },
};
export function RadialTurbine({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [on, setOn] = usePlay(true);
  const [app, setApp] = useState("apu");
  const t = useTick(on, 1);
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={app} onChange={setApp} options={Object.entries(RADIAL_APPS).map(([v, c]) => ({ v, label: c.label }))} />
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={`${RADIAL_APPS[app].note} One radial stage takes a pressure ratio of 3–4 to 1 — far more than one axial stage.`}>
        <svg viewBox="0 0 320 170" className="v-svg">
          <circle cx="150" cy="85" r="72" fill="#101a1c" stroke={accent} />
          <circle cx="150" cy="85" r="56" fill="none" stroke="#24383c" />
          {/* fixed nozzle vanes at the rim */}
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <line key={i} x1={150 + Math.cos(a) * 58} y1={85 + Math.sin(a) * 58}
              x2={150 + Math.cos(a + 0.35) * 70} y2={85 + Math.sin(a + 0.35) * 70} stroke={accent2} strokeWidth="3" />;
          })}
          {/* rotor blades — curved, spinning */}
          <g transform={`translate(150,85) rotate(${(t * 90) % 360})`}>
            {Array.from({ length: 9 }).map((_, i) => (
              <path key={i} d="M0 0 Q12 -6 30 -2" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.85"
                transform={`rotate(${i * 40})`} />
            ))}
            <circle r="14" fill="#16292d" stroke={accent2} />
            <text x="0" y="3" fontSize="6.5" fill={accent2} textAnchor="middle">exducer</text>
          </g>
          {/* gas spiralling inward */}
          {Array.from({ length: 12 }).map((_, i) => {
            const f = ((t * 0.45 + i / 12) % 1);
            const a = (i / 12) * Math.PI * 2 + t * 0.8;
            const r = 66 - f * 48;
            return <circle key={i} cx={150 + Math.cos(a) * r} cy={85 + Math.sin(a) * r} r={1.8 + f} fill={heat(0.55 + f * 0.3)} opacity={1 - f * 0.4} />;
          })}
          <text x="150" y="166" fontSize="7.5" fill="#a99a91" textAnchor="middle">gas in at the rim → spirals inward → out at the centre</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 4.5 · Why radial turbines don't scale ══════════════ */
export function RadialLimits({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [power, setPower] = useState(3000); // kW
  // illustrative scaling: diameter grows with the square root of power
  const dia = 0.6 * Math.sqrt(power / 3000);
  const area = Math.pow(dia / 0.6, 2);
  const verdict = power <= 3000
    ? "Radial fits — one compact disc does the whole job."
    : power <= 10000
      ? "Stretching it — wide, heavy and draggy for the power."
      : "Axial territory — airliners need tens of thousands of kW.";
  const Bar = ({ label, val, max, unit }) => (
    <div className="pc-row">
      <span className="pc-lab">{label}</span>
      <div className="pc-track"><div className="pc-fill" style={{ width: `${Math.min(100, (val / max) * 100)}%`, background: power > 3000 ? "#ff8a65" : accent }} /></div>
      <span className="pc-val" style={{ color: power > 3000 ? "#ff8a65" : accent }}>{val.toFixed(1)} <em>{unit}</em></span>
    </div>
  );
  return (
    <div>
      <div className="v-slider"><span>Engine power</span>
        <input type="range" min="500" max="40000" step="500" value={power} onChange={(e) => setPower(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{power.toLocaleString()} kW</b></div>
      <VStage label={verdict}>
        <div className="pc-panel">
          <Bar label="Disc diameter" val={dia} max={2.2} unit="m (illustrative)" />
          <Bar label="Frontal area" val={area} max={14} unit="× a 3,000 kW disc" />
          <div className="v-chips" style={{ marginTop: 8 }}>
            <span className="v-chip">Radial limit <b style={{ color: accent }}>a few thousand kW</b></span>
            <span className="v-chip">Airliner need <b style={{ color: accent }}>tens of thousands of kW</b></span>
          </div>
          <p className="v-fact">Diameter grows much faster than the flow it can pass, so a radial turbine big enough for an airliner would be enormously wide — huge weight and frontal area, which means drag. Axial stages stack slim in a tube instead.</p>
        </div>
      </VStage>
    </div>
  );
}

/* ══════════════ 4.6 · Turbine performance map ══════════════ */
export function TurbineMap({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [pr, setPr] = useState(3.2);
  const choked = pr >= 4;
  const flow = choked ? 40.5 : 13.5 * (pr - 1); // kg/s; flat once the guide vanes choke
  const eff = Math.max(55, 91 * Math.exp(-Math.pow((flow - 30) / 16, 2) - Math.pow((pr - 3.2) / 1.1, 2)));
  const X = (f) => 40 + (f / 50) * 280;
  const Y = (p) => 168 - ((p - 1) / 3.5) * 140;
  const speedLine = (s) => Array.from({ length: 30 }, (_, i) => {
    const f = (i / 29) * 50;
    return `${X(f)},${Y(1 + 3.5 * s * Math.pow(f / 50, 0.8))}`;
  }).join(" ");
  return (
    <div>
      <div className="v-slider"><span>Pressure ratio</span>
        <input type="range" min="1.5" max="4.5" step="0.1" value={pr} onChange={(e) => setPr(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{pr.toFixed(1)}:1</b></div>
      <VStage label={choked
        ? "Choked — the guide vanes have gone sonic, so no extra pressure ratio can push more gas through. Flow stays fixed at 40.5 kg/s."
        : "Follow the 100% speed line: flow rises with pressure ratio until the guide vanes choke. Efficiency peaks near the design point (30 kg/s, 3.2:1)."}>
        <svg viewBox="0 0 340 190" className="v-svg">
          <line x1="40" y1="168" x2="326" y2="168" stroke="#463831" /><text x="326" y="182" fontSize="7.5" fill="#8f8078" textAnchor="end">mass flow (kg/s) →</text>
          <line x1="40" y1="168" x2="40" y2="16" stroke="#463831" /><text x="44" y="14" fontSize="7.5" fill="#8f8078">pressure ratio</text>
          {/* speed lines */}
          {[0.7, 0.85, 1.0].map((s) => (
            <polyline key={s} points={speedLine(s)} fill="none" stroke={s === 1 ? accent : "#5f544d"} strokeWidth={s === 1 ? 2.5 : 1.4} opacity={s === 1 ? 1 : 0.7} />
          ))}
          <text x={X(46)} y={Y(1 + 3.5 * 0.7 * Math.pow(0.92, 0.8)) - 4} fontSize="7" fill="#8f8078">70% speed</text>
          <text x={X(46)} y={Y(1 + 3.5 * 1.0 * Math.pow(0.92, 0.8)) - 4} fontSize="7" fill={accent}>100% speed</text>
          {/* efficiency contours around the design point */}
          <ellipse cx={X(30)} cy={Y(3.2)} rx="46" ry="26" fill="none" stroke={accent2} strokeDasharray="3 3" opacity="0.6" />
          <ellipse cx={X(30)} cy={Y(3.2)} rx="22" ry="12" fill="none" stroke={accent2} opacity="0.8" />
          <circle cx={X(30)} cy={Y(3.2)} r="4" fill={accent2} />
          <text x={X(30) + 8} y={Y(3.2) - 6} fontSize="7.5" fill={accent2}>design point</text>
          {/* operating point */}
          <circle cx={X(flow)} cy={Y(pr)} r="6" fill="#fff3d0" stroke={accent} strokeWidth="2" />
          <line x1={X(flow)} y1={Y(pr)} x2={X(flow)} y2="168" stroke={accent} strokeDasharray="3 3" opacity="0.5" />
          {choked && <text x={X(40.5)} y="34" fontSize="8" fill="#ff8a65" textAnchor="middle">choked — flow flat</text>}
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Mass flow <b style={{ color: accent }}>{flow.toFixed(1)} kg/s</b></span>
        <span className="v-chip">Efficiency <b style={{ color: accent }}>{eff.toFixed(0)}%</b></span>
        <span className="v-chip">{choked ? "Choked" : "Not choked"}</span>
      </div>
    </div>
  );
}

/* ══════════════ 4.7 · Compressor–turbine matching ══════════════ */
export function TurbineMatching({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [demand, setDemand] = useState(6.4); // MW the compressor needs
  const m = 40, cp = 1.005;                    // kg/s and kJ/kgK from the lesson
  const dropMatch = (demand * 1000) / (m * cp); // K the turbine must drop to match
  const turbineAt200 = (m * cp * 200) / 1000;   // 8.04 MW at a 200 K drop
  const surplus = turbineAt200 - demand;
  const verdict = Math.abs(surplus) < 0.05
    ? "Matched — turbine power equals compressor demand, so the spool runs steady."
    : surplus > 0
      ? `Surplus ${surplus.toFixed(2)} MW speeds the spool up until the maps meet at a ${dropMatch.toFixed(0)} K drop.`
      : `Shortfall ${Math.abs(surplus).toFixed(2)} MW slows the spool down until the maps meet at a ${dropMatch.toFixed(0)} K drop.`;
  const Bar = ({ label, val, color }) => (
    <div className="pc-row">
      <span className="pc-lab">{label}</span>
      <div className="pc-track"><div className="pc-fill" style={{ width: `${(val / 10) * 100}%`, background: color }} /></div>
      <span className="pc-val" style={{ color }}>{val.toFixed(2)} <em>MW</em></span>
    </div>
  );
  return (
    <div>
      <div className="v-slider"><span>Compressor power demand</span>
        <input type="range" min="2" max="10" step="0.1" value={demand} onChange={(e) => setDemand(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{demand.toFixed(1)} MW</b></div>
      <VStage label={verdict}>
        <div className="pc-panel">
          <Bar label="Compressor needs" val={demand} color={accent} />
          <Bar label="Turbine @ 200 K drop" val={turbineAt200} color="#ff8a65" />
          <div className="v-chips" style={{ marginTop: 8 }}>
            <span className="v-chip">Matched turbine drop <b style={{ color: accent }}>{dropMatch.toFixed(0)} K</b></span>
            <span className="v-chip">Gas 1,200 K → <b style={{ color: accent }}>{Math.round(1200 - dropMatch)} K</b></span>
          </div>
          <p className="v-fact">Lesson example: 40 kg/s × 160 kJ/kg = 6.4 MW. The turbine must drop the gas 160 ÷ 1.005 = 159 K, from 1,200 K to about 1,041 K, to make exactly that power.</p>
        </div>
      </VStage>
    </div>
  );
}

/* ══════════════ 4.9 · Internal blade cooling ══════════════ */
const COOL_MODES = {
  serpentine: { label: "Serpentine", note: "Cool air snakes up and down through ribbed passages inside the blade, picking up heat from the walls like a radiator — the starting point for every cooled blade." },
  impingement: { label: "Impingement", note: "An insert full of small holes fires jets of cool air straight at the inside of the leading edge — the hottest part — breaking up the warm layer clinging to the wall." },
  pinfin: { label: "Pin-fin", note: "Rows of tiny pins inside the passage stir the air and add surface area, so the coolant picks up far more heat before leaving at the tip." },
};
export function InternalCooling({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [on, setOn] = usePlay(true);
  const [mode, setMode] = useState("serpentine");
  const t = useTick(on, 1);
  const dots = Array.from({ length: 8 }, (_, i) => ((t * 0.5 + i / 8) % 1));
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={mode} onChange={setMode} options={Object.entries(COOL_MODES).map(([v, c]) => ({ v, label: c.label }))} />
        <PlayPill on={on} set={setOn} label="Coolant" />
      </div>
      <VStage label={COOL_MODES[mode].note}>
        <svg viewBox="0 0 320 170" className="v-svg">
          {/* blade outline */}
          <path d="M150 12 Q196 50 186 110 Q180 150 150 158 Q120 150 114 110 Q104 50 150 12 Z" fill="#101a1c" stroke={accent} strokeWidth="1.5" />
          <text x="150" y="166" fontSize="7" fill="#a99a91" textAnchor="middle">blade cross-section · coolant in at the root</text>
          {mode === "serpentine" && (
            <>
              <polyline points="140,150 140,60 160,60 160,120 140,120 140,30" fill="none" stroke={accent2} strokeWidth="2" />
              {dots.map((f, i) => {
                // walk the serpentine path by fraction
                const pts = [[140, 150], [140, 60], [160, 60], [160, 120], [140, 120], [140, 30]];
                const segLen = [90, 20, 60, 20, 90], total = 280;
                let d = f * total, p = pts[0];
                for (let s = 0; s < segLen.length; s++) {
                  if (d <= segLen[s]) { const r = d / segLen[s]; p = [pts[s][0] + (pts[s + 1][0] - pts[s][0]) * r, pts[s][1] + (pts[s + 1][1] - pts[s][1]) * r]; break; }
                  d -= segLen[s]; p = pts[s + 1];
                }
                return <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="#60a5fa" />;
              })}
              <text x="210" y="60" fontSize="7.5" fill="#a99a91">ribbed walls stir the air</text>
            </>
          )}
          {mode === "impingement" && (
            <>
              <rect x="138" y="30" width="24" height="110" rx="6" fill="none" stroke={accent2} strokeWidth="1.5" />
              {dots.map((f, i) => {
                const y = 40 + f * 90;
                return <g key={i}>
                  <circle cx="150" cy={y} r="2.5" fill="#60a5fa" />
                  <line x1="138" y1={y} x2="126" y2={y} stroke="#60a5fa" strokeWidth="1.5" opacity="0.7" />
                  <line x1="162" y1={y} x2="174" y2={y} stroke="#60a5fa" strokeWidth="1.5" opacity="0.7" />
                </g>;
              })}
              <text x="210" y="60" fontSize="7.5" fill="#a99a91">jets hit the leading-edge wall</text>
            </>
          )}
          {mode === "pinfin" && (
            <>
              <rect x="136" y="30" width="28" height="118" rx="6" fill="none" stroke={accent2} strokeWidth="1.5" />
              {[50, 70, 90, 110, 130].map((y) => (
                <g key={y}><circle cx="144" cy={y} r="3" fill={accent2} opacity="0.7" /><circle cx="156" cy={y} r="3" fill={accent2} opacity="0.7" /></g>
              ))}
              {dots.map((f, i) => (
                <circle key={i} cx={150 + Math.sin(i * 2.4) * 6} cy={148 - f * 112} r="2.5" fill="#60a5fa" />
              ))}
              <text x="210" y="60" fontSize="7.5" fill="#a99a91">pins stir the air, add area</text>
            </>
          )}
          {/* hot gas outside */}
          <text x="60" y="80" fontSize="7.5" fill="#ff8a65">hot gas</text>
          <text x="60" y="94" fontSize="7.5" fill="#ff8a65">hotter than the metal</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 4.10 · External film cooling ══════════════ */
export function FilmCooling({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [m, setM] = useState(0.8); // blowing ratio
  const coverage = m <= 1.2 ? m * 70 : Math.max(10, 84 - (m - 1.2) * 40);
  const verdict = m < 0.4
    ? "Too little coolant — the film is patchy and hot gas touches the metal."
    : m <= 1.2
      ? "Good coverage — a thin cool film hugs the blade and shields it from the hot gas."
      : "Film lifts off — too much coolant jets away from the surface and is wasted.";
  const filmLen = (coverage / 100) * 120;
  return (
    <div>
      <div className="v-slider"><span>Blowing ratio</span>
        <input type="range" min="0" max="2" step="0.1" value={m} onChange={(e) => setM(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{m.toFixed(1)}</b></div>
      <VStage label={verdict}>
        <svg viewBox="0 0 320 170" className="v-svg">
          {/* blade suction side */}
          <path d="M60 130 Q120 30 200 34 Q260 38 290 90 L280 96 Q240 60 190 58 Q130 58 84 138 Z" fill="#101a1c" stroke={accent} strokeWidth="1.5" />
          <text x="180" y="120" fontSize="7.5" fill="#a99a91" textAnchor="middle">blade · suction side</text>
          {/* film-cooling holes */}
          {[110, 140, 170, 200].map((x, i) => (
            <circle key={i} cx={x} cy={96 - i * 14} r="3" fill={accent2} />
          ))}
          {/* protective film layer — grows with blowing ratio */}
          <path d={`M100 108 Q150 44 ${100 + filmLen} ${108 - filmLen * 0.55}`} fill="none" stroke="#60a5fa" strokeWidth="7" strokeLinecap="round" opacity={m < 0.4 ? 0.35 : 0.75} />
          {/* hot gas arrows */}
          {[0, 1, 2].map((i) => (
            <line key={i} x1={40 + i * 18} y1={30 + i * 6} x2={80 + i * 18} y2={52 + i * 6} stroke="#ff8a65" strokeWidth="2" markerEnd="url(#fc-a)" />
          ))}
          <text x="40" y="22" fontSize="7.5" fill="#ff8a65">hot gas</text>
          <defs><marker id="fc-a" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#ff8a65" /></marker></defs>
          <text x="250" y="150" fontSize="8" fill="#60a5fa">cool film (blue)</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Surface covered <b style={{ color: accent }}>{coverage.toFixed(0)}%</b></span>
        <span className="v-chip">Real blades combine film + impingement + convection</span>
      </div>
    </div>
  );
}

/* ══════════════ 4.11 · Nozzle guide vane cascade ══════════════ */
export function GuideVanesView({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [angle, setAngle] = useState(65); // flow exit angle from axial, degrees
  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad) * 34, dy = Math.cos(rad) * 34;
  return (
    <div>
      <div className="v-slider"><span>Vane exit angle</span>
        <input type="range" min="50" max="75" step="1" value={angle} onChange={(e) => setAngle(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{angle}°</b></div>
      <VStage label={`The fixed vanes turn the hot gas by ${angle}° from the axial direction, so it strikes the rotor blades at the correct angle. A damaged vane ring gives the rotor a wrong, uneven flow — and no rotor can recover that loss.`}>
        <svg viewBox="0 0 320 170" className="v-svg">
          {/* incoming axial flow */}
          {[0, 1, 2].map((i) => (
            <line key={i} x1="16" y1={50 + i * 34} x2="58" y2={50 + i * 34} stroke="#ff8a65" strokeWidth="2" markerEnd="url(#gv-a)" />
          ))}
          <text x="16" y="36" fontSize="7.5" fill="#ff8a65">hot gas, axial</text>
          {/* vane cascade */}
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${110 + i * 8},${34 + i * 34}) rotate(${angle - 90})`}>
              <rect x="-4" y="-20" width="8" height="40" rx="4" fill={accent} opacity="0.9" />
            </g>
          ))}
          <text x="150" y="160" fontSize="7.5" fill={accent2} textAnchor="middle">nozzle guide vane ring (fixed)</text>
          {/* outgoing turned flow */}
          {[0, 1, 2].map((i) => {
            const y = 50 + i * 34;
            return <line key={i} x1={196} y1={y} x2={196 + dx} y2={y + dy} stroke={accent} strokeWidth="2.5" markerEnd="url(#gv-b)" />;
          })}
          <text x="252" y="150" fontSize="7.5" fill={accent}>turned {angle}° → rotor</text>
          <defs>
            <marker id="gv-a" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#ff8a65" /></marker>
            <marker id="gv-b" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill={accent} /></marker>
          </defs>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 4.12 · Axial + centrifugal compressor combo ══════════════ */
export function AxialCentrifugalCombo({ accent = "#10b981", accent2 = "#a7f3d0", session }) {
  const [on, setOn] = usePlay(true);
  const [part, setPart] = useState("axial");
  const t = useTick(on, 1);
  const axial = part === "axial";
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={part} onChange={setPart} options={[
          { v: "axial", label: "Axial stages" },
          { v: "centrifugal", label: "Centrifugal stage" },
        ]} />
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={axial
        ? "Axial stages first: they pass a large mass flow efficiently in a slim tube and do the bulk of the flow work."
        : "Then one centrifugal stage: a big final pressure rise in a short length — the last squeeze before the combustor."}>
        <svg viewBox="0 0 340 170" className="v-svg">
          <path d="M20 55 L320 62 L320 108 L20 115 Z" fill="#101a1c" stroke={accent} opacity={0.7} />
          {/* axial stages */}
          <g opacity={axial ? 1 : 0.3}>
            {[52, 84, 116].map((x, i) => (
              <g key={x}>
                <rect x={x} y="62" width="4" height="46" rx="2" fill={accent} />
                <rect x={x + 12} y="66" width="3" height="38" rx="1.5" fill={accent2} />
                <text x={x + 6} y="126" fontSize="6.5" fill="#a99a91" textAnchor="middle">stage {i + 1}</text>
              </g>
            ))}
          </g>
          {/* centrifugal impeller + diffuser */}
          <g opacity={axial ? 0.3 : 1} transform="translate(250,85)">
            <circle r="34" fill="#16292d" stroke={accent} strokeWidth="2" />
            {Array.from({ length: 8 }).map((_, i) => (
              <path key={i} d="M0 0 Q10 -4 22 2" fill="none" stroke={accent} strokeWidth="2.2" opacity="0.9"
                transform={`rotate(${(t * 140 + i * 45) % 360})`} />
            ))}
            <circle r="5" fill="#16292d" stroke={accent2} />
          </g>
          <text x="250" y="136" fontSize="6.5" fill="#a99a91" textAnchor="middle">centrifugal stage</text>
          {/* flow particles */}
          {Array.from({ length: 12 }).map((_, i) => {
            const f = ((t * 0.35 + i / 12) % 1);
            const x = 24 + f * 300;
            const y = 85 + Math.sin(i * 1.7) * (f < 0.7 ? 10 : 16);
            return <circle key={i} cx={x} cy={y} r={1.8 + f * 1.4} fill={heat(0.1 + f * 0.3)} opacity="0.9" />;
          })}
          <text x="170" y="152" fontSize="7.5" fill="#a99a91" textAnchor="middle">air in → axial stages → centrifugal stage → combustor</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Revision: 5 kg/s × 180 kJ/kg = <b style={{ color: accent }}>900 kW</b> compressor work</span>
        <span className="v-chip">Turbine 200 K drop → <b style={{ color: accent }}>1,005 kW</b> · 105 kW spare</span>
      </div>
    </div>
  );
}
