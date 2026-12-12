// Hindi narration cues, in seconds and frames.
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
/** compatibility with the shared cast machinery (English phrase anchors are not used in this film) */
export const T = (_p: string, _n = 1): number => 0;
export const W = (_p: string, _n = 1): number => 0;
const END = Math.max(END_AT, WORDS[WORDS.length - 1][2]);
export const TOTAL = Math.round((END + 2.9) * FPS); // the end card (2D pass) sits on the last shot

// ---------------- sets (world origins) ----------------
export const ALT: V3 = [0, 0, -18];        // the two altars on a low rise: Cain's at x -2.6, Abel's at x +2.6
export const FARM: V3 = [-14, 0, 2];       // Cain's wheat field
export const PAST: V3 = [14, 0, 2];        // Abel's pasture and flock
export const TAB: V3 = [200, 0, 0];        // "later": the bronze altar in the tabernacle court, a priest with grain
export const KIT: V3 = [300, 0, 0];        // the analogy: a kitchen table, two kids, a birthday card and a receipt
export const HUT: V3 = [300, 0, 60];       // Cain's door at night: sin crouching beside it
export const HILLX: V3 = [0, 0, -140];
export const COURT: V3 = [400, 0, 0];      // Reel 4: the courtroom analogy
export const CAIN_ALT: V3 = [-2.6, 0, -18], ABEL_ALT: V3 = [2.6, 0, -18];

// ---------------- shots ----------------
// Reel 4 ("if God is love, why doesn't everyone go to heaven?"): an open pasture under the sky (fields set, PAST) for the
// question and for "sin separates", a courtroom (COURT) for the judge analogy, and a modern home (KIT) for good works.
export type Light = "day" | "golden" | "storm" | "night";
export type Set = "altars" | "fields" | "tab" | "kitchen" | "hut" | "dusk" | "cross" | "court";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number };
// Set, light, cut, and camera target relative to the set. Distance controls shot size.
type Framing = [Set, Light, number, V3, number];
const frames: Framing[] = [
  ["fields", "day", 0, [0, 2.0, 0.6], 6.6],           // 1 hook: if God is love...
  ["fields", "day", LF(1, 4), [0, 2.2, 0.6], 7.2],    // 2 ...why doesn't everyone just go to heaven?
  ["fields", "day", LF(2, 0), [0, 2.3, 0.6], 6.0],       // 3 good question: God is love, and he is just
  ["court", "day", LF(3, 0), [0, 1.55, -0.4], 7.4],      // 4 picture a court: a man did a terrible crime
  ["court", "day", LF(3, 9), [0, 1.85, -2.2], 3.8],      // 5 the judge: I am very kind...
  ["court", "day", LF(3, 16), [-0.3, 1.2, 0.4], 5.6],    // 6 ...go, you are free
  ["court", "day", LF(4, 0), [0, 1.85, -2.2], 4.2],      // 7 is he a good judge? No!
  ["court", "day", LF(4, 6), [0, 2.0, -1.6], 6.4],       // 8 a judge who ignores a crime is not just
  ["fields", "day", LF(5, 0), [0, 1.55, 0.6], 5.0],   // 9 God cannot ignore sin or pretend it never happened
  ["fields", "storm", LF(6, 0), [0, 2.2, 0.6], 6.0],     // 10 the wages of sin is death
  ["fields", "storm", LF(6, 14), [0, 1.5, 0.6], 7.2],    // 11 separated from God forever
  ["kitchen", "day", LF(7, 0), [0, 1.05, 1.1], 4.4],     // 12 and we think: I must do something myself!
  ["kitchen", "day", LF(7, 9), [0, 1.45, 1.1], 5.0],     // 13 charity, good works, baptism, church every day
  ["kitchen", "day", LF(8, 0), [0, 1.55, 1.1], 5.2],     // 14 good things, but none of them can erase sin
  ["fields", "day", LF(9, 0), [0, 1.65, 0.6], 5.0],   // 15 so how can anyone be saved?
  ["fields", "day", LF(9, 7), [0, 2.3, 0.6], 6.0],    // 16 next reel: the diary of your life, and a scale
];
export const SHOTS: ShotDef[] = frames.map(([set, light, a], i) => ({
  id: i + 1, set, light, a, b: frames[i + 1]?.[2] ?? TOTAL,
}));
export const FLASH_AT = LF(2, 0); // end of the hook
export const XFADE = {};
export const KICKS = [];
export const shotAt = (f: number) => SHOTS.find(s => f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number) => [{ id: shotAt(f).id, alpha: 1 }];
export type Cam = { pos: V3; look: V3; roll: number; fov: number };
export const origin = (s: Set): V3 => s === "fields" ? PAST : s === "kitchen" ? KIT : s === "court" ? COURT : s === "dusk" ? [0, 0, 0] : HUT;
export const beamOn = (_id: number, _t: number) => 0;
export const camAt = (id: number, f: number): Cam => {
  const [set, , a, [x, y, z], distance] = frames[id - 1];
  const [ox, oy, oz] = origin(set);
  const u = smooth((f - a) / Math.max(1, SHOTS[id - 1].b - a));
  const look: V3 = [ox + x, oy + y, oz + z];
  return { look, pos: [look[0] + (id % 2 ? -0.26 : 0.32) + 0.18 * u,
    look[1] + 0.27, look[2] + distance * (1 - 0.07 * u)], fov: 43, roll: 0 };
};
export const viewCam = camAt;
/** lens blur only on the closest shots (it costs seconds a frame in software GL) */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } =>
  ({ cInf: frames[shotAt(f).id - 1][4] <= 3.7 ? 6 : 0 });
