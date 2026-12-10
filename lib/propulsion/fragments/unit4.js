// Aerospace Propulsion — Unit IV (Turbines for Jet Engines), sessions 4.1–4.12.
// Hand-authored deep content, transcribed from the lesson plan
// "Aerospace Propulsion" (24DBAR41 · B.Sc Aeronautical Science · Sem IV).
// Instructor: Siddarth J. Plain language for B.Sc students. No ramjet content.
// Worked numbers in 4.2 and 4.7 were checked with Python before writing.

export const DETAIL_4 = {
  "4.1": {
    overview:
      "The turbine is where the engine takes energy back. Hot, high-pressure gas from the combustor rushes through it, and the turbine turns that gas energy into shaft power that drives the compressor and the fan. Without it, the compressor would stop and the whole engine would wind down in seconds.",
    sections: [
      { h: "Role of the turbine in a jet engine", p: "The turbine is the engine's power station. The compressor needs a large amount of work to squeeze the incoming air, and the fan needs work too, and both are driven by the turbine through one or more shafts. In a turbojet the turbine only has to drive the compressor, while in a turbofan it also drives the large fan, and in a turboprop it drives a propeller through a gearbox." },
      { h: "Construction — nozzle guide vanes, rotor discs and blades", p: "A turbine stage has two parts. First comes a ring of fixed nozzle guide vanes, which are shaped like small wings and turn the hot gas so it strikes the next part at the right angle. Then comes the rotor, a disc carrying a ring of blades that the gas pushes round. Most engines stack several such stages, with each stage taking a share of the expansion and the work." },
      { h: "Energy extraction and working principle", p: "Hot gas leaves the combustor at high pressure and temperature and enters the nozzle guide vanes, where it speeds up and turns. It then hits the rotor blades, which are angled so the gas pushes them round as it expands and cools. The gas gives up pressure and temperature, and that lost energy becomes the turning force on the shaft, which is exactly the energy the compressor needs to keep the cycle going." },
      { h: "Why the turbine is the hardest-working part", p: "No other part of the engine works in gas this hot while spinning this fast. The first turbine stage faces gas hotter than the melting point of its own metal, yet it must spin for thousands of hours without stretching or cracking. That is why turbine design is a balance of clever blade shapes, strong materials and cooling air, and why this unit spends so much time on stresses, materials and cooling." },
    ],
    takeaways: [
      "The turbine turns hot gas energy into shaft power for the compressor and fan",
      "Each stage is a fixed nozzle guide vane ring followed by a rotor disc of blades",
      "Gas expands, cools and loses pressure as it gives up energy to the rotor",
      "The first stage faces the hottest gas in the engine, above the metal melting point",
    ],
    keyTerms: [
      { t: "Turbine stage", d: "One nozzle guide vane ring plus one rotor — the repeating unit that extracts work from the gas." },
      { t: "Nozzle guide vane (NGV)", d: "A fixed, wing-shaped vane that speeds up and turns the gas onto the rotor at the correct angle." },
      { t: "Rotor disc and blades", d: "The spinning disc and its ring of blades, pushed round by the gas to deliver shaft power." },
      { t: "Shaft power", d: "The turning power the turbine delivers through its shaft to the compressor, fan or propeller." },
    ],
    applications: [
      "Every jet airliner engine uses a multi-stage axial turbine to drive its fan and compressors.",
      "A turboprop's power turbine drives the propeller through a reduction gearbox.",
      "An auxiliary power unit (APU) uses a small turbine to drive a generator and a compressor for cabin air.",
    ],
  },
  "4.2": {
    overview:
      "A turbine stage can be drawn on paper as a set of velocity triangles — arrows showing how fast the gas moves, and in which direction, at each point. Those triangles tell you exactly how much work the stage does, and how efficient it is. This session works through one stage with real numbers.",
    sections: [
      { h: "Velocity triangles of a turbine stage", p: "A velocity triangle is a simple arrow diagram at the inlet and outlet of the rotor. The absolute velocity is how fast the gas moves past a fixed observer, the blade speed is how fast the rotor moves, and the relative velocity is how the gas appears to move to someone riding on the blade. Drawing the triangles at the guide vane exit and the rotor exit shows how the gas is turned, and turning the gas is what makes the work." },
      { h: "Work output — the Euler turbine equation", p: "Work per kilogram of gas comes from the Euler equation: work equals blade speed times the change in the tangential, or whirl, component of velocity. Take a blade speed of 300 m/s, a whirl component of 800 m/s entering the rotor and 130 m/s leaving it: the change is 670 m/s, so the work is 300 x 670 = 201,000 J/kg, or 201 kJ/kg. That single number is the heart of stage analysis." },
      { h: "Worked example — power and stage efficiency (checked)", p: "Check the triangle result another way. With a specific heat of 1.005 kJ/kgK and a temperature drop of 200 K across the stage, the work is 1.005 x 200 = 201 kJ/kg, exactly matching the triangle answer. At a mass flow of 50 kg/s the power is 50 x 201 = 10,050 kW, or 10.05 MW. If the ideal isentropic drop would have been 220 K, the ideal work is 221.1 kJ/kg, so the stage efficiency is 201 / 221.1 = 90.9%." },
      { h: "Stage efficiency — what it means and what loses it", p: "Stage efficiency compares the work a stage actually delivers with the work it would deliver if the expansion were perfect, with no friction or heat loss. Real stages lose energy to friction on the blade surfaces, to leakage past the blade tips, and to the swirl left in the gas leaving the rotor. Good design keeps those losses small, and a stage efficiency near 90% is a well-designed stage, while a poor one may fall well below that." },
    ],
    takeaways: [
      "Velocity triangles show absolute, blade and relative velocities at rotor inlet and outlet",
      "Work = blade speed x change in whirl velocity (Euler turbine equation)",
      "Worked stage: 201 kJ/kg, 10.05 MW at 50 kg/s, 90.9% efficient",
      "Efficiency compares real work with the ideal isentropic work of the stage",
    ],
    keyTerms: [
      { t: "Velocity triangle", d: "An arrow diagram combining absolute velocity, blade speed and relative velocity at a blade row." },
      { t: "Whirl component", d: "The tangential part of the gas velocity — the part that changes across the rotor and makes the work." },
      { t: "Euler turbine equation", d: "Work per kg = blade speed x change in whirl velocity; the basic work equation for a turbine stage." },
      { t: "Stage efficiency", d: "Actual work divided by the ideal isentropic work of the stage; near 90% is a good stage." },
    ],
    applications: [
      "Engine designers size every turbine stage with velocity triangles before any metal is cut.",
      "Test engineers compare measured temperature drop with the ideal drop to judge a stage in service.",
      "A stage that loses efficiency shows up as higher fuel burn and hotter exhaust gas temperature.",
    ],
  },
  "4.3": {
    overview:
      "There are two ways to make a turbine blade do its work. In an impulse turbine the gas expands only in the fixed nozzles, and the rotor just turns the flow. In a reaction turbine the gas keeps expanding as it passes through the rotor itself. Most real engines use a mix of the two.",
    sections: [
      { h: "Impulse turbine blading", p: "In an impulse stage all of the pressure drop happens in the nozzle guide vanes, and none in the rotor. The vanes turn pressure into a fast jet, and the rotor blades are shaped like buckets that simply turn that jet round without any further expansion. The pressure is the same on both sides of the rotor, so there is no push trying to force gas past the blade tips, which makes sealing easy." },
      { h: "Reaction turbine blading", p: "In a reaction stage the pressure drops in the rotor as well as in the nozzles. The rotor blades are shaped like small nozzles themselves, so the gas speeds up relative to the blade as it passes through and pushes the blade by reaction, just as a lawn sprinkler spins. The gas leaves the rotor faster, relative to the blade, than it entered, and that extra push is the reaction part of the work." },
      { h: "Degree of reaction and comparison", p: "Degree of reaction is the fraction of the stage pressure drop that happens in the rotor, from zero for a pure impulse stage to one half for a common 50% reaction design. Impulse stages are simple and robust but need very high gas speeds, while reaction stages are smoother, quieter and more efficient, with lower blade speeds. A 50% reaction stage splits the drop evenly and gives symmetrical velocity triangles, which is why it is so common in aircraft engines." },
      { h: "Which design suits which stage", p: "The first, hottest stage of a jet engine is often close to impulse, because a big pressure drop in the cooled nozzle vanes keeps the rotor a little cooler and the design simpler. Later, cooler stages are usually 50% reaction, because efficiency matters more there and the gas speeds are lower. Many engines therefore mix the two, with the design changing stage by stage down the turbine as the gas cools and expands." },
    ],
    takeaways: [
      "Impulse: all pressure drop in the nozzle; the rotor only turns the flow",
      "Reaction: pressure also drops across the rotor, which acts like a nozzle",
      "Degree of reaction is the share of the pressure drop taken in the rotor",
      "50% reaction is the common aircraft design; early stages are often near impulse",
    ],
    keyTerms: [
      { t: "Impulse stage", d: "A stage with zero pressure drop across the rotor; the rotor only deflects the fast jet." },
      { t: "Reaction stage", d: "A stage where pressure drops across the rotor too, so the gas expands and pushes as it turns." },
      { t: "Degree of reaction", d: "The fraction of the stage pressure (or enthalpy) drop occurring in the rotor, 0 to 1." },
      { t: "50% reaction", d: "A design splitting the drop evenly between stator and rotor, giving symmetrical velocity triangles." },
    ],
    applications: [
      "High-pressure turbine first stages are often near-impulse to protect the rotor from the hottest gas.",
      "Low-pressure turbines driving large fans use 50% reaction stages for smooth, efficient work.",
      "Steam and industrial gas turbines use the same impulse/reaction choice, stage by stage.",
    ],
  },
  "4.4": {
    overview:
      "Not every turbine looks like a row of blades in a tube. A radial turbine takes the gas in at the rim and lets it flow inward to the centre, expanding a lot in a single stage. It is compact and tough, and it powers small engines, APUs and turbochargers — but it cannot grow to airliner size.",
    sections: [
      { h: "Construction of an inward-flow radial turbine", p: "Gas enters the turbine at the outer rim through a ring of fixed nozzle vanes, which turn it so it strikes the rotor at the right angle. The rotor is a single disc with curved blades that look like a centrifugal compressor run backwards, and the gas flows inward across the blades, spiralling toward the centre. It leaves through a central exit called the exducer, having given up a large part of its pressure and temperature in one stage." },
      { h: "Working principle and applications", p: "The gas enters at high speed and large radius, and as it moves inward its radius shrinks, so the turning force on the blades stays high even as the gas slows. That is why one radial stage can take a much bigger pressure drop than one axial stage, often a ratio of three or four to one. Small gas turbines, aircraft APUs, helicopter engines and turbochargers all use radial turbines where one compact stage can do the whole job." },
      { h: "Comparison with axial flow turbine", p: "An axial turbine passes gas straight through in a slim tube and stacks many stages to share the work, so it can swallow a huge mass flow and make enormous power. A radial turbine does the same job in one fat disc, which is simpler and cheaper but grows wide very quickly. The axial design wins where flow and power are large, while the radial design wins where the engine is small and simplicity matters more than size." },
      { h: "Where you meet radial turbines in aviation", p: "Open the APU of a parked airliner and you will likely find a small radial turbine driving the generator and the bleed-air compressor. Helicopter engines and small business-jet engines often use a radial power turbine for the same reason. Even the turbocharger on a piston aero engine is a radial turbine, spun by the exhaust to drive a centrifugal compressor, so the same idea serves both jet and piston aviation." },
    ],
    takeaways: [
      "A radial turbine takes gas in at the rim and exhausts it at the centre",
      "One radial stage takes a much larger pressure drop than one axial stage",
      "Radial turbines suit small engines, APUs and turbochargers",
      "Axial turbines win for large mass flow and large power",
    ],
    keyTerms: [
      { t: "Inward-flow radial turbine", d: "A turbine where gas enters at the outer rim and flows inward across the rotor to a central exit." },
      { t: "Exducer", d: "The central exit passage of a radial turbine rotor, where the gas leaves after giving up its energy." },
      { t: "APU (auxiliary power unit)", d: "A small gas turbine on an aircraft that supplies electrical power and bleed air on the ground." },
      { t: "Turbocharger", d: "A radial turbine driven by engine exhaust, spinning a compressor to boost a piston engine." },
    ],
    applications: [
      "Aircraft APUs use a radial turbine to drive a generator and a bleed-air compressor.",
      "Small helicopter and business-jet engines use radial power turbines for compact shaft power.",
      "Turbochargers on piston aero engines use a radial turbine spun by exhaust gas.",
    ],
  },
  "4.5": {
    overview:
      "If the radial turbine is so compact and powerful in one stage, why does no airliner use one? Because it does not scale. As power grows, a radial turbine grows wide, heavy and draggy, and it cannot pass enough air. This session is the honest list of its limits.",
    sections: [
      { h: "Size and frontal-area limitations", p: "A radial turbine's diameter grows with the mass flow it must pass, and diameter grows much faster than the flow does. A turbine big enough for an airliner engine would be enormously wide, far wider than the slim engine a wing can carry, and that wide disc would add huge weight and frontal area. Frontal area means drag, and drag is exactly what an airliner engine must avoid, so the radial shape defeats itself at large size." },
      { h: "Limits on mass flow and power output", p: "One radial stage can only pass so much gas before the inlet passages choke and the blades become too long and weak at the rim. Adding a second radial stage is awkward because the gas must be turned from the centre back out to the rim again, which is bulky and lossy. In practice a radial turbine tops out at a few thousand kilowatts, while an airliner engine needs tens of thousands, so the radial design simply cannot reach airline power." },
      { h: "Why axial turbines are preferred in jet engines", p: "Axial stages stack neatly in a slim tube, and each stage adds only a little length, so ten stages can share a huge expansion without growing wide. The flow path stays straight, the mass flow can be enormous, and the power scales up by adding stages rather than by growing the diameter. That is why every large jet engine, from the first turbojets to today's high-bypass turbofans, uses an axial turbine for its main power." },
      { h: "The right tool for the right size", p: "None of this makes the radial turbine a bad design — it makes it a small-engine design. Below a certain size, one radial stage replaces several axial stages, saving weight, parts and cost, and its rugged single disc tolerates rough handling. The engineering lesson is to match the shape to the job: radial where the engine is small, axial where the flow and the power are large." },
    ],
    takeaways: [
      "A radial turbine grows wide very fast as mass flow rises",
      "One stage can only pass so much gas; adding stages is bulky and lossy",
      "Radial turbines top out at a few thousand kilowatts",
      "Axial stages stack slim and scale to airliner power",
    ],
    keyTerms: [
      { t: "Frontal area", d: "The area of the engine seen from the front; larger area means more drag and a fatter nacelle." },
      { t: "Mass flow limit", d: "The maximum gas flow a turbine stage can pass before its passages choke." },
      { t: "Scaling", d: "How a design behaves as it is made bigger; some shapes scale well, others do not." },
      { t: "Multi-stage axial turbine", d: "Several axial stages in a row, sharing the expansion so a large power can be made in a slim engine." },
    ],
    applications: [
      "Airliner high- and low-pressure turbines are axial because they must pass tens of kg of air per second.",
      "APUs stay radial because a few hundred kilowatts fits one compact disc.",
      "Turbochargers stay radial because the exhaust flow of a piston engine is small.",
    ],
  },
  "4.6": {
    overview:
      "A turbine is not judged by one number but by a map — a chart of pressure ratio against mass flow, with lines for speed and efficiency. Reading that map tells you where the turbine is happy, where it chokes, and how it will behave when the pilot moves the throttle.",
    sections: [
      { h: "Turbine pressure ratio and mass flow relation", p: "On a turbine map, the horizontal axis is mass flow and the vertical axis is the pressure ratio across the turbine. At a fixed speed, raising the pressure ratio at first raises the flow, because a bigger push drives more gas through. But the flow does not keep rising forever: once the nozzle guide vanes go sonic, the turbine is choked and no extra pressure ratio can push more gas through, so the curve flattens into a vertical line." },
      { h: "Efficiency and speed characteristics", p: "Efficiency is drawn on the same map as loops, like contours on a hill, with the highest efficiency sitting in a small island near the design point. Run the turbine too fast and the blades meet the gas at the wrong angle, so friction and separation losses climb. Run it too slow and the gas leaves with too much swirl and wasted kinetic energy, so efficiency falls on that side too, and the map shows the sweet spot plainly." },
      { h: "Choking in turbines", p: "Choking happens when the gas reaches the speed of sound at the narrowest part of the nozzle guide vanes, and it is a normal, everyday condition for a jet turbine, not a fault. Once choked, the turbine passes a fixed mass flow for a given inlet pressure and temperature, whatever happens downstream, and that fixed flow is what sets the engine's operating line. Designers rely on choking to make the turbine a stable, predictable metering device for the whole engine." },
      { h: "Reading the map like an engineer", p: "To use the map, find the speed line for the running speed, then find the pressure ratio the engine is asking for, and read across to the mass flow the turbine will pass. If that flow does not match what the compressor is delivering, the engine cannot sit there and will move to a point where the two agree. That search for agreement is the subject of the next session, and the turbine map is one half of that matching problem." },
    ],
    takeaways: [
      "A turbine map plots pressure ratio against mass flow, with speed lines and efficiency loops",
      "Flow rises with pressure ratio until the guide vanes choke, then it flattens",
      "Efficiency peaks in a small island near the design point",
      "Choking makes the turbine pass a fixed flow — a stable metering device",
    ],
    keyTerms: [
      { t: "Turbine map", d: "A chart of pressure ratio vs mass flow, with speed lines and efficiency contours for a turbine." },
      { t: "Pressure ratio", d: "Inlet pressure divided by outlet pressure across the turbine; the driving push for the flow." },
      { t: "Choking", d: "Sonic flow at the narrowest passage, after which mass flow cannot rise with more pressure ratio." },
      { t: "Design point", d: "The speed and flow the turbine was designed for, where its efficiency is highest." },
    ],
    applications: [
      "Engine controllers use turbine maps to predict flow and power at every throttle setting.",
      "A choked first-stage nozzle sets the mass flow of the whole engine at cruise.",
      "Test engineers read the map to check whether a turbine is still performing to its design curves.",
    ],
  },
  "4.7": {
    overview:
      "A compressor and a turbine that share a shaft must agree on three things at every moment: how much air flows, how much power is made, and how fast the shaft turns. When they agree, the engine runs steadily. When they do not, the spool speeds up or slows down until they do. That agreement is called matching.",
    sections: [
      { h: "Reading turbine characteristic curves", p: "A turbine characteristic curve, or map, shows the mass flow the turbine will pass at each pressure ratio and speed, with efficiency loops marking the best region. To read it, pick the speed line for the current spool speed, find the pressure ratio across the turbine, and read the mass flow at that point. That flow is what the turbine is willing to swallow, and if the compressor is delivering a different flow, the engine cannot stay at that point." },
      { h: "Compressor–turbine matching", p: "Matching means the compressor and turbine agree on mass flow, on power and on speed, all at once. The compressor needs a certain power to squeeze its air, and the turbine must make exactly that power, no more and no less. If the turbine makes more, the spare power accelerates the spool; if it makes less, the spool slows down. The engine therefore settles at the one speed and flow where the two maps cross, and that crossing point is the operating line." },
      { h: "Worked example — finding the matched point (checked)", p: "Take a mass flow of 40 kg/s and a compressor that needs 160 kJ/kg, so it needs 40 x 160 = 6,400 kW, or 6.4 MW. The turbine must drop the gas temperature by 160 / 1.005 = 159 K, from 1,200 K to about 1,041 K, to make that power. Try a turbine drop of 200 K instead: it would make 40 x 1.005 x 200 = 8,040 kW, a surplus of 1.64 MW that speeds the spool up until the maps meet at the 159 K point." },
      { h: "Multi-stage turbines and problems", p: "One stage can only take so much expansion before its blades must run too fast or the gas leaves with too much swirl, so large engines stack several stages and share the total drop between them. If the whole turbine must deliver 160 kJ/kg, two stages giving 80 kJ/kg each will do it, and each stage can then run near its best efficiency. Working matching problems means doing this split stage by stage, checking that each stage's flow, speed and work all agree at the same operating point." },
    ],
    takeaways: [
      "Matching means compressor and turbine agree on flow, power and speed",
      "Surplus turbine power speeds the spool up; a shortfall slows it down",
      "Worked match: 40 kg/s, 160 kJ/kg, 6.4 MW, a 159 K turbine drop",
      "Multi-stage turbines share the total work so each stage runs efficiently",
    ],
    keyTerms: [
      { t: "Matching", d: "The condition where compressor and turbine agree on mass flow, power and shaft speed." },
      { t: "Operating line", d: "The line of matched points a spool follows as throttle and flight conditions change." },
      { t: "Equilibrium point", d: "The single speed and flow where turbine power exactly equals compressor power demand." },
      { t: "Spool", d: "A shaft with its compressor and turbine, running as one rotating assembly (e.g. HP spool)." },
    ],
    applications: [
      "Engine designers draw the compressor and turbine maps together to place the operating line safely.",
      "A two-spool engine matches each spool separately, so HP and LP can each run near their best speed.",
      "If matching is wrong, the engine hunts, surges or overheats instead of running steadily.",
    ],
  },
  "4.8": {
    overview:
      "Turbine blades live the hardest life of any part in an aircraft: they spin at enormous speed, are pulled outward by centrifugal force, bent by the gas, and heated until ordinary metal would melt. This session explains those loads, how blades slowly stretch and crack, and the superalloys that survive them.",
    sections: [
      { h: "Centrifugal, gas bending and thermal stresses", p: "Centrifugal stress is the biggest load: each blade is flung outward by its own mass as the disc spins, and the root of the blade carries the pull of everything above it. Gas bending stress comes from the hot gas pushing sideways on the blade, trying to bend it like a flag in the wind. Thermal stress comes from the blade being hotter on one side than the other, so one side tries to expand more than the other and the metal fights itself." },
      { h: "Creep and fatigue", p: "Creep is slow, permanent stretching under a steady load at high temperature: a blade held hot and pulled hard grows a little longer every hour, and if it grows too far its tip rubs the casing. Fatigue is cracking under repeated loading, as the blade is stressed and unstressed on every flight, every throttle movement and every vibration. Creep sets the blade's life in hours at high temperature, while fatigue sets its life in cycles of starting, flying and shutting down." },
      { h: "Superalloys, single-crystal and coatings", p: "Turbine blades are made from nickel-based superalloys, metals mixed with elements that keep their strength when hot, and the best blades are grown as a single crystal, with no grain boundaries for cracks or creep to follow. A ceramic thermal barrier coating, sprayed on like a heat shield, drops the metal temperature by a large margin, and a thin metallic bond coat underneath stops the ceramic from peeling off and protects the metal from oxidation." },
      { h: "Why blade life is an engine life", p: "A turbine blade cannot be made stronger without limit, so its life is managed rather than ignored: temperatures are limited, cooling air is supplied, and blades are inspected and replaced on a schedule before creep or fatigue can fail them. When a blade does fail, it can damage the whole engine, so the inspection intervals, the coatings and the cooling are all part of one safety system, and that is why blade material is a subject in its own right." },
    ],
    takeaways: [
      "Centrifugal pull is the biggest blade load; gas bending and thermal stress add to it",
      "Creep is slow stretching at high temperature; fatigue is cracking under repeated cycles",
      "Nickel superalloys, single-crystal blades and ceramic coatings survive the heat",
      "Blade life is managed by temperature limits, cooling and scheduled replacement",
    ],
    keyTerms: [
      { t: "Centrifugal stress", d: "The outward pull on a spinning blade from its own mass; the largest stress a turbine blade carries." },
      { t: "Creep", d: "Slow, permanent stretching of metal under steady load at high temperature." },
      { t: "Fatigue", d: "Cracking caused by repeated loading and unloading over many flights and throttle cycles." },
      { t: "Thermal barrier coating", d: "A ceramic layer on the blade that shields the metal from the hottest gas." },
    ],
    applications: [
      "Airliner turbine blades are replaced on a schedule set by creep and fatigue life, not by failure.",
      "Single-crystal blades let modern engines run hotter and more efficiently than older engines could.",
      "Borescope inspections look for creep stretch, coating loss and fatigue cracks on blades in service.",
    ],
  },
  "4.9": {
    overview:
      "The gas entering the turbine is hotter than the blade metal can survive on its own, so the blades are cooled from the inside. Cool air bled from the compressor is sent through passages inside the blade, carrying heat away before it can melt the metal. This is what makes modern turbine temperatures possible.",
    sections: [
      { h: "Need for blade cooling", p: "Modern combustors produce gas well above the melting point of even the best superalloy, so an uncooled blade would soften and stretch within minutes. Cooling air, bled from the compressor at a much lower temperature, is the only reason the turbine can run at these gas temperatures at all. Without it, engines would have to run cooler, and cooler means less thrust and worse fuel burn, so cooling is not an extra — it is what makes the modern engine possible." },
      { h: "Convection cooling", p: "In convection cooling, cool air flows through hollow passages cast inside the blade, picking up heat from the inner walls as it travels from root to tip, and then leaves through small holes at the tip or trailing edge. The passages are often ribbed or fitted with small pins to stir the air and make it pick up more heat, like the fins inside a radiator. It is the simplest internal method, and every cooled blade uses it as the starting point for more advanced schemes." },
      { h: "Impingement cooling", p: "Impingement cooling fires jets of cool air straight at the inside of the blade skin, usually at the leading edge, which is the hottest and most heavily loaded part of the blade. The jets strike the hot wall, break up the slow layer of warm air clinging to it, and carry the heat away far faster than air sliding gently past could. An insert inside the blade, full of small holes, turns one air supply into dozens of little jets aimed exactly where the cooling is needed most." },
      { h: "How much cooling, and what it costs", p: "Cooling is never free: the air used for cooling is bled from the compressor, so it does not go through the combustor and cannot make thrust, and that costs a little efficiency. Engineers therefore cool only where it is needed, and only as much as is needed, using the simplest method that will do the job. A blade that is cooled well lasts its full life at a gas temperature its metal could never survive alone, and that trade is worth making." },
    ],
    takeaways: [
      "Turbine gas is hotter than blade metal can survive without cooling",
      "Convection cooling sends air through internal passages to carry heat away",
      "Impingement cooling fires air jets at the inside of the leading edge",
      "Cooling air costs a little efficiency, so it is used only where needed",
    ],
    keyTerms: [
      { t: "Cooling air (bleed air)", d: "Relatively cool air taken from the compressor to cool turbine blades and vanes." },
      { t: "Convection cooling", d: "Cooling by air flowing through internal passages, picking up heat from the blade walls." },
      { t: "Impingement cooling", d: "Cooling by jets of air striking the inside of the blade skin, most often at the leading edge." },
      { t: "Leading edge", d: "The front edge of the blade, facing the incoming gas; the hottest part of the blade." },
    ],
    applications: [
      "High-pressure turbine blades in airliner engines have cast internal cooling passages.",
      "Impingement inserts protect the leading edge, where gas temperature and heat load are highest.",
      "Bleed-air cooling is also used for nozzle guide vanes and turbine discs.",
    ],
  },
  "4.10": {
    overview:
      "Internal cooling is only half the story. The outside of the blade can be cooled too, by letting a thin film of cool air flow over its surface, or even by letting air sweat through a porous skin. Water cooling was tried as well. This session compares the external methods and explains why film cooling won.",
    sections: [
      { h: "Film cooling", p: "In film cooling, cool air is bled out through rows of tiny holes in the blade surface, and it spreads into a thin, cool film that hugs the blade and shields it from the hot gas. The film is renewed as more air flows out, and it works best on the suction side and the leading edge, where the heat load is worst. Almost every modern high-pressure turbine blade uses film cooling, and the pattern of holes is carefully designed." },
      { h: "Transpiration cooling", p: "Transpiration cooling takes the film idea one step further: the whole blade wall is made porous, so cool air sweats out evenly over the entire surface instead of through rows of holes. In theory it is the most even and effective cooling of all, because no part of the surface is left unprotected. In practice the porous material is weak, the tiny pores clog with dirt and deposits, and the blade is hard to make, so it has stayed a research idea rather than a production one." },
      { h: "Water cooling and comparison of cooling methods", p: "Water was tried because it can carry far more heat than air: a little water absorbs a great deal of heat as it warms and evaporates, so a water-cooled blade could run much cooler with very little coolant. But water cooling needs pumps, pipes, seals and a water supply that an aircraft cannot easily carry, and a leak could be catastrophic. Air cooling, by contrast, uses air the engine already has, so convection, impingement and film cooling became the practical combination in every flying engine." },
      { h: "Choosing a cooling combination", p: "A real blade uses several methods together: impingement at the leading edge, convection through the middle, and film cooling over the outside, all fed by the same bleed air. The designer balances cooling against the cost of the bleed air and the difficulty of making the blade, and the result is a blade that can run in gas hundreds of degrees hotter than its own metal. That combination, not any single method, is what makes today's turbine temperatures possible." },
    ],
    takeaways: [
      "Film cooling bleeds cool air through tiny holes to shield the blade surface",
      "Transpiration cooling sweats air through a porous wall but clogs and stays experimental",
      "Water cooling carries more heat but needs pumps and a supply aircraft cannot carry",
      "Real blades combine impingement, convection and film cooling together",
    ],
    keyTerms: [
      { t: "Film cooling", d: "Cool air bled through tiny surface holes, forming a protective cool film over the blade." },
      { t: "Transpiration cooling", d: "Cool air sweating evenly through a porous blade wall; effective in theory, impractical in service." },
      { t: "Suction side", d: "The curved, low-pressure side of a blade, where the gas moves fastest and heat load is high." },
      { t: "Bleed-air cost", d: "The efficiency lost when compressor air is used for cooling instead of making thrust." },
    ],
    applications: [
      "Modern high-pressure blades have rows of film-cooling holes along the leading edge and suction side.",
      "Film cooling lets engines run turbine entry temperatures far above the metal limit.",
      "Research engines still test transpiration cooling for future, hotter turbines.",
    ],
  },
  "4.11": {
    overview:
      "The nozzle guide vanes are the first thing the hot gas meets after the combustor, and they work in the hottest gas in the engine without ever moving. They must turn the flow, survive the heat, and stay exactly in place — and when they are damaged, the whole engine feels it.",
    sections: [
      { h: "Nozzle guide vanes — function and design", p: "Nozzle guide vanes are a fixed ring of wing-shaped vanes between the combustor and the first rotor, and their job is to speed up the hot gas and turn it so it strikes the rotor blades at the correct angle. They are shaped like nozzles, with a narrow throat that accelerates the gas, and they are hollow so cooling air can flow through them. Because they never move, they can be built heavier and cooled harder than a rotor blade — they face the hottest gas in the engine." },
      { h: "Cooling and mounting of guide vanes", p: "Guide vanes are cooled by air bled from the compressor, flowing through internal passages and out through film-cooling holes, just like rotor blades, and their leading edges often use impingement cooling for the same reason. They are mounted in segments in the turbine casing, held by shrouds at their inner and outer ends, with room to expand as they heat up. That mounting must be strong enough to hold them against the gas load, yet loose enough to let them grow without cracking." },
      { h: "Effects of guide vane damage on engine performance", p: "When guide vanes are burned, eroded or cracked, the gas leaves at the wrong angle and speed, so the rotor receives the flow wrongly and the stage loses work and efficiency. The throat area can also grow as metal is lost, changing the mass flow the turbine passes and pushing the compressor toward surge or raising exhaust temperature. That is why borescope inspections look closely at guide vanes, and why a damaged set is replaced before it costs thrust or damages the rotor." },
      { h: "Why vanes matter out of proportion to their size", p: "Guide vanes are small and fixed, and they make no power themselves, so it is easy to overlook them, yet the whole turbine depends on the flow they deliver. A good vane ring gives the rotor a clean, even, correctly angled flow, and the rotor can then do its work efficiently. A damaged ring gives a distorted, uneven flow, and no rotor, however well designed, can recover the loss, so vane condition is one of the first things checked on a tired engine." },
    ],
    takeaways: [
      "Guide vanes speed up and turn the gas onto the rotor at the right angle",
      "They are cooled like blades and mounted in segments that allow thermal growth",
      "Burned or eroded vanes distort the flow and cost work and efficiency",
      "Vane damage can change turbine flow and push the compressor toward surge",
    ],
    keyTerms: [
      { t: "Nozzle guide vane", d: "A fixed vane ring that accelerates and turns hot gas onto the first rotor at the correct angle." },
      { t: "Vane throat", d: "The narrowest passage between two guide vanes, where the gas speeds up and may choke." },
      { t: "Shroud", d: "A ring holding the inner or outer ends of the vanes, sealing the gas path and locating the ring." },
      { t: "Borescope inspection", d: "Looking inside the engine with a small camera to check vanes and blades without taking it apart." },
    ],
    applications: [
      "Borescope checks on airliner engines look first at the first-stage guide vanes for burning and erosion.",
      "A vane set that has lost throat area is replaced to restore flow, thrust and exhaust temperature margins.",
      "Guide vane cooling uses the same bleed-air, impingement and film methods as rotor blades.",
    ],
  },
  "4.12": {
    overview:
      "This last session of the unit comes back to the compressor — because in small engines the compressor of choice is often a centrifugal stage, and in many medium engines an axial compressor finishes with a centrifugal stage. It is a fitting place to end: the turbine unit closes by revising the whole gas path.",
    sections: [
      { h: "Use in small gas turbines and turboshafts", p: "A centrifugal compressor is a single spinning disc that flings air outward, then slows it in a diffuser to raise its pressure, and one stage can give a pressure ratio that would take several axial stages to match. That makes it ideal for small gas turbines, turboshafts and APUs, where one compact stage replaces a long row of axial stages and saves weight, parts and cost. Small helicopter and business-jet engines often use a centrifugal stage as their whole compressor, or as the last stage of a small axial machine." },
      { h: "Axial–centrifugal combination compressors", p: "Many medium engines use axial stages first, because they pass a large mass flow efficiently in a slim tube, then finish with one centrifugal stage, which gives a big final pressure rise in a short length. The axial stages do the bulk of the flow work and the centrifugal stage does the final squeeze, getting the best of both shapes. It is common in turboshafts and small turbofans, where the engine is too small for a long all-axial compressor but too powerful for a single centrifugal stage alone." },
      { h: "Unit revision — the whole turbine story", p: "Step back and the unit tells one story: hot gas is turned by guide vanes, gives up its energy to axial or radial rotors, and the shaft power drives the compressor that started the cycle. Impulse and reaction describe how the work is shared, maps and matching describe how the turbine and compressor agree, and materials and cooling describe how the metal survives. The centrifugal compressor belongs here because the turbine's power is only useful if the compressor it drives is the right shape for the engine's size." },
      { h: "Worked revision problem", p: "A small turboshaft passes 5 kg/s of air, and its single centrifugal stage needs a compressor work of 180 kJ/kg, so the compressor needs 5 x 180 = 900 kW. Its turbine must deliver at least 900 kW, plus a little more for losses and accessories, so a turbine drop of 200 K at 1.005 kJ/kgK gives 201 kJ/kg, or 5 x 201 = 1,005 kW, covering the demand with 105 kW to spare. That spare power drives the accessories and accelerates the spool." },
    ],
    takeaways: [
      "One centrifugal stage gives a large pressure rise in a compact disc",
      "Axial stages for flow plus a centrifugal final stage is a common medium-engine layout",
      "The turbine's job is to power the compressor — the two must match in size",
      "Revision check: 5 kg/s x 180 kJ/kg = 900 kW of compressor work",
    ],
    keyTerms: [
      { t: "Centrifugal compressor", d: "A compressor that flings air outward with a spinning impeller, then diffuses it to raise pressure." },
      { t: "Axial–centrifugal combination", d: "Axial stages for mass flow followed by one centrifugal stage for a final large pressure rise." },
      { t: "Pressure ratio per stage", d: "The pressure rise one stage gives; high for centrifugal, modest for one axial stage." },
      { t: "Turboshaft", d: "An engine whose turbine delivers shaft power, for helicopters, pumps or generators." },
    ],
    applications: [
      "Small helicopter turboshafts often use an axial–centrifugal compressor and a radial power turbine.",
      "APUs use a centrifugal compressor and a radial turbine in one compact package.",
      "Business-jet engines use the combination layout to keep the engine short and light.",
    ],
  },
};

export const QUIZ_4 = {
  "4.1": [
    { q: "What is the main job of the turbine in a jet engine?", options: ["To compress the incoming air", "To turn hot gas energy into shaft power for the compressor and fan", "To mix fuel with air", "To slow the aircraft down"], answer: 1,
      explain: "The turbine extracts energy from the hot gas and delivers it as shaft power to drive the compressor and fan." },
    { q: "In one turbine stage, which part comes first in the gas path?", options: ["The rotor disc", "The nozzle guide vane ring", "The exhaust nozzle", "The combustion liner"], answer: 1,
      explain: "The fixed nozzle guide vanes come first, turning and speeding up the gas before it reaches the rotor." },
    { q: "As gas passes through a turbine stage, what happens to its pressure and temperature?", options: ["Both rise", "Pressure rises, temperature falls", "Both fall as energy is extracted", "Both stay the same"], answer: 2,
      explain: "The gas expands across the stage, giving up pressure and temperature as its energy becomes shaft work." },
  ],
  "4.2": [
    { q: "In a velocity triangle, the relative velocity is the velocity of the gas as seen by…", options: ["A fixed observer on the ground", "Someone riding on the moving blade", "The fuel pump", "The exhaust nozzle"], answer: 1,
      explain: "Relative velocity is measured in the blade's frame — how the gas appears to move to an observer on the rotor." },
    { q: "Worked stage: blade speed 300 m/s, whirl velocity falls from 800 m/s to 130 m/s. Work per kg is…", options: ["67 kJ/kg", "130 kJ/kg", "201 kJ/kg", "300 kJ/kg"], answer: 2,
      explain: "Work = 300 x (800 - 130) = 201,000 J/kg = 201 kJ/kg by the Euler turbine equation." },
    { q: "In the worked example, the stage efficiency of 90.9% came from comparing actual work (201 kJ/kg) with…", options: ["The fuel energy", "The ideal isentropic work of 221.1 kJ/kg", "The compressor work", "The nozzle thrust"], answer: 1,
      explain: "Efficiency is actual work divided by ideal isentropic work: 201 / 221.1 = 90.9%." },
  ],
  "4.3": [
    { q: "In a pure impulse turbine stage, where does the pressure drop happen?", options: ["Only in the rotor", "Only in the nozzle guide vanes", "Equally in rotor and nozzle", "In the exhaust nozzle"], answer: 1,
      explain: "In an impulse stage all the pressure drop happens in the nozzle; the rotor only turns the fast jet." },
    { q: "Degree of reaction is defined as…", options: ["The rotor speed divided by gas speed", "The fraction of the stage pressure drop occurring in the rotor", "The number of blades per stage", "The temperature drop across the stage"], answer: 1,
      explain: "Degree of reaction is the share of the stage pressure (enthalpy) drop taken in the rotor, from 0 to 1." },
    { q: "A 50% reaction stage is popular in aircraft engines mainly because it…", options: ["Needs no cooling", "Splits the drop evenly and gives symmetrical velocity triangles", "Has no rotor", "Works without a nozzle"], answer: 1,
      explain: "Splitting the pressure drop evenly between stator and rotor gives symmetrical triangles and smooth, efficient operation." },
  ],
  "4.4": [
    { q: "In an inward-flow radial turbine, the gas enters at the…", options: ["Centre and flows outward", "Outer rim and flows inward to the centre", "Side of the casing", "Exhaust nozzle"], answer: 1,
      explain: "Gas enters at the outer rim through nozzle vanes and flows inward across the rotor to the central exducer." },
    { q: "One advantage of a radial turbine over one axial stage is that it can take…", options: ["No pressure drop at all", "A much larger pressure drop in a single stage", "Only cold gas", "No mass flow"], answer: 1,
      explain: "A single radial stage can take a pressure ratio of three or four to one, far more than one axial stage." },
    { q: "Radial turbines are most commonly found in…", options: ["Large airliner turbofans", "Small gas turbines, APUs and turbochargers", "Steam turbines", "Rocket motors"], answer: 1,
      explain: "Their compact single-stage design suits small engines, APUs and turbochargers, not large airliner engines." },
  ],
  "4.5": [
    { q: "Why is a radial turbine unsuitable for a large airliner engine?", options: ["It cannot spin at all", "It grows very wide and heavy as mass flow rises, adding drag", "It uses too little fuel", "It makes no noise"], answer: 1,
      explain: "A radial turbine's diameter grows fast with flow, giving huge frontal area, weight and drag at airliner size." },
    { q: "What limits the mass flow a single radial stage can pass?", options: ["The fuel tank size", "Its inlet passages choke and its blades become too long and weak", "The pilot's throttle", "The cabin pressure"], answer: 1,
      explain: "Beyond a certain flow the inlet passages choke and rim blades become too long and weak to carry the load." },
    { q: "Axial turbines are preferred for large jet engines because their stages…", options: ["Are all radial", "Stack slim in a tube and scale to large power by adding stages", "Need no cooling", "Have no rotor"], answer: 1,
      explain: "Axial stages stack in a slim tube, so power scales by adding stages without growing wide." },
  ],
  "4.6": [
    { q: "On a turbine map, the horizontal axis is usually…", options: ["Temperature", "Mass flow", "Fuel flow", "Altitude"], answer: 1,
      explain: "A turbine map plots pressure ratio against mass flow, with speed lines and efficiency contours." },
    { q: "When a turbine chokes, what happens to mass flow as pressure ratio rises further?", options: ["It keeps rising fast", "It stays fixed — the curve flattens", "It falls to zero", "It reverses"], answer: 1,
      explain: "Once the guide vanes go sonic, no extra pressure ratio can push more gas through, so flow flattens." },
    { q: "Turbine efficiency is highest…", options: ["At any speed", "In a small region near the design point", "At zero speed", "Only when choked"], answer: 1,
      explain: "Efficiency peaks in a small island near the design point; running too fast or too slow raises losses." },
  ],
  "4.7": [
    { q: "Compressor–turbine matching means the two agree on…", options: ["Colour and size only", "Mass flow, power and shaft speed at the same time", "Fuel type only", "Nothing — they run independently"], answer: 1,
      explain: "Matching requires agreement on flow, on power (turbine makes exactly what the compressor needs) and on speed." },
    { q: "If the turbine makes more power than the compressor needs, the spool will…", options: ["Slow down", "Speed up until the maps meet", "Stop at once", "Surge immediately"], answer: 1,
      explain: "Surplus power accelerates the spool, moving the operating point until turbine and compressor power balance." },
    { q: "Worked match: 40 kg/s, compressor needing 160 kJ/kg. The turbine temperature drop needed is…", options: ["About 100 K", "About 159 K", "About 200 K", "About 300 K"], answer: 1,
      explain: "Drop = 160 / 1.005 = 159 K, from 1,200 K to about 1,041 K, giving exactly 6.4 MW." },
  ],
  "4.8": [
    { q: "Which stress is the largest load on a turbine blade?", options: ["Gas bending stress", "Centrifugal stress from its own spinning mass", "Thermal stress only", "Oil pressure"], answer: 1,
      explain: "Centrifugal pull — the blade flung outward by its own mass — is the biggest stress a turbine blade carries." },
    { q: "Creep in a turbine blade is…", options: ["A sudden fracture", "Slow, permanent stretching under steady load at high temperature", "Corrosion by fuel", "Vibration of the casing"], answer: 1,
      explain: "Creep is slow permanent stretch under sustained heat and load, and it sets blade life in hours." },
    { q: "Single-crystal turbine blades are used because having no grain boundaries…", options: ["Makes them cheaper", "Removes paths for cracks and creep to follow", "Makes them heavier", "Removes the need for cooling"], answer: 1,
      explain: "Without grain boundaries there are fewer weak paths for creep and fatigue cracks to follow at high temperature." },
  ],
  "4.9": [
    { q: "Why do turbine blades need cooling at all?", options: ["The gas is cooler than the metal", "The gas is hotter than the blade metal can survive alone", "Cooling makes them heavier", "The oil needs cooling"], answer: 1,
      explain: "Turbine inlet gas is hotter than even superalloy melting point, so cooling is what makes operation possible." },
    { q: "In convection cooling, the cooling air…", options: ["Flows over the outside only", "Flows through hollow passages inside the blade, picking up heat", "Is sprayed on the casing", "Mixes with the fuel"], answer: 1,
      explain: "Cool air flows through internal passages, picking up heat from the inner walls as it travels root to tip." },
    { q: "Impingement cooling is mainly aimed at the…", options: ["Blade tip only", "Leading edge, the hottest part of the blade", "Disc centre", "Exhaust nozzle"], answer: 1,
      explain: "Jets of cool air strike the inside of the leading edge, where heat load is highest." },
  ],
  "4.10": [
    { q: "Film cooling protects the blade by…", options: ["Painting it white", "Bleeding cool air through tiny holes to form a cool film over the surface", "Thickening the metal", "Slowing the rotor"], answer: 1,
      explain: "Cool air from tiny surface holes spreads into a thin film that shields the blade from the hot gas." },
    { q: "Transpiration cooling has stayed experimental mainly because…", options: ["It does not cool at all", "The porous wall is weak and its pores clog with dirt and deposits", "It needs no air", "It is too cheap"], answer: 1,
      explain: "A porous blade wall is weak, hard to make, and its tiny pores clog in service, so it has not reached production." },
    { q: "Water cooling was not adopted for aircraft turbines mainly because it needs…", options: ["No coolant at all", "Pumps, pipes, seals and a water supply an aircraft cannot easily carry", "Hotter gas", "A bigger fan"], answer: 1,
      explain: "Water carries heat well, but the pumps, plumbing and supply are impractical and a leak could be catastrophic." },
  ],
  "4.11": [
    { q: "The main function of nozzle guide vanes is to…", options: ["Drive the compressor directly", "Speed up and turn the hot gas onto the rotor at the correct angle", "Cool the combustor", "Pump the fuel"], answer: 1,
      explain: "The fixed vane ring accelerates the gas and turns it so it strikes the rotor blades at the right angle." },
    { q: "Guide vanes are mounted in segments with room to expand because…", options: ["They are loose by mistake", "They get very hot and must grow without cracking", "They need to spin", "They are made of rubber"], answer: 1,
      explain: "Vanes face the hottest gas and expand with heat; segment mounting lets them grow without cracking." },
    { q: "Burned or eroded guide vanes hurt the engine because they…", options: ["Make the engine lighter", "Distort the flow angle and speed, so the rotor loses work and efficiency", "Increase fuel octane", "Cool the gas too much"], answer: 1,
      explain: "Damaged vanes deliver the gas at the wrong angle and speed, and can change turbine throat area and flow." },
  ],
  "4.12": [
    { q: "A centrifugal compressor stage is attractive for small engines because one stage can give…", options: ["No pressure rise", "A large pressure rise in a compact disc", "Only cold air", "No moving parts"], answer: 1,
      explain: "One centrifugal stage gives a pressure ratio that would take several axial stages, in a single compact disc." },
    { q: "In an axial–centrifugal combination compressor, the centrifugal stage is usually…", options: ["First, for the flow", "Last, for the final large pressure rise", "Missing entirely", "In the exhaust"], answer: 1,
      explain: "Axial stages handle the large mass flow first, then the centrifugal stage gives the final pressure rise." },
    { q: "Revision: a compressor passing 5 kg/s needs 180 kJ/kg of work. Its power demand is…", options: ["36 kW", "180 kW", "900 kW", "1,800 kW"], answer: 2,
      explain: "Power = 5 x 180 = 900 kW, so the turbine must deliver at least that, plus losses and accessories." },
  ],
};

export const EXTRA_4 = {
  "4.1": {
    myth: { claim: "The turbine is just a fan in reverse, so it works exactly like a compressor.",
      truth: "A turbine and a compressor look similar but do opposite jobs. A compressor puts work into the gas, raising its pressure, while a turbine takes work out, letting the gas expand and cool. Their blades are shaped in opposite ways for that reason, and swapping them would not work." },
    deepDives: [
      { t: "Why the turbine drives the compressor, not the other way round", p: "The cycle only works because the turbine makes more power than the compressor needs. The combustor adds a large amount of heat energy between them, so the gas reaching the turbine carries far more energy than the compressor put into it. The turbine takes its share to keep the compressor turning, and the rest becomes thrust or shaft power — that surplus is the whole point of the engine." },
    ],
  },
  "4.3": {
    myth: { claim: "Impulse turbines are old-fashioned, so modern engines never use them.",
      truth: "Modern engines still use near-impulse designs where they help — most often in the first, hottest stage, where dropping the pressure in the cooled nozzle vanes protects the rotor. Impulse and reaction are tools, not eras, and a good turbine mixes them stage by stage." },
    deepDives: [
      { t: "Why 50% reaction gives symmetrical triangles", p: "When the pressure drop is split evenly between the fixed vanes and the rotor, the velocity triangles at inlet and outlet become mirror images of each other. That symmetry means the stator and rotor blades can be similar in shape, the gas angles stay moderate, and the stage runs smoothly over a wider range of speeds — which is why the 50% reaction stage became the standard aircraft design." },
    ],
  },
  "4.6": {
    myth: { claim: "Choking is a fault — a turbine that chokes is failing.",
      truth: "Choking is normal and useful in a jet turbine. The first-stage nozzle guide vanes are choked at most operating points, which fixes the mass flow for a given inlet condition and makes the turbine a stable metering device. A fault would be choking in the wrong place, or an unchoked turbine that cannot pass the compressor flow." },
    deepDives: [
      { t: "Reading the efficiency island", p: "The efficiency loops on a turbine map are like contours on a hill, and the peak sits in a small island near the design point. Pilots and controllers try to keep the engine near that island at cruise, because every percent of turbine efficiency lost shows up directly as extra fuel burn. Moving away from the island — by running too fast, too slow, or at the wrong pressure ratio — costs efficiency on both sides." },
    ],
  },
  "4.8": {
    myth: { claim: "Turbine blades melt if the gas gets too hot, so engines simply never let the gas exceed the metal temperature.",
      truth: "Modern engines routinely run gas hotter than the blade metal could survive alone. The blades survive because of cooling air, thermal barrier coatings and single-crystal superalloys working together — the gas is hotter than the metal, and the blade lives in that gap by design." },
    deepDives: [
      { t: "How a thermal barrier coating works", p: "A ceramic coating is a poor conductor of heat, so a thin layer — a fraction of a millimetre — can drop the metal temperature underneath by a large margin. The ceramic itself runs at gas temperature while the metal below stays cooler, and a metallic bond coat glues the ceramic on and stops the metal oxidising. If the coating spalls off, the blade overheats quickly, which is why coating loss is checked at every inspection." },
      { t: "Creep life: hours, not forever", p: "Creep means a blade has a life measured in hours at high temperature, and that life shortens steeply as temperature rises — a small rise in gas temperature can halve the life. That is why turbine temperature is the most tightly limited number in the engine, why cooling matters so much, and why blades are replaced on a schedule rather than run until they fail." },
    ],
    caseStudy: {
      title: "From cast blades to single crystals: how turbine temperature climbed", tag: "Materials evolution",
      context: "Early jet turbines ran at modest gas temperatures because their blades, cast as ordinary metal with grain boundaries, would creep and crack if run hotter.",
      challenge: "Engine makers needed higher turbine temperatures for more thrust and better efficiency, but hotter gas meant shorter blade life with the materials then available.",
      approach: "Metallurgists developed nickel-based superalloys, then grew blades as a single crystal with no grain boundaries, and added ceramic thermal barrier coatings plus internal cooling passages cast into the blade.",
      finding: "Each step — stronger alloy, single crystal, coating, cooling — let the gas run hotter while the metal stayed at a survivable temperature, so turbine temperatures climbed far above the metal melting point.",
      outcome: "Modern high-pressure turbine blades run in gas hotter than their own metal could survive alone, and that materials-and-cooling combination is what made today's efficient high-bypass engines possible.",
    },
  },
  "4.9": {
    myth: { claim: "Cooling a turbine blade wastes the energy that should become thrust, so it is better to run uncooled blades.",
      truth: "Cooling does cost a little bleed air, but an uncooled blade would force the whole engine to run much cooler, losing far more thrust and efficiency than the cooling costs. Cooling is a small price for a large gain in turbine temperature." },
    deepDives: [
      { t: "Where the cooling air comes from", p: "Cooling air is bled from the compressor, usually from a stage where its pressure is high enough to push it through the blade passages but its temperature is still far below the turbine gas. It travels through the shaft and disc, into the blade root, through the internal passages, and out through the tip or film holes. Because it never passes through the combustor, it cannot make thrust — which is the efficiency cost of cooling." },
    ],
  },
  "4.11": {
    myth: { claim: "Guide vanes do nothing but hold the gas in place, so their condition hardly matters.",
      truth: "Guide vanes set the angle and speed of the gas for the whole stage. If they are burned or eroded, the rotor receives the flow wrongly and the stage loses work, the flow changes, and the compressor can be pushed toward surge — a small fixed part with a large effect on the engine." },
    deepDives: [
      { t: "Why vanes are inspected first", p: "On a borescope inspection the first-stage guide vanes are checked before the rotor blades behind them, because they face the hottest gas and show damage first. Burning, erosion and cracking on the vanes are an early warning: if the vanes are suffering, the blades behind them are next, and replacing a vane set early is far cheaper than repairing a damaged rotor." },
    ],
  },
};

export const VIDEOS_4 = {
  "4.1": [{ id: "RuMazUT3SSo", title: "Why Most of a Jet's Thrust Never Touches the Fire", start: 314 }],
  "4.2": [{ id: "473XQrJjDZE", title: "Turbomachinery | Fundamentals" }],
  "4.3": [{ id: "B8njNGAo7rc", title: "How Steam Turbines Work: Impulse vs Reaction Explained (Part 63)" }],
  "4.4": [{ id: "gN10vCR-tPY", title: "The Science Of Boost" }],
  "4.5": [{ id: "ulY_dw0Hui4", title: "Centrifugal Flow - Turbine Engines: A Closer Look" }],
  "4.6": [{ id: "tB-1_h_ceN4", title: "Everything you know about turbo PSI is likely wrong." }],
  "4.7": [{ id: "MTdIB4-PmyA", title: "All in One: A/R, Compressor Maps, Turbo Lag, Surge, Twin Scroll, VGT, Wastegate +more" }],
  "4.8": [{ id: "1tM96B77n0U", title: "The Birth of a Turbine Blade (Safran)" }],
  "4.9": [{ id: "1tM96B77n0U", title: "The Birth of a Turbine Blade (Safran)" }],
  "4.10": [{ id: "QXnVuDhOCsk", title: "Why a Jet Engine Doesn't Melt (The Fire Is Hotter Than the Metal)" }],
  "4.11": [{ id: "unjJhvqZ4dw", title: "What REALLY Happens Inside a Jet Engine? (3D Engineering Cutaway)", start: 168 }],
  "4.12": [{ id: "wYXyKF-vuuQ", title: "Centrifugal vs Axial Compressors on Jet Engines" }],
};
