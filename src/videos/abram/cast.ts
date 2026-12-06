// Stage the cast in the set's local coordinates. Expression cues use the Hindi narration.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { FPS, SHOTS, V3, L, LF, viewCam, origin, clamp01, smooth, easeOut, TOWER_Z, TIER_HALF, tierTop, IDOLS, SHRINE, ABR, ALTAR } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { LEADER, WORKER, folk, fxSmoke, fxSpark, fxFire, fxVein, fxBubble, fxTongue, fxQuestion, fxLabel, drawBeast, ABRAM, SARAI, LOT, TERAH, NAHOR, MILCAH, SERVANT, fxIdol } from "./people";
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
/** a side-view animal card (people.ts drawBeast) walking along x; faces the way it walks */
const beast = (out: Stage, cam: CamInfo, kind: "camel" | "sheep", p: V3, dx: number, phase: number, scale: number) => {
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 0.8, p[2])) / scale;
  const [w, h, k] = tier(d);
  const ph = Math.round((phase % 1) * 8) / 8;
  const mirror = dx * cam.right.x < 0;
  out.places.push({ key: `B|${kind}|${ph}`, x: p[0], y: p[1], z: p[2], scale, mirror, draw: (pn) => drawBeast(pn, kind, ph), size: [w, h, k] });
  blob(out, p[0], p[1], p[2], scale * 1.4);
};
const workers = Array.from({ length: 12 }, (_, i) => WORKER(i));
const nations = Array.from({ length: 14 }, (_, i) => folk(i * 3 + 2));
const TZ = TOWER_Z, TERR = TZ + TIER_HALF[1] - 0.9, TY = tierTop(1), ZIG = -34;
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
  const lin = clamp01((f - shot.a) / (shot.b - shot.a));
  const actor = (i: number, outfit: Outfit, x: number, z: number, op: Opts, y = 0, dx = 0) =>
    who(out, cam, t, i, outfit, point(x, y, z), [dx, op.mode === "march" ? 0 : 1], { phase: (t * 1.2 + i * 0.21) % 1, ...op });
  const facing = (i: number, outfit: Outfit, x: number, z: number, dir: [number, number], op: Opts, y = 0) =>
    who(out, cam, t, i, outfit, point(x, y, z), dir, { phase: (t * 1.2 + i * 0.21) % 1, ...op });
  /** a speech bubble that pops in at time t0 (s) over a head at (x, y, z) */
  const bubble = (kind: number, x: number, y: number, z: number, t0: number, size = 0.62, dx = 0.35) => {
    const o = (t - t0) * 5;
    if (o <= 0) return;
    const s = 0.5 + 0.5 * easeOut(o), wob = 0.03 * Math.sin(t * 6 + kind);
    fxAt(out, "bubble" + kind, 320, 240, (p) => fxBubble(p, kind), point(x + dx, y + wob, z + 0.05), size * 1.33 * s, size * s);
  };
  const terrace = (n: number, op: (i: number) => Opts) => {
    const xs = [-5.4, -4.3, -3.2, -2.2, -6.5, 2.6];
    for (let i = 0; i < n; i++) actor(10 + i, workers[i], xs[i], TERR, op(i), TY);
  };
  const T0 = shot.a / FPS, dt = t - T0;
  const label = (text: string, x: number, y: number, z: number, w: number, t0: number) => {
    const o = (t - t0) * 5; if (o <= 0) return;
    const sc = 0.5 + 0.5 * easeOut(o);
    fxAt(out, "label" + text, 480, 160, (p) => fxLabel(p, text), point(x, y, z), w * sc, (w / 3) * sc);
  };
  const idols = () => IDOLS.forEach(([x, z], i) => fxAt(out, "idol" + i, 300, 500, (p) => fxIdol(p, i), point(x, 1.0 + 0.78, z), 0.94, 1.56));
  /** the family caravan walking along the road toward +x, centred on c: people in front, camels and the flock behind */
  const caravan = (c: number, people: [Outfit, Opts["expr"]][], camels: number, sheep: number, z0 = 0) => {
    const len = people.length * 0.85 + camels * 2.0 + (sheep ? 1.6 : 0), x = c + len / 2;
    people.forEach(([o, e], k) => actor(10 + k, o, x - k * 0.85, z0 + (k % 2) * 0.45 - 0.15, { mode: "march", expr: e }, 0, 1));
    const xb = x - people.length * 0.85;
    for (let k = 0; k < camels; k++) beast(out, cam, "camel", point(xb - 0.7 - k * 2.0, 0, z0 - 0.35), 1, t * 1.1 + k * 0.37, 1.15);
    for (let k = 0; k < sheep; k++) beast(out, cam, "sheep", point(xb - camels * 2.0 - 0.2 - (k % 4) * 0.8, 0, z0 + 0.7 + Math.floor(k / 4) * 0.6 + (k % 2) * 0.3), 1, t * 1.6 + k * 0.29, 0.5);
  };
  const dur = (shot.b - shot.a) / FPS, mid = dt - dur / 2;
  const [ax, , az] = ABR;
  switch (id) {
    case 1: // hook: at seventy-five he left everything
    { // a tight group for the narrow frame: the family, the camel walking behind them, three sheep in front
      const x = 1.6 + mid;
      ([[ABRAM, "smile"], [SARAI, "smile"], [LOT, "neutral"]] as [Outfit, Opts["expr"]][]).forEach(([o, e], k) => actor(10 + k, o, x - k * 0.85, (k % 2) * 0.35 - 0.1, { mode: "march", expr: e }, 0, 1));
      beast(out, cam, "camel", point(x - 1.1, 0, -1.3), 1, t * 1.1, 1.15);
      for (let k = 0; k < 3; k++) beast(out, cam, "sheep", point(x - 0.2 - k * 0.75, 0, 0.95 + (k % 2) * 0.25), 1, t * 1.6 + k * 0.29, 0.5);
      break;
    }
    case 2: { // ...and he did not even know where he was going
      actor(0, ABRAM, 0.4, 0, { expr: at(1, 16) ? "nervous" : "dazed", look: Math.sin(t * 1.6) * 0.6 });
      const o = (t - L(1, 14)) * 4;
      if (o > 0) fxAt(out, "question", 200, 260, fxQuestion, point(0.85, 1.95 + 0.03 * Math.sin(t * 4), 0.05), 0.32 * (0.5 + 0.5 * easeOut(o)), 0.42 * (0.5 + 0.5 * easeOut(o)));
      break;
    }
    case 3: { // after Babel the peoples scattered over the earth
      const groups: [number, number, number, number][] = [[-5, 4, -1, 0], [5, 2, 1, 1], [-3, 11, -1, 2], [4, 13, 1, 3], [-8, -2, -1, 4]];
      groups.forEach(([x0, z, dir, kind], gi) => {
        const x = x0 + dir * 4.5 * lin;
        for (let k = 0; k < 3; k++) actor(10 + gi * 3 + k, workers[(gi * 3 + k) % 12], x - dir * k * 1.1, z + (k % 2) * 0.5, { mode: "march", expr: "nervous" }, 0, dir);
        bubble(kind, x, 2.5, z, L(2, 3) + gi * 0.2, 0.9, 0);
      });
      break;
    }
    case 4: case 5: { // everywhere new gods, new idols: worshippers kneel before the idols of Ur
      idols();
      for (let i = 0; i < 5; i++) facing(10 + i, folk(i * 2 + 1), -2.6 + i * 1.3, -10.4 + (i % 2) * 0.5, [0, -1], { expr: i % 2 ? "smile_closed" : "neutral", mode: "sit", arms: "open" });
      actor(15, LEADER, 3.7, -11.6, { expr: "grin", arms: "point" });
      break;
    }
    case 6: // Ur of the Chaldeans
      for (let i = 0; i < 6; i++) { const dir = i % 2 ? 1 : -1, x = (((t * 0.9 * dir + i * 2.7) % 9) + 9) % 9 - 4.5; actor(20 + i, folk(i + 3), x, -4 + i * 3.4, { mode: "march", expr: "neutral" }, 0, dir); }
      label("ऊर", 0, 15.5, ZIG, 8, L(3, 2));
      break;
    case 7: // Terah's son Abram
      facing(1, TERAH, 6.6, 2.6, [-1, 0.4], { expr: "smile", arms: at(3, 8) ? "point" : undefined });
      facing(0, ABRAM, 5.6, 3.8, [-0.6, 1], { expr: at(3, 8) ? "smile" : "neutral" });
      break;
    case 8: // his household also worshipped other gods (Joshua 24:2)
      fxAt(out, "homeIdol", 300, 500, (p) => fxIdol(p, 1), point(SHRINE[0], 0.8 + 0.42, SHRINE[2]), 0.5, 0.84);
      facing(1, TERAH, SHRINE[0] - 0.75, SHRINE[2] - 0.1, [1, 0], { expr: "smile_closed", mode: "sit", arms: "open" });
      break;
    case 9: // Sarai was barren: no children
      facing(2, SARAI, 5.9, 2.8, [-1, 0.4], { expr: at(4, 6) ? "pained" : "nervous" });
      facing(0, ABRAM, 6.5, 2.0, [-0.8, 0.6], { expr: "smile_closed", arms: "cross" });
      break;
    case 10: // Terah took his family from Ur
      caravan(mid, [[TERAH, "neutral"], [ABRAM, "neutral"], [SARAI, "neutral"], [LOT, "smile"]], 1, 3);
      break;
    case 11: // ...and settled in Haran
      facing(1, TERAH, -7.4, -4.6, [0.3, 1], { expr: "smile", mode: "sit" });
      for (let i = 0; i < 4; i++) actor(10 + i, SERVANT(i), [-3, 3.5, 6.5, -11][i], [-1, 2.5, -3, 1.5][i], { expr: "smile", mode: i % 2 ? "march" : "stand" }, 0, i % 2 ? 1 : -1);
      for (let k = 0; k < 6; k++) beast(out, cam, "sheep", point(-2 + k * 1.3, 0, 4 + (k % 2) * 1.2), k % 2 ? 1 : -1, 0, 0.5);
      label("हारान", 0, 4.6, -6, 3.6, L(4, 17));
      break;
    case 12: case 13: case 16: case 17: case 21: { // the LORD speaks to Abram in a light from heaven
      const e: Opts["expr"] = id === 12 ? (at(5, 3) ? "shock" : "dazed") : id === 13 ? "relief_open" : id === 16 ? "relief_open" : id === 17 ? "grin" : "laugh";
      facing(0, ABRAM, ax, az, [0, 1], { expr: e, headTilt: id === 12 || id === 13 ? -0.12 : -0.06, arms: id >= 16 ? "open" : undefined });
      sparkles(out, t, point(ax, id === 13 || id === 17 ? 2.2 : 2.5, az + 0.1));
      break;
    }
    case 14: // your relatives and your father's house
      facing(1, TERAH, -7.2, -4.8, [0.3, 1], { expr: "smile", mode: "sit" });
      facing(3, NAHOR, -5.8, -4.4, [-0.4, 1], { expr: "smile", arms: "open" });
      facing(4, MILCAH, -4.9, -4.9, [-0.6, 1], { expr: "smile" });
      facing(5, SERVANT(1), -8.6, -3.6, [0.6, 1], { expr: "neutral" });
      break;
    case 15: break; // the empty road to a land not yet shown
    case 18: { // in you all the families of the earth will be blessed
      for (let i = 0; i < 6; i++) actor(10 + i, nations[i], (i - 2.5) * 0.95, -3.8, { expr: "smile", arms: "open" });
      for (let i = 0; i < 8; i++) actor(20 + i, nations[i + 4], (i - 3.5) * 0.85, -1.4 + (i % 2) * 0.35, { expr: at(6, 19) ? "laugh" : "smile", arms: "open" });
      sparkles(out, t, point(0, 2.6, -2.6));
      break;
    }
    case 19: break; // remember Babel?
    case 20: { // "come, let us make a name for ourselves"
      actor(0, LEADER, 0, -13.2, { expr: "laugh", arms: "open" });
      for (let i = 0; i < 8; i++) { const sx = i % 2 ? 1 : -1, k = Math.floor(i / 2); facing(10 + i, workers[i], sx * (1.0 + k * 0.55), -11.6 + k * 0.55, [-sx, -0.6], { expr: i % 3 ? "grin" : "laugh", arms: "open" }); }
      break;
    }
    case 22: { // and Abram went, as the LORD had told him
      const x = 0.2 + 1.0 * dt;
      actor(0, ABRAM, x, -1.2, { mode: "march", expr: "smile" }, 0, 1);
      actor(2, SARAI, x - 1.3, -0.8, { mode: "march", expr: "smile" }, 0, 1);
      actor(3, LOT, x - 2.5, -1.3, { mode: "march", expr: "neutral" }, 0, 1);
      facing(1, TERAH, -3.2, -3.4, [1, 0.6], { expr: "smile_closed", arms: "open" });
      break;
    }
    case 23: // Sarai, his nephew Lot, the servants and the flocks
      caravan(mid, [[ABRAM, "smile"], [SARAI, "smile"], [LOT, "grin"], [SERVANT(0), "neutral"], [SERVANT(1), "smile"]], 2, 8);
      break;
    case 24: // age: seventy-five!
      actor(0, ABRAM, 0.3, 0, { mode: "march", expr: at(8, 18) ? "grin" : "smile" }, 0, 1);
      label("75 साल!", 0.3, 2.5, 0.1, 0.95, L(8, 18));
      break;
    case 25: // they reached the land of Canaan
      caravan(-1 + mid, [[ABRAM, "relief_open"], [SARAI, "smile"], [LOT, "grin"], [SERVANT(0), "smile"]], 2, 6, 2);
      label("कनान", 0, 4.6, -5, 4.0, L(9, 1));
      break;
    case 26: // the LORD appeared: "to your offspring I will give this land"
      facing(0, ABRAM, 1.2, -4.9, [0, 1], { expr: at(9, 10) ? "relief_open" : "shock", headTilt: -0.12 });
      facing(2, SARAI, -0.6, -3.8, [0.6, 0.5], { expr: "relief" });
      sparkles(out, t, point(1.2, 2.5, -4.8));
      break;
    case 27: case 28: case 30: { // he built an altar there; fire and smoke rise
      const [qx, , qz] = ALTAR;
      fxAt(out, "fire" + (f % 4), 300, 400, (p) => fxFire(p, Math.floor(t * 8) / 8, 0.9), point(qx, 1.46, qz), 0.6, 0.8);
      for (let k = 0; k < 3; k++) { const u = (t * 0.3 + k / 3) % 1; fxAt(out, "smoke" + Math.round(u * 8), 300, 300, (p) => fxSmoke(p, Math.round(u * 8) / 8), point(qx + 0.2 * k - 0.2, 2.2 + u * 2.6, qz - 0.2), 0.9 + u, 0.9 + u, 0, true); }
      facing(0, ABRAM, qx + 1.4, qz + 0.6, [-1, -0.2], { expr: id === 27 ? "smile_closed" : "smile", arms: "open" });
      if (id >= 28) { facing(2, SARAI, qx + 2.4, qz + 1.2, [-1, -0.3], { expr: "smile" }); facing(3, LOT, qx - 1.4, qz + 1.0, [1, -0.3], { expr: "smile" }); }
      if (id === 30) for (let k = 0; k < 5; k++) beast(out, cam, "sheep", point(-6 + k * 1.4, 0, 1.5 + (k % 2)), k % 2 ? 1 : -1, 0, 0.5);
      break;
    }
    case 29: // faith: just the next step
      actor(0, ABRAM, -0.5 + 1.1 * lin, 0, { mode: "march", expr: "smile" }, 0, 1);
      break;
  }
  return out;
};
