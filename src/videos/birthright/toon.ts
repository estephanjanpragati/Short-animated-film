// Reel 1, regular animated cut: which clean toon render plays in each slot of the Reel 1 timeline (frames at 30 fps).
// Each source file is rendered from `comp` frames [src - PAD, src - PAD + srcLen) with inputProps { clean: true },
// so neighbouring clips can crossfade over XFADE frames around every cut.
export const PAD = 4;
export const XFADE = 6;

// holdIn / holdOut: source frames at the start / end that belong to a neighbouring shot of the source comp (inside the
// crossfade pads); the clip holds its first / last good frame there instead of flashing the other shot.
export type Seg = { file: string; a: number; b: number; comp: string; src: number; note: string; rate?: number; holdIn?: number; holdOut?: number };
/** number of source frames a segment needs (its slot plus the crossfade pads, at its playback rate) */
export const srcLen = (s: Seg) => Math.round((s.b - s.a + 2 * PAD) * (s.rate ?? 1));
export const SEGS: Seg[] = [
  { file: "t01", a: 0, b: 199, comp: "EsauShort", src: 716, note: "hook: hungry Esau comes in, begs Jacob at the pot" },
  { file: "t02", a: 199, b: 349, comp: "EsauShort", src: 1075, note: "the custom: the firstborn's double portion and blessing" },
  { file: "t03", a: 349, b: 445, comp: "AbramShort", src: 952, holdIn: 4, holdOut: 7, note: "(Abram cuts to a close-up 7 frames before the end) God's choice: God blesses Abram in Haran" },
  { file: "t04", a: 445, b: 500, comp: "CainShort", src: 20, note: "Cain older, Abel younger, at their altars" },
  { file: "t05", a: 500, b: 667, comp: "CainShort", src: 392, holdOut: 4, note: "Abel's lamb; the fire; accepted" },
  { file: "t06", a: 667, b: 832, comp: "AbrahamShort", src: 285, holdOut: 4, note: "old Abraham laughs, little Isaac runs in" },
  { file: "t07", a: 832, b: 1017, comp: "EsauShort", src: 316, holdIn: 4, note: "Rebekah prays; the twins" },
  { file: "t08", a: 1017, b: 1149, comp: "AbramShort", src: 2007, holdIn: 4, note: "unfair? no: God knows beginning to end (Canaan, wide)" },
  { file: "t09", a: 1149, b: 1250, comp: "AbramShort", src: 1665, note: "Lord over all, fully just: the LORD appears" },
  { file: "t10", a: 1250, b: 1369, comp: "CainShort", src: 812, holdIn: 4, note: "man looks at the outside, God at the heart" },
  { file: "t11", a: 1369, b: 1539, comp: "CainShort", src: 1112, holdIn: 4, note: "lesson: first or last at home" },
  { file: "t12", a: 1539, b: 1778, comp: "AbrahamShort", src: 1104, note: "children grow by asking why: Isaac asks his father on the walk (Bridge park needs PC-only models)" },
  { file: "t13", a: 1778, b: 1872, comp: "CainShort", src: 82, rate: 0.74, note: "your turn: older or younger? (the two brothers, then Cain at his altar). The file was rendered at rate 1 (102 f); Cain fades through white into the next shot from its frame 76, so it plays at 0.74 to stay on frames 0-74" },
  { file: "t14", a: 1872, b: 2060, comp: "EsauShort", src: 162, holdIn: 4, note: "next reel: when each parent has a favourite (Isaac and Rebekah)" },
];
