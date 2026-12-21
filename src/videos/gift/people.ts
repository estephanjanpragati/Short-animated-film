// Our cast for "The Quitter Who Wrote a Gospel": first-century robes (dress = robe, jacket = mantle), plus the modern
// coaches of the analogy, and the extra 2D effects this story needs (stones, anger steam, a sealed letter).
import { Outfit, Pen, INK, SKINS, mix } from "./toon";

export const PAUL: Outfit = { jacket: "#b8483a", dress: "#3c5a9a", pants: "#3c5a9a", boots: "#7a4f33", hat: "bald", hair: "#3a2a22", beard: "#3a2a22", skin: "#ecc49a", buttons: "none" };
export const BARNABAS: Outfit = { jacket: "#d8a548", dress: "#5f7f3a", pants: "#5f7f3a", boots: "#7a4f33", hat: "wrap", cap: "#efe3c8", beard: "#7a5a3c", skin: "#f2cfa6", build: "stout", buttons: "none" };
export const MARK: Outfit = { jacket: "#3f8f8a", dress: "#d9b77a", pants: "#d9b77a", boots: "#7a4f33", hat: "hair", hair: "#2e2018", skin: "#f5d3ae", buttons: "none", bag: true };
export const MARK_OLD: Outfit = { ...MARK, bag: false, beard: "#6a4a32", hair: "#4a3426" };
export const SILAS: Outfit = { jacket: "#e0c9a0", dress: "#8a5a9a", pants: "#8a5a9a", boots: "#7a4f33", hat: "hair", hair: "#4a3020", beard: "#4a3020", skin: "#d9a878", buttons: "none" };
const ROBES = ["#c25a4a", "#4f7fb0", "#d9a441", "#7a9a4a", "#9a6aa8", "#e0d2b4", "#b5653f", "#3f8f8a"];
const MANTLES = ["#efe3c8", "#8a5a34", "#e9cf8f", "#5d6f9a", "#c9775a", "#3f6f5a"];
/** townsfolk of the Roman east: men in robes with hair or a head cloth (some bearded), women with a veil */
export const folk = (v: number): Outfit => {
  const o: Outfit = { jacket: MANTLES[(v * 5 + 1) % 6], dress: ROBES[v % 8], pants: ROBES[v % 8], boots: "#7a4f33", skin: SKINS[(v * 3) % 4], buttons: "none" };
  if (v % 3 === 1) return { ...o, hat: "wrap", cap: MANTLES[(v + 2) % 6] === o.jacket ? "#efe3c8" : MANTLES[(v + 2) % 6] };
  return { ...o, hat: v % 3 === 0 ? "hair" : "wrap", hair: ["#2e2018", "#4a3020", "#6a4a32"][v % 3], cap: "#e9e0cc", beard: v % 2 ? ["#2e2018", "#4a3020", "#8a8078"][v % 3] : undefined };
};
// the analogy: two coaches (tracksuits, caps) and a kid in a jersey
export const COACH_A: Outfit = { jacket: "#c8403a", pants: "#2f3448", boots: "#f4f1ea", hat: "cap", cap: "#2f3448", moustache: "#4a3020", build: "stout", buttons: "none", skin: SKINS[1] };
export const COACH_B: Outfit = { jacket: "#3f6fb5", pants: "#2f3448", boots: "#f4f1ea", hat: "cap", cap: "#f3d35a", skin: SKINS[3], buttons: "none" };
export const PLAYER: Outfit = { jacket: "#f3d35a", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#5a3b2a", build: "kid", buttons: "none", skin: SKINS[0] };
export const TEAMMATE = (v: number): Outfit => ({ ...PLAYER, hair: ["#2e2018", "#c98a3a", "#4a3020"][v % 3], skin: SKINS[(v + 1) % 4] });

/** a thrown stone (200 x 160) */
export const fxStone = (p: Pen, k: number) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = 1 + 0.18 * Math.sin(i * 2.3 + k * 1.7); pts.push([100 + 78 * r * Math.cos(a), 80 + 56 * r * Math.sin(a)]); }
  p.poly(pts, ["#a59a8c", "#8f8478", "#b4aa9c"][k % 3], 10);
  p.arc(84, 66, 34, 20, 200, 290, 8, "#d7cfc2");
};
/** anger steam puff (300 x 300); t 0..1 grows and fades */
export const fxSteam = (p: Pen, t: number) => {
  const r = 50 + 70 * t;
  for (const [dx, dy, k] of [[0, 0, 1], [-r * 0.6, 20, 0.7], [r * 0.6, 24, 0.75], [0, -r * 0.4, 0.8]] as const)
    p.ell(150 + dx, 160 + dy, r * k, r * k * 0.85, mix("#ffffff", "#d9dbe4", 0.3 + 0.5 * t), 9);
};
/** the anger "vein" mark (200 x 200) */
export const fxVein = (p: Pen) => {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    p.line([[100 + 22 * c - 18 * s, 100 + 22 * s + 18 * c], [100 + 62 * c, 100 + 62 * s], [100 + 22 * c + 18 * s, 100 + 22 * s - 18 * c]], "#e2453c", 14, true);
  }
};
/** a rolled letter with a red seal (240 x 160) */
export const fxLetter = (p: Pen) => {
  p.poly([[30, 40], [210, 40], [210, 120], [30, 120]], "#f4ead2", 8);
  p.ell(30, 80, 16, 40, "#e6d8b8", 8); p.ell(210, 80, 16, 40, "#e6d8b8", 8);
  for (const y of [62, 80, 98]) p.stroke([[60, y], [180, y]], 4, "#8a7a64");
  p.ell(120, 120, 18, 18, "#c8323a", 6);
};
/** small sparkle (200 x 200) */
export const fxSpark = (p: Pen, col = "#fff3b0") => {
  p.poly([[100, 10], [118, 82], [190, 100], [118, 118], [100, 190], [82, 118], [10, 100], [82, 82]], col, 9);
};
export { INK };

// ---------------- Noah reel ----------------
export const NOAH: Outfit = { jacket: "#8a5a34", dress: "#d8c49a", pants: "#d8c49a", boots: "#6a4630", hat: "hair", hair: "#eeeae2", beard: "#eeeae2", skin: "#f0c9a0", buttons: "none", build: "stout" };
export const NOAH_WIFE: Outfit = { jacket: "#c25a7a", dress: "#5a8fc2", pants: "#5a8fc2", boots: "#6a4630", hat: "wrap", cap: "#e9cf8f", skin: "#f2cfa6", buttons: "none" };
export const SON = (v: number): Outfit => ({ jacket: ["#3f6f5a", "#b5653f", "#5d6f9a"][v % 3], dress: ["#d9a441", "#7a9a4a", "#9a6aa8"][v % 3], pants: "#6a4630", boots: "#6a4630", hat: "hair", hair: ["#2e2018", "#4a3020", "#3a2a22"][v % 3], beard: ["#2e2018", "#4a3020", "#3a2a22"][v % 3], skin: ["#f5d3ae", "#ecc49a", "#d9a878"][v % 3], buttons: "none" });
export const JESUS: Outfit = { jacket: "#b8322e", dress: "#f2efe6", pants: "#f2efe6", boots: "#7a4f33", hat: "hair", hair: "#5a3a24", beard: "#5a3a24", skin: "#e8bf95", buttons: "none" };
export const FRIEND: Outfit = { jacket: "#f3c234", pants: "#2f3448", boots: "#2a2a30", hat: "cap", cap: "#f3c234", skin: "#d9a878", buttons: "none" };
export const SITTER: Outfit = { jacket: "#5a8fc2", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2e2018", skin: "#f5d3ae", buttons: "none" };

/** side-view animal on the 600 x 1000 actor canvas (feet at y 975), facing screen right; phase = walk cycle 0..1 */
export type Beast = "elephant" | "giraffe" | "lion" | "zebra" | "sheep" | "camel" | "ram" | "goat";
export const drawBeast = (p: Pen, kind: Beast, phase: number, blink = false) => {
  const sw = Math.sin(phase * Math.PI * 2), INKc = INK;
  const leg = (x: number, y0: number, len: number, w: number, col: string, k: number) => {
    const a = 0.32 * sw * k;
    p.stroke([[x, y0], [x + Math.sin(a) * len * 0.5, y0 + len * 0.5], [x + Math.sin(a) * len, y0 + len]], w + 8, INKc);
    p.stroke([[x, y0], [x + Math.sin(a) * len * 0.5, y0 + len * 0.5], [x + Math.sin(a) * len, y0 + len]], w, col);
  };
  const eye = (x: number, y: number, r = 7) => blink ? p.stroke([[x - r, y], [x + r, y]], 4) : p.dot(x, y, r);
  if (kind === "elephant") {
    const c = "#9aa0ae", d = "#7d8392";
    for (const [x, k] of [[170, -1], [400, 1]] as const) leg(x, 690, 280, 52, d, k);
    p.ell(290, 600, 210, 150, c, 9);
    for (const [x, k] of [[230, 1], [460, -1]] as const) leg(x, 690, 285, 56, c, k);
    p.ell(470, 470, 110, 105, c, 9);
    p.ell(430, 470, 70, 95, "#b5bac6", 7); // ear
    p.line([[545, 490], [585, 600], [560, 700], [600, 730]], c, 40);
    eye(505, 445, 8);
  } else if (kind === "giraffe") {
    const c = "#f0c45a";
    for (const [x, k] of [[210, -1], [380, 1]] as const) leg(x, 640, 330, 24, "#d9a441", k);
    p.ell(290, 590, 150, 85, c, 9);
    for (const [x, k] of [[240, 1], [410, -1]] as const) leg(x, 640, 335, 26, c, k);
    p.poly([[380, 560], [430, 560], [500, 150], [455, 140]], c, 9);
    p.ell(500, 135, 62, 38, c, 9, 0, 360, 15);
    for (const [x, y] of [[250, 560], [320, 600], [300, 545], [380, 590], [450, 400], [470, 270]]) p.ell(x, y, 20, 15, "#b5653f", 0);
    p.stroke([[480, 100], [470, 70]], 8); p.stroke([[505, 98], [505, 66]], 8);
    eye(512, 125, 7);
  } else if (kind === "lion") {
    const c = "#e8a94a";
    for (const [x, k] of [[200, -1], [380, 1]] as const) leg(x, 760, 210, 34, "#d39540", k);
    p.ell(290, 720, 170, 95, c, 9);
    for (const [x, k] of [[230, 1], [410, -1]] as const) leg(x, 760, 215, 36, c, k);
    p.line([[130, 700], [70, 640], [60, 600]], c, 14); p.ell(58, 590, 20, 26, "#8a4a24", 6);
    p.ell(450, 600, 120, 120, "#a8582a", 9); // mane
    p.ell(470, 615, 75, 70, c, 8);
    eye(495, 600, 7); p.ell(535, 630, 12, 9, INKc, 0);
  } else if (kind === "zebra") {
    const c = "#f6f4ee";
    for (const [x, k] of [[210, -1], [380, 1]] as const) leg(x, 700, 270, 26, "#dcd8ce", k);
    p.ell(290, 650, 160, 90, c, 9);
    p.clip([[130, 560], [450, 560], [450, 740], [130, 740]], () => { for (let i = 0; i < 7; i++) p.stroke([[170 + i * 42, 570], [150 + i * 42, 740]], 14, INKc); });
    for (const [x, k] of [[240, 1], [410, -1]] as const) leg(x, 700, 275, 28, c, k);
    p.poly([[400, 620], [450, 600], [540, 470], [500, 450]], c, 9);
    p.ell(545, 470, 55, 34, c, 9, 0, 360, 30);
    p.stroke([[470, 470], [430, 590]], 16, INKc);
    eye(545, 455, 6);
  } else if (kind === "camel") {
    const c = "#d9b07a";
    for (const [x, k] of [[200, -1], [370, 1]] as const) leg(x, 640, 330, 26, "#c49a64", k);
    p.ell(285, 590, 160, 80, c, 9); p.ell(240, 520, 60, 55, c, 8); p.ell(340, 525, 55, 50, c, 8);
    for (const [x, k] of [[230, 1], [400, -1]] as const) leg(x, 640, 335, 28, c, k);
    p.line([[420, 570], [470, 420], [520, 400]], c, 44);
    p.ell(540, 405, 46, 30, c, 8); eye(545, 392, 6);
  } else if (kind === "goat") { // a young goat (Genesis 27:9): smooth dark-brown coat, stub horns, white chin tuft
    const c = "#6e5443", d = "#4c3a30";
    for (const [x, k] of [[215, -1], [355, 1]] as const) leg(x, 790, 180, 20, d, k);
    p.ell(285, 735, 150, 78, c, 9);
    p.ell(250, 712, 70, 30, "#86685a", 0);
    for (const [x, k] of [[245, 1], [385, -1]] as const) leg(x, 790, 182, 21, c, k);
    p.line([[150, 705], [118, 660]], d, 16);
    p.line([[395, 700], [440, 610]], c, 46);
    p.ell(468, 590, 52, 38, c, 8);
    p.stroke([[455, 560], [440, 528], [422, 518]], 16, INKc); p.stroke([[455, 560], [440, 528], [422, 518]], 8, "#d8c8a8");
    p.ell(428, 594, 26, 11, d, 5, 0, 360, -20);
    p.poly([[486, 618], [500, 662], [474, 628]], "#efe8da", 4);
    eye(486, 582, 6);
  } else { // sheep
    const c = "#f7f3ea";
    for (const [x, k] of [[220, -1], [360, 1]] as const) leg(x, 820, 150, 22, "#3a3036", k);
    for (let i = 0; i < 9; i++) p.ell(200 + (i % 3) * 70, 720 + Math.floor(i / 3) * 40 - (i % 2) * 15, 70, 60, c, 0);
    p.poly([[150, 700], [430, 700], [430, 840], [150, 840]].map(([x, y]) => [x, y] as [number, number]), null, 0);
    p.ell(290, 760, 160, 95, null, 9);
    for (const [x, k] of [[250, 1], [390, -1]] as const) leg(x, 820, 155, 22, "#3a3036", k);
    p.ell(450, 720, 55, 45, "#3a3036", 8); eye(470, 712, 6);
  }
  if (kind === "ram") { // the ram: sheep body plus curled horns
    p.arc(440, 700, 34, 30, 120, 420, 26, INKc); p.arc(440, 700, 34, 30, 120, 420, 16, "#c9a46a");
  }
};
/** a hand-held lantern glow (300 x 300, unlit soft card) */
export const fxLantern = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(150, 150, 0, 150, 150, 150);
  gr.addColorStop(0, "rgba(255,230,160,0.95)"); gr.addColorStop(0.18, "rgba(255,200,110,0.6)"); gr.addColorStop(1, "rgba(255,170,80,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 300, 300);
  p.poly([[125, 120], [175, 120], [185, 190], [115, 190]], "#ffd78a", 6);
  p.poly([[118, 105], [182, 105], [175, 120], [125, 120]], "#7a5a2a", 6);
  p.arc(150, 100, 22, 22, 180, 360, 6);
};
/** rain streak (40 x 300, soft) */
export const fxRain = (p: Pen) => { p.g.strokeStyle = "rgba(220,230,255,0.75)"; p.g.lineWidth = 6; p.g.lineCap = "round"; p.g.beginPath(); p.g.moveTo(26, 10); p.g.lineTo(14, 290); p.g.stroke(); };
/** knock lines (300 x 300); t 0..1 */
export const fxKnock = (p: Pen, t: number) => {
  for (let i = 0; i < 3; i++) { const a = -0.7 + i * 0.7, r0 = 50 + 60 * t, r1 = r0 + 50; p.stroke([[150 + r0 * Math.cos(a), 150 + r0 * Math.sin(a)], [150 + r1 * Math.cos(a), 150 + r1 * Math.sin(a)]], 14); }
};
/** golden glow (300 x 300, soft) for the shut door / light under the door */
export const fxGlow = (p: Pen, col = "255,225,150") => {
  const g = p.g, gr = g.createRadialGradient(150, 150, 0, 150, 150, 150);
  gr.addColorStop(0, `rgba(${col},0.9)`); gr.addColorStop(0.4, `rgba(${col},0.45)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 300, 300);
};
/** food on the feast table (400 x 200) */
export const fxFeast = (p: Pen) => {
  p.ell(80, 140, 60, 26, "#f4ead2", 6); p.ell(80, 125, 40, 22, "#c8704a", 5);
  p.ell(200, 140, 60, 26, "#f4ead2", 6); for (let i = 0; i < 5; i++) p.ell(175 + i * 12, 120 - (i % 2) * 8, 12, 12, ["#7a3a6a", "#9a4a7a"][i % 2], 4);
  p.poly([[300, 70], [340, 70], [335, 150], [305, 150]], "#c8704a", 6); p.ell(320, 70, 20, 8, "#8a4a2a", 5);
};

// ---------------- Cain and Abel reel ----------------
export const CAIN: Outfit = { jacket: "#9a4a2a", dress: "#c9a46a", pants: "#c9a46a", boots: "#6a4630", hat: "hair", hair: "#2a1a14", beard: "#2a1a14", skin: "#d9a878", buttons: "none", build: "stout" };
export const ABEL: Outfit = { jacket: "#4f7fb0", dress: "#ece2c8", pants: "#ece2c8", boots: "#6a4630", hat: "hair", hair: "#6a4a32", skin: "#f2cfa6", buttons: "none" };
export const PRIEST: Outfit = { jacket: "#3f5fa8", dress: "#f4f1ea", pants: "#f4f1ea", boots: "#7a4f33", hat: "wrap", cap: "#f4f1ea", beard: "#4a3020", skin: "#e8bf95", buttons: "none" };
export const KID_A: Outfit = { jacket: "#e2453c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#c98a3a", build: "kid", buttons: "none", skin: "#f5d3ae" };
export const KID_B: Outfit = { jacket: "#5d7a3a", pants: "#3b3f52", boots: "#f4f1ea", hat: "cap", cap: "#2f3448", build: "kid", buttons: "none", skin: "#d9a878" };
export const MOM: Outfit = { jacket: "#9a6aa8", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#3a2a22", dress: "#9a6aa8", skin: "#ecc49a", buttons: "none" };

/** a little basket of crops (300 x 220) */
export const fxCrops = (p: Pen) => {
  p.poly([[40, 110], [260, 110], [230, 205], [70, 205]], "#b5803f", 9);
  for (let i = 0; i < 5; i++) p.stroke([[60 + i * 45, 120], [80 + i * 40, 200]], 5, "#8a5a2a");
  p.poly([[70, 110], [95, 40], [120, 110]], "#e8892c", 7); p.stroke([[95, 40], [85, 15]], 8, "#4f9a3c"); p.stroke([[95, 40], [108, 12]], 8, "#4f9a3c");
  p.ell(160, 95, 34, 30, "#7a3a6a", 7); p.ell(215, 98, 30, 26, "#d9c03a", 7);
};
/** the firstborn lamb held in the arms (260 x 220) */
export const fxLamb = (p: Pen) => {
  for (let i = 0; i < 7; i++) p.ell(80 + (i % 4) * 34, 110 + Math.floor(i / 4) * 34 - (i % 2) * 10, 38, 32, "#fbf8f0", 0);
  p.ell(125, 120, 95, 58, null, 8);
  p.ell(215, 95, 34, 28, "#f2e8de", 7); p.dot(225, 88, 6); p.ell(200, 78, 16, 9, "#f2e8de", 5, 0, 360, -30);
};
/** altar fire (300 x 400); t animates */
export const fxFire = (p: Pen, t: number, big = 1) => {
  const g = p.g, k = 0.85 + 0.15 * Math.sin(t * 17) * big;
  const gr = g.createRadialGradient(150, 265, 0, 150, 265, 125); gr.addColorStop(0, "rgba(255,240,180,0.9)"); gr.addColorStop(1, "rgba(255,150,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 300, 400);
  const flame = (cx: number, h: number, col: string, w: number) => p.poly([[cx - w, 380], [cx - w * 0.6, 380 - h * 0.5], [cx + Math.sin(t * 9 + cx) * 12, 380 - h], [cx + w * 0.6, 380 - h * 0.45], [cx + w, 380]], col, 8);
  flame(150, 300 * k * big, "#f08a2c", 90); flame(120, 200 * k * big, "#f3c234", 50); flame(185, 170 * k * big, "#f3c234", 45); flame(150, 110 * k * big, "#fff3b0", 35);
};
/** smoke puff (300 x 300, soft), u 0..1 */
export const fxSmoke = (p: Pen, u: number, dark = false) => {
  const c = dark ? [110, 105, 110] : [235, 232, 228], a = 0.75 * (1 - u);
  for (const [dx, dy, r] of [[0, 0, 70], [-50, 20, 55], [50, 25, 55], [0, -40, 50]] as const) {
    const g = p.g, gr = g.createRadialGradient(150 + dx, 160 + dy, 0, 150 + dx, 160 + dy, r * (1 + u));
    gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, 300, 300);
  }
};
/** heart (200 x 200), gold or grey */
export const fxHeart = (p: Pen, col: string) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); pts.push([100 + x * 5.2, 100 + y * 5.2]); }
  p.poly(pts, col, 10);
  p.arc(70, 72, 18, 14, 200, 290, 7, "#ffffff");
};
/** question mark (200 x 260) */
export const fxQuestion = (p: Pen) => {
  p.line([[60, 80], [80, 40], [130, 30], [160, 70], [140, 110], [105, 130], [100, 175]], "#f3c234", 26);
  p.ell(100, 225, 18, 18, "#f3c234", 9);
};
/** the big colourful birthday card (300 x 240) and the receipt (160 x 260) */
export const fxCard = (p: Pen) => {
  p.poly([[20, 30], [280, 30], [280, 220], [20, 220]], "#fdf3d8", 9);
  p.ell(150, 110, 70, 55, "#e2453c", 7); p.poly([[150, 165], [120, 125], [180, 125]], "#e2453c", 0);
  for (const [x, y, c] of [[60, 60, "#3f6fb5"], [240, 60, "#f3c234"], [60, 190, "#4f9a3c"], [240, 190, "#9a6aa8"], [150, 200, "#f08a2c"]] as const) p.poly([[x, y - 16], [x + 5, y - 5], [x + 16, y], [x + 5, y + 5], [x, y + 16], [x - 5, y + 5], [x - 16, y], [x - 5, y - 5]], c, 4);
};
export const fxReceipt = (p: Pen) => {
  const pts: [number, number][] = [[20, 20], [140, 20]];
  for (let i = 0; i <= 8; i++) pts.push([140 - i * 15, 240 + (i % 2) * 14]);
  pts.push([20, 20]);
  p.poly(pts, "#f8f6f0", 7);
  for (let i = 0; i < 7; i++) p.stroke([[38, 50 + i * 22], [38 + 40 + (i * 37) % 60, 50 + i * 22]], 6, "#9a9a9a");
  p.line([[40, 215], [70, 200], [90, 215], [115, 198]], "#2a2a60", 5, false);
};
/** sin crouching at the door: a dark crouching shape with two glowing eyes (500 x 400 actor-like card) */
export const fxSin = (p: Pen, t: number) => {
  // drawn on the 600 x 1000 actor canvas, crouching on the ground line (y 975)
  p.g.save(); p.g.translate(20, 600); p.g.scale(1.15, 1.0);
  const b = 1 + 0.03 * Math.sin(t * 3);
  p.poly([[60, 380], [40, 300], [90, 210], [180, 150 * b + 20], [300, 140 * b + 20], [400, 190], [450, 260], [470, 380]], "#1a1424", 10);
  p.poly([[300, 160], [330, 90], [350, 165]], "#1a1424", 8); p.poly([[380, 175], [425, 110], [420, 195]], "#1a1424", 8);
  for (const x of [330, 395]) { p.ell(x, 230, 18, 12, "#ffcf4a", 0); p.dot(x + 4, 230, 6, "#1a1424"); }
  p.stroke([[60, 380], [20, 340], [10, 300]], 18, "#1a1424");
  p.g.restore();
};
/** a sound ring rising from the ground (400 x 400), u 0..1 */
export const fxCry = (p: Pen, u: number) => { for (let k = 0; k < 2; k++) { const r = 40 + 140 * ((u + k * 0.5) % 1); p.g.globalAlpha = 1 - ((u + k * 0.5) % 1); p.ell(200, 200, r, r * 0.4, null, 10); } p.g.globalAlpha = 1; };


// ---------------- Two Mountains reel ----------------
export const ABRAHAM: Outfit = { jacket: "#8a5a9a", dress: "#e6d8b8", pants: "#e6d8b8", boots: "#6a4630", hat: "wrap", cap: "#efe3c8", beard: "#f2efe8", hair: "#f2efe8", skin: "#e8bf95", buttons: "none" };
export const ISAAC: Outfit = { beard: "#49332a", jacket: "#4f9a8a", dress: "#d9b77a", pants: "#d9b77a", boots: "#6a4630", hat: "hair", hair: "#3a2a22", skin: "#f2cfa6", buttons: "none" };
export const MOSES: Outfit = { jacket: "#b8483a", dress: "#efe3c8", pants: "#efe3c8", boots: "#6a4630", hat: "wrap", cap: "#d8c49a", beard: "#cfcac0", hair: "#cfcac0", skin: "#e0b48a", buttons: "none" };
export const AARON: Outfit = { jacket: "#3f5fa8", dress: "#e9cf8f", pants: "#e9cf8f", boots: "#6a4630", hat: "wrap", cap: "#f4f1ea", beard: "#6a4a32", skin: "#e8bf95", buttons: "none", build: "stout" };
/** a bundle of firewood tied with rope (300 x 200) */
export const fxWood = (p: Pen) => {
  for (let i = 0; i < 6; i++) { const y = 60 + i * 18; p.line([[20, y + (i % 2) * 6], [280, y - 6 + (i % 3) * 5]], ["#8a5a34", "#a8743f", "#7a4f2e"][i % 3], 16); }
  for (const x of [90, 210]) p.stroke([[x, 45], [x - 6, 170]], 8, "#d8c49a");
};
/** the golden calf on a little plinth (400 x 340), side view facing right */
export const fxCalf = (p: Pen, shine = 0) => {
  const g = "#f3c234", d = "#d39a24";
  p.poly([[70, 300], [330, 300], [330, 335], [70, 335]], "#b8a48c", 8);
  for (const x of [130, 250]) p.line([[x, 210], [x, 298]], d, 26);
  p.ell(195, 185, 115, 62, g, 9);
  for (const x of [160, 285]) p.line([[x, 210], [x, 298]], g, 28);
  p.line([[82, 170], [55, 205], [62, 240]], g, 14);
  p.ell(310, 130, 52, 44, g, 9); p.ell(345, 145, 26, 20, "#f6d670", 6);
  p.arc(290, 88, 22, 20, 180, 330, 10, INK); p.arc(330, 86, 22, 20, 210, 360, 10, INK);
  p.dot(318, 122, 7);
  p.arc(170, 160, 60, 26, 200, 300, 10, "#fff3b0");
  if (shine > 0) for (const [x, y] of [[120, 120], [300, 60], [240, 240]]) { p.g.globalAlpha = shine; p.poly([[x, y - 26], [x + 7, y - 7], [x + 26, y], [x + 7, y + 7], [x, y + 26], [x - 7, y + 7], [x - 26, y], [x - 7, y - 7]], "#fffbe0", 4); p.g.globalAlpha = 1; }
};
/** the two stone tablets (300 x 260); broken = 0 whole .. 1 smashed into pieces */
export const fxTablets = (p: Pen, broken = 0) => {
  const tab = (x: number, rot: number) => {
    const pts: [number, number][] = [[x, 230], [x, 70], [x + 15, 40], [x + 55, 28], [x + 95, 40], [x + 110, 70], [x + 110, 230]];
    const c = Math.cos(rot), s = Math.sin(rot), cx = x + 55, cy = 130;
    p.poly(pts.map(([a, b]) => [cx + (a - cx) * c - (b - cy) * s, cy + (a - cx) * s + (b - cy) * c] as [number, number]), "#c7c0b4", 9);
    for (let i = 0; i < 5; i++) { const y = 80 + i * 28; p.stroke([[cx - 35 * c - (y - cy) * s, cy - 35 * s + (y - cy) * c], [cx + 35 * c - (y - cy) * s, cy + 35 * s + (y - cy) * c]], 5, "#8a8378"); }
  };
  if (broken < 0.5) { tab(30, -0.06); tab(160, 0.06); return; }
  const k = broken;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = 40 + 70 * k, cx = 150 + Math.cos(a) * r, cy = 180 + Math.sin(a) * r * 0.4;
    p.poly([[cx - 22, cy - 10], [cx + 4, cy - 24], [cx + 24, cy - 2], [cx + 6, cy + 20], [cx - 18, cy + 14]], i % 2 ? "#c7c0b4" : "#b8b0a2", 6);
  }
};

export const REBEKAH: Outfit = { ...ISAAC, hat: "wrap", cap: "#5489b3", dress: "#a8c8ca", jacket: "#406e9c", beard: undefined };
export const ESAU: Outfit = { ...ISAAC, jacket: "#a2764a", dress: "#b89162", build: "stout", hair: "#964424", beard: "#914021" };
export const JACOB: Outfit = { ...ISAAC, jacket: "#406d52", dress: "#87a66d", beard: undefined };
export const fxBowl = (p: Pen, full: boolean) => {
  p.poly([[16,40],[184,40],[170,95],[143,124],[57,124],[30,95]], "#995135", 6);
  p.ell(100,40,84,24,full ? "#bc402a" : "#573b32",6);
  if (full) for (const [x,y] of [[63,39],[94,45],[116,34],[142,42]]) p.ell(x,y,7,3,"#ed9560",1);
  p.stroke([[43,75],[57,97],[68,101]],5,"#d69062");
};
export const fxSteamTrail = (p: Pen, phase: number) => {
  for (let i=0; i<3; i++) {
    const u=(phase+i/3)%1, x=48+i*14+9*Math.sin(6*u+i);
    p.g.globalAlpha=0.5*(1-u);
    p.stroke([[x,91-u*67],[x+4,80-u*67],[x-2,68-u*67]],4,"#fff1df");
  }
  p.g.globalAlpha=1;
};
export const fxBow = (p: Pen) => {
  p.arc(39,86,47,77,-95,95,8,"#794526");
  p.stroke([[36,10],[36,163]],2,"#e9d5a5");
};
export const fxCup = (p: Pen) => {
  p.poly([[20,24],[79,24],[70,90],[30,90]], "#bd7952", 5);
  p.ell(50,24,30,8,"#a8d5dc",4);
};
export const fxInfant = (p: Pen, red: boolean, reach: boolean) => {
  const cloth=red ? "#c87850" : "#80a985", skin=red ? "#dc9e74" : "#ebbc93";
  p.ell(98,100,68,31,cloth,5);
  p.ell(53,77,31,30,skin,5);
  for (let i=0;i<5;i++) p.ell(30+i*8,55-Math.sin(i*0.8)*7,7,7,red ? "#974825" : "#493328",1);
  p.arc(48,73,6,4,0,180,3); p.arc(65,73,5,4,0,180,3);
  p.ell(162,94,14,10,skin,4);
  if (reach) p.line([[78,98],[45,104],[9,100]],skin,10);
};

// ---------------- Genesis 27 ----------------
/** Isaac in old age (Genesis 27:1): white hair and beard, the same teal coat */
export const ISAAC_OLD: Outfit = { ...ISAAC, hair: "#ece8e0", beard: "#ece8e0" };
/** Jacob in Esau's best clothes (27:15) */
export const JACOB_DIS: Outfit = { ...JACOB, jacket: ESAU.jacket, dress: ESAU.dress };
/** ...and the goat skins on his hands and neck (27:16) */
export const JACOB_FUR: Outfit = { ...JACOB_DIS, fur: "#5e4a3c" };
/** a woven sitting mat, flat card 300 x 100 */
export const fxMat = (p: Pen) => {
  p.ell(150, 55, 144, 35, "#b49062", 5);
  for (const x of [64, 94, 124, 154, 184, 214]) p.stroke([[x, 67], [x + 21, 43]], 3, "#dbc095");
};
/** a little thought cloud with a glowing hand-drawn star inside (Rebekah's plan), 300 x 260 */
export const fxThought = (p: Pen) => {
  for (const [x, y, r] of [[60, 230, 14], [95, 200, 22]] as const) p.ell(x, y, r, r * 0.85, "#fffdf6", 5);
  p.ell(185, 110, 105, 80, "#fffdf6", 7);
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 50; pts.push([185 + r * Math.cos(a), 112 + r * Math.sin(a)]); }
  p.poly(pts, "#f3c234", 5);
};
/** a heavy grey cloud for the feared curse, 300 x 200 */
export const fxDark = (p: Pen) => {
  for (const [x, y, r] of [[90, 120, 60], [150, 90, 75], [215, 118, 62], [150, 138, 70]] as const) p.ell(x, y, r, r * 0.8, "#5b5866", 7);
  for (const [x, y, r] of [[90, 120, 54], [150, 90, 69], [215, 118, 56], [150, 138, 64]] as const) p.ell(x, y, r, r * 0.8, "#6f6b7c", 0);
  p.stroke([[150, 160], [132, 196], [158, 196], [140, 236]], 9, "#f3d35a");
};
/** a bead of sweat, 60 x 90 */
export const fxSweat = (p: Pen) => { p.poly([[30, 8], [52, 56], [30, 82], [8, 56]], "#bfe6ff", 5); };
/** a hand-drawn red X ("not right"), 200 x 200 */
export const fxNo = (p: Pen) => {
  p.line([[38, 38], [162, 162]], "#d8382e", 30);
  p.line([[162, 38], [38, 162]], "#d8382e", 30);
};
/** a brick wall that rises between two hearts (favouritism), 300 x 300; u = how much of it has risen */
export const fxWall = (p: Pen, u: number) => {
  const rows = Math.max(1, Math.round(8 * u));
  for (let r = 0; r < rows; r++) {
    const y = 270 - r * 32, off = r % 2 ? 0 : 38;
    for (let c = -1; c < 5; c++) {
      const x0 = Math.max(18, off + c * 76), x1 = Math.min(282, off + c * 76 + 72);
      if (x1 - x0 > 8) p.poly([[x0, y], [x1, y], [x1, y + 28], [x0, y + 28]], (r + c) % 3 ? "#b8573e" : "#a34a36", 5);
    }
  }
};
/** a jagged crack (the home breaking inside), 120 x 300 */
export const fxCrack = (p: Pen) => {
  p.stroke([[64, 6], [44, 70], [76, 120], [40, 186], [70, 236], [52, 296]], 16, "#2a2230");
};
// ---------------- Reel 4: the courtroom analogy and the modern everyman ----------------
export const JUDGE: Outfit = { jacket: "#2a2a34", dress: "#2a2a34", pants: "#2a2a34", boots: "#2a2a30", hat: "hair", hair: "#ece8e0", moustache: "#cfcac0", skin: "#eec39a", buttons: "none" };
export const ACCUSED: Outfit = { jacket: "#e07a2e", pants: "#e07a2e", boots: "#3a3a3a", hat: "hair", hair: "#2e2018", moustache: "#2e2018", build: "stout", skin: "#d9a878", buttons: "none" };
export const MAN: Outfit = { jacket: "#3f8f8a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#3a2a22", skin: "#e0b08a", buttons: "none" };
/** the scales of justice, 300 x 300; tilt in radians (0 = level) */
export const fxScales = (p: Pen, tilt = 0) => {
  const gold = "#d9a441", c = Math.cos(tilt), s = Math.sin(tilt), cx = 150, cy = 70, L = 108;
  p.poly([[112, 252], [188, 252], [206, 280], [94, 280]], gold, 6);
  p.line([[cx, 72], [cx, 254]], gold, 12);
  const ends: [number, number][] = [[cx - L * c, cy - L * s], [cx + L * c, cy + L * s]];
  p.line([ends[0], ends[1]], gold, 10);
  for (const [ex, ey] of ends) {
    p.stroke([[ex, ey], [ex - 30, ey + 78]], 3, "#8a6a2a"); p.stroke([[ex, ey], [ex + 30, ey + 78]], 3, "#8a6a2a");
    p.ell(ex, ey + 82, 42, 13, gold, 5);
  }
  p.ell(cx, 60, 14, 14, gold, 5);
};
/** the gate of heaven in the clouds, 300 x 300 */
export const fxGate = (p: Pen) => {
  for (const [x, y, r] of [[60, 262, 44], [118, 272, 52], [186, 270, 50], [244, 262, 44], [150, 250, 40]] as const) p.ell(x, y, r, r * 0.55, "#fffdf6", 5);
  for (const x of [62, 238]) p.poly([[x - 16, 248], [x + 16, 248], [x + 16, 88], [x - 16, 88]], "#f4efe2", 6);
  p.arc(150, 92, 88, 70, 180, 360, 16, "#f3c234");
  for (const x of [96, 123, 150, 177, 204]) p.line([[x, 246], [x, 82 + Math.abs(x - 150) * 0.55]], "#f3c234", 7);
};
/** a gold coin (charity), 160 x 160 */
export const fxCoin = (p: Pen) => { p.ell(80, 80, 62, 62, "#f3c234", 7); p.ell(80, 80, 40, 40, "#e0a92a", 4); p.line([[80, 56], [80, 104]], "#fff3b0", 8, false); };
/** a drop of water (baptism), 120 x 160 */
export const fxDrop = (p: Pen) => {
  const pts: [number, number][] = [[60, 10]];
  for (let i = 0; i <= 26; i++) { const a = ((-40 + (260 * i) / 26) * Math.PI) / 180; pts.push([60 + 44 * Math.cos(a), 108 + 44 * Math.sin(a)]); }
  p.poly(pts, "#5ab0e8", 6); p.ell(44, 112, 8, 14, "#d8f0ff", 0);
};
/** a little church (going to church), 200 x 220 */
export const fxChurch = (p: Pen) => {
  p.poly([[40, 110], [160, 110], [160, 206], [40, 206]], "#f4efe2", 6);
  p.poly([[28, 114], [100, 56], [172, 114]], "#c8573e", 6);
  p.poly([[84, 206], [84, 160], [116, 160], [116, 206]], "#7a4a2e", 5);
  p.line([[100, 6], [100, 56]], "#d9a441", 8); p.line([[82, 22], [118, 22]], "#d9a441", 8);
};
/** a diary (the record of a life), 220 x 180 */
export const fxBook = (p: Pen) => {
  p.poly([[34, 26], [186, 26], [186, 160], [34, 160]], "#7a3f2e", 7);
  p.poly([[44, 32], [182, 32], [182, 152], [44, 152]], "#8f4c38", 0);
  p.poly([[34, 26], [56, 26], [56, 160], [34, 160]], "#5e2f22", 4);
  p.poly([[150, 26], [166, 26], [166, 92], [158, 82], [150, 92]], "#d8382e", 4);
  p.ell(118, 92, 30, 22, "#f3c234", 4);
};
/** blend two #rrggbb colours: u = 0 gives a, 1 gives b */
const mixHex = (a: string, b: string, u: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, "0")).join("");
/** the diary of a life, open, 360 x 240: g green ticks on the left page (0-4), r red crosses on the right (0-6),
 *  erase 0..1 fades the red away, paid 0..1 stamps a gold cross over both pages */
export const fxDiary = (p: Pen, g: number, r: number, erase = 0, paid = 0) => {
  p.poly([[14, 34], [346, 34], [352, 226], [8, 226]], "#7a3f2e", 7);                // cover
  p.poly([[28, 26], [178, 40], [178, 214], [28, 206]], "#fbf5e6", 5);              // left page
  p.poly([[182, 40], [332, 26], [332, 206], [182, 214]], "#fbf5e6", 5);            // right page
  p.line([[180, 40], [180, 214]], "#c9b89a", 4, false);
  for (let i = 0; i < 5; i++) {
    const y = 62 + i * 30;
    p.line([[78, y + 2], [164, y + 2]], "#d6cbb4", 5, false);
    p.line([[196, y + 2], [270, y + 2]], "#d6cbb4", 5, false);
  }
  for (let i = 0; i < Math.min(4, g); i++) {
    const y = 62 + i * 30;
    p.stroke([[42, y], [52, y + 11], [68, y - 10]], 7, "#3f9a4a");
  }
  const red = mixHex("#d8382e", "#fbf5e6", Math.min(1, erase));
  for (let i = 0; i < Math.min(6, r); i++) {
    const y = 56 + (i % 5) * 30 + (i >= 5 ? 10 : 0), x = i >= 5 ? 250 : 294;
    if (erase < 0.98) { p.stroke([[x - 10, y - 10], [x + 10, y + 10]], 7, red); p.stroke([[x + 10, y - 10], [x - 10, y + 10]], 7, red); }
  }
  if (paid > 0) {
    const k = Math.min(1, paid), cx = 180, cy = 122, s = 0.55 + 0.45 * k;
    p.poly([[cx - 13 * s, cy - 78 * s], [cx + 13 * s, cy - 78 * s], [cx + 13 * s, cy + 78 * s], [cx - 13 * s, cy + 78 * s]], "#e9b53a", 5);
    p.poly([[cx - 52 * s, cy - 40 * s], [cx + 52 * s, cy - 40 * s], [cx + 52 * s, cy - 14 * s], [cx - 52 * s, cy - 14 * s]], "#e9b53a", 5);
  }
};
/** a simple gold cross (the price paid), 200 x 260 */
export const fxCrossIcon = (p: Pen) => {
  p.poly([[84, 14], [116, 14], [116, 246], [84, 246]], "#e9b53a", 7);
  p.poly([[30, 70], [170, 70], [170, 102], [30, 102]], "#e9b53a", 7);
};
// ---------------- Reel 6: the gift, Christmas ----------------
/** the wrapped gift, 300 x 340: red box, gold ribbon and bow. open 0..1 lifts and tips the lid away, with gold light
 *  pouring out; cross 0..1 raises a gold cross out of the box */
export const fxGift = (p: Pen, open = 0, cross = 0) => {
  const red = "#d63c46", gold = "#f3c234", top = 200;
  if (open > 0) { // light from inside
    const k = Math.min(1, open);
    p.g.save(); p.g.globalAlpha = 0.55 * k;
    p.poly([[70, top], [230, top], [290, top - 200 * k], [10, top - 200 * k]], "#fff1b8", 0);
    p.g.restore();
  }
  if (cross > 0) {
    const k = Math.min(1, cross), cy = top - 30 - 110 * k, s = 0.5 + 0.5 * k;
    p.poly([[150 - 13 * s, cy - 62 * s], [150 + 13 * s, cy - 62 * s], [150 + 13 * s, cy + 62 * s], [150 - 13 * s, cy + 62 * s]], "#e9b53a", 5);
    p.poly([[150 - 44 * s, cy - 32 * s], [150 + 44 * s, cy - 32 * s], [150 + 44 * s, cy - 10 * s], [150 - 44 * s, cy - 10 * s]], "#e9b53a", 5);
  }
  p.poly([[50, top], [250, top], [250, 330], [50, 330]], red, 8);                 // box
  p.poly([[134, top], [166, top], [166, 330], [134, 330]], gold, 5);             // ribbon
  // lid: lifts up and tips back to the left as it opens
  const a = -0.6 * Math.min(1, open), dy = -55 * Math.min(1, open);
  p.rot = [a, 40, top, 0, dy];
  p.poly([[38, top - 44], [262, top - 44], [262, top], [38, top]], "#e04a54", 8);
  p.poly([[134, top - 44], [166, top - 44], [166, top], [134, top]], gold, 5);
  p.ell(118, top - 66, 34, 22, gold, 6, 0, 360, -20);                          // bow loops
  p.ell(182, top - 66, 34, 22, gold, 6, 0, 360, 20);
  p.ell(150, top - 56, 14, 14, "#e0a92a", 5);
  p.rot = null;
};
/** a gold star, 200 x 200 (the tree top, the star of Bethlehem) */
export const fxStar = (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 36 : 86; pts.push([100 + r * Math.cos(a), 104 + r * Math.sin(a)]); }
  p.poly(pts, "#f5cf3a", 7);
  p.ell(100, 104, 20, 20, "#fff3b0", 0);
};
/** the baby in the manger, 300 x 160: swaddled in cream, a little face, asleep */
export const fxBaby = (p: Pen) => {
  p.ell(160, 98, 104, 44, "#f4ecd8", 7);                                          // swaddling
  p.stroke([[110, 70], [130, 128]], 4, "#d8cbb0"); p.stroke([[160, 62], [182, 136]], 4, "#d8cbb0");
  p.ell(66, 88, 40, 38, "#e8b88e", 7);                                            // head
  p.ell(66, 62, 34, 18, "#5a3a26", 0, 180, 360);                                  // a little hair
  p.arc(52, 92, 8, 5, 20, 160, 4); p.arc(78, 92, 8, 5, 20, 160, 4);              // sleeping eyes
  p.arc(66, 104, 7, 4, 20, 160, 4);                                               // smile
};
/** a twinkle of fairy light, 100 x 100 (soft) */
export const fxTwinkle = (p: Pen, col = "#fff1a8") => {
  const g = p.g, r = g.createRadialGradient(50, 50, 0, 50, 50, 50);
  r.addColorStop(0, col); r.addColorStop(0.25, col); r.addColorStop(1, "rgba(255,240,170,0)");
  g.fillStyle = r; g.fillRect(0, 0, 100, 100);
};
/** Mary at the manger: a blue veil over a cream dress */
export const MARYM: Outfit = { jacket: "#3f6fb5", dress: "#efe6d0", pants: "#efe6d0", boots: "#7a4f33", hat: "wrap", cap: "#4f82c8", skin: "#eec39a", buttons: "none" };
/** Joseph: a brown robe and a dark beard */
export const JOSEPH: Outfit = { jacket: "#8a5a3a", dress: "#cbb48a", pants: "#cbb48a", boots: "#5a3a26", hat: "hair", hair: "#3a2a20", beard: "#3a2a20", skin: "#d9a878", buttons: "none" };
