// Stage the cast in the set's local coordinates. Expression cues use the Hindi narration.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, fxContact, fxShadow } from "./toon";
import { FPS, SHOTS, V3, L, LF, viewCam, origin, clamp01, smooth, easeOut, boatPos, quakeAt, SEA_Y } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { PAUL, SILAS, TIMOTHY, MACEDON, LYDIA, SLAVEGIRL, OWNER, LICTOR, MAGISTRATE, JAILER, JWIFE, PRISONER, OPP, folk, fxSmoke, fxSpark, fxStone, fxLabel, fxSteam, drawBeast,
  fxNote, fxNo, fxCoin, fxPurse, fxSword, fxRod, fxChain, fxMallet, fxCrack, fxBasin, fxCloth, fxGlow, fxLantern, fxKnock } from "./people";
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
  const P_SIT: [number, number] = [-1.55, -2.25], S_SIT: [number, number] = [-0.55, -2.3];
  const sing = (k0: number) => { // notes rising from the two singers, and a warm glow behind them
    fxAt(out, "glowWarm", 300, 300, (p) => fxGlow(p, "255,200,120"), point(-1.05, 1.2, -2.75), 3.2, 3.2, 0, true);
    for (let n = 0; n < 7; n++) {
      const u = (t * 0.45 + n / 7) % 1, sx = n % 2 ? S_SIT[0] : P_SIT[0];
      const s2 = 0.16 + 0.1 * Math.sin(Math.PI * u);
      fxAt(out, "note" + ((n + k0) % 3), 200, 260, (p) => fxNote(p, (n + k0) % 3), point(sx + 0.25 + 0.5 * u + 0.12 * Math.sin(t * 2 + n), 1.25 + 1.9 * u, -2.0 + 0.3 * Math.sin(n)), s2, s2 * 1.3, 0.3 * Math.sin(t * 2 + n));
    }
  };
  const inStocks = (expr: Expr, shut = false, sx = 0) => {
    actor(0, PAUL, P_SIT[0] + sx, P_SIT[1], { mode: "sit", expr, shut, arms: shut ? "open" : undefined });
    actor(1, SILAS, S_SIT[0] + sx, S_SIT[1], { mode: "sit", expr, shut, arms: shut ? "open" : undefined });
  };
  const prisoners = (expr: Expr, shut = false) => {
    const px = [-3.4, -4.0, -3.6], pz = [-2.0, -1.1, -0.1];
    for (let i = 0; i < 3; i++) facing(60 + i, PRISONER(i), px[i], pz[i], [1, -0.2], { mode: i === 1 ? "stand" : "sit", expr, shut });
  };
  const torch = (p: V3, k = 1) => fxAt(out, "lantern", 300, 300, fxLantern, p, 0.55 * k, 0.55 * k, 0, true);
  const boatAt = (): V3 => { const b = boatPos(t); return [b[0], SEA_Y + 1.0 + 0.25 + 0.05 * Math.sin(t * 1.6), b[2]]; };

  switch (id) {
    case 1: { // hook: whip wounds, feet in the stocks
      inStocks("pained", at(1, 4));
      for (let n = 0; n < 2; n++) fxAt(out, "chain0", 260, 120, (p) => fxChain(p, 0), point(n ? -0.4 : -1.4, 0.55, -1.45), 0.36, 0.17);
      break;
    }
    case 2: case 16: case 27: { // ...and at midnight they were singing
      inStocks("relief_open", true);
      sing(id);
      if (id !== 16) prisoners(id === 27 ? "relief" : "shock", id === 27);
      break;
    }
    case 3: { // second journey: Paul, Silas and young Timothy on the road
      const x = -0.4 - 3.0 * lin;
      actor(0, PAUL, x, 0.05, { mode: "march", expr: "smile" }, 0, -1);
      actor(1, SILAS, x + 0.95, -0.35, { mode: "march", expr: "grin" }, 0, -1);
      actor(2, TIMOTHY, x + 1.85, 0.3, { mode: "march", expr: "smile", scale: 0.93 }, 0, -1);
      break;
    }
    case 4: { // wherever they turned, the Holy Spirit stopped them
      const stop = clamp01((f - shot.a) / 12), x = -2.6 + 0.6 * (1 - stop);
      actor(0, PAUL, x, 0.05, stop < 1 ? { mode: "march", expr: "nervous" } : { expr: "nervous", arms: "open" }, 0, -1);
      actor(1, SILAS, x + 0.95, -0.35, stop < 1 ? { mode: "march", expr: "nervous" } : { expr: "shock" }, 0, -1);
      actor(2, TIMOTHY, x + 1.85, 0.3, stop < 1 ? { mode: "march", expr: "nervous", scale: 0.93 } : { expr: "nervous", scale: 0.93 }, 0, -1);
      const second = at(2, 12);
      { const o = clamp01(since(2, second ? 12 : 8) * 4), s2 = 0.4 + 0.6 * easeOut(o); const txt = second ? "बितूनिया" : "एशिया";
        if (o > 0) fxAt(out, "label" + txt, 480, 160, (pn) => fxLabel(pn, txt), point(-6.3, 2.45, 0), 1.5 * s2, 0.5 * s2); }
      if (at(2, 9)) { const s2 = 0.4 + 0.6 * easeOut(since(2, second ? 14 : 9) * 4); fxAt(out, "noEntry", 300, 300, fxNo, point(-6.3, 1.4, 0.05), 0.9 * s2, 0.9 * s2); }
      break;
    }
    case 5: case 6: case 7: { // Troas, night: Paul asleep on the quay; the man of Macedonia calls
      lying(0, PAUL, -0.8, 3.2, 1.5, id === 5 ? {} : { expr: "shock", shut: false });
      if (id === 5) { lying(1, SILAS, 0.7, 3.7, -1.5); lying(2, TIMOTHY, 1.9, 3.4, 1.5, { scale: 0.93 }); }
      if (id >= 6) {
        const a = id === 6 ? clamp01((f - shot.a) / 14) : 1;
        if (a > 0.05) {
          fxAt(out, "glowBlue", 300, 300, (p) => fxGlow(p, "200,215,255"), point(0.6, 1.3, 0.7), 3.0 * a, 3.6 * a, 0, true);
          actor(5, MACEDON, 0.6, 0.8, { expr: id === 7 ? "pained" : "nervous", arms: "open", wave: id === 7 ? Math.sin(t * 5) : undefined, noBlob: true, scale: a < 1 ? 0.6 + 0.4 * a : 1 }, 0.15 + 0.04 * Math.sin(t * 2));
          if (id === 7) sparkles(out, t, point(0.6, 1.4, 0.85));
        }
      }
      break;
    }
    case 8: case 28: { // by ship to Philippi (and sailing on at the end)
      const [bx, by, bz] = boatAt();
      facing(0, PAUL, bx + 1.6, bz + 0.3, [1, 0], { expr: id === 28 ? "smile" : "grin", arms: id === 8 ? "point" : undefined, noBlob: true }, by);
      facing(1, SILAS, bx + 0.4, bz + 0.5, [1, 0], { expr: "smile", noBlob: true }, by);
      facing(2, TIMOTHY, bx - 0.7, bz + 0.2, [1, 0], { expr: "grin", scale: 0.93, noBlob: true }, by);
      break;
    }
    case 9: case 10: { // the riverside prayer place: Lydia, seller of purple, believes
      actor(4, LYDIA, 0.9, -1.4, { mode: "sit", expr: id === 10 && at(4, 10) ? "relief_open" : "smile", look: -0.3 }, 0.32);
      fxAt(out, "cloth", 300, 200, fxCloth, point(1.55, 0.5, -1.3), 0.5, 0.33);
      if (id === 9) {
        facing(0, PAUL, -1.3, -2.25, [0.6, 1], { expr: "smile", arms: "open" });
        facing(1, SILAS, -2.2, -2.5, [0.5, 1], { expr: "smile" });
        for (let i = 0; i < 3; i++) actor(20 + i, folk([1, 4, 7][i]), [-1.8, 2.6, -0.6][i], [-0.9, -0.6, 0.3][i], { mode: "sit", expr: "smile", look: -0.4 }, 0.32);
      } else if (at(4, 10)) sparkles(out, t, point(0.9, 1.25, -1.3));
      break;
    }
    case 11: { // the slave girl: Paul commands the spirit out of her
      const freed = at(5, 8);
      facing(0, PAUL, -0.6, -2.6, [1, 0.6], { expr: "stern", arms: at(5, 3) ? "point" : undefined });
      facing(1, SILAS, -1.6, -2.85, [1, 0.5], { expr: "nervous" });
      actor(3, SLAVEGIRL, 0.9, -2.4, { expr: freed ? "dazed" : "grin", arms: freed ? undefined : "point", shut: freed && since(5, 8) < 0.6 }, freed ? 0 : 0.05 * Math.abs(Math.sin(t * 9)));
      if (at(5, 6)) { const u = clamp01(since(5, 6) * 0.9); fxAt(out, "mist" + Math.round(u * 10), 300, 300, (p) => fxSmoke(p, Math.round(u * 10) / 10, true), point(0.9, 1.9 + u * 1.2, -2.3), 0.9, 0.8, 0, true); }
      for (let i = 0; i < 4; i++) actor(30 + i, folk(i + 3), [-3.4, 3.2, 3.9, -4.1][i], [-4.6, -4.2, -3.4, -3.6][i], { expr: freed ? "shock" : "neutral" });
      break;
    }
    case 12: { // her owners' income is gone: they flare up
      const mad = at(5, 16);
      actor(6, OWNER(0), 1.8, -2.2, { expr: mad ? "stern" : "shock", arms: mad ? "point" : "open" });
      actor(7, OWNER(1), 2.85, -2.5, { expr: mad ? "stern" : "shock", arms: mad ? "cross" : undefined });
      fxAt(out, "purse", 220, 220, fxPurse, point(1.85, 1.0, -2.0), 0.36, 0.36, 0.3);
      for (let n = 0; n < 6; n++) { const u = (t * 1.1 + n / 6) % 1; fxAt(out, "coin" + (n % 4), 160, 160, (p) => fxCoin(p, n), point(1.7 + 0.15 * Math.sin(n * 3), 0.95 - 0.95 * u * u, -1.95), 0.1, 0.1); }
      if (mad) for (let i = 0; i < 2; i++) { const u = (since(5, 16) * 0.9 + i * 0.5) % 1; fxAt(out, "steam" + Math.round(u * 8), 300, 300, (p) => fxSteam(p, Math.round(u * 8) / 8), point(1.8 + i * 1.05, 2.15 + u * 0.35, -2.2), 0.55, 0.55, 0, true); }
      break;
    }
    case 13: { // beaten with rods before the magistrates
      actor(0, PAUL, -0.55, -2.5, { expr: "pained", arms: "cross", shut: (f >> 3) % 2 === 0 });
      actor(1, SILAS, 0.4, -2.6, { expr: "pained", arms: "cross" });
      actor(8, MAGISTRATE, 2.4, -4.0, { expr: "stern", arms: "point" });
      for (let i = 0; i < 2; i++) {
        const lx = i ? 1.35 : -1.55, sw = Math.sin(t * 7 + i * 2.2);
        actor(10 + i, LICTOR(i), lx, -2.1, { expr: "stern", arms: "point" });
        fxAt(out, "rod", 80, 420, fxRod, point(lx + (i ? -0.25 : 0.25), 1.85, -2.0), 0.08, 0.95, (i ? 1 : -1) * (0.3 + 0.5 * sw));
        if (sw > 0.9) fxAt(out, "knock" + i, 300, 300, (p) => fxKnock(p, 0.5), point(i ? 0.4 : -0.55, 1.4, -2.3), 0.6, 0.6);
      }
      for (let i = 0; i < 4; i++) actor(40 + i, OPP(i), [-3.2, -2.5, 2.6, 3.4][i], [-3.6, -4.1, -2.8, -3.3][i], { expr: "stern", arms: i % 2 ? "point" : undefined });
      break;
    }
    case 14: { // thrown in the inner cell, the stocks hammered shut
      inStocks("pained");
      const hit = (f % 14) < 3;
      facing(9, JAILER, 0.85, -1.2, [-1, -0.2], { expr: "stern" });
      fxAt(out, "mallet", 220, 300, fxMallet, point(0.45, hit ? 0.75 : 1.25, -1.45), 0.32, 0.44, hit ? -0.2 : 0.5);
      if (hit) fxAt(out, "knock0", 300, 300, (p) => fxKnock(p, 0.5), point(0.35, 0.45, -1.4), 0.5, 0.5);
      torch(point(4.5, 2.35, -0.75), 1.4);
      break;
    }
    case 15: { // midnight: praying in the dark
      inStocks("relief", true);
      prisoners("neutral", true);
      actor(9, JAILER, 3.8, -2.25, { mode: "sit", expr: "neutral", shut: true }, 0.45);
      torch(point(4.5, 2.35, -0.75), 1.4);
      fxAt(out, "glowWarm", 300, 300, (p) => fxGlow(p, "255,200,120"), point(-1.05, 1.2, -2.75), 2.4, 2.4, 0, true);
      break;
    }
    case 17: { // the other prisoners were listening
      prisoners(at(7, 18) ? "relief_open" : "shock");
      sing(1);
      break;
    }
    case 18: case 19: case 20: { // earthquake: dust, cracks; every door opens, every chain falls loose
      inStocks("shock");
      prisoners("shock");
      const q = quakeAt(f);
      for (let n = 0; n < 8; n++) {
        const u = (t * 0.9 + n / 8) % 1;
        fxAt(out, "dust" + Math.round(u * 6), 300, 300, (p) => fxSmoke(p, Math.round(u * 6) / 6), point(-3.2 + n * 0.75, 3.6 - 2.4 * u, -2.4 + (n % 3) * 0.5), 1.2, 1.2, 0, true);
        if (q > 0.3) fxAt(out, "stone" + (n % 3), 200, 160, (pn) => fxStone(pn, n), point(-3.5 + n * 1.0 + 0.3 * Math.sin(n), 4.0 - 4.0 * ((t * 1.6 + n * 0.37) % 1), -2.2 + (n % 2) * 0.8), 0.12, 0.1, t * 5 + n);
      }
      fxAt(out, "crack", 300, 300, fxCrack, point(-2.0, 2.4, -2.95), 1.2 * clamp01(since(8, 1) * 3), 1.2 * clamp01(since(8, 1) * 3));
      if (id === 20) for (let n = 0; n < 4; n++) {
        const u = clamp01(since(8, 7) * 1.6 - n * 0.15), cx = [-1.6, -1.2, -0.6, -0.2][n], cz = [-1.35, -1.35, -1.35, -1.35][n];
        fxAt(out, "chain" + (u > 0.9 ? 2 : 1), 260, 120, (p) => fxChain(p, u > 0.9 ? 2 : 1), point(cx, 0.6 - 0.5 * u * u, cz), 0.36, 0.17, u * 1.2 * (n % 2 ? 1 : -1));
      }
      break;
    }
    case 21: { // the jailer wakes: the doors are open; he draws his sword to kill himself
      const draw = at(8, 12);
      facing(9, JAILER, 2.9, 0.2, [-1, -0.4], { expr: draw ? "pained" : "shock", shut: draw && at(8, 13) });
      torch(point(3.35, 1.25, 0.35));
      if (draw) { const u = easeOut(since(8, 12) * 2.5); fxAt(out, "sword", 120, 420, fxSword, point(2.55, 1.2 + 0.5 * u, 0.35), 0.17, 0.6, 0.2 - 0.9 * u); }
      break;
    }
    case 22: { // Paul shouts: "Stop! We are all here!"
      facing(0, PAUL, 0.2, -0.6, [1, 0.5], { expr: at(8, 21) ? "stern" : "shock", arms: "open" });
      facing(1, SILAS, -0.75, -0.95, [1, 0.4], { expr: "nervous" });
      break;
    }
    case 23: case 24: { // trembling, the jailer falls before them: "what must I do to be saved?" / "believe in the Lord Jesus"
      const ans = at(9, 12);
      facing(0, PAUL, 0.2, -0.6, [1, 0.3], { expr: ans ? "relief_open" : "smile", arms: ans ? "open" : undefined });
      facing(1, SILAS, -0.75, -0.95, [1, 0.3], { expr: "smile" });
      facing(9, JAILER, 1.85 + 0.015 * Math.sin(t * 40), -0.3, [-1, -0.2], { mode: "sit", expr: ans ? "relief" : "pained", shut: ans });
      torch(point(2.45, 0.3, -0.1), 0.9);
      out.fx.push({ key: "swordFlat", cw: 120, ch: 420, draw: fxSword, ...(() => { const q2 = point(2.6, 0.03, 0.6); return { x: q2[0], y: q2[1], z: q2[2] }; })(), w: 0.17, h: 0.6, flat: true, rot: 1.2 });
      if (id === 24 && ans) sparkles(out, t, point(0.2, 2.2, -0.5));
      break;
    }
    case 25: { // that same night his whole household was baptised
      facing(0, PAUL, -0.9, 1.7, [1, 0.3], { expr: "smile", arms: "open" });
      actor(9, { ...JAILER, sword: false }, 0.2, 2.0, { mode: "sit", expr: "relief", shut: true });
      actor(13, JWIFE, 1.25, 1.2, { expr: "smile", arms: "open" });
      actor(14, { ...SLAVEGIRL, jacket: "#3f6fb5", build: "kid" }, 2.05, 1.5, { expr: "grin" });
      actor(15, { ...TIMOTHY, bag: false, jacket: "#d9a441", build: "kid" }, 2.75, 1.1, { expr: "smile" });
      facing(1, SILAS, -1.8, 1.2, [1, 0.3], { expr: "smile" });
      fxAt(out, "basin", 300, 260, fxBasin, point(-0.35, 1.75, 1.95), 0.5, 0.43, -0.3);
      for (let n = 0; n < 3; n++) { const u = (t * 1.3 + n / 3) % 1; fxAt(out, "drop", 200, 200, (p) => fxSpark(p, "#a8dcf0"), point(-0.1 + 0.1 * n, 1.6 - 0.5 * u, 2.0), 0.08, 0.08); }
      torch(point(-2.6, 1.9, 1.0), 1.3); torch(point(3.5, 1.9, 0.6), 1.3);
      sparkles(out, t, point(0.4, 2.0, 2.2));
      break;
    }
    case 26: { // lesson: a closed door can show the way
      const x = -2.2 - 1.8 * lin;
      actor(0, PAUL, x, 0.05, { mode: "march", expr: "smile" }, 0, -1);
      actor(1, SILAS, x + 0.95, -0.35, { mode: "march", expr: "grin" }, 0, -1);
      actor(2, TIMOTHY, x + 1.85, 0.3, { mode: "march", expr: "smile", scale: 0.93 }, 0, -1);
      break;
    }
  }
  return out;
};
