// Stage the cast in the set's local coordinates. Expression cues use the Hindi narration.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { FPS, SHOTS, V3, LF, viewCam, origin, clamp01, smooth } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { MOM, KID_A, SITTER, FRIEND, fxGlow, fxLetter, fxQuestion, fxHeart, fxThought, fxNo, fxCrack, fxDark, JUDGE, ACCUSED, MAN, fxScales, fxGate, fxCoin, fxDrop, fxChurch, fxBook } from "./people";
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
  const ask = (x: number, y: number, z: number, k: number, s = 1) => card("q", 200, 260, fxQuestion, x, y, z, 0.34 * s, 0.44 * s, k);
  const glow = (x: number, y: number, z: number, k: number, w: number) => card("glow", 300, 300, (pn) => fxGlow(pn), x, y, z, w, w, k, true);
  const sin = (x: number, y: number, z: number, k: number, w = 1.0) => card("sin", 300, 200, fxDark, x, y + 0.04 * Math.sin(t * 2.5), z, w, w * 0.67, k);
  /** the judge on his dais behind the bench; the scales of justice on the curtain behind him */
  const judge = (op: Partial<Opts>, tilt = 0) => {
    actor(8, JUDGE, 0, -2.35, { expr: "neutral", ...op }, 0.4);
    scales(0, 3.15, -3.38, 1, 0.95, tilt);
  };
  const crowd = (e: Expr) => {
    actor(5, MOM, -1.1, 0.8, { expr: e }, 0, 0.3);
    actor(9, SITTER, -0.55, 1.0, { expr: e }, 0, 0.2);
    actor(10, MAN, 0, 0.85, { expr: e });
    actor(11, FRIEND, 0.55, 1.0, { expr: e }, 0, -0.2);
    actor(6, KID_A, 1.05, 0.8, { expr: e }, 0, -0.3);
  };
  switch (id) {
    case 1: // if God is love...
      crowd(at(1, 2) ? "relief_open" : "neutral");
      glow(0, 3.35, 0.4, after(1, 2, 12), 2.6);
      heart(0, 3.35, 0.5, pop(1, 2, 10), 1.15);
      break;
    case 2: // ...why doesn't everyone just go to heaven?
      crowd(at(1, 9) ? "nervous" : "relief_open");
      glow(0, 3.5, 0.4, after(1, 8, 12), 2.8);
      card("gate", 300, 300, fxGate, 0, 3.5, 0.5, 1.7, 1.7, pop(1, 8, 10));
      ask(1.0, 3.3, 0.6, pop(1, 9), 1.3);
      break;
    case 3: // good question: God is love, and he is also just
      actor(10, MAN, 0, 0.9, { expr: at(2, 1) ? "smile" : "neutral" });
      heart(-0.72, 3.25, 0.6, pop(2, 5), 0.9);
      scales(0.72, 3.25, 0.6, pop(2, 9), 1.0);
      break;
    case 4: { // picture a court: a man has done a terrible crime
      judge({ expr: "stern" });
      actor(12, ACCUSED, -0.9, -0.25, { expr: at(3, 6) ? "grin" : "neutral" }, 0, 0.5);
      sin(-0.9, 2.55, -0.25, pop(3, 6), 1.0);
      break;
    }
    case 5: // the judge: I am very kind...
      judge({ expr: at(3, 13) ? "smile" : "neutral", arms: at(3, 13) ? "open" : undefined });
      break;
    case 6: { // ...go, you are free
      const walk = clamp01((f - shot.a) / 34), ex = -0.9 + 1.85 * walk;
      judge({ expr: "smile", arms: "open" });
      actor(12, ACCUSED, ex, 0.8, { expr: "laugh", mode: walk < 1 ? "march" : "stand" }, 0, walk < 1 ? 1 : 0.4);
      break;
    }
    case 7: // is he a good judge? No!
      judge({ expr: at(4, 5) ? "nervous" : "smile", arms: at(4, 5) ? undefined : "open" });
      ask(0.62, 2.95, -2.0, pop(4, 0));
      no(0, 2.15, -1.7, pop(4, 5, 6), 1.25);
      break;
    case 8: // a judge who ignores the crime is not just
      judge({ expr: "smile_closed", shut: true, arms: "cross", look: 0.8 }, -0.38 * smooth(after(4, 13, 14)));
      sin(-0.9, 2.0, -0.25, 1, 0.9);
      break;
    case 9: { // God cannot ignore sin, nor pretend it never happened
      actor(10, MAN, 0, 0.9, { expr: at(5, 8) ? "nervous" : "neutral", arms: at(5, 8) ? "cross" : undefined });
      glow(0, 3.6, 0.5, 1, 2.6);
      const grow = 1 + 0.35 * smooth(after(5, 15, 10));
      sin(0, 2.55 + 0.12 * (grow - 1), 0.9, pop(5, 2), 0.95 * grow);
      break;
    }
    case 10: // the wages of sin is death
      actor(10, MAN, 0, 0.9, { expr: at(6, 7) ? "pained" : "nervous" });
      glow(0, 3.55, 0.4, 1, 2.4);
      fx("scroll", 240, 160, fxLetter, 0, 3.55, 0.5, 1.3, 0.87);
      sin(0, 2.45, 0.9, 1, 0.95);
      break;
    case 11: // not just the body's death: separated from God forever
      actor(10, MAN, -1.0, 0.9, { expr: "pained" }, 0, 0.6);
      sin(-1.0, 2.45, 0.9, 1, 0.85);
      glow(1.05, 1.9, 0.6, 1, 2.2);
      card("crack", 120, 300, fxCrack, 0.05, 0.95, 1.0, 0.6, 1.9, after(6, 19, 10));
      break;
    case 12: // and we think: I have to do something myself!
      actor(10, MAN, 0, 1.0, { expr: at(7, 4) ? "stern" : "neutral", arms: at(7, 4) ? "cross" : undefined });
      card("think", 300, 260, fxThought, 0.48, 2.0, 1.0, 0.72, 0.62, after(7, 2, 8));
      break;
    case 13: case 14: { // charity, good works, baptism, church every day -- good, but none of them erases sin
      const late = id === 14, y = late ? 2.1 : 2.25, k = (l: number, w: number) => (late ? 1 : pop(l, w));
      actor(10, MAN, 0, 1.0, { expr: late ? (at(8, 4) ? "pained" : "smile") : "grin" });
      card("coin", 160, 160, fxCoin, -0.75, y, 1.0, 0.36, 0.36, k(7, 9));
      card("goodheart", 200, 200, (pn) => fxHeart(pn, "#5d9a4a"), -0.25, y, 1.0, 0.4, 0.4, k(7, 10));
      card("drop", 120, 160, fxDrop, 0.25, y, 1.0, 0.27, 0.36, k(7, 12));
      card("church", 200, 220, fxChurch, 0.75, y, 1.0, 0.4, 0.44, k(7, 13));
      if (late) {
        const pulse = 1 + 0.15 * Math.sin(Math.PI * after(8, 9, 10));
        sin(0, 2.95, 0.95, 1, 1.25 * pulse);
        no(0, 2.12, 1.05, pop(8, 12, 6), 1.0);
      }
      break;
    }
    case 15: // so how can anyone be saved?
      actor(10, MAN, 0, 0.9, { expr: "nervous", look: 0.3 * Math.sin(t * 1.5) });
      ask(0.48, 2.45, 0.9, pop(9, 4));
      break;
    case 16: // next reel: the diary of your life, and a scale
      actor(10, MAN, 0, 0.9, { expr: at(9, 14) ? "relief_open" : "neutral" });
      glow(0, 3.25, 0.4, 1, 3.0);
      card("book", 220, 180, fxBook, -0.58, 3.2, 0.5, 0.8, 0.65, pop(9, 14));
      scales(0.6, 3.2, 0.5, pop(9, 17), 0.9);
      break;
  }
  return out;
};
