// Aerospace Propulsion — Unit II · Jet Engine – Inlets (sessions 2.1–2.12).
// Deep per-session lessons, quizzes, extras and videos.
// Topic source: lesson plan 24DBAR41, Unit II (12 topics, 12 hours).
// Topics are taken only from the lesson plan's Unit II; no topics
// from outside the lesson plan are added.
// Video IDs are reused only from lib/gtem/videos.js, with their exact titles.

export const DETAIL_2 = {
  "2.1": {
    overview:
      "Every jet engine is the same simple idea made into metal: take in air, squeeze it, burn fuel in it, and throw the hot gas out the back fast — and the push-back from that gas is thrust. This session sets up the whole unit: Newton's laws as the reason thrust exists, the Brayton cycle as the thermodynamic pattern every gas turbine follows, and the five sections of the engine in the order the air meets them.",
    sections: [
      { h: "Jet propulsion and Newton's laws", p: "A jet engine is Newton's third law turned into hardware: it throws air backwards, and the equal and opposite reaction pushes the aircraft forwards. The first law says air keeps moving until a force acts on it; the second law — force equals the rate of change of momentum — says the push grows with the mass of air per second and the change in its speed. The engine pushes against nothing behind it; it carries its own reaction mass in the air it swallows." },
      { h: "The Brayton cycle as the basis", p: "The Brayton cycle is the four-step pattern every gas turbine follows: compress the air, add heat by burning fuel at roughly constant pressure, expand the hot gas through the turbine, and exhaust it through the nozzle. On a temperature-entropy diagram the cycle is a loop, and the area inside it represents the useful work the engine can deliver. Because combustion happens at nearly constant pressure, the flow never stops — unlike a piston engine, which works in separate gulps." },
      { h: "The five sections of the engine", p: "Air enters through the inlet, which slows it and raises its pressure; the compressor squeezes it further, raising pressure and temperature; the combustor burns fuel in it, adding a large amount of heat; the turbine extracts energy from the hot, high-pressure gas to drive the compressor and fan; and the nozzle accelerates the remaining gas to a high-speed jet. Each section does one clear job, and the air's pressure, temperature and velocity change in a predictable way at each step." },
      { h: "Putting it together", p: "Follow one parcel of air: it arrives at flight speed, is slowed and slightly pressurised in the inlet, squeezed hard in the compressor, heated enormously in the combustor, expanded through the turbine — giving up just enough energy to keep the compressor turning — and finally blasted out of the nozzle. The difference between the speed it entered with and the speed it leaves with, multiplied by how much air passes per second, is the thrust. Every later session in this unit unpacks one piece of this journey." },
    ],
    takeaways: [
      "Thrust is Newton's third law: accelerate air aft, get pushed forward",
      "The Brayton cycle — compress, burn at constant pressure, expand — is the gas turbine's pattern",
      "Inlet, compressor, combustor, turbine, nozzle — in that order",
      "The turbine drives the compressor; the surplus energy becomes the jet",
    ],
    keyTerms: [
      { t: "Brayton cycle", d: "The gas turbine's thermodynamic cycle: compression, constant-pressure heat addition, expansion and exhaust." },
      { t: "Momentum thrust", d: "Thrust from changing the air's momentum — mass flow rate times the change in velocity." },
      { t: "Gas generator", d: "The core of the engine — compressor, combustor and turbine — that produces the hot, high-energy gas." },
      { t: "Working fluid", d: "The air passing through the engine, whose pressure, temperature and velocity carry the engine's energy." },
    ],
    applications: [
      "Every jet airliner you board is a flying Brayton cycle — the same five sections in every engine under the wing.",
      "A turboprop's core is the same gas generator, with a power turbine added to drive the propeller.",
      "Auxiliary power units (APUs) on airliners are small gas turbines that supply bleed air and electricity on the ground.",
    ],
  },
  "2.2": {
    overview:
      "Thrust is not a mystery number on a data sheet — it comes from a simple equation you can derive from momentum, and you can work it out with a pocket calculator. This session derives net thrust as momentum thrust plus pressure thrust, separates gross thrust from net thrust and ram drag, and finishes with worked numbers you can reproduce in the exam.",
    sections: [
      { h: "Derivation of net thrust", p: "Start with momentum: air enters carrying momentum equal to mass flow times inlet velocity, and leaves carrying mass flow times jet velocity. The change in momentum per second is mass flow times the velocity difference, and by Newton's second law that change is a force — the momentum thrust. If the exhaust pressure differs from the surrounding air pressure, a second term appears: pressure thrust, equal to the pressure difference times the nozzle exit area. Add the two terms and you have net thrust." },
      { h: "Gross thrust vs net thrust, ram drag", p: "Gross thrust is everything the exhaust stream produces: mass flow times jet velocity, plus any pressure thrust. But the engine first had to swallow air that was already moving fast towards it, and that incoming momentum is a cost — ram drag, equal to mass flow times inlet velocity. Net thrust is gross thrust minus ram drag. On the ground, inlet velocity is near zero, so net thrust is almost equal to gross thrust; in flight, ram drag takes a growing bite out of it." },
      { h: "Worked example: momentum and pressure thrust", p: "Take an engine with air mass flow 50 kg/s, jet velocity 600 m/s and inlet velocity 250 m/s. Gross momentum thrust is 50 × 600 = 30,000 N. Ram drag is 50 × 250 = 12,500 N. Net momentum thrust is therefore 30,000 − 12,500 = 17,500 N. Now add pressure thrust: with exit pressure 120,000 Pa, ambient pressure 101,325 Pa and exit area 0.4 m², it is (120,000 − 101,325) × 0.4 = 7,470 N, giving a total net thrust of 24,970 N." },
      { h: "Reading the equation like an engineer", p: "The equation tells you the only two ways to make more thrust: pass more air per second, or increase the velocity change across the engine. The pressure term matters only when the nozzle exit pressure differs from ambient, which happens when the nozzle is choked or not matched to the altitude. Fuel mass flow is usually left out of basic problems because it is only a few percent of the air mass flow — but in an exam, always state that assumption rather than hiding it." },
    ],
    takeaways: [
      "Net thrust = mass flow × (jet velocity − inlet velocity) + pressure thrust",
      "Gross thrust is what the nozzle makes; ram drag is what the incoming air costs",
      "On the ground, inlet velocity is near zero, so net thrust is almost gross thrust",
      "Pressure thrust appears only when exit pressure differs from ambient",
    ],
    keyTerms: [
      { t: "Net thrust", d: "Gross thrust minus ram drag: the useful push the aircraft actually feels." },
      { t: "Ram drag", d: "The momentum cost of taking fast-moving air on board: mass flow times inlet velocity." },
      { t: "Gross thrust", d: "The total forward push from the exhaust stream, before subtracting ram drag." },
      { t: "Pressure thrust", d: "Extra thrust from exhaust pressure above ambient, acting over the nozzle exit area." },
    ],
    applications: [
      "Test-stand ratings quote static (gross) thrust; in-flight net thrust is lower because of ram drag.",
      "Take-off performance charts use net thrust at each speed — that is why thrust seems to fall as the aircraft accelerates.",
      "A choked nozzle at full power adds pressure thrust on top of momentum thrust.",
    ],
  },
  "2.3": {
    overview:
      "Thrust alone does not tell you whether an engine is good — a huge engine can be wasteful and a small one brilliant. This session defines the three efficiencies, specific thrust and TSFC, and thrust power, then works them through with the same engine numbers as session 2.2 so you can see how the figures fit together.",
    sections: [
      { h: "Propulsive, thermal and overall efficiency", p: "Thermal efficiency measures how well the core turns the fuel's heat into mechanical and kinetic energy — it rises with pressure ratio and turbine inlet temperature. Propulsive efficiency measures how well the jet's kinetic energy becomes useful thrust power — it is highest when the jet is only slightly faster than the aircraft. Overall efficiency is the product of the two, so a brilliant core matched to a wasteful jet still gives a mediocre overall figure. Both must be high, and they pull the design in different directions." },
      { h: "Specific thrust and TSFC", p: "Specific thrust is net thrust divided by air mass flow, and it is numerically equal to the velocity change across the engine — a compact way to say how hard each kilogram of air is working. TSFC, thrust specific fuel consumption, is fuel flow divided by net thrust, usually quoted in kilograms of fuel per newton of thrust per hour; lower is better. Unlike raw thrust, TSFC lets you compare a small engine and a large one fairly, because it normalises fuel burn against useful output." },
      { h: "Worked example: rating one engine", p: "Use the session 2.2 engine: mass flow 50 kg/s, jet 600 m/s, inlet 250 m/s, net thrust 17,500 N. Specific thrust is 17,500 ÷ 50 = 350 N per kg/s. Thrust power is 17,500 × 250 = 4,375,000 W, or 4,375 kW. Propulsive efficiency is 2 × 250 ÷ (250 + 600) = 58.8%. With fuel flow 0.8 kg/s (2,880 kg/h), TSFC is 2,880 ÷ 17,500 = 0.165 kg/N/h. With a thermal efficiency of 40%, overall efficiency is 0.40 × 0.588 = 23.5%." },
      { h: "Using the numbers to judge an engine", p: "A good engine is not the one with the biggest thrust number, but the one that delivers its thrust with the least fuel and the least noise. Raising bypass ratio lifts propulsive efficiency, which is why airliners use big fans; raising pressure ratio and turbine temperature lifts thermal efficiency, which is why cores keep getting hotter. Watch the units in exam problems: TSFC is fuel per unit thrust, while the specific fuel consumption of a propeller engine is fuel per unit power — mixing them up is a classic error." },
    ],
    takeaways: [
      "Overall efficiency = thermal efficiency × propulsive efficiency",
      "Specific thrust = thrust ÷ mass flow = the velocity change across the engine",
      "TSFC is fuel burned per unit thrust per hour — lower means more economical",
      "Thrust power = thrust × flight speed; a static engine does no propulsive work",
    ],
    keyTerms: [
      { t: "Propulsive efficiency", d: "The fraction of the jet's kinetic energy that becomes useful thrust power." },
      { t: "Thermal efficiency", d: "The fraction of the fuel's heat that becomes mechanical or kinetic energy." },
      { t: "Specific thrust", d: "Thrust per unit mass flow of air, in N per kg/s — equal to the velocity change." },
      { t: "TSFC", d: "Thrust specific fuel consumption: fuel flow divided by net thrust, usually kg/N/h." },
    ],
    applications: [
      "Airlines compare engines by TSFC — a lower TSFC means less fuel per flight for the same thrust.",
      "High-bypass fans win on propulsive efficiency, which is why airliners use them for cruise.",
      "Thrust power explains why a jet's useful power grows with speed even at constant thrust.",
    ],
  },
  "2.4": {
    overview:
      "The same engine makes different thrust on different days — a cold morning at sea level, a hot afternoon at a high-altitude airport, standing still or at cruise speed. This session takes the three big levers in turn: how much air the engine swallows, the altitude and weather it flies in, and how fast it is flying and turning.",
    sections: [
      { h: "Mass flow rate of air", p: "Thrust is mass flow times velocity change, so the first lever on every engine is simply how much air it swallows per second. A bigger fan or inlet, a higher rotational speed and denser air all raise mass flow, and with it thrust. This is why engines are sized by mass flow as much as by thrust: the air you can move sets the ceiling on the push you can make, and no amount of clever nozzle work can create thrust from air the engine never took in." },
      { h: "Altitude and ambient conditions", p: "Air gets thinner with altitude, so mass flow falls and thrust falls with it — roughly in step with density. Temperature matters just as much: hot air is less dense than cold air at the same pressure, so a hot day starves the engine exactly like a high altitude does. The worst combination is a high-altitude airport on a hot afternoon, when density is low on both counts and take-off thrust can be far below the sea-level figure. Cold, dense air is the engine's best friend." },
      { h: "Flight speed and engine RPM", p: "Speed cuts both ways. Faster flight raises ram drag, which subtracts from gross thrust, but it also raises ram pressure recovery at the inlet, which helps the compressor. For a turbojet the drag usually wins, so net thrust generally falls as speed rises. Engine RPM is the pilot's direct lever: higher RPM drives the compressor harder, raising mass flow and pressure ratio and therefore thrust — up to the temperature and speed limits that protect the engine from damage." },
      { h: "Putting the levers together", p: "Now the whole picture makes sense: at take-off the aircraft is slow, the air is dense and the engine is at maximum RPM, so thrust is at its highest. At cruise the air is thin, the speed is high and the engine is throttled back, so thrust is a fraction of the take-off figure — and that is normal, because cruise needs far less thrust than take-off. Engineers and pilots never use one thrust number; they use charts of thrust against speed, altitude and temperature." },
    ],
    takeaways: [
      "Thrust rises with mass flow — more air per second, more push",
      "Thrust falls with altitude and with rising ambient temperature",
      "Flight speed raises ram drag, so net thrust generally falls as speed rises",
      "Higher RPM raises mass flow and pressure ratio — and thrust, up to the limits",
    ],
    keyTerms: [
      { t: "Mass flow rate", d: "Kilograms of air passing through the engine per second." },
      { t: "Density altitude", d: "The altitude the air feels like once temperature is accounted for; high density altitude means thin air." },
      { t: "Ram drag", d: "The thrust lost to the momentum of the air the engine must swallow at speed." },
      { t: "Hot and high", d: "A high-altitude airport on a hot day — the worst combination for take-off thrust." },
    ],
    applications: [
      "Aircraft departing high-altitude airports on hot days need longer runways because thrust is reduced.",
      "Winter take-offs feel more powerful: cold, dense air raises mass flow and thrust.",
      "Cruise thrust is a fraction of take-off thrust — the engine is throttled back in thin air at speed.",
    ],
  },
  "2.5": {
    overview:
      "Session 2.4 named the levers; this session opens them up. Compressor pressure ratio, exhaust velocity and turbine inlet temperature each push thrust in a different direction — and ambient temperature pushes back. The exam loves asking which way each one moves thrust, and why.",
    sections: [
      { h: "Effect of compressor pressure ratio", p: "A higher compressor pressure ratio squeezes the air harder before combustion, which enlarges the Brayton cycle's useful work and lifts both thermal efficiency and thrust. But the gain is not free: delivery temperature climbs with pressure ratio, and the compressor and combustor materials set a ceiling. Push the ratio too far and the extra work is eaten by the hotter, heavier compressor — so designers pick the ratio that balances efficiency against temperature, weight and cost." },
      { h: "Effect of exhaust velocity", p: "A faster exhaust jet means a bigger velocity change across the engine, and therefore more momentum thrust — that part is simple. The catch is that the kinetic energy left behind in the jet grows with the square of jet velocity, so a very fast jet throws away a large share of the fuel's energy as wasted motion. This is the propulsive-efficiency penalty: the same thrust from a slower, larger mass of air is far cheaper in fuel, which is exactly why airliner engines grew fans." },
      { h: "Effect of turbine inlet and ambient temperature", p: "Raising turbine inlet temperature puts more energy into every kilogram of gas, so the turbine can extract more work and the nozzle can produce more thrust — and thermal efficiency rises too. The limit is the turbine blades themselves, which live in gas hotter than their own melting point and survive only with cooling and advanced materials. Ambient temperature works the other way: hotter outside air is less dense, so mass flow falls and thrust falls with it, even though the engine itself is unchanged." },
      { h: "Reading the three effects together", p: "Good engine design is a compromise between these three effects: a hot, high-pressure core for thermal efficiency, and a slow, large-mass jet for propulsive efficiency. That combination is precisely the high-bypass turbofan — a fierce little core doing the thermodynamic work, wrapped in a big, gentle fan doing the pushing. When an exam asks about any one variable, answer with its direction and its limit: every gain in this session comes with a cost." },
    ],
    takeaways: [
      "Higher compressor pressure ratio raises thrust and thermal efficiency, up to material limits",
      "A faster exhaust raises thrust but wastes more kinetic energy — propulsive efficiency falls",
      "Hotter turbine inlet temperature helps; hotter ambient air hurts",
      "Good design balances all three: hot, high-pressure core, slow, large-mass jet",
    ],
    keyTerms: [
      { t: "Compressor pressure ratio", d: "Delivery pressure divided by inlet pressure; the core's main design lever." },
      { t: "Turbine inlet temperature (TET)", d: "Gas temperature at turbine entry — the hottest, most limiting temperature in the engine." },
      { t: "Exhaust velocity", d: "Jet velocity at the nozzle exit; sets momentum thrust and wasted kinetic energy." },
      { t: "Ambient temperature", d: "The outside air temperature; hotter air is less dense and feeds the engine less mass flow." },
    ],
    applications: [
      "Modern engines chase ever-higher pressure ratios and turbine temperatures for efficiency — limited by blade cooling.",
      "High-bypass fans keep jet velocity low at cruise, saving fuel despite lower peak thrust.",
      "Summer operations derate take-off weight because hot ambient air cuts thrust.",
    ],
  },
  "2.6": {
    overview:
      "The original jet engine, and still the simplest to understand: one straight line from intake to nozzle, all the air through the core, all the thrust from one fast jet. This session covers its construction and working, where it shines and where it fails, and the single-spool and twin-spool layouts.",
    sections: [
      { h: "Construction and working", p: "A turbojet is a single straight duct: intake, compressor, combustor, turbine and nozzle in one line. All the air passes through the core, the turbine extracts just enough energy to drive the compressor, and the remaining energy leaves as a single high-velocity jet. There is no fan and no bypass stream, so every kilogram of air is heated, expanded and thrown out the back at high speed — simple, compact and easy to follow, which is why it is the first jet engine students meet." },
      { h: "Advantages, limitations and applications", p: "The turbojet's strengths are simplicity, light weight, small frontal area and excellent performance at high speed and high altitude, where a fast jet is finally efficient. Its weakness is the mirror image: at subsonic cruise it is loud and thirsty, because making thrust from a small mass of very fast gas wastes kinetic energy and makes a great deal of noise. It survives today mainly where speed matters more than economy — in missiles, some military aircraft and high-speed research roles — while airliners moved on to the turbofan." },
      { h: "Single-spool vs twin-spool turbojet", p: "In a single-spool turbojet, one shaft links every compressor stage to every turbine stage, so the whole rotating assembly turns at one speed — simple, but the front and rear stages cannot each run at their best speed, and the stable operating range is narrow. A twin-spool engine splits the compressor into low-pressure and high-pressure groups on two concentric shafts turning at different speeds, so each group works near its optimum, the stable range widens, and the engine accelerates faster — at the cost of extra bearings, shafts and complexity." },
      { h: "Why the turbojet faded from airliners", p: "The turbojet did not fail; it was out-competed at the job airliners actually do, which is efficient subsonic cruise. A fan does the same pushing with a large mass of air moving slowly, and the fuel and noise savings were so large that pure turbojets disappeared from commercial service. Remember this pattern: an engine is judged not by its maximum thrust, but by how efficiently it delivers thrust at the speed its aircraft actually flies." },
    ],
    takeaways: [
      "Turbojet: all air through the core, thrust from one fast jet",
      "Simple and fast, but loud and thirsty at subsonic cruise",
      "Twin-spool layouts let each compressor group run near its best speed",
      "Pure turbojets survive where speed matters more than fuel economy",
    ],
    keyTerms: [
      { t: "Single-spool", d: "One shaft linking all compressor and turbine stages, turning at one speed." },
      { t: "Twin-spool", d: "Two concentric shafts (LP and HP) letting compressor groups run at different speeds." },
      { t: "Core flow", d: "Air passing through the compressor, combustor and turbine — all of it, in a turbojet." },
      { t: "Residual thrust", d: "The thrust left in the exhaust after the turbine has taken its share of energy." },
    ],
    applications: [
      "Early jet airliners flew on pure turbojets before the turbofan took over.",
      "Many cruise missiles use small turbojets — simple, compact and fast.",
      "Military trainers and some fighters still use turbojet-derived low-bypass engines.",
    ],
  },
  "2.7": {
    overview:
      "Bolt a propeller onto a gas turbine and you get the most fuel-efficient way to fly slowly. This session covers the turboprop's construction, the reduction gearbox that makes it possible, the free-turbine and fixed-shaft arrangements, and the speeds and missions where it beats every jet.",
    sections: [
      { h: "Construction, reduction gearbox and propeller", p: "A turboprop is a gas-generator core with a power turbine added behind it, driving a propeller through a reduction gearbox. The turbine extracts almost all the gas energy as shaft power, and the exhaust jet contributes only a small fraction of the thrust — the propeller does the real work of moving air. The gearbox is essential: a turbine shaft spins at tens of thousands of revolutions per minute, while a propeller is efficient at roughly one or two thousand, so the gears trade speed for torque." },
      { h: "Free turbine vs fixed shaft arrangement", p: "In a fixed-shaft turboprop, the power turbine is mechanically tied to the gas generator, so propeller speed follows core speed — simple, but less flexible. In a free-turbine arrangement, the power turbine sits on its own independent shaft and is coupled to the core only by the gas stream flowing over it. That decoupling lets the propeller hold a constant speed while the core varies and makes starting gentler — which is why most modern turboprops use it." },
      { h: "Applications and performance range", p: "Turboprops own the low-speed, low-altitude world: regional airliners on short sectors, cargo aircraft, military transports and agricultural aircraft. They are at their best below about 0.5 Mach and at modest altitudes, where the propeller moves a huge mass of air very efficiently and fuel burn per seat is the lowest of any engine. Above that speed the propeller's blade tips approach the speed of sound, efficiency collapses, and the turbofan takes over — so every turboprop mission is chosen inside that envelope." },
      { h: "Turboprop vs turbojet at low speed", p: "Put the two side by side at low speed and the physics is stark: the turboprop makes its thrust by moving an enormous mass of air a little faster, while the turbojet moves a small mass of air much faster. Propulsive efficiency rewards the first approach, so the turboprop burns far less fuel per unit of thrust on short, slow sectors. The price is speed — the propeller sets a firm ceiling — and that trade is the whole story of choosing between propeller and jet." },
    ],
    takeaways: [
      "Turboprop: most energy becomes shaft power to a propeller; jet thrust is minor",
      "A reduction gearbox turns turbine RPM into usable propeller RPM",
      "A free turbine decouples propeller speed from core speed",
      "Best below about 0.5 Mach — above that, the propeller loses out",
    ],
    keyTerms: [
      { t: "Power turbine", d: "The turbine stage that extracts energy to drive the propeller shaft." },
      { t: "Reduction gearbox", d: "Gears that lower shaft speed and multiply torque between turbine and propeller." },
      { t: "Free turbine", d: "A power turbine on its own shaft, coupled to the core only by the gas stream." },
      { t: "Equivalent shaft power", d: "Shaft power plus the small residual jet thrust, expressed as one power figure." },
    ],
    applications: [
      "Regional airliners on short sectors fly turboprops for the lowest fuel burn per seat.",
      "Military transports use turboprops for short, rough-field operation.",
      "Many agricultural and training aircraft use turboprops for economy and reliability.",
    ],
  },
  "2.8": {
    overview:
      "The engine under almost every airliner wing: a big fan that moves most of the air around the core, slowly and in bulk. This session explains bypass ratio, the difference between high- and low-bypass designs, and how the turbojet, turboprop and turbofan compare.",
    sections: [
      { h: "Bypass ratio and fan concept", p: "A turbofan adds a large fan at the front, driven by the low-pressure turbine. Some of the air the fan moves goes through the core, but most of it — the bypass stream — is ducted around the core and accelerated only modestly. Bypass ratio is the mass of bypass air divided by the mass of core air, and in a high-bypass airliner engine it runs roughly from 5:1 to 12:1. That large, slow-moving bypass stream produces most of the thrust — quietly and efficiently." },
      { h: "High-bypass vs low-bypass turbofans", p: "A high-bypass turbofan is built for the airline job: a huge fan, a large and quiet bypass stream, excellent fuel economy at subsonic cruise, and a big nacelle to house it all. A low-bypass turbofan keeps the bypass stream small, so the core jet stays fast and the engine stays compact with a high thrust-to-weight ratio — the right choice for fighters, where supersonic dash and agility matter more than cruise economy. Same idea, different balance: the bypass ratio is the designer turning the efficiency knob against the speed knob." },
      { h: "Comparison of turbojet, turboprop and turbofan", p: "Lay the three on a speed map and each owns its territory. The turboprop wins below about 0.5 Mach, where its propeller moves the most air most efficiently. The high-bypass turbofan dominates the 0.75 to 0.85 Mach airline cruise, balancing efficiency, noise and speed. The pure turbojet and the low-bypass turbofan take the high-speed end, where a fast jet is finally efficient. Noise, weight, complexity and fuel cost all follow the same pattern, so choosing an engine is really choosing a place on this map." },
      { h: "Choosing between the three", p: "No type is best in the abstract — the mission decides. Short, slow sectors with small airfields call for a turboprop; long, efficient cruise calls for a high-bypass turbofan; speed and thrust-to-weight call for a low-bypass or pure jet. Underneath the differences, remember the shared core: all three are the same gas generator — compressor, combustor, turbine — using its energy in different ways, as a fast jet, a bypass stream, or a propeller. Learn the core once, and the three engines become three answers to one question." },
    ],
    takeaways: [
      "Turbofan: a fan moves a large bypass stream around the core",
      "High bypass = quiet, efficient cruise; low bypass = speed and thrust-to-weight",
      "In a high-bypass engine, most thrust comes from the cold bypass stream",
      "Turboprop owns low speed, turbofan owns cruise, turbojet owns high speed",
    ],
    keyTerms: [
      { t: "Bypass ratio (BPR)", d: "Bypass mass flow divided by core mass flow; high-bypass airliners run roughly 5:1 to 12:1." },
      { t: "Fan", d: "The large first-stage rotor that moves the bypass air and feeds the core." },
      { t: "Low-bypass turbofan", d: "A turbofan with a small bypass stream, used where speed and thrust-to-weight matter." },
      { t: "High-bypass turbofan", d: "A turbofan with a large bypass stream, used for quiet, efficient airline cruise." },
    ],
    applications: [
      "High-bypass turbofans power virtually every modern jet airliner.",
      "Low-bypass augmented turbofans power fighters, trading economy for speed.",
      "Business jets often use medium-bypass turbofans balancing size, range and runway performance.",
    ],
  },
  "2.9": {
    overview:
      "Before the air meets the first spinning compressor blades, it must arrive at the right angle — too steep and the blades stall. Inlet guide vanes are the ushers that set that angle, and the variable kind keep setting it correctly as the engine speeds up and slows down.",
    sections: [
      { h: "Function of inlet guide vanes", p: "Inlet guide vanes are a ring of stationary vanes sitting ahead of the first compressor rotor. Their job is to turn the incoming air — which arrives flowing straight along the engine axis — to the correct angle for the rotor blades, which move sideways at high speed. The blade cares about the relative angle between the air and its own leading edge, and the guide vanes set that angle. Without them, the air would meet the blades too steeply and the flow would separate, stalling the compressor." },
      { h: "Fixed vs variable inlet guide vanes", p: "Fixed inlet guide vanes are set at one angle, chosen for the engine's design point — usually cruise or take-off — and they are correct only near that condition. Variable inlet guide vanes can rotate on their own axes, driven by an actuator linked to engine speed and operating condition, so the entry angle stays right from idle to maximum power. Most large axial compressors use variable vanes at the inlet, and often variable stator vanes deeper in the compressor too." },
      { h: "Effect on compressor stall and airflow", p: "The angle at which air meets a blade is called incidence, and too much of it separates the flow from the blade surface — the beginning of a stall. By keeping incidence low across the speed range, variable guide vanes widen the compressor's stable operating range and make starting and part-speed running far safer. They are one half of the compressor's airflow-control system, alongside the bleed valves covered in Unit III, and a wrongly rigged vane schedule is a known cause of poor acceleration and surge-margin loss." },
      { h: "IGVs in the whole engine", p: "Inlet guide vanes are a small, cheap part with an outsized influence: a few degrees of wrong angle can cost the engine its surge margin, and a stuck actuator can ground an aircraft. In maintenance, the vane angle schedule is checked and rigged against the manual after compressor work, and the actuator is inspected for wear and freedom of movement. It is a good example of a theme that runs through this whole subject: in a gas turbine, the airflow angles matter as much as the hardware itself." },
    ],
    takeaways: [
      "IGVs turn incoming air to the correct angle for the first rotor",
      "Fixed vanes suit one design point; variable vanes suit the whole speed range",
      "Correct guidance keeps blade incidence low and stall away",
      "Variable IGVs widen the compressor's stable operating range",
    ],
    keyTerms: [
      { t: "Inlet guide vane (IGV)", d: "A stationary vane ahead of the first compressor rotor that sets the air's entry angle." },
      { t: "Incidence", d: "The angle between the incoming airflow and the blade's leading edge; too much causes separation." },
      { t: "Variable geometry", d: "Vanes that rotate in service to keep airflow angles correct as conditions change." },
      { t: "Surge margin", d: "The distance between the compressor's operating line and its surge line — the safety cushion." },
    ],
    applications: [
      "Large turbofans use variable IGVs and stator vanes to stay stable from idle to take-off.",
      "Starting a gas turbine is easier with vanes scheduled for low speed.",
      "IGV actuator rigging is a routine maintenance check after compressor work.",
    ],
  },
  "2.10": {
    overview:
      "At speed, the air rams itself into the inlet — and that moving air carries pressure the engine can use for free. This session explains ram pressure recovery, how much of it the inlet actually keeps, and how flight speed changes what the inlet delivers to the compressor.",
    sections: [
      { h: "Concept of ram pressure recovery", p: "Fast-moving air carries dynamic pressure, equal to half the density times the velocity squared. When the inlet slows that air down in its diffuser, the dynamic pressure is converted into static pressure — the air arrives at the compressor face at a higher pressure than the still air outside. That is ram pressure recovery: the aircraft's speed does a little of the compressor's work for free, before the engine has spent any fuel. The faster the flight, the larger the ram pressure available to recover." },
      { h: "Ram efficiency and inlet pressure ratio", p: "No real inlet recovers all the ram pressure: friction, separation and shock losses all take their share. Ram efficiency compares the recovery actually achieved with the ideal, loss-free recovery, and a good subsonic inlet keeps most of it. Inlet pressure ratio is the total pressure at the compressor face divided by the ambient total pressure, and it is the number designers quote when they talk about how well an inlet performs. A poor inlet throws away pressure the engine then has to make up with extra compressor work." },
      { h: "Effect of flight speed on inlet performance", p: "As flight speed rises, ram pressure grows with the square of velocity, so the inlet delivers more and more pressure to the compressor — a genuine benefit that helps offset the thrust lost to thin air at altitude. But speed also brings nacelle drag, inlet heating and a greater risk of distorted flow. At high subsonic speeds the balance is still favourable; beyond that, shock waves appear and the inlet problem becomes the supersonic one of session 2.12." },
      { h: "Worked check: dynamic pressure", p: "At sea level, air density is 1.225 kg/m³. At 250 m/s, dynamic pressure is ½ × 1.225 × 250² = 38,281 Pa, about 38.3 kPa — that is the pressure the inlet has to work with at that speed. Halve the speed to 125 m/s and the dynamic pressure falls to about 9.6 kPa, only a quarter of the value, because it grows with the square of velocity rather than in direct proportion. Remember this square law: doubling the speed quadruples the ram pressure, the drag and the heating together." },
    ],
    takeaways: [
      "Ram effect turns the air's velocity into a pressure rise at the inlet",
      "Ram efficiency measures how much of the ideal recovery the inlet keeps",
      "Faster flight means more ram pressure — and more drag and heating",
      "Dynamic pressure grows with speed squared: double the speed, four times the pressure",
    ],
    keyTerms: [
      { t: "Ram pressure", d: "The pressure rise from bringing fast-moving air to rest (or slowing it) in the inlet." },
      { t: "Dynamic pressure", d: "Half the density times velocity squared — the pressure due to the air's motion." },
      { t: "Ram efficiency", d: "Actual pressure recovery divided by the ideal (loss-free) recovery." },
      { t: "Inlet pressure ratio", d: "Total pressure at the compressor face divided by ambient total pressure." },
    ],
    applications: [
      "At cruise, ram recovery adds useful pressure before the compressor has done any work.",
      "High-speed aircraft depend on ram pressure — it is part of why they can cruise efficiently.",
      "Intake design for fast aircraft is dominated by managing ram pressure and its losses.",
    ],
  },
  "2.11": {
    overview:
      "Why does a nozzle narrow and then widen? Why does a diffuser do the opposite? One relationship — between duct area and Mach number — answers both, and it behaves backwards once the flow goes supersonic. This session builds it from compressible-flow basics, with the speed of sound as the dividing line.",
    sections: [
      { h: "Compressible flow basics and speed of sound", p: "At low speeds air behaves as if it cannot be squeezed: its density barely changes, and simple incompressible rules work. Above about Mach 0.3, density changes become too large to ignore and the flow must be treated as compressible. The dividing line is the speed of sound, about 340 m/s at sea level and lower aloft, because sound travels slower in colder gas. Mach number is simply the flow speed divided by that local speed of sound, and it is the number that decides how a duct behaves." },
      { h: "Derivation of area–Mach number relation", p: "Combine conservation of mass and momentum with isentropic flow, and they reduce to one rule: the fractional change in duct area equals (Mach number squared minus one) times the fractional change in velocity. Below Mach 1 the bracket is negative, so area and velocity move in opposite directions; above Mach 1 the bracket is positive, so they move together. At Mach 1 the bracket is zero, the area is at its minimum, and the duct is at its throat — where the flow goes sonic." },
      { h: "Flow in converging and diverging ducts", p: "The rule gives you the whole map. In subsonic flow, a converging duct speeds the air up and a diverging duct slows it down — that is why an inlet is a diverging diffuser. In supersonic flow the behaviour flips: a converging duct slows the air and a diverging duct speeds it up — that is why a supersonic nozzle diverges after its throat. The throat itself is special: once it reaches Mach 1 it is choked, and no more mass can pass." },
      { h: "Worked check: Mach numbers", p: "At sea level the speed of sound is about 340 m/s. An aircraft flying at 170 m/s is at Mach 0.5 — subsonic, with compressibility effects present but modest. The same aircraft at 680 m/s is at Mach 2.0 — firmly supersonic, where shock waves dominate the inlet and nozzle design. Notice that Mach number depends on the local speed of sound, not just on speed itself: at altitude, where the air is colder and sound is slower, the same true airspeed is a higher Mach number." },
    ],
    takeaways: [
      "Above about Mach 0.3, air must be treated as compressible",
      "Mach number = flow speed ÷ local speed of sound",
      "At Mach 1 the duct area is at its minimum — the throat",
      "Subsonic and supersonic flows behave oppositely in the same duct shape",
    ],
    keyTerms: [
      { t: "Mach number", d: "Flow velocity divided by the local speed of sound." },
      { t: "Speed of sound", d: "About 340 m/s at sea level, falling as temperature falls with altitude." },
      { t: "Throat", d: "The minimum-area section of a duct, where the flow reaches Mach 1." },
      { t: "Choking", d: "The condition where the throat is sonic and mass flow cannot increase further." },
    ],
    applications: [
      "Inlets are diverging diffusers because the compressor needs slow subsonic air.",
      "Supersonic nozzles diverge after the throat to keep accelerating the flow.",
      "Wind-tunnel design uses the same area–Mach rules to reach test speeds.",
    ],
  },
  "2.12": {
    overview:
      "The last session of the unit puts the inlet itself under the microscope: the simple pitot inlet that serves every airliner, and the shock-managing inlets that serve supersonic aircraft — plus the losses and the unstable buzz that inlet designers work hard to avoid.",
    sections: [
      { h: "Subsonic inlet (pitot type) design and diffuser", p: "A subsonic pitot inlet is a forward-facing opening with a rounded lip, followed by a diverging diffuser duct. The lip shape matters: too sharp and the flow separates at high angles of attack or in a crosswind. Inside, the diffuser slows the air to roughly Mach 0.4 to 0.5 at the compressor face, converting velocity into pressure with high recovery and low distortion. The boundary layer, the slow air clinging to the duct walls, must be managed so it does not separate and spoil the flow the compressor needs." },
      { h: "Supersonic inlets — shocks and compression", p: "A supersonic inlet must slow the flow to subsonic speed before the compressor, and the only way to do that is with shock waves. A single normal shock does the job but throws away a large amount of total pressure. Better designs use a series of weaker oblique shocks that turn the flow gradually, followed by a small normal shock, losing far less pressure. Compression can be external, on a spike or ramp ahead of the cowl lip; internal, inside the duct; or mixed, with shocks both outside and inside." },
      { h: "Inlet losses and buzz", p: "Every inlet loses some pressure to friction, to the boundary layer and, in supersonic flight, to the shocks themselves. Distortion, an uneven velocity pattern at the compressor face, can push the compressor towards stall. Worst of all is buzz: an unstable oscillation in which the shock system jumps back and forth, shaking the inlet and causing large, rapid losses of thrust. Buzz is avoided by correct shock positioning, by bleeding off boundary-layer air, and by matching the inlet to the engine across the whole flight envelope." },
      { h: "Choosing the inlet for the mission", p: "The inlet is chosen by the fastest speed the aircraft must sustain. A subsonic airliner gets a light, simple pitot inlet because nothing more is needed. A supersonic fighter gets a heavier variable-geometry inlet with ramps or a moving spike, because a fixed pitot inlet would choke on shock losses and buzz. Inlet, compressor and flight envelope are designed together: an inlet perfect at one speed and terrible at another is a bad inlet." },
    ],
    takeaways: [
      "A subsonic pitot inlet is a diffuser: it slows the air for the compressor",
      "Supersonic inlets slow the flow with shocks before the diffuser",
      "Oblique shocks lose less pressure than a single normal shock",
      "Buzz is unstable shock oscillation — inlets are designed to avoid it",
    ],
    keyTerms: [
      { t: "Pitot inlet", d: "A simple forward-facing intake with a rounded lip and diverging diffuser, for subsonic flight." },
      { t: "Normal shock", d: "A shock perpendicular to the flow, with a sudden pressure rise and a large total-pressure loss." },
      { t: "Oblique shock", d: "An angled shock that turns supersonic flow with a smaller pressure loss than a normal shock." },
      { t: "Buzz", d: "Unstable oscillation of the inlet shock system, causing vibration and loss of thrust." },
    ],
    applications: [
      "Every jet airliner uses a pitot inlet — simple, light and efficient at subsonic speeds.",
      "Supersonic fighters use variable-geometry inlets with ramps or spikes to position shocks.",
      "Inlet buzz is a flight-test and certification concern on supersonic designs.",
    ],
  },
};

export const QUIZ_2 = {
  "2.1": [
    { q: "Thrust is produced because the engine…", options: ["Pushes against the air behind it", "Accelerates air rearward and feels the opposite reaction", "Burns fuel without moving any air", "Spins the compressor"], answer: 1,
      explain: "Newton's third law: accelerating air aft produces an equal forward reaction — that reaction is thrust." },
    { q: "In the Brayton cycle, heat is added…", options: ["At constant volume", "At constant pressure", "At constant temperature", "Only in the nozzle"], answer: 1,
      explain: "Combustion in a gas turbine adds heat at nearly constant pressure, allowing continuous steady flow." },
    { q: "Put the engine sections in the order the air meets them.", options: ["Compressor, inlet, combustor, turbine, nozzle", "Inlet, compressor, combustor, turbine, nozzle", "Inlet, combustor, compressor, nozzle, turbine", "Turbine, inlet, compressor, combustor, nozzle"], answer: 1,
      explain: "Air flows inlet → compressor → combustor → turbine → nozzle." },
  ],
  "2.2": [
    { q: "Air mass flow is 40 kg/s, jet velocity 500 m/s and inlet velocity 200 m/s. Net momentum thrust is…", options: ["8,000 N", "12,000 N", "20,000 N", "28,000 N"], answer: 1,
      explain: "Net thrust = 40 × (500 − 200) = 40 × 300 = 12,000 N." },
    { q: "Ram drag is…", options: ["The drag of the airframe", "Mass flow × inlet velocity — the momentum cost of swallowing fast air", "The pressure at the nozzle exit", "Friction inside the combustor"], answer: 1,
      explain: "Incoming air already has momentum (mass flow × inlet velocity); the engine must overcome it, so it subtracts from gross thrust." },
    { q: "Pressure thrust appears when…", options: ["Exit pressure equals ambient pressure", "Exit pressure differs from ambient pressure", "The engine is switched off", "Mass flow is zero"], answer: 1,
      explain: "Pressure thrust is (exit pressure − ambient pressure) × exit area, so it is zero when the two pressures match." },
  ],
  "2.3": [
    { q: "Overall efficiency of a jet engine equals…", options: ["Thermal efficiency + propulsive efficiency", "Thermal efficiency × propulsive efficiency", "Thermal efficiency − propulsive efficiency", "Propulsive efficiency ÷ thermal efficiency"], answer: 1,
      explain: "The two efficiencies multiply, so both must be high for a good overall figure." },
    { q: "Which pair of definitions is correct?", options: ["Specific thrust = thrust ÷ mass flow; TSFC = fuel flow ÷ thrust", "Specific thrust = fuel flow ÷ thrust; TSFC = thrust ÷ mass flow", "Specific thrust = thrust × mass flow; TSFC = fuel flow × thrust", "Specific thrust = mass flow ÷ thrust; TSFC = thrust × fuel flow"], answer: 0,
      explain: "Specific thrust normalises thrust against air flow, and TSFC normalises fuel flow against thrust — lower TSFC means a more economical engine." },
    { q: "An engine makes 17,500 N of thrust at a flight speed of 250 m/s. Its thrust power is…", options: ["4,375 kW", "70 kW", "437 kW", "43,750 kW"], answer: 0,
      explain: "Thrust power = 17,500 × 250 = 4,375,000 W = 4,375 kW." },
  ],
  "2.4": [
    { q: "On a hot day at a high-altitude airport, take-off thrust is…", options: ["Higher than on a cold sea-level day", "Lower, because the air is less dense", "Unchanged", "Zero"], answer: 1,
      explain: "Thin, hot air lowers mass flow, and thrust falls with mass flow — the hot-and-high penalty." },
    { q: "Increasing engine RPM raises thrust mainly because it…", options: ["Cools the turbine", "Raises mass flow and pressure ratio", "Closes the inlet", "Reduces fuel flow"], answer: 1,
      explain: "Higher RPM drives the compressor harder, swallowing more air at a higher pressure ratio." },
    { q: "As flight speed rises, the net thrust of a turbojet generally…", options: ["Rises steadily", "Falls, because ram drag grows", "Stays exactly the same", "Becomes infinite"], answer: 1,
      explain: "Ram drag (mass flow × inlet velocity) grows with speed, subtracting more from gross thrust." },
  ],
  "2.5": [
    { q: "Raising compressor pressure ratio generally…", options: ["Lowers thermal efficiency and thrust", "Raises thermal efficiency and thrust, up to material limits", "Has no effect on the engine", "Stops the turbine"], answer: 1,
      explain: "A higher pressure ratio enlarges the cycle's useful work and lifts thermal efficiency, limited by the temperatures materials can stand." },
    { q: "A faster exhaust jet raises thrust but…", options: ["Improves propulsive efficiency", "Wastes more kinetic energy, so propulsive efficiency falls", "Uses no extra fuel", "Slows the aircraft"], answer: 1,
      explain: "Kinetic energy left in the jet grows with the square of jet velocity, so a very fast jet is propulsively wasteful." },
    { q: "Which change increases thrust?", options: ["Hotter ambient air", "Higher turbine inlet temperature", "Lower pressure ratio", "Slower exhaust"], answer: 1,
      explain: "A hotter turbine entry puts more energy into each kilogram of gas, raising thrust — within blade material limits." },
  ],
  "2.6": [
    { q: "In a turbojet, all the air…", options: ["Bypasses the core", "Passes through the core and leaves as one fast jet", "Drives a propeller", "Is dumped overboard"], answer: 1,
      explain: "A pure turbojet sends all its air through compressor, combustor and turbine, and thrust comes from the single fast exhaust jet." },
    { q: "The main weakness of a turbojet at subsonic cruise is…", options: ["It cannot fly fast", "It is noisy and thirsty because a small mass of very fast gas is inefficient", "It has no compressor", "It cannot start"], answer: 1,
      explain: "Thrust from a small mass of fast gas wastes kinetic energy, giving poor propulsive efficiency and high noise below about Mach 0.8." },
    { q: "A twin-spool turbojet differs from a single-spool one by…", options: ["Having two separate engines", "Using LP and HP spools on concentric shafts at different speeds", "Having no turbine", "Burning two fuels"], answer: 1,
      explain: "Two spools let each compressor group run near its own best speed, widening the stable range and speeding acceleration." },
  ],
  "2.7": [
    { q: "In a turboprop, most of the engine's energy leaves as…", options: ["High-velocity jet thrust", "Shaft power to the propeller", "Heat from the exhaust only", "Electrical power"], answer: 1,
      explain: "A power turbine and gearbox drive the propeller, which does the work; the exhaust jet contributes only a small part of thrust." },
    { q: "Why does a turboprop need a reduction gearbox?", options: ["To raise turbine speed", "To drop very high turbine RPM to usable propeller RPM", "To store fuel", "To cool the oil"], answer: 1,
      explain: "Turbine shafts spin far too fast for a propeller, so the gearbox lowers speed and multiplies torque." },
    { q: "A free turbine is useful because it…", options: ["Is bolted directly to the compressor", "Lets the propeller hold speed while the core speed varies", "Removes the need for a gearbox", "Makes the engine a turbojet"], answer: 1,
      explain: "The free turbine is coupled only by the gas stream, so load speed is decoupled from core speed." },
  ],
  "2.8": [
    { q: "Bypass ratio is…", options: ["Fuel flow ÷ air flow", "Bypass (cold) air mass flow ÷ core (hot) air mass flow", "Core air ÷ bypass air", "Thrust ÷ mass flow"], answer: 1,
      explain: "Bypass ratio is the cold bypass flow divided by the hot core flow; high-bypass airliners run roughly 5:1 to 12:1." },
    { q: "In a high-bypass turbofan, most thrust comes from…", options: ["The hot core jet", "The cold bypass stream", "The starter", "The oil system"], answer: 1,
      explain: "The large fan moves a big mass of air slowly, and that bypass stream produces most of the thrust — quietly and efficiently." },
    { q: "Which engine suits efficient subsonic airline cruise best?", options: ["Pure turbojet", "Turboprop", "High-bypass turbofan", "Piston engine"], answer: 2,
      explain: "The high-bypass turbofan moves lots of air slowly, giving the best propulsive efficiency and lowest noise at cruise speeds." },
  ],
  "2.9": [
    { q: "Inlet guide vanes exist to…", options: ["Burn fuel", "Turn incoming air to the correct angle for the first rotor", "Extract shaft power", "Cool the exhaust"], answer: 1,
      explain: "IGVs set the air's entry angle so the first rotor blades meet the flow at low incidence." },
    { q: "Variable IGVs are better than fixed ones because they…", options: ["Never move", "Keep the entry angle right across the speed range", "Remove the compressor", "Increase fuel flow"], answer: 1,
      explain: "Rotating the vanes with speed and condition keeps blade incidence correct from idle to take-off." },
    { q: "If the air meets the first rotor at too steep an angle, the likely result is…", options: ["Higher efficiency", "Flow separation and compressor stall", "More thrust", "Cooler blades"], answer: 1,
      explain: "Excessive incidence separates the flow from the blade, and local stall can spread across the compressor." },
  ],
  "2.10": [
    { q: "Ram pressure recovery means…", options: ["Recovering spilt fuel", "Turning the air's velocity into a useful pressure rise at the inlet", "Restarting the engine in flight", "Reversing thrust"], answer: 1,
      explain: "The inlet diffuses fast-moving air, converting dynamic pressure into static pressure before the compressor." },
    { q: "At 250 m/s at sea level (density 1.225 kg/m³), dynamic pressure is about…", options: ["9.6 kPa", "19 kPa", "38 kPa", "76 kPa"], answer: 2,
      explain: "Dynamic pressure = ½ × 1.225 × 250² = 38,281 Pa, about 38 kPa." },
    { q: "Dynamic pressure depends on speed…", options: ["Linearly — double the speed, double the pressure", "With the square of speed — double the speed, four times the pressure", "Not at all", "Inversely"], answer: 1,
      explain: "Dynamic pressure = ½ × density × velocity², so doubling velocity quadruples the dynamic pressure." },
  ],
  "2.11": [
    { q: "Air must be treated as compressible above about…", options: ["Mach 0.1", "Mach 0.3", "Mach 1.0", "Mach 2.0"], answer: 1,
      explain: "Above roughly Mach 0.3, density changes are large enough that the incompressible assumption fails." },
    { q: "The speed of sound is 340 m/s. An aircraft flying at 680 m/s is at…", options: ["Mach 0.5", "Mach 1.0", "Mach 2.0", "Mach 3.4"], answer: 2,
      explain: "Mach number = 680 ÷ 340 = 2.0." },
    { q: "In a subsonic flow, a diverging duct (diffuser)…", options: ["Speeds the flow up", "Slows the flow down and raises pressure", "Does nothing", "Makes the flow supersonic"], answer: 1,
      explain: "Subsonic flow slows in a diverging duct, converting velocity into pressure — exactly what an inlet diffuser does." },
  ],
  "2.12": [
    { q: "A subsonic pitot inlet is essentially…", options: ["A nozzle that accelerates the air", "A diffuser that slows the air for the compressor", "A combustion chamber", "A turbine"], answer: 1,
      explain: "The pitot inlet's diverging diffuser slows the air to roughly Mach 0.4–0.5 at the compressor face with high pressure recovery." },
    { q: "Supersonic inlets use oblique shocks rather than a single normal shock because oblique shocks…", options: ["Are louder", "Lose less total pressure", "Need no variable geometry", "Block the flow"], answer: 1,
      explain: "A series of weak oblique shocks slows the flow with far smaller total-pressure loss than one strong normal shock." },
    { q: "Inlet buzz is…", options: ["A normal engine sound", "Unstable oscillation of the inlet shock system, causing vibration and thrust loss", "A warning horn in the cockpit", "A type of bird strike"], answer: 1,
      explain: "Buzz is the shock system hunting back and forth; inlets are designed and bled to keep shocks stably positioned." },
  ],
};

export const EXTRA_2 = {
  "2.1": {
    myth: { claim: "A jet engine works by pushing against the air behind it.",
      truth: "Thrust is the reaction to accelerating air rearward — the engine needs no air behind it to push on. It carries its reaction mass in the air it swallows, which is why the same physics works for rockets in a vacuum, where the rocket carries its own working fluid and oxidiser." },
    deepDives: [
      { t: "Brayton vs Otto: why jets burn continuously", p: "A piston engine burns fuel in gulps at constant volume, with the flow stopping and starting every cycle. A gas turbine burns steadily at nearly constant pressure, so the flow never stops. That continuous flow is what makes the gas turbine smooth, compact and powerful for its weight — and it is why the piston engine, for all its efficiency at small scale, could never match the jet's power once aircraft grew large and fast." },
      { t: "Why the turbine takes only what it needs", p: "It is tempting to think the turbine should extract as much energy as possible, but a gas turbine is a balanced machine: the turbine takes just enough to drive the compressor and fan, and the rest stays in the gas to become thrust. Taking more would leave a slow, weak jet; taking less would leave the compressor starved. The split between shaft work and jet thrust is the fundamental design decision behind every engine type in this unit." },
      { t: "Beyond the syllabus (CO5): how a ramjet works", p: "A ramjet is the simplest jet engine of all, with no moving parts. It has no compressor and no turbine: the shape of its inlet squeezes the fast-moving air, a process called ram compression, and that squeezed air is hot enough to burn fuel in directly. The hot gas then rushes out of the nozzle to make thrust. But there is a catch: ram compression only works when the air is already rushing in at very high speed, so a ramjet cannot start from standstill — it cannot take off by itself. It needs a boost, usually a rocket or another engine, to carry it up to working speed, well above the speed of sound. That is why ramjets are found mainly on high-speed missiles, where the booster gets them going and they cruise on very fast and efficiently. This is a bonus beyond the lesson plan — course outcome CO5 mentions ramjets, but it is not an exam topic." },
    ],
  },
  "2.2": {
    myth: { claim: "The thrust figure quoted for an engine is the same in flight as it is on the ground.",
      truth: "Not quite. On the ground, inlet velocity is near zero, so gross thrust is almost equal to net thrust. In flight, the momentum (ram) drag of fast incoming air is subtracted, so net thrust is lower than gross — though ram pressure recovery and colder air aloft claw some of it back. A quoted static thrust is a sea-level, zero-speed reference point, not the in-flight number." },
    deepDives: [
      { t: "Where pressure thrust comes from", p: "A simple convergent nozzle can only accelerate gas up to the local speed of sound at its throat. Beyond that operating point, extra pressure ratio cannot be converted into more velocity in that nozzle, so the exhaust leaves at above-ambient pressure. That surplus pressure, acting over the exit area, is a genuine additional thrust term: (exit pressure − ambient pressure) × exit area. High-power take-off and high-altitude cruise often run with this term present." },
      { t: "Why fuel mass flow is usually neglected", p: "In basic thrust problems the fuel flow is left out of the mass flow, and that is a deliberate simplification, not an error: fuel is only a few percent of the air mass flow, so including it changes the answer by a small amount. In precise performance work it is included, and the exhaust mass flow is air plus fuel. In an exam, state the assumption explicitly — markers reward the student who knows what was left out and why." },
    ],
  },
  "2.3": {
    myth: { claim: "A bigger thrust number always means a better engine.",
      truth: "Thrust without fuel burn is meaningless: a thirsty engine with a huge thrust figure can still be the wrong choice for an airliner. TSFC and overall efficiency judge economy, and a smaller, more efficient engine can beat a bigger, thirstier one on range and payload. Airlines buy fuel burn per seat, not thrust — thrust only sets whether the aircraft can take off and climb." },
    deepDives: [
      { t: "Why TSFC falls with bypass ratio", p: "TSFC is fuel flow divided by thrust, so anything that raises thrust without burning more fuel improves it. A bigger fan does exactly that: it produces extra thrust from air that never sees the combustor, using only the small amount of extra core energy needed to drive the fan. The bypass stream is, in effect, free thrust paid for once by the core — and that is why TSFC has fallen steadily as bypass ratios have climbed." },
      { t: "The propulsive-efficiency trap: fast jets feel powerful", p: "A fighter's roaring, high-velocity exhaust feels like power, and it is — but it is expensive power. Propulsive efficiency is 2 × flight velocity ÷ (flight velocity + jet velocity), so the closer the jet velocity is to the flight velocity, the better the efficiency. At cruise, an airliner's fan jet is only modestly faster than the aircraft itself, which is why its propulsive efficiency approaches 80% while a pure turbojet's sits far lower." },
    ],
  },
  "2.8": {
    myth: { claim: "In a modern airliner turbofan, the roaring hot exhaust from the core produces most of the thrust.",
      truth: "The opposite is true. In a high-bypass engine the cold bypass stream from the fan produces most of the thrust; the core exhaust mainly exists to drive the fan and compressors. That is why big-fan engines are so much quieter and more efficient than early turbojets." },
    deepDives: [
      { t: "Why the fan got so big", p: "Every generation of airliner engine has grown a bigger fan, and the reason is written in the thrust equation: thrust is mass flow times velocity change, and moving more air slowly is kinder to propulsive efficiency than moving less air quickly. The limit is not aerodynamics but packaging — a bigger fan needs a bigger, heavier nacelle, more drag and more ground clearance — which is why the fan stopped growing only when the airframe could no longer carry it." },
      { t: "Mixed vs separate exhausts", p: "Some turbofans mix the hot and cold streams in a common nozzle before exhausting; others keep them separate with concentric nozzles. Mixing can recover a little thrust and cut noise by smoothing the velocity difference between the streams, at the cost of some duct weight and length — an engineering trade made per engine and airframe, and one more example of the same theme: the bypass stream is where the efficiency lives." },
    ],
    caseStudy: {
      title: "From turbojet to high-bypass: the airliner revolution", tag: "Design evolution",
      context: "Early jet airliners used pure turbojets — powerful but loud and thirsty, making a small mass of very fast gas.",
      challenge: "Airlines needed lower fuel burn and communities demanded less noise as jet travel grew rapidly.",
      approach: "Engine makers added a large fan and bypass duct, moving most of the air around the core at moderate velocity instead of all of it through the core at high velocity.",
      finding: "Propulsive efficiency rose sharply and jet noise fell dramatically, because thrust now came from a large mass of slower air — exactly what the thrust equation, mass flow times velocity change, rewards.",
      outcome: "High-bypass turbofans became the universal airliner engine, cutting fuel burn and noise so much that pure turbojets vanished from commercial service.",
    },
  },
  "2.12": {
    myth: { claim: "A supersonic inlet is just a bigger version of a subsonic pitot inlet.",
      truth: "A pitot inlet alone would force the supersonic flow through a single strong normal shock, throwing away a large amount of total pressure and risking violent shock oscillation. Supersonic inlets manage the deceleration deliberately, with ramps or spikes, a series of weaker oblique shocks and variable geometry to keep the shocks correctly positioned as speed changes." },
    deepDives: [
      { t: "External, internal and mixed compression", p: "External compression slows the flow with shocks ahead of the cowl lip, where they can be seen and controlled, but the cowl must then swallow the compressed flow without spilling too much. Internal compression does the work inside the duct, which is compact but harder to start — the shock system can be expelled, or unstarted, by a disturbance. Mixed compression splits the work between outside and inside, and most practical supersonic inlets use it, with variable geometry to hold the shock pattern in place across the speed range." },
      { t: "Why buzz happens and how bleed air stops it", p: "Buzz begins when the shock system cannot sit stably in the duct — often because the engine demands less air than the inlet is delivering, so the shock is pushed forward out of the inlet and then sucked back in, over and over. The fix is to give the excess air somewhere to go: bleed slots and doors dump boundary-layer and surplus air overboard, letting the shock sit still. It is a reminder that the inlet and the engine are one matched system, not two separate parts." },
    ],
  },
};

export const VIDEOS_2 = {
  "2.1": [
    { id: "L24Wf0VlTE0", title: "How Jet Engines Work (Animagraffs)" },
    { id: "LDotzmLwTcw", title: "Gas Turbine Working Principle — 3D Animation" },
    { id: "B9sDz_fQ26w", title: "The Brayton Cycle — T-S & P-V Diagrams" },
  ],
  "2.2": [{ id: "0mmB_BOMWIE", title: "Jet Engine Thrust — First Principles" }],
  "2.3": [
    { id: "K68S-gNerso", title: "Thrust Specific Fuel Consumption Explained" },
    { id: "buM7MHO9vLE", title: "Thermal, Propulsive & Overall Efficiency" },
  ],
  "2.4": [{ id: "sACBRNP9anI", title: "Gas Turbine Engine Performance" }],
  "2.5": [{ id: "sACBRNP9anI", title: "Gas Turbine Engine Performance" }],
  "2.6": [{ id: "L24Wf0VlTE0", title: "How Jet Engines Work (Animagraffs)" }],
  "2.7": [{ id: "B_p3_9si5D4", title: "The Best Turboprop Explanation (Captain Joe × P&W)" }],
  "2.8": [
    { id: "7v-lyKce7U8", title: "How Does a Turbofan Engine Work? (MTU)" },
    { id: "5-AtpO-s--Y", title: "Turbofan Bypass Ratio Explained" },
  ],
  "2.9": [{ id: "Xve4scGRm1k", title: "How Gas Turbine Inlet Guide Vanes Works. IGV, VGV" }],
  "2.10": [{ id: "WMtErAfmgG8", title: "The Impressive Development History of the Turbojet", start: 859 }],
  "2.11": [{ id: "JJV_6klQt_M", title: "Fluid Mechanics Lesson 15C: Compressible Flow in Converging-Diverging Ducts" }],
  "2.12": [
    { id: "AJXaa3rGBf4", title: "Gas Turbine Engine Air Intake Design" },
    { id: "636ANEHgEOo", title: "How a Supersonic Jet Engine Inlet Works" },
  ],
};
