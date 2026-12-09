// Aerospace Propulsion — Unit I · Piston Engine (sessions 1.1–1.12).
// Deep per-session lessons, keyed by session id.
// Shape: { overview, sections:[{h,p}], takeaways:[], keyTerms:[{t,d}], applications:[] }.
// Plain, non-technical language for B.Sc Aeronautical Science students.
// All topics from the lesson plan "Aerospace Propulsion" (24DBAR41); no ramjet content.

export const DETAIL_1 = {
  "1.1": {
    overview:
      "Before jets, every aeroplane flew behind a piston engine, and most light aircraft still do. This session traces how those engines grew from small, crude power units into reliable radial and flat engines, and shows how engineers classify them by cylinder layout, by stroke and by cooling.",
    sections: [
      { h: "Historical development of aircraft piston engines", p: "The first powered aeroplanes flew on small, light piston engines, and the Wright brothers' machine used a simple four-cylinder engine of barely enough power to lift itself. In the First World War, rotary engines spun their whole crankcase with the propeller, while inline engines became common on fighters and trainers. Between the wars the radial engine took over, its cylinders arranged in a circle for even air cooling, and it powered most large aircraft of the Second World War era." },
      { h: "Classification by cylinder arrangement", p: "An inline engine lines its cylinders up in a row, giving a slim nose but a long, heavy crankcase. A V engine folds two rows together at an angle, shortening the engine while keeping good balance. A radial engine places its cylinders in a circle around the crankshaft, so every cylinder meets the airflow and cools evenly, at the cost of a large frontal area. An opposed, or flat, engine puts two rows back to back, giving a low, smooth profile ideal for light aircraft." },
      { h: "Classification by stroke and cooling", p: "A four-stroke engine fires once every two crankshaft revolutions, completing intake, compression, power and exhaust as separate strokes, while a two-stroke engine fires every revolution and is lighter but less efficient and harder to cool. Air cooling blows the slipstream over finned cylinders, which is simple and light but uneven. Liquid cooling circulates coolant through jackets, giving even temperatures at the cost of radiators, plumbing and weight." },
      { h: "Reading an engine at a glance", p: "Once you know the classifications, you can read an engine the way you read a face: a round nose with cylinders in a circle means a radial, a low flat cowling means an opposed engine, and a tall narrow nose means an inline or a V. Each layout is a bargain between cooling, balance, frontal area and weight. No layout is best everywhere, which is why different aircraft, from trainers to wartime bombers, chose different answers to the same problem." },
    ],
    takeaways: [
      "Piston engines powered the first aeroplanes and still power most light aircraft",
      "Inline, V, radial and opposed layouts trade cooling, balance and frontal area",
      "Four-stroke engines fire once per two revolutions; two-strokes fire every revolution",
      "Air cooling is simple and light; liquid cooling is even but heavier",
    ],
    keyTerms: [
      { t: "Radial engine", d: "A piston engine whose cylinders are arranged in a circle around the crankshaft, cooled evenly by the airflow." },
      { t: "Opposed (flat) engine", d: "A piston engine with two rows of cylinders back to back, giving a low, smooth, well-balanced layout." },
      { t: "Four-stroke cycle", d: "Intake, compression, power and exhaust as four separate piston strokes over two crankshaft revolutions." },
      { t: "Air cooling", d: "Cooling by the slipstream blown over finned cylinders, with no radiator or coolant." },
    ],
    applications: [
      "Light training aircraft use flat opposed engines for their smooth running and low profile.",
      "Vintage and classic aircraft preserve radial engines, whose round cowlings are part of their identity.",
      "Small sport and utility aircraft still rely on simple air-cooled piston engines for low cost and easy maintenance.",
    ],
  },
  "1.2": {
    overview:
      "A piston engine looks simple from outside, but inside it is a team of parts working in perfect time. This session opens up the cylinder, the piston and the connecting rod, and shows how each one turns burning fuel into a push, and that push into a turning shaft.",
    sections: [
      { h: "Cylinder and cylinder head", p: "The cylinder is the room where combustion happens, and the cylinder head is its roof. The head carries the valves that let air in and exhaust out, and the spark plug that lights the mixture. Outside, the cylinder barrel is covered in thin cooling fins that shed heat into the slipstream. Because the head sees the hottest gas in the engine, it is made of strong, heat-resistant alloy and is bolted firmly to the barrel." },
      { h: "Piston, piston rings and gudgeon pin", p: "The piston is a close-fitting plug that slides inside the cylinder, pushed down by the burning gas. Its rings are springy metal bands in grooves around its crown: the top rings seal the gas in, and the lower rings scrape excess oil off the cylinder wall. The gudgeon pin, also called the wrist pin, is a hollow steel pin through the piston that joins it to the connecting rod, letting the rod swing as the crankshaft turns." },
      { h: "Connecting rod and its types", p: "The connecting rod is the link between the piston's straight-line push and the crankshaft's rotation, and it must be both light and enormously strong. A plain rod is used where each cylinder has its own crank pin, as in inline and opposed engines. In a radial engine, one master rod drives the crank pin directly, while articulated rods link the other pistons to the master rod. A fork-and-blade rod splits into two prongs so two cylinders can share one crank pin." },
      { h: "One team, one cycle", p: "These parts never work alone: the piston pushes the rod, the rod turns the crankshaft, and the crankshaft drives the camshaft that opens the valves in the head. If one part is worn — a cracked ring, a loose pin, a bent rod — the whole team suffers, and the engine loses power or burns oil. That is why maintenance checks look at the whole assembly, not just one part, and why each part is built to survive millions of cycles." },
    ],
    takeaways: [
      "The cylinder head carries the valves and spark plug; the barrel carries cooling fins",
      "Piston rings seal the gas in and control the oil on the cylinder wall",
      "The gudgeon pin joins the piston to the connecting rod",
      "Plain, master-and-articulated and fork-and-blade rods suit different engine layouts",
    ],
    keyTerms: [
      { t: "Cylinder barrel", d: "The finned tube in which the piston slides and combustion takes place." },
      { t: "Piston rings", d: "Springy metal bands around the piston that seal combustion gas and control oil." },
      { t: "Gudgeon pin", d: "The hollow steel pin joining the piston to the small end of the connecting rod." },
      { t: "Master rod", d: "In a radial engine, the one connecting rod that drives the crank pin directly; the other rods attach to it." },
    ],
    applications: [
      "Finned cylinder barrels let light-aircraft engines cool themselves with slipstream air alone.",
      "Worn piston rings show up as high oil consumption and low compression on a routine check.",
      "Radial engines use a master rod so that many cylinders can share a single crank pin.",
    ],
  },
  "1.3": {
    overview:
      "The crankcase is the engine's backbone: it holds the crankshaft, carries every load the engine makes, and houses the oil that keeps everything alive. This session looks at what it does, how it is built, and how it breathes and seals itself against leaks.",
    sections: [
      { h: "Functions of the crankcase", p: "The crankcase is the strong, hollow housing at the heart of the engine, and it holds the crankshaft in its main bearings and the camshaft in its own bearings. It takes the push of every power stroke and passes it to the engine mounts and the airframe. It also forms the oil sump or the housing for the oil system, and it provides mounting pads for accessories such as the magnetos, the oil pump and the starter." },
      { h: "Types and construction", p: "Most aircraft crankcases are cast from aluminium alloy, chosen for lightness and for the way it sheds heat, while some highly stressed cases are forged for extra strength. The case is usually split into two halves along the crankshaft centre line so the crankshaft can be fitted, then bolted together with a joint that must stay oil-tight. Inside, webs and ribs stiffen the case against the twisting loads of the crankshaft, and the bores for the cylinders are machined to exact dimensions." },
      { h: "Breathing system and sealing", p: "As the pistons move, the volume inside the crankcase changes, so pressure builds up and falls with every stroke; the breather is a vent that lets this pressure escape without blowing oil out. A breather that is blocked can push oil past the seals and out of the engine. Seals and gaskets at every joint — the case split line, the cylinder bases and the accessory pads — keep the oil inside and keep dirt and water out of the bearings." },
      { h: "The backbone of the whole engine", p: "Think of the crankcase as the chassis of a car: everything else bolts to it, and if it bends or cracks, nothing else lines up properly. A cracked crankcase is a serious defect, because it can let the crankshaft bearings move and can leak oil onto hot parts. That is why the case is inspected carefully at overhaul, and why its bolts are tightened in a set order to an exact torque." },
    ],
    takeaways: [
      "The crankcase houses the crankshaft and camshaft and carries all engine loads",
      "It also holds the oil sump and mounts the accessories",
      "Cast aluminium alloy keeps it light; forging adds strength where needed",
      "The breather relieves internal pressure; seals keep oil in and dirt out",
    ],
    keyTerms: [
      { t: "Crankcase", d: "The main housing of the engine, holding the crankshaft and camshaft and carrying all loads." },
      { t: "Main bearings", d: "The bearings in the crankcase that support the crankshaft journals." },
      { t: "Breather", d: "A vent that lets crankcase pressure escape as the pistons move, without losing oil." },
      { t: "Accessory pads", d: "Machined mounting faces on the crankcase for magnetos, pumps and other accessories." },
    ],
    applications: [
      "A blocked crankcase breather can force oil past seals and cause an in-flight oil leak.",
      "At overhaul, the crankcase is crack-checked because a crack lets bearings move out of line.",
      "Magnetos, oil pumps and starters all bolt to pads on the crankcase, driven from the crankshaft.",
    ],
  },
  "1.4": {
    overview:
      "The crankshaft is the part that turns push into spin: the pistons drive it up and down, and it comes out the front as smooth rotation for the propeller. This session follows its journals, pins and webs, its different throws, and the counterweights and dampers that keep it smooth.",
    sections: [
      { h: "Functions and construction", p: "The crankshaft converts the pistons' back-and-forth motion into rotation. Its main journals sit in the crankcase bearings and define the shaft's axis, while each crank pin is offset from that axis and is pushed around by a connecting rod. The crank webs are the arms joining each journal to its pin, and together the journals, pins and webs form a single forging of high-strength steel. At the front, the shaft carries the propeller flange; at the rear, it drives the camshaft and accessories." },
      { h: "Types of crankshaft", p: "A single-throw crankshaft has one crank pin and serves one or two cylinders, as in the smallest engines. A two-throw shaft serves two cylinders, a four-throw shaft serves four, and a six-throw shaft serves six, with each throw timed so the power strokes are spread evenly around the rotation. More throws mean smoother power delivery and better balance, but also a longer, heavier shaft. The number of throws is therefore chosen to match the cylinder count and the smoothness the aircraft needs." },
      { h: "Counterweights, dampers and balancing", p: "Each crank throw is heavy on one side, so counterweights are bolted or forged opposite each pin to balance the spinning mass and reduce vibration. Even a balanced shaft twists slightly with every power stroke, and a torsional vibration damper absorbs that twist before it can build into a damaging resonance. Dynamic counterweights, which swing on pins, can even cancel vibration that changes with engine speed. Without this balancing, vibration would shake the engine, fatigue the mounts and wear the bearings." },
      { h: "From crankshaft to propeller", p: "The crankshaft's job ends at the propeller flange, where its smooth rotation becomes thrust. Any roughness in the shaft — a bent journal, a worn pin, a loose counterweight — shows up at the propeller as vibration the pilot can feel. That is why crankshafts are inspected for cracks, measured for wear and balanced at overhaul, and why a propeller strike on the ground always means the crankshaft must be checked before the engine flies again." },
    ],
    takeaways: [
      "Journals define the shaft axis; crank pins are offset and driven by the rods",
      "Webs join journals to pins in one high-strength steel forging",
      "Single, two, four and six-throw shafts match the cylinder count",
      "Counterweights and dampers cancel imbalance and torsional vibration",
    ],
    keyTerms: [
      { t: "Crank journal", d: "The part of the crankshaft that runs in the main bearings and defines the shaft axis." },
      { t: "Crank pin", d: "The offset journal that a connecting rod drives, turning piston push into rotation." },
      { t: "Crank web", d: "The arm joining a journal to its crank pin." },
      { t: "Torsional vibration damper", d: "A device that absorbs the twisting vibration of the crankshaft before it builds into resonance." },
    ],
    applications: [
      "A bent crankshaft after a propeller strike must be checked before the engine flies again.",
      "Dynamic counterweights cancel vibration that changes with engine speed.",
      "The front of the crankshaft carries the propeller flange; the rear drives the camshaft and accessories.",
    ],
  },
  "1.5": {
    overview:
      "Valves are the engine's doors, and the cam and valve mechanism is the doorkeeper that opens and shuts them exactly on time, thousands of times a minute. This session follows the chain from the camshaft to the valve, and looks at valve types, springs, materials and cooling.",
    sections: [
      { h: "Cam, cam shaft, tappet, push rod and rocker arm", p: "The camshaft is driven from the crankshaft at half its speed, and each cam on it is a carefully shaped lobe. As the cam turns, its lobe lifts a tappet, and the tappet pushes a long push rod upward. The push rod rocks a rocker arm on its pivot, and the far end of the rocker presses the valve open against its spring. When the lobe passes, the spring snaps the valve shut, and the whole chain is ready for the next cycle." },
      { h: "Types of valves and valve springs", p: "The poppet valve is the standard aircraft valve: a mushroom-shaped disc on a stem that seals against a seat in the cylinder head, opened by the rocker and closed by a spring. The sleeve valve, used on some older engines, is a sliding sleeve with ports that line up to open and close the cylinder, with no poppet at all. Valve springs are usually coiled in pairs, so that if one spring breaks, the other still closes the valve and the engine keeps running safely." },
      { h: "Valve materials, cooling and operating clearance", p: "The exhaust valve lives in the hottest gas in the engine, so it is made of heat-resistant steel or nickel alloy, and many are filled with metallic sodium that melts in service and carries heat from the valve head up the stem. The intake valve runs cooler, in the fresh charge, and can use simpler steel. Because hot parts expand, a small operating clearance, or tappet gap, is left between the rocker and the valve stem, so the valve can still close fully when it is hot." },
      { h: "Half speed, perfect timing", p: "The camshaft turns at exactly half crankshaft speed because each valve must open only once per four-stroke cycle, which takes two crankshaft revolutions. Gears or a chain drive the camshaft from the crankshaft, and the timing marks on those gears must line up exactly, or the valves will open at the wrong moment. A camshaft that is one tooth out can cost power, cause rough running, or in the worst case let a piston strike a valve." },
    ],
    takeaways: [
      "The cam lobe lifts the tappet, push rod and rocker arm to open the valve",
      "The valve spring snaps the valve shut when the lobe passes",
      "Poppet valves are standard; sleeve valves use a sliding ported sleeve",
      "The camshaft turns at half crankshaft speed, once per four-stroke cycle",
    ],
    keyTerms: [
      { t: "Camshaft", d: "The shaft carrying shaped cam lobes that open the valves, driven at half crankshaft speed." },
      { t: "Rocker arm", d: "The pivoted lever that transfers the push rod's lift to the valve stem." },
      { t: "Poppet valve", d: "A mushroom-shaped valve that seals against a seat in the cylinder head." },
      { t: "Tappet clearance", d: "The small gap left between rocker and valve stem so a hot, expanded valve can still close." },
    ],
    applications: [
      "Sodium-filled exhaust valves carry heat away from the valve head to keep it from burning.",
      "Paired valve springs give a backup so one broken spring cannot leave a valve open.",
      "Tappet clearance is checked at service, because too little gap stops a hot valve closing.",
    ],
  },
  "1.6": {
    overview:
      "Opening a valve is easy; opening it at exactly the right moment is the whole art. This session walks through the four strokes, reads the valve timing diagram, and explains why valves open early, close late, and overlap — on purpose.",
    sections: [
      { h: "Four-stroke operating sequence", p: "In the intake stroke the piston moves down with the intake valve open, drawing in the fuel-air mixture. In the compression stroke both valves close and the piston moves up, squeezing the mixture into a small space. In the power stroke the spark fires, the burning gas pushes the piston down, and this is the only stroke that makes power. In the exhaust stroke the exhaust valve opens and the piston moves up, pushing the burnt gas out, and the cycle begins again." },
      { h: "Valve timing diagram", p: "The valve timing diagram is a circle of crankshaft rotation, usually drawn with top dead centre at the top and bottom dead centre at the bottom. On it, four points are marked: IVO, the intake valve opening; IVC, the intake valve closing; EVO, the exhaust valve opening; and EVC, the exhaust valve closing. Reading the diagram tells you exactly where in the rotation each valve moves, and it is the drawing every timing check is measured against." },
      { h: "Valve overlap, lead and lag", p: "Valves do not open and close exactly at dead centre, because the gas needs time to start and stop moving. The intake valve opens early, before top dead centre, which is called lead, and closes late, after bottom dead centre, which is called lag. The exhaust valve does the same, so for a short time near top dead centre both valves are open together, and this overlap lets the outgoing exhaust help pull the fresh charge into the cylinder." },
      { h: "Timing is a compromise", p: "Long overlap and late closing help a fast-running engine breathe, because at high speed the gas has little time to move and needs every advantage. The same timing hurts a slow-running engine, where the fresh charge can escape through the open exhaust valve and the engine idles roughly. Designers therefore choose timing for the engine's normal cruise speed, accepting that it will be less than perfect at idle and at full power." },
    ],
    takeaways: [
      "One four-stroke cycle is intake, compression, power and exhaust over two revolutions",
      "IVO, IVC, EVO and EVC mark the four valve events on the timing diagram",
      "Lead opens a valve early; lag closes it late",
      "Valve overlap lets exhaust flow help pull in the fresh charge",
    ],
    keyTerms: [
      { t: "IVO", d: "Intake valve opening, the crank angle at which the intake valve starts to open." },
      { t: "EVC", d: "Exhaust valve closing, the crank angle at which the exhaust valve finishes closing." },
      { t: "Valve overlap", d: "The period near top dead centre when intake and exhaust valves are open together." },
      { t: "Top dead centre (TDC)", d: "The piston's highest position, used as the reference point for valve timing." },
    ],
    applications: [
      "A timing diagram is the reference for checking that valves open at the correct crank angles.",
      "High-speed engines use more overlap to help the cylinder breathe in the short time available.",
      "A mistimed camshaft can make an engine idle roughly and lose power at cruise.",
    ],
  },
  "1.7": {
    overview:
      "The Otto cycle is the idealised picture of what happens inside a petrol piston engine: squeeze the mixture, burn it at constant volume, let it expand, and throw the rest away. This session walks the cycle on its P-V and T-S diagrams and shows how one number, the compression ratio, sets its efficiency.",
    sections: [
      { h: "Processes of the ideal Otto cycle", p: "The ideal Otto cycle has four processes, each imagined as perfect. First comes isentropic compression, where the piston squeezes the mixture with no heat lost or gained. Then heat is added at constant volume, standing in for the near-instant burn of the spark. Then comes isentropic expansion, where the hot gas pushes the piston down and does the work. Finally heat is rejected at constant volume, standing in for the exhaust stroke that clears the cylinder." },
      { h: "P-V and T-S diagrams", p: "On a pressure-volume diagram, the cycle is a closed loop, and the area inside the loop is the net work done in one cycle. Compression and expansion are the steep curves of the loop, while the constant-volume processes are its vertical sides. On a temperature-entropy diagram, heat added is the area under the top of the loop and heat rejected is the area under the bottom, so the difference between them is again the net work. Both diagrams tell the same story in different languages." },
      { h: "Thermal efficiency and effect of compression ratio", p: "For the ideal Otto cycle, thermal efficiency depends on only two things: the compression ratio and the ratio of specific heats of the gas. The formula is efficiency = 1 minus r to the power (1 minus gamma), where r is the compression ratio and gamma is about 1.4 for air. A higher compression ratio squeezes the mixture harder, raises the temperature before burning, and turns more of the fuel's heat into work, which is why designers push the ratio as high as they can." },
      { h: "Worked example — efficiency at r = 8", p: "Take r = 8 with gamma = 1.4. First work out 8 to the power 0.4, which is 2.297, so 8 to the power (1 minus gamma) is 1 divided by 2.297, or 0.435. Efficiency is therefore 1 minus 0.435, which is 0.565, or about 56.5 percent. For comparison, r = 6 gives 51.2 percent and r = 10 gives 60.2 percent, so raising the ratio from 6 to 8 gains 5.3 points. Check: 300 K times 2.297 is 689 K after compression." },
    ],
    takeaways: [
      "The Otto cycle is compression, constant-volume burning, expansion, constant-volume rejection",
      "The area inside the P-V loop is the net work of one cycle",
      "Efficiency = 1 − r^(1−γ), so it rises with compression ratio",
      "At r = 8 and γ = 1.4, ideal efficiency is about 56.5%",
    ],
    keyTerms: [
      { t: "Otto cycle", d: "The ideal cycle of a spark-ignition piston engine: two isentropic processes and two constant-volume processes." },
      { t: "Compression ratio (r)", d: "Cylinder volume at bottom dead centre divided by volume at top dead centre." },
      { t: "Isentropic process", d: "A reversible process with no heat transfer, shown as a steep curve on the P-V diagram." },
      { t: "Thermal efficiency", d: "Net work out divided by heat in — the fraction of the fuel's heat turned into work." },
    ],
    applications: [
      "High-compression aircraft engines are more efficient but need high-octane fuel to avoid knock.",
      "The P-V loop area is the work of one cycle, so a bigger loop means more power.",
      "Reading the T-S diagram shows how much heat is added and how much is thrown away.",
    ],
  },
  "1.8": {
    overview:
      "A real engine is not the ideal Otto cycle: heat escapes, burning takes time, and friction steals power. This session measures what the gas actually makes, what the propeller actually gets, and the mean effective pressure that links them — with worked numbers you can check.",
    sections: [
      { h: "Ideal vs actual cycle deviations", p: "In a real engine the burn is not instant, so pressure rises while the piston is already moving down, and the sharp corners of the ideal diagram become rounded. Heat leaks into the cylinder walls and out through the exhaust, shrinking the loop. The piston must also push burnt gas out and pull fresh charge in, which costs pumping work, and the rings and bearings add friction. Together, these losses mean a real engine delivers roughly half the efficiency of its ideal Otto cycle." },
      { h: "Indicated power, brake power and mean effective pressure", p: "Indicated power is the power the gas makes inside the cylinders, measured from the pressure diagram. Brake power is the power actually delivered at the crankshaft, measured on a dynamometer, and it is always lower because friction takes its share. Mean effective pressure is a steady average pressure that, acting on the piston, would give the same power as the real changing pressure, and it lets engines of very different sizes be compared fairly." },
      { h: "Worked example — power and mean effective pressure", p: "Take a four-cylinder, four-stroke engine with bore 130 mm and stroke 140 mm, running at 2,400 rpm with an indicated mean effective pressure of 9 bar. The swept volume of one cylinder is pi over 4 times 0.13 squared times 0.14, which is 0.00186 cubic metres, or 1.86 litres, so four cylinders sweep 7.43 litres. Indicated power is 9 bar times that volume times 20 power strokes per second per cylinder times four cylinders, giving 133.8 kW, or about 179 hp." },
      { h: "From indicated power to brake power", p: "Continuing the same example, if mechanical efficiency is 85 percent, brake power is 0.85 times 133.8 kW, which is 113.7 kW, or about 153 hp, and friction power is the remaining 20.1 kW. Mechanical efficiency is simply brake power divided by indicated power, so a low figure points to friction in the bearings, rings or accessories. That is why a healthy engine is judged not only by its brake power, but by how much of its indicated power actually reaches the propeller." },
    ],
    takeaways: [
      "Real cycles lose work to heat loss, finite burn time, pumping and friction",
      "Indicated power is what the gas makes; brake power is what the shaft delivers",
      "Mean effective pressure lets different-sized engines be compared fairly",
      "At 9 bar MEP, a 7.43-litre four-cylinder at 2,400 rpm makes about 134 kW indicated",
    ],
    keyTerms: [
      { t: "Indicated power (IP)", d: "The power developed by the gas inside the cylinders, from the pressure diagram." },
      { t: "Brake power (BP)", d: "The power delivered at the crankshaft, measured on a dynamometer." },
      { t: "Mean effective pressure (MEP)", d: "A steady average pressure that would give the same power as the real varying pressure." },
      { t: "Mechanical efficiency", d: "Brake power divided by indicated power — the fraction of gas power that reaches the shaft." },
    ],
    applications: [
      "A dynamometer test gives brake power directly; indicated power is found from the pressure diagram.",
      "Mean effective pressure lets a small high-output engine be compared with a large lazy one.",
      "Falling mechanical efficiency points to worn bearings, rings or a dragging accessory.",
    ],
  },
  "1.9": {
    overview:
      "Oil is the engine's blood: it lubricates, cools, seals and cleans, all at once. This session explains why aviation oil is special, how wet and dry sump systems store it, and how the pump, filter, cooler and relief valve keep it moving at the right pressure.",
    sections: [
      { h: "Purpose of lubrication and properties of aviation oils", p: "Oil keeps moving metal apart with a thin film, so bearings and rings slide instead of grinding. It also carries heat away from the pistons and bearings, seals the gap between the rings and the cylinder wall, and washes wear particles and carbon down to the filter. Aviation oils are made to stay stable at high temperatures, to resist thinning in a hot engine, and to protect against corrosion when an engine stands unused, which is why ordinary car oil must never be used in an aircraft engine." },
      { h: "Wet sump and dry sump systems", p: "In a wet sump system the oil lives in a sump at the bottom of the crankcase, and the pump draws it from there. It is simple and light, and it suits most light aircraft that fly upright. In a dry sump system, scavenge pumps move the oil to a separate tank, so the engine can fly inverted or aerobatic without the pump sucking air. The separate tank can also sit where it cools well and its level is easy to check." },
      { h: "Oil pump, filter, cooler and pressure relief valve", p: "The oil pump, usually a gear pump driven from the crankshaft, pushes oil through the engine's galleries to every bearing. The filter catches metal particles and carbon before they can score a bearing, and a bypass valve lets oil flow if the filter ever blocks. The oil cooler, a small radiator in the airflow, sheds the heat the oil has collected, and the pressure relief valve opens if pressure rises too high, keeping the system within its safe limits." },
      { h: "Oil as a health signal", p: "Pilots watch oil pressure and oil temperature on every flight, because they are the earliest warnings of trouble: low pressure can mean a failing pump or a leak, and high temperature can mean a blocked cooler or an overworked engine. At service, the filter is cut open and checked for metal particles, and the oil itself can be sent for analysis, which reads the metals in it like a blood test and can warn of a bearing failing weeks before it lets go." },
    ],
    takeaways: [
      "Oil lubricates, cools, seals and cleans in one fluid",
      "Wet sump stores oil in the crankcase; dry sump stores it in a separate tank",
      "The pump moves oil, the filter cleans it, the cooler cools it",
      "The relief valve caps oil pressure; oil pressure and temperature are early warnings",
    ],
    keyTerms: [
      { t: "Wet sump", d: "An oil system in which the oil is stored in a sump at the bottom of the crankcase." },
      { t: "Dry sump", d: "An oil system in which scavenge pumps move oil to a separate tank, allowing inverted flight." },
      { t: "Oil cooler", d: "A small radiator that sheds the heat the oil collects from the engine." },
      { t: "Pressure relief valve", d: "A valve that opens to limit oil pressure if it rises above the safe maximum." },
    ],
    applications: [
      "Aerobatic aircraft use dry sump systems so the pump never sucks air when inverted.",
      "Cutting open the oil filter at service can reveal metal from a failing bearing.",
      "Low oil pressure in flight is a time-critical warning that the engine may be losing lubrication.",
    ],
  },
  "1.10": {
    overview:
      "Before fuel can burn, it must be mixed with air in exactly the right proportion, and the carburettor is the device that does it. This session explains the Venturi that sucks fuel into the airstream, the float chamber that keeps the level steady, and the icing that can silently choke it.",
    sections: [
      { h: "Principle of carburetion (Venturi effect)", p: "A carburettor works on the Venturi effect: when air is forced through a narrow throat, it speeds up and its pressure falls. A small fuel jet opens into that low-pressure throat, so the pressure difference sucks fuel out of the jet and into the airstream. The faster the air flows, the lower the pressure and the more fuel is drawn in, so the mixture stays roughly in proportion to the airflow without any electronics at all." },
      { h: "Float-type carburetor — parts and working", p: "In a float-type carburettor, a float chamber holds a steady level of fuel, controlled by a float and a needle valve, just like a toilet cistern. From the chamber, fuel flows through the main jet into the Venturi throat, where the airflow breaks it into fine droplets. The throttle is a butterfly valve downstream of the Venturi: opening it lets more air through, which draws more fuel, so the engine makes more power while the mixture stays in balance." },
      { h: "Carburetor icing and mixture control", p: "Carburettor icing is the great trap of this simple device. As fuel evaporates in the Venturi it cools the air, and the pressure drop cools it further, so ice can form on the throttle plate and the Venturi walls even on a mild, humid day. The ice chokes the airflow and the engine loses power and runs rough. Mixture control lets the pilot lean the fuel as the air thins with altitude, keeping the mixture right and the engine efficient." },
      { h: "Carburettor heat — the pilot's defence", p: "When icing is suspected, the pilot pulls the carburettor heat control, which routes warm air from around the exhaust into the carburettor inlet. The warm air melts the ice, but it is less dense than cold air, so the engine briefly loses a little power and runs richer until the ice clears. That is why carburettor heat is applied early, before the power loss becomes serious, and why a rough-running engine on a humid day is treated as icing until proved otherwise." },
    ],
    takeaways: [
      "A Venturi speeds air up and drops its pressure, sucking fuel into the airstream",
      "The float chamber holds a steady fuel level with a float and needle valve",
      "Fuel evaporation can freeze the carburettor even on a mild, humid day",
      "Carburettor heat melts the ice; mixture control leans the fuel with altitude",
    ],
    keyTerms: [
      { t: "Venturi", d: "A narrowed throat in the carburettor where fast air drops in pressure and draws fuel in." },
      { t: "Float chamber", d: "The reservoir in a carburettor that holds fuel at a steady level for the jets." },
      { t: "Carburettor icing", d: "Ice forming in the carburettor from evaporative and pressure cooling, choking the airflow." },
      { t: "Mixture control", d: "The cockpit control that leans or enriches the fuel-air mixture as altitude changes." },
    ],
    applications: [
      "A rough-running engine on a humid day is treated as carburettor icing until proved otherwise.",
      "Carburettor heat is applied early, because a badly iced carburettor may not clear in time.",
      "Leaning the mixture at altitude keeps the engine efficient and the plugs clean.",
    ],
  },
  "1.11": {
    overview:
      "The spark must arrive at exactly the right instant, on every cylinder, on every cycle — and it must do so with no help from the battery. This session looks at the spark plug and its heat range, the self-contained magneto that makes the spark, and the checks that keep both honest.",
    sections: [
      { h: "Spark plug construction and heat range", p: "A spark plug is a centre electrode inside a ceramic insulator, screwed into the cylinder head so its gap sits in the combustion chamber. When a high-voltage pulse arrives, a spark jumps the gap and lights the mixture. The heat range of a plug describes how fast it sheds heat into the head: a hot plug stays warm enough to burn off deposits, while a cold plug sheds heat fast enough to avoid becoming so hot that it lights the mixture early." },
      { h: "Magneto ignition system basics", p: "A magneto is a small generator that makes its own high-voltage spark with no battery at all. Inside it, a rotating magnet spins past a coil, and a set of breaker points interrupts the current at exactly the right moment, collapsing the magnetic field and producing a high-voltage pulse. That pulse travels through the distributor to the correct plug at the correct time. Because it needs no outside power, a magneto keeps sparking even if the aircraft's whole electrical system fails." },
      { h: "Plug fouling, gap setting and maintenance", p: "Spark plugs foul when lead from the fuel or carbon from rich running coats the insulator and lets the spark leak away instead of jumping the gap. The gap between the electrodes must be set to the book figure: too wide and the spark is weak, too narrow and it is small and cool. At service, plugs are removed, cleaned, checked for cracks and wear, gapped, and tested, and any plug that will not spark cleanly is replaced." },
      { h: "Two magnetos, two plugs — why dual ignition matters", p: "Aircraft piston engines carry two magnetos and two spark plugs in every cylinder, and both systems fire together on every cycle. The two flames spread from opposite sides of the chamber, so the mixture burns faster and more completely, giving more power and a cleaner burn. If one magneto fails, the other keeps the engine running, and the pilot checks this before take-off with a magneto drop check, watching the small rpm fall as each magneto is switched off in turn." },
    ],
    takeaways: [
      "The plug's gap sits in the chamber; a high-voltage pulse makes the spark",
      "Heat range sets how fast a plug sheds heat — hot stays clean, cold avoids pre-ignition",
      "A magneto generates its own spark with no battery",
      "Dual ignition burns the mixture faster and gives a backup if one magneto fails",
    ],
    keyTerms: [
      { t: "Spark plug heat range", d: "How fast a plug sheds heat to the head; hot plugs stay clean, cold plugs resist pre-ignition." },
      { t: "Magneto", d: "A self-contained generator that produces the high-voltage ignition spark without a battery." },
      { t: "Dual ignition", d: "Two magnetos and two plugs per cylinder, firing together for a faster burn and a backup." },
      { t: "Plug fouling", d: "Lead or carbon coating the plug insulator so the spark leaks away instead of jumping the gap." },
    ],
    applications: [
      "A magneto drop check before take-off proves both ignition systems are working.",
      "A plug that is too hot can light the mixture early; one that is too cold fouls and misfires.",
      "Magnetos keep sparking even if the aircraft's electrical system fails completely.",
    ],
  },
  "1.12": {
    overview:
      "How do you know, without taking the engine apart, whether its cylinders still seal properly? The differential compression check is the routine answer: regulated air is fed into each cylinder, and where it escapes tells you what is wrong. This session ends Unit I with the test and a revision of the whole unit.",
    sections: [
      { h: "Purpose of the compression check", p: "A compression check measures how well each cylinder holds pressure, which is a direct measure of the condition of its rings, valves and head gasket. It is a routine maintenance check, done at scheduled services and whenever an engine runs roughly, burns oil or loses power. A cylinder that cannot hold pressure cannot make full power, and a falling reading over several services warns that wear is progressing and overhaul is approaching." },
      { h: "Differential compression test procedure", p: "In the differential test, the piston is set to top dead centre on the compression stroke with both valves closed, and regulated air is fed into the cylinder through the spark plug hole. A gauge reads the supply pressure and a second gauge reads the pressure the cylinder actually holds. The reading is given as a fraction, such as 72 over 80, meaning the cylinder held 72 psi of an 80 psi supply. The tester then listens for where the leaking air escapes." },
      { h: "Interpreting readings and unit revision", p: "Air hissing from the exhaust points to a leaking exhaust valve, air from the intake to a leaking intake valve, and air from the breather to worn rings letting gas past the piston. A low reading on one cylinder with the others healthy usually means one faulty part; low readings everywhere mean general wear. Revising the unit: the crankcase and crankshaft carry the loads, the valves time the breathing, the Otto cycle sets the power, and oil, fuel and spark keep it running." },
      { h: "Unit I in one picture", p: "The whole unit is one machine: air and fuel are mixed in the carburettor, drawn in through the intake valve, squeezed by the piston, lit by the spark plug, and pushed out through the exhaust valve. The crankshaft turns that push into propeller rotation, the camshaft times the valves, the oil system protects every moving part, and the compression check proves the whole assembly still seals. If you can trace that story from the carburettor to the propeller, you are ready for Unit II and the jet engine." },
    ],
    takeaways: [
      "A compression check measures how well each cylinder holds pressure",
      "The differential test feeds regulated air in and reads what the cylinder holds",
      "A reading such as 72/80 means the cylinder held 72 psi of an 80 psi supply",
      "Where the air escapes — exhaust, intake or breather — points to the faulty part",
    ],
    keyTerms: [
      { t: "Differential compression test", d: "Feeding regulated air into a cylinder at top dead centre and comparing held pressure with supply pressure." },
      { t: "Blow-by", d: "Combustion gas leaking past worn piston rings into the crankcase." },
      { t: "Top dead centre (compression)", d: "The piston position, both valves closed, at which the compression test is done." },
      { t: "Valve leakage", d: "Gas escaping past a valve that does not seat properly, heard at the intake or exhaust." },
    ],
    applications: [
      "A hissing exhaust during a compression test points to a leaking exhaust valve.",
      "Air from the breather points to worn rings; a low reading everywhere means general wear.",
      "Falling compression readings over successive services warn that overhaul is approaching.",
    ],
  },
};

export const QUIZ_1 = {
  "1.1": [
    { q: "Which cylinder layout places its cylinders in a circle around the crankshaft for even air cooling?", options: ["Inline", "V", "Radial", "Opposed"], answer: 2,
      explain: "A radial engine arranges its cylinders in a circle around the crankshaft, so every cylinder meets the airflow and cools evenly." },
    { q: "A four-stroke engine fires once every…", options: ["Half a crankshaft revolution", "One crankshaft revolution", "Two crankshaft revolutions", "Four crankshaft revolutions"], answer: 2,
      explain: "The four strokes (intake, compression, power, exhaust) take two full crankshaft revolutions, so each cylinder fires once per two revolutions." },
    { q: "Compared with liquid cooling, air cooling is…", options: ["Heavier and more complex", "Simpler and lighter, but less even", "Impossible on aircraft", "Only used on jets"], answer: 1,
      explain: "Air cooling needs only finned cylinders and the slipstream, so it is simple and light, though cooling is less even than with a liquid system." },
  ],
  "1.2": [
    { q: "What is the job of the piston rings?", options: ["To drive the camshaft", "To seal combustion gas in and control oil on the cylinder wall", "To open the valves", "To pump the fuel"], answer: 1,
      explain: "The top rings seal the burning gas in the cylinder, and the lower rings scrape excess oil off the cylinder wall." },
    { q: "The gudgeon pin joins the piston to the…", options: ["Crankcase", "Connecting rod", "Camshaft", "Cylinder head"], answer: 1,
      explain: "The hollow steel gudgeon pin passes through the piston and joins it to the small end of the connecting rod." },
    { q: "In a radial engine, the other connecting rods attach to the…", options: ["Crankcase", "Master rod", "Camshaft", "Propeller flange"], answer: 1,
      explain: "One master rod drives the crank pin directly, while articulated rods link the other pistons to the master rod." },
  ],
  "1.3": [
    { q: "Which of these is a function of the crankcase?", options: ["To burn the fuel", "To house the crankshaft and camshaft and carry engine loads", "To open the valves", "To mix fuel and air"], answer: 1,
      explain: "The crankcase holds the crankshaft and camshaft in their bearings, carries every load the engine makes, and houses the oil system." },
    { q: "Why does the crankcase need a breather?", options: ["To let exhaust gas out", "To relieve pressure that builds up as the pistons move", "To cool the spark plugs", "To pump the fuel"], answer: 1,
      explain: "Piston movement changes the crankcase volume, so pressure builds and falls; the breather vents it without blowing oil out." },
    { q: "Most aircraft crankcases are made of aluminium alloy mainly because it is…", options: ["Cheaper than steel", "Light and sheds heat well", "Transparent", "Magnetic"], answer: 1,
      explain: "Cast aluminium alloy keeps the case light and helps it shed heat, while forging is used where extra strength is needed." },
  ],
  "1.4": [
    { q: "On a crankshaft, the crank pin is…", options: ["The journal that runs in the main bearings", "The offset journal driven by a connecting rod", "The propeller flange", "The cam drive gear"], answer: 1,
      explain: "Each crank pin is offset from the shaft axis and is pushed around by its connecting rod, turning piston push into rotation." },
    { q: "A six-throw crankshaft is used for an engine with…", options: ["One cylinder", "Two cylinders", "Four cylinders", "Six cylinders"], answer: 3,
      explain: "The number of throws matches the cylinder count, with each throw timed so the power strokes are spread evenly around the rotation." },
    { q: "Counterweights on a crankshaft are fitted to…", options: ["Increase the engine's weight", "Balance the spinning mass and reduce vibration", "Drive the camshaft", "Cool the bearings"], answer: 1,
      explain: "Counterweights sit opposite each crank pin to balance the spinning mass, and dampers absorb torsional vibration." },
  ],
  "1.5": [
    { q: "In the valve train, the cam lobe first lifts the…", options: ["Valve spring", "Tappet", "Spark plug", "Crank pin"], answer: 1,
      explain: "The cam lobe lifts the tappet, which pushes the push rod, which rocks the rocker arm, which presses the valve open." },
    { q: "The camshaft turns at what speed relative to the crankshaft?", options: ["The same speed", "Twice the speed", "Half the speed", "Four times the speed"], answer: 2,
      explain: "Each valve opens once per four-stroke cycle, which takes two crankshaft revolutions, so the camshaft runs at half crankshaft speed." },
    { q: "Why are valve springs often fitted in pairs?", options: ["To make the engine heavier", "So one broken spring still leaves the other to close the valve", "To increase the valve lift", "To cool the valve"], answer: 1,
      explain: "Paired springs give a backup: if one breaks, the other still snaps the valve shut and the engine keeps running safely." },
  ],
  "1.6": [
    { q: "The correct order of the four strokes is…", options: ["Power, exhaust, intake, compression", "Intake, compression, power, exhaust", "Compression, intake, exhaust, power", "Exhaust, power, compression, intake"], answer: 1,
      explain: "The piston draws the charge in, squeezes it, is pushed down by the burn, then pushes the burnt gas out — intake, compression, power, exhaust." },
    { q: "IVO stands for…", options: ["Intake valve opening", "Internal valve operation", "Ignition valve order", "Inlet vacuum opening"], answer: 0,
      explain: "IVO is the crank angle at which the intake valve starts to open, one of the four events marked on the valve timing diagram." },
    { q: "Valve overlap is the period when…", options: ["Both valves are closed", "Intake and exhaust valves are open together", "The piston is stationary", "The spark fires"], answer: 1,
      explain: "Near top dead centre both valves are open together, letting the outgoing exhaust help pull the fresh charge into the cylinder." },
  ],
  "1.7": [
    { q: "The ideal Otto cycle adds heat at constant…", options: ["Pressure", "Volume", "Temperature", "Entropy"], answer: 1,
      explain: "In the Otto cycle the near-instant burn is modelled as heat addition at constant volume, unlike the gas turbine's constant-pressure burn." },
    { q: "On a P-V diagram of the Otto cycle, the net work of one cycle is…", options: ["The area inside the loop", "The length of the compression curve", "The highest pressure reached", "The volume at top dead centre"], answer: 0,
      explain: "The area enclosed by the cycle loop on a pressure-volume diagram is the net work done in one cycle." },
    { q: "For an ideal Otto cycle with compression ratio 8 and gamma 1.4, the thermal efficiency is about…", options: ["35%", "45%", "56.5%", "75%"], answer: 2,
      explain: "Efficiency = 1 − 8^(1−1.4) = 1 − 1/2.297 = 0.565, or about 56.5%." },
  ],
  "1.8": [
    { q: "Brake power differs from indicated power because…", options: ["Friction takes a share before the power reaches the shaft", "The fuel is different", "The engine runs faster", "The valves open late"], answer: 0,
      explain: "Indicated power is what the gas makes in the cylinders; friction in bearings, rings and accessories takes a share, leaving the lower brake power at the shaft." },
    { q: "Mean effective pressure is useful because it…", options: ["Measures the highest pressure in the cylinder", "Lets engines of different sizes be compared fairly", "Sets the spark timing", "Controls the oil pressure"], answer: 1,
      explain: "MEP is the steady average pressure that would give the same power as the real varying pressure, so it compares engines of very different sizes on one scale." },
    { q: "A four-cylinder, four-stroke engine with 7.43 litres swept volume, 9 bar indicated MEP and 2,400 rpm makes about how much indicated power?", options: ["34 kW", "134 kW", "334 kW", "13 kW"], answer: 1,
      explain: "IP = 9 bar × 0.00743 m³ × 20 power strokes per second per cylinder × 4 cylinders ≈ 133.8 kW." },
  ],
  "1.9": [
    { q: "Which of these is NOT a job of engine oil?", options: ["Lubricating moving parts", "Cooling pistons and bearings", "Sealing the rings to the cylinder wall", "Lighting the fuel-air mixture"], answer: 3,
      explain: "Oil lubricates, cools, seals and cleans — but the mixture is lit by the spark plug, not by the oil." },
    { q: "A dry sump system is needed when an aircraft…", options: ["Flies inverted or aerobatic", "Flies only in hot weather", "Has a jet engine", "Never leaves the ground"], answer: 0,
      explain: "In a dry sump, scavenge pumps move oil to a separate tank, so the pump never sucks air when the aircraft flies inverted or aerobatic." },
    { q: "If the oil filter blocks, the bypass valve…", options: ["Stops the engine", "Lets oil flow around the filter so bearings still get oil", "Increases the oil pressure", "Opens the fuel valve"], answer: 1,
      explain: "The bypass valve lets oil flow past a blocked filter, because unfiltered oil is far safer for bearings than no oil at all." },
  ],
  "1.10": [
    { q: "In a carburettor, the Venturi throat…", options: ["Slows the air and raises its pressure", "Speeds the air up and drops its pressure, sucking fuel in", "Heats the fuel", "Filters the air"], answer: 1,
      explain: "Air forced through the narrow Venturi throat speeds up and its pressure falls, so the pressure difference sucks fuel out of the jet." },
    { q: "The float chamber in a carburettor holds…", options: ["A steady fuel level, controlled by a float and needle valve", "The engine oil", "Compressed air", "The spark plugs"], answer: 0,
      explain: "The float and needle valve keep the fuel level in the chamber steady, like a cistern, so the jets always have the same fuel head." },
    { q: "Carburettor icing can form…", options: ["Only in freezing weather", "Even on a mild, humid day", "Only at high altitude", "Only when the engine is stopped"], answer: 1,
      explain: "Fuel evaporation and the Venturi pressure drop cool the air enough for ice to form on the throttle and Venturi walls even on a mild, humid day." },
  ],
  "1.11": [
    { q: "A magneto can keep producing sparks even if…", options: ["The engine stops", "The aircraft's whole electrical system fails", "The fuel runs out", "The propeller stops"], answer: 1,
      explain: "A magneto is a self-contained generator that makes its own high-voltage spark, so it needs no battery or outside power." },
    { q: "A 'hot' spark plug is one that…", options: ["Runs at a high voltage", "Sheds heat slowly and stays warm enough to burn off deposits", "Is painted red", "Fires twice per cycle"], answer: 1,
      explain: "Heat range describes how fast a plug sheds heat: a hot plug stays warm enough to stay clean, while a cold plug sheds heat fast to avoid pre-ignition." },
    { q: "Dual ignition is fitted mainly because it…", options: ["Doubles the fuel flow", "Burns the mixture faster and gives a backup if one magneto fails", "Makes the engine quieter", "Cools the cylinders"], answer: 1,
      explain: "Two plugs firing together from opposite sides burn the mixture faster and more completely, and one magneto alone can keep the engine running." },
  ],
  "1.12": [
    { q: "In a differential compression test, a reading of 72/80 means…", options: ["The cylinder held 72 psi of an 80 psi supply", "The engine has 72 cylinders", "The test took 72 seconds", "The oil pressure is 72 psi"], answer: 0,
      explain: "The first number is the pressure the cylinder held and the second is the regulated supply pressure, so 72/80 means the cylinder held 72 psi of 80 psi." },
    { q: "During a compression test, air hissing from the exhaust pipe points to…", options: ["Worn piston rings", "A leaking exhaust valve", "A blocked breather", "A cracked crankcase"], answer: 1,
      explain: "Air escaping through the exhaust means it is leaking past the exhaust valve; air from the breather would point to the rings instead." },
    { q: "A compression check is done at top dead centre on the compression stroke because…", options: ["The piston is moving fastest then", "Both valves are closed and the cylinder is sealed", "The spark plug is hottest then", "The oil pressure is highest then"], answer: 1,
      explain: "At top dead centre on the compression stroke both valves are closed, so the cylinder should seal and hold the test air." },
  ],
};

export const EXTRA_1 = {
  "1.1": {
    myth: { claim: "Piston engines are obsolete — jets replaced them completely.",
      truth: "Jets replaced piston engines on airliners, but piston engines still power most light aircraft, trainers and sport aircraft. For short flights at low speed, a simple, cheap, air-cooled piston engine is still the best answer, which is why new training aircraft are built with them today." },
    deepDives: [
      { t: "Why the radial ruled the 1930s and 1940s", p: "The radial won its era because every cylinder faced the airflow and cooled evenly, and because a radial is short and stiff, so it could take the enormous power of the big wartime engines without a long, whippy crankshaft. Its price was a big round frontal area, which cost drag — acceptable on a bomber, fatal on a sleek fighter, which is why the fastest fighters of the era kept inline and V engines." },
      { t: "Why the flat engine won the trainer", p: "The opposed, or flat, engine puts its cylinders low and wide, giving a low nose, good forward visibility and smooth balance with no rocking couple. That made it the natural choice for the light training aircraft that followed the war, and the layout has stayed because it is also easy to cool, easy to reach for maintenance, and cheap to build." },
    ],
  },
  "1.6": {
    myth: { claim: "Valves open exactly at top and bottom dead centre.",
      truth: "They do not — and they should not. The intake valve opens before top dead centre and closes after bottom dead centre, and the exhaust valve does the same, because the gas needs time to start and stop moving. Opening exactly at dead centre would starve the cylinder, especially at speed." },
    deepDives: [
      { t: "Overlap is a bargain with the exhaust", p: "Valve overlap works because the exhaust gas leaving the cylinder is still moving fast, and its momentum pulls a low-pressure wake behind it. That wake helps draw the fresh charge in through the still-open intake valve. It is a free supercharging effect — but only while the engine is turning fast enough for the exhaust to have real momentum, which is why heavy overlap makes an engine idle roughly." },
    ],
  },
  "1.7": {
    myth: { claim: "Raising the compression ratio always makes an engine better.",
      truth: "It raises ideal efficiency, but only up to the point where the mixture starts to knock — burning explosively instead of smoothly — and where temperatures rise beyond what the pistons and valves can survive. That is why high-compression engines need high-octane fuel, and why the ratio is a design limit, not a free win." },
    deepDives: [
      { t: "Why efficiency depends on so little", p: "The ideal Otto efficiency formula, 1 minus r to the power (1 minus gamma), is striking because it mentions only the compression ratio and the gas properties — not the size of the engine, the fuel, or the speed. That is because the cycle's heat addition and rejection both scale with the same temperature ratios, so everything else cancels out. Real engines are messier, but the formula still sets the ceiling every real engine works under." },
      { t: "The 56.5% ceiling is not the fuel bill", p: "The worked example's 56.5% is the ideal figure for a perfect cycle at r = 8. A real engine loses heat to the walls, burns its fuel over time rather than instantly, and pays pumping and friction costs, so a real aircraft piston engine delivers roughly half of that ideal figure as useful power. The gap between the two numbers is the whole story of session 1.8." },
    ],
  },
  "1.8": {
    myth: { claim: "A bigger engine always makes more power per litre than a smaller one.",
      truth: "Not necessarily — power per litre depends on mean effective pressure and speed, not size. A small engine running at high MEP and high rpm can out-produce a large, lazy engine litre for litre. That is exactly why MEP, not swept volume, is the fair way to compare engines." },
    deepDives: [
      { t: "Why MEP is the fair comparison", p: "Swept volume tells you how big an engine is; MEP tells you how hard it works. Two engines with the same MEP and the same speed make the same power per litre, whatever their size, because MEP already folds in how effectively each cylinder turns pressure into work. Engineers therefore quote MEP when they want to know whether an engine is genuinely well designed, rather than merely large." },
    ],
  },
  "1.10": {
    myth: { claim: "Carburettor icing only happens in freezing weather.",
      truth: "It can happen on a mild, humid day, well above freezing. The fuel evaporating in the Venturi and the pressure drop in the throat can cool the air by tens of degrees, so ice forms inside the carburettor while the outside air feels warm. That is why icing is a fair-weather hazard, not just a winter one." },
    deepDives: [
      { t: "Two coolings add up", p: "Carburettor icing is the sum of two cooling effects: the Venturi pressure drop cools the air as it speeds up, and the fuel evaporating into that air absorbs still more heat. Either alone might not freeze anything, but together they can drop the temperature inside the carburettor far below the outside air temperature, so moisture in the air freezes onto the throttle plate and the Venturi walls." },
    ],
    caseStudy: {
      title: "The quiet power loss on a humid day", tag: "Maintenance and operations",
      context: "A light training aircraft on a routine flight in warm, humid air begins to lose power gradually, and the engine runs rough, with no warning light and no obvious fault.",
      challenge: "The power loss is slow and quiet, so it is easy to mistake for a fuel or ignition problem, and the engine may keep running just well enough to delay action until the loss becomes serious.",
      approach: "The pilot applies carburettor heat early, routes warm air into the carburettor, and watches for the brief further rpm drop as the ice melts, followed by a recovery as the airflow clears.",
      finding: "The power returns as the ice melts, confirming that the Venturi had been icing up in the humid air despite the mild outside temperature.",
      outcome: "The lesson is procedural, not mechanical: on a humid day, carburettor heat is applied at the first sign of roughness, and suspected icing is treated as icing until proved otherwise.",
    },
  },
  "1.11": {
    myth: { claim: "The magneto needs the battery to make a spark.",
      truth: "It does not. A magneto is a self-contained generator: a spinning magnet and a coil make the high-voltage pulse entirely on their own. That independence is the point — the ignition keeps working even if the aircraft's electrical system fails completely." },
    deepDives: [
      { t: "Why two sparks burn better than one", p: "With one plug, the flame must cross the whole combustion chamber from a single point, which takes time. With two plugs on opposite sides, two flame fronts meet in the middle, so the burn finishes sooner, the pressure rises closer to top dead centre where it does the most work, and the mixture burns more completely. Dual ignition is therefore a performance gain as well as a safety backup." },
    ],
  },
  "1.12": {
    myth: { claim: "A low compression reading always means worn piston rings.",
      truth: "Not always — and usually not. A low reading on one cylinder most often means a leaking valve, and the test itself tells you which: air hissing from the exhaust means the exhaust valve, air from the intake means the intake valve, and only air from the breather points to the rings." },
    deepDives: [
      { t: "Listening is the real test", p: "The numbers from a differential compression test matter, but the listening matters more. The gauge says how much is leaking; your ears say where it is going. A tester who only writes down the numbers and never listens for the leak path has thrown away the most useful half of the test — the part that says which component to fix." },
    ],
    caseStudy: {
      title: "The valve the numbers caught early", tag: "Maintenance",
      context: "During a scheduled service, one cylinder on a training aircraft shows a falling compression reading over successive checks, while the others stay steady and the engine still runs acceptably.",
      challenge: "The engine feels normal in flight, so there is a temptation to leave the low cylinder alone — but a leaking valve only gets worse, and a burnt valve can fail without further warning.",
      approach: "The differential test is repeated, the tester listens at the exhaust and hears the leak, and the cylinder is opened to inspect the exhaust valve and its seat.",
      finding: "The exhaust valve is found to be seating poorly and starting to burn, a fault that would have grown into a serious power loss or a valve failure if left in service.",
      outcome: "The valve is replaced at a planned service instead of failing in flight — the routine compression check doing exactly the job it exists for: catching wear while it is still cheap and safe to fix.",
    },
  },
};

// Videos: no YouTube ID from lib/gtem/videos.js genuinely fits a piston-engine
// session, so all 12 were found by searching YouTube for the session topic and
// verified by opening the watch page (title/channel checked). `start` deep-links
// into a long video: 1.3's crankcase section starts at 17:01, 1.12's compression
// tests at 2:03:23.
export const VIDEOS_1 = {
  "1.1": [{ id: "4vBPlcquAD8", title: "WWII PISTON AIRCRAFT ENGINE TYPES, MECHANISM & OILING SYSTEMS TRAINING FILM 59294" }],
  "1.2": [{ id: "w9SoI3e42hs", title: "How an Aircraft Piston Engine Works (3D X-Ray Animation)" }],
  "1.3": [{ id: "5s8RPvBreAQ", title: "Aircraft Engine Basics: Thrust, Fuel Economy, and Reliability", start: 1021 }],
  "1.4": [{ id: "-6nDgyZ0h2c", title: "Crankshaft Counterweights and Engine Balance" }],
  "1.5": [{ id: "7_AdfS7Rllw", title: "Only Video You'll Ever Need to Know how 4 Stroke Engine Valving & Timing Works." }],
  "1.6": [{ id: "euwSpKV6O4I", title: "Valve Timing Diagram of 4 Stroke Diesel Engine [CI engine] Actual Port Timing [Animation Video]" }],
  "1.7": [{ id: "5qZ_LjJPL_I", title: "The Otto Cycle: Efficiency of a Gasoline Engine" }],
  "1.8": [{ id: "PoLNN0PmVNs", title: "Otto Cycle Best Explanation Ever" }],
  "1.9": [{ id: "kCqRfwbRnE8", title: "WET SUMP Vs DRY SUMP, which is best and why" }],
  "1.10": [{ id: "V9QVHN2WDrc", title: "Motorcycle Carburetor Working Principle and Animation" }],
  "1.11": [{ id: "sSRI0BLckGg", title: "How Aircraft Magnetos Work: Inside Look at Magneto Components & Function" }],
  "1.12": [{ id: "i3cMsN27WZs", title: "Reciprocating Engine Overhaul: Inspection and Repair Procedures", start: 7403 }],
};
