// Stage the cast in the set's local coordinates. Expression cues use the Hindi narration.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { FPS, SHOTS, V3, LF, viewCam, origin, clamp01, smooth } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { JESUS, MAN, MARYM, JOSEPH, fxGlow, fxHeart, fxNo, fxDark, fxCoin, fxGift, fxStar, fxBaby, fxQuestion, fxTwinkle } from "./people";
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
  const no = (x: number, y: number, z: number, k: number, w = 0.7) => card("no", 200, 200, fxNo, x, y, z, w, w, k);
  const glow = (x: number, y: number, z: number, k: number, w: number) => card("glow", 300, 300, (pn) => fxGlow(pn), x, y, z, w, w, k, true);
  const sin = (x: number, y: number, z: number, k: number, w = 1.0) => card("sin", 300, 200, fxDark, x, y + 0.04 * Math.sin(t * 2.5), z, w, w * 0.67, k);
  // ---- Reel 6 props (room-local metres): the tree at (-2.2, -2.2), the gift on the floor beside it ----
  const TX = -2.2, TZ = -2.2, GX = -0.9, GZ = -0.9;
  /** the wrapped gift; open and cross quantised so the canvas cache stays small */
  const gift = (x: number, y: number, z: number, w: number, open = 0, cross = 0) => {
    const o = Math.round(open * 10) / 10, c = Math.round(cross * 10) / 10;
    fx(`gift${o}|${c}`, 300, 340, (pn) => fxGift(pn, o, c), x, y, z, w, w * 1.133);
  };
  const floorGift = (open = 0, cross = 0) => gift(GX, 0.4, GZ, 0.7, open, cross);
  const star = (x: number, y: number, z: number, w: number, k = 1) => card("star", 200, 200, fxStar, x, y, z, w, w, k);
  /** fairy lights on the tree: soft twinkles that breathe out of step */
  const lights = (n = 12) => {
    for (let i = 0; i < n; i++) {
      const y = 0.75 + 1.75 * (i / n), rr = 1.15 * (1 - (y - 0.45) / 2.3) + 0.06, a = i * 2.39 + 0.6;
      const k = 0.55 + 0.45 * Math.sin(t * 4 + i * 1.7);
      const col = ["#fff1a8", "#ffd0d0", "#d0f0ff"][i % 3];
      card("spark" + col, 100, 100, (pn) => fxTwinkle(pn, col), TX + rr * Math.cos(a), y, TZ + rr * Math.abs(Math.sin(a)) + 0.1, 0.22, 0.22, Math.round(k * 6) / 6, true);
    }
    star(TX, 2.82, TZ + 0.05, 0.5);
    glow(TX, 2.82, TZ - 0.05, 0.5 + 0.1 * Math.sin(t * 3), 1.1);
  };
  const JX = -0.55, JZ = -0.45, MX = 1.2, MZ = 0.5;
  const jesus = (op: Partial<Opts> = {}) => actor(1, JESUS, JX, JZ, { expr: "smile", ...op });
  const man = (op: Partial<Opts>, x = MX, z = MZ) => actor(10, MAN, x, z, { expr: "neutral", ...op });
  const inJesus: V3 = [JX + 0.1, 1.05, JZ + 0.36], inMan: V3 = [MX - 0.1, 1.05, MZ + 0.36];
  switch (id) {
    case 1: // a beautiful gift; you look at it from afar
      lights(); floorGift();
      man({ expr: "smile_closed", look: -0.5 }, 1.0, 0.8);
      break;
    case 2: // "wow, how beautiful!"
      man({ expr: at(1, 14) ? "smile_closed" : "grin", look: -0.5 }, 1.35, 0.8);
      card("wowheart", 200, 200, (pn) => fxHeart(pn, "#e8505b"), 1.75, 2.35, 0.85, 0.3, 0.3, pop(1, 10) * (1 - after(1, 14, 8)));
      break;
    case 3: { // ...but you never open it: he walks away
      lights(8); floorGift();
      const u = smooth(after(1, 15, 40));
      actor(10, MAN, -0.1 + 1.6 * u, -1.6, { expr: "smile_closed", mode: "march" }, 0, 1);
      break;
    }
    case 4: // did you get what is inside? no.
      floorGift();
      card("question", 200, 260, fxQuestion, GX + 0.05, 1.15, GZ + 0.05, 0.3, 0.39, pop(2, 1));
      no(GX + 0.05, 1.12, GZ + 0.1, pop(2, 8), 0.42);
      break;
    case 5: // the Bible says: the gift of God is eternal life in Christ Jesus our Lord
      lights(10);
      glow(JX, 1.4, JZ - 0.3, 0.6 + 0.4 * smooth(after(3, 9, 16)), 2.8);
      jesus({ expr: at(3, 9) ? "smile" : "smile_closed" });
      gift(...inJesus, 0.5);
      for (let i = 0; i < 4; i++) card("sparkg", 100, 100, (pn) => fxTwinkle(pn), JX - 0.5 + i * 0.33, 1.6 + 0.4 * Math.sin(i * 2.1 + t * 2), JZ + 0.4, 0.2, 0.2, pop(3, 11 + Math.min(1, i)), true);
      break;
    case 6: { // it cannot be earned: it is a gift, by grace
      lights(8);
      jesus({ expr: at(4, 2) && !at(4, 5) ? "smile_closed" : "smile" });
      gift(...inJesus, 0.5);
      glow(inJesus[0], inJesus[1], inJesus[2] - 0.1, after(4, 5, 12), 1.0);
      man({ expr: at(4, 2) ? "nervous" : "smile", look: -0.5 });
      for (let i = 0; i < 3; i++) card("coin", 160, 160, fxCoin, MX - 0.62 + i * 0.2, 1.25 + (i % 2) * 0.14, MZ + 0.4, 0.3, 0.3, pop(4, 1) * (1 - after(4, 4, 10)));
      no(MX - 0.42, 1.32, MZ + 0.45, pop(4, 2) * (1 - after(4, 4, 10)), 0.6);
      heart(JX + 0.2, 2.35, JZ + 0.3, pop(4, 7), 0.32);
      break;
    }
    case 7: { // three things. First: take it. Receive Jesus into your heart
      lights(8);
      const u = smooth(after(5, 6, 18));
      jesus({ expr: "smile", arms: u >= 1 ? "open" : undefined });
      gift(inJesus[0] + (inMan[0] - inJesus[0]) * u, inJesus[1] + 0.18 * Math.sin(Math.PI * u), inJesus[2] + (inMan[2] - inJesus[2]) * u, 0.5);
      man({ expr: at(5, 6) ? "relief_open" : "smile", look: -0.5 });
      heart(MX, 1.55, MZ + 0.45, pop(5, 10), 0.32);
      break;
    }
    case 8: { // second: open it. Confess your sins, accept his grace
      const op = smooth(after(6, 1, 14)), cr = smooth(after(6, 8, 20));
      man({ expr: at(6, 8) ? "relief_open" : at(6, 2) ? "nervous" : "smile", arms: at(6, 2) && !at(6, 8) ? "cross" : undefined });
      glow(MX - 0.4, 1.2, MZ - 0.3, op, 1.1);
      gift(MX - 0.4, 0.98, inMan[2] + 0.05, 0.5, op, cr);
      sin(MX + 0.15, 2.4, MZ + 0.2, pop(6, 3) * (1 - after(6, 8, 10)), 0.8);
      break;
    }
    case 9: { // third: use it. Live in that salvation every day
      lights(8);
      const u = smooth(after(7, 0, 80)), x = -1.0 + 2.6 * u;
      actor(10, MAN, x, 0.6, { expr: "smile", mode: "march" }, 0, 1);
      glow(x, 1.3, 0.4, 0.8, 1.6);
      heart(x, 2.4, 0.6, pop(7, 3), 0.3);
      break;
    }
    case 10: // amid all the Christmas glitter, remember
      lights(16); floorGift();
      break;
    case 11: // Jesus is the only one who was born...
      glow(0, 1.1, -0.2, 1, 2.4);
      fx("baby", 300, 160, fxBaby, 0, 1.0, 0.05, 0.75, 0.4);
      actor(30, MARYM, -0.95, 0.25, { expr: "smile_closed", mode: "sit" });
      actor(31, JOSEPH, 0.95, -0.1, { expr: "smile_closed" });
      star(0.6, 3.6, -4.5, 0.9); glow(0.6, 3.6, -4.6, 1, 2.6);
      break;
    case 12: // ...to die
      sin(-2.5, 13.0, -15, 1, 2.6);
      sin(2.6, 12.4, -15, 1, 2.3);
      break;
    case 13: // he came so that you would have eternal life
      glow(0, 9.6, -16.6, smooth(after(9, 1, 20)), 10);
      break;
    case 14: // ...and truly know God
      lights(8);
      glow(JX, 1.7, JZ - 0.9, 1, 2.2);
      jesus({ expr: "smile", arms: "open" });
      man({ expr: "relief_open", look: -0.5 });
      heart(0.35, 2.5, 0.1, pop(9, 10), 0.4);
      break;
    case 15: // this Christmas, don't just look at the gift: open it! Merry Christmas
      lights(14);
      jesus({ expr: "smile", arms: at(10, 7) ? "open" : undefined });
      man({ expr: at(10, 6) ? "laugh" : "smile", arms: at(10, 7) ? "open" : undefined });
      glow(MX - 0.4, 1.2, MZ - 0.3, 1, 1.1);
      gift(MX - 0.4, 0.98, inMan[2] + 0.05, 0.5, 1, 1);
      break;
  }
  return out;
};
