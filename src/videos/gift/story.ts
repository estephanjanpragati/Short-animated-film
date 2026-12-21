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
export const ROOM: V3 = [600, 0, 0];       // Reel 6: a living room at Christmas (tree, the wrapped gift)
export const STAB: V3 = [700, 0, 0];       // Reel 6: the stable at Bethlehem by night
export const CAIN_ALT: V3 = [-2.6, 0, -18], ABEL_ALT: V3 = [2.6, 0, -18];

// ---------------- shots ----------------
// Reel 6 ("the most beautiful gift... that nobody opened", Christmas special): a living room at Christmas (ROOM) with the
// tree and a wrapped gift; the stable at Bethlehem by night (STAB); the cross on its hill (HILLX).
export type Light = "day" | "golden" | "storm" | "night";
export type Set = "altars" | "fields" | "tab" | "kitchen" | "hut" | "dusk" | "cross" | "court" | "heaven" | "room" | "stable";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number };
// Set, light, cut, and camera target relative to the set. Distance controls shot size.
type Framing = [Set, Light, number, V3, number];
const frames: Framing[] = [
  ["room", "day", 0, [0.1, 1.6, -0.6], 8.4],              // 1 a beautiful gift under the tree; you look at it from afar
  ["room", "day", LF(1, 10), [1.35, 1.6, 0.8], 3.6],    // 2 "wow, how beautiful!"
  ["room", "day", LF(1, 14), [-0.6, 0.9, -0.9], 4.4],   // 3 ...but you never open it (he walks away)
  ["room", "day", LF(2, 0), [-0.9, 0.62, -0.9], 2.9],   // 4 did you get what is inside? no
  ["room", "day", LF(3, 0), [-0.5, 1.55, -0.4], 4.6],   // 5 the gift of God is eternal life in Christ Jesus
  ["room", "day", LF(4, 0), [0.3, 1.5, 0.1], 5.0],      // 6 it cannot be earned (coins refused): it is a gift, by grace
  ["room", "day", LF(5, 0), [0.3, 1.5, 0.0], 5.6],      // 7 three things: first, take it (receive Jesus)
  ["room", "day", LF(6, 0), [1.15, 1.25, 0.6], 3.0],    // 8 second, open it: confess, accept his grace
  ["room", "day", LF(7, 0), [0.3, 1.5, 0.5], 5.8],      // 9 third, use it: live in that salvation every day
  ["room", "day", LF(8, 0), [-2.2, 2.5, -2.2], 4.4],    // 10 amid all the Christmas glitter, remember:
  ["stable", "night", LF(8, 8), [0, 1.1, 0.2], 5.0],    // 11 Jesus is the only one who was born...
  ["cross", "storm", LF(8, 12), [0, 8.4, -13.5], 17],   // 12 ...to die
  ["cross", "day", LF(9, 0), [0, 8.6, -13.5], 18],      // 13 he came so that you would have eternal life
  ["room", "day", LF(9, 7), [0.3, 1.6, 0.1], 5.0],      // 14 and truly know God
  ["room", "day", LF(10, 0), [0.1, 1.6, -0.5], 7.8],   // 15 this Christmas, don't just look at the gift: open it! Merry Christmas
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
export const origin = (s: Set): V3 => s === "fields" ? PAST : s === "kitchen" ? KIT : s === "court" ? COURT : s === "heaven" ? HEAV : s === "room" ? ROOM : s === "stable" ? STAB : s === "cross" ? HILLX : s === "dusk" ? [0, 0, 0] : HUT;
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
