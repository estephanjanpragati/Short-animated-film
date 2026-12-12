// Birthright, real-video version (~35 s): our own toon scenes converted to live action (Kling O3 video edit + photoreal
// reference stills), cut to the Harish narration. Cuts sit in the pauses between script lines.
import { WORDS, LINES, END_AT } from "./words";

export const FPS = 30;
/** frame where word i starts (lead seconds early) */
export const wf = (i: number, lead = 0) => Math.round((WORDS[i][1] - lead) * FPS);
const gapCut = (line: number) => Math.round(((WORDS[LINES[line] - 1][2] + WORDS[LINES[line]][1]) / 2) * FPS);

export type Clip = { src: string; a: number; b: number; srcFrames: number; set: "tent" | "field" | "home"; note: string };
const cuts = [0, Math.round(4.375 * FPS), gapCut(2), gapCut(3), gapCut(4), gapCut(5)];
const C: [string, number, Clip["set"], string][] = [
  ["brreal/c0.mp4", 131, "tent", "Esau begs Jacob for the stew (Esau 716-850)"],
  ["brreal/c1.mp4", 200, "field", "Cain and Abel at the altars, Abel's lamb, the fire accepted (Cain 20-88 + 415-545)"],
  ["brreal/c2.mp4", 159, "field", "old Abraham laughs, little Isaac runs in (Abraham 290-448)"],
  ["brreal/c3.mp4", 127, "tent", "Rebekah's twins asleep in the tent (Esau 398-524)"],
  ["brreal/c4.mp4", 107, "field", "the brothers, a grey heart and a gold heart (Cain 812-918)"],
  ["brreal/c5.mp4", 170, "home", "today: a mother and two brothers at home (Cain 1122-1291)"],
];
export const END_CARD = wf(LINES[6], 0.12);
export const TOTAL = Math.round((END_AT + 2.4) * FPS);
export const CLIPS: Clip[] = C.map(([src, srcFrames, set, note], i) => ({
  src, srcFrames, set, note, a: cuts[i], b: i + 1 < C.length ? cuts[i + 1] : cuts[i] + srcFrames,
}));
