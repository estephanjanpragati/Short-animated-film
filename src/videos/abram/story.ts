// The Call of Abram (Genesis 11:27-12:9, with Joshua 24:2 and Babel's "let us make a name"). Hindi narration cues.
// Fast cutting (30 shots) and moving cameras: push / pull / orbit / rise / drop / truck / shake.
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
export const TOTAL = Math.round((END + 1.4) * FPS);

// ---------------- sets ----------------
export const COURT: V3 = [0, 0, 0];       // Jerusalem courtyard (Pentecost)
export const HARB: V3 = [0, 0, -200];
export const VILL: V3 = [200, 0, 0];
export const PERGA: V3 = [-300, 0, 150];
export const FIELD: V3 = [0, 0, 200];
export const PRISON: V3 = [400, 0, 0];
export const STUDY: V3 = [400, 0, 40];
export const BAB: V3 = [300, 0, 450];     // the plain of Shinar: the tower stands at local (0, 0, -30)
export const UR: V3 = [-400, 0, 500];     // Ur of the Chaldeans: a street of houses, idols on plinths, the moon ziggurat behind
export const HARAN: V3 = [700, 0, 300];   // Haran: Terah's tent camp by a well, the town behind
export const ROAD: V3 = [700, 0, 800];    // the caravan road across the steppe (the track runs along x)
export const CANAAN: V3 = [-400, 0, 1000]; // Canaan: green hills, the great oak of Moreh, Abram's stone altar
export const ZIG_Z = -34;
export const IDOLS: [number, number][] = [[-2.2, -12.6], [0, -13.4], [2.2, -12.6]];
export const SHRINE: V3 = [6.9, 0, 4.6];   // Terah's household idol by his door (Ur)
export const TENT: V3 = [0, 0, -5];        // Abram's tent (Haran); he stands in front of it
export const ABR: V3 = [0.6, 0, -1.5];
export const OAK: V3 = [4.5, 0, -8];
export const ALTAR: V3 = [-1.2, 0, -3.2];
export const QUAY_Z = -200, SEA_Y = -1.0;
export const SPOT = {
  table: [0, 0, -1.2] as V3, preach: [0, 0.45, -6] as V3, deskMark: [0, 0.5, -1.55] as V3, cellPaul: [0.2, 0, -1.9] as V3,
  quayMark0: [-11, 0, 1.4] as V3, quayMark1: [0.2, 0, 1.45] as V3,
};
export const sailOpen = (_t: number) => 0;
export const boatPos = (_t: number): V3 => [5, SEA_Y, -5];

// ---------------- the tower ----------------
export const TOWER_Z = -30, TIER_H = 3.4;
export const TIER_HALF = [13, 11.2, 9.4, 7.6, 5.8, 4.0, 2.4];
export const tierTop = (i: number) => (i + 1) * TIER_H;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "storm" | "night";
export type Set = "court" | "harbour" | "village" | "lystra" | "perga" | "field" | "prison" | "study" | "coast" | "babel" | "ur" | "haran" | "road" | "canaan";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; sunAz?: number; sunEl?: number };
type Move = "push" | "pull" | "orbit" | "rise" | "drop" | "truck" | "shake" | "still";
type CamOpt = { az?: number; el?: number; move?: Move; amt?: number; fov?: number };
type Framing = [Set, Light, number, V3, number, CamOpt?];
const TZ = TOWER_Z, TERR = TZ + TIER_HALF[1] - 0.9; // the second-tier terrace where the builders work (front edge)
const frames: Framing[] = [
  ["road", "day", 0, [1.0, 1.3, 0], 9, { az: 22, el: 0.5, move: "truck", amt: 3.8 }],                          // 1 hook: at 75 he left everything
  ["road", "day", LF(1, 12), [0.4, 1.55, 0], 3.0, { az: 8, el: 0.05, move: "push", amt: 0.12 }],           // 2 ...not knowing where
  ["babel", "day", LF(2, 0), [0, 1, 5], 34, { az: -20, el: 16, move: "rise", amt: 4 }],                         // 3 after Babel: scattered
  ["ur", "day", LF(2, 9), [0, 1.6, -11.5], 10, { az: 10, el: 0.5, move: "push", amt: 0.12 }],                // 4 everywhere new gods
  ["ur", "day", LF(2, 14), [0, 1.9, -13.4], 2.8, { az: -8, el: 0.1, move: "push", amt: 0.12 }],               // 5 new idols
  ["ur", "day", LF(3, 0), [0, 4, -16], 36, { az: 15, el: 9, move: "drop", amt: 6 }],                          // 6 Ur of the Chaldeans
  ["ur", "day", LF(3, 5), [6.2, 1.4, 3.2], 5.0, { az: -70, el: 0.4, move: "push", amt: 0.1 }],               // 7 Terah's son Abram
  ["ur", "day", LF(3, 11), [6.6, 1.1, 4.6], 3.6, { az: -60, el: 0.4, move: "push", amt: 0.12 }],             // 8 the household worshipped other gods
  ["ur", "golden", LF(4, 0), [5.6, 1.35, 3.0], 3.6, { az: -60, el: 0.1, move: "push", amt: 0.1 }],           // 9 Sarai was barren
  ["road", "day", LF(4, 11), [0, 1.2, 0], 11, { az: 25, el: 0.7, move: "truck", amt: 1.8 }],                    // 10 Terah took them toward Canaan
  ["haran", "day", LF(4, 17), [0, 2, -5], 24, { az: 12, el: 5, move: "drop", amt: 4 }],                      // 11 ...and settled in Haran
  ["haran", "golden", LF(5, 0), [0.6, 1.8, -1.5], 6, { az: 15, el: 0.6, move: "rise", amt: 1.0 }],          // 12 then the LORD said to Abram
  ["haran", "golden", LF(5, 6), [0.6, 1.55, -1.5], 2.8, { az: -10, el: 0.0, move: "push", amt: 0.1 }],       // 13 "leave your country"
  ["haran", "golden", LF(5, 8), [-6.5, 1.2, -5.5], 6, { az: 20, el: 0.5, move: "orbit", amt: 10 }],          // 14 your relatives, your father's house
  ["road", "day", LF(5, 16), [10, 2, 0], 16, { az: -90, el: 1.4, move: "rise", amt: 1.5 }],               // 15 go to the land I will show you
  ["haran", "golden", LF(6, 0), [0.6, 1.7, -1.5], 4.4, { az: 25, el: 0.3, move: "push", amt: 0.1 }],         // 16 a great nation, I will bless you
  ["haran", "golden", LF(6, 9), [0.6, 1.55, -1.5], 2.6, { az: -15, el: 0.05, move: "push", amt: 0.1 }],      // 17 and make your name great
  ["court", "golden", LF(6, 14), [0, 1.4, -3], 7.5, { az: 10, el: 0.5, move: "rise", amt: 1.2 }],            // 18 all the families of the earth
  ["babel", "golden", LF(7, 0), [0, 10, TZ], 50, { az: 25, el: 2, move: "orbit", amt: 10 }],                 // 19 remember Babel?
  ["babel", "golden", LF(7, 8), [0, 2.4, -12], 8.5, { az: 0, el: -0.3, move: "push", amt: 0.12 }],           // 20 "let us make a name for ourselves"
  ["haran", "golden", LF(7, 12), [0.6, 2.0, -1.5], 4.8, { az: 5, el: -0.6, move: "push", amt: 0.12 }],       // 21 God: I will make YOUR name great
  ["haran", "day", LF(8, 0), [1.5, 1.3, -1], 6.5, { az: 30, el: 0.5, move: "truck", amt: 2 }],               // 22 and Abram went
  ["road", "day", LF(8, 9), [0, 1.3, 0], 16, { az: 20, el: 1.2, move: "truck", amt: 3.7 }],                    // 23 Sarai, Lot, servants, flocks
  ["road", "day", LF(8, 17), [0.3, 1.55, 0], 3.2, { az: 12, el: 0.1, move: "push", amt: 0.12 }],             // 24 age: seventy-five!
  ["canaan", "day", LF(9, 0), [0, 1.5, 0], 18, { az: 15, el: 4, move: "drop", amt: 3 }],                      // 25 they reached Canaan
  ["canaan", "day", LF(9, 4), [1.0, 1.6, -4.7], 5.5, { az: 18, el: 0.6, move: "push", amt: 0.1 }],          // 26 the LORD appeared: this land to your offspring
  ["canaan", "day", LF(9, 17), [-0.4, 1.3, -2.9], 5.2, { az: 30, el: 0.5, move: "push", amt: 0.12 }],     // 27 he built an altar
  ["canaan", "day", LF(10, 0), [-0.4, 1.7, -3], 8, { az: -20, el: 0.8, move: "pull", amt: 0.2 }],         // 28 lesson: faith is not the whole map
  ["road", "day", LF(10, 8), [0, 1.6, 0], 4.2, { az: 30, el: 0.3, move: "truck", amt: 1.2 }],             // 29 just the next step
  ["canaan", "day", LF(11, 0), [0, 3, -4], 24, { az: 10, el: 4, move: "orbit", amt: 15 }],                // 30 question + next reel
];
export const SHOTS: ShotDef[] = frames.map(([set, light, a], i) => ({
  id: i + 1, set, light, a, b: frames[i + 1]?.[2] ?? TOTAL,
}));
export const FLASH_AT = LF(2, 0);
export const XFADE = {};
export const KICKS = [];
export const shotAt = (f: number) => SHOTS.find(s => f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number) => [{ id: shotAt(f).id, alpha: 1 }];
export type Cam = { pos: V3; look: V3; roll: number; fov: number };
export const origin = (s: Set): V3 => s === "court" ? COURT : s === "harbour" ? HARB : s === "perga" ? PERGA : s === "babel" ? BAB
  : s === "ur" ? UR : s === "haran" ? HARAN : s === "road" ? ROAD : s === "canaan" ? CANAAN : VILL;

/** how many tiers stand: the unfinished Babel tower */
export const towerAt = (_id: number, _f: number): number => 6.6;
/** light from heaven: on Abram in Haran (God speaks) and under the oak in Canaan (God appears) */
export const beamAt = (id: number, t: number) => {
  const pulse = 0.008 * Math.sin(t * 2);
  if ([12, 13, 16, 17, 21].includes(id)) return { p: [HARAN[0] + ABR[0], 0, HARAN[2] + ABR[2]] as V3, o: (id === 12 || id === 21 ? 0.05 : 0.03) + pulse };
  if (id === 26) return { p: [CANAAN[0] + 1.2, 0, CANAAN[2] - 5.2] as V3, o: 0.05 + pulse };
  if (id === 18) return { p: [0, 0, -3.4] as V3, o: 0.015 };
  return { p: [0, 0, 0] as V3, o: 0 };
};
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
  look[0] += side * cz; look[2] += -side * cx;
  let roll = 0;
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
