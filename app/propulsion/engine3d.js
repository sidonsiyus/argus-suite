"use client";
/* Propulsion 3D engine viewer — stylized turbofan built from three.js
 * primitives (no external model files). three.js is dynamically imported
 * only when the viewer scrolls near the viewport, so it stays out of the
 * initial bundle. Tap a part (or its chip) to highlight it and jump to
 * the matching session — same mapping as the cross-section explorer. */
import { useEffect, useRef, useState } from "react";
import { track } from "./tracking";

const PARTS = [
  { k: "intake", label: "Intake", sid: "2.1", unit: "Unit II", d: "The fan and intake slow the incoming air and raise its pressure before the compressor — the ram effect at work." },
  { k: "compressor", label: "Compressor", sid: "3.1", unit: "Unit III", d: "Squeezes the air in stages — centrifugal and axial — raising its pressure and temperature." },
  { k: "combustor", label: "Combustor", sid: "3.6", unit: "Unit III", d: "Burns fuel in the compressed air at nearly constant pressure, adding a huge amount of heat." },
  { k: "turbine", label: "Turbine", sid: "4.1", unit: "Unit IV", d: "Extracts just enough energy from the hot gas to drive the compressor and fan through the shaft." },
  { k: "nozzle", label: "Nozzle", sid: "5.1", unit: "Unit V", d: "Accelerates the remaining gas into a high-speed jet — that is the thrust." },
];

const CSS = `
.prop-e3d{margin-top:22px;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:20px 22px}
.prop-e3d-stage{position:relative;margin-top:14px;border:1px solid var(--line);border-radius:14px;overflow:hidden;
  background:radial-gradient(120% 140% at 50% 0%,var(--panel2) 0%,var(--bg2) 70%);aspect-ratio:16/9;max-height:460px}
@media (max-width:640px){.prop-e3d-stage{aspect-ratio:4/3}}
.prop-e3d-stage canvas{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab}
.prop-e3d-stage canvas:active{cursor:grabbing}
.prop-e3d-hint{position:absolute;left:12px;bottom:10px;font-size:11.5px;font-weight:600;letter-spacing:.02em;
  color:var(--sub);background:color-mix(in srgb,var(--panel) 78%,transparent);border:1px solid var(--line);
  border-radius:999px;padding:4px 10px;pointer-events:none}
.prop-e3d-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;
  padding:24px;color:var(--sub);font-size:14px;line-height:1.6}
.prop-e3d-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.prop-e3d-chip{border:1px solid var(--hair);background:var(--panel2);color:var(--ink);border-radius:999px;
  padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;transition:border-color .15s,color .15s,background .15s}
.prop-e3d-chip:hover{border-color:var(--red);color:var(--red)}
.prop-e3d-chip.on{background:var(--grad);border-color:transparent;color:#fff}
`;

export function Engine3D({ go }) {
  const [sel, setSel] = useState("combustor");
  const [state, setState] = useState("idle"); // idle | loading | ready | fallback
  const stageRef = useRef(null);
  const selRef = useRef(sel);
  selRef.current = sel;
  const applySelRef = useRef(null);
  const cur = PARTS.find((p) => p.k === sel) || PARTS[0];

  useEffect(() => { if (applySelRef.current) applySelRef.current(sel); }, [sel]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let disposed = false;
    let cleanup = null;
    let started = false;

    const start = async () => {
      if (started || disposed) return;
      started = true;
      setState("loading");
      let THREE;
      try {
        THREE = await import("three");
      } catch (e) {
        if (!disposed) setState("fallback");
        return;
      }
      if (disposed) return;
      try {
        cleanup = initScene(THREE, stage, {
          getSel: () => selRef.current,
          onPick: (k) => setSel(k),
          registerApply: (fn) => { applySelRef.current = fn; },
        });
        if (!disposed) {
          setState("ready");
          try { track("lab_open", { detail: "engine-3d" }); } catch (e) {}
        }
      } catch (e) {
        if (!disposed) setState("fallback");
      }
    };

    const io = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) start(); },
      { rootMargin: "240px" }
    );
    io.observe(stage);
    return () => {
      disposed = true;
      io.disconnect();
      if (cleanup) cleanup();
      applySelRef.current = null;
    };
  }, []);

  return (
    <div className="prop-e3d" id="engine-3d">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="gtem-sec-eyebrow">The engine in 3D · drag to rotate, tap a part</div>
      <div className="gtem-course-h"><span className="gtem-k">3D viewer</span><h2>Walk around the engine</h2></div>
      <p style={{ color: "var(--sub)", fontSize: 14, lineHeight: 1.6 }}>
        A stylized turbofan you can turn over in your hands. Tap the intake, compressor,
        combustor, turbine or nozzle — then jump straight into that session.
      </p>
      <div className="prop-e3d-stage" ref={stageRef} role="img"
        aria-label="Interactive 3D model of a turbofan jet engine. Use the part buttons below to select a section.">
        {state !== "ready" && (
          <div className="prop-e3d-msg">
            {state === "fallback"
              ? <span>3D isn’t available on this device/browser — the cross-section explorer above covers the same five parts, and the buttons below still jump to each session.</span>
              : <span>Loading the 3D engine…</span>}
          </div>
        )}
        {state === "ready" && <div className="prop-e3d-hint">Drag to rotate · pinch / scroll to zoom · tap a part</div>}
      </div>
      <div className="prop-e3d-chips" role="group" aria-label="Engine parts">
        {PARTS.map((p) => (
          <button key={p.k} className={"prop-e3d-chip" + (sel === p.k ? " on" : "")}
            aria-pressed={sel === p.k} onClick={() => setSel(p.k)}>{p.label}</button>
        ))}
      </div>
      <div className="gtem-xsec-info">
        <div><b>{cur.label}</b> <span>· {cur.unit} · Session {cur.sid}</span><p>{cur.d}</p></div>
        <button className="gtem-btn sm" onClick={() => go(cur.sid)}>Open {cur.label} session →</button>
      </div>
    </div>
  );
}

/* ── scene construction (three.js primitives only) ── */
function initScene(THREE, stage, { getSel, onPick, registerApply }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xd8ffe2, 0x1a2a1f, 1.05));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(4, 6, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x4ade80, 1.1);
  rim.position.set(-7, 2, -5);
  scene.add(rim);
  const glow = new THREE.PointLight(0xff8a3c, 14, 6, 1.8);
  glow.position.set(0.45, 0, 0);
  scene.add(glow);

  const M = {
    steel: () => new THREE.MeshStandardMaterial({ color: 0x9fb4a8, metalness: 0.85, roughness: 0.32 }),
    darkSteel: () => new THREE.MeshStandardMaterial({ color: 0x54655c, metalness: 0.85, roughness: 0.42 }),
    blade: () => new THREE.MeshStandardMaterial({ color: 0xc7d8cd, metalness: 0.9, roughness: 0.24 }),
    green: () => new THREE.MeshStandardMaterial({ color: 0x1d7a44, metalness: 0.55, roughness: 0.38 }),
    nacelle: () => new THREE.MeshStandardMaterial({ color: 0x7fae8f, metalness: 0.4, roughness: 0.25, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
    hot: () => new THREE.MeshStandardMaterial({ color: 0x8a5a3c, metalness: 0.7, roughness: 0.45, emissive: 0xff6a1a, emissiveIntensity: 0.35 }),
    flame: () => new THREE.MeshStandardMaterial({ color: 0xffa04d, emissive: 0xff7a1a, emissiveIntensity: 1.6, roughness: 0.6 }),
  };

  const engine = new THREE.Group();
  scene.add(engine);
  const partGroups = {};
  const spinners = [];
  const mkPart = (k) => {
    const g = new THREE.Group();
    g.userData.part = k;
    partGroups[k] = g;
    engine.add(g);
    return g;
  };
  // Cylinder along X: rPlus = radius at +X (exhaust side), rMinus at −X (intake side)
  const cylX = (rPlus, rMinus, len, mat, open = false, seg = 48) => {
    const geo = new THREE.CylinderGeometry(rPlus, rMinus, len, seg, 1, open);
    geo.rotateZ(-Math.PI / 2);
    return new THREE.Mesh(geo, mat);
  };
  const torusX = (r, tube, mat) => {
    const geo = new THREE.TorusGeometry(r, tube, 14, 56);
    geo.rotateY(Math.PI / 2);
    return new THREE.Mesh(geo, mat);
  };
  const bladeRing = (count, rInner, rOuter, chord, mat, pitch = 0.55) => {
    const g = new THREE.Group();
    const h = rOuter - rInner;
    const geo = new THREE.BoxGeometry(0.045, h, chord);
    geo.translate(0, rInner + h / 2, 0);
    for (let i = 0; i < count; i++) {
      const holder = new THREE.Group();
      const b = new THREE.Mesh(geo, mat);
      b.rotation.y = pitch;
      holder.add(b);
      holder.rotation.x = (i / count) * Math.PI * 2;
      g.add(holder);
    }
    return g;
  };

  /* Intake: nacelle shell, lip, fan + spinner */
  const intake = mkPart("intake");
  const nacelle = cylX(1.34, 1.52, 4.7, M.nacelle(), true, 64);
  nacelle.position.x = -0.45;
  intake.add(nacelle);
  const lip = torusX(1.5, 0.1, M.green());
  lip.position.x = -2.8;
  intake.add(lip);
  const fan = new THREE.Group();
  fan.position.x = -2.35;
  const spinnerGeo = new THREE.ConeGeometry(0.34, 0.85, 32);
  spinnerGeo.rotateZ(Math.PI / 2); // tip toward −X
  const spinner = new THREE.Mesh(spinnerGeo, M.green());
  spinner.position.x = -0.18;
  fan.add(spinner);
  fan.add(bladeRing(18, 0.3, 1.42, 0.34, M.blade(), 0.6));
  const fanHub = cylX(0.34, 0.34, 0.3, M.darkSteel());
  fan.add(fanHub);
  intake.add(fan);
  spinners.push({ g: fan, speed: 1.6 });
  // bypass outlet ring at the back of the nacelle
  const bypass = torusX(1.33, 0.055, M.darkSteel());
  bypass.position.x = 1.9;
  intake.add(bypass);

  /* Compressor: shrinking axial stages inside a core casing */
  const compressor = mkPart("compressor");
  const compSpin = new THREE.Group();
  const stages = 6;
  for (let i = 0; i < stages; i++) {
    const t = i / (stages - 1);
    const r = 1.02 - t * 0.42;
    const x = -1.72 + i * 0.27;
    const disc = cylX(r * 0.92, r, 0.16, i % 2 ? M.darkSteel() : M.steel());
    disc.position.x = x;
    compSpin.add(disc);
    const blades = bladeRing(24, r * 0.55, r * 0.98, 0.13, M.blade(), 0.7);
    blades.position.x = x + 0.12;
    compSpin.add(blades);
  }
  compressor.add(compSpin);
  spinners.push({ g: compSpin, speed: 2.6 });
  const compCase = cylX(0.72, 1.14, 1.85, M.nacelle(), true, 56);
  compCase.position.x = -0.95;
  compressor.add(compCase);

  /* Combustor: annular chamber with a glowing core */
  const combustor = mkPart("combustor");
  const combCase = cylX(0.8, 0.72, 0.95, M.steel(), true, 56);
  combCase.position.x = 0.45;
  combustor.add(combCase);
  const flameTube = cylX(0.52, 0.58, 0.85, M.flame(), true, 48);
  flameTube.position.x = 0.45;
  combustor.add(flameTube);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const nozGeo = new THREE.ConeGeometry(0.07, 0.22, 12);
    nozGeo.rotateZ(-Math.PI / 2); // tip toward +X
    const noz = new THREE.Mesh(nozGeo, M.darkSteel());
    noz.position.set(0.02, Math.cos(a) * 0.62, Math.sin(a) * 0.62);
    combustor.add(noz);
  }
  const combRingF = torusX(0.74, 0.05, M.green());
  combRingF.position.x = -0.02;
  combustor.add(combRingF);
  const combRingR = torusX(0.81, 0.05, M.green());
  combRingR.position.x = 0.92;
  combustor.add(combRingR);

  /* Turbine: hot stages + the shaft that drives fan & compressor */
  const turbine = mkPart("turbine");
  const turbSpin = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const r = 0.74 + i * 0.06;
    const x = 1.18 + i * 0.3;
    const disc = cylX(r, r * 0.94, 0.15, M.hot());
    disc.position.x = x;
    turbSpin.add(disc);
    const blades = bladeRing(26, r * 0.5, r * 1.02, 0.12, M.hot(), -0.7);
    blades.position.x = x + 0.13;
    turbSpin.add(blades);
  }
  const shaft = cylX(0.15, 0.15, 4.5, M.darkSteel());
  shaft.position.x = -0.05;
  turbSpin.add(shaft);
  turbine.add(turbSpin);
  spinners.push({ g: turbSpin, speed: 2.6 });
  const turbCase = cylX(0.98, 0.86, 1.05, M.nacelle(), true, 56);
  turbCase.position.x = 1.45;
  turbine.add(turbCase);

  /* Nozzle: converging exhaust cone + plug */
  const nozzle = mkPart("nozzle");
  const nozCone = cylX(0.6, 0.98, 1.05, M.darkSteel(), true, 56);
  nozCone.position.x = 2.45;
  nozCone.material.side = THREE.DoubleSide;
  nozzle.add(nozCone);
  const plugGeo = new THREE.ConeGeometry(0.34, 0.95, 36);
  plugGeo.rotateZ(-Math.PI / 2); // tip toward +X
  const plug = new THREE.Mesh(plugGeo, M.steel());
  plug.position.x = 2.55;
  nozzle.add(plug);
  const nozLip = torusX(0.6, 0.045, M.green());
  nozLip.position.x = 2.97;
  nozzle.add(nozLip);
  const jetGlow = cylX(0.3, 0.52, 0.5, M.flame(), true, 40);
  jetGlow.position.x = 3.05;
  jetGlow.material.transparent = true;
  jetGlow.material.opacity = 0.35;
  jetGlow.material.depthWrite = false;
  nozzle.add(jetGlow);

  engine.rotation.z = 0.02;

  /* selection highlight — remember each material's base emissive */
  const partMats = {};
  Object.entries(partGroups).forEach(([k, g]) => {
    const mats = new Set();
    g.traverse((o) => { if (o.isMesh) mats.add(o.material); });
    partMats[k] = [...mats];
    partMats[k].forEach((m) => {
      m.userData.baseEmissive = m.emissive ? m.emissive.getHex() : 0x000000;
      m.userData.baseIntensity = m.emissiveIntensity ?? 1;
    });
  });
  let selected = getSel();
  const applySel = (k) => {
    selected = k;
    Object.entries(partMats).forEach(([pk, mats]) => {
      mats.forEach((m) => {
        if (!m.emissive) return;
        if (pk === k) { m.emissive.setHex(0x22c55e); }
        else { m.emissive.setHex(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseIntensity; }
      });
    });
  };
  applySel(selected);
  registerApply(applySel);

  /* camera orbit — custom, so touch-action:pan-y keeps page scroll alive */
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let theta = 0.62, phi = 1.12, radius = 9.6;
  let autoRotate = !reduced;
  let idleTimer = null;
  const placeCamera = () => {
    camera.position.set(
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(0.1, 0, 0);
  };
  placeCamera();

  const el = renderer.domElement;
  const pointers = new Map();
  let downAt = 0, downX = 0, downY = 0, pinchDist = 0;
  const stopAuto = () => {
    autoRotate = false;
    if (idleTimer) clearTimeout(idleTimer);
    if (!reduced) idleTimer = setTimeout(() => { autoRotate = true; }, 6000);
  };
  const onPointerDown = (e) => {
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { downAt = performance.now(); downX = e.clientX; downY = e.clientY; }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
    stopAuto();
  };
  const onPointerMove = (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      theta -= dx * 0.008;
      phi = Math.min(2.55, Math.max(0.35, phi - dy * 0.006));
      placeCamera();
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0 && d > 0) {
        radius = Math.min(15, Math.max(5.5, radius * (pinchDist / d)));
        placeCamera();
      }
      pinchDist = d;
    }
  };
  const raycaster = new THREE.Raycaster();
  const onPointerUp = (e) => {
    const wasTap = pointers.size === 1 &&
      performance.now() - downAt < 450 &&
      Math.hypot(e.clientX - downX, e.clientY - downY) < 7;
    pointers.delete(e.pointerId);
    if (!wasTap) return;
    const rect = el.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(engine.children, true);
    for (const hit of hits) {
      let o = hit.object;
      while (o && !o.userData.part) o = o.parent;
      // the transparent nacelle wraps everything — only accept it when
      // nothing more specific was hit
      if (o && o.userData.part) {
        if (o.userData.part === "intake" && hits.length > 1) continue;
        onPick(o.userData.part);
        break;
      }
    }
  };
  const onPointerCancel = (e) => { pointers.delete(e.pointerId); };
  const onWheel = (e) => {
    e.preventDefault();
    stopAuto();
    radius = Math.min(15, Math.max(5.5, radius * (e.deltaY > 0 ? 1.09 : 0.92)));
    placeCamera();
  };
  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerup", onPointerUp);
  el.addEventListener("pointercancel", onPointerCancel);
  el.addEventListener("wheel", onWheel, { passive: false });

  /* sizing */
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  /* render loop — paused off-screen / hidden tab */
  let raf = 0, running = false, last = performance.now();
  const tick = (now) => {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!reduced) spinners.forEach((s) => { s.g.rotation.x += s.speed * dt; });
    if (autoRotate) { theta += dt * 0.22; placeCamera(); }
    const pulse = 0.32 + 0.16 * Math.sin(now / 320);
    (partMats[selected] || []).forEach((m) => {
      if (m.emissive) m.emissiveIntensity = Math.max(m.userData.baseIntensity, pulse);
    });
    glow.intensity = 13 + Math.sin(now / 140) * 2.5;
    renderer.render(scene, camera);
  };
  const setRunning = (on) => {
    if (on === running) return;
    running = on;
    if (running) { last = performance.now(); raf = requestAnimationFrame(tick); }
    else cancelAnimationFrame(raf);
  };
  let inView = true;
  const io = new IntersectionObserver((entries) => {
    inView = entries.some((e) => e.isIntersecting);
    setRunning(inView && !document.hidden);
  }, { threshold: 0.04 });
  io.observe(stage);
  const onVis = () => setRunning(inView && !document.hidden);
  document.addEventListener("visibilitychange", onVis);
  renderer.render(scene, camera);

  return () => {
    setRunning(false);
    if (idleTimer) clearTimeout(idleTimer);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    el.removeEventListener("pointerdown", onPointerDown);
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("pointercancel", onPointerCancel);
    el.removeEventListener("wheel", onWheel);
    scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    renderer.dispose();
    if (el.parentNode === stage) stage.removeChild(el);
  };
}
