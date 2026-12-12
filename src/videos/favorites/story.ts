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
export const HILLX: V3 = [0, 0, -140];     // sunrise hill with the cross
export const CAIN_ALT: V3 = [-2.6, 0, -18], ABEL_ALT: V3 = [2.6, 0, -18];

// ---------------- shots ----------------
// Reel 2 (favouritism, Genesis 25:27-28): the family tent (Isaac on a mat at the tent mouth, z 0.9; the cooking ground in
// front), Esau's open pasture (fields set, PAST), and a modern kitchen for the lesson (KIT).
export type Light = "day" | "golden" | "storm" | "night";
export type Set = "altars" | "fields" | "tab" | "kitchen" | "hut" | "dusk" | "cross";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number };
// Set, light, cut, and camera target relative to the set. Distance controls shot size.
type Framing = [Set, Light, number, V3, number];
const frames: Framing[] = [
  ["hut", "golden", 0, [0, 1.15, 2.0], 7.2],             // 1 hook: papa's favourite one son, mummy's the other
  ["hut", "golden", LF(1, 9), [0, 1.6, 1.4], 9.6],       // 2 a Bible home that broke inside
  ["fields", "day", LF(2, 0), [0, 1.05, 0.5], 5.4],      // 3 Esau the hunter, roaming the open country
  ["hut", "day", LF(2, 7), [0.1, 1.0, 2.2], 4.4],        // 4 Jacob, quiet, at home among the tents
  ["hut", "day", LF(3, 0), [0.25, 1.05, 1.1], 4.8],      // 5 Isaac loved Esau: he liked the taste of the game
  ["hut", "day", LF(3, 17), [-0.1, 1.15, 2.2], 4.4],     // 6 but Rebekah loved Jacob
  ["hut", "golden", LF(4, 0), [0, 2.2, 0.6], 8.2],       // 7 the Bible records it honestly, it does not approve it
  ["hut", "day", LF(4, 14), [0.1, 1.1, 1.6], 5.6],       // 8 favouritism is always wrong
  ["hut", "day", LF(5, 0), [0, 1.2, 2.0], 7.8],          // 9 result? two teams in one home, rivalry
  ["hut", "day", LF(5, 8), [-1.3, 1.15, 1.4], 5.4],      // 10 secrets and distrust
  ["hut", "golden", LF(6, 0), [-0.4, 1.9, 1.6], 5.4],    // 11 God told Rebekah: the elder will serve the younger
  ["hut", "day", LF(6, 15), [-0.4, 0.95, 1.0], 4.4],     // 12 did she tell Isaac?
  ["hut", "day", LF(7, 4), [-0.4, 0.95, 1.0], 4.3],      // 13 many scholars think: yes, she did
  ["hut", "golden", LF(7, 13), [0, 1.5, 1.9], 7.6],      // 14 the promise: Abraham, Isaac, Jacob
  ["hut", "day", LF(8, 0), [0.35, 1.05, 1.0], 5.4],      // 15 yet old Isaac secretly set out to bless Esau
  ["hut", "golden", LF(8, 11), [0, 1.2, 0.9], 4.4],      // 16 his own liking and custom above God's word
  ["kitchen", "day", LF(9, 0), [0, 0.95, 1.1], 4.6],     // 17 lesson: parents, love your children equally
  ["kitchen", "day", LF(9, 8), [0, 0.95, 1.1], 4.2],     // 18 favouritism builds a wall between the children's hearts
  ["hut", "golden", LF(10, 0), [0, 1.15, 2.0], 7.4],     // 19 have you felt it at home? next: Rebekah's plan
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
export const origin = (s: Set): V3 => s === "fields" ? PAST : s === "kitchen" ? KIT : s === "dusk" ? [0, 0, 0] : HUT;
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
