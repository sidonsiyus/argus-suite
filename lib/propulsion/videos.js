// Aerospace Propulsion — curated YouTube videos per session, keyed by session id → [{ id, title, start? }].
// Every session has at least one real, verified video. 28 sessions reuse IDs from lib/gtem/videos.js
// (verified there); the other 32 were found by searching YouTube for the session topic and verified by
// opening the watch page / oEmbed (title and channel checked). `start` (seconds) deep-links into a long
// video or a chapter, e.g. a ram-compression chapter or a compression-test section.
// Authored per unit in lib/propulsion/fragments/unitN.js; merged here.
import { VIDEOS_1 } from "./fragments/unit1";
import { VIDEOS_2 } from "./fragments/unit2";
import { VIDEOS_3 } from "./fragments/unit3";
import { VIDEOS_4 } from "./fragments/unit4";
import { VIDEOS_5 } from "./fragments/unit5";

export const VIDEOS = { ...VIDEOS_1, ...VIDEOS_2, ...VIDEOS_3, ...VIDEOS_4, ...VIDEOS_5 };
