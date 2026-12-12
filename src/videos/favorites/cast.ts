// Stage the cast in the set's local coordinates. Expression cues use the Hindi narration.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { FPS, SHOTS, V3, LF, viewCam, origin, clamp01, smooth } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { REBEKAH, ESAU, JACOB, ISAAC, ABRAHAM, MOM, KID_A, KID_B, fxFire, fxBowl, fxBow, fxSteamTrail, fxGlow, fxLetter, fxQuestion, fxHeart, drawBeast, ISAAC_OLD, fxMat, fxThought, fxNo, fxWall, fxCrack } from "./people";
import type { Outfit as O2 } from "./toon";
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
  const bowl = (x: number, y: number, z: number, full: boolean, w = 0.88) =>
    fx("bowl" + full, 200, 140, p => fxBowl(p, full), x,y,z,w,w*0.7);
  const hearth = () => {
    const phase = Math.floor(t * 12) % 24 / 12;
    fx("fire" + phase,300,400,p => fxFire(p,phase),0,0.22,2.72,0.66,0.46,true);
    bowl(0,0.51,2.83,true);
    fx("steam" + phase,100,100,p => fxSteamTrail(p,phase/2),0,0.98,2.84,0.69,0.58,true);
  };
  const after = (line: number, word: number, d = 10) => clamp01((f - LF(line, word)) / d);
  const goat = (x: number, z: number, dx: number, ph: number, scale = 0.78) => {
    const pp = point(x, 0, z), d = cam.pos.distanceTo(tmp.set(pp[0], 0.6, pp[2])) / scale, [w, h, k] = tier(d), q = Math.round((ph % 1) * 8) / 8;
    out.places.push({ key: `B|goat|${q}`, x: pp[0], y: 0, z: pp[2], scale, mirror: dx * cam.right.x < 0, draw: (pn) => drawBeast(pn, "goat", q), size: [w, h, k] });
    blob(out, pp[0], 0, pp[2], scale * 1.3);
  };
  const mat = (x: number, z: number) => fx("mat", 300, 100, fxMat, x, 0.08, z + 0.08, 1.15, 0.26);
  /** Isaac on his mat at the tent mouth (young by default; the old one is blind, eyes shut) */
  const isaac = (x: number, z: number, op: Partial<Opts> = {}, o: O2 = ISAAC) => {
    mat(x, z); actor(2, o, x, z, { expr: "neutral", mode: "sit", shut: o === ISAAC_OLD, ...op });
  };
  const bow = (x: number, z: number) => fx("bow", 100, 175, fxBow, x - 0.27, 1.19, z - 0.13, 0.61, 1.1);
  const pop = (line: number, word: number, d = 8) => { const u = after(line, word, d); return u * (1 + 0.25 * Math.sin(Math.PI * u)); };
  const heart = (x: number, y: number, z: number, k: number, col = "#e8505b") =>
    k > 0 && fx("heart" + col, 200, 200, (pn) => fxHeart(pn, col), x, y + 0.03 * Math.sin(t * 3 + x), z, 0.42 * k + 0.01, 0.42 * k + 0.01);
  const no = (x: number, y: number, z: number, k: number, w = 0.7) => k > 0 && fx("no", 200, 200, fxNo, x, y, z, w * k + 0.01, w * k + 0.01);
  const ask = (x: number, y: number, z: number, k: number) => k > 0 && fx("q", 200, 260, fxQuestion, x, y, z, 0.34 * k + 0.01, 0.44 * k + 0.01);
  /** the two "teams": Isaac + Esau on the left, Rebekah + Jacob on the right */
  const teams = (gap: number, dir: number, e: { ie: Expr; rj: Expr }, isaacO: O2 = ISAAC) => {
    actor(2, isaacO, -gap - 0.6, 1.9, { expr: e.ie, shut: isaacO === ISAAC_OLD }, 0, dir);
    actor(0, ESAU, -gap, 2.0, { expr: e.ie === "smile" ? "grin" : e.ie }, 0, dir);
    actor(3, REBEKAH, gap, 1.9, { expr: e.rj }, 0, -dir);
    actor(1, JACOB, gap + 0.6, 2.0, { expr: e.rj === "smile" ? "smile_closed" : e.rj }, 0, -dir);
  };
  switch (id) {
    case 1: { // papa's favourite one son, mummy's the other
      const pa = at(1, 0), ma = at(1, 5);
      actor(2, ISAAC, -1.15, 1.9, { expr: pa ? "laugh" : "neutral", arms: pa ? "open" : undefined }, 0, 0.5);
      actor(0, ESAU, -0.5, 2.0, { expr: pa ? "grin" : "neutral" }, 0, -0.5);
      bow(-0.5, 2.0);
      actor(3, REBEKAH, 0.55, 1.9, { expr: ma ? "smile" : "neutral", arms: ma ? "open" : undefined }, 0, 0.5);
      actor(1, JACOB, 1.15, 2.0, { expr: ma ? "smile_closed" : "neutral" }, 0, -0.5);
      heart(-0.83, 2.55, 1.95, pop(1, 0));
      heart(0.85, 2.5, 1.95, pop(1, 5));
      break;
    }
    case 2: { // a Bible home that broke inside
      const sad = at(1, 13);
      teams(1.05, sad ? -0.7 : 0, { ie: sad ? "stern" : "neutral", rj: sad ? "stern" : "neutral" });
      if (at(1, 16)) { const k = after(1, 16, 10); fx("crack", 120, 300, fxCrack, 0, 0.62 * k + 0.01, 1.95, 0.5 * k + 0.01, 1.25 * k + 0.01); }
      break;
    }
    case 3: { // Esau the hunter, roaming the open country
      const walk = clamp01((f - shot.a) / 54), ex = -1.5 + 1.6 * walk;
      actor(0, ESAU, ex, 0.5, { expr: "grin", mode: walk < 1 ? "march" : "stand" }, 0, walk < 1 ? 1 : 0.4);
      if (walk < 1) fx("bow", 100, 175, fxBow, ex - 0.17, 1.02, 0.42, 0.42, 0.76); else bow(ex, 0.5);
      break;
    }
    case 4: // Jacob, quiet, at home among the tents
      fx("fire" + Math.floor(t * 12) % 24 / 12, 300, 400, (pn) => fxFire(pn, Math.floor(t * 12) % 24 / 12), -0.35, 0.22, 2.72, 0.66, 0.46, true);
      fx("bowlpot", 200, 140, (pn) => fxBowl(pn, true), -0.35, 0.51, 2.83, 0.88, 0.62);
      fx("steam" + Math.floor(t * 12) % 24 / 12, 100, 100, (pn) => fxSteamTrail(pn, Math.floor(t * 12) % 24 / 24), -0.35, 0.98, 2.84, 0.69, 0.58, true);
      actor(1, JACOB, 0.5, 2.15, { expr: at(2, 8) ? "smile_closed" : "smile" }, 0, -0.5);
      break;
    case 5: { // Isaac loved Esau, because he liked the taste of the game
      isaac(-0.25, 0.9, { expr: at(3, 13) ? "lick" : "smile", arms: "open" });
      actor(0, ESAU, 0.75, 1.25, { expr: "grin" }, 0, -0.7);
      bow(0.75, 1.25);
      if (at(3, 10)) {
        fx("bowl1", 200, 140, (pn) => fxBowl(pn, true), 0.2, 0.18, 1.45, 0.5, 0.35);
        const ph = Math.floor(t * 12) % 24 / 24;
        fx("steam" + ph, 100, 100, (pn) => fxSteamTrail(pn, ph), 0.2, 0.45, 1.46, 0.4, 0.34, true);
      }
      heart(-0.25, 1.75, 0.95, pop(3, 7));
      break;
    }
    case 6: // but Rebekah loved Jacob
      actor(3, REBEKAH, -0.55, 2.15, { expr: "smile", arms: "open" }, 0, 0.6);
      actor(1, JACOB, 0.35, 2.2, { expr: "smile_closed" }, 0, -0.4);
      heart(-0.55, 2.45, 2.15, pop(3, 21));
      break;
    case 7: // the Bible records it honestly, but does not call it right
      teams(0.55, 0, { ie: "neutral", rj: "neutral" });
      fx("glow", 300, 300, (pn) => fxGlow(pn), 0, 3.55, 0.4, 3.0, 3.0, true);
      fx("scroll", 240, 160, fxLetter, 0, 3.55, 0.5, 1.4 * (0.9 + 0.1 * progress), 0.94 * (0.9 + 0.1 * progress));
      no(0, 1.45, 2.1, pop(4, 11), 0.9);
      break;
    case 8: // favouritism is always wrong
      actor(2, ISAAC, -0.95, 1.5, { expr: "laugh", arms: "open" }, 0, 0.6);
      actor(0, ESAU, -0.35, 1.6, { expr: "grin" }, 0, -0.5);
      actor(1, JACOB, 0.95, 1.7, { expr: at(4, 15) ? "pained" : "nervous" }, 0, -0.8);
      no(-0.65, 2.45, 1.6, pop(4, 16));
      break;
    case 9: // two teams in one home: rivalry
      teams(0.85, at(5, 5) ? 0.8 : 0, { ie: at(5, 7) ? "stern" : "neutral", rj: at(5, 7) ? "stern" : "neutral" });
      break;
    case 10: // secrets and distrust
      actor(3, REBEKAH, -2.0, 1.3, { expr: "stern" }, 0, 0.7);
      actor(1, JACOB, -1.45, 1.35, { expr: "nervous" }, 0, -0.7);
      actor(0, ESAU, -0.45, 1.0, { expr: at(5, 11) ? "stern" : "neutral", arms: at(5, 11) ? "cross" : undefined }, 0, -0.8);
      ask(-0.45, 2.3, 1.0, pop(5, 11));
      break;
    case 11: { // God told Rebekah: the elder will serve the younger
      actor(3, REBEKAH, -0.4, 1.6, { expr: at(6, 4) ? "relief_open" : "neutral", look: at(6, 4) ? 0 : 0.4 }, 0, 0.3);
      const g = after(6, 4, 20);
      if (g > 0) fx("voice", 300, 300, (pn) => fxGlow(pn), -0.4, 3.0, 1.2, 2.6 * g + 0.01, 2.6 * g + 0.01, true);
      if (at(6, 10)) { const k = after(6, 10, 10); fx("scroll", 240, 160, fxLetter, -0.4, 3.0, 1.3, 1.0 * k + 0.01, 0.67 * k + 0.01); }
      break;
    }
    case 12: case 13: { // did she tell Isaac? many scholars say: yes, she did
      const yes = id === 13 && at(7, 10);
      isaac(0.2, 0.9, { expr: yes ? "smile" : "neutral", headTilt: yes ? 5 * Math.sin((f - LF(7, 10)) * 0.35) : 0 });
      mat(-1.0, 1.05);
      actor(3, REBEKAH, -1.0, 1.05, { expr: id === 12 ? "neutral" : "smile", mode: "sit", arms: "open" }, 0, 1);
      if (id === 12) ask(-0.4, 1.95, 0.95, pop(6, 15));
      if (id === 13 && at(7, 11)) { const k = after(7, 11, 8); fx("knew", 300, 260, fxThought, 0.02, 1.9, 0.85, 0.62 * k + 0.01, 0.54 * k + 0.01); }
      break;
    }
    case 14: { // the promise was clear: Abraham, Isaac, Jacob
      fx("glow", 300, 300, (pn) => fxGlow(pn), 0, 2.6, 1.0, 4.0, 4.0, true);
      if (at(7, 16)) actor(4, ABRAHAM, -1.05, 1.85, { expr: "smile" }, 0, 0.3);
      if (at(7, 17)) actor(2, ISAAC, 0, 1.9, { expr: "smile" });
      if (at(7, 18)) actor(1, JACOB, 1.05, 1.85, { expr: "smile" }, 0, -0.3);
      break;
    }
    case 15: { // yet old Isaac secretly set out to bless Esau
      isaac(-0.25, 0.9, { expr: at(8, 8) ? "smile" : "nervous", arms: at(8, 8) ? "open" : undefined, look: at(8, 4) && !at(8, 8) ? -0.8 : 0 }, ISAAC_OLD);
      actor(0, ESAU, 0.75, 1.25, { expr: at(8, 8) ? "grin" : "neutral" }, 0, -0.7);
      bow(0.75, 1.25);
      break;
    }
    case 16: { // his own liking and custom above God's word
      isaac(0, 0.9, { expr: at(8, 12) ? "lick" : "neutral" }, ISAAC_OLD);
      const b1 = after(8, 12, 12), ph = Math.floor(t * 12) % 24 / 24;
      if (b1 > 0) {
        fx("bowlhi", 200, 140, (pn) => fxBowl(pn, true), -0.5, 1.95 + 0.25 * b1, 1.0, 0.62, 0.43);
        fx("steam" + ph, 100, 100, (pn) => fxSteamTrail(pn, ph), -0.5, 2.3 + 0.25 * b1, 1.01, 0.45, 0.38, true);
      }
      if (at(8, 15)) { const k = after(8, 15, 10); fx("scroll", 240, 160, fxLetter, 0.45, 1.65 - 0.2 * after(8, 18, 14), 1.0, 0.62 * k + 0.01, 0.41 * k + 0.01); }
      break;
    }
    case 17: { // parents, love your children equally
      actor(5, MOM, 0, 0.95, { expr: "smile", arms: "open" });
      actor(6, KID_A, -0.62, 1.15, { expr: at(9, 5) ? "laugh" : "smile" }, 0, 0.5);
      actor(7, KID_B, 0.62, 1.15, { expr: at(9, 5) ? "laugh" : "smile" }, 0, -0.5);
      heart(-0.62, 1.55, 1.2, pop(9, 5));
      heart(0.62, 1.55, 1.2, pop(9, 5));
      break;
    }
    case 18: { // favouritism builds a wall between the children's hearts
      const apart = at(9, 8);
      actor(6, KID_A, -0.6, 1.15, { expr: apart ? "pained" : "neutral" }, 0, apart ? -0.6 : 0);
      actor(7, KID_B, 0.6, 1.15, { expr: apart ? "pained" : "neutral" }, 0, apart ? 0.6 : 0);
      heart(-0.6, 1.55, 1.2, pop(9, 11), "#c9a3b0");
      heart(0.6, 1.55, 1.2, pop(9, 11), "#c9a3b0");
      const w = after(9, 14, 26);
      if (w > 0) { const rows = Math.max(1, Math.round(8 * w)); fx("wall" + rows, 300, 300, (pn) => fxWall(pn, rows / 8), 0, 0.42, 1.2, 0.72, 0.84); }
      break;
    }
    case 19: { // have you felt favouritism at home? next: Rebekah's plan
      const tease = at(10, 12);
      actor(2, ISAAC_OLD, -1.2, 1.9, { expr: "neutral", shut: true }, 0, 0.3);
      actor(0, ESAU, -0.62, 2.0, { expr: "neutral" }, 0, 0.3);
      bow(-0.62, 2.0);
      actor(3, REBEKAH, 0.5, 1.9, { expr: tease ? "stern" : "neutral", arms: tease ? "point" : undefined }, 0, tease ? 0.8 : 0);
      actor(1, JACOB, 1.08, 2.0, { expr: tease ? "nervous" : "neutral" }, 0, -0.5);
      const g = after(10, 14, 40);
      if (g > 0) goat(2.4 - 2.35 * g, 2.85, -1, g < 1 ? t * 1.3 : 0);
      ask(0, 2.35, 1.95, pop(10, 0));
      break;
    }
  }
  return out;
};
