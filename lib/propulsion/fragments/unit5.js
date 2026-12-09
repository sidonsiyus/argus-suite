// Aerospace Propulsion — Unit V: Exhaust System (sessions 5.1–5.12).
// Deep per-session lessons, keyed by session id. Shape mirrors lib/gtem/content.js:
// { overview, sections: [{h, p}] (4 × 60–90 words), takeaways: [4], keyTerms: [{t, d}] (4), applications: [3] }.
// Worked nozzle numbers in 5.2/5.3 were verified with Python before writing:
//   critical pressure ratio (2/(γ+1))^(γ/(γ−1)) = 0.528 for air (γ = 1.4);
//   5.2: p0 = 200 kPa, T0 = 900 K, ṁ = 50 kg/s → p* = 105.7 kPa, T* = 750 K,
//        V* = 549 m/s, Ae = 0.186 m², F = 27,448 + 804 = 28,251 N ≈ 28.3 kN;
//   5.3: CD nozzle, Me = 2.0, T0 = 900 K, p0 = 195.6 kPa, ṁ = 40 kg/s, At = 0.10 m²
//        → Ae/At = 1.69, Ae = 0.169 m², Te = 500 K, Ve = 896 m/s, pe = 25.0 kPa,
//        ideally expanded at pa = 25 kPa, F = 40 × 896 = 35,840 N ≈ 35.9 kN.

export const DETAIL_5 = {
  "5.1": {
    overview:
      "The exhaust system is the last stop for the hot gas leaving the turbine. Its job is to shape that gas into a clean, fast jet, protect the airframe behind the engine from the heat, and deliver the thrust the rest of the engine worked to create. A good exhaust adds thrust; a badly designed one quietly throws it away.",
    sections: [
      { h: "Purpose of the exhaust system", p: "The exhaust system finishes what the rest of the engine started. It takes the hot, still-pressurised gas leaving the turbine and turns its remaining pressure into a fast jet, because thrust comes from the speed of the gas leaving the back. It also carries that gas safely past the airframe, so the tail and fuselage are not scorched by a jet at several hundred degrees. Finally, it sets the back pressure the turbine works against, which affects the whole engine's balance." },
      { h: "Tail pipe, exhaust cone and nozzle", p: "The tail pipe is the duct that carries gas from the turbine exit to the nozzle, and it must stay smooth inside so the flow does not separate or lose energy. Inside it sits the exhaust cone, a fairing that fills the centre of the duct, keeps the flow attached and even, and smooths the gas around the turbine bearing housing. The nozzle is the shaped opening at the very end, where the duct narrows and the gas speeds up. Together the parts decide how much thrust the exhaust delivers." },
      { h: "Materials and heat shielding", p: "Exhaust parts live in the hottest gas stream of the whole aircraft, so they are built from heat-resistant nickel alloys and stainless steels that keep their strength when ordinary metal would soften. The inside of the duct is often lined or coated to resist hot corrosion from the exhaust gases. Around the outside, heat shields and insulating blankets protect the surrounding structure, fuel lines and control cables. Without this shielding, the airframe behind the engine would be damaged by radiant and convected heat on every flight." },
      { h: "Why the exhaust matters for thrust", p: "Every other component works to raise the energy of the gas, but only the exhaust converts that energy into useful thrust. If the duct is rough, the cone is poorly shaped, or the nozzle area is wrong, pressure is wasted as friction and turbulence instead of becoming jet velocity. That is why the exhaust is designed as carefully as the compressor or turbine. A smooth, well-matched exhaust can be worth several percent of thrust — the difference between meeting a take-off requirement and missing it." },
    ],
    takeaways: [
      "The exhaust turns the turbine's leftover pressure into a fast jet",
      "Tail pipe, exhaust cone and nozzle guide and shape the gas",
      "Heat-resistant alloys and shields protect the airframe from the hot jet",
      "A smooth, well-matched exhaust is worth several percent of thrust",
    ],
    keyTerms: [
      { t: "Tail pipe", d: "The duct carrying hot gas from the turbine exit to the nozzle." },
      { t: "Exhaust cone", d: "A tapered fairing inside the tail pipe that keeps the flow even around the turbine bearing housing." },
      { t: "Back pressure", d: "The pressure at the turbine exit set by the exhaust; it affects how the turbine works." },
      { t: "Heat shield", d: "A barrier or blanket that protects nearby structure from the hot exhaust." },
    ],
    applications: [
      "Every jet airliner has a shaped tail pipe and nozzle tuned to its cruise condition.",
      "Heat shields around the exhaust protect the rear fuselage and tail on all jet aircraft.",
      "A damaged or dented tail pipe shows up as lost thrust and higher fuel burn.",
    ],
  },
  "5.2": {
    overview:
      "The convergent nozzle is the simplest exhaust of all — a duct that narrows towards the exit so the gas speeds up as it leaves. It can only accelerate the gas up to the speed of sound, and when it reaches that limit it is said to be choked. Understanding choking, and the critical pressure ratio that causes it, is the key to this session.",
    sections: [
      { h: "Flow through a convergent nozzle", p: "Gas enters the nozzle at high pressure and flows towards the smaller exit, and as the area shrinks the gas must speed up to pass the same mass flow through it. Pressure and temperature fall as the gas accelerates, because the gas trades pressure energy for speed. The narrower the exit, the faster the jet. But there is a hard limit — the gas cannot go faster than the local speed of sound in a converging duct, no matter how much pressure is behind it." },
      { h: "Choking and critical pressure ratio", p: "When the gas reaches the speed of sound at the narrowest point, the throat, the nozzle is choked: lowering the outside pressure further cannot increase mass flow or exit speed. Choking happens at a fixed ratio of pressures, called the critical pressure ratio. For air it comes from the formula (2/(γ+1)) raised to γ/(γ−1), which with γ = 1.4 gives 0.528. So the nozzle chokes when the exit pressure would fall below 0.528 times the stagnation pressure — when the pressure ratio exceeds about 1.89." },
      { h: "Worked example — is the nozzle choked?", p: "A convergent nozzle has stagnation pressure 200 kPa, stagnation temperature 900 K, ambient pressure 101.3 kPa and mass flow 50 kg/s. The pressure ratio is 200/101.3 = 1.97, above 1/0.528 = 1.89, so the nozzle is choked. Exit pressure is 0.528 × 200 = 105.7 kPa, exit temperature 750 K and exit velocity 549 m/s. Momentum thrust is 50 × 549 = 27,448 N. With an exit area of 0.186 m², pressure thrust is (105.7 − 101.3) × 1,000 × 0.186 = 804 N, giving 28.3 kN in total." },
      { h: "Thrust from a convergent nozzle", p: "Nozzle thrust has two parts: momentum thrust, the mass flow times the exit velocity, and pressure thrust, exit pressure above ambient times exit area. When the nozzle is not choked, the exit pressure equals the ambient pressure, so the pressure term is zero and only momentum thrust counts. When it is choked, the exit pressure stays above ambient and the pressure term adds real thrust. This is why a choked nozzle at high power still pushes hard even though its exit speed cannot pass the speed of sound." },
    ],
    takeaways: [
      "A convergent nozzle accelerates gas up to, but never beyond, the speed of sound",
      "Choking sets in at the critical pressure ratio, 0.528 for air",
      "Below the critical ratio the nozzle is unchoked and exit pressure equals ambient",
      "Gross thrust = momentum thrust + pressure thrust, (pe − pa) × Ae",
    ],
    keyTerms: [
      { t: "Convergent nozzle", d: "A nozzle whose area decreases towards the exit, accelerating subsonic gas up to Mach 1." },
      { t: "Choking", d: "The condition where flow at the throat reaches sonic speed and mass flow cannot increase further." },
      { t: "Critical pressure ratio", d: "The ratio p*/p0 = 0.528 for air, at which a convergent nozzle chokes." },
      { t: "Throat", d: "The narrowest section of a nozzle, where the flow first reaches sonic speed." },
    ],
    applications: [
      "Subsonic airliner engines use simple convergent nozzles, often as part of a mixed or separate exhaust.",
      "Take-off at high power usually runs the nozzle choked, adding pressure thrust.",
      "The same choking rule limits flow through any convergent passage, including turbine nozzles.",
    ],
  },
  "5.3": {
    overview:
      "A convergent nozzle cannot make a supersonic jet, because it cannot accelerate gas past the speed of sound. The convergent–divergent nozzle solves this: the gas goes sonic at the throat, then speeds up further in the widening divergent section. It is the nozzle of supersonic flight — but only when its exit pressure matches the air outside.",
    sections: [
      { h: "Working of a CD nozzle", p: "A CD nozzle has two parts: a converging section that accelerates the gas to the speed of sound at the throat, and a diverging section after the throat. In the diverging part, the rules of compressible flow reverse: as the area grows, a supersonic flow speeds up further, and its pressure and temperature keep falling. The throat fixes the mass flow, while the divergent section fixes the exit Mach number through its area ratio. So the shape, not the throttle, sets how fast the jet leaves." },
      { h: "Over-expansion and under-expansion", p: "A CD nozzle is designed for one exit pressure, but aircraft fly through many. If the exit pressure is below the ambient pressure, the nozzle is over-expanded: the jet is squeezed too far, shocks form and the flow can separate from the wall. If the exit pressure is above ambient, it is under-expanded: the jet keeps expanding outside the nozzle in a visible plume, wasting thrust. Only when exit pressure equals ambient pressure is the nozzle ideally expanded and all its pressure converted into useful velocity." },
      { h: "Worked example — a Mach 2.0 nozzle", p: "A CD nozzle has a throat area of 0.10 m², stagnation pressure 195.6 kPa, stagnation temperature 900 K and mass flow 40 kg/s, for Mach 2.0. The area ratio for Mach 2.0 is 1.69, so the exit area is 0.169 m². Exit temperature is 900/1.8 = 500 K, exit velocity is 2.0 × 448 = 896 m/s, and exit pressure is 195.6/7.82 = 25.0 kPa. At an ambient pressure of 25 kPa the nozzle is ideally expanded, so thrust is 40 × 896 = 35,840 N, about 35.9 kN." },
      { h: "Nozzle efficiency and problems", p: "Nozzle efficiency compares the kinetic energy the gas actually gains with the energy it would gain in a perfect, frictionless expansion to the same pressure. Real nozzles lose a few percent to friction on the walls, to shocks when off-design, and to uneven flow leaving the turbine. Efficiency matters most at high speed, where the nozzle produces a large share of the thrust. Designers therefore shape the divergent section carefully and keep its surface smooth, because every percent lost there is thrust the aircraft never feels." },
    ],
    takeaways: [
      "A CD nozzle goes sonic at the throat, then supersonic in the diverging section",
      "The area ratio Ae/At sets the design exit Mach number",
      "Over-expanded: pe < pa, shocks and separation; under-expanded: pe > pa, wasted expansion",
      "Ideally expanded (pe = pa) gives the most thrust for the pressure available",
    ],
    keyTerms: [
      { t: "CD nozzle", d: "A convergent–divergent nozzle that accelerates gas from subsonic to supersonic speed." },
      { t: "Ideally expanded", d: "A nozzle whose exit pressure equals the ambient pressure, with no shocks or wasted expansion." },
      { t: "Over-expanded", d: "Exit pressure below ambient; the jet is squeezed too far and shocks form." },
      { t: "Under-expanded", d: "Exit pressure above ambient; the jet keeps expanding outside the nozzle." },
    ],
    applications: [
      "Supersonic fighters and transports use CD nozzles for efficient high-speed thrust.",
      "Rocket nozzles are CD nozzles designed for the very low pressure of high altitude.",
      "A fighter climbing from sea level to altitude passes through over- and under-expanded states.",
    ],
  },
  "5.4": {
    overview:
      "One fixed nozzle shape can only be right at one speed and one throttle setting, but an aircraft flies at many. A variable area nozzle changes its exit area in flight, opening wide when the engine needs to pass a large volume of gas and closing down when it does not. It is what lets afterburning and supersonic aircraft work at all.",
    sections: [
      { h: "Need for variable geometry", p: "Take-off, cruise and supersonic dash each want a different nozzle area. At low speed the engine passes a modest flow and a small nozzle gives the best thrust; at high speed, or with the afterburner lit, the exhaust volume grows hugely and a small nozzle would choke the engine and push back pressure into the turbine. A fixed nozzle is therefore always a compromise. Variable geometry removes the compromise, letting nozzle area follow the operating condition, so the engine stays matched and efficient from idle to full reheat." },
      { h: "Mechanisms of variable area nozzles", p: "Most variable nozzles are built from overlapping metal petals arranged in a ring, like the leaves of an iris. Hydraulic or pneumatic actuators slide the petals in or out, changing the throat and exit area together while keeping the nozzle round and sealed. The control system moves the petals in step with the throttle and the afterburner, so the nozzle opens the moment reheat is lit and closes again when it is off. Seals and cooling air protect the moving parts from the hot gas." },
      { h: "Applications in military and supersonic aircraft", p: "Variable nozzles are standard on afterburning fighter engines, where the nozzle must open wide for reheat and close for dry cruise, all in a fraction of a second. Supersonic transports need them too, because the correct nozzle area changes greatly between subsonic climb and supersonic cruise. Civil subsonic airliners rarely need them, since their fixed nozzles already suit their narrow speed range. The cost is weight, complexity and maintenance — worth paying only where the flight envelope demands it." },
      { h: "What goes wrong if the area is wrong", p: "If the nozzle is too small for the flow, back pressure rises, the turbine and compressor are pushed towards surge, and thrust falls. If it is too large, the gas expands too far, the jet loses velocity and thrust, and the nozzle drags. The control system therefore treats nozzle area as a flight-critical setting, with position feedback and failure modes that drive the nozzle to a safe position. A stuck nozzle is a real emergency, and pilots train for the thrust loss and handling changes it causes." },
    ],
    takeaways: [
      "One fixed nozzle area can only be right at one flight condition",
      "Variable nozzles use moving petals driven by actuators to change area",
      "Afterburning hugely increases exhaust volume, so the nozzle must open with it",
      "Wrong nozzle area costs thrust and can push the compressor towards surge",
    ],
    keyTerms: [
      { t: "Variable area nozzle", d: "A nozzle whose throat and exit area change in flight to match the operating condition." },
      { t: "Petal", d: "An overlapping metal leaf forming the wall of a variable nozzle; petals slide to change the area." },
      { t: "Back pressure", d: "Pressure upstream of the nozzle; too small a nozzle raises it and disturbs the engine." },
      { t: "Reheat", d: "Afterburning — burning extra fuel in the jet pipe for a short thrust boost." },
    ],
    applications: [
      "Fighter engines open their nozzles the instant the afterburner lights.",
      "Supersonic transports vary nozzle area between subsonic climb and supersonic cruise.",
      "Civil airliners avoid the weight and complexity by using fixed nozzles.",
    ],
  },
  "5.5": {
    overview:
      "An ejector nozzle uses the fast primary jet to pump a second stream of air, mixing the two together before they leave. The extra mass adds thrust at low speed and helps the exhaust mix with the outside air. It is a clever, simple idea — but it only pays for itself in certain aircraft, so it is used sparingly.",
    sections: [
      { h: "Principle of an ejector nozzle", p: "A fast jet drags the air around it along. An ejector nozzle puts a shroud around the primary jet with a gap that lets outside air be drawn in. The fast jet mixes with this slower secondary air, handing over some of its speed and gaining mass in return. The mixed stream leaves the nozzle as one jet. The device has no moving parts in its simplest form — the mixing itself does the pumping, driven purely by the speed difference between the two streams." },
      { h: "Primary and secondary flow", p: "The primary flow is the exhaust from the engine core, moving fast and carrying most of the energy. The secondary flow is cooler air taken from outside the engine, from around the nacelle. As the two mix, the primary slows down and the secondary speeds up, until they leave together at an in-between speed. Thrust grows because more mass is moving backwards, even though the average speed falls — the same trade that makes a big fan efficient. Mixing also cools the jet, which helps with heat and noise." },
      { h: "Applications and performance", p: "Ejectors help most at low speed and high thrust, where adding mass gives the biggest thrust gain, and on supersonic aircraft where the ejector can also serve as the variable nozzle. They have been used on some supersonic designs to boost take-off thrust and to smooth the exhaust. But the shroud adds weight, drag and length, and at cruise the benefit fades because the outside air is already moving fast. Designers therefore fit ejectors only where the take-off or supersonic gain clearly outweighs the cruise penalty." },
      { h: "Limits of the ejector idea", p: "Mixing is never free: friction between the streams and against the shroud walls wastes some energy, so the mixed jet never delivers all the thrust the primary jet could have made. The ejector also needs a clean supply of secondary air, which is hard to arrange in a tight nacelle. And the shroud itself creates drag, especially at high speed. For most subsonic airliners these penalties beat the gain, so the ordinary convergent nozzle, or a simple mixer, wins there. The ejector remains a specialist tool, not a general solution." },
    ],
    takeaways: [
      "An ejector uses the fast primary jet to pump in a secondary air stream",
      "Mixing adds mass to the exhaust, raising thrust at low speed",
      "The mixed jet is slower but heavier — the same trade as a big fan",
      "Weight, drag and mixing losses limit ejectors to specialist aircraft",
    ],
    keyTerms: [
      { t: "Ejector nozzle", d: "A nozzle with a shroud that lets the primary jet entrain and mix with secondary air." },
      { t: "Primary flow", d: "The hot, fast core exhaust that drives the ejector." },
      { t: "Secondary flow", d: "The cooler outside air drawn in and mixed with the primary jet." },
      { t: "Entrainment", d: "A fast stream dragging surrounding air along with it by mixing." },
    ],
    applications: [
      "Some supersonic aircraft use ejector nozzles to boost take-off thrust.",
      "Ejector principles appear in engine test cells, where the jet pumps cooling air.",
      "The same mixing idea is used in lobed mixers on civil turbofans.",
    ],
  },
  "5.6": {
    overview:
      "The exhaust does not fly in empty sky — it flows past the tail, the rear fuselage and sometimes the wing. That interaction changes the drag of the whole aircraft and can change how much of the engine's thrust the aircraft actually feels. Placing the nozzle well is therefore part of designing the aeroplane, not just the engine.",
    sections: [
      { h: "Boat-tail drag and base drag", p: "The rear of a nacelle or fuselage usually tapers inwards, so the air can close behind it. This shape keeps drag low, but the tapering surface sits in the low-pressure region near the jet, and that suction pulls backwards — boat-tail drag. If the rear is cut off blunt instead, the flow separates and leaves a low-pressure dead zone behind it, called base drag. Designers balance the two: a steep taper separates the flow, a blunt base wastes pressure, and the nozzle must sit where neither penalty grows." },
      { h: "Jet–airframe interference", p: "The hot, fast jet changes the pressure field around everything near it. It can suck air along the fuselage and tail, alter the flow over the wing root, and change the effectiveness of the elevators and rudder near the exhaust. At high power the jet can even heat the structure behind it, forcing heat shields or different materials. Engineers study this interference in wind tunnels and flight tests, because a test-stand thrust number does not include it — installed thrust is always less than the bare engine's." },
      { h: "Effect of nozzle placement on thrust", p: "Where the nozzle sits decides how much of its thrust reaches the aircraft. A nozzle buried in the rear fuselage keeps the jet close to the airframe, which can cut drag but increases interference and heating. A podded nozzle under the wing sits in clean air and loses little to interference, but adds its own nacelle drag. Nozzles ahead of the tail can disturb the control surfaces, while nozzles at the tail risk heating them. There is no free choice — placement trades interference, drag, weight and safety." },
      { h: "Installed thrust vs test-stand thrust", p: "An engine on a test stand makes its rated thrust in still air with nothing around it. Bolted onto an aircraft, the same engine loses some thrust to inlet losses, to cabin bleed air, to the drag of its own nacelle and boat-tail, and to jet interference with the airframe. Airlines and air forces therefore work with installed thrust, measured or calculated for the real aeroplane. This gap explains why two aircraft with the same engine can perform differently — the installation, not just the engine, decides the result." },
    ],
    takeaways: [
      "The tapering boat-tail and a blunt base both create drag near the nozzle",
      "The jet changes pressures on the fuselage, wing and tail behind it",
      "Nozzle placement trades interference, drag, heating and weight",
      "Installed thrust on the aircraft is always less than test-stand thrust",
    ],
    keyTerms: [
      { t: "Boat-tail drag", d: "Drag from suction on the tapered rear of a nacelle or fuselage near the jet." },
      { t: "Base drag", d: "Drag from the low-pressure separated flow behind a blunt rear end." },
      { t: "Jet–airframe interference", d: "How the exhaust changes the airflow and pressures on nearby aircraft surfaces." },
      { t: "Installed thrust", d: "The thrust the aircraft actually feels, after installation losses are subtracted." },
    ],
    applications: [
      "Rear-fuselage engines need heat shields where the jet passes the tail.",
      "Under-wing pods keep the jet in clean air and away from control surfaces.",
      "Take-off performance charts are built on installed, not test-stand, thrust.",
    ],
  },
  "5.7": {
    overview:
      "Wheel brakes alone are not always enough to stop a heavy jet, especially on a short, wet or icy runway. Thrust reversal turns the engine's own jet forward, so the engine that pushed the aircraft along now helps to slow it down. It is a powerful safety device — and one that must never deploy at the wrong moment.",
    sections: [
      { h: "Need for thrust reversal", p: "A landing aircraft arrives heavy and fast, and must stop inside the available runway. Wheel brakes do most of the work, and spoilers kill the wing's lift so they grip, but on a wet or icy runway the tyres cannot grip well and the brakes alone may not stop it in time. Reverse thrust adds a retarding force that does not depend on tyre grip. It also saves the brakes from overheating on short runways and at heavy weights, which matters for a quick turnaround to the next flight." },
      { h: "Landing-roll performance benefits", p: "Reverse thrust is most valuable at high speed just after touchdown, when the jet is strong and the brakes are still taking hold. It can cut the landing roll noticeably, and on a slippery runway it can be the difference between stopping and running off the end. It also keeps the brakes cooler, which shortens the turnaround, because hot brakes must cool before the next take-off. For these reasons reverse thrust is counted in landing performance calculations, and pilots are trained to deploy it promptly and symmetrically on both engines." },
      { h: "Safety considerations", p: "Reverse thrust must only deploy on the ground. In the air it would destroy lift and control, so the system is locked out until the aircraft senses weight-on-wheels, and it is designed to fail safe: a fault drives the reverser to the stowed position. At low speed the reversed jet can stir up debris and gas that the engine may suck in, so reversers are stowed before taxi speed. An asymmetric deployment — one engine reversing, the other not — yaws the aircraft, so crews train for it." },
      { h: "When reversers are not used", p: "Reverse thrust is a landing aid, not a normal way of moving the aircraft. It is not used for reversing on the ground: the jet blast would endanger people and equipment, and the engine could ingest debris. Some airports restrict it at night for noise, accepting a longer roll. If a reverser is faulty before departure, the aircraft may still fly with it locked out, under a performance penalty. Pilots must therefore always be able to land safely on brakes and spoilers alone — the reverser is a bonus." },
    ],
    takeaways: [
      "Reverse thrust adds a retarding force that does not depend on tyre grip",
      "It is most effective just after touchdown, at high speed",
      "Ground-only interlocks and fail-safe stowing prevent in-flight deployment",
      "The aircraft must be able to land safely even with reversers unusable",
    ],
    keyTerms: [
      { t: "Thrust reverser", d: "A device that deflects the engine exhaust forward to slow the aircraft after landing." },
      { t: "Weight-on-wheels", d: "A sensor signal confirming the aircraft is on the ground; it unlocks the reversers." },
      { t: "Fail safe", d: "Designed so a fault drives the system to its safe state — here, stowed." },
      { t: "Landing roll", d: "The distance the aircraft travels on the runway from touchdown to a stop." },
    ],
    applications: [
      "Airliners deploy reversers on every landing, most of all on wet or short runways.",
      "Landing performance charts credit reverse thrust only when it is available.",
      "A reverser locked out for maintenance means a longer permitted landing distance.",
    ],
  },
  "5.8": {
    overview:
      "There is more than one way to turn a jet forward. Clamshell and bucket doors swing into the hot exhaust, cascade vanes turn the cold fan stream, and modern airliners reverse the fan rather than the core. Each type suits a different engine — and knowing which is which is essential for maintenance and for exams.",
    sections: [
      { h: "Clamshell and bucket-type reversers", p: "Clamshell and bucket reversers use two large doors that swing across the back of the engine after landing, blocking the exhaust and deflecting it forward. They act directly on the hot core jet, so they work on any jet engine, including pure turbojets and low-bypass engines. The doors are simple and strong, but they are heavy, they disturb the exhaust even when stowed, and they must survive the full heat of the jet. They are found mainly on older jets and business aircraft, where simplicity outweighs weight." },
      { h: "Cascade-type reversers", p: "A cascade reverser does not touch the hot core at all. When it deploys, the outer cowl slides backwards, blocker doors close off the bypass duct, and the cold fan air is forced out sideways through rows of angled vanes called cascades, which turn it forward. Because the fan stream carries most of the thrust on a high-bypass engine, this reverses most of the engine's push while leaving the hot core alone. The mechanism is light and reliable, which is why it is the standard reverser on modern airliners." },
      { h: "Fan reversers on turbofans and operation", p: "On a high-bypass turbofan, reversing the fan stream is enough — the cold bypass air makes the large majority of the thrust, so turning it forward gives a strong retarding force without the heat and weight of reversing the core. In operation the pilot pulls the reverse levers after touchdown, the translating cowl slides back, the blocker doors deploy, and the fan air rushes forward through the cascades. Engine power is then raised to increase the reverse force, and the reversers are stowed again before taxi speed." },
      { h: "Comparing the three types", p: "Clamshell and bucket reversers are simple and work on the whole jet, but they are heavy and hot. Cascade reversers are lighter and cooler because they only handle fan air, but they only suit bypass engines and need a sliding cowl and blocker doors. Fan reversers are really the same cascade idea applied to the bypass stream, and they dominate today because high-bypass engines dominate. The exam point is simple: match the reverser to the engine — hot-stream doors for pure jets, cold-stream cascades for high-bypass fans." },
    ],
    takeaways: [
      "Clamshell/bucket doors block and deflect the hot core jet",
      "Cascade reversers turn the cold fan stream forward through angled vanes",
      "Modern airliners reverse the fan stream, which carries most of the thrust",
      "Match the reverser to the engine: hot doors for jets, cascades for bypass fans",
    ],
    keyTerms: [
      { t: "Clamshell reverser", d: "Two doors that swing across the exhaust and deflect the hot jet forward." },
      { t: "Cascade reverser", d: "A reverser that routes fan air through forward-facing vaned cascades." },
      { t: "Blocker door", d: "A door that closes the bypass duct so fan air is forced through the cascades." },
      { t: "Translating cowl", d: "The outer nacelle section that slides backwards to uncover the reverser cascades." },
    ],
    applications: [
      "Cascade reversers are standard on high-bypass airliner engines.",
      "Business jets and older aircraft often keep clamshell or bucket reversers.",
      "Mechanics check blocker doors and cascade vanes for wear at every heavy check.",
    ],
  },
  "5.9": {
    overview:
      "An afterburner is the simplest way to get a large burst of extra thrust: burn more fuel in the exhaust, in the oxygen the core did not use. The thrust gain is dramatic and so is the fuel bill, which is why afterburners belong to fighters and to short bursts, not to everyday airline flying.",
    sections: [
      { h: "Principle of afterburner (reheat)", p: "The gas leaving the turbine still contains oxygen, because the combustor burns its fuel with far more air than needed. An afterburner, also called reheat, sprays extra fuel into this hot, oxygen-rich stream in the jet pipe and burns it there. The added heat raises temperature and jet velocity, so the same engine makes much more thrust. The core is untouched — the extra burning happens downstream of the turbine, which is why the hotter gas does not damage the turbine. It is simple, with a brutal fuel cost." },
      { h: "Construction", p: "An afterburner is built into the jet pipe behind the turbine. Spray bars ring the duct and inject fuel as a fine mist. Flame holders — V-shaped gutters or bluff bodies — sit downstream and create slow, hot recirculation zones that anchor the flame, as in the main combustor. Because the burning gas expands hugely, the nozzle must open wide, so afterburners are always paired with a variable area nozzle. The jet pipe walls are cooled and shielded, since the flame is far hotter than the metal could survive." },
      { h: "Performance gains and fuel penalty", p: "Lighting the afterburner can add up to about 50% more thrust from the same engine, which is why fighters use it for short-runway take-off, supersonic dash and combat. The price is fuel flow several times the dry rate, so the extra thrust lasts only minutes. Fuel burn per unit thrust is far worse in reheat than in dry power, because heat added at low pressure converts poorly to work. Pilots therefore use reheat sparingly, in short bursts, and airliners do not fit it at all." },
      { h: "Lighting and controlling reheat", p: "Lighting an afterburner is not like opening a fuel tap. Fuel must be sprayed, mixed and ignited in a stream moving at hundreds of metres per second, and the nozzle must open in step or back pressure will surge the engine. The control system sequences this: open the nozzle, start the fuel, ignite it, then meter fuel to the selected level. A failed light-up wastes fuel and can cause a surge, so the system watches pressures and temperatures and cuts the fuel if the flame does not catch." },
    ],
    takeaways: [
      "Afterburning burns extra fuel in the turbine exhaust's unused oxygen",
      "Spray bars, flame holders and a variable nozzle make reheat work",
      "Thrust can rise by up to about 50%, for several times the fuel flow",
      "Reheat is for short military bursts, never for economical cruise",
    ],
    keyTerms: [
      { t: "Afterburner (reheat)", d: "A second combustor in the jet pipe that burns extra fuel in the turbine exhaust." },
      { t: "Spray bar", d: "A ring of fuel injectors that sprays fuel into the jet pipe for reheat." },
      { t: "Flame holder", d: "A gutter or bluff body that creates a slow recirculation zone to anchor the reheat flame." },
      { t: "Dry thrust", d: "The engine's thrust without afterburning — the normal maximum." },
    ],
    applications: [
      "Fighters light reheat for take-off, supersonic dash and combat manoeuvres.",
      "The variable nozzle must open in step with reheat or the engine can surge.",
      "Airliners never fit afterburners — the fuel penalty destroys their economics.",
    ],
  },
  "5.10": {
    overview:
      "Afterburning is not the only way to squeeze more thrust from an engine. Injecting water or water–methanol cools the air and raises its mass flow, burning fuel in the bypass stream adds thrust without touching the core, and a ducted fan adds thrust of its own. Each method trades a gain against weight, complexity or fuel.",
    sections: [
      { h: "Water and water–methanol injection", p: "On a hot day the air is thin, mass flow falls and thrust falls. Injecting water into the inlet or combustor cools the air as it evaporates, making it denser, so more mass flows through — and thrust depends on mass flow. The water lets more fuel burn without exceeding the turbine limit. Methanol is mixed with the water for two reasons: it stops the mixture freezing, and it burns, adding a little energy. The boost lasts only while the tank lasts — a minute or two, enough for take-off." },
      { h: "Bypass burning and ducted fans", p: "Bypass burning means burning fuel in the bypass stream — the afterburner idea applied to the cold fan air instead of the hot core exhaust. It adds thrust without disturbing the core, but needs its own burners and a nozzle for the hotter bypass flow. A ducted fan takes a different route: a large fan in a duct moves a big mass of air slowly, producing thrust efficiently without extra burning. Both add thrust, but both add weight and complexity, so they are used only where the mission justifies them." },
      { h: "Comparison of augmentation methods", p: "Afterburning gives the biggest thrust gain — up to about 50% — but at a huge fuel cost and only for minutes, which suits fighters. Water and water–methanol injection give a modest gain, perhaps enough to restore hot-day take-off thrust, at the cost of a tank, pumps and plumbing that are dead weight afterwards. Bypass burning sits between the two, and ducted fans give efficient thrust all the time. The right choice depends on the mission: a short military burst, a hot-day take-off, or efficient everyday cruise." },
      { h: "Why airliners use none of these", p: "Modern high-bypass engines are simply sized to make enough thrust without help, so airliners carry no afterburner, no water tank and no bypass burner. Augmentation's weight and complexity would cost fuel on every flight to save it on none. Water injection was once common on early jets and piston airliners, when engines were marginal on hot days, but better engines made it obsolete. Augmentation survives where a short burst of thrust is worth almost any price — military aviation — and as a textbook comparison." },
    ],
    takeaways: [
      "Water injection cools the air, raising density, mass flow and thrust",
      "Methanol adds antifreeze protection and a little fuel energy",
      "Bypass burning adds thrust outside the core; ducted fans add it efficiently",
      "Afterburning gives the biggest gain; water injection the cheapest modest gain",
    ],
    keyTerms: [
      { t: "Water injection", d: "Spraying water into the inlet or combustor to cool the air and raise mass flow." },
      { t: "Water–methanol injection", d: "Water mixed with methanol, which stops freezing and adds fuel energy." },
      { t: "Bypass burning", d: "Burning fuel in the bypass stream to add thrust without touching the core." },
      { t: "Ducted fan", d: "A fan inside a duct that moves a large mass of air slowly for efficient thrust." },
    ],
    applications: [
      "Early jet and piston airliners used water injection for hot-day take-offs.",
      "Fighters choose afterburning for a large, short thrust burst.",
      "Modern airliners are sized for dry thrust and carry no augmentation system.",
    ],
  },
  "5.11": {
    overview:
      "A jet engine is loud, and the noise comes from several places at once — the jet, the fan, the compressor and the turbine each make their own sound. Quieter engines matter to the people who live near airports, so engineers attack each source with a different tool: shaped nozzles, sound-absorbing liners, retrofit kits and the rules that set the limits.",
    sections: [
      { h: "Sources of engine noise", p: "The loudest noise at take-off is usually jet mixing noise: the fast exhaust shears against the still air outside, and the turbulent mixing makes a deep roar. The fan makes a higher whine and, at high tip speeds, a buzzsaw tone. The compressor adds its own whine, the turbine a higher hiss, and the combustor a low rumble. Each source dominates at a different power setting — jet noise at take-off, fan noise on approach — so a quiet engine must be attacked source by source." },
      { h: "Noise suppression nozzles", p: "A plain round nozzle lets the fast jet meet still air along a sharp boundary, making violent, noisy mixing. Corrugated and lobed nozzles break that boundary into fingers of fast and slow air that mix gradually and quietly. Chevrons — saw-tooth serrations on the trailing edge of nacelles — do the same job: the teeth stir the two streams together in vortices instead of one shear layer. The result is a cut in low-frequency jet noise for a small thrust penalty — why chevrons are familiar on airliner nacelles." },
      { h: "Acoustic liners, hush kits and noise regulations", p: "Acoustic liners are honeycomb panels with a perforated face, built into the inlet and bypass duct, that absorb fan and compressor tones before they escape. Hush kits are retrofit packages for older engines — typically a mixer nozzle and liners — that bring them closer to modern limits without replacing the engine. Behind all of this sit international noise rules, which set maximum noise levels by aircraft weight and require new designs to be quieter than the last generation. Meeting those rules is a design requirement, not an afterthought." },
      { h: "Why quiet is hard", p: "Every noise fix costs something. Chevrons and mixers add a little drag and cost some thrust; liners add weight and take up nacelle space; hush kits add weight to an old airframe. The biggest quieting step was not a silencer but the high-bypass fan itself, which makes thrust from slow air instead of a fast jet and cut jet noise. Engineers therefore balance noise against fuel burn, weight and cost — the quietest engine is not always the best aeroplane, and the rules set the floor, not the ceiling." },
    ],
    takeaways: [
      "Jet mixing noise dominates at take-off; fan noise dominates on approach",
      "Lobed nozzles and chevrons mix the jet gradually, cutting low-frequency noise",
      "Acoustic liners absorb fan and compressor tones inside the nacelle",
      "International noise rules set the limits each new design must meet",
    ],
    keyTerms: [
      { t: "Jet mixing noise", d: "The deep roar made where the fast exhaust shears against still outside air." },
      { t: "Chevron", d: "A saw-tooth serration on a nozzle edge that mixes the jet quietly." },
      { t: "Acoustic liner", d: "A perforated honeycomb panel inside the duct that absorbs sound." },
      { t: "Hush kit", d: "A retrofit mixer-and-liner package that quiets an older engine." },
    ],
    applications: [
      "Chevron nozzles are visible on many modern airliner engines.",
      "Acoustic liners line the inlets and bypass ducts of airliner nacelles.",
      "Airports enforce noise limits that decide which aircraft may operate at night.",
    ],
  },
  "5.12": {
    overview:
      "Besides thrust, an engine produces exhaust gases — some harmless, some not. Carbon monoxide, nitrogen oxides, unburned fuel, smoke and carbon dioxide each come from a different part of the combustion story, and each is controlled differently. Clean combustion is now as much a design goal as thrust or fuel burn.",
    sections: [
      { h: "Pollutants (CO, NOx, UHC, smoke, CO₂)", p: "Carbon monoxide and unburned hydrocarbons come from incomplete burning, and they appear most at low power — idling and taxiing — when the combustor is cool and burning is incomplete. Nitrogen oxides form at the opposite end: at high power, the very hot flame splits nitrogen from the air and binds it to oxygen, so harder working makes more NOx. Smoke is fine soot from fuel-rich pockets. Carbon dioxide is different: the inevitable product of burning fuel, proportional to the fuel burned, and the main greenhouse gas from aviation." },
      { h: "Emission control technologies", p: "Lean-burn combustors run the flame with more air than needed, which lowers peak flame temperature and cuts NOx sharply — but a lean flame is harder to keep lit. Staged combustors solve this by burning in stages: a rich pilot stage keeps the flame stable at low power, and a lean main stage takes over at high power, where NOx matters. Better atomisation also helps, because fine droplets mix and burn completely, cutting smoke, CO and unburned fuel. Together these techniques let a modern combustor be both clean and stable." },
      { h: "Environmental regulations and sustainable fuels", p: "International rules set limits on how much NOx, smoke, CO and unburned fuel an engine may emit, and each new generation must beat the last. Airlines also face pressure on carbon dioxide, which no combustor trick can remove, because CO₂ scales with fuel burn. The answer being adopted is sustainable aviation fuel — fuel made from waste oils, crops or captured carbon — usable in existing engines, cutting the fuel's lifecycle CO₂. It costs more today, but it is the main route to cleaner flying without a redesign." },
      { h: "The trade-offs of clean combustion", p: "Cutting one pollutant raises another — the trade is the lesson. Running lean cuts NOx but risks flame-out and raises CO at low power; running rich keeps the flame stable but makes smoke and NOx. The staged combustor exists to escape this trap, giving each condition its own best flame. Likewise, a bigger, more efficient engine burns less fuel and makes less CO₂ per passenger, even if its peak temperatures push NOx up — which is why emissions are judged across the whole flight, not by one number alone." },
    ],
    takeaways: [
      "CO and UHC come from incomplete burning at low power; NOx from hot flames at high power",
      "Smoke is soot from fuel-rich pockets; CO₂ scales directly with fuel burned",
      "Lean-burn and staged combustors cut NOx while keeping the flame stable",
      "Sustainable fuels cut lifecycle CO₂ in existing engines",
    ],
    keyTerms: [
      { t: "NOx", d: "Nitrogen oxides, formed when the hot flame binds nitrogen from the air with oxygen." },
      { t: "UHC", d: "Unburned hydrocarbons — fuel that passes through the engine without burning." },
      { t: "Lean-burn", d: "Burning with excess air to lower flame temperature and cut NOx." },
      { t: "Sustainable aviation fuel (SAF)", d: "Fuel made from waste or renewable sources that cuts lifecycle CO₂." },
    ],
    applications: [
      "Staged combustors are standard on modern airliner engines.",
      "Airports measure local air quality, where idle CO and UHC matter most.",
      "Airlines are blending sustainable fuel into normal operations.",
    ],
  },
};

export const QUIZ_5 = {
  "5.1": [
    { q: "The main job of the exhaust system is to…", options: ["Convert the turbine's remaining pressure into a fast jet","Cool the compressor","Store fuel","Drive the fan"], answer: 0,
      explain: "The exhaust turns the gas's remaining pressure into jet velocity — that velocity is what makes thrust." },
    { q: "What does the exhaust cone do inside the tail pipe?", options: ["Burns fuel","Pumps oil","Keeps the flow attached and even around the turbine bearing housing","Measures temperature"], answer: 2,
      explain: "The tapered cone fills the centre of the duct and smooths the gas around the bearing housing." },
    { q: "Why are exhaust parts made from heat-resistant nickel alloys?", options: ["They are cheaper","They need no maintenance","They are lighter than air","They keep their strength in the hottest gas stream of the aircraft"], answer: 3,
      explain: "The exhaust sees the hottest gas in the aircraft, so ordinary metal would soften — heat-resistant alloys hold their strength." },
  ],
  "5.2": [
    { q: "A convergent nozzle can accelerate gas up to…", options: ["Twice the speed of sound","The local speed of sound, and no faster","Zero velocity","Any speed if pressure is high enough"], answer: 1,
      explain: "In a converging duct the flow cannot exceed Mach 1 — extra pressure cannot push it supersonic." },
    { q: "For air (γ = 1.4), the critical pressure ratio at which a convergent nozzle chokes is…", options: ["0.528","1.89","0.25","1.00"], answer: 0,
      explain: "Critical p*/p0 = (2/(γ+1))^(γ/(γ−1)) = 0.528 for air, so the nozzle chokes when the pressure ratio exceeds about 1.89." },
    { q: "A convergent nozzle with stagnation pressure 150 kPa and ambient pressure 101.3 kPa is…", options: ["Choked, because the ratio exceeds 1.89","Blocked","Unchoked, because the ratio 1.48 is below 1.89","Supersonic"], answer: 2,
      explain: "150/101.3 = 1.48, below the choking ratio of 1.89, so the nozzle is unchoked and exit pressure equals ambient." },
  ],
  "5.3": [
    { q: "In a CD nozzle, the gas becomes supersonic in the…", options: ["Converging section","Tail pipe","Combustor","Diverging section, after the sonic throat"], answer: 3,
      explain: "The flow goes sonic at the throat, then accelerates further as area increases in the diverging section." },
    { q: "A CD nozzle is over-expanded when its exit pressure is…", options: ["Equal to ambient","Below ambient pressure","Above ambient pressure","Zero"], answer: 1,
      explain: "Over-expansion means the jet was squeezed below ambient pressure, so shocks form and flow can separate." },
    { q: "The design exit Mach number of a CD nozzle is set mainly by…", options: ["The fuel flow","The oil pressure","The area ratio Ae/At","The inlet temperature"], answer: 2,
      explain: "The area–Mach relation ties exit Mach number to the ratio of exit area to throat area — for Mach 2.0 it is 1.69." },
  ],
  "5.4": [
    { q: "A variable area nozzle is needed mainly because…", options: ["One fixed area cannot suit take-off, cruise and supersonic flight","Fixed nozzles are illegal","It saves oil","It cools the cabin"], answer: 0,
      explain: "Each flight condition wants a different nozzle area — a fixed nozzle is always a compromise." },
    { q: "Variable nozzles usually change area using…", options: ["Moving petals driven by actuators","Changing the fuel type","A bigger tail pipe","Water injection"], answer: 0,
      explain: "Overlapping metal petals slide in or out like an iris, changing throat and exit area together." },
    { q: "If a nozzle is too small for the exhaust flow, the result is…", options: ["Higher thrust","Less noise","Cooler exhaust","Rising back pressure that can push the compressor towards surge"], answer: 3,
      explain: "A too-small nozzle raises back pressure into the turbine and compressor, risking surge and losing thrust." },
  ],
  "5.5": [
    { q: "An ejector nozzle increases thrust by…", options: ["Burning more fuel","Using the primary jet to entrain and mix in secondary air, adding mass","Cooling the turbine","Reducing the nozzle area"], answer: 1,
      explain: "The fast primary jet drags in slower secondary air; the mixed jet has more mass, and thrust grows with mass flow." },
    { q: "In an ejector nozzle, the primary flow is…", options: ["Cool outside air","The fuel spray","The hot, fast core exhaust","The oil flow"], answer: 2,
      explain: "The primary flow is the hot core exhaust; the secondary flow is the cooler outside air it entrains." },
    { q: "Ejector nozzles are used only on specialist aircraft because…", options: ["They never work","They need no air","They are banned","Their shroud adds weight and drag, and mixing losses eat the gain at cruise"], answer: 3,
      explain: "The shroud's weight and drag plus mixing losses outweigh the benefit for most subsonic aircraft." },
  ],
  "5.6": [
    { q: "Boat-tail drag is caused by…", options: ["Suction on the tapered rear of a nacelle near the jet","Friction in the tail pipe","The landing gear","Fuel weight"], answer: 0,
      explain: "The tapered rear sits in a low-pressure region near the jet, and that suction pulls backwards." },
    { q: "Base drag appears when the rear of the aircraft is…", options: ["Sharply pointed","Cut off blunt, leaving separated low-pressure flow behind it","Made of aluminium","Painted white"], answer: 1,
      explain: "A blunt base leaves a dead, low-pressure zone behind it that drags the aircraft back." },
    { q: "Installed thrust is less than test-stand thrust because…", options: ["The engine is weaker on the aircraft","The pilot throttles back","Inlet losses, bleed air, nacelle drag and jet interference all subtract from it","Fuel is heavier"], answer: 2,
      explain: "Installation losses — inlet, bleed, nacelle and boat-tail drag, and interference — all reduce the thrust the aircraft feels." },
  ],
  "5.7": [
    { q: "Thrust reversal is most valuable…", options: ["In cruise","While taxiing","During take-off","Just after touchdown, at high speed, especially on wet or short runways"], answer: 3,
      explain: "Reverse thrust is strongest at high speed after touchdown and does not depend on tyre grip, which is poor on wet runways." },
    { q: "Thrust reversers are prevented from deploying in flight by…", options: ["Ground-only interlocks such as weight-on-wheels, with fail-safe stowing","The pilot's memory","The fuel valve","The landing gear doors"], answer: 0,
      explain: "In-flight deployment would destroy lift and control, so the system is locked out until the aircraft is on the ground and fails safe to stowed." },
    { q: "At low speed after landing, reversers are stowed because…", options: ["They stop working","The reversed jet can stir up debris and hot gas that the engine may ingest","The brakes take over automatically","The runway ends"], answer: 1,
      explain: "At low speed the forward-deflected jet can throw up debris and exhaust gas that the intake can suck back in." },
  ],
  "5.8": [
    { q: "A clamshell (bucket) reverser works by…", options: ["Turning fan air through cascades","Stopping the engine","Swinging doors across the exhaust to deflect the hot jet forward","Cooling the nozzle"], answer: 2,
      explain: "Two doors swing into the hot core jet and deflect it forward and outward." },
    { q: "A cascade reverser reverses mainly the…", options: ["Hot core jet","Oil flow","Fuel flow","Cold bypass (fan) stream, turned forward through angled vanes"], answer: 3,
      explain: "Blocker doors close the bypass duct and force fan air out through forward-facing cascade vanes." },
    { q: "Modern high-bypass airliners reverse the fan stream because…", options: ["The core makes no thrust","The fan stream carries most of the thrust, so reversing it gives a strong retarding force","It is quieter only","The core cannot be reversed"], answer: 1,
      explain: "On a high-bypass engine the cold fan stream makes most of the thrust, so turning it forward reverses most of the push." },
  ],
  "5.9": [
    { q: "An afterburner produces extra thrust by…", options: ["Burning extra fuel in the jet pipe using oxygen left in the turbine exhaust","Adding a second compressor","Cooling the exhaust","Reducing fuel flow"], answer: 0,
      explain: "The core exhaust still holds unused oxygen, so extra fuel burned in the jet pipe adds heat and jet velocity." },
    { q: "A flame holder in an afterburner exists to…", options: ["Cool the fuel","Measure temperature","Create a slow recirculation zone that anchors the flame in the fast gas stream","Open the nozzle"], answer: 2,
      explain: "Without a slow, hot recirculation zone the fast-moving gas would blow the reheat flame out." },
    { q: "The main drawback of afterburning is…", options: ["It reduces thrust","It cannot be switched off","It cools the engine","Fuel flow several times the dry rate, so it can only be used in short bursts"], answer: 3,
      explain: "Reheat can add up to about 50% more thrust, but at several times the fuel flow — affordable only for minutes." },
  ],
  "5.10": [
    { q: "Water injection increases thrust mainly by…", options: ["Adding heat","Cooling the air so it is denser, raising mass flow through the engine","Reducing mass flow","Cooling the cabin"], answer: 1,
      explain: "Evaporating water cools the air, raising its density and mass flow — and thrust depends on mass flow." },
    { q: "Methanol is mixed with injection water because it…", options: ["Adds colour","Increases drag","Cools the oil","Stops the mixture freezing and adds a little fuel energy"], answer: 3,
      explain: "Methanol is antifreeze for the mixture and, being combustible, contributes a little fuel energy." },
    { q: "Compared with afterburning, water injection gives…", options: ["A modest gain that restores hot-day take-off thrust, at the cost of a tank that empties","A bigger thrust gain","No thrust gain","Permanent thrust"], answer: 0,
      explain: "Water injection restores thrust lost to hot, thin air, but the boost lasts only while the tank lasts — a minute or two." },
  ],
  "5.11": [
    { q: "The dominant engine noise at take-off is usually…", options: ["Fan whine","Combustor rumble","Jet mixing noise from the fast exhaust shearing against still air","Turbine hiss"], answer: 2,
      explain: "The turbulent mixing of the fast jet with still air makes the deep roar that dominates take-off noise." },
    { q: "Chevrons on a nozzle reduce noise by…", options: ["Adding thrust","Stirring the jet and outside air together gradually in small vortices","Cooling the turbine","Blocking the exhaust"], answer: 1,
      explain: "The saw-tooth teeth mix the two streams in small, controlled vortices instead of one large, noisy shear layer." },
    { q: "Acoustic liners reduce noise by…", options: ["Absorbing fan and compressor tones inside the duct with perforated honeycomb panels","Adding fuel","Slowing the aircraft","Sealing the nozzle"], answer: 0,
      explain: "Perforated honeycomb panels built into the inlet and bypass duct absorb sound before it escapes." },
  ],
  "5.12": [
    { q: "Carbon monoxide and unburned hydrocarbons appear most…", options: ["At high power","When the engine is off","In cruise only","At low power (idle and taxi), when the combustor is cool and burning is incomplete"], answer: 3,
      explain: "At low power the cool combustor burns incompletely, leaving CO and unburned fuel in the exhaust." },
    { q: "Nitrogen oxides (NOx) form mainly…", options: ["At low power","In the fuel tank","At high power, when the very hot flame binds nitrogen from the air with oxygen","In the oil system"], answer: 2,
      explain: "NOx forms at high flame temperatures, so the harder the engine works, the more NOx it makes." },
    { q: "A staged combustor cuts emissions by…", options: ["Burning more fuel","Using a rich pilot stage for stability at low power and a lean main stage at high power","Removing the turbine","Cooling the exhaust"], answer: 1,
      explain: "Staging gives each condition its own best flame — stable and rich when needed, lean and cool where NOx matters." },
  ],
};

export const EXTRA_5 = {
  "5.2": {
    myth: { claim: "If you raise the pressure behind a convergent nozzle enough, the exhaust will eventually go supersonic.",
      truth: "It will not. A convergent nozzle can only accelerate gas up to the local speed of sound at its throat. Past the choking point, extra pressure raises the mass flow and the exit pressure, but the exit velocity stays sonic — the extra energy appears as pressure thrust, not more speed. Only a diverging section after the throat can take the flow supersonic." },
    deepDives: [
      { t: "Why 0.528 is not a magic number", p: "The critical ratio 0.528 comes from the gas properties: (2/(γ+1)) raised to γ/(γ−1). For air γ = 1.4 gives 0.528, but a gas with a different γ chokes at a different ratio. The deeper point is that choking is a property of compressible flow itself — when the flow reaches sonic speed, pressure signals can no longer travel upstream against the flow, so the nozzle cannot 'know' that the outside pressure has fallen further." },
      { t: "Pressure thrust is real thrust", p: "Students sometimes dismiss the (pe − pa)·Ae term as a correction, but on a choked nozzle at high power it is a genuine part of the push — the unbalanced pressure acting on the nozzle walls. In the worked example it adds about 0.8 kN to 27.4 kN of momentum thrust. It is small there because the exit pressure is only just above ambient; on a highly choked nozzle at altitude it can be a much larger share." },
    ],
  },
  "5.3": {
    myth: { claim: "A CD nozzle designed for Mach 2 will give Mach 2 thrust at any altitude.",
      truth: "It will not. A CD nozzle is designed for one exit pressure, and it only delivers its design performance at the altitude where ambient pressure matches that exit pressure. Lower down it is over-expanded and loses thrust to shocks and separation; higher up it is under-expanded and wastes expansion outside the nozzle. That is why fighters use variable nozzles and rockets accept off-design loss." },
    deepDives: [
      { t: "The throat decides the flow, the exit decides the speed", p: "It helps to separate the two jobs of a CD nozzle. The throat, where the flow goes sonic, fixes the mass flow for a given stagnation pressure and temperature — nothing downstream can change it. The divergent section then fixes the exit Mach number through its area ratio alone. So a designer picks the throat for the mass flow the engine must pass, and picks the exit area for the Mach number the mission needs." },
      { t: "Why rockets have enormous nozzles", p: "A rocket climbing into near-vacuum wants its exhaust expanded to a very low exit pressure, which needs a very large area ratio — hence the huge bell nozzles on upper-stage engines. The same nozzle at sea level would be grossly over-expanded, with shocks and separation inside it. Rocket designers accept that sea-level loss because most of the burn happens high up, where the big bell pays off." },
    ],
  },
  "5.8": {
    myth: { claim: "Thrust reversers work by stopping the engine and spinning it backwards.",
      truth: "Nothing spins backwards. The engine keeps running forwards and making thrust; the reverser simply deflects that thrust forward — through blocker doors and cascade vanes on a fan engine, or swing-out doors on the hot jet. The engine's rotation never reverses, and the pilot actually raises power after deploying the reverser to make the retarding force stronger." },
    deepDives: [
      { t: "Why the fan stream, not the core", p: "On a high-bypass engine the cold fan stream carries most of the thrust, so reversing it captures most of the retarding force while leaving the hot core completely alone. That keeps the reverser cool, light and simple — no doors have to survive turbine exhaust temperatures. It is the same logic as the engine itself: do the work with a large mass of cool air rather than a small mass of hot gas." },
      { t: "The stow-before-taxi rule", p: "Reversers are stowed before the aircraft slows to taxi speed for a practical reason: at low speed the forward-deflected jet blows debris, dust and hot gas across the ground, and the intake — now moving slowly — can suck that mixture back in, damaging the fan and compressor. The rule protects the engine from its own exhaust." },
    ],
    caseStudy: {
      title: "Why every airliner reverses its fan, not its core", tag: "Design evolution",
      context: "Early jet airliners used pure turbojets and low-bypass engines, and their reversers — clamshell and bucket doors — blocked the whole hot exhaust.",
      challenge: "As bypass ratios grew, most of the thrust moved into the cold fan stream, while the hot core shrank to a small part of the total push.",
      approach: "Designers stopped trying to reverse the hot core and instead fitted cascade reversers to the bypass duct: blocker doors close the duct and fan air exits forward through angled vanes.",
      finding: "Reversing the fan stream captures most of the thrust with a lighter, cooler mechanism that never touches the hot exhaust.",
      outcome: "Cascade fan reversers became the standard on high-bypass airliners, while hot-stream doors survive only on low-bypass and business-jet engines.",
    },
  },
  "5.9": {
    myth: { claim: "Afterburners are just a bigger fuel pump — any engine can have one fitted.",
      truth: "An afterburner needs far more than fuel: a lengthened jet pipe with spray bars and flame holders, a variable area nozzle that opens in step with reheat, cooled walls that survive a much hotter flame, and a control system that sequences lighting without surging the engine. It is a major engine variant, not a bolt-on, and it only makes sense where a short thrust burst is worth a huge fuel bill." },
    deepDives: [
      { t: "Why reheat fuel is so thirsty", p: "Heat added in the afterburner is added at low pressure, after the gas has already expanded through the turbine. Thermodynamics says heat added at low pressure converts to work far less efficiently than heat added at high pressure in the main combustor. That is the real reason reheat fuel flow is several times the dry rate for only about 50% more thrust — the energy is there, but the cycle cannot use it well." },
    ],
  },
  "5.11": {
    myth: { claim: "Jet noise is just the engine being loud — there is nothing to design about it.",
      truth: "Noise is designed, source by source. The high-bypass fan itself was the biggest quieting step ever, because slow air is quieter than a fast jet. After that, chevrons and lobed mixers smooth the jet's mixing, acoustic liners absorb fan tones inside the nacelle, and hush kits retrofit older engines. Modern airliners are dramatically quieter than early jets precisely because each source was attacked separately." },
    deepDives: [
      { t: "Chevrons: a small tooth with a big effect", p: "A chevron looks trivial — a row of triangular teeth on the nozzle edge — but it changes how the jet mixes. Instead of one sharp boundary between fast exhaust and still air, the teeth generate small, controlled vortices that fold the two streams together gradually. The violent, large-scale mixing that makes low-frequency roar is broken up, and the noise falls for a thrust cost so small that the trade is worth making on airliner after airliner." },
    ],
    caseStudy: {
      title: "How the chevron quieted the airliner", tag: "Design evolution",
      context: "Early high-bypass engines were much quieter than turbojets, but jet mixing noise at take-off still dominated what communities near airports heard.",
      challenge: "Cutting that noise without adding a heavy silencer or giving up thrust, on engines already flying in large numbers.",
      approach: "Engineers serrated the trailing edge of the nozzle into chevrons, so the exhaust and the outside air mix in small, controlled vortices instead of one violent shear layer.",
      finding: "Low-frequency jet noise fell noticeably for a very small thrust and drag penalty, with no moving parts and little extra weight.",
      outcome: "Chevrons became a familiar sight on modern airliner nacelles, and the same mixing idea spread to lobed mixers and other quiet-nozzle designs.",
    },
  },
  "5.12": {
    myth: { claim: "If an engine burns its fuel completely, it makes no pollution at all.",
      truth: "Complete burning removes CO, unburned fuel and smoke — but it cannot remove carbon dioxide, which is the direct product of burning carbon fuel, and the hottest, most complete flames make the most nitrogen oxides. Clean combustion is therefore a balancing act, not a single fix: staged and lean-burn combustors trade flame temperature against stability, and only a different fuel can cut the CO₂ itself." },
    deepDives: [
      { t: "The NOx–CO seesaw", p: "The hardest fact in combustor design is that the two main pollutants pull in opposite directions. Hot, vigorous burning destroys CO and unburned fuel but creates NOx; cool, gentle burning avoids NOx but leaves CO and unburned fuel behind. There is no single flame temperature that is best for both. That is exactly why staged combustors exist: they give low power one flame and high power another, instead of asking one flame to do both jobs." },
    ],
  },
};

export const VIDEOS_5 = {
  // Reused GTEM video IDs only, with their exact GTEM titles.
  "5.1": [{ id: "ZVmusVOdcOI", title: "Gas Turbine Exhaust Nozzles" }],
  "5.2": [{ id: "ZVmusVOdcOI", title: "Gas Turbine Exhaust Nozzles" }],
  "5.3": [{ id: "ZVmusVOdcOI", title: "Gas Turbine Exhaust Nozzles" }],
  "5.4": [{ id: "HRC6sSns8G8", title: "Why Wider Pipes Make Things Faster?" }],
  "5.5": [{ id: "gkyVZxtsubM", title: "How the Lockheed SR-71 Blackbird Works" }],
  "5.6": [{ id: "ETEftYyfebY", title: "Keel to Wire: How a U.S. Aircraft Carrier Actually Works", start: 604 }],
  "5.7": [{ id: "s5EDKCIKll0", title: "Cascade Thrust Reverser Operation" }],
  "5.8": [{ id: "s5EDKCIKll0", title: "Cascade Thrust Reverser Operation" }],
  "5.9": [
    { id: "g3awv7eeubA", title: "How an Afterburner Works (Captain Joe)" },
    { id: "6Z0CDZ_9cWo", title: "Thrust Augmentation" },
  ],
  "5.10": [
    { id: "ZVYM0awvTS4", title: "Water Injection — Restoring Thrust" },
    { id: "HeiPmZvO7gg", title: "Water-Methanol Injection" },
  ],
  "5.11": [{ id: "WxVLstXwXl4", title: "Why Boeing Abandoned Its Famous Engine Design for the 777X" }],
  "5.12": [{ id: "XPGA4xj6d3I", title: "ICAO Annex 16 Environmental Protection: 5 Minutes" }],
};
