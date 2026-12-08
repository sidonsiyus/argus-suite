// Aerospace Propulsion — per-session knowledge-check questions, keyed by session id.
// Shape: { q, options: [...], answer: <index>, explain }.
// Authored per unit in lib/propulsion/fragments/unitN.js; merged here.
import { QUIZ_1 } from "./fragments/unit1";
import { QUIZ_2 } from "./fragments/unit2";
import { QUIZ_3 } from "./fragments/unit3";
import { QUIZ_4 } from "./fragments/unit4";
import { QUIZ_5 } from "./fragments/unit5";

export const QUIZ = { ...QUIZ_1, ...QUIZ_2, ...QUIZ_3, ...QUIZ_4, ...QUIZ_5 };
