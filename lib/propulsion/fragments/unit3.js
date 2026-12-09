// Aerospace Propulsion — Unit III · Compressors and Combustion Chambers.
// Sessions 3.1–3.12. Deep per-session lessons, keyed by session id.
// Shape matches lib/gtem/content.js: { overview, sections: [{h,p}], takeaways,
// keyTerms: [{t,d}], applications: [] }. QUIZ shape matches lib/gtem/assessments.js:
// { q, options: [4], answer: <index>, explain }. EXTRA shape matches lib/gtem/extra.js.
// Worked examples in 3.2, 3.4 and 3.12 were checked by hand calculation (see numbers in text).

export const DETAIL_3 = {
  "3.1": {
    overview:
      "A centrifugal compressor does in one spinning disc what an axial compressor needs many stages to do. Air enters at the centre of the impeller, is flung outward at high speed, and is then slowed in a diffuser so that its speed becomes pressure. It is the simplest compressor in a jet engine, which is why it still powers small gas turbines, auxiliary power units and turboshafts today.",
    sections: [
      { h: "How the impeller adds energy", p: "The impeller is a disc carrying radial blades, spinning at tens of thousands of revolutions per minute. Air enters axially at the centre, called the eye, and the blades drag it round with the disc. Centrifugal force then flings the air outward to the rim, so it leaves the impeller much faster than it entered. All the energy the compressor adds is first given to the air as kinetic energy — speed — and only afterwards is that speed converted into pressure." },
      { h: "The diffuser turns speed into pressure", p: "Air leaving the impeller tip is moving very fast, often close to the speed of sound, but its pressure has barely risen. The diffuser is a widening passage that slows this fast air down in a controlled way. As velocity falls, static pressure rises — the same trade that a subsonic inlet makes. A well-designed diffuser recovers most of the kinetic energy as pressure, and a poorly designed one wastes it as turbulence and heat, which is why diffuser shape matters so much." },
      { h: "Impeller, diffuser and compressor manifold", p: "The three parts work as a team. The impeller adds kinetic energy, the diffuser converts it into pressure, and the manifold — also called the volute or collector — gathers the air from around the diffuser and delivers it smoothly to the combustion chamber. The manifold must collect the flow evenly all the way round, or the pressure reaching the combustor will be uneven. Together the three parts form one complete centrifugal stage." },
      { h: "Single-entry vs double-entry impellers", p: "A single-entry impeller takes air in from one side only, through one eye. A double-entry impeller has an eye on each side, so air enters from both directions into the same disc. The double-entry design roughly doubles the mass flow a single impeller can swallow, and it balances the axial thrust on the shaft because the two inlet flows push in opposite directions. The cost is a wider, more complex casing and a longer flow path to the diffuser." },
    ],
    takeaways: [
      "The impeller adds kinetic energy; the diffuser converts it into pressure",
      "Air enters at the eye, is flung outward, then slowed to raise pressure",
      "Impeller + diffuser + manifold make one complete centrifugal stage",
      "Double-entry impellers roughly double the flow and balance axial thrust",
    ],
    keyTerms: [
      { t: "Impeller", d: "The spinning disc with radial blades that flings air outward and adds kinetic energy to it." },
      { t: "Diffuser", d: "A widening passage that slows fast air down so its kinetic energy becomes static pressure." },
      { t: "Manifold (volute)", d: "The collector casing that gathers air from around the diffuser and delivers it to the combustor." },
      { t: "Eye", d: "The centre inlet of the impeller, where air enters axially before being flung outward." },
    ],
    applications: [
      "Small gas turbines and turboshafts use a centrifugal stage as their whole compressor — compact and rugged.",
      "Auxiliary power units (APUs) on airliners commonly use a single centrifugal compressor stage.",
      "Turbochargers on piston aircraft engines are centrifugal compressors driven by an exhaust turbine.",
    ],
  },
  "3.2": {
    overview:
      "Velocity triangles put numbers on a centrifugal compressor: they split the air's velocity into parts at the impeller inlet and outlet, and from them come the work done, the temperature rise and the pressure ratio. The one correction you must never forget is the slip factor: the air never quite keeps up with the blade tips.",
    sections: [
      { h: "Velocity triangles and work done", p: "A velocity triangle splits the air's absolute velocity into a radial (through-flow) part and a whirl (tangential) part, and shows the blade speed alongside them. At the inlet the air usually arrives with no whirl, so its relative velocity is set by the blade speed and the axial inlet velocity. At the outlet the air has a large whirl component, and the Euler work equation says the work done per kilogram is the blade speed times the change in whirl velocity: W = U2·Cw2 − U1·Cw1." },
      { h: "Slip factor and pressure ratio", p: "In a perfect world the air would leave the impeller tip moving tangentially at exactly the blade tip speed, but it does not. The air slips backward relative to the blades, so its whirl velocity is less than the tip speed. The slip factor, usually written σ, is the ratio of the actual whirl velocity to the tip speed, and a typical value is about 0.9. Because work depends on whirl velocity, slip directly trims the work done, the temperature rise and the pressure ratio the stage can reach." },
      { h: "From work to temperature rise and pressure ratio", p: "Once the work per kilogram is known, the stagnation temperature rise follows from the specific heat of air: ΔT0 = W ÷ cp, with cp about 1005 J/kg·K. The pressure ratio then comes from the isentropic relation, using the temperature rise an ideal (loss-free) compressor would need — the actual temperature rise divided by the efficiency. So the chain is fixed: triangles give work, work gives temperature rise, and temperature rise with efficiency gives pressure ratio." },
      { h: "Worked example — slip factor and pressure ratio", p: "Take U2 = 400 m/s, slip factor σ = 0.9, no inlet whirl. Step 1: Cw2 = σ × U2 = 0.9 × 400 = 360 m/s. Step 2: work W = U2 × Cw2 = 400 × 360 = 144,000 J/kg = 144 kJ/kg. Step 3: temperature rise ΔT0 = 144,000 ÷ 1005 = 143.3 K (288 K → 431.3 K). Step 4: with efficiency 0.85 the ideal rise is 121.8 K, giving 409.8 K. Step 5: pressure ratio = (409.8 ÷ 288)^3.5 = 3.44." },
    ],
    takeaways: [
      "Velocity triangles split air velocity into radial and whirl parts at inlet and outlet",
      "Work per kg = U2·Cw2 − U1·Cw1 (Euler work); with no inlet whirl, W = U2·Cw2",
      "Slip factor σ ≈ 0.9: the air leaves slower tangentially than the blade tip",
      "Worked example: U2 = 400 m/s, σ = 0.9 gives 144 kJ/kg and a pressure ratio of 3.44",
    ],
    keyTerms: [
      { t: "Velocity triangle", d: "A diagram splitting air velocity into radial, whirl and relative parts at a blade inlet or outlet." },
      { t: "Whirl velocity (Cw)", d: "The tangential component of the air's absolute velocity — the part that carries the work." },
      { t: "Slip factor (σ)", d: "Actual outlet whirl velocity divided by impeller tip speed; typically about 0.9 for radial blades." },
      { t: "Euler work", d: "Work per unit mass from the change in whirl velocity: W = U2·Cw2 − U1·Cw1." },
    ],
    applications: [
      "Designers size a centrifugal stage from its velocity triangles before any metal is cut.",
      "A slip factor near 0.9 is assumed in textbook sizing of small gas-turbine compressors.",
      "Test engineers check a compressor against its predicted pressure ratio from measured tip speed and slip.",
    ],
  },
  "3.3": {
    overview:
      "The axial compressor is the opposite idea to the centrifugal: instead of one disc doing all the work, many small stages in a line each add a little pressure. Air flows straight through, parallel to the shaft, past alternating rows of rotating and stationary blades. It is slim, passes huge amounts of air, and is the compressor of every large jet engine.",
    sections: [
      { h: "Principle of operation and construction", p: "Air flows axially — parallel to the shaft — through row after row of blades. Each rotor row speeds the air up and adds energy, and the stator row behind it slows the air down and converts that extra speed into pressure, exactly like a tiny centrifugal stage stretched out in a line. A single rotor-stator pair adds only a small pressure rise, so a real compressor stacks many such pairs, and the air is squeezed a little more at every step." },
      { h: "Concept of a compressor stage", p: "One stage is one rotor plus one stator. The rotor does the work: its blades push the air, raising its velocity and its pressure slightly. The stator does no work — it is stationary — but it turns the flow back to the axial direction and acts as a diffuser, converting the velocity the rotor added into a further pressure rise. If you can draw one stage and its velocity triangles, you can understand the whole compressor, because the rest is repetition." },
      { h: "Rotor and stator — who does what", p: "Think of the rotor as the worker and the stator as the guide. Rotor blades are aerofoils mounted on a spinning drum or discs; they accelerate the air and raise its total pressure. Stator blades are fixed aerofoils mounted on the casing; they remove the swirl the rotor created, straighten the flow for the next rotor, and diffuse it to raise static pressure. Both rows must be shaped so the air meets each blade at a gentle angle, or the flow separates and the stage stalls." },
      { h: "Multi-spool arrangement", p: "A long single-shaft compressor is hard to control, because the front and rear stages want to run at different speeds. The answer is to split the compressor into spools: a low-pressure (LP) spool and a high-pressure (HP) spool, each on its own concentric shaft with its own turbine driving it. Each spool can then run near its own best speed, which widens the stable operating range and lets the engine start and accelerate without the compressor stalling." },
    ],
    takeaways: [
      "Axial flow: air moves parallel to the shaft through many rotor-stator rows",
      "One stage = one rotor (does the work) + one stator (diffuses and straightens)",
      "Each stage adds only a small pressure rise, so stages are stacked",
      "LP and HP spools on concentric shafts let each group run at its best speed",
    ],
    keyTerms: [
      { t: "Stage", d: "One rotor row plus the following stator row — the repeating unit of an axial compressor." },
      { t: "Rotor", d: "A row of blades on the spinning shaft that adds energy and velocity to the air." },
      { t: "Stator", d: "A row of fixed blades on the casing that straightens and diffuses the flow, raising pressure." },
      { t: "Spool", d: "A shaft with its compressor and turbine sections, running as one assembly (LP spool, HP spool)." },
    ],
    applications: [
      "Every large turbofan (airliner engines) uses a multi-spool axial compressor with many stages.",
      "Industrial gas turbines for power generation use long axial compressors on a single or twin spool.",
      "High-pressure-ratio military engines split compression across LP and HP spools for stability.",
    ],
  },
  "3.4": {
    overview:
      "This session puts numbers on an axial stage. The velocity triangles across one rotor and stator tell you how much work the stage does, how the pressure rise splits between rotor and stator — the degree of reaction — and what pressure ratio a single stage can deliver. Then a straight comparison shows why big engines are axial and small ones are often centrifugal.",
    sections: [
      { h: "Velocity triangles for a stage", p: "Draw the triangles at three places: rotor inlet, rotor outlet (stator inlet), and stator outlet. At the rotor inlet the air arrives axially, so its relative velocity is set by the blade speed and the axial velocity. The rotor turns the flow and adds whirl, raising its relative speed and its pressure. The stator then removes the whirl and diffuses the flow back toward the axial direction. The change in whirl velocity across the rotor, ΔCw, is the number the whole stage calculation hangs on." },
      { h: "Work done, degree of reaction and pressure ratio per stage", p: "The work per kilogram is again the Euler result: W = U × ΔCw, where U is the blade speed at the mean radius. The degree of reaction tells you how the static pressure rise splits between rotor and stator — 50% reaction means the two share it equally, the common choice because it keeps both rows doing similar, gentle work. The temperature rise is W ÷ cp, and with stage efficiency the isentropic rise gives the stage pressure ratio: a modest 1.15 to 1.25." },
      { h: "Worked check — one axial stage", p: "Take U = 250 m/s and ΔCw = 70 m/s. Work W = U × ΔCw = 250 × 70 = 17,500 J/kg = 17.5 kJ/kg. Temperature rise ΔT = 17,500 ÷ 1005 = 17.4 K. With stage efficiency 0.90 the ideal rise is 15.7 K, so the ideal outlet temperature is 288 + 15.7 = 303.7 K. Pressure ratio = (303.7 ÷ 288)^3.5 = 1.20. One stage gives only 1.20 — so a ratio of 20 needs many stages, which is why axial compressors are long." },
      { h: "Comparison with the centrifugal compressor", p: "The centrifugal stage of session 3.2 gave a pressure ratio of about 3.4 in a single stage; an axial stage gives about 1.2. But the axial wins on flow: it is slim, passes a huge mass of air with a small frontal area, and stacks efficiently to high overall ratios. The centrifugal wins on simplicity, ruggedness, one-stage pressure rise and tolerance of dirt and damage. Rule of thumb: large engines and high mass flows go axial; small engines, APUs and turbochargers go centrifugal — and many small turbines combine both." },
    ],
    takeaways: [
      "Stage work per kg = U × ΔCw; ΔCw is the whirl change across the rotor",
      "Degree of reaction splits the pressure rise between rotor and stator (50% is typical)",
      "One axial stage gives a pressure ratio of only about 1.15–1.25",
      "Axial = slim, high flow, many stages; centrifugal = one big rise, compact, rugged",
    ],
    keyTerms: [
      { t: "Degree of reaction", d: "The fraction of the stage's static pressure rise that happens in the rotor (50% = shared equally with the stator)." },
      { t: "Mean radius", d: "The radius midway between hub and tip, where stage triangles and blade speed are usually calculated." },
      { t: "Stage pressure ratio", d: "Outlet pressure divided by inlet pressure for one stage — about 1.15–1.25 for an axial stage." },
      { t: "ΔCw", d: "The change in whirl (tangential) velocity across the rotor — the quantity that sets the stage work." },
    ],
    applications: [
      "Airliner turbofans stack 10–15 axial stages to reach overall pressure ratios above 30:1.",
      "A small turboshaft may use a few axial stages plus one centrifugal stage for the final rise.",
      "Compressor designers pick the degree of reaction (often 50%) to balance rotor and stator loading.",
    ],
  },
  "3.5": {
    overview:
      "A compressor is happiest at its design point. Away from it — at low speed, during starting, or when the airflow is disturbed — the blades can stall, and a stalled compressor can surge: a violent, whole-engine flow reversal. This session explains both, the map that shows where the danger lies, and the bleed valves and variable vanes that keep the engine safe.",
    sections: [
      { h: "Compressor stall and surge", p: "Stall is local: a blade row meets the air at too steep an angle, the flow separates like a wing stalling, and that part of the compressor stops pumping properly. Surge is the whole-engine consequence: the pressure built up behind the compressor can no longer be held, so the flow reverses violently through the engine with a loud bang, the engine shakes, and thrust collapses. Stall can be one cell rotating around the annulus; surge is the entire flow going backwards, and it can damage blades and bearings." },
      { h: "Bleed valves and variable stator vanes", p: "Two tools keep the compressor stable when it is off its design point. Bleed valves open at low speed and dump some air from the middle of the compressor overboard, so the front stages — which would otherwise be overloaded — get an easier job. Variable stator vanes rotate to change the angle at which air meets the next rotor, keeping the incidence gentle as speed changes. Together they widen the safe operating range, and they close automatically as the engine reaches its normal speed." },
      { h: "Compressor performance map", p: "The compressor map plots pressure ratio against mass flow, with a line for each rotational speed. On it you can see the operating line — where the engine actually runs — and the surge line, the boundary beyond which the compressor surges. The gap between them is the surge margin, and it is the engine's safety cushion. A good map keeps a healthy margin at every speed; a poor one, or a damaged compressor, erodes it until a small disturbance is enough to trigger a surge." },
      { h: "What a pilot and engineer see", p: "In the cockpit a surge is unmistakable: a bang, vibration, a flickering engine pressure ratio and a falling exhaust temperature as the flow breaks down. The immediate action is to retard the throttle and let the compressor recover. On the ground, engineers look for the cause — damaged or dirty blades, a stuck bleed valve or variable vane, or a distorted inlet — because a surge is a symptom, and the lost surge margin must be fixed before the engine flies again." },
    ],
    takeaways: [
      "Stall is local blade separation; surge is a violent whole-engine flow reversal",
      "Bleed valves dump mid-compressor air at low speed to unload the front stages",
      "Variable stator vanes keep blade incidence gentle across the speed range",
      "The map's surge margin is the safety gap between the operating line and the surge line",
    ],
    keyTerms: [
      { t: "Stall", d: "Local flow separation on compressor blades when the air meets them at too steep an angle." },
      { t: "Surge", d: "A violent, whole-engine reversal of flow when the compressor can no longer hold its pressure rise." },
      { t: "Surge margin", d: "The gap between the operating line and the surge line on the compressor map — the safety cushion." },
      { t: "Bleed valve", d: "A valve that dumps air from mid-compressor at low speed to keep the front stages stable." },
    ],
    applications: [
      "Every jet start-up opens bleed valves automatically to get the compressor through its unstable low-speed range.",
      "Variable stator vanes are standard on modern multi-spool turbofans for stall-free acceleration.",
      "Surge margin is checked on engine test beds by deliberately approaching the surge line.",
    ],
  },
  "3.6": {
    overview:
      "The combustion chamber is where the engine's energy is released. It must burn fuel completely, stay lit across every condition, lose as little pressure as possible, and hand the turbine gas at an even temperature. To do that with air rushing through at high speed, it splits the air into three zones — and only a small part of the air is used for burning at all.",
    sections: [
      { h: "Requirements of a combustion chamber", p: "A combustor has a hard list of jobs. It must burn the fuel completely so no energy is wasted as smoke or unburned hydrocarbons. It must stay lit from a cold start to full power, and relight in flight if it ever flames out. It must lose very little total pressure, because every bit lost is thrust lost. And it must deliver gas to the turbine at a uniform temperature — hot spots burn blades — all in a short, light can between compressor and turbine." },
      { h: "Primary, secondary and dilution zones", p: "The air is split into three jobs along the chamber. In the primary zone, roughly a quarter of the air mixes with the fuel and burns — the mixture here is near the ideal fuel–air ratio, so the flame is stable and hot. In the secondary (intermediate) zone, more air is added to finish burning any leftover fuel and smoke. In the dilution zone, the remaining air — most of it — is mixed in to cool the gas down to a temperature the turbine blades can survive." },
      { h: "Combustion process and fuel–air ratio", p: "Fuel burns only within a narrow range of fuel–air ratios: too lean and the flame will not hold; too rich and it smokes and wastes fuel. The engine's overall ratio is very lean — about 1 part fuel to 60–70 parts air by mass at cruise — far too lean to burn alone. That is why the primary zone exists: it burns a small share of the air at a burnable ratio, and the rest is added afterwards for cooling and completing the burn." },
      { h: "Why the flame does not blow out", p: "Air rushes through the combustor at tens of metres per second, while a flame can only spread through a still mixture at a few metres per second — so an unprotected flame would simply be blown out of the back. The combustor solves this by creating a slow, reversing pocket of hot gas in the primary zone (the subject of session 3.10) that constantly re-ignites the fresh mixture. The flame is therefore anchored in one place, even though the air around it is racing past." },
    ],
    takeaways: [
      "A combustor must burn completely, stay lit, lose little pressure, and deliver even temperature",
      "Primary zone burns, secondary zone finishes the burn, dilution zone cools the gas",
      "Only about a quarter of the air burns; most of it is for cooling and dilution",
      "Overall fuel–air ratio is very lean (~1:60–70); the primary zone burns a rich pocket of it",
    ],
    keyTerms: [
      { t: "Primary zone", d: "The front part of the combustor where fuel and a small share of the air burn at a stable ratio." },
      { t: "Dilution zone", d: "The rear part where most of the air is added to cool the gas to a turbine-safe temperature." },
      { t: "Fuel–air ratio", d: "Mass of fuel per mass of air; the overall engine ratio is very lean, the primary zone much richer." },
      { t: "Pressure loss", d: "The small drop in total pressure across the combustor — kept low because it costs thrust." },
    ],
    applications: [
      "Every jet combustor — can, cannular or annular — uses the same three-zone air split.",
      "Dilution air is sized so the turbine entry temperature stays within blade limits at take-off.",
      "Combustor pressure loss is measured on test beds as a key acceptance figure (typically a few percent).",
    ],
  },
  "3.7": {
    overview:
      "Liquid fuel cannot burn as a stream — it has to be broken into a fine mist first. Atomization turns the fuel spray into tiny droplets with a huge total surface area, so the droplets evaporate in milliseconds and mix with the air before the flame reaches them. Big drops burn late, smoke, and can even reach the turbine still burning; fine drops burn cleanly and completely.",
    sections: [
      { h: "Need for fuel atomization", p: "A jet of liquid fuel has almost no surface area compared with its volume, so it evaporates slowly and burns poorly. Break the same fuel into droplets a few tens of microns across and the total surface area becomes enormous, so evaporation and mixing happen in a fraction of a second. That speed matters: the air spends only a few milliseconds inside the combustor, so the fuel must be ready to burn almost as soon as it leaves the nozzle, or it will leave the chamber unburned." },
      { h: "Methods of atomization — pressure, air-blast, vaporizing", p: "There are three classic ways to make the mist. Pressure atomization forces fuel at high pressure through a small swirl orifice, so it leaves as a hollow cone of fine droplets. Air-blast atomization uses a fast stream of compressor air to shred a slow fuel film into droplets — it works well at low fuel pressure. Vaporizing atomization feeds fuel into a hot tube inside the flame, where it evaporates before it ever meets the main air stream, giving a very even, pre-mixed spray." },
      { h: "Factors affecting droplet size", p: "Smaller droplets come from higher fuel pressure, faster atomizing air, lower fuel viscosity and a well-designed nozzle. Cold, thick fuel makes bigger droplets, which is one reason cold starts are harder and smokier. Air velocity across the nozzle also matters: a strong air-blast shears the fuel film finer. Designers balance all of these, because droplets that are too fine can be carried past the flame, while droplets that are too coarse burn late and leave smoke and unburned fuel." },
      { h: "What poor atomization looks like", p: "When atomization is poor, the symptoms are easy to read: smoky exhaust, high fuel consumption, a patchy flame, and carbon deposits on the combustor liner and turbine nozzles. At altitude, where the air is thin and cold, evaporation is slower and the problem gets worse — a reason relight at altitude is a certification test. The cure is always the same: a clean, correctly rated nozzle, the right fuel pressure, and enough atomizing air to do the job." },
    ],
    takeaways: [
      "Fuel must be a fine mist — droplets evaporate and mix in milliseconds",
      "Pressure, air-blast and vaporizing atomizers make the mist three different ways",
      "Higher pressure and faster air give smaller droplets; cold, thick fuel gives larger ones",
      "Poor atomization shows as smoke, wasted fuel and carbon on the liner and turbine",
    ],
    keyTerms: [
      { t: "Atomization", d: "Breaking liquid fuel into a fine spray of tiny droplets so it evaporates and burns quickly." },
      { t: "Pressure atomizer", d: "A nozzle that makes a fine spray by forcing fuel at high pressure through a swirl orifice." },
      { t: "Air-blast atomizer", d: "A nozzle that uses fast compressor air to shred a fuel film into droplets at low fuel pressure." },
      { t: "Droplet size", d: "The diameter of spray droplets — tens of microns is typical; smaller means faster evaporation." },
    ],
    applications: [
      "Airliner combustors use air-blast nozzles so the spray stays fine even at low-power idle.",
      "Cold-weather starts are harder because cold fuel is more viscous and atomizes into larger droplets.",
      "Nozzle coking (carbon build-up) is a routine maintenance check because it spoils atomization.",
    ],
  },
  "3.8": {
    overview:
      "The fuel nozzle is the last metre of the fuel system and the first metre of the flame. It has to spray the right amount of fuel, in the right pattern, from idle to full power — a flow range of ten to one or more. That is why there is not one nozzle design but several, each solving the wide-flow problem in its own way.",
    sections: [
      { h: "Simplex and duplex nozzles", p: "A simplex nozzle has a single fuel orifice, so it sprays well at high flow but poorly at low flow, when the pressure behind it is too small to atomize. A duplex nozzle fixes this with two orifices and a flow divider: a small primary orifice handles starting and idle, and a larger secondary opens as flow rises, so the spray stays fine across the range. The duplex is more complex, with a divider valve that must work perfectly, but it is the standard answer to the wide flow range." },
      { h: "Air-blast and vaporizer nozzles", p: "An air-blast nozzle lets fast compressor air do the atomizing, so the fuel can be delivered at low pressure and still spray finely — ideal at idle and low power, where a pressure nozzle would dribble. A vaporizer nozzle feeds fuel into a small tube that sits inside the flame; the fuel evaporates in the tube and emerges as vapour, already mixed with a little air. Vaporizer nozzles give a very clean, even burn and are hard to block, but the tubes live in the hottest part of the chamber." },
      { h: "Fuel spray pattern and nozzle maintenance", p: "A healthy nozzle produces a clean, even, hollow cone of spray, centred on the combustor axis. If the cone is lopsided, streaky or off-centre, one side of the liner overheats while the other side runs cold and smoky. Maintenance is therefore a spray-pattern check on a test rig: nozzles are flow-checked, cleaned of carbon (coking) and replaced when the pattern or the flow number drifts outside limits, because a bad nozzle can quietly burn a hole in a liner." },
      { h: "Choosing between the types", p: "There is no single best nozzle — each type trades something away. Simplex is simple and cheap but weak at low flow. Duplex covers the whole flow range but adds a divider valve. Air-blast is excellent at low power but needs a good air supply and careful design. Vaporizer gives the cleanest burn but puts hardware in the flame. Engine makers pick the type that fits the engine's size, its operating range and how much complexity the maintenance team can accept." },
    ],
    takeaways: [
      "A nozzle must spray well from idle to full power — a flow range of ten to one or more",
      "Duplex nozzles stage two orifices so the spray stays fine at low and high flow",
      "Air-blast nozzles use fast air to atomize; vaporizers evaporate fuel in a hot tube",
      "Spray pattern is a maintenance check — a bad pattern overheats one side of the liner",
    ],
    keyTerms: [
      { t: "Simplex nozzle", d: "A single-orifice pressure nozzle — simple, but with poor atomization at low fuel flow." },
      { t: "Duplex nozzle", d: "A two-orifice nozzle with a flow divider, giving good atomization across the full flow range." },
      { t: "Flow divider", d: "The valve in a duplex nozzle that sends fuel to the primary orifice first, then opens the secondary." },
      { t: "Coking", d: "Carbon deposits that build up on a nozzle and spoil its spray pattern and flow." },
    ],
    applications: [
      "Duplex nozzles are standard on larger turbofans, where the idle-to-take-off flow range is widest.",
      "Air-blast nozzles suit engines that idle a lot, such as helicopter turboshafts and APUs.",
      "Nozzle flow checks are part of routine hot-section inspections on airliner engines.",
    ],
  },
  "3.9": {
    overview:
      "The combustion chamber comes in three shapes: separate cans, cans inside a ring, and one continuous ring. They all do the same job with the same three zones, but they differ in weight, length, ease of development and how evenly they feed the turbine. The history of the jet engine is, in part, the move from cans to the annular chamber.",
    sections: [
      { h: "Can (tubular) type", p: "The can combustor is a set of separate cylindrical chambers arranged in a ring around the engine, each with its own fuel nozzle and flame tube. It is the oldest design and the easiest to develop: one can can be tested on a rig by itself, and a damaged can be replaced without touching the others. The price is weight and length — the cans need their own casings and interconnecting tubes, and the gas leaving separate cans is less uniform when it reaches the turbine." },
      { h: "Can-annular (cannular) type", p: "The cannular design keeps individual flame tubes but puts them all inside one common annular casing, with cross-over tubes letting the flame spread from can to can during starting. It saves the weight of separate outer casings and shortens the engine compared with pure cans, while keeping the easy development and maintenance of separate flame tubes. It was the compromise that powered many early and mid-generation jets, before the fully annular chamber matured." },
      { h: "Annular type and comparison of all three", p: "The annular combustor is a single ring-shaped chamber with no separate cans at all — one continuous flame zone around the whole engine. It is the lightest and shortest of the three, needs the least cooling air for its size, and delivers the most uniform temperature to the turbine. Its drawback is development: the whole ring has to be designed and tested as one piece, and a local problem affects the whole chamber. Modern airliner engines are almost all annular; cans survive mainly on small engines." },
      { h: "How to choose — the trade in one table", p: "Put the three side by side and the trade is clear. Can: easiest to develop and maintain, heaviest and longest, least uniform outlet temperature. Cannular: a middle step — lighter than cans, still serviceable one tube at a time. Annular: lightest, shortest, most uniform, but hardest to develop and to repair. The choice follows the engine: a small engine values simplicity and serviceability, so it keeps cans; a large airliner engine values weight, length and turbine life, so it pays the development cost of an annular chamber." },
    ],
    takeaways: [
      "Can: separate chambers — easy to develop and replace, heavy and long",
      "Cannular: separate flame tubes in one casing — the compromise design",
      "Annular: one ring chamber — lightest, shortest, most uniform temperature",
      "Modern large engines are annular; small engines often keep cans",
    ],
    keyTerms: [
      { t: "Can (tubular) combustor", d: "Separate cylindrical chambers in a ring, each with its own nozzle — the oldest design." },
      { t: "Cannular combustor", d: "Individual flame tubes inside one common annular casing, linked by cross-over tubes." },
      { t: "Annular combustor", d: "A single ring-shaped chamber — lightest and most uniform, used on modern airliners." },
      { t: "Flame tube (liner)", d: "The inner heat-resistant wall of the combustor that contains the flame and meters the air." },
    ],
    applications: [
      "Modern high-bypass turbofans (airliner engines) use annular combustors almost universally.",
      "Small turboshafts and APUs often keep can combustors for simplicity and easy maintenance.",
      "Cannular chambers powered many early jet generations as the step between cans and annular rings.",
    ],
  },
  "3.10": {
    overview:
      "A flame in a jet engine lives in a hurricane. Air races through the combustor far faster than a flame can spread, so without help the flame would simply be blown out of the back. Flame stabilization is the art of creating a small, sheltered pocket of slow, hot, reversing gas that holds the flame in one place and keeps lighting the fresh mixture as it arrives.",
    sections: [
      { h: "Need for flame stabilization", p: "A flame front moves through a still fuel–air mixture at only a few metres per second, but combustor air moves at tens of metres per second. Left alone, the flame would be carried downstream faster than it could burn back, and it would blow out. Worse, the mixture is in the chamber for only a few milliseconds, so there is no time for a slow, wandering flame. The combustor must therefore anchor the flame where the fuel is sprayed, and keep it there at every power setting." },
      { h: "Recirculation zone, swirlers and bluff bodies", p: "The anchor is a recirculation zone: a pocket of gas flowing backwards, carrying hot burned gas toward the incoming fresh mixture and lighting it. It is created two ways. A swirler — angled vanes around the fuel nozzle — spins the air, and the spinning core creates a low-pressure region that pulls gas backwards. A bluff body — a blunt obstacle in the flow — sheds a wake of slow, swirling gas behind it. Both make the same thing: a sheltered, slow, hot zone where the flame can live." },
      { h: "Flame holders and flame-out", p: "The hardware that creates the recirculation zone is the flame holder: the swirler, the bluff body, or the shaped dome of the liner itself. It must survive the hottest part of the engine and hold the recirculation steady as airflow changes. When the holder fails — or the mixture leaves its flammable limits, or the airflow is too fast — the flame blows out. That is a flame-out, and relighting needs the igniters plus a narrow window of speed and fuel flow, which is why relight capability is tested." },
      { h: "Stability, in one picture", p: "Picture a candle in a draught: shield it and it burns steadily; take the shield away and it flickers out. The recirculation zone is the shield. Inside it the gas moves slowly, so the flame has time to burn; outside it the gas races past, carrying heat to the turbine. The balance is delicate — too weak a recirculation and the flame blows out at high flow; too strong and the liner overheats. Getting that balance right across idle, cruise, take-off and relight is the core skill of combustor design." },
    ],
    takeaways: [
      "Air moves far faster than a flame can spread, so an unanchored flame blows out",
      "A recirculation zone carries hot gas back to light the fresh mixture continuously",
      "Swirlers spin the air; bluff bodies shed a slow wake — both create the zone",
      "Flame-out happens when the mixture leaves its limits or the flow is too fast",
    ],
    keyTerms: [
      { t: "Recirculation zone", d: "A pocket of slow, hot gas flowing backwards that continuously re-ignites the incoming mixture." },
      { t: "Swirler", d: "Angled vanes around the nozzle that spin the air and create a low-pressure recirculation core." },
      { t: "Bluff body", d: "A blunt obstacle in the flow whose wake is a slow, sheltered region where a flame can anchor." },
      { t: "Flame-out", d: "Loss of the flame when the mixture leaves its flammable limits or the airflow overwhelms the anchor." },
    ],
    applications: [
      "Every jet combustor anchors its flame with a swirler or bluff-body recirculation zone.",
      "Altitude relight testing proves the flame holder can re-establish the flame in thin, cold air.",
      "Afterburners use their own flame holders (gutters) to stabilize a flame in an even faster stream.",
    ],
  },
  "3.11": {
    overview:
      "A combustor never runs in one condition. Pressure, temperature, air speed, fuel–air ratio and airflow all move with throttle, altitude and weather — and each one pushes combustion efficiency and flame stability in a different direction. This session maps those effects, so you can predict what happens when any one of them changes.",
    sections: [
      { h: "Effect of pressure, temperature and inlet velocity", p: "Higher pressure helps combustion: the air is denser, the fuel evaporates faster, and the flame burns more completely with less smoke. Higher inlet air temperature also helps, because the mixture is already closer to burning. Higher inlet velocity hurts: the air spends less time in the chamber, the flame is stretched harder, and the stability margin shrinks. That is why the diffuser in front of the combustor matters — it slows the compressor delivery air to a speed the flame can cope with." },
      { h: "Effect of fuel–air ratio and air-flow rate", p: "The fuel–air ratio sets where the flame sits between its lean and rich limits. Near the ideal ratio the flame is strong and the burn complete; leaner, and the flame weakens, efficiency falls and flame-out risk rises; richer, and smoke and unburned fuel rise. Airflow works the same way through velocity: more airflow at the same fuel flow leans the mixture and speeds it up, both weakening the flame — the classic reason a flame is hardest to hold at high power and high altitude." },
      { h: "Combustion efficiency and stability limits", p: "Combustion efficiency is the fraction of the fuel's heat that is actually released in the chamber — a good combustor reaches 98–99% at cruise, but much less at idle, where the mixture is lean and the pressure low. Stability limits are the lean and rich boundaries beyond which the flame cannot hold at all, plotted as a loop against airflow: inside the loop the flame lives, outside it the flame blows out or fails to light. The wider the loop, the more forgiving the engine." },
      { h: "Reading the trends together", p: "Put the effects together and the picture is consistent: pressure and temperature help, velocity and leanness hurt, and efficiency follows the same pattern. A cold day at sea level is the combustor's easiest day — dense, cool air is still easy to burn because the pressure is high. A high-altitude relight is its hardest — thin air, low pressure, cold fuel and a fast windmilling airflow all attack stability at once. That is why relight envelopes are drawn as a region on the flight chart, not a single number." },
    ],
    takeaways: [
      "Higher pressure and temperature help combustion; higher velocity hurts it",
      "Leaner mixtures weaken the flame; richer mixtures smoke and waste fuel",
      "Efficiency is 98–99% at cruise but much lower at idle",
      "Stability limits form a loop — inside it the flame lives, outside it blows out",
    ],
    keyTerms: [
      { t: "Combustion efficiency", d: "The fraction of the fuel's available heat actually released in the combustor (98–99% at cruise)." },
      { t: "Stability loop", d: "The lean and rich limits of the flame plotted against airflow — the region where the flame holds." },
      { t: "Lean blow-out", d: "Flame-out caused by the mixture becoming too lean to sustain burning." },
      { t: "Relight envelope", d: "The region of altitude and airspeed within which a flamed-out engine can be relit in flight." },
    ],
    applications: [
      "Idle efficiency is the reason engines smoke more and burn less cleanly on the ground.",
      "Altitude relight is a certification test for every jet engine — the stability loop must cover it.",
      "Diffusers are sized to drop compressor delivery air to a velocity the flame can tolerate.",
    ],
  },
  "3.12": {
    overview:
      "How do you judge a combustor once it is built? Two numbers dominate: how much pressure it costs, and how even its outlet temperature is. A combustor that wastes pressure robs thrust, and one that delivers hot spots burns turbine blades — so this session defines both measures, works them out on real numbers, and revises the whole unit.",
    sections: [
      { h: "Pressure loss and combustion intensity", p: "Pressure loss is the drop in total pressure across the combustor, usually quoted as a percentage of inlet pressure — a good chamber loses only about 3–5%. Part of the loss is unavoidable: the air must be slowed, turned and mixed, and heat addition itself costs a little pressure. Combustion intensity is the heat released per unit volume per unit time: it tells you how hard the chamber works for its size. High intensity means a short, light chamber, but also a hotter, harder-working liner." },
      { h: "Outlet temperature distribution (pattern factor)", p: "The turbine does not care about the average outlet temperature alone — it cares about the hottest spot, because the hottest blade fails first. The pattern factor measures how uneven the outlet temperature is: PF = (Tmax − Tmean) ÷ (Tmean − Tinlet), where Tinlet is the combustor inlet temperature and Tmean is the average outlet temperature. A perfect chamber would score 0; real chambers score about 0.15–0.30. The lower the number, the more even the temperature and the longer the turbine blades live." },
      { h: "Why even temperature saves the turbine", p: "Turbine blades are cooled and coated to survive a chosen gas temperature, with only a small margin above it. A hot spot 100 K above the average can halve a blade's creep life, even though the average temperature looks perfectly safe on the instruments. That is why the dilution zone exists, why nozzle spray patterns are checked, and why the pattern factor is an acceptance test: it is the number that connects the combustor's mixing quality directly to how long the hot section will last." },
      { h: "Worked example — pattern factor and pressure loss", p: "Take T03 = 700 K, T04 = 1400 K, Tmax = 1540 K. Step 1: PF = (1540 − 1400) ÷ (1400 − 700) = 140 ÷ 700 = 0.20 — typical and acceptable. Step 2: at Tmax = 1610 K, PF = 210 ÷ 700 = 0.30, the edge of acceptable. Step 3: pressure loss — inlet 1000 kPa, outlet 960 kPa: loss 40 kPa, or 4%, a normal figure." },
    ],
    takeaways: [
      "Combustor pressure loss is typically 3–5% of inlet pressure — it costs thrust",
      "Pattern factor PF = (Tmax − Tmean) ÷ (Tmean − Tinlet); lower is more even",
      "Worked example: T03 = 700 K, T04 = 1400 K, Tmax = 1540 K gives PF = 0.20",
      "Hot spots halve blade life even when the average temperature looks safe",
    ],
    keyTerms: [
      { t: "Pattern factor", d: "(Tmax − Tmean) ÷ (Tmean − Tinlet) — the measure of outlet temperature unevenness (0.15–0.30 is typical)." },
      { t: "Combustion intensity", d: "Heat released per unit chamber volume per unit time — how hard the combustor works for its size." },
      { t: "Hot spot", d: "A local region of outlet gas well above the mean temperature — the point that limits turbine blade life." },
      { t: "T04", d: "The mean total temperature at the combustor outlet (turbine entry) — the temperature the turbine sees." },
    ],
    applications: [
      "Pattern factor is measured on combustor test rigs with rakes of thermocouples at the outlet.",
      "A PF above about 0.30 triggers investigation — a blocked nozzle or damaged liner is often the cause.",
      "Pressure loss is part of engine acceptance testing; excess loss is charged against thrust.",
    ],
  },
};

export const QUIZ_3 = {
  "3.1": [
    { q: "In a centrifugal compressor, the impeller first adds energy to the air as…", options: ["Static pressure only", "Kinetic energy (speed)", "Heat from combustion", "Potential energy"], answer: 1,
      explain: "The impeller flings the air outward at high speed; the diffuser then converts that kinetic energy into pressure." },
    { q: "What is the job of the diffuser in a centrifugal compressor?", options: ["To spin the air faster", "To slow the air down and convert velocity into pressure", "To inject fuel", "To cool the turbine"], answer: 1,
      explain: "The widening diffuser slows the fast air leaving the impeller, and the velocity drop appears as a static pressure rise." },
    { q: "A double-entry impeller differs from a single-entry one because it…", options: ["Has two separate shafts", "Takes air in from both sides, roughly doubling the flow", "Runs at twice the speed", "Needs no diffuser"], answer: 1,
      explain: "Air enters through an eye on each side of the same disc, roughly doubling mass flow and balancing axial thrust." },
  ],
  "3.2": [
    { q: "With no inlet whirl, the Euler work per kilogram of a centrifugal impeller is…", options: ["U2 × Cw2", "U2 ÷ Cw2", "Cw2 − U2", "U2 + Cw2"], answer: 0,
      explain: "Euler work is W = U2·Cw2 − U1·Cw1; with no inlet whirl Cw1 = 0, so W = U2·Cw2." },
    { q: "The slip factor σ is defined as…", options: ["Tip speed ÷ whirl velocity", "Actual outlet whirl velocity ÷ impeller tip speed", "Inlet velocity ÷ outlet velocity", "Pressure ratio ÷ temperature ratio"], answer: 1,
      explain: "Slip factor is the ratio of the actual whirl velocity at the outlet to the blade tip speed — typically about 0.9." },
    { q: "A centrifugal impeller has tip speed 400 m/s and slip factor 0.9. The work done per kilogram is…", options: ["144 kJ/kg", "360 kJ/kg", "40 kJ/kg", "400 kJ/kg"], answer: 0,
      explain: "Cw2 = 0.9 × 400 = 360 m/s, so W = U2 × Cw2 = 400 × 360 = 144,000 J/kg = 144 kJ/kg." },
  ],
  "3.3": [
    { q: "In an axial compressor, the air flows…", options: ["Radially outward through one disc", "Parallel to the shaft through rows of rotor and stator blades", "Backwards through the turbine", "In a circle around the casing"], answer: 1,
      explain: "Axial flow means the air moves parallel to the shaft, passing alternating rotor and stator rows." },
    { q: "One stage of an axial compressor consists of…", options: ["Two rotors", "One rotor plus one stator", "Two stators", "One impeller plus one diffuser"], answer: 1,
      explain: "A stage is one rotor row, which does the work, followed by one stator row, which diffuses and straightens the flow." },
    { q: "Why is the compressor split into LP and HP spools?", options: ["To save fuel directly", "So each group of stages can run near its own best speed", "To remove the turbine", "To increase the frontal area"], answer: 1,
      explain: "Front and rear stages want different speeds; concentric LP/HP shafts let each spool run near its optimum, widening the stable range." },
  ],
  "3.4": [
    { q: "The work done per kilogram by an axial compressor stage is…", options: ["U × ΔCw", "U ÷ ΔCw", "ΔCw alone", "cp × pressure ratio"], answer: 0,
      explain: "Euler work for a stage is blade speed times the change in whirl velocity across the rotor: W = U × ΔCw." },
    { q: "A degree of reaction of 50% means…", options: ["The rotor does no work", "The static pressure rise is shared equally between rotor and stator", "The stage has no stator", "The pressure ratio is 0.5"], answer: 1,
      explain: "Degree of reaction is the fraction of the stage's static pressure rise occurring in the rotor; 50% splits it equally." },
    { q: "A typical axial compressor stage achieves a pressure ratio of about…", options: ["3.4", "1.15–1.25", "10", "0.5"], answer: 1,
      explain: "One axial stage adds only a small rise — about 1.15–1.25 — so many stages are stacked for a high overall ratio." },
  ],
  "3.5": [
    { q: "Compressor stall is best described as…", options: ["A whole-engine flow reversal", "Local flow separation on blades meeting the air at too steep an angle", "A fuel pump failure", "A turbine blade melting"], answer: 1,
      explain: "Stall is local separation on a blade row; surge is the whole-engine flow reversal that can follow from it." },
    { q: "Bleed valves help the compressor at low speed by…", options: ["Adding fuel to the combustor", "Dumping air from mid-compressor so the front stages are unloaded", "Cooling the turbine", "Stopping the rotor"], answer: 1,
      explain: "Bleeding air overboard at low speed eases the load on the front stages, keeping them away from stall." },
    { q: "On the compressor map, the surge margin is…", options: ["The gap between the operating line and the surge line", "The fuel flow at take-off", "The maximum rotor speed", "The temperature at the combustor outlet"], answer: 0,
      explain: "Surge margin is the safety gap between where the engine operates and the surge line it must not cross." },
  ],
  "3.6": [
    { q: "In the primary zone of a combustor, the fuel burns with…", options: ["All of the engine's air", "Only about a quarter of the air, at a near-ideal fuel–air ratio", "No air at all", "Only the dilution air"], answer: 1,
      explain: "Only a small share of the air burns in the primary zone at a burnable ratio; most air is added later for cooling." },
    { q: "The dilution zone of a combustion chamber exists to…", options: ["Add more fuel", "Cool the hot gas to a temperature the turbine can survive", "Increase pressure", "Atomize the fuel"], answer: 1,
      explain: "Most of the air is mixed in at the rear to dilute and cool the gas before it reaches the turbine blades." },
    { q: "A key requirement of a combustion chamber is that it must…", options: ["Lose as much pressure as possible", "Burn completely, stay lit, lose little pressure and deliver even temperature", "Burn fuel at constant volume", "Work only at take-off power"], answer: 1,
      explain: "The four requirements are complete burning, reliable ignition/stability, low pressure loss and a uniform outlet temperature." },
  ],
  "3.7": [
    { q: "Fuel must be atomized before burning because…", options: ["Liquid fuel burns better as a stream", "Tiny droplets evaporate and mix in milliseconds; a stream burns slowly and incompletely", "Droplets cool the combustor", "Atomization increases fuel pressure"], answer: 1,
      explain: "A fine mist has a huge surface area, so it evaporates and mixes within the few milliseconds the air spends in the chamber." },
    { q: "An air-blast atomizer makes its spray by…", options: ["Heating the fuel until it boils", "Using fast compressor air to shred a fuel film into droplets", "Spinning the whole nozzle", "Adding water to the fuel"], answer: 1,
      explain: "A fast air stream shears the slow fuel film into fine droplets, giving good atomization even at low fuel pressure." },
    { q: "Which of these gives smaller fuel droplets?", options: ["Lower fuel pressure", "Higher fuel pressure and faster atomizing air", "Colder, thicker fuel", "A worn nozzle"], answer: 1,
      explain: "Higher pressure and faster atomizing air shear the fuel finer; cold, viscous fuel and worn nozzles make larger droplets." },
  ],
  "3.8": [
    { q: "A duplex fuel nozzle is better than a simplex nozzle at low fuel flow because…", options: ["It has a larger single orifice", "Its small primary orifice keeps atomization good at low flow, with a secondary orifice for high flow", "It uses no fuel pressure", "It has no moving parts"], answer: 1,
      explain: "The duplex stages two orifices: the small primary handles idle and starting, the secondary opens as flow rises." },
    { q: "A vaporizer nozzle works by…", options: ["Spraying fuel through a swirl orifice at high pressure", "Evaporating the fuel in a hot tube inside the flame before it meets the main air", "Mixing fuel with water", "Cooling the fuel with bleed air"], answer: 1,
      explain: "Fuel is fed into a tube sitting in the flame, where it evaporates and emerges as vapour for a clean, even burn." },
    { q: "A lopsided or streaky fuel spray pattern is a problem because…", options: ["It saves fuel", "One side of the liner overheats while the other runs cold and smoky", "It increases thrust", "It cools the turbine too much"], answer: 1,
      explain: "An uneven cone heats one side of the liner and starves the other, so spray pattern is a routine maintenance check." },
  ],
  "3.9": [
    { q: "The main advantage of a can (tubular) combustor is that it is…", options: ["The lightest design", "Easy to develop and maintain — one can can be tested or replaced alone", "The shortest design", "The most uniform in outlet temperature"], answer: 1,
      explain: "Separate cans can be rig-tested and replaced individually, at the cost of extra weight, length and uneven outlet temperature." },
    { q: "An annular combustor differs from a can combustor because it is…", options: ["Made of separate cans", "A single continuous ring-shaped chamber", "Fitted only to piston engines", "Heavier and longer"], answer: 1,
      explain: "The annular chamber is one ring with no separate cans — lightest, shortest and most uniform in temperature." },
    { q: "A cannular (can-annular) combustor is best described as…", options: ["One ring chamber with no flame tubes", "Separate flame tubes inside one common annular casing", "A piston-engine combustion chamber", "A nozzle with no liner"], answer: 1,
      explain: "Cannular keeps individual flame tubes but houses them in a shared annular casing, with cross-over tubes for starting." },
  ],
  "3.10": [
    { q: "A jet combustor needs flame stabilization because…", options: ["The flame is too hot", "Air moves far faster than a flame can spread, so an unanchored flame would blow out", "The fuel is too cold", "The turbine is too slow"], answer: 1,
      explain: "Flame speed is a few m/s while combustor air moves at tens of m/s — without an anchor the flame is blown out of the back." },
    { q: "A swirler stabilizes the flame by…", options: ["Cooling the fuel", "Spinning the air to create a low-pressure core that pulls hot gas backwards", "Blocking all airflow", "Adding extra fuel"], answer: 1,
      explain: "The swirling flow creates a recirculation zone of slow, hot gas that continuously re-ignites the fresh mixture." },
    { q: "A flame-out is…", options: ["A normal take-off condition", "Loss of the flame when the mixture leaves its limits or the airflow overwhelms the anchor", "A type of fuel nozzle", "A turbine cooling method"], answer: 1,
      explain: "When the mixture goes outside its flammable limits or the flow is too fast, the anchored flame is lost and must be relit." },
  ],
  "3.11": [
    { q: "Raising the combustor inlet pressure generally…", options: ["Makes combustion worse", "Improves combustion — denser air evaporates fuel faster and burns more completely", "Has no effect", "Causes immediate flame-out"], answer: 1,
      explain: "Higher pressure means denser air, faster evaporation and more complete burning with less smoke." },
    { q: "Raising the inlet air velocity through the combustor…", options: ["Helps the flame", "Hurts stability — the air spends less time in the chamber and the flame is stretched", "Increases combustion efficiency", "Lowers the fuel flow needed"], answer: 1,
      explain: "Faster air gives the mixture less residence time and stretches the flame, shrinking the stability margin." },
    { q: "Combustion efficiency at cruise is typically…", options: ["About 50%", "98–99%", "10%", "100% at all conditions including idle"], answer: 1,
      explain: "A good combustor releases 98–99% of the fuel's heat at cruise, but much less at idle where the mixture is lean and pressure low." },
  ],
  "3.12": [
    { q: "The pattern factor measures…", options: ["How much fuel the combustor uses", "How uneven the combustor outlet temperature is", "The length of the chamber", "The speed of the air"], answer: 1,
      explain: "PF = (Tmax − Tmean) ÷ (Tmean − Tinlet); it quantifies hot spots, and lower values mean a more even temperature." },
    { q: "A combustor with T03 = 700 K, mean outlet 1400 K and hottest spot 1540 K has a pattern factor of…", options: ["0.10", "0.20", "0.40", "0.70"], answer: 1,
      explain: "PF = (1540 − 1400) ÷ (1400 − 700) = 140 ÷ 700 = 0.20, a typical acceptable value." },
    { q: "Typical total pressure loss across a combustion chamber is about…", options: ["30–40% of inlet pressure", "3–5% of inlet pressure", "0%", "90% of inlet pressure"], answer: 1,
      explain: "A good chamber loses only 3–5% of its inlet total pressure; every bit of loss costs thrust." },
  ],
};

export const EXTRA_3 = {
  "3.1": {
    myth: { claim: "A centrifugal compressor is just an old-fashioned, low-performance device that modern jets have outgrown.",
      truth: "Not so. A single centrifugal stage can reach a pressure ratio above 3:1 — far more than one axial stage — and it is rugged, cheap and tolerant of dirt and damage. That is why it still powers small gas turbines, APUs and turboshafts, and why many modern small engines finish their axial compressor with a centrifugal stage." },
    deepDives: [
      { t: "Why one stage can do so much", p: "A centrifugal stage gets its big pressure rise from one fact: the air leaves the impeller at nearly the tip speed, and tip speeds of 400–500 m/s are routine. The kinetic energy in that fast air is enormous — proportional to velocity squared — so the diffuser has a lot to convert into pressure. An axial stage, by contrast, only changes the air's velocity by a modest amount per stage, so it needs many stages to match one centrifugal disc." },
    ],
  },
  "3.2": {
    myth: { claim: "If you know the impeller tip speed, you know the work — the air must leave at tip speed.",
      truth: "The air never quite keeps up with the blades. Slip means the outlet whirl velocity is only about 90% of tip speed, and that 10% shortfall cuts the work, the temperature rise and the pressure ratio directly. Every textbook centrifugal calculation has to include the slip factor, or it over-promises the stage by a wide margin." },
    deepDives: [
      { t: "Where slip comes from", p: "Inside the impeller passages the flow is not perfectly guided: the air has inertia, and as the impeller spins, the flow lags behind the blade, piling up on one side of the passage. The result is that the relative flow leaves the impeller at an angle, not radially, so its tangential (whirl) component is less than the tip speed. Backward-leaning blades reduce slip but also reduce work — another design trade, and the reason radial blades with a slip factor near 0.9 are the usual textbook case." },
      { t: "Reading the worked example backwards", p: "The worked example gave a pressure ratio of 3.44 from a tip speed of 400 m/s. If slip were ignored (σ = 1.0), the work would be 160 kJ/kg, the temperature rise 159 K, and the pressure ratio about 3.9 — an overestimate of roughly 15%. That gap is the difference between a compressor that meets its design point and one that falls short on the test bed, which is why slip is introduced before any sizing is trusted." },
    ],
  },
  "3.5": {
    myth: { claim: "Compressor surge is just a loud noise — the engine shakes it off and carries on.",
      truth: "A surge is a violent reversal of the whole engine's airflow. It can bend or break compressor blades, damage bearings, and flame out the combustor, and it is a symptom that the compressor has lost its surge margin. The bang is the warning; the loss of margin is the problem, and the engine must not fly again until its cause is found." },
    deepDives: [
      { t: "Rotating stall — the warning before surge", p: "Before a full surge, a compressor often develops rotating stall: one or more stalled cells of separated flow that travel around the annulus at a fraction of rotor speed. The engine still produces thrust, but with vibration, noise and a falling pressure ratio. A rotating stall cell can sit there for seconds, and whether it clears or grows into a full surge depends on how much margin the operating line still has — which is why the map, not the noise, is what engineers watch." },
      { t: "Why starting is the dangerous moment", p: "At low rotational speed the front stages try to pump more air than the rear stages can swallow, so the front stages stall while the rear stages are barely working. That mismatch is worst during starting and slow acceleration, which is exactly why bleed valves and variable stator vanes are automatic at low speed: they are not accessories, they are the reason the engine can start at all without surging." },
    ],
    caseStudy: {
      title: "Taming the axial compressor: bleed valves and variable vanes", tag: "Design evolution",
      context: "Early multi-stage axial compressors could run beautifully at their design speed but were almost impossible to start: the front stages stalled at low speed and the engine surged during acceleration.",
      challenge: "An engine that cannot accelerate from idle to full power without surging is useless, yet the mismatch between front and rear stages at low speed is built into the geometry of a fixed-geometry compressor.",
      approach: "Designers gave the compressor two automatic helpers: bleed valves that dump air from the middle of the compressor at low speed, unloading the front stages, and variable stator vanes that rotate to keep the air meeting each rotor at a gentle angle as speed changes.",
      finding: "With bleed air dumped and vanes scheduled against speed, the front stages stay unstalled and the operating line stays clear of the surge line through the whole acceleration.",
      outcome: "Bleed valves and variable vanes became standard on multi-spool engines, turning the axial compressor from a laboratory performer into a reliable, startable flight engine — and they remain the first suspects whenever an engine surges in service.",
    },
  },
  "3.6": {
    myth: { claim: "Most of the air in a jet engine is burned — that is what makes the thrust.",
      truth: "Only about a quarter of the compressor delivery air is used for burning. The rest is added downstream to finish the burn and, mostly, to cool the gas to a temperature the turbine can survive. The engine's thrust comes from the hot gas expanding through the turbine and nozzle — but the air that makes it is mostly cooling air, not burning air." },
    deepDives: [
      { t: "The 1:60 fuel–air ratio, explained", p: "The overall fuel–air ratio of about 1:60 sounds impossibly lean — and it is, for burning. A burnable mixture needs roughly 1:15. The trick is that the primary zone burns only its own share of the air at about 1:15, while the other three-quarters of the air bypasses the flame and is mixed in afterwards. So the engine is lean overall but rich where it matters, and the turbine sees gas at a survivable temperature rather than a flame temperature." },
    ],
  },
  "3.9": {
    myth: { claim: "The annular combustor won because it burns fuel better than a can combustor.",
      truth: "All three chamber types burn fuel to the same standard — the difference is packaging. The annular chamber won because it is shorter, lighter and delivers a more even temperature to the turbine, not because its flame is better. A well-designed can combustor burns just as completely; it simply costs more weight and length to do it." },
    deepDives: [
      { t: "Why uniformity is the real prize", p: "Separate cans each deliver their own hot core to the turbine, so the turbine sees a ring of hot spots and cool gaps — and the hottest blade sets the life of the whole row. A single annular chamber mixes the gas around the full ring before it reaches the turbine, so the temperature is far more even and the pattern factor is lower. That uniformity, worth more than any small gain in combustion efficiency, is what justified the hard development of the annular chamber." },
    ],
    caseStudy: {
      title: "From cans to a ring: the annular combustor", tag: "Design evolution",
      context: "The first jet engines used separate can combustors because a single can could be developed and tested on a rig by itself, and a damaged can could be swapped without touching the rest.",
      challenge: "As engines grew bigger and turbine temperatures rose, the weight, length and uneven outlet temperature of separate cans began to cost more than their easy development saved — hot spots were limiting turbine life.",
      approach: "Designers moved the flame tubes into one shared casing (cannular), and then removed the separate tubes altogether, building one continuous ring-shaped chamber with a single liner and a ring of fuel nozzles.",
      finding: "The annular chamber was lighter, shorter and delivered a much more even temperature to the turbine, at the price of a harder development programme — the whole ring had to be designed and tested as one piece.",
      outcome: "Annular combustors became the standard on large airliner engines, while can combustors survive where simplicity and easy maintenance matter more than weight — on small engines, turboshafts and APUs.",
    },
  },
  "3.12": {
    myth: { claim: "The average outlet temperature is all that matters — if the average is safe, the turbine is safe.",
      truth: "The turbine is limited by the hottest spot, not the average. A hot spot 100 K above the mean can halve a blade's creep life even when the instruments show a perfectly safe average temperature. That is why the pattern factor — not the mean — is the acceptance figure for a combustor." },
    deepDives: [
      { t: "How a hot spot is born", p: "A hot spot usually starts small: a partially blocked fuel nozzle that sprays unevenly, a cracked liner that lets dilution air in at the wrong place, or a damaged swirler that weakens the recirculation zone. The local gas runs hotter, the blade there creeps faster, and the damage concentrates on a few blades while the rest look fine — which is why hot-section inspections look for the worst blade, not the average one." },
    ],
  },
};

export const VIDEOS_3 = {
  "3.1": [{ id: "wYXyKF-vuuQ", title: "Centrifugal vs Axial Compressors on Jet Engines" }],
  "3.2": [{ id: "wYXyKF-vuuQ", title: "Centrifugal vs Axial Compressors on Jet Engines" }],
  "3.3": [{ id: "wYXyKF-vuuQ", title: "Centrifugal vs Axial Compressors on Jet Engines" }],
  "3.4": [{ id: "wYXyKF-vuuQ", title: "Centrifugal vs Axial Compressors on Jet Engines" }],
  "3.5": [
    { id: "7MYh2KtEUQk", title: "Compressor Stall Explained (Mentour Pilot)" },
    { id: "XgFhMb7KWU8", title: "Compressor Map — Surge Line & Operating Point" },
  ],
  "3.6": [{ id: "e3OIq7S8y68", title: "The Combustor — Explained" }],
  "3.7": [{ id: "K7V-rFrJ56M", title: "Gas turbine swirl angle || Combustion Spread" }],
  "3.8": [{ id: "7SKyptWyn1c", title: "How Gas Turbine Fuel Nozzle works, Gas Turbine power plant, Power Plant Guru" }],
  "3.9": [{ id: "e3OIq7S8y68", title: "The Combustor — Explained" }],
  "3.10": [{ id: "LZQnnRxpVvg", title: "A flame in a hurricane — Gas Turbine Combustion, Chapter 1" }],
  "3.11": [{ id: "LPXLFY-WR-4", title: "Mod-05 Lec-25 Pr. Loss, Combustion efficiency; Combustion intensity" }],
  "3.12": [{ id: "fZGvgVJlX10", title: "Lecture 52 – Aero Gas Turbine Combustors 5 (NPTEL)" }],
};
