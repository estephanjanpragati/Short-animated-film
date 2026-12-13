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
export const HEAV: V3 = [500, 0, 0];       // Reel 5: the hall of heaven
export const CAIN_ALT: V3 = [-2.6, 0, -18], ABEL_ALT: V3 = [2.6, 0, -18];

// ---------------- shots ----------------
// Reel 5 ("the diary of your life and heaven's scales"): a bright hall of heaven (HEAV) with Jesus on the judgment seat,
// a man holding the diary of his life, and the scales; the cross on its hill (HILLX) for the price that was paid.
export type Light = "day" | "golden" | "storm" | "night";
export type Set = "altars" | "fields" | "tab" | "kitchen" | "hut" | "dusk" | "cross" | "court" | "heaven";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number };
// Set, light, cut, and camera target relative to the set. Distance controls shot size.
type Framing = [Set, Light, number, V3, number];
const frames: Framing[] = [
  ["heaven", "day", 0, [0.2, 1.75, -0.6], 8.2],          // 1 imagine: you are standing in heaven
  ["heaven", "day", LF(1, 7), [0, 1.55, -2.4], 4.4],     // 2 before you, on the judgment seat, sits Jesus
  ["heaven", "day", LF(2, 0), [0.75, 1.5, 0.6], 4.0],    // 3 in your hand: a diary of your whole life
  ["heaven", "day", LF(3, 0), [0.75, 1.65, 0.6], 4.6],   // 4 green marks: food, shelter, charity, good works
  ["heaven", "day", LF(4, 0), [0.75, 1.65, 0.6], 4.6],   // 5 red marks: fights, hurt, wrongs, evil thoughts
  ["heaven", "day", LF(5, 0), [-0.3, 1.75, -0.5], 6.2],  // 6 everything on the scales: the red is heavier
  ["heaven", "storm", LF(5, 12), [0.4, 1.6, 0.1], 5.4],  // 7 the verdict: eternal punishment
  ["heaven", "day", LF(6, 0), [0.75, 1.6, 0.6], 4.0],    // 8 the last page: paid in full
  ["heaven", "day", LF(7, 0), [-0.4, 1.8, -0.9], 7.0],   // 9 Jesus rises and stands on the other pan
  ["cross", "storm", LF(8, 0), [0, 8.4, -13.5], 17],     // 10 the sinless God became man: whipped, crucified, died
  ["cross", "day", LF(8, 10), [0, 8.6, -13.5], 18],      // 11 and rose again
  ["heaven", "day", LF(9, 0), [0.75, 1.6, 0.6], 4.6],    // 12 confess and repent: the red marks are wiped away
  ["heaven", "day", LF(9, 20), [0.3, 1.7, -0.1], 6.2],   // 13 and Jesus is seen standing in our place
  ["cross", "day", LF(10, 0), [0, 8.6, -13.5], 18],      // 14 God's love and his justice, both fulfilled on the cross
  ["heaven", "day", LF(11, 0), [0.45, 1.7, -0.3], 6.0],   // 15 does your diary say "paid in full"? write "Amen"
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
export const origin = (s: Set): V3 => s === "fields" ? PAST : s === "kitchen" ? KIT : s === "court" ? COURT : s === "heaven" ? HEAV : s === "cross" ? HILLX : s === "dusk" ? [0, 0, 0] : HUT;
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
