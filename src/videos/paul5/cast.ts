// Stage the cast in the set's local coordinates. Expression cues use the Hindi narration.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { FPS, SHOTS, V3, L, LF, viewCam, origin, clamp01, smooth, easeOut, boatPos, SEA_Y, AY, STATUES, ALTAR, SPEAK, BENCHES, flipAt } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { PAUL, SILAS, TIMOTHY, OPP, folk, PHIL, DIONYSIUS, DAMARIS, fxSmoke, fxSpark, fxStone, fxLabel, fxSteam, drawBeast, fxGlow, fxStatue, fxGlobe, fxBanner } from "./people";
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
  const label = (text: string, x: number, y: number, z: number, o: number) => {
    if (o <= 0) return;
    const s = 0.4 + 0.6 * easeOut(o);
    fxAt(out, "label" + text, 480, 160, (pn) => fxLabel(pn, text), point(x, y, z), 0.8 * s, 0.27 * s);
  };
  const lying = (i: number, outfit: Outfit, x: number, z: number, r: number, op: Partial<Opts> = {}) =>
    actor(i, outfit, x, z, { expr: "dazed", shut: true, roll: r, noBlob: true, ...op }, 0.3 * Math.sin(Math.abs(r)));
  const ground = (x: number, z: number, w = 1.6) =>
    out.fx.push({ key: "blob|contact|lie", cw: 128, ch: 128, draw: (p) => fxContact(p, "#8a84a8"), ...(() => { const q2 = point(x, 0.022, z); return { x: q2[0], y: q2[1], z: q2[2] }; })(), w, h: 0.55, flat: true, rot: 0 });

  // ---- shared staging ----
  void stone; void label; void lying; void ground; void L; void boatPos; void SEA_Y; void fxSmoke;
  const statues = () => STATUES.forEach(([x, z], i) => fxAt(out, "statue" + (i % 4), 300, 500, (p) => fxStatue(p, i % 4), point(x, 2.3, z), 1.2, 2.0));
  const banner = (o: number, y = 2.05, k = 1, dx = 0) => {
    if (o <= 0) return;
    const sc = (0.4 + 0.6 * easeOut(o)) * k;
    fxAt(out, "bannerUnknown", 960, 180, (pn) => fxBanner(pn, "अनजाने ईश्वर के लिए"), point(ALTAR[0] + dx, y, ALTAR[2] + 0.2), 1.9 * sc, 0.36 * sc);
  };
  /** the Areopagus audience on the stone benches, all turned toward the speaker */
  const audience = (expr: (n: number) => Expr, skip: number[] = []) => {
    BENCHES.forEach(([a, r, h], n) => {
      if (skip.includes(n)) return;
      const x = SPEAK[0] + r * Math.cos(a), z = SPEAK[1] + r * Math.sin(a);
      facing(30 + n, n === 2 ? DIONYSIUS : PHIL(n), x, z, [-Math.cos(a), -Math.sin(a)], { mode: "sit", expr: expr(n) }, AY + h - 0.03);
    });
  };
  const paulSpeaks = (expr: Expr, arms?: "point" | "open" | "cross", dir: [number, number] = [1, 0.4]) =>
    facing(0, PAUL, SPEAK[0], SPEAK[1], dir, { expr, arms, front: -0.3 }, AY);
  const walkers = (n: number) => { for (let i = 0; i < n; i++) { const dir = i % 2 ? 1 : -1, x = ((t * 0.7 * dir + i * 3.1) % 14 + 14) % 14 - 7;
    actor(50 + i, i % 3 ? folk(i + 2) : PHIL(i + 5), x, [2.5, -9.5, 4.5, -12, 1.0, 6][i % 6], { mode: "march", expr: "neutral" }, 0, dir); } };

  switch (id) {
    case 1: { // hook: an altar inscribed "to an unknown god"
      statues();
      facing(0, PAUL, 1.6, -1.9, [1, -0.8], { expr: at(1, 5) ? "grin" : "neutral", front: -0.5, look: 0.4 });
      banner(clamp01(since(1, 5) * 4), 2.05, 0.75, -0.4);
      break;
    }
    case 2: { // ...and Paul started from right there
      audience((n) => (n % 3 ? "neutral" : "smile"));
      paulSpeaks("grin", "point");
      break;
    }
    case 3: { // after Philippi: on the road to Thessalonica
      const x = -0.4 - 3.0 * lin;
      actor(0, PAUL, x, 0.05, { mode: "march", expr: "smile" }, 0, -1);
      actor(1, SILAS, x + 0.95, -0.35, { mode: "march", expr: "grin" }, 0, -1);
      actor(2, TIMOTHY, x + 1.85, 0.3, { mode: "march", expr: "smile", scale: 0.93 }, 0, -1);
      break;
    }
    case 4: case 5: { // Thessalonica: "these men have turned the world upside down!"
      const lead = id === 5;
      actor(10, OPP(0), 0.3, -3.0, { expr: "stern", arms: "point", shut: (f >> 2) % 5 === 0 });
      for (let i = 0; i < (lead ? 3 : 6); i++) actor(11 + i, i % 2 ? folk(i + 4) : OPP(i + 1), [-1.6, 1.9, -2.6, 2.9, -0.6, 1.0][i], [-4.0, -4.2, -4.8, -4.9, -5.2, -5.4][i], { expr: "stern", arms: i % 2 ? "point" : "cross" });
      for (let i = 0; i < 2; i++) { const u = (t * 0.9 + i * 0.5) % 1; fxAt(out, "steam" + Math.round(u * 8), 300, 300, (p) => fxSteam(p, Math.round(u * 8) / 8), point(i ? 1.9 : 0.3, 2.3 + u * 0.4, i ? -4.1 : -2.9), 0.55, 0.55, 0, true); }
      if (lead && at(2, 12)) { const g = clamp01(since(2, 12) * 5); fxAt(out, "globe", 300, 300, fxGlobe, point(0.72, 2.4, -2.9), 0.68 * g, 0.68 * g, Math.PI * flipAt(f)); }
      break;
    }
    case 6: case 7: case 8: { // Berea: they opened the Scriptures every day to check
      const elder = folk(4), reader = folk(1);
      facing(20, elder, -0.6, -1.75, [0.4, 1], { expr: id === 8 ? (at(3, 19) ? "relief_open" : "smile") : "neutral", arms: id === 8 ? "open" : undefined, look: id === 8 ? 0 : 0.5 });
      actor(21, reader, 0.55, -1.6, { mode: "sit", expr: id === 6 ? "neutral" : "smile", look: 0.5 }, 0.45);
      if (id !== 8) { facing(0, PAUL, 1.7, -1.2, [-1, 0.4], { expr: "smile", arms: "open" }); facing(1, SILAS, -1.9, -1.0, [1, 0.3], { expr: "smile" }); }
      if (id === 8 && at(3, 19)) sparkles(out, t, point(-0.6, 1.75, -1.5));
      break;
    }
    case 9: { // Athens: city of the greatest scholars
      statues(); walkers(6);
      actor(0, PAUL, -4.0 + 2.5 * lin, -0.8, { mode: "march", expr: "smile" }, 0, 1);
      break;
    }
    case 10: { // philosophers arguing in the stoa
      const xs = [-12.2, -11.4, -10.2, -12.6, -9.6], zs = [-3.6, -1.8, -2.8, -0.4, -0.6];
      for (let i = 0; i < 5; i++) facing(40 + i, PHIL(i), xs[i], zs[i], [i % 2 ? -1 : 1, 0.3], { expr: (["laugh", "stern", "grin", "neutral", "smile"] as Expr[])[i], arms: (["point", "cross", "open", undefined, "point"] as const)[i] });
      break;
    }
    case 11: { // and idols in every street
      statues(); walkers(4);
      actor(0, PAUL, -3.0 + 6 * lin, -4.6, { mode: "march", expr: "nervous" }, 0, 1);
      actor(22, folk(6), 5.8, -5.55, { mode: "sit", expr: "smile_closed", shut: true });
      actor(23, folk(3), -5.5, -5.1, { mode: "sit", expr: "smile_closed", shut: true });
      break;
    }
    case 12: { // Paul's heart is troubled
      statues();
      actor(0, PAUL, -1.2, -3.2, { expr: at(4, 17) ? "pained" : "nervous", look: 0.3 });
      break;
    }
    case 13: { // he talked with people in the market every day
      statues();
      facing(0, PAUL, -1.0, -1.5, [1, 0.3], { expr: "smile", arms: (f >> 4) % 2 ? "open" : "point", front: -0.3 });
      facing(24, folk(5), 0.4, -1.9, [-1, 0.2], { expr: "neutral" });
      facing(25, PHIL(1), -2.5, -2.4, [1, 0.4], { expr: "neutral" });
      facing(26, folk(2), 0.2, -0.5, [-1, -0.2], { expr: "smile" });
      break;
    }
    case 14: { // the philosophers: "what is this babbler trying to say?"
      facing(40, PHIL(0), 0.4, -1.6, [-1, 0.3], { expr: "laugh", arms: "point" });
      facing(41, PHIL(2), 1.35, -2.0, [-1, 0.2], { expr: "grin", arms: "cross" });
      facing(42, PHIL(4), -0.4, -2.6, [-0.2, 1], { expr: "stern" });
      break;
    }
    case 15: case 16: case 22: case 25: case 32: { // up on the Areopagus, among the scholars
      audience((n) => (id === 25 ? (n % 2 ? "relief_open" : "smile") : id === 32 ? "smile" : n % 3 ? "neutral" : "stern"), id === 32 ? [2] : id === 22 ? [3] : []);
      paulSpeaks(id === 16 || id === 15 ? "smile" : "grin", "open");
      if (id === 32) { facing(3, DIONYSIUS, -0.9, -0.6, [-0.4, 1], { expr: "smile" }, AY); facing(4, DAMARIS, -0.1, -0.2, [-0.6, 1], { expr: "smile" }, AY); }
      if (id === 25) sparkles(out, t, point(0.4, AY + 1.7, -1.3));
      break;
    }
    case 17: case 20: case 24: case 26: { // Paul speaks: "men of Athens..."
      audience((n) => (n % 3 ? "neutral" : "smile"));
      const e: Expr = id === 17 ? "grin" : id === 20 ? "grin" : id === 24 ? "smile_closed" : "relief_open";
      paulSpeaks(e, id === 24 ? "open" : id === 17 ? "open" : "point");
      if (id === 24) fxAt(out, "glowWarm", 300, 300, (p) => fxGlow(p, "255,210,140"), point(SPEAK[0], AY + 1.4, SPEAK[1] - 0.3), 2.6, 2.6, 0, true);
      if (id === 20 || id === 26) sparkles(out, t, point(SPEAK[0] + 0.4, AY + 2.3, SPEAK[1]));
      break;
    }
    case 18: case 19: { // "I saw an altar: TO AN UNKNOWN GOD"
      statues();
      banner(id === 19 ? 1 : clamp01(since(6, 17) * 4), id === 19 ? 1.85 : 1.55, id === 19 ? 0.6 : 0.55);
      if (id === 19) sparkles(out, t, point(ALTAR[0], 1.6, ALTAR[2] + 0.5));
      break;
    }
    case 21: case 27: { // the scholars listen / some mocked
      const mock = id === 27;
      audience((n) => (mock ? (n === 2 ? "nervous" : n % 2 ? "laugh" : "grin") : n === 2 ? "smile" : n % 2 ? "shock" : "neutral"));
      paulSpeaks("smile", "open");
      break;
    }
    case 23: { // the God who made the world does not live in temples made by hands
      statues(); walkers(4);
      break;
    }
    case 28: { // others: "we will hear you again"
      audience((n) => (n === 2 ? "smile" : "neutral"), [5]);
      const [a, r] = BENCHES[5], x0 = SPEAK[0] + r * Math.cos(a);
      actor(35, PHIL(5), x0 + 2.4 * lin, SPEAK[1] + r * Math.sin(a) + 1.2 * lin, { mode: "march", expr: "neutral" }, AY, 1);
      paulSpeaks("smile", "open");
      break;
    }
    case 29: { // but some believed: Dionysius, a woman named Damaris, and others
      audience(() => "smile", [2]);
      paulSpeaks("relief_open", "open");
      facing(3, DIONYSIUS, SPEAK[0] + 1.1, SPEAK[1] + 0.5, [-1, 0.2], { expr: "relief_open" }, AY);
      facing(4, DAMARIS, SPEAK[0] + 1.9, SPEAK[1] + 0.9, [-1, 0.3], { expr: "smile" }, AY);
      sparkles(out, t, point(SPEAK[0] + 1.3, AY + 1.9, SPEAK[1] + 0.6));
      break;
    }
    case 30: case 31: { // lesson: Paul began where they stood
      statues();
      if (id === 30) { actor(0, PAUL, -1.5 + 3.0 * lin, -1.2, { mode: "march", expr: "smile" }, 0, 1); walkers(3); }
      else actor(0, PAUL, 1.35, -2.0, { expr: at(10, 14) ? "smile" : "smile_closed", arms: at(10, 16) ? "open" : undefined });
      banner(id === 31 ? 1 : 0.6, id === 31 ? 1.95 : 2.05, id === 31 ? 0.6 : 0.8, id === 31 ? -0.5 : 0);
      break;
    }
  }
  return out;
};
