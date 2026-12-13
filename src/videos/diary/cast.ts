// Stage the cast in the set's local coordinates. Expression cues use the Hindi narration.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { FPS, SHOTS, V3, LF, viewCam, origin, clamp01, smooth } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { JESUS, MAN, fxGlow, fxHeart, fxNo, fxDark, fxScales, fxCoin, fxDiary } from "./people";
// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
export let LNAME: "day" | "golden" | "storm" | "night" = "day";
export const setLight = (l: "day" | "golden", sun: THREE.Vector3) => { LNAME = l; SUN.copy(sun); };
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden" | "storm" | "night", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], storm: [0.3, 0.32, 0.42], night: [0.2, 0.22, 0.4] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

export type Stage = { places: Place[]; fx: FxPlace[] };
const add = (o: V3, p: V3): V3 => [o[0] + p[0], o[1] + p[1], o[2] + p[2]];
type Opts = { expr: Expr; arms?: FrontOpts["arms"]; wave?: number; mode?: "stand" | "sit" | "march"; phase?: number; stride?: number;
  look?: number; mirror?: boolean; roll?: number; swaps?: number[]; scale?: number; front?: number; headTilt?: number; noBlob?: boolean; tilt?: number; shut?: boolean };
const OK: Map<Outfit, string> = new Map();
const okey = (o: Outfit) => { let k = OK.get(o); if (!k) { k = "o" + OK.size; OK.set(o, k); } return k; };
/** one character at p (world), looking along (dx, dz) */
let VIEW: CamInfo | null = null; // the key camera of this frame (story.ts viewCam), set by stage()
const who = (out: Stage, cam: CamInfo, t: number, i: number, o: Outfit, p: V3, dir: [number, number], op: Opts) => {
  const [x, y, z] = p, l = Math.hypot(dir[0], dir[1]) || 1, dx = dir[0] / l, dz = dir[1] / l;
  const vc = VIEW ?? cam;
  const tx = vc.pos.x - x, tz = vc.pos.z - z, tl = Math.hypot(tx, tz) || 1, c = (tx * dx + tz * dz) / tl;
  const sideSign = dx * vc.right.x + dz * vc.right.z;
  const walking = op.mode === "march";
  const side = walking ? true : c < (op.front ?? 0.5) && op.mode !== "sit"; // walkers are always drawn in profile (no view flips while tracking)
  const blink = op.shut ? 1 : lidAt(t, i, op.swaps);
  const fs = Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20;
  const facing = (c > 0.93 ? 0 : sideSign > 0 ? 1 : -1) as -1 | 0 | 1;
  const fo: FrontOpts = { expr: op.expr, mode: walking ? "stroll" : op.mode ?? "stand", phase: op.phase ?? 0, arms: op.arms, wave: op.wave, blink, look: op.look ?? 0,
    facing: op.mirror ? (-facing as -1 | 0 | 1) : facing, headTilt: op.headTilt ?? 0, tilt: op.tilt ?? 0 };
  const so: SideOpts = { expr: op.expr, mode: walking ? "march" : "stand", phase: op.phase ?? 0, stride: (op.stride ?? 0.8) * fs, stomp: 0.6, blink };
  const pl = person(cam, { i, o, okey: okey(o) }, x, y, z, { side, mirror: side ? sideSign < 0 : !!op.mirror }, fo, so, op.scale ?? 1);
  if (!side && op.mirror) pl.mirror = true;
  if (op.roll) pl.roll = op.roll;
  out.places.push(pl);
  if (!op.noBlob && !op.roll) blob(out, x, y, z, op.scale ?? 1);
};
const fxAt = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1], z: p[2], w, h, rot, soft });
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const shot = SHOTS[id - 1], f = Math.round(t * FPS);
  LNAME = shot.light;
  findSun(cam, SUN);
  const key = viewCam(id, shot.a);
  const pos = new THREE.Vector3(...key.pos), forward = new THREE.Vector3(...key.look).sub(pos);
  VIEW = { pos, right: forward.cross(new THREE.Vector3(0, 1, 0)).normalize() };
  const point = (x: number, y: number, z: number): V3 => add(origin(shot.set), [x, y, z]);
  const at = (line: number, word: number) => f >= LF(line, word);
  const progress = smooth((f - shot.a) / (shot.b - shot.a));
  const actor = (i: number, outfit: Outfit, x: number, z: number, op: Opts, y = 0, dx = 0) =>
    who(out, cam, t, i, outfit, point(x, y, z), [dx, op.mode === "march" ? 0 : 1], { phase: (t * 1.2 + i * 0.21) % 1, ...op });
  const fx = (key: string, cw: number, ch: number, draw: (p: Pen) => void,
    x: number, y: number, z: number, w: number, h: number, soft = false) =>
    fxAt(out, key, cw, ch, draw, point(x,y,z), w,h,0,soft);
  const after = (line: number, word: number, d = 10) => clamp01((f - LF(line, word)) / d);
  const pop = (line: number, word: number, d = 8) => { const u = after(line, word, d); return u * (1 + 0.25 * Math.sin(Math.PI * u)); };
  const card = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, k: number, soft = false) =>
    k > 0 && fx(key, cw, ch, draw, x, y, z, w * k + 0.01, h * k + 0.01, soft);
  const heart = (x: number, y: number, z: number, k: number, w = 0.9, col = "#e8505b") => card("heart" + col, 200, 200, (pn) => fxHeart(pn, col), x, y + 0.03 * Math.sin(t * 3), z, w, w, k);
  const scales = (x: number, y: number, z: number, k: number, w = 0.9, tilt = 0) => card("scales" + Math.round(tilt * 20), 300, 300, (pn) => fxScales(pn, tilt), x, y, z, w, w, k);
  const no = (x: number, y: number, z: number, k: number, w = 0.7) => card("no", 200, 200, fxNo, x, y, z, w, w, k);
  const glow = (x: number, y: number, z: number, k: number, w: number) => card("glow", 300, 300, (pn) => fxGlow(pn), x, y, z, w, w, k, true);
  const sin = (x: number, y: number, z: number, k: number, w = 1.0) => card("sin", 300, 200, fxDark, x, y + 0.04 * Math.sin(t * 2.5), z, w, w * 0.67, k);
  /** the diary: g green ticks, r red crosses, erase, paid stamp; quantised so the canvas cache stays small */
  const diary = (x: number, y: number, z: number, w: number, g: number, r: number, erase = 0, paid = 0) => {
    const e = Math.round(erase * 8) / 8, pd = Math.round(paid * 8) / 8;
    fx(`diary${g}|${r}|${e}|${pd}`, 360, 240, (pn) => fxDiary(pn, g, r, e, pd), x, y, z, w, w * 0.667);
  };
  const count = (line: number, words: number[]) => words.filter((k) => at(line, k)).length;
  /** Jesus on the judgment seat (sitting on the dais), with the gold glow behind */
  const seated = (op: Partial<Opts> = {}) => {
    glow(0, 2.2, -3.3, 1, 3.4);
    actor(1, JESUS, 0, -2.38, { expr: "smile_closed", mode: "sit", ...op }, 0.4);
  };
  const SCX = -0.8, SCY = 1.75, SCZ = -0.95, SCW = 1.4;
  const pan = (side: -1 | 1, tilt: number): [number, number] => [SCX + side * (108 * Math.cos(tilt) / 300) * SCW, SCY + (-2 + side * -108 * Math.sin(tilt)) / 300 * SCW];
  const scaleCard = (tilt: number, k = 1) => scales(SCX, SCY, SCZ, k, SCW, tilt);
  const man = (op: Partial<Opts>, x = 0.95, z = 0.6) => actor(10, MAN, x, z, { expr: "neutral", ...op });
  switch (id) {
    case 1: // imagine: you are standing in heaven
      seated();
      man({ expr: at(1, 3) ? "relief_open" : "neutral", look: -0.4 });
      break;
    case 2: // before you, on the judgment seat, sits Jesus
      seated({ expr: at(1, 12) ? "smile" : "smile_closed" });
      break;
    case 3: // a diary in your hand: your whole life
      seated();
      man({ expr: at(2, 6) ? "nervous" : "neutral" });
      diary(0.5, 1.02, 0.95, 0.66 + 0.1 * pop(2, 4), 0, 0);
      break;
    case 4: { // green marks: food for the poor, shelter for the homeless, charity, good works
      const g = count(3, [2, 5, 8, 9]);
      man({ expr: g >= 2 ? "smile" : "neutral" });
      diary(0.5, 1.05, 0.98, 0.8, g, 0);
      card("coin", 160, 160, fxCoin, 0.05, 2.35, 0.9, 0.3, 0.3, pop(3, 8));
      card("goodheart", 200, 200, (pn) => fxHeart(pn, "#5d9a4a"), 0.45, 2.45, 0.9, 0.34, 0.34, pop(3, 9));
      break;
    }
    case 5: { // red marks: fights at home, hurting children, doing wrong... and every evil thought
      const r = count(4, [4, 7, 11]) + (at(4, 12) ? 3 : 0);
      man({ expr: r >= 3 ? "pained" : "nervous" });
      diary(0.5, 1.05, 0.98, 0.8, 4, r);
      sin(0.95, 2.55, 0.7, pop(4, 16), 0.9 + 0.2 * smooth(after(4, 16, 14)));
      break;
    }
    case 6: { // everything on the scales: the red marks weigh more
      const tilt = 0.38 * smooth(after(5, 8, 14));
      seated({ expr: "neutral" });
      scaleCard(tilt);
      { const [lx, ly] = pan(-1, tilt), [rx, ry] = pan(1, tilt);
        card("tick", 200, 200, (pn) => fxHeart(pn, "#5d9a4a"), lx, ly + 0.12, SCZ + 0.05, 0.22, 0.22, 1);
        no(rx, ry + 0.12, SCZ + 0.05, 1, 0.28); }
      break;
    }
    case 7: // the verdict: eternal punishment
      seated({ expr: "stern" });
      man({ expr: "pained" }, 0.65, 0.5);
      sin(0.65, 2.45, 0.4, pop(5, 13), 1.0);
      break;
    case 8: { // but the last page reads: its full price has been paid
      man({ expr: at(6, 11) ? "relief_open" : "nervous" });
      const pd = smooth(after(6, 10, 18));
      glow(0.5, 1.3, 0.3, pd, 1.8);
      diary(0.5, 1.12, 1.05, 0.92, 4, 6, 0, pd);
      break;
    }
    case 9: { // Jesus rises and stands on the other pan of the scales
      const up = at(7, 1), wu = clamp01((f - LF(7, 3)) / Math.max(1, LF(7, 9) - LF(7, 3))), walking = up && wu > 0 && wu < 1;
      const jx = pan(-1, 0)[0] * smooth(wu), jz = -2.3 + 1.75 * smooth(wu), jy = 0.4 * (1 - smooth(clamp01((wu - 0.55) / 0.3)));
      const tilt = 0.38 - 0.76 * smooth(after(7, 9, 14));
      glow(0, 2.2, -3.3, 1, 3.4);
      if (!up) actor(1, JESUS, 0, -2.38, { expr: "smile_closed", mode: "sit" }, 0.4);
      else actor(1, JESUS, jx, jz, { expr: "smile", mode: walking ? "march" : "stand", arms: wu >= 1 ? "open" : undefined }, jy, walking ? -1 : 0);
      scaleCard(tilt);
      glow(pan(-1, tilt)[0], pan(-1, tilt)[1], SCZ + 0.1, after(7, 9, 12), 1.1);
      no(pan(1, tilt)[0], pan(1, tilt)[1] + 0.12, SCZ + 0.05, 1, 0.28);
      man({ expr: at(7, 9) ? "relief_open" : "nervous" }, 1.2, 0.75);
      break;
    }
    case 10: // the sinless God became man: whipped, crucified, died
      sin(-2.5, 13.0, -15, 1, 2.6);
      sin(2.6, 12.4, -15, 1, 2.3);
      break;
    case 11: // ...and rose again
      glow(0, 9.6, -16.6, smooth(after(8, 11, 20)), 10);
      break;
    case 12: { // confess and repent and take his sacrifice: the red marks are wiped away
      man({ expr: at(9, 16) ? "relief_open" : "nervous", arms: at(9, 16) ? undefined : "cross" });
      const er = smooth(after(9, 16, 20));
      glow(0.5, 1.3, 0.3, er, 1.8);
      diary(0.5, 1.1, 1.02, 0.88, 4, 6, er, 1);
      break;
    }
    case 13: // and Jesus is seen standing in our place
      glow(0.2, 1.6, 0.1, 1, 2.6);
      actor(1, JESUS, 0.2, 0.45, { expr: "smile", arms: "open" });
      man({ expr: "relief_open" }, 0.95, 0.85);
      scaleCard(-0.2);
      break;
    case 14: // God's love and his justice, both fulfilled on the cross
      glow(0, 9.6, -16.6, 1, 9);
      card("heartbig", 200, 200, (pn) => fxHeart(pn, "#e8505b"), -2.6, 10.4, -15, 1.8, 1.8, pop(10, 2));
      scales(2.6, 10.4, -15, pop(10, 5), 2.1, 0);
      break;
    case 15: // does your diary say "paid in full"? write "Amen" in the comments
      seated({ expr: "smile" });
      man({ expr: "smile" }, 1.05, 0.6);
      glow(0.85, 1.3, 0.3, 1, 1.6);
      diary(0.8, 1.08, 0.98, 0.78, 4, 6, 1, 1);
      break;
  }
  return out;
};
