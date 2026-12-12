// "Is the eldest son the true heir?" (Reel 1 of the Dec 12 study series): photoreal stills with camera moves.
// Each shot starts a little before a narration word (index into WORDS) and holds a list of camera keys:
// [word index, scale, focus x, focus y] with focus in image fractions (0..1); the camera eases between keys.
import { WORDS } from "./words";

export const FPS = 30;
export const XF = 8; // crossfade frames (centred on the cut)
export const wt = (i: number) => WORDS[i][1];
export const wf = (i: number, lead = 0.12) => Math.round((WORDS[i][1] - lead) * FPS);
export const END_CARD = Math.round((WORDS[WORDS.length - 1][2] + 0.2) * FPS);
export const TOTAL = END_CARD + Math.round(2.7 * FPS);

export type Key = [word: number, scale: number, fx: number, fy: number];
export type Shot = { img: string; at: number; keys: Key[]; set: string };
const END = WORDS.length; // a key at END means "the end of the shot"

export const SHOTS: Shot[] = [
  { img: "s01", at: 0, set: "tent", keys: [[0, 1.08, 0.4, 0.38], [END, 1.2, 0.36, 0.33]] }, // hook: father blesses the eldest
  { img: "s02", at: 18, set: "tent", keys: [[18, 1.06, 0.5, 0.42], [END, 1.22, 0.55, 0.36]] }, // double portion
  { img: "s03", at: 33, set: "night", keys: [[33, 1.24, 0.5, 0.3], [END, 1.24, 0.5, 0.72]] }, // stars over the tents
  { img: "s04", at: 45, set: "field", keys: [[45, 1.1, 0.5, 0.48], [END, 1.7, 0.47, 0.46]] }, // Cain and Abel at their altars
  { img: "s05", at: 50, set: "field", keys: [[50, 1.3, 0.45, 0.66], [58, 1.3, 0.47, 0.6], [END, 1.32, 0.6, 0.32]] }, // accepted: smoke to the light
  { img: "s06", at: 68, set: "field", keys: [[68, 1.22, 0.3, 0.42], [74, 1.18, 0.45, 0.4], [END, 1.3, 0.75, 0.55]] }, // Ishmael, then Isaac
  { img: "s07", at: 85, set: "tent", keys: [[85, 1.06, 0.5, 0.5], [END, 1.3, 0.62, 0.62]] }, // Rebekah prays
  { img: "s08", at: 98, set: "tent", keys: [[98, 1.08, 0.5, 0.52], [END, 1.26, 0.47, 0.58]] }, // the twins; the heel
  { img: "s09", at: 106, set: "sky", keys: [[106, 1.3, 0.5, 0.75], [110, 1.3, 0.5, 0.68], [END, 1.3, 0.5, 0.28]] }, // the road: beginning to end
  { img: "s10", at: 119, set: "town", keys: [[119, 1.08, 0.5, 0.45], [130, 1.3, 0.32, 0.4], [136, 1.3, 0.32, 0.4], [END, 1.32, 0.68, 0.45]] }, // Samuel looks past the brothers to David
  { img: "s11", at: 141, set: "home", keys: [[141, 1.05, 0.5, 0.45], [END, 1.18, 0.5, 0.4]] }, // siblings today
  { img: "s12", at: 160, set: "home", keys: [[160, 1.28, 0.6, 0.68], [166, 1.28, 0.6, 0.66], [172, 1.16, 0.45, 0.36], [END, 1.12, 0.5, 0.38]] }, // a child asks why
  { img: "s13", at: 184, set: "tent", keys: [[184, 1.08, 0.5, 0.42], [196, 1.12, 0.5, 0.4], [198, 1.3, 0.3, 0.36], [200, 1.3, 0.74, 0.36], [END, 1.12, 0.5, 0.4]] }, // favourites (next reel)
];

/** first frame of shot k (the cut) and its last frame (the next cut, or the end) */
export const cutAt = (k: number) => (k === 0 ? 0 : wf(SHOTS[k].at, 0.18));
export const shotEnd = (k: number) => (k + 1 < SHOTS.length ? cutAt(k + 1) : TOTAL);
const keyFrame = (k: number, w: number) => (w >= END ? shotEnd(k) + XF : Math.max(cutAt(k) - XF, wf(w, 0.18)));

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** camera for shot k at frame f: scale and focus point */
export const camAt = (k: number, f: number) => {
  const keys = SHOTS[k].keys.map(([w, s, x, y]) => ({ t: keyFrame(k, w), s, x, y }));
  keys[0].t = cutAt(k) - XF;
  if (f <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f <= b.t) {
      const p = b.t > a.t ? ease((f - a.t) / (b.t - a.t)) : 1;
      return { s: a.s + (b.s - a.s) * p, x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
    }
  }
  return keys[keys.length - 1];
};
