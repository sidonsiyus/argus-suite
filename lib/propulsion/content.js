// Aerospace Propulsion — deep per-session lessons, keyed by session id.
// Seeds every session from the curriculum (overview + sections + takeaways)
// so the platform is fully navigable; richer hand-authored content is layered
// in per unit (lib/propulsion/fragments/unitN.js) and simply overrides the matching id below.
import { ALL_SESSIONS } from "./curriculum";
import { DETAIL_1 } from "./fragments/unit1";
import { DETAIL_2 } from "./fragments/unit2";
import { DETAIL_3 } from "./fragments/unit3";
import { DETAIL_4 } from "./fragments/unit4";
import { DETAIL_5 } from "./fragments/unit5";

function seed(s) {
  return {
    overview: s.summary,
    sections: s.points.map((p) => ({ h: p.t, p: p.d })),
    takeaways: s.points.map((p) => p.t),
  };
}

const SEED = Object.fromEntries(ALL_SESSIONS.map((s) => [s.id, seed(s)]));

const OVERRIDES = { ...DETAIL_1, ...DETAIL_2, ...DETAIL_3, ...DETAIL_4, ...DETAIL_5 };

export const DETAIL = { ...SEED, ...OVERRIDES };
