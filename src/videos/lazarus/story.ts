// "Why did Jesus wait?" (John 11: Lazarus). Hindi narration cues, in seconds and frames.
// 29 shots: the Jordan, Bethany, the sick room, the road and the tomb.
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

// ---------------- sets (world origins: the Paul world, Athens replaced by the tomb) ----------------
export const COURT: V3 = [0, 0, 0];
export const HARB: V3 = [0, 0, -200];
export const VILL: V3 = [200, 0, 0];      // Bethany: the village street, the family house front at local z -13
export const PERGA: V3 = [-300, 0, 150];  // the road to Bethany, heading -x
export const FIELD: V3 = [0, 0, 200];
export const PRISON: V3 = [400, 0, 0];
export const STUDY: V3 = [400, 0, 40];    // Lazarus' room: the bed along z, its head at the back wall
export const RIVER: V3 = [220, 0, 320];   // beyond the Jordan, where Jesus stayed
export const TOMB: V3 = [600, 0, 0];      // the tomb: a rock face at local z -4, the cave opening at x 0
export const QUAY_Z = -200, SEA_Y = -1.0;
/** the cave opening (half width, height), the round stone (radius) and where it rolls to */
export const CAVE = { hw: 1.0, h: 2.4, r: 1.35, z: -3.62, openX: 2.75 };
export const SPOT = {
  table: [0, 0, -1.2] as V3, preach: [0, 0.45, -6] as V3, deskMark: [0, 0.5, -1.55] as V3, cellPaul: [0.2, 0, -1.9] as V3,
  quayMark0: [-11, 0, 1.4] as V3, quayMark1: [0.2, 0, 1.45] as V3,
  lamp: [0.95, 0.62, -2.5] as V3,
};
export const sailOpen = (_t: number) => 1;
export const boatPos = (_t: number): V3 => [5, SEA_Y, -5];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "storm" | "night";
export type Set = "court" | "harbour" | "village" | "perga" | "field" | "prison" | "study" | "river" | "tomb";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number };
/** camera: az = degrees around the target from +z (toward +x), el = height above the target, move over the shot */
type Move = "push" | "pull" | "orbit" | "rise" | "drop" | "truck" | "shake" | "still";
type CamOpt = { az?: number; el?: number; move?: Move; amt?: number; fov?: number };
type Framing = [Set, Light, number, V3, number, CamOpt?];
const frames: Framing[] = [
  ["river", "day", 0, [0.9, 1.1, -0.9], 6.5, { az: 10, el: 0.4, move: "push", amt: 0.1 }],                 // 1 the news reaches Jesus: your friend is very sick
  ["river", "day", LF(1, 11), [0.7, 1.15, -1.45], 3.0, { az: 0, el: 0.2, move: "push", amt: 0.08 }],        // 2 ...and he deliberately stayed two more days
  ["river", "day", LF(1, 19), [-0.3, 1.5, -2.3], 2.8, { az: -15, el: 0.1, move: "push", amt: 0.06 }],       // 3 why?
  ["village", "day", LF(2, 0), [0, 2.2, -6], 18, { az: 0, el: 4, move: "drop", amt: 3 }],                   // 4 the village of Bethany
  ["village", "day", LF(2, 3), [0, 1.3, -11.1], 5.5, { az: 0, el: 0.3, move: "push", amt: 0.08 }],          // 5 Martha, Mary and their brother Lazarus
  ["village", "day", LF(2, 11), [-0.6, 1.3, -11], 7, { az: 0, el: 0.4, move: "push", amt: 0.06 }],          // 6 Jesus often came to their home
  ["study", "day", LF(3, 0), [0, 0.95, -1.9], 3.6, { az: 0, el: 1.3, move: "push", amt: 0.06, fov: 54 }],  // 7 one day Lazarus fell very sick
  ["perga", "day", LF(3, 6), [-0.5, 1.2, 0], 6, { az: 0, el: 0.3, move: "truck", amt: -4.1 }],              // 8 the sisters sent a message
  ["river", "day", LF(3, 10), [1.3, 1.0, -0.9], 4.2, { az: 25, el: 0.3, move: "push", amt: 0.08 }],         // 9 "Lord, the one you love is sick"
  ["river", "day", LF(4, 0), [0.7, 1.25, -1.45], 3.4, { az: -10, el: 0.2, move: "push", amt: 0.1 }],        // 10 Jesus loved Martha, her sister and Lazarus
  ["river", "day", LF(4, 14), [0.4, 1.3, -1.2], 8, { az: 15, el: 0.8, move: "orbit", amt: 8 }],          // 11 so he stayed where he was two more days
  ["perga", "day", LF(5, 0), [-1, 1.2, 0], 7, { az: 15, el: 0.4, move: "truck", amt: -2.4 }],               // 12 when Jesus reached Bethany
  ["tomb", "day", LF(5, 5), [0, 2.6, -2.5], 22, { az: 12, el: 3, move: "push", amt: 0.08 }],              // 13 Lazarus had been in the tomb four days
  ["perga", "day", LF(6, 0), [-0.4, 1.2, 0], 6, { az: 0, el: 0.3, move: "push", amt: 0.06 }],               // 14 Martha came running
  ["perga", "day", LF(6, 3), [0.0, 1.35, 0], 3.4, { az: 20, el: 0.2, move: "push", amt: 0.08 }],            // 15 "Lord, if you had been here..."
  ["perga", "day", LF(6, 13), [-1.0, 1.4, 0.1], 3.0, { az: -20, el: 0.2, move: "push", amt: 0.1 }],         // 16 "I am the resurrection and the life"
  ["perga", "day", LF(7, 0), [-0.5, 1.0, 0.1], 4.2, { az: 10, el: 0.4, move: "push", amt: 0.08 }],          // 17 Mary fell at his feet weeping
  ["tomb", "day", LF(7, 9), [0.5, 1.3, 1.8], 5.5, { az: 20, el: 0.3, move: "push", amt: 0.06 }],            // 18 the people were weeping
  ["tomb", "day", LF(7, 13), [-1.5, 1.45, -0.6], 2.8, { az: 30, el: 0.15, move: "push", amt: 0.14 }],        // 19 and Jesus wept
  ["tomb", "day", LF(8, 0), [-0.7, 1.5, -2.0], 8, { az: 20, el: 0.8, move: "push", amt: 0.06 }],         // 20 "take away the stone"
  ["tomb", "day", LF(8, 7), [-2.4, 1.35, 0.1], 3.0, { az: 15, el: 0.2, move: "push", amt: 0.08 }],          // 21 Martha: "by now there will be a smell"
  ["tomb", "day", LF(8, 17), [0.8, 1.4, -3.0], 7, { az: 10, el: 0.5, move: "push", amt: 0.05 }],            // 22 four days! (the stone rolls away)
  ["tomb", "day", LF(9, 0), [-1.5, 1.5, -0.6], 3.2, { az: 30, el: 0.2, move: "shake", amt: 0.12 }],          // 23 Jesus called in a loud voice
  ["tomb", "day", LF(9, 6), [0, 1.3, -4.0], 6, { az: 0, el: 0.3, move: "push", amt: 0.25 }],                // 24 "Lazarus, come out!"
  ["tomb", "day", LF(9, 10), [0, 1.2, -3.2], 4.5, { az: 12, el: 0.3, move: "pull", amt: 0.12 }],             // 25 the dead man came out, wrapped in grave clothes
  ["tomb", "day", LF(9, 20), [0, 1.4, -0.8], 9, { az: 10, el: 1.0, move: "push", amt: 0.06 }],              // 26 ...came out!
  ["village", "day", LF(10, 0), [-0.3, 1.3, -11.1], 6.5, { az: 0, el: 0.3, move: "push", amt: 0.08 }],      // 27 lesson: God's delay is not denial
  ["tomb", "day", LF(10, 7), [-0.4, 1.4, -2.0], 6.5, { az: -10, el: 0.4, move: "pull", amt: 0.12 }],        // 28 he came not to heal the sick but to raise the dead
  ["village", "day", LF(11, 0), [-0.3, 1.6, -11], 10, { az: -10, el: 1.5, move: "orbit", amt: 15 }],        // 29 which prayer was answered late, but best?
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
export const origin = (s: Set): V3 => s === "court" ? COURT : s === "harbour" ? HARB : s === "perga" ? PERGA : s === "prison" ? PRISON : s === "river" ? RIVER : s === "study" ? STUDY : s === "tomb" ? TOMB : s === "field" ? FIELD : VILL;
/** no light beam in this reel */
export const beamAt = (_id: number, _t: number) => ({ p: [0, 0, 0] as V3, o: 0 });
/** no earthquake in this reel */
export const quakeAt = (_f: number) => 0;
export const doorAt = (_f: number) => 0;
/** the stone over the tomb: 0 closed .. 1 rolled aside ("four days!") */
export const stoneAt = (f: number) => smooth((f - LF(8, 17) - 4) / 34);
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
