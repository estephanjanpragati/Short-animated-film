// Stage the cast in the set's local coordinates. Expression cues use the Hindi narration.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { FPS, SHOTS, V3, L, LF, viewCam, origin, clamp01, smooth, easeOut, boatPos, SEA_Y, CAVE, stoneAt } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { JESUS, MARTHA, MARY, LAZARUS, MESSENGER, folk, fxSmoke, fxSpark, fxStone, fxLabel, drawBeast, fxGlow, fxHeart, fxQuestion, fxCry, fxWrapped, fxTear, fxStink } from "./people";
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
type Opts = { expr: Expr; arms?: FrontOpts["arms"]; wave?: number; mode?: "stand" | "sit" | "march" | "fall"; phase?: number; stride?: number;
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
  const side = walking ? true : c < (op.front ?? 0.5) && op.mode !== "sit" && op.mode !== "fall"; // walkers are always drawn in profile (no view flips while tracking)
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
const sparkles = (out: Stage, t: number, c: V3) => {
  for (let n = 0; n < 5; n++) {
    const a = n * 1.26 + t * 0.6, r = 0.55 + 0.08 * Math.sin(t * 3 + n), pop = 0.6 + 0.4 * Math.sin(t * 8 + n * 2);
    fxAt(out, "spark", 200, 200, (p) => fxSpark(p), [c[0] + r * Math.cos(a), c[1] + 0.35 * Math.sin(a) + 0.1, c[2] + 0.05], 0.13 * pop, 0.13 * pop);
  }
};
/** a side-view animal card (people.ts drawBeast) walking along x; faces screen right unless walking the other way */
const _beast = (out: Stage, cam: CamInfo, kind: "ox", p: V3, dx: number, phase: number, scale: number) => {
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 0.8, p[2])) / scale;
  const [w, h, k] = tier(d);
  const ph = Math.round((phase % 1) * 8) / 8;
  const mirror = dx * cam.right.x < 0;
  out.places.push({ key: `B|${kind}|${ph}`, x: p[0], y: p[1], z: p[2], scale, mirror, draw: (pn) => drawBeast(pn, kind, ph), size: [w, h, k] });
  blob(out, p[0], p[1], p[2], scale * 1.4);
};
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
  const since = (line: number, word: number) => (f - LF(line, word)) / FPS;
  const progress = smooth((f - shot.a) / (shot.b - shot.a));
  const lin = clamp01((f - shot.a) / (shot.b - shot.a));
  const actor = (i: number, outfit: Outfit, x: number, z: number, op: Opts, y = 0, dx = 0) =>
    who(out, cam, t, i, outfit, point(x, y, z), [dx, op.mode === "march" ? 0 : 1], { phase: (t * 1.2 + i * 0.21) % 1, ...op });
  /** someone facing a direction (dx, dz) instead of the camera */
  const facing = (i: number, outfit: Outfit, x: number, z: number, dir: [number, number], op: Opts, y = 0) =>
    who(out, cam, t, i, outfit, point(x, y, z), dir, { phase: (t * 1.2 + i * 0.21) % 1, ...op });
  const stone = (n: number, from: V3, to: V3, rate = 1.4) => {
    const u = (t * rate + n * 0.37) % 1, a = point(...from), b = point(...to);
    const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.9 * Math.sin(Math.PI * u), a[2] + (b[2] - a[2]) * u];
    fxAt(out, "stone" + (n % 3), 200, 160, (pn) => fxStone(pn, n), p, 0.17, 0.14, u * 6 + n);
  };
  const label = (text: string, x: number, y: number, z: number, o: number, k = 1) => {
    if (o <= 0) return;
    const s = (0.4 + 0.6 * easeOut(o)) * k;
    fxAt(out, "label" + text, 480, 160, (pn) => fxLabel(pn, text), point(x, y, z), 0.8 * s, 0.27 * s);
  };
  const lying = (i: number, outfit: Outfit, x: number, z: number, r: number, op: Partial<Opts> = {}) =>
    actor(i, outfit, x, z, { expr: "dazed", shut: true, roll: r, noBlob: true, ...op }, 0.3 * Math.sin(Math.abs(r)));
  const ground = (x: number, z: number, w = 1.6) =>
    out.fx.push({ key: "blob|contact|lie", cw: 128, ch: 128, draw: (p) => fxContact(p, "#8a84a8"), ...(() => { const q2 = point(x, 0.022, z); return { x: q2[0], y: q2[1], z: q2[2] }; })(), w, h: 0.55, flat: true, rot: 0 });

  // ---- shared staging ----
  void stone; void lying; void ground; void L; void boatPos; void SEA_Y; void fxSmoke; void _beast;
  const pop = (line: number, word: number, rate = 5) => (at(line, word) ? clamp01(since(line, word) * rate) : 0);
  const D1 = folk(0), D2 = folk(1), D3 = folk(3);
  /** beyond the Jordan: Jesus sits on a stone, his disciples round him */
  const jordan = (je: Expr, opt: { sitAll?: boolean; mess?: Expr | null } = {}) => {
    actor(0, JESUS, 0.7, -1.45, { mode: "sit", expr: je }, 0.34);
    if (opt.sitAll) {
      facing(1, D1, -1.8, -0.9, [1, 0.2], { mode: "sit", expr: "neutral" }, 0.34);
      facing(2, D2, -0.6, 0.3, [0.6, -1], { mode: "sit", expr: "nervous" }, 0.34);
      facing(3, D3, 2.6, -0.6, [-1, -0.3], { mode: "sit", expr: "neutral" }, 0.34);
    } else {
      facing(2, D2, -0.3, -2.3, [0.4, 1], { expr: "neutral" });
      facing(3, D3, 2.9, -1.6, [-1, 0.2], { expr: "nervous" });
    }
    if (opt.mess !== null) facing(4, MESSENGER, opt.sitAll ? 3.6 : 1.9, opt.sitAll ? -1.2 : -0.3, [-1, -0.8], { mode: opt.sitAll ? "stand" : "sit", expr: opt.mess ?? "nervous" });
  };
  /** Lazarus in his grave clothes (a lit card like the cast), shuffling */
  const wrapped = (x: number, z: number, phase: number) => {
    const p = point(x, 0, z), d = cam.pos.distanceTo(tmp.set(p[0], 1.2, p[2]));
    const [w, h, k] = tier(d), ph = Math.round((phase % 1) * 8) / 8;
    out.places.push({ key: `W|${ph}`, x: p[0], y: p[1], z: p[2], draw: (pn) => fxWrapped(pn, ph), size: [w, h, k] });
    blob(out, p[0], p[1], p[2]);
  };
  const heart = (x: number, y: number, z: number, o: number, k = 1) => { if (o > 0) { const g = (0.3 + 0.7 * easeOut(o)) * k; fxAt(out, "heartGold", 200, 200, (p) => fxHeart(p, "#f3c234"), point(x, y + 0.05 * Math.sin(t * 4), z), 0.5 * g, 0.5 * g); } };
  const tear = (x: number, y: number, z: number, n: number) => { const u = (t * 0.9 + n * 0.37) % 1; fxAt(out, "tear", 100, 140, fxTear, point(x, y - 0.32 * u, z), 0.07, 0.1); };
  /** the mourners at the tomb */
  const MOURN: [number, number][] = [[-3.4, 1.8], [-2.2, 2.6], [2.4, 1.8], [3.4, 2.6], [-4.6, 3.2], [1.2, 3.0], [-0.6, 2.8]];
  const mourners = (expr: (n: number) => Expr, skip: number[] = []) => MOURN.forEach(([x, z], n) => {
    if (!skip.includes(n)) facing(10 + n, folk(n + 4), x, z, [-x * 0.3, -1], { expr: expr(n) });
  });
  /** Bethany: the family at their door */
  const family = (le: Expr, me: Expr, ma: Expr) => {
    facing(5, MARTHA, -0.95, -11.2, [0, 1], { expr: me });
    facing(7, LAZARUS, 0, -11.0, [0, 1], { expr: le });
    facing(6, MARY, 0.95, -11.2, [0, 1], { expr: ma });
  };
  const JT: [number, number] = [-1.5, -0.6]; // Jesus at the tomb

  switch (id) {
    case 1: case 9: { // the news reaches Jesus beyond the Jordan
      jordan(id === 1 ? (at(1, 8) ? "neutral" : "smile") : "neutral", { mess: id === 9 ? "pained" : "nervous" });
      break;
    }
    case 2: { // ...and he deliberately stayed two more days
      jordan("smile_closed", { mess: null });
      label("2 दिन", 0.95, 0.6, -1.0, pop(1, 14, 4), 0.75);
      break;
    }
    case 3: { // why?
      jordan("smile_closed", { mess: null });
      const g = pop(1, 19, 6);
      if (g > 0) fxAt(out, "question", 200, 260, fxQuestion, point(-0.7, 1.25 + 0.04 * Math.sin(t * 5), -2.15), 0.32 * g, 0.42 * g);
      break;
    }
    case 4: { // the village of Bethany
      family("smile", "smile", "smile");
      for (let i = 0; i < 4; i++) { const dir = i % 2 ? 1 : -1, x = ((t * 0.7 * dir + i * 3.3) % 12 + 12) % 12 - 6; actor(20 + i, folk(i + 5), x, [-3, 2, -6, 5][i], { mode: "march", expr: "neutral" }, 0, dir); }
      label("बैतनिय्याह", 0, 3.6, -10, pop(2, 0, 3), 4.5);
      break;
    }
    case 5: { // Martha, Mary and their brother Lazarus
      family(at(2, 8) ? "grin" : "smile", at(2, 3) ? "grin" : "smile", at(2, 4) ? "smile" : "smile_closed");
      break;
    }
    case 6: case 27: case 29: { // Jesus often came to their home / lesson / end
      const u = id === 6 ? smooth(Math.min(1, lin * 1.6)) : 1, jx = -3.6 + 1.7 * u;
      if (id === 6 && u < 0.98) actor(0, JESUS, jx, -10.6, { mode: "march", expr: "smile" }, 0, 1);
      else facing(0, JESUS, jx, -10.6, [1, 0.3], { expr: "smile", arms: id === 29 ? "open" : undefined });
      facing(5, MARTHA, -0.95, -11.2, [-1, 0.4], { expr: "grin" });
      facing(7, LAZARUS, 0, -11.0, [-1, 0.5], { expr: id === 6 ? "smile" : "laugh" });
      facing(6, MARY, 0.95, -11.2, [-1, 0.4], { expr: "smile" });
      if (id === 6) heart(-1.0, 2.3, -10.9, pop(2, 13, 3), 0.9);
      break;
    }
    case 7: { // one day Lazarus fell very sick
      actor(7, LAZARUS, 0, -2.35, { mode: "sit", expr: "pained", shut: at(3, 4), headTilt: 0.15 }, 0.5);
      facing(5, MARTHA, -0.72, -1.2, [0.5, -0.5], { expr: "nervous" });
      facing(6, MARY, 0.72, -1.1, [-0.5, -0.5], { expr: "pained" });
      break;
    }
    case 8: { // the sisters sent a message: a runner on the road
      actor(4, MESSENGER, 1.55 - 4.1 * progress, 0.05, { mode: "march", expr: "nervous", stride: 1.2 }, 0, -1);
      break;
    }
    case 10: { // Jesus loved Martha, her sister and Lazarus
      jordan(at(4, 11) ? "smile" : "smile_closed", { mess: null });
      heart(0.7, 2.25, -1.3, pop(4, 11, 3), 0.8);
      break;
    }
    case 11: { // so he stayed where he was two more days
      jordan("smile_closed", { sitAll: true, mess: "nervous" });
      label("2 दिन", 0.7, 2.55, -1.4, pop(4, 19, 4), 1.8);
      break;
    }
    case 12: { // when Jesus reached Bethany: Jesus and the disciples on the road
      const x = 0.2 - 2.3 * progress;
      actor(0, JESUS, x, 0.05, { mode: "march", expr: "neutral" }, 0, -1);
      [D1, D2, D3].forEach((o, k) => actor(1 + k, o, x + 0.85 * (k + 1), [0.35, -0.3, 0.3][k], { mode: "march", expr: k === 1 ? "nervous" : "neutral" }, 0, -1));
      break;
    }
    case 13: { // Lazarus had been in the tomb four days
      mourners(() => "pained");
      label("4 दिन", 0, 3.9, -3.6, pop(5, 10, 4), 3.2);
      break;
    }
    case 14: { // Martha came running
      facing(0, JESUS, -1.0, 0.1, [1, 0.2], { expr: "neutral" });
      facing(1, D1, -1.9, -0.6, [1, 0.3], { expr: "neutral" }); facing(2, D2, -2.6, 0.3, [1, 0.2], { expr: "nervous" });
      const u = smooth(Math.min(1, lin * 1.5)), mx = 2.6 - 2.5 * u;
      if (u < 0.98) actor(5, MARTHA, mx, 0.05, { mode: "march", expr: "pained", stride: 1.1 }, 0, -1);
      else facing(5, MARTHA, mx, 0.05, [-1, 0.3], { expr: "pained" });
      break;
    }
    case 15: case 16: { // "Lord, if you had been here..." / "I am the resurrection and the life"
      facing(5, MARTHA, 0.1, 0.05, [-1, 0.3], { expr: id === 15 ? "pained" : at(6, 18) ? "relief_open" : "nervous" });
      const sp = id === 16 && at(6, 16);
      facing(0, JESUS, -1.0, 0.1, [1, 0.3], { expr: id === 15 ? "neutral" : sp ? "smile" : "smile_closed", arms: sp ? "open" : undefined });
      if (sp) { fxAt(out, "glowWarm", 300, 300, (p) => fxGlow(p, "255,210,140"), point(-1.0, 1.4, 0.0), 2.4 * pop(6, 16, 3), 2.4 * pop(6, 16, 3), 0, true); sparkles(out, t, point(-1.0, 2.3, 0.1)); }
      break;
    }
    case 17: { // Mary fell at his feet weeping
      facing(0, JESUS, -1.0, 0.1, [1, 0.2], { expr: "pained" });
      facing(6, MARY, -0.25, 0.3, [-1, -0.1], { mode: "sit", expr: "pained", shut: true });
      facing(5, MARTHA, 0.55, -0.4, [-1, 0.2], { expr: "pained" });
      tear(-0.17, 1.0, 0.36, 0);
      break;
    }
    case 18: { // the people were weeping
      const ps: [number, number][] = [[-0.6, 1.6], [0.4, 2.0], [1.3, 1.5], [2.1, 2.2], [-1.2, 2.5]];
      ps.forEach(([x, z], n) => { facing(10 + n, folk(n + 4), x, z, [0.2 - n * 0.1, 1], { expr: "pained", shut: n % 2 === 0 }); tear(x + 0.1, 1.45, z + 0.05, n); });
      break;
    }
    case 19: { // and Jesus wept
      facing(0, JESUS, JT[0], JT[1], [0.3, 1], { expr: "pained", shut: at(7, 16) });
      if (at(7, 16)) tear(JT[0] + 0.1, 1.45, JT[1] + 0.05, 0);
      break;
    }
    case 20: { // "take away the stone"
      facing(0, JESUS, JT[0], JT[1], [0.5, -1], { expr: "stern" });
      facing(5, MARTHA, -2.4, 0.1, [0.6, -1], { expr: "nervous" }); facing(6, MARY, -3.1, 0.4, [0.6, -1], { expr: "pained" });
      mourners((n) => (n % 2 ? "nervous" : "pained"), [2, 3, 4, 5]);
      break;
    }
    case 21: { // Martha: "by now there will be a smell"
      facing(5, MARTHA, -2.4, 0.1, [1, -0.4], { expr: at(8, 14) ? "pained" : "nervous", shut: at(8, 14) && !at(8, 17) });
      if (at(8, 14)) { const u = (t * 0.8) % 1; fxAt(out, "stink" + Math.round(u * 8), 300, 300, (p) => fxStink(p, Math.round(u * 8) / 8), point(-1.95, 1.55, 0.2), 0.55, 0.55, 0, true); }
      break;
    }
    case 22: { // four days! the stone rolls away
      const dx = CAVE.openX * stoneAt(f), moving = stoneAt(f) > 0.02 && stoneAt(f) < 0.98;
      for (let k = 0; k < 2; k++) actor(30 + k, folk(10 + k), -1.5 + dx - k * 0.5, CAVE.z + 0.35 + k * 0.45, { mode: moving ? "march" : "stand", expr: "nervous", stride: 0.5 }, 0, 1);
      facing(0, JESUS, JT[0], JT[1], [0.5, -1], { expr: "stern" });
      break;
    }
    case 23: { // Jesus called in a loud voice
      facing(0, JESUS, JT[0], JT[1], [0.6, -0.4], { expr: "grin", arms: "open" });
      const u = (t * 1.6) % 1;
      if (at(9, 5)) fxAt(out, "cry" + Math.round(u * 8), 400, 400, (p) => fxCry(p, Math.round(u * 8) / 8), point(JT[0] + 0.35, 1.55, JT[1] + 0.1), 0.9, 0.9, 0, true);
      break;
    }
    case 24: break; // "Lazarus, come out!" (the dark opening)
    case 25: { // the dead man came out, wrapped in grave clothes
      const u = clamp01(lin * 1.25);
      wrapped(0, -6.3 + 3.2 * u, t * 0.9);
      break;
    }
    case 26: { // ...came out! joy
      wrapped(0, -3.0, t * 0.6);
      facing(0, JESUS, JT[0], JT[1], [0.5, -0.4], { expr: "grin", arms: "open" });
      facing(5, MARTHA, 1.3, -1.0, [-0.4, -1], { expr: "relief_open" }); facing(6, MARY, 2.1, -0.6, [-0.6, -1], { expr: "laugh" });
      mourners((n) => (["shock", "laugh", "relief_open", "shock"] as Expr[])[n % 4], [4]);
      sparkles(out, t, point(0, 2.2, -2.9));
      break;
    }
    case 28: { // he came not to heal the sick but to raise the dead
      fxAt(out, "glowWarm", 300, 300, (p) => fxGlow(p, "255,210,140"), point(0, 1.3, -4.1), 3.2, 3.2, 0, true);
      facing(7, LAZARUS, 0.2, -2.6, [0, 1], { expr: at(10, 13) ? "laugh" : "smile" });
      facing(5, MARTHA, -0.8, -2.2, [0.5, 1], { expr: "relief_open" }); facing(6, MARY, 1.0, -2.0, [-0.5, 1], { expr: "laugh" });
      facing(0, JESUS, -1.6, -1.2, [0.7, 0.5], { expr: "smile", arms: at(10, 15) ? "open" : undefined });
      if (at(10, 15)) sparkles(out, t, point(0.2, 2.2, -2.5));
      break;
    }
  }
  return out;
};
