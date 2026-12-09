"use client";
/* Unit I · Piston Engine visuals (accent #4ade80 / #bbf7d0).
 * Numbers come from lib/propulsion/fragments/unit1.js (DETAIL_1).
 * Shared kit imported from ./index: PlayPill, VStage, Seg, useTick, usePlay, heat. */
import { useState } from "react";
import { PlayPill, VStage, Seg, useTick, usePlay, heat } from "./index";

/* ══════════════ 1.2 · Main Components of a Piston Engine ══════════════ */
const PISTON_PARTS = {
  head: {
    label: "Cylinder & head",
    d: "The cylinder is the room where combustion happens, and the head is its roof. The head carries the two valves and the spark plug, and the barrel outside is covered in thin cooling fins that shed heat into the slipstream.",
  },
  piston: {
    label: "Piston & rings",
    d: "The piston is a close-fitting plug pushed down by the burning gas. Its springy rings seal the gas in at the top and scrape excess oil off the cylinder wall below — worn rings show up as high oil use and low compression.",
  },
  pin: {
    label: "Gudgeon pin",
    d: "The gudgeon pin (wrist pin) is a hollow steel pin through the piston that joins it to the connecting rod, letting the rod swing as the crankshaft turns.",
  },
  rod: {
    label: "Connecting rod",
    d: "The link between the piston's straight push and the crankshaft's rotation — light, yet enormously strong. Plain rods suit inline and opposed engines; radials use a master rod with articulated rods attached.",
  },
};
export function PistonParts({ accent = "#4ade80", accent2 = "#bbf7d0", session }) {
  const [part, setPart] = useState("head");
  const on = (k) => (part === k ? accent : "#463831");
  const fill = (k) => (part === k ? accent : "#2b221d");
  return (
    <div>
      <Seg accent={accent} value={part} onChange={setPart}
        options={Object.entries(PISTON_PARTS).map(([v, p]) => ({ v, label: p.label }))} />
      <VStage label={PISTON_PARTS[part].d}>
        <svg viewBox="0 0 320 210" className="v-svg">
          {/* cylinder head */}
          <rect x="105" y="18" width="110" height="26" rx="4" fill={fill("head")} stroke={on("head")} strokeWidth="2" />
          <text x="160" y="35" fontSize="8" fill={part === "head" ? "#052e16" : "#c8b9af"} textAnchor="middle">cylinder head</text>
          {/* valves */}
          <rect x="122" y="44" width="10" height="18" fill={fill("head")} stroke={on("head")} />
          <rect x="188" y="44" width="10" height="18" fill={fill("head")} stroke={on("head")} />
          {/* spark plug */}
          <line x1="160" y1="44" x2="160" y2="30" stroke={accent2} strokeWidth="3" />
          <circle cx="160" cy="27" r="4" fill={accent2} />
          <text x="178" y="28" fontSize="7" fill="#8f8078">spark plug</text>
          {/* cylinder barrel with cooling fins */}
          <rect x="112" y="44" width="96" height="96" fill="#1c1613" stroke={on("head")} strokeWidth="2" />
          {[56, 68, 80, 92, 104, 116, 128].map((y) => (
            <line key={y} x1="104" y1={y} x2="216" y2={y} stroke={on("head")} strokeWidth="1.5" />
          ))}
          <text x="232" y="96" fontSize="7" fill="#8f8078">cooling fins</text>
          {/* piston + rings */}
          <rect x="122" y="86" width="76" height="34" rx="3" fill={fill("piston")} stroke={on("piston")} strokeWidth="2" />
          {[92, 99].map((y) => (
            <line key={y} x1="122" y1={y} x2="198" y2={y} stroke={accent2} strokeWidth="2" />
          ))}
          <text x="232" y="100" fontSize="7" fill="#8f8078">piston rings</text>
          {/* gudgeon pin */}
          <circle cx="160" cy="108" r="8" fill={fill("pin")} stroke={on("pin")} strokeWidth="2" />
          <circle cx="160" cy="108" r="3" fill="#120d0b" />
          <text x="232" y="112" fontSize="7" fill="#8f8078">gudgeon pin</text>
          {/* connecting rod */}
          <line x1="160" y1="116" x2="160" y2="176" stroke={on("rod")} strokeWidth="7" strokeLinecap="round" />
          <line x1="160" y1="116" x2="160" y2="176" stroke={fill("rod")} strokeWidth="3" strokeLinecap="round" />
          <text x="176" y="152" fontSize="7" fill="#8f8078">connecting rod</text>
          {/* crank pin */}
          <circle cx="160" cy="182" r="9" fill="#31261f" stroke={on("rod")} strokeWidth="2" />
          <text x="160" y="206" fontSize="7" fill="#8f8078" textAnchor="middle">to crankshaft ↓</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 1.3 · Crankcase ══════════════ */
const CASE_FUNCS = {
  shaft: {
    label: "House crankshaft",
    d: "The crankcase holds the crankshaft in its main bearings and the camshaft in its own bearings — the strong, hollow housing at the heart of the engine.",
  },
  loads: {
    label: "Carry loads",
    d: "It takes the push of every power stroke and passes it to the engine mounts and the airframe. Inside, webs and ribs stiffen the case against the crankshaft's twisting loads.",
  },
  sump: {
    label: "Oil sump",
    d: "The case forms the oil sump (or the housing for the oil system) at its bottom, and the breather on top vents the pressure that builds as the pistons move — a blocked breather can push oil past the seals.",
  },
  mounts: {
    label: "Mount accessories",
    d: "Machined pads on the case mount the magnetos, the oil pump and the starter, all driven from the crankshaft. The case is usually cast aluminium alloy, split in two halves along the crankshaft centre line.",
  },
};
export function CrankcaseView({ accent = "#4ade80", accent2 = "#bbf7d0", session }) {
  const [fn, setFn] = useState("shaft");
  const hi = (k) => (fn === k ? accent : "#463831");
  return (
    <div>
      <Seg accent={accent} value={fn} onChange={setFn}
        options={Object.entries(CASE_FUNCS).map(([v, p]) => ({ v, label: p.label }))} />
      <VStage label={CASE_FUNCS[fn].d}>
        <svg viewBox="0 0 320 190" className="v-svg">
          {/* breather pipe */}
          <rect x="152" y="8" width="16" height="18" fill={fn === "sump" ? accent : "#2b221d"} stroke={hi("sump")} strokeWidth="2" />
          <text x="196" y="20" fontSize="7" fill="#8f8078">breather</text>
          {/* case body — split line down the middle */}
          <rect x="50" y="26" width="220" height="120" rx="14" fill="#1c1613" stroke={hi("loads")} strokeWidth="2.5" />
          <line x1="50" y1="86" x2="270" y2="86" stroke={hi("loads")} strokeDasharray="5 4" />
          <text x="60" y="42" fontSize="7" fill="#8f8078">cast aluminium alloy case</text>
          {/* crankshaft + main bearings */}
          <circle cx="160" cy="86" r="26" fill="#120d0b" stroke={hi("shaft")} strokeWidth="3" />
          <circle cx="160" cy="86" r="12" fill={fn === "shaft" ? accent : "#31261f"} stroke={hi("shaft")} strokeWidth="2" />
          {[86, 130, 160, 190, 234].map((x) => (
            <circle key={x} cx={x} cy="86" r="4" fill={fn === "shaft" ? accent2 : "#463831"} />
          ))}
          <text x="160" y="128" fontSize="7" fill="#8f8078" textAnchor="middle">crankshaft in main bearings</text>
          {/* accessory pads */}
          <rect x="246" y="52" width="24" height="16" rx="2" fill={fn === "mounts" ? accent : "#2b221d"} stroke={hi("mounts")} strokeWidth="2" />
          <rect x="246" y="100" width="24" height="16" rx="2" fill={fn === "mounts" ? accent : "#2b221d"} stroke={hi("mounts")} strokeWidth="2" />
          <text x="276" y="64" fontSize="7" fill="#8f8078">magneto</text>
          <text x="276" y="112" fontSize="7" fill="#8f8078">oil pump</text>
          {/* oil sump */}
          <path d="M90 146 L230 146 L214 172 Q160 180 106 172 Z" fill={fn === "sump" ? accent : "#2b221d"} stroke={hi("sump")} strokeWidth="2" opacity={fn === "sump" ? 0.9 : 1} />
          <text x="160" y="164" fontSize="7" fill={fn === "sump" ? "#052e16" : "#c8b9af"} textAnchor="middle">oil sump</text>
          {/* engine mounts */}
          <line x1="70" y1="146" x2="50" y2="186" stroke={hi("loads")} strokeWidth="3" />
          <line x1="250" y1="146" x2="270" y2="186" stroke={hi("loads")} strokeWidth="3" />
          <text x="160" y="188" fontSize="7" fill="#8f8078" textAnchor="middle">loads → engine mounts → airframe</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 1.4 · Crankshaft ══════════════ */
const THROW_INFO = {
  1: "One crank pin — serves one or two cylinders, as in the smallest engines.",
  2: "Two crank pins — serves two cylinders, with power strokes spread around the rotation.",
  4: "Four crank pins — serves four cylinders, smoother power delivery than two throws.",
  6: "Six crank pins — serves six cylinders; the smoothest, but a longer, heavier shaft.",
};
export function CrankshaftView({ accent = "#4ade80", accent2 = "#bbf7d0", session }) {
  const [on, setOn] = usePlay(true);
  const [throws, setThrows] = useState(4);
  const [cw, setCw] = useState("on");
  const t = useTick(on, 1);
  const ang = t * 140; // degrees of rotation
  const xs = [60, 116, 172, 228, 268, 292].slice(0, throws);
  // spread throw angles evenly; 4-throw uses the classic 0/180 layout
  const phase = (i) => (throws === 4 ? (i % 2) * 180 : (i * 360) / throws);
  return (
    <div>
      <div className="ge-top">
        <Seg accent={accent} value={throws} onChange={setThrows}
          options={[1, 2, 4, 6].map((n) => ({ v: n, label: `${n} throw${n > 1 ? "s" : ""}` }))} />
        <Seg accent={accent} value={cw} onChange={setCw}
          options={[{ v: "on", label: "Counterweights on" }, { v: "off", label: "Off" }]} />
        <PlayPill on={on} set={setOn} label="Spin" />
      </div>
      <VStage label={`${throws}-throw crankshaft: ${THROW_INFO[throws]} ${cw === "on" ? "Counterweights sit opposite each pin to balance the spinning mass and cut vibration." : "Without counterweights the shaft would shake the engine, fatigue the mounts and wear the bearings."}`}>
        <svg viewBox="0 0 320 170" className="v-svg">
          {/* shaft axis */}
          <line x1="20" y1="85" x2="300" y2="85" stroke="#463831" strokeWidth="2" strokeDasharray="2 4" />
          <text x="20" y="20" fontSize="7" fill="#8f8078">front → propeller flange</text>
          <text x="300" y="20" fontSize="7" fill="#8f8078" textAnchor="end">rear → camshaft &amp; accessories</text>
          {xs.map((x, i) => {
            const a = ((ang + phase(i)) * Math.PI) / 180;
            const px = x + Math.sin(a) * 22, py = 85 - Math.cos(a) * 22;
            const cxp = x - Math.sin(a) * 18, cyp = 85 + Math.cos(a) * 18;
            return (
              <g key={x}>
                {/* web */}
                <line x1={x} y1="85" x2={px} y2={py} stroke={accent} strokeWidth="6" strokeLinecap="round" />
                {/* crank pin */}
                <circle cx={px} cy={py} r="7" fill="#31261f" stroke={accent2} strokeWidth="2" />
                {/* main journal */}
                <circle cx={x} cy="85" r="6" fill="#1c1613" stroke={accent} strokeWidth="2" />
                {/* counterweight opposite the pin */}
                {cw === "on" && <path d={`M ${cxp - 10} ${cyp} A 12 12 0 0 0 ${cxp + 10} ${cyp} Z`} fill={accent} opacity="0.55" />}
                <text x={x} y="140" fontSize="7" fill="#8f8078" textAnchor="middle">pin {i + 1}</text>
              </g>
            );
          })}
          {/* propeller flange */}
          <circle cx="26" cy="85" r="12" fill="#2b221d" stroke={accent} strokeWidth="2" />
          <text x="26" y="118" fontSize="7" fill="#8f8078" textAnchor="middle">prop</text>
          <text x="160" y="160" fontSize="7" fill="#8f8078" textAnchor="middle">Journals define the shaft axis · pins are offset and driven by the connecting rods · webs join them in one steel forging</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 1.5 · Cam and Valve Mechanism ══════════════ */
const TRAIN_PARTS = ["cam", "tappet", "push rod", "rocker arm", "valve"];
export function ValveTrainView({ accent = "#4ade80", accent2 = "#bbf7d0", session }) {
  const [on, setOn] = usePlay(true);
  const [camRpm, setCamRpm] = useState(600);
  const t = useTick(on, camRpm / 600);
  const lift = Math.max(0, Math.sin(t * Math.PI * 2)); // 0..1 valve lift
  const rocker = lift * 14; // rocker tilt in degrees
  const valveY = 62 + lift * 12; // valve drops open
  return (
    <div>
      <div className="v-slider">
        <span>Camshaft speed</span>
        <input type="range" min="300" max="1500" step="50" value={camRpm} onChange={(e) => setCamRpm(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{camRpm} rpm</b>
      </div>
      <VStage pill={<PlayPill on={on} set={setOn} label="Run" />}
        label={`The camshaft turns at half crankshaft speed — ${camRpm} rpm here means the crankshaft runs at ${camRpm * 2} rpm. Cam lobe lifts tappet → push rod → rocker arm → valve opens against its spring, then the spring snaps it shut.`}>
        <svg viewBox="0 0 320 190" className="v-svg">
          {/* camshaft + lobe */}
          <g transform={`translate(90,158) rotate(${t * 360})`}>
            <ellipse cx="0" cy="-8" rx="14" ry="20" fill={accent} opacity="0.85" />
            <circle r="7" fill="#31261f" stroke={accent2} />
          </g>
          <text x="90" y="186" fontSize="7" fill="#8f8078" textAnchor="middle">cam (on camshaft)</text>
          {/* tappet */}
          <rect x="80" y={132 - lift * 8} width="20" height="14" rx="2" fill="#2b221d" stroke={accent} strokeWidth="1.5" />
          <text x="116" y={140 - lift * 8} fontSize="7" fill="#8f8078">tappet</text>
          {/* push rod */}
          <line x1="90" y1={132 - lift * 8} x2="90" y2="86" stroke={accent2} strokeWidth="4" strokeLinecap="round" />
          <text x="116" y="112" fontSize="7" fill="#8f8078">push rod</text>
          {/* rocker arm pivoting */}
          <g transform={`translate(160,80) rotate(${-rocker})`}>
            <line x1="-70" y1="0" x2="70" y2="0" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <circle r="5" fill="#31261f" stroke={accent2} />
          </g>
          <text x="160" y="66" fontSize="7" fill="#8f8078" textAnchor="middle">rocker arm (pivot)</text>
          {/* valve stem + head */}
          <line x1="230" y1="80" x2="230" y2={valveY + 34} stroke={accent2} strokeWidth="4" />
          <path d={`M 214 ${valveY + 34} L 246 ${valveY + 34} L 238 ${valveY + 46} L 222 ${valveY + 46} Z`} fill={lift > 0.05 ? accent : "#2b221d"} stroke={accent} strokeWidth="1.5" />
          <text x="262" y={valveY + 42} fontSize="7" fill="#8f8078">poppet valve</text>
          {/* valve spring */}
          <path d="M 214 84 L 222 92 L 214 100 L 222 108 L 214 116" fill="none" stroke={accent2} strokeWidth="1.5" />
          <text x="196" y="106" fontSize="7" fill="#8f8078" textAnchor="end">spring</text>
          {/* valve seat / cylinder head hint */}
          <line x1="200" y1={valveY + 46} x2="260" y2={valveY + 46} stroke="#463831" strokeWidth="3" />
          <text x="160" y="30" fontSize="8" fill={lift > 0.05 ? accent : "#8f8078"} textAnchor="middle">{lift > 0.05 ? "● valve OPEN — charge flowing" : "○ valve shut — spring holding it closed"}</text>
          <text x="160" y="46" fontSize="7" fill="#8f8078" textAnchor="middle">lift now: {(lift * 10).toFixed(1)} mm (of 10 mm) · tappet clearance lets a hot valve still close</text>
        </svg>
      </VStage>
    </div>
  );
}

/* ══════════════ 1.9 · Lubrication System ══════════════ */
const LUBE_NODES = [
  { k: "sump", label: "Sump / tank", x: 52, y: 132 },
  { k: "pump", label: "Oil pump", x: 116, y: 132 },
  { k: "filter", label: "Filter", x: 180, y: 132 },
  { k: "cooler", label: "Cooler", x: 244, y: 132 },
  { k: "bearings", label: "Bearings", x: 268, y: 62 },
  { k: "return", label: "Drains back", x: 52, y: 62 },
];
export function LubricationCircuit({ accent = "#4ade80", accent2 = "#bbf7d0", session }) {
  const [on, setOn] = usePlay(true);
  const [sys, setSys] = useState("wet");
  const t = useTick(on, 1);
  // loop path through the nodes (clockwise)
  const path = LUBE_NODES.map((n) => [n.x, n.y]);
  const at = (f) => {
    const segF = f * path.length, i = Math.floor(segF) % path.length, r = segF - Math.floor(segF);
    const a = path[i], b = path[(i + 1) % path.length];
    return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r];
  };
  return (
    <div>
      <Seg accent={accent} value={sys} onChange={setSys}
        options={[{ v: "wet", label: "Wet sump" }, { v: "dry", label: "Dry sump" }]} />
      <VStage pill={<PlayPill on={on} set={setOn} label="Flow" />}
        label={sys === "wet"
          ? "Wet sump: oil lives in the sump at the bottom of the crankcase and the pump draws from there — simple and light, for aircraft that fly upright."
          : "Dry sump: scavenge pumps move the oil to a separate tank, so the engine can fly inverted or aerobatic without the pump sucking air."}>
        <svg viewBox="0 0 320 180" className="v-svg">
          {/* circuit loop */}
          <path d="M52 132 L244 132 L268 100 L268 62 L52 62 Z" fill="none" stroke="#463831" strokeWidth="2" />
          {/* animated oil dots */}
          {Array.from({ length: 10 }).map((_, i) => {
            const [x, y] = at(((t * 0.12 + i / 10) % 1));
            return <circle key={i} cx={x} cy={y} r="3" fill={accent} opacity="0.9" />;
          })}
          {LUBE_NODES.map((n) => (
            <g key={n.k}>
              <rect x={n.x - 26} y={n.y - 14} width="52" height="28" rx="6" fill="#1c1613" stroke={accent} strokeWidth="1.5" />
              <text x={n.x} y={n.y + 3} fontSize="7" fill="#c8b9af" textAnchor="middle">{n.label}</text>
            </g>
          ))}
          {/* relief valve + pressure note */}
          <text x="160" y="170" fontSize="7" fill="#8f8078" textAnchor="middle">
            {sys === "wet" ? "Sump under the crankcase · gear pump driven from the crankshaft · relief valve caps pressure" : "Separate tank + scavenge pumps · tank sits where it cools well and its level is easy to check"}
          </text>
          <text x="160" y="30" fontSize="7" fill={accent2} textAnchor="middle">Oil lubricates, cools, seals and cleans — one fluid doing four jobs</text>
        </svg>
      </VStage>
      <div className="v-chips">
        <span className="v-chip">Pump: moves the oil</span>
        <span className="v-chip">Filter: catches metal &amp; carbon</span>
        <span className="v-chip">Cooler: sheds the heat</span>
        <span className="v-chip">Relief valve: caps pressure</span>
      </div>
    </div>
  );
}

/* ══════════════ 1.12 · Cylinder Compression Check ══════════════ */
const LEAK_SOURCES = {
  exhaust: { label: "Exhaust valve", heard: "hissing at the exhaust pipe", fix: "A leaking exhaust valve — re-seat or replace the valve." },
  intake: { label: "Intake valve", heard: "hissing at the carburettor intake", fix: "A leaking intake valve — re-seat or replace the valve." },
  rings: { label: "Piston rings", heard: "hissing at the crankcase breather (blow-by)", fix: "Worn rings letting gas past the piston — rings / cylinder need work." },
  gasket: { label: "Head gasket", heard: "hissing around the cylinder head joint", fix: "A leaking head gasket — re-torque or replace the gasket." },
};
export function CompressionGauge({ accent = "#4ade80", accent2 = "#bbf7d0", session }) {
  const [leak, setLeak] = useState(10); // % of supply pressure lost
  const [src, setSrc] = useState("exhaust");
  const held = Math.round(80 * (1 - leak / 100));
  const verdict = held >= 60 ? { t: "PASS", c: accent, d: "Cylinder seals well — 60/80 or better is serviceable." }
    : held >= 50 ? { t: "WATCH", c: "#fbbf24", d: "Below the usual 60/80 pass mark — re-check at the next service and watch the trend." }
    : { t: "FAIL", c: "#f87171", d: "Low compression — investigate the leak before the engine flies." };
  const needle = -90 + (held / 80) * 180; // degrees across the dial
  return (
    <div>
      <div className="v-slider">
        <span>Leak (air escaping)</span>
        <input type="range" min="0" max="40" value={leak} onChange={(e) => setLeak(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{leak}%</b>
      </div>
      <Seg accent={accent} value={src} onChange={setSrc}
        options={Object.entries(LEAK_SOURCES).map(([v, s]) => ({ v, label: s.label }))} />
      <VStage label={`Differential test: regulated 80 psi air is fed into the cylinder at top dead centre, both valves closed. This cylinder holds ${held}/80. ${LEAK_SOURCES[src].fix}`}>
        <svg viewBox="0 0 320 170" className="v-svg">
          {/* gauge dial */}
          <path d="M 60 130 A 100 100 0 0 1 260 130" fill="none" stroke="#463831" strokeWidth="10" />
          <path d="M 60 130 A 100 100 0 0 1 260 130" fill="none" stroke={verdict.c} strokeWidth="10" strokeDasharray={`${(held / 80) * 314} 314`} />
          {[0, 20, 40, 60, 80].map((v) => {
            const a = ((-90 + (v / 80) * 180) * Math.PI) / 180;
            return <text key={v} x={160 + Math.sin(a) * 82} y={130 - Math.cos(a) * 82} fontSize="7" fill="#8f8078" textAnchor="middle">{v}</text>;
          })}
          {/* needle */}
          <line x1="160" y1="130" x2={160 + Math.sin((needle * Math.PI) / 180) * 88} y2={130 - Math.cos((needle * Math.PI) / 180) * 88} stroke="#f3e9e2" strokeWidth="3" strokeLinecap="round" />
          <circle cx="160" cy="130" r="7" fill="#31261f" stroke={accent} />
          <text x="160" y="158" fontSize="11" fill={verdict.c} textAnchor="middle" fontWeight="700">{held}/80 psi — {verdict.t}</text>
          <text x="160" y="20" fontSize="8" fill="#c8b9af" textAnchor="middle">Air escapes: {LEAK_SOURCES[src].heard}</text>
          <text x="160" y="36" fontSize="7" fill="#8f8078" textAnchor="middle">One low cylinder = one faulty part · low readings everywhere = general wear</text>
        </svg>
      </VStage>
      <div className="v-fact">{verdict.d}</div>
    </div>
  );
}

/* ══════════════ 1.8 · Otto Cycle – Actual Performance ══════════════ */
export function OttoActual({ accent = "#4ade80", accent2 = "#bbf7d0", session }) {
  const [r, setR] = useState(8);
  const [loss, setLoss] = useState(20); // % of ideal efficiency lost to real-world effects
  const gamma = 1.4;
  const etaIdeal = (1 - Math.pow(r, 1 - gamma)) * 100;
  const etaActual = etaIdeal * (1 - loss / 100);
  const inset = loss / 100; // shrink the actual loop with losses
  return (
    <div>
      <div className="v-slider">
        <span>Compression ratio</span>
        <input type="range" min="5" max="12" step="0.5" value={r} onChange={(e) => setR(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{r}:1</b>
      </div>
      <div className="v-slider">
        <span>Real-world losses (heat, burn time, pumping, friction)</span>
        <input type="range" min="0" max="40" value={loss} onChange={(e) => setLoss(+e.target.value)} style={{ accentColor: accent }} />
        <b style={{ color: accent }}>{loss}%</b>
      </div>
      <VStage label={`Ideal Otto efficiency η = 1 − r^(1−γ) with γ = 1.4. At r = 8 the worked example gives 56.5% ideal; a real engine delivers roughly half of that once heat loss, finite burn time, pumping and friction take their share.`}>
        <svg viewBox="0 0 320 180" className="v-svg">
          <line x1="40" y1="150" x2="300" y2="150" stroke="#463831" /><text x="300" y="164" fontSize="8" fill="#8f8078" textAnchor="end">Volume →</text>
          <line x1="40" y1="150" x2="40" y2="16" stroke="#463831" /><text x="46" y="14" fontSize="8" fill="#8f8078">Pressure</text>
          {/* ideal loop (dashed) */}
          <path d="M 90 140 L 78 46 L 250 46 L 262 140 Z" fill={accent} fillOpacity="0.08" stroke={accent2} strokeWidth="2" strokeDasharray="5 4" />
          {/* actual loop (solid, rounded + shrunk by losses) */}
          <path d={`M ${90 + inset * 14} 140 Q ${78 + inset * 16} ${96 - inset * 10} ${96 + inset * 22} ${58 + inset * 12} L ${232 - inset * 22} ${58 + inset * 12} Q ${248 - inset * 16} ${96 - inset * 10} ${250 - inset * 14} 140 Z`}
            fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2.5" />
          <text x="160" y="100" fontSize="8" fill="#c8b9af" textAnchor="middle">net work = loop area</text>
          <text x="100" y="34" fontSize="7" fill={accent2}>ideal (dashed)</text>
          <text x="220" y="34" fontSize="7" fill={accent}>actual (solid)</text>
          <text x="160" y="176" fontSize="7" fill="#8f8078" textAnchor="middle">Real burn is not instant, so the sharp corners round off — and heat leaking to the walls shrinks the loop</text>
        </svg>
      </VStage>
      <div className="v-row">
        <div className="v-fact">Ideal η at r = {r}: <b style={{ color: accent2 }}>{etaIdeal.toFixed(1)}%</b></div>
        <div className="v-fact">Actual η (after {loss}% losses): <b style={{ color: accent }}>{etaActual.toFixed(1)}%</b></div>
      </div>
      <div className="v-fact">Same engine as the lesson's worked example: 4 cylinders, 7.43 L swept volume, 2,400 rpm, 9 bar MEP → about 134 kW indicated, and at 85% mechanical efficiency about 114 kW (153 hp) at the shaft.</div>
    </div>
  );
}
