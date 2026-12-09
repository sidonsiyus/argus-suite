"use client";
/* Unit V — Exhaust System visuals (sessions 5.2–5.12).
 * Numbers come from lib/propulsion/fragments/unit5.js DETAIL_5 (verified):
 *   5.2: p0 = 200 kPa, T0 = 900 K, ṁ = 50 kg/s → critical ratio 0.528,
 *        choked: p* = 105.7 kPa, V* = 549 m/s, Ae = 0.186 m², F ≈ 28.3 kN.
 *   5.3: CD nozzle, Me = 2.0, ṁ = 40 kg/s, At = 0.10 m², Ae = 0.169 m²,
 *        Te = 500 K, Ve = 896 m/s, pe = 25.0 kPa, F ≈ 35.9 kN ideally expanded.
 * Other sessions have no worked numbers in the lesson, so their readouts
 * are labelled relative/qualitative, never presented as measured data. */
import { useState } from "react";
import { PlayPill, VStage, Seg, useTick, usePlay, heat } from "./index";

/* ══════════════ 5.2 · Convergent nozzle — choking ══════════════ */
export function ChokingNozzle({ accent = "#a3e635", accent2 = "#ecfccb", session }) {
  const [on, setOn] = usePlay(true);
  const [ratio, setRatio] = useState(1.97); // p0/pa, lesson example
  const t = useTick(on, 1);
  const P0 = 200, PA = 101.3, MDOT = 50, AE = 0.186;
  const choked = ratio >= 1.89;
  const ve = choked ? 549 : Math.round(549 * ((ratio - 1) / 0.89));
  const pe = choked ? 105.7 : PA;
  const mom = Math.round(MDOT * ve);
  const pres = Math.round((pe - PA) * 1000 * AE);
  const total = ((mom + pres) / 1000).toFixed(1);
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Pressure ratio p₀ / pₐ</label>
        <input type="range" min="1" max="3" step="0.01" value={ratio} onChange={(e) => setRatio(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>{ratio.toFixed(2)} : 1</span>
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={choked
        ? `CHOKED — exit pressure stays at 0.528 × 200 = 105.7 kPa and exit speed at 549 m/s (Mach 1). Thrust ${total} kN = ${mom.toLocaleString()} N momentum + ${pres} N pressure.`
        : `Not choked yet — the nozzle is still accelerating the gas, exit pressure equals the air outside (${PA} kPa), so there is no pressure thrust. Choking starts at a ratio of 1.89.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {/* convergent duct */}
          <path d="M20 45 L150 62 L260 70 L260 80 L150 88 L20 105 Z" fill="#141a10" stroke={accent} />
          <text x="30" y="36" fontSize="7.5" fill="#9fb38a">p₀ = 200 kPa · T₀ = 900 K</text>
          {/* throat marker */}
          <line x1="260" y1="66" x2="260" y2="84" stroke={accent2} strokeWidth="2" />
          <text x="260" y="96" fontSize="7" fill={accent2} textAnchor="middle">throat</text>
          {/* flow particles, speeding up toward the throat */}
          {Array.from({ length: 12 }).map((_, i) => {
            const f = ((t * 0.35 + i / 12) % 1);
            const x = 24 + f * 232;
            const y = 75 + Math.sin(i * 2.1) * (8 - f * 5);
            return <circle key={i} cx={x} cy={y} r={1.6 + f * 1.8} fill={heat(0.35 + f * 0.45)} opacity="0.9" />;
          })}
          {/* jet leaving */}
          {Array.from({ length: 5 }).map((_, i) => {
            const f = ((t * 0.9 + i / 5) % 1);
            return <circle key={"j" + i} cx={264 + f * 46} cy={75 + Math.sin(i) * 3} r={2 + f * 1.5} fill={heat(0.8)} opacity={1 - f * 0.6} />;
          })}
          {/* status + readouts */}
          <g transform="translate(20,124)">
            <rect x="0" y="-11" width={choked ? 74 : 96} height="15" rx="7" fill={choked ? accent : "#2a3324"} />
            <text x={choked ? 37 : 48} y="0" fontSize="8" fill={choked ? "#141a10" : accent2} textAnchor="middle" fontWeight="700">{choked ? "● CHOKED" : "○ unchoked"}</text>
            <text x="110" y="0" fontSize="8" fill="#c8d6b8">exit {pe.toFixed(1)} kPa · {ve} m/s · thrust {total} kN</text>
          </g>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 5.3 · Convergent–divergent (CD) nozzle ══════════════ */
export function CDNozzle({ accent = "#a3e635", accent2 = "#ecfccb", session }) {
  const [mode, setMode] = useState("ideal");
  const [on, setOn] = usePlay(true);
  const t = useTick(on, 1);
  const MODES = {
    under: { label: "Under-expanded", pa: 10, note: "Exit pressure (25 kPa) is above the outside air — the jet keeps expanding outside the nozzle in a wide plume, wasting energy." },
    ideal: { label: "Ideally expanded", pa: 25, note: "Exit pressure equals the outside air (25 kPa). Clean jet, no shocks, no wasted expansion — the design point. Thrust ≈ 35.9 kN." },
    over: { label: "Over-expanded", pa: 40, note: "Exit pressure (25 kPa) is below the outside air — the jet is squeezed too far, shocks form and the flow can separate from the wall." },
  };
  const m = MODES[mode];
  const thrust = ((40 * 896 + (25 - m.pa) * 1000 * 0.169) / 1000).toFixed(1);
  const flare = mode === "under" ? 14 : mode === "ideal" ? 6 : -4; // plume spread
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={mode} onChange={setMode} options={Object.entries(MODES).map(([v, c]) => ({ v, label: c.label }))} />
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={`${m.note} Mach 2.0 exit · Ve 896 m/s · Ae 0.169 m² · thrust ≈ ${thrust} kN (momentum 35.8 kN + pressure term).`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {/* CD duct: converge to throat, then diverge */}
          <path d="M20 50 L120 66 L150 71 L230 58 L230 92 L150 79 L120 84 L20 100 Z" fill="#141a10" stroke={accent} />
          <line x1="150" y1="68" x2="150" y2="82" stroke={accent2} strokeWidth="2" />
          <text x="150" y="96" fontSize="7" fill={accent2} textAnchor="middle">throat (Mach 1)</text>
          <text x="232" y="52" fontSize="7" fill="#9fb38a">exit Mach 2.0</text>
          {/* flow through the nozzle */}
          {Array.from({ length: 12 }).map((_, i) => {
            const f = ((t * 0.5 + i / 12) % 1);
            const x = 24 + f * 202;
            const y = 75 + Math.sin(i * 2) * (6 + f * 2);
            return <circle key={i} cx={x} cy={y} r={1.6 + f * 1.8} fill={heat(0.3 + f * 0.5)} opacity="0.9" />;
          })}
          {/* exit plume: flares, straight, or pinched */}
          {mode === "over" && [0, 1].map((i) => (
            <line key={i} x1={252 + i * 18} y1={62 + i * 4} x2={240 + i * 18} y2={88 - i * 4} stroke="#ff8a65" strokeWidth="1.5" opacity="0.8" />
          ))}
          {Array.from({ length: 6 }).map((_, i) => {
            const f = ((t * 0.9 + i / 6) % 1);
            const spread = flare * f;
            return <circle key={"p" + i} cx={234 + f * 76} cy={75 + Math.sin(i * 1.8) * (2 + spread * 0.5)} r={2 + f * 2} fill={heat(0.85)} opacity={1 - f * 0.6} />;
          })}
          <text x="20" y="128" fontSize="8" fill="#c8d6b8">pe = 25.0 kPa · ambient pa = {m.pa} kPa · thrust ≈ {thrust} kN</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 5.4 · Variable area nozzle ══════════════ */
export function VariableNozzle({ accent = "#a3e635", accent2 = "#ecfccb", session }) {
  const [pos, setPos] = useState("cruise");
  const POS = {
    closed: { label: "Closed (idle)", area: 1.0, half: 10, note: "Smallest area — the engine passes little gas at idle, so a small nozzle gives the best thrust." },
    cruise: { label: "Cruise", area: 1.3, half: 16, note: "The everyday setting: nozzle area matched to dry cruise flow, keeping back pressure correct." },
    open: { label: "Open (climb)", area: 1.6, half: 22, note: "Opened for high power — more exhaust volume needs a bigger exit, or back pressure climbs." },
    afterburner: { label: "Afterburner", area: 2.0, half: 29, note: "Widest of all — reheat hugely increases exhaust volume, so the petals swing fully open in step with the burner." },
  };
  const p = POS[pos];
  const petals = 8;
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={pos} onChange={setPos} options={Object.entries(POS).map(([v, c]) => ({ v, label: c.label }))} />
      </div>
      <VStage label={`${p.note} Relative exit area ${p.area.toFixed(1)}× the closed position.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {/* engine body */}
          <rect x="20" y="55" width="120" height="40" rx="8" fill="#141a10" stroke="#3a4a2e" />
          <text x="80" y="79" fontSize="7.5" fill="#9fb38a" textAnchor="middle">engine</text>
          {/* petals: ring of leaves whose exit opening follows the setting */}
          {Array.from({ length: petals }).map((_, i) => {
            const a = (i / petals) * Math.PI * 2;
            const x1 = 200 + Math.cos(a) * 16, y1 = 75 + Math.sin(a) * 16;
            const x2 = 200 + Math.cos(a) * (16 + p.half), y2 = 75 + Math.sin(a) * (16 + p.half);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent} strokeWidth="4" strokeLinecap="round" opacity="0.9" />;
          })}
          <circle cx="200" cy="75" r={16 + p.half} fill="none" stroke={accent2} strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="200" cy="75" r="14" fill="#0d120a" />
          <text x="200" y="79" fontSize="7" fill={accent2} textAnchor="middle">exit</text>
          {/* actuator hint */}
          <line x1="140" y1="55" x2="184" y2="46" stroke={accent2} strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="150" y="38" fontSize="7" fill="#9fb38a">actuator moves the petals</text>
          <text x="20" y="128" fontSize="8" fill="#c8d6b8">{p.label} · relative area {p.area.toFixed(1)}× · too small = back pressure &amp; surge risk · too big = lost thrust</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 5.5 · Ejector nozzle ══════════════ */
export function EjectorNozzle({ accent = "#a3e635", accent2 = "#ecfccb", session }) {
  const [on, setOn] = usePlay(true);
  const [entrain, setEntrain] = useState(50); // secondary air, % of primary
  const t = useTick(on, 1);
  const mixedMass = (100 + entrain) / 100; // relative to primary = 1.0
  const mixedSpeed = (100 / mixedMass).toFixed(0); // relative, falls as mass grows
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Secondary air pulled in</label>
        <input type="range" min="0" max="100" value={entrain} onChange={(e) => setEntrain(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: accent }}>{entrain}% of primary</span>
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={entrain === 0
        ? "No secondary air — the shroud is doing nothing and the jet is just the hot primary flow."
        : `The fast primary jet drags in ${entrain}% extra air. Mixed mass ${mixedMass.toFixed(2)}×, mixed speed ~${mixedSpeed}% of the primary jet — heavier, slower, cooler, and more thrust at low speed.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {/* shroud */}
          <path d="M60 40 L260 40 L260 110 L60 110 Z" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="6 3" />
          <text x="160" y="30" fontSize="7.5" fill="#9fb38a" textAnchor="middle">ejector shroud (no moving parts)</text>
          {/* primary nozzle */}
          <path d="M20 60 L110 68 L110 82 L20 90 Z" fill="#141a10" stroke={accent} />
          <text x="52" y="52" fontSize="7" fill={accent2}>primary (hot, fast)</text>
          {/* secondary air inlets */}
          {entrain > 0 && [0, 1, 2].map((i) => {
            const f = ((t * 0.6 + i / 3) % 1);
            return (
              <g key={i}>
                <circle cx={120 + f * 60} cy={48 + i * 2} r="2" fill="#60a5fa" opacity={1 - f * 0.5} />
                <circle cx={120 + f * 60} cy={102 - i * 2} r="2" fill="#60a5fa" opacity={1 - f * 0.5} />
              </g>
            );
          })}
          <text x="140" y="52" fontSize="7" fill="#60a5fa">secondary (cool, slow)</text>
          {/* mixed jet leaving */}
          {Array.from({ length: 8 }).map((_, i) => {
            const f = ((t * 0.7 + i / 8) % 1);
            const r = 2 + f * (2 + entrain / 40);
            return <circle key={i} cx={200 + f * 100} cy={75 + Math.sin(i * 1.5) * (3 + f * 4)} r={r} fill={heat(0.45 + f * 0.3)} opacity={1 - f * 0.5} />;
          })}
          <text x="20" y="132" fontSize="8" fill="#c8d6b8">mixed mass {mixedMass.toFixed(2)}× primary · mixed speed ~{mixedSpeed}% · best at low speed; shroud weight &amp; drag limit it to specialist aircraft</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 5.6 · Nozzle flow vs adjacent surfaces ══════════════ */
export function NozzleSurfaces({ accent = "#a3e635", accent2 = "#ecfccb", session }) {
  const [angle, setAngle] = useState(10); // degrees the jet is angled toward the flap
  const [on, setOn] = usePlay(true);
  const t = useTick(on, 1);
  const hit = Math.max(0, (angle - 4) / 16); // 0..1 impingement severity
  const loss = (hit * 6).toFixed(1); // relative installed-thrust loss, %
  const flapY = 118 - angle * 1.6;
  return (
    <div>
      <div className="ge-thr" style={{ marginBottom: 8 }}>
        <label>Jet angle toward the flap</label>
        <input type="range" min="0" max="20" value={angle} onChange={(e) => setAngle(+e.target.value)} style={{ accentColor: accent }} />
        <span style={{ color: angle > 12 ? "#ff8a65" : accent }}>{angle}°</span>
        <PlayPill on={on} set={setOn} label="Flow" />
      </div>
      <VStage label={hit < 0.05
        ? "Jet clears the flap — clean air behind the nozzle, minimal interference and no extra heat on the structure."
        : hit < 0.5
          ? `The jet is brushing the flap — the plume heats it and disturbs the flow over it. Installed thrust loss ≈ ${loss}% (relative).`
          : `Strong impingement — the hot jet is hitting the flap hard, heating it and costing ≈ ${loss}% of installed thrust (relative). This is why nozzle placement is an airframe decision, not just an engine one.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {/* fuselage / tail */}
          <path d="M20 30 L260 30 L300 46 L300 104 L260 120 L20 120 Z" fill="#141a10" stroke="#3a4a2e" />
          <text x="30" y="44" fontSize="7.5" fill="#9fb38a">rear fuselage</text>
          {/* flap surface the jet can hit */}
          <line x1="200" y1={flapY} x2="300" y2={flapY + 6} stroke={hit > 0.05 ? "#ff8a65" : accent2} strokeWidth="3" />
          <text x="250" y={flapY - 6} fontSize="7" fill={hit > 0.05 ? "#ff8a65" : "#9fb38a"} textAnchor="middle">flap / tail surface</text>
          {/* nozzle */}
          <path d="M20 62 L110 68 L110 82 L20 88 Z" fill="#0d120a" stroke={accent} />
          <text x="52" y="56" fontSize="7" fill={accent2}>nozzle</text>
          {/* jet plume, angled toward the flap */}
          {Array.from({ length: 10 }).map((_, i) => {
            const f = ((t * 0.8 + i / 10) % 1);
            const x = 112 + f * 170;
            const y = 75 + f * angle * 1.6 + Math.sin(i * 1.4) * (2 + f * 4);
            const hot = hit > 0.05 && f > 0.55;
            return <circle key={i} cx={x} cy={y} r={2 + f * 2.5} fill={hot ? "#ff5722" : heat(0.7)} opacity={1 - f * 0.5} />;
          })}
          {/* impingement glow on the flap */}
          {hit > 0.05 && <ellipse cx="252" cy={flapY + 2} rx={34 * hit + 8} ry="5" fill="#ff5722" opacity={0.35 + hit * 0.4} />}
          <text x="20" y="140" fontSize="8" fill="#c8d6b8">installed thrust is always less than test-stand thrust — boat-tail drag, base drag and jet interference all take a share</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 5.11 · Noise prevention ══════════════ */
export function NoiseNozzle({ accent = "#a3e635", accent2 = "#ecfccb", session }) {
  const [type, setType] = useState("chevron");
  const TYPES = {
    plain: { label: "Plain round", noise: 100, note: "A sharp boundary between fast jet and still air — violent, noisy mixing. The loudest of the three." },
    lobed: { label: "Lobed / corrugated", noise: 88, note: "Fingers of fast and slow air mix gradually instead of all at once — quieter jet mixing for a small thrust cost." },
    chevron: { label: "Chevron", noise: 84, note: "Saw-tooth teeth stir the two streams into vortices. The quietest here — the familiar serrated edge on airliner nacelles." },
  };
  const n = TYPES[type];
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={type} onChange={setType} options={Object.entries(TYPES).map(([v, c]) => ({ v, label: c.label }))} />
      </div>
      <VStage label={`${n.note} Jet-noise index ${n.noise} (plain = 100, relative — lower is quieter).`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {/* nozzle edge, drawn per type */}
          {type === "plain" && (
            <path d="M60 50 L260 50 L260 100 L60 100 Z" fill="#141a10" stroke={accent} strokeWidth="2" />
          )}
          {type === "lobed" && (
            <path d="M60 50 L260 50 Q250 62 260 68 Q250 75 260 82 Q250 88 260 100 L60 100 Z" fill="#141a10" stroke={accent} strokeWidth="2" />
          )}
          {type === "chevron" && (
            <path d="M60 50 L260 50 L250 62 L262 66 L250 74 L262 78 L250 86 L262 90 L250 100 L60 100 Z" fill="#141a10" stroke={accent} strokeWidth="2" />
          )}
          <text x="60" y="42" fontSize="7.5" fill="#9fb38a">{n.label} nozzle edge</text>
          {/* mixing turbulence — rougher for the plain nozzle */}
          {Array.from({ length: type === "plain" ? 10 : type === "lobed" ? 7 : 5 }).map((_, i) => (
            <circle key={i} cx={270 + (i % 3) * 12} cy={62 + (i % 4) * 9} r={2 + (i % 3)} fill="#ff8a65" opacity="0.55" />
          ))}
          {/* noise meter */}
          <text x="20" y="126" fontSize="8" fill="#c8d6b8">jet noise</text>
          <rect x="70" y="116" width="180" height="10" rx="5" fill="#2a3324" />
          <rect x="70" y="116" width={n.noise * 1.8} height="10" rx="5" fill={n.noise > 95 ? "#ff5722" : accent} />
          <text x="256" y="124" fontSize="9" fill={n.noise > 95 ? "#ff5722" : accent} fontWeight="700">{n.noise}</text>
          <text x="20" y="142" fontSize="7.5" fill="#9fb38a">jet noise rules at take-off · fan noise rules on approach · acoustic liners absorb tones inside the nacelle</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 5.12 · Engine emissions ══════════════ */
export function EmissionsChart({ accent = "#a3e635", accent2 = "#ecfccb", session }) {
  const [phase, setPhase] = useState("idle");
  const PHASES = {
    idle: { label: "Idle / taxi", vals: { CO: 90, UHC: 85, NOx: 15, Smoke: 20, "CO₂": 25 }, note: "Cool, incomplete burning at low power — CO and unburned fuel are at their worst." },
    cruise: { label: "Cruise", vals: { CO: 25, UHC: 20, NOx: 55, Smoke: 30, "CO₂": 60 }, note: "Balanced burning — moderate NOx, and CO₂ follows the fuel being burned." },
    takeoff: { label: "Take-off", vals: { CO: 15, UHC: 10, NOx: 95, Smoke: 45, "CO₂": 100 }, note: "The hottest flame makes the most NOx and the most CO₂ — lean-burn and staged combustors fight the NOx." },
  };
  const ph = PHASES[phase];
  const keys = Object.keys(ph.vals);
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={phase} onChange={setPhase} options={Object.entries(PHASES).map(([v, c]) => ({ v, label: c.label }))} />
      </div>
      <VStage label={`${ph.note} Bars are a relative index (100 = worst for that pollutant).`}>
        <svg viewBox="0 0 340 170" className="v-svg">
          {keys.map((k, i) => {
            const v = ph.vals[k];
            const x = 24 + i * 64;
            const h = v * 1.1;
            const col = k === "NOx" ? "#ff8a65" : k === "CO₂" ? accent2 : k === "Smoke" ? "#a99a91" : accent;
            return (
              <g key={k}>
                <rect x={x} y={140 - h} width="34" height={h} rx="4" fill={col} opacity="0.9" />
                <text x={x + 17} y={140 - h - 5} fontSize="8" fill="#f3e9e2" textAnchor="middle" fontWeight="700">{v}</text>
                <text x={x + 17} y="154" fontSize="7.5" fill="#9fb38a" textAnchor="middle">{k}</text>
              </g>
            );
          })}
          <line x1="14" y1="140" x2="330" y2="140" stroke="#3a4a2e" />
        </svg>
        <div className="v-chips">
          <span className="v-chip">CO + UHC: incomplete burning, worst at idle</span>
          <span className="v-chip">NOx: hot flame, worst at take-off</span>
          <span className="v-chip">CO₂: scales with fuel burned</span>
        </div>
      </VStage>
    </div>
  );
}

/* ══════════════ 5.8 · Thrust reverser types ══════════════ */
export function ReverserTypes({ accent = "#a3e635", accent2 = "#ecfccb", session }) {
  const [type, setType] = useState("cascade");
  const [on, setOn] = usePlay(true);
  const t = useTick(on, 1);
  const TYPES = {
    cascade: { label: "Cascade", note: "Cowl slides back, blocker doors close the bypass duct, and cold fan air is turned forward through angled vanes — the modern airliner standard." },
    clamshell: { label: "Clamshell (target)", note: "Two doors swing across the hot exhaust and deflect the whole core jet forward. Simple and strong — but heavy, hot, and found on older jets." },
    bucket: { label: "Bucket", note: "Two half-bucket doors close behind the nozzle and scoop the hot jet forward. Works on the whole jet, like the clamshell, on business jets and older aircraft." },
  };
  const ty = TYPES[type];
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={type} onChange={setType} options={Object.entries(TYPES).map(([v, c]) => ({ v, label: c.label }))} />
        <PlayPill on={on} set={setOn} label="Reverse" />
      </div>
      <VStage label={`${ty.note} Deployed only on the ground, after touchdown — never in the air.`}>
        <svg viewBox="0 0 320 150" className="v-svg">
          {type === "cascade" && (
            <>
              {/* nacelle with cowl slid back, cascades exposed */}
              <rect x="40" y="55" width="120" height="40" rx="8" fill="#141a10" stroke={accent} />
              <rect x="160" y="55" width="60" height="40" fill="none" stroke={accent2} strokeDasharray="4 3" />
              <text x="190" y="48" fontSize="7" fill={accent2}>cowl slid back</text>
              {/* cascade vanes */}
              {[168, 180, 192, 204].map((x) => (
                <line key={x} x1={x} y1="58" x2={x - 8} y2="72" stroke={accent} strokeWidth="2.5" />
              ))}
              {/* fan air turning forward */}
              {Array.from({ length: 6 }).map((_, i) => {
                const f = ((t * 0.7 + i / 6) % 1);
                return <circle key={i} cx={200 - f * 90} cy={52 - f * 8} r="2.2" fill="#60a5fa" opacity={1 - f * 0.6} />;
              })}
              <text x="60" y="120" fontSize="7.5" fill="#9fb38a">cold fan air → forward through cascades · core jet still goes aft</text>
            </>
          )}
          {type === "clamshell" && (
            <>
              <rect x="40" y="55" width="120" height="40" rx="8" fill="#141a10" stroke={accent} />
              {/* two doors swung across the exhaust */}
              <line x1="160" y1="55" x2="196" y2="38" stroke={accent} strokeWidth="5" strokeLinecap="round" />
              <line x1="160" y1="95" x2="196" y2="112" stroke={accent} strokeWidth="5" strokeLinecap="round" />
              {/* hot jet deflected forward */}
              {Array.from({ length: 6 }).map((_, i) => {
                const f = ((t * 0.7 + i / 6) % 1);
                return <circle key={i} cx={190 - f * 80} cy={40 - f * 6} r={2 + f} fill={heat(0.75)} opacity={1 - f * 0.6} />;
              })}
              {Array.from({ length: 6 }).map((_, i) => {
                const f = ((t * 0.7 + i / 6) % 1);
                return <circle key={i} cx={190 - f * 80} cy={110 + f * 6} r={2 + f} fill={heat(0.75)} opacity={1 - f * 0.6} />;
              })}
              <text x="60" y="132" fontSize="7.5" fill="#9fb38a">hot core jet blocked by the doors and thrown forward</text>
            </>
          )}
          {type === "bucket" && (
            <>
              <rect x="40" y="55" width="120" height="40" rx="8" fill="#141a10" stroke={accent} />
              {/* bucket halves forming a scoop behind the nozzle */}
              <path d="M160 50 Q210 50 216 75 Q210 100 160 100" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" />
              <path d="M160 62 Q196 62 200 75 Q196 88 160 88" fill="none" stroke={accent2} strokeWidth="2" />
              {/* jet scooped forward */}
              {Array.from({ length: 6 }).map((_, i) => {
                const f = ((t * 0.7 + i / 6) % 1);
                return <circle key={i} cx={205 - f * 95} cy={75 + Math.sin(i) * 8} r={2 + f} fill={heat(0.75)} opacity={1 - f * 0.6} />;
              })}
              <text x="60" y="132" fontSize="7.5" fill="#9fb38a">the bucket scoops the hot jet and turns it forward</text>
            </>
          )}
          <text x="20" y="20" fontSize="8" fill="#c8d6b8">reversers stow before taxi speed · asymmetric deployment yaws the aircraft · brakes alone must always be enough to stop</text>
        </svg>
      </VStage>
    </div>
  );
}
