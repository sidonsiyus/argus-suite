// Aerospace Propulsion — curated YouTube videos per session, keyed by session id → [{ id, title }].
// IDs are reused only from lib/gtem/videos.js (verified there); each is a reputable aviation/engineering source.
// Missing entries fall back to a "search on YouTube" link for the topic.
// Authored per unit in lib/propulsion/fragments/unitN.js; merged here.
import { VIDEOS_1 } from "./fragments/unit1";
import { VIDEOS_2 } from "./fragments/unit2";
import { VIDEOS_3 } from "./fragments/unit3";
import { VIDEOS_4 } from "./fragments/unit4";
import { VIDEOS_5 } from "./fragments/unit5";

export const VIDEOS = { ...VIDEOS_1, ...VIDEOS_2, ...VIDEOS_3, ...VIDEOS_4, ...VIDEOS_5 };
