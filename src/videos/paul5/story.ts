// Paul Reel 5 (Thessalonica, Berea, Athens: Acts 17). Hindi narration cues, in seconds and frames.
// 27 shots (~2.4 s each) with moving cameras; the night jail is the heart of the reel.
import { WORDS, LINES, END_AT } from "./words";

export const FPS = 30;
export const D0 = 0; // ground height (build.ts reads it)
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- words ----------------
/** start time (s) of word k (0-based) of script line n (1-based) */
export const L = (n: number, k = 0): number => WORDS[LINES[n - 1] + k][1];
/** frame a reaction should land on: 2 frames before the word */
export const LF = (n: number, k = 0) => Math.max(0, Math.round(L(n, k) * FPS) - 2);
export const T = (_p: string, _n = 1): number => 0;
export const W = (_p: string, _n = 1): number => 0;
const END = Math.max(END_AT, WORDS[WORDS.length - 1][2]);
export const TOTAL = Math.round((END + 1.2) * FPS);

// ---------------- sets (world origins: the Paul world) ----------------
export const COURT: V3 = [0, 0, 0];
export const HARB: V3 = [0, 0, -200];
export const VILL: V3 = [200, 0, 0];      // Lystra: the town street with the preaching step
export const PERGA: V3 = [-300, 0, 150];  // the road outside the town, heading -x
export const FIELD: V3 = [0, 0, 200];
export const PRISON: V3 = [400, 0, 0];
export const STUDY: V3 = [400, 0, 40];
export const RIVER: V3 = [220, 0, 320];   // the river outside Philippi (unused here)
export const ATH: V3 = [600, 0, 0];      // the Athens agora: temple at local z -18, the altar at (2.6, -2.8)
export const AREO: V3 = [600, 0, 300];   // the Areopagus: a rock hill, its flat top at y = AY
export const AY = 5;
/** idol pedestals in the agora (local x, z), the altar (local), the speaker's spot on the Areopagus and its benches */
export const STATUES: [number, number][] = [[-5.5, -6], [-2.6, -8.5], [5.8, -6.5], [8.6, -3.2], [-8.4, -2.4], [0.4, -10.5]];
export const ALTAR: V3 = [2.6, 0, -2.8];
export const SPEAK: [number, number] = [-1.8, -1.5];
const DEG = Math.PI / 180;
/** [angle from +x, radius, seat height]: the low ring and the raised ring behind it */
export const BENCHES: [number, number, number][] = [[-55 * DEG, 2.8, 0.45], [-20 * DEG, 2.8, 0.45], [15 * DEG, 2.8, 0.45], [50 * DEG, 2.8, 0.45], [-40 * DEG, 3.9, 0.8], [-5 * DEG, 3.9, 0.8], [30 * DEG, 3.9, 0.8]];
export const QUAY_Z = -200, SEA_Y = -1.0;
export const SPOT = {
  table: [0, 0, -1.2] as V3, preach: [0, 0.45, -6] as V3, deskMark: [0, 0.5, -1.55] as V3, cellPaul: [0.2, 0, -1.9] as V3,
  quayMark0: [-11, 0, 1.4] as V3, quayMark1: [0.2, 0, 1.45] as V3,
};
export const sailOpen = (_t: number) => 1;
/** the boat sails along the coast (shot 8 and the last shot): x by time inside the shot */
export const boatPos = (t: number): V3 => {
  const f = t * 30, s = SHOTS.find((q) => f >= q.a && f < q.b && q.set === "harbour" && q.light === "golden");
  if (!s) return [5, SEA_Y, -5];
  const u = (f - s.a) / (s.b - s.a);
  return [-3 + 7 * u, SEA_Y, -9];
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "storm" | "night";
export type Set = "court" | "harbour" | "village" | "lystra" | "perga" | "field" | "prison" | "study" | "coast" | "river" | "athens" | "areo";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number };
/** camera: az = degrees around the target from +z (toward +x), el = height above the target, move over the shot */
type Move = "push" | "pull" | "orbit" | "rise" | "drop" | "truck" | "shake" | "still";
type CamOpt = { az?: number; el?: number; move?: Move; amt?: number; fov?: number };
type Framing = [Set, Light, number, V3, number, CamOpt?];
const frames: Framing[] = [
  ["athens", "day", 0, [2.1, 1.45, -2.3], 5.5, { az: 20, el: 0.25, move: "push", amt: 0.12 }],                 // 1 hook: the altar to an unknown god
  ["areo", "golden", LF(1, 9), [-1.8, AY + 1.4, -1.5], 8, { az: 62, el: 2.8, move: "push", amt: 0.1 }],       // 2 ...and Paul began right there
  ["perga", "day", LF(2, 0), [-2, 1.1, 0], 7.5, { az: 40, el: 0.5, move: "truck", amt: -2.4 }],                // 3 after Philippi: on the road
  ["village", "storm", LF(2, 4), [0, 1.3, -3.2], 7, { az: 0, el: 0.3, move: "shake", amt: 0.1 }],              // 4 Thessalonica: the mob shouts
  ["village", "storm", LF(2, 11), [0.3, 1.8, -3.0], 4.6, { az: 10, el: -0.2, move: "push", amt: 0.15 }],      // 5 "turned the world upside down"
  ["study", "day", LF(3, 0), [0, 1.15, -1.3], 3.6, { az: 0, el: 0.4, move: "push", amt: 0.1 }],                // 6 Berea: searching the Scriptures
  ["study", "day", LF(3, 6), [0, 0.95, -1.0], 2.2, { az: 20, el: 0.6, move: "push", amt: 0.08 }],              // 7 the scroll opened
  ["study", "day", LF(3, 17), [-0.6, 1.4, -1.6], 2.4, { az: -10, el: 0.05, move: "push", amt: 0.1 }],          // 8 the Bible calls them noble
  ["athens", "day", LF(4, 0), [0, 3, -12], 26, { az: 12, el: 8, move: "drop", amt: 5 }],                       // 9 Athens: city of scholars
  ["athens", "day", LF(4, 2), [-10, 1.3, -2], 6.5, { az: 50, el: 0.3, move: "orbit", amt: -10 }],              // 10 philosophers in the stoa
  ["athens", "day", LF(4, 9), [0, 1.8, -6.5], 9, { az: 0, el: 0.2, move: "truck", amt: 5 }],                   // 11 idols in every street
  ["athens", "day", LF(4, 14), [-1.2, 1.5, -3.2], 2.8, { az: 15, el: 0.0, move: "push", amt: 0.1 }],          // 12 Paul's heart is troubled
  ["athens", "day", LF(5, 0), [-1.0, 1.2, -1.5], 6, { az: -10, el: 0.4, move: "orbit", amt: 12 }],             // 13 talking in the market every day
  ["athens", "day", LF(5, 8), [0.4, 1.5, -1.6], 3.4, { az: 20, el: 0.05, move: "push", amt: 0.12 }],          // 14 "what is this babbler saying?"
  ["areo", "day", LF(5, 16), [0, AY + 0.5, -2], 24, { az: 25, el: 3, move: "rise", amt: 3 }],                  // 15 taken up the Areopagus
  ["areo", "day", LF(6, 0), [-1.2, AY + 1.3, -1.5], 8.5, { az: 55, el: 3.0, move: "push", amt: 0.08 }],        // 16 standing among the scholars
  ["areo", "day", LF(6, 8), [-1.8, AY + 1.55, -1.5], 2.8, { az: 35, el: 0.0, move: "push", amt: 0.1 }],        // 17 "men of Athens"
  ["athens", "day", LF(6, 11), [2.6, 1.0, -2.8], 3.4, { az: 0, el: 0.4, move: "push", amt: 0.12 }],            // 18 "I saw an altar"
  ["athens", "day", LF(6, 19), [2.5, 1.45, -2.8], 4.0, { az: -8, el: 0.2, move: "push", amt: 0.15 }],          // 19 TO AN UNKNOWN GOD
  ["areo", "day", LF(7, 0), [-1.8, AY + 1.6, -1.5], 3.6, { az: 25, el: -0.8, move: "push", amt: 0.15 }],    // 20 "him I proclaim to you"
  ["areo", "day", LF(7, 6), [1.4, AY + 1.1, -1.3], 4.8, { az: -75, el: 0.4, move: "push", amt: 0.1 }],       // 21 the scholars listen
  ["areo", "day", LF(8, 0), [-1.8, AY + 3.0, -1.5], 7, { az: 28, el: 0.2, move: "rise", amt: 1.5 }],                // 22 the God who made the world
  ["athens", "day", LF(8, 5), [0, 3.4, -14], 24, { az: 10, el: 1.6, move: "push", amt: 0.12 }],                    // 23 not in temples made by hands
  ["areo", "day", LF(8, 13), [-1.8, AY + 1.5, -1.5], 2.6, { az: 15, el: 0.05, move: "push", amt: 0.1 }],    // 24 he is not far from any of us
  ["areo", "day", LF(8, 21), [0.2, AY + 1.0, -1.5], 7, { az: -5, el: 0.8, move: "orbit", amt: 18 }],        // 25 in him we live and move
  ["areo", "day", LF(9, 0), [-1.8, AY + 1.6, -1.5], 3.2, { az: -15, el: -0.3, move: "push", amt: 0.1 }],    // 26 the resurrection of the dead
  ["areo", "day", LF(9, 11), [1.2, AY + 1.1, -2.2], 3.8, { az: 60, el: 0.15, move: "push", amt: 0.12 }],    // 27 some mocked
  ["areo", "day", LF(9, 15), [0.8, AY + 1.2, -0.5], 4.5, { az: 30, el: 0.2, move: "truck", amt: 1.0 }],     // 28 "we will hear you again"
  ["areo", "day", LF(9, 20), [-1.2, AY + 1.3, -1.2], 3.6, { az: 10, el: 0.1, move: "push", amt: 0.1 }],     // 29 but some believed
  ["athens", "golden", LF(10, 0), [1.0, 1.3, -1.5], 6, { az: 15, el: 0.3, move: "truck", amt: -2 }],          // 30 lesson: start where people stand
  ["athens", "golden", LF(10, 12), [2.0, 1.5, -2.3], 4.4, { az: 12, el: 0.05, move: "push", amt: 0.1 }],      // 31 the truth did not change
  ["areo", "golden", LF(11, 0), [-4, AY + 2.5, -8], 14, { az: 18, el: 1.2, move: "pull", amt: 0.25 }],         // 32 question + next reel
];
export const SHOTS: ShotDef[] = frames.map(([set, light, a], i) => ({
  id: i + 1, set, light, a, b: frames[i + 1]?.[2] ?? TOTAL,
}));
export const FLASH_AT = LF(2, 0); // end of the opening headline
export const XFADE = {};
export const KICKS = [];
export const shotAt = (f: number) => SHOTS.find(s => f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number) => [{ id: shotAt(f).id, alpha: 1 }];
export type Cam = { pos: V3; look: V3; roll: number; fov: number };
export const origin = (s: Set): V3 => s === "court" ? COURT : s === "harbour" ? HARB : s === "perga" ? PERGA : s === "prison" ? PRISON : s === "river" ? RIVER : s === "study" ? STUDY : s === "athens" ? ATH : s === "areo" ? AREO : VILL;
/** no light beam in this reel */
export const beamAt = (_id: number, _t: number) => ({ p: [0, 0, 0] as V3, o: 0 });
/** no earthquake in this reel */
export const quakeAt = (_f: number) => 0;
export const doorAt = (_f: number) => 0;
/** the globe turns upside down on "उलट-पुलट" (0..1) */
export const flipAt = (f: number) => easeOut((f - LF(2, 13)) / 14);
const hash = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
export const camAt = (id: number, f: number): Cam => {
  const [set, , a, [x, y, z], distance, o = {}] = frames[id - 1];
  const [ox, oy, oz] = origin(set);
  const u = smooth((f - a) / Math.max(1, SHOTS[id - 1].b - a));
  const mv = o.move ?? "push", amt = o.amt ?? 0.07;
  let d = distance, az = o.az ?? 0, el = o.el ?? 0.27, side = 0;
  const look: V3 = [ox + x, oy + y, oz + z];
  if (mv === "push") d *= 1 - amt * u;
  if (mv === "pull") d *= 1 + amt * u;
  if (mv === "orbit") az += amt * u;
  if (mv === "rise") el += amt * u;
  if (mv === "drop") el += amt * (1 - u) - amt;
  if (mv === "truck") side = amt * (u - 0.5);
  const r = (az * Math.PI) / 180, cx = Math.sin(r), cz = Math.cos(r);
  // lateral move: slide both camera and target along the camera's right vector
  look[0] += side * cz; look[2] += -side * cx;
  let roll = 0;
  const qk = set === "prison" ? quakeAt(f) : 0;
  if (qk > 0) { const k = Math.floor(f / 2) + 31; look[0] += 0.14 * qk * (hash(k) - 0.5); look[1] += 0.1 * qk * (hash(k + 5) - 0.5); }
  if (mv === "shake") {
    const k = Math.floor(f / 2);
    look[0] += amt * (hash(k) - 0.5); look[1] += amt * (hash(k + 99) - 0.5); roll = 0.02 * (hash(k + 7) - 0.5);
    d *= 1 - 0.1 * u;
  }
  return { look, pos: [look[0] + d * cx, look[1] + el, look[2] + d * cz], fov: o.fov ?? 43, roll };
};
export const viewCam = camAt;
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } =>
  ({ cInf: frames[shotAt(f).id - 1][4] <= 3.7 ? 6 : 0 });
