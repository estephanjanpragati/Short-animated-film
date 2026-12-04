// Paul Reel 4 (Philippi, Acts 16). Hindi narration cues, in seconds and frames.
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
export const RIVER: V3 = [220, 0, 320];   // the river outside Philippi (Lydia): water from local z -9 to -3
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
export type Set = "court" | "harbour" | "village" | "lystra" | "perga" | "field" | "prison" | "study" | "coast" | "river";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number };
/** camera: az = degrees around the target from +z (toward +x), el = height above the target, move over the shot */
type Move = "push" | "pull" | "orbit" | "rise" | "drop" | "truck" | "shake" | "still";
type CamOpt = { az?: number; el?: number; move?: Move; amt?: number; fov?: number };
type Framing = [Set, Light, number, V3, number, CamOpt?];
const frames: Framing[] = [
  ["prison", "night", 0, [-1.0, 0.95, -1.9], 4.2, { az: 12, el: 0.5, move: "push", amt: 0.15 }],              // 1 hook: feet in the stocks
  ["prison", "night", LF(1, 8), [-1.0, 1.1, -2.2], 4.6, { az: -10, el: 0.2, move: "orbit", amt: 14 }],     // 2 ...and at midnight they sang
  ["perga", "day", LF(2, 0), [-2, 1.1, 0], 7.5, { az: 40, el: 0.5, move: "truck", amt: -2.4 }],            // 3 second journey: Paul, Silas, Timothy
  ["perga", "day", LF(2, 7), [-4.6, 1.6, 0], 5.6, { az: 78, el: 0.3, move: "push", amt: 0.1 }],           // 4 the Spirit blocks the way
  ["harbour", "night", LF(3, 0), [0.3, 0.6, 3.3], 8, { az: 20, el: 3.5, move: "drop", amt: 2.5 }],              // 5 Troas at night: Paul asleep
  ["harbour", "night", LF(3, 5), [0, 1.4, 1.8], 7, { az: 15, el: 0.3, move: "push", amt: 0.12 }],           // 6 the vision over the water
  ["harbour", "night", LF(3, 13), [0.6, 1.95, 0.8], 3.2, { az: 10, el: -0.2, move: "push", amt: 0.12 }],    // 7 "come and help us!"
  ["harbour", "golden", LF(4, 0), [0.5, 1.6, -9], 15, { az: 25, el: 2, move: "truck", amt: 4 }],           // 8 by ship to Philippi
  ["river", "day", LF(4, 6), [-0.3, 0.95, -1.3], 5.8, { az: 4, el: 0.6, move: "orbit", amt: -8 }],             // 9 at the riverside
  ["river", "day", LF(4, 8), [0.9, 1.15, -1.4], 3.2, { az: -10, el: 0.0, move: "push", amt: 0.12 }],        // 10 Lydia believes
  ["village", "day", LF(5, 0), [0.15, 1.3, -2.5], 6.8, { az: 12, el: 0.3, move: "push", amt: 0.14 }],           // 11 the slave girl set free
  ["village", "day", LF(5, 9), [2.2, 1.4, -2.2], 4.4, { az: -12, el: -0.2, move: "push", amt: 0.15 }],     // 12 the owners' money gone: furious
  ["village", "storm", LF(6, 0), [0.3, 1.5, -2.8], 7.2, { az: 10, el: 0.4, move: "shake", amt: 0.08 }],      // 13 beaten with rods
  ["prison", "night", LF(6, 8), [-0.3, 0.95, -1.6], 4.4, { az: 18, el: 0.5, move: "push", amt: 0.12 }],     // 14 the stocks hammered shut
  ["prison", "night", LF(7, 0), [-0.6, 1.4, -1.8], 7, { az: 8, el: 0.6, move: "push", amt: 0.14 }],        // 15 midnight: praying
  ["prison", "night", LF(7, 9), [-1.1, 1.05, -2.3], 3.3, { az: 15, el: 0.0, move: "push", amt: 0.1 }],     // 16 singing hymns
  ["prison", "night", LF(7, 16), [-3.7, 1.15, -1.1], 4.6, { az: 68, el: 0.2, move: "orbit", amt: -8 }],    // 17 the other prisoners listen
  ["prison", "night", LF(8, 0), [-0.9, 1.4, -1.8], 5.2, { az: 0, el: 0.5, move: "shake", amt: 0.22 }],     // 18 earthquake!
  ["prison", "night", LF(8, 2), [1.3, 1.2, -0.6], 4.0, { az: 35, el: 0.3, move: "push", amt: 0.1 }],      // 19 the cell door swings open
  ["prison", "night", LF(8, 6), [-1.0, 0.75, -1.6], 3.4, { az: 10, el: 0.4, move: "push", amt: 0.1 }],     // 20 the chains fall loose
  ["prison", "night", LF(8, 10), [2.9, 1.5, 0.2], 3.6, { az: -30, el: 0.0, move: "push", amt: 0.12 }],     // 20 the jailer draws his sword
  ["prison", "night", LF(8, 18), [0.0, 1.5, -0.7], 3.2, { az: -25, el: -0.3, move: "push", amt: 0.14 }],   // 21 "Stop! We are all here!"
  ["prison", "night", LF(9, 0), [1.0, 1.0, -0.4], 5.4, { az: 8, el: 0.5, move: "orbit", amt: -10 }],      // 22 the jailer falls trembling
  ["prison", "night", LF(9, 12), [0.4, 1.5, -0.7], 3.0, { az: -20, el: 0.0, move: "push", amt: 0.1 }],      // 23 "believe in the Lord Jesus"
  ["village", "night", LF(9, 17), [0.4, 1.1, 1.6], 6.6, { az: 0, el: 0.6, move: "orbit", amt: 12 }],            // 24 his household baptised that night
  ["perga", "golden", LF(10, 0), [-3, 1.3, 0], 6, { az: 25, el: 0.3, move: "pull", amt: 0.15 }],           // 25 lesson: a shut door shows the way
  ["prison", "night", LF(10, 7), [-1.0, 1.2, -2.2], 4.2, { az: -15, el: 0.3, move: "pull", amt: 0.2 }],    // 26 a song in pain
  ["harbour", "golden", LF(11, 0), [0.5, 1.5, -9], 10.5, { az: -20, el: 1.5, move: "rise", amt: 2 }],        // 27 question + next reel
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
export const origin = (s: Set): V3 => s === "court" ? COURT : s === "harbour" ? HARB : s === "perga" ? PERGA : s === "prison" ? PRISON : s === "river" ? RIVER : VILL;
/** light from heaven: the Spirit's wall on the road (shot 4) */
export const beamAt = (id: number, t: number) => ({
  p: [PERGA[0] - 6.2, 0, PERGA[2]] as V3, o: id === 4 ? 0.03 + 0.008 * Math.sin(t * 3) : 0,
});
/** earthquake: 0..1 shaking strength at frame f (line 8 from "अचानक" to "बेड़ियाँ खुल गईं") */
export const quakeAt = (f: number) => {
  const a = LF(8, 0), b = LF(8, 10);
  if (f < a || f > b + 10) return 0;
  return f < a + 4 ? (f - a) / 4 : f > b ? 1 - (f - b) / 10 : 1 - 0.5 * clamp01((f - a - 20) / (b - a - 20));
};
/** the cell door: 0 shut .. 1 swung open (after "दरवाज़े खुल") */
export const doorAt = (f: number) => (f < LF(8, 4) ? 0 : easeOut((f - LF(8, 4)) / 12));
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
