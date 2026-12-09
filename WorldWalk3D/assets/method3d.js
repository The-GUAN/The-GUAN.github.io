import * as THREE from "three";

const D0 = "data/overview3d/", D1 = "data/method3d/", MODEL = "realcam_i2v";
const root = document.getElementById("ww3d");
const S = 3.5;
const ACTS = [
  { t0: 0, t1: 12, short: "Point cloud", cap: "Rebuild the video in 3D", sub: "VGGT lifts every frame except the first to a point map with its camera." },
  { t0: 12, t1: 18.5, short: "First-frame view", cap: "Keep only what the first frame sees", sub: "In a static scene, this region does not change over the video." },
  { t0: 18.5, t1: 26, short: "TSDF fusion", cap: "Fuse all frames into one surface", sub: "Points of one surface from different frames do not coincide. TSDF fusion merges them." },
  { t0: 26, t1: 33, short: "Ray casting", cap: "Keep the first surface each ray hits", sub: "One ray from the first-frame camera through each pixel. Occluded surfaces are never reached." },
  { t0: 33, t1: 43.5, short: "3D compare", cap: "Compare with the generated video", sub: '<i class="k-real"></i>real <i class="k-gen"></i>generated <i class="k-ok"></i>gray: within 0.5% of the scene size of each other' }];
const TOTAL = 43.5, FADE = 0.9;
const LEAD = 0.9, GRID_DT = 0.035, FLY0 = 2.9, FLY_DT = 0.03, FLY_LEN = 1.25;
const REV0 = 5.9, REV_DT = 0.11;
const LOOK = {
  dark:  { bg: 0x0c1018, real: [0.46, 0.75, 0.98], gen: [1.0, 0.74, 0.50], ok: [0.42, 0.45, 0.50], cam: 0xa9d6ec, card: 0xa9d6ec, f0: 0xff5a4d, ray: 0xffd166, link: 0xcfe6ff, sizeK: 0.60, desat: 0.40, gain: 0.34, glow: 0.68 },
  light: { bg: 0xffffff, real: [0.36, 0.66, 0.90], gen: [0.97, 0.75, 0.57], ok: [0.74, 0.76, 0.79], cam: 0x2f6f93, card: 0xa8d8ea, f0: 0xe0463a, ray: 0xe89a00, link: 0x2f6f93, sizeK: 0.72, desat: 0.06, gain: 1.0, glow: 0 } };
const c01 = x => (x < 0 ? 0 : x > 1 ? 1 : x), lerp = (a, b, u) => a + (b - a) * u, smooth = u => u * u * (3 - 2 * u), ease = (t, a, b) => smooth(c01((t - a) / (b - a)));
const rad = d => d * Math.PI / 180;

async function buf(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return r.arrayBuffer(); }

async function load() {
  const [meta, views] = await Promise.all([fetch(D0 + "meta.json").then(r => r.json()), fetch(D1 + "views.json").then(r => r.json())]), n = meta.n;
  const TL = new THREE.TextureLoader(), [b, db, atlas, first] = await Promise.all([buf(D0 + "full.bin"), buf(D0 + `delta_${MODEL}.bin`), TL.loadAsync(D1 + "views.jpg"), views.first ? TL.loadAsync(D1 + views.first) : null]);
  atlas.colorSpace = THREE.SRGBColorSpace; if (first) first.colorSpace = THREE.SRGBColorSpace;
  const q = new Uint16Array(b, 0, n * 3), rgb = new Uint8Array(b, n * 6, n * 3), rq = new Uint8Array(b, n * 9, n), flag = new Uint8Array(b, n * 10, n), delta = new Int8Array(db);
  const M = meta.M, u = meta.unit, vc = meta.vc, K = meta.K, [H0, W0] = meta.hw, [Hv, Wv] = meta.delta_hw, lo = meta.lo, hi = meta.hi;
  const c0 = [0, 1, 2].map(k => -(M[k][0] * vc[0] + M[k][1] * vc[1] + M[k][2] * vc[2]) / u);
  const at = (x, y) => delta[Math.min(Hv - 1, Math.max(0, y)) * Wv + Math.min(Wv - 1, Math.max(0, x))] / 500;
  let m = 0; for (let i = 0; i < n; i++) if (!((flag[i] >> 4) & 1)) m++;
  const pos = new Float32Array(m * 3), col = new Uint8Array(m * 3), rd = new Float32Array(m), seed = new Float32Array(m), kind = new Float32Array(m), uv = new Float32Array(m * 2), dl = new Float32Array(m),
        off = new Float32Array(m * 3), fr = new Float32Array(m), zc = new Float32Array(m);
  let s = 12345; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const NV = views.frames.length;
  const vw = views.cams.map((cam, k) => { const R = cam.R, lev = (k * 2) % 5 - 2, a1 = rnd() * 6.283, a2 = rnd() * 2 - 1, r1 = Math.sqrt(1 - a2 * a2) * 0.017;
    return { c: cam.c, ax: [R[0], R[3], R[6]], ay: [R[1], R[4], R[7]], az: [R[2], R[5], R[8]], e: lev * 0.022, t: [r1 * Math.cos(a1), 0.017 * a2, r1 * Math.sin(a1)] }; });
  const SB = 4, Wb = Math.floor(W0 / SB) + 1, Hb = Math.floor(H0 / SB) + 1, zb = new Float32Array(Wb * Hb).fill(Infinity), cell = new Int32Array(m).fill(-1);
  const ctr = [0, 0, 0]; let nc = 0; const cand = new Int32Array(NV);
  for (let i = 0, j = 0; i < n; i++) {
    if ((flag[i] >> 4) & 1) continue;
    const p = [0, 1, 2].map(k => lo[k] + (q[i * 3 + k] / 65535) * (hi[k] - lo[k]));
    pos.set(p, j * 3); col[j * 3] = rgb[i * 3]; col[j * 3 + 1] = rgb[i * 3 + 1]; col[j * 3 + 2] = rgb[i * 3 + 2]; rd[j] = rq[i] / 64 * meta.rmed; seed[j] = rnd();
    const inside = (flag[i] & 3) < 2; kind[j] = inside ? 1 : 2;
    const cv = [0, 1, 2].map(k => (M[0][k] * p[0] + M[1][k] * p[1] + M[2][k] * p[2]) * u + vc[k]);
    const px = K[0][0] * cv[0] / cv[2] + K[0][2], py = K[1][1] * cv[1] / cv[2] + K[1][2]; uv[j * 2] = px / W0; uv[j * 2 + 1] = py / H0; zc[j] = cv[2];
    if (inside) {
      const gx = (px + 0.5) / W0 * Wv - 0.5, gy = (py + 0.5) / H0 * Hv - 0.5, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      dl[j] = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
      for (let k = 0; k < 3; k++) ctr[k] += p[k]; nc++;
      if (cv[2] > 0 && px >= 0 && px < W0 && py >= 0 && py < H0) { const c = Math.floor(py / SB) * Wb + Math.floor(px / SB); cell[j] = c; if (cv[2] < zb[c]) zb[c] = cv[2]; }
    }
    let nk = 0;
    for (let k = 1; k < NV; k++) { const w = vw[k], dx = p[0] - w.c[0], dy = p[1] - w.c[1], dz = p[2] - w.c[2], z = dx * w.az[0] + dy * w.az[1] + dz * w.az[2]; if (z < 0.03) continue;
      const xx = K[0][0] * (dx * w.ax[0] + dy * w.ax[1] + dz * w.ax[2]) / z + K[0][2], yy = K[1][1] * (dx * w.ay[0] + dy * w.ay[1] + dz * w.ay[2]) / z + K[1][2]; if (xx >= 0 && xx < W0 && yy >= 0 && yy < H0) cand[nk++] = k; }
    const r2 = rnd(), k = nk ? cand[Math.min(nk - 1, Math.floor(r2 * nk))] : 1 + Math.min(NV - 2, Math.floor(r2 * (NV - 1))), w = vw[k]; fr[j] = k;
    for (let d = 0; d < 3; d++) off[j * 3 + d] = (p[d] - w.c[d]) * w.e + w.t[d];
    j++;
  }
  const zm = new Float32Array(Wb * Hb);
  for (let y = 0; y < Hb; y++) for (let x = 0; x < Wb; x++) { let v = Infinity; for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= Hb) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= Wb) continue; const t = zb[yy * Wb + xx]; if (t < v) v = t; } } zm[y * Wb + x] = v; }
  let nSeen = 0; const bl = [1e9, 1e9, 1e9], bh = [-1e9, -1e9, -1e9];
  for (let j = 0; j < m; j++) if (cell[j] >= 0 && zc[j] <= zm[cell[j]] * 1.18) { kind[j] = 0; nSeen++; for (let k = 0; k < 3; k++) { const v = pos[j * 3 + k]; if (v < bl[k]) bl[k] = v; if (v > bh[k]) bh[k] = v; } }
  return { meta, views, atlas, first, m, pos, col, rd, seed, kind, uv, dl, off, fr, c0, ctr: ctr.map(x => x / nc), nSeen, nIn: nc, tau: 0.005 * Math.hypot(bh[0] - bl[0], bh[1] - bl[1], bh[2] - bl[2]) };
}

const VERT = `
attribute vec3 color; attribute float rad; attribute float seed; attribute float kind; attribute vec2 uv0; attribute float dl; attribute vec3 off; attribute float fr;
uniform float uScale, uTime, uRev, uRevDT, uKeep, uLayer, uLTint, uSweep, uTint, uMatch, uGen, uTau, uSpark, uPulse, uAlpha, uSizeK, uDesat, uGain, uGlow, uGlowS, uLight, uDim, uMaxPt;
uniform vec3 uC0, uShift, uCtr, uBg, uColReal, uColGen, uColOk;
varying vec3 vC; varying float vA;
float h1(float x){ return fract(sin(x * 127.1 + 311.7) * 43758.5453); }
void main(){
  vec3 rel = position - uC0; float rho = length(rel), seen = 1.0 - step(0.5, kind), outv = step(1.5, kind), hid = 1.0 - seen - outv;
  float lum = dot(color, vec3(0.30, 0.59, 0.11));
  vec3 lay = off * uLayer * (1.0 + 0.10 * sin(dot(position, vec3(3.1, 2.7, 3.3)) + fr));
  vec3 p = uC0 + rel * (1.0 + dl * uGen) + lay * (1.0 - uGen) + uShift * uGen;
  float pio = step(seed, 0.02);
  float g = clamp((uRev - (fr - 1.0) * uRevDT - mix(0.12 + seed * 0.40, seed * 6.0, pio)) / mix(0.55, 0.80, pio), 0.0, 1.0), ge = g * g * (3.0 - 2.0 * g);
  vec3 rnd = vec3(h1(seed * 17.0), h1(seed * 29.0 + 3.0), h1(seed * 41.0 + 7.0)) - 0.5;
  p += rnd * (1.0 - ge) * mix(0.10, 1.9 + 1.2 * h1(seed * 53.0), pio);
  float a = smoothstep(0.0, 0.18, g);
  float k2 = smoothstep(seed * 0.55, seed * 0.55 + 0.45, uKeep) * outv;
  p += normalize(p - uCtr + vec3(1e-4)) * 0.30 * k2 * k2; a *= 1.0 - k2;
  a *= 1.0 - hid * smoothstep(0.0, 0.05, uSweep - uv0.x);
  float flash = seen * exp(-pow((uv0.x - uSweep) / 0.011, 2.0)) * step(-0.03, uSweep) * step(uSweep, 1.03);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  vec3 c = mix(color, vec3(lum) * vec3(0.90, 0.97, 1.06), uDesat);
  float lv = mod(fr * 2.0, 5.0);
  vec3 lt = lv < 0.5 ? vec3(0.50, 0.76, 0.95) : lv < 1.5 ? vec3(0.74, 0.66, 0.96) : lv < 2.5 ? vec3(0.45, 0.86, 0.78) : lv < 3.5 ? vec3(0.97, 0.78, 0.52) : vec3(0.95, 0.62, 0.72);
  c = mix(c, lt * (0.45 + 0.75 * lum), 0.74 * uLTint * (1.0 - outv));
  vec3 tint = mix(uColReal, uColGen, uGen);
  c = mix(c, tint * (0.42 + 0.78 * lum), 0.86 * uTint * (1.0 - hid));
  float ok = seen * (1.0 - step(uTau, abs(dl) * rho));
  c = mix(c, uColOk * (0.40 + 0.72 * lum), uMatch * ok);
  a *= 1.0 - uGen * (1.0 - seen) - uGen * uMatch * ok;
  c = mix(c, mix(uBg, vec3(0.5), 0.16), 0.84 * uDim * outv);
  vec3 born = mix(vec3(0.80, 0.92, 1.0) * mix(0.45, 1.5, pio), vec3(0.52, 0.62, 0.74), uLight);
  c = mix(born, c, ge) * (1.0 + 0.35 * uPulse * (1.0 - outv) * (1.0 - uLight));
  c = mix(c, vec3(1.0, 0.68, 0.10), flash * 0.9 * uLight) + vec3(1.0, 0.82, 0.45) * flash * 2.2 * (1.0 - uLight);
  float fog = smoothstep(2.4, 7.0, -mv.z);
  float size = 2.0 * rad * uSizeK * uScale / -mv.z * (1.0 + mix(0.3, 2.4, pio) * (1.0 - ge) + 1.5 * flash);
#if defined(SPARK)
  size *= 5.0 / uSizeK; a *= uSpark * (0.5 + 0.5 * sin(uTime * 1.6 + seed * 61.0)); c *= 1.0 - 0.58 * fog;
#elif defined(GLOW)
  size *= uGlowS; c *= uGlow * a * uAlpha * mix(0.25, 1.0, ge) * (1.0 - 0.58 * fog);
#else
  size = min(size * mix(0.35, 1.0, a), uMaxPt); c = mix(uBg, c * mix(uGain, 1.0, uLight), a * uAlpha * (1.0 - mix(0.58, 0.40, uLight) * fog));
#endif
  gl_PointSize = clamp(size, 1.25, 72.0); vC = c; vA = a * step(0.02, uAlpha);
}`;
const FRAG = `
varying vec3 vC; varying float vA;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0 || vA < 0.02) discard;
#if defined(SPARK)
  gl_FragColor = vec4(vC * exp(-4.0 * r2) * vA, 1.0);
#elif defined(GLOW)
  gl_FragColor = vec4(vC * exp(-3.0 * r2) * vA, 1.0);
#else
  gl_FragColor = vec4(vC, 1.0);
#endif
}`;

function start(D) {
  const stage = root.querySelector(".w3-stage"), canvas = stage.querySelector("canvas"), m = D.meta;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.02, 60);
  [D.atlas, D.first].forEach(tx => { if (tx) { tx.anisotropy = renderer.capabilities.getMaxAnisotropy(); tx.needsUpdate = true; } });
  const X = { ox: 0.05, oy: 0.045, az: 0, el: 0, zoom: 1, alpha: 1, dim: 0, keep: 1, grid: null, park: null, tg: null, tk: 0, f0a: 1 }, F0 = { ax: 0, ay: 0, cx: 0, cy: 0, land: 0, a: 0 };
  const U = { uScale: { value: 800 }, uTime: { value: 0 }, uRev: { value: -1 }, uRevDT: { value: REV_DT }, uKeep: { value: 0 }, uLayer: { value: 1 }, uLTint: { value: 0 }, uSweep: { value: -1 }, uTint: { value: 0 }, uMatch: { value: 0 },
              uTau: { value: D.tau }, uSizeK: { value: 0.6 }, uDesat: { value: 0.4 }, uGain: { value: 0.34 }, uGlow: { value: 0.68 }, uGlowS: { value: 1.9 }, uLight: { value: 0 }, uSpark: { value: 0 }, uPulse: { value: 0 }, uAlpha: { value: 1 }, uDim: { value: 0 }, uMaxPt: { value: 72 },
              uBg: { value: new THREE.Color() }, uColReal: { value: new THREE.Vector3() }, uColGen: { value: new THREE.Vector3() }, uColOk: { value: new THREE.Vector3() },
              uC0: { value: new THREE.Vector3(...D.c0) }, uCtr: { value: new THREE.Vector3(...D.ctr) } };
  const mk = (gen, mode) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: mode ? { [mode]: 1 } : {},
    uniforms: Object.assign({}, U, { uGen: { value: gen }, uShift: { value: new THREE.Vector3() } }), transparent: !!mode, blending: mode ? THREE.AdditiveBlending : THREE.NoBlending, depthWrite: !mode, depthTest: true });
  const geo = (pick) => {
    let k = 0; for (let j = 0; j < D.m; j++) if (pick(j)) k++;
    const A = { position: [new Float32Array(k * 3), 3, D.pos], color: [new Uint8Array(k * 3), 3, D.col], rad: [new Float32Array(k), 1, D.rd], seed: [new Float32Array(k), 1, D.seed], kind: [new Float32Array(k), 1, D.kind],
                uv0: [new Float32Array(k * 2), 2, D.uv], dl: [new Float32Array(k), 1, D.dl], off: [new Float32Array(k * 3), 3, D.off], fr: [new Float32Array(k), 1, D.fr] };
    for (let j = 0, o = 0; j < D.m; j++) if (pick(j)) { for (const key in A) { const [dst, w, src] = A[key]; for (let e = 0; e < w; e++) dst[o * w + e] = src[j * w + e]; } o++; }
    const g = new THREE.BufferGeometry(); for (const key in A) g.setAttribute(key, new THREE.BufferAttribute(A[key][0], A[key][1], key === "color"));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 20); return g;
  };
  const gAll = geo(() => true), gSeen = geo(j => D.kind[j] === 0), gGlow = geo(j => D.seed[j] < 0.34), gGlowS = geo(j => D.kind[j] === 0 && D.seed[j] < 0.34), gSpark = geo(j => D.seed[j] > 0.972);
  const realPts = new THREE.Points(gAll, mk(0, "")), genPts = new THREE.Points(gSeen, mk(1, "")), glowPts = new THREE.Points(gGlow, mk(0, "GLOW")), genGlow = new THREE.Points(gGlowS, mk(1, "GLOW")), sparkPts = new THREE.Points(gSpark, mk(0, "SPARK"));
  [realPts, genPts, glowPts, genGlow, sparkPts].forEach((o, i) => { o.frustumCulled = false; o.renderOrder = i; scene.add(o); }); genPts.visible = genGlow.visible = false;

  const V3 = a => new THREE.Vector3(a[0], a[1], a[2]), K = m.K, [H0, W0] = m.hw, VW = D.views, NV = VW.frames.length;
  const DEPTH = 0.066, WF = DEPTH * W0 / K[0][0], HF = DEPTH * H0 / K[1][1], ASP = WF / HF, GD = 2.0, SC0 = 3.2;
  function ring(b) {
    const ox = 0.5 + b, oy = 0.5 + b * ASP, P = [-ox, oy, ox, oy, ox, -oy, -ox, -oy, -0.5, 0.5, 0.5, 0.5, 0.5, -0.5, -0.5, -0.5], g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(Array.from({ length: 8 }, (_, i) => [P[i * 2], P[i * 2 + 1], 0]).flat()), 3));
    g.setIndex([0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4]); return g;
  }
  const ringA = ring(0.024), ringB = ring(0.040);
  function makeView(k) {
    const cam = VW.cams[k], R = cam.R, c = V3(cam.c), ax = e => new THREE.Vector3(R[e], R[3 + e], R[6 + e]), Xa = ax(0), Ya = ax(1), Za = ax(2);
    const cor = (sx, sy) => c.clone().addScaledVector(Za, DEPTH).addScaledVector(Xa, sx * WF / 2).addScaledVector(Ya, sy * HF / 2), pts = [];
    [cor(-1, -1), cor(1, -1), cor(1, 1), cor(-1, 1)].forEach(p => pts.push(c, p));
    const lm = new THREE.LineBasicMaterial({ transparent: true, opacity: 0 }), edges = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lm); scene.add(edges);
    const pg = new THREE.PlaneGeometry(1, 1), uvA = pg.attributes.uv, u0 = (k % VW.cols) / VW.cols, v1 = 1 - Math.floor(k / VW.cols) / VW.rows;
    const big = !k && D.first;
    if (!big) for (let i = 0; i < 4; i++) uvA.setXY(i, u0 + uvA.getX(i) / VW.cols, v1 - (1 - uvA.getY(i)) / VW.rows);
    const pm = new THREE.MeshBasicMaterial({ map: big ? D.first : D.atlas, side: THREE.DoubleSide, transparent: true, opacity: 0, toneMapped: false });
    const fm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0, toneMapped: false });
    const card = new THREE.Group(); card.add(new THREE.Mesh(pg, pm), new THREE.Mesh(k ? ringA : ringB, fm)); scene.add(card);
    const hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xa, Ya.clone().negate(), Za.clone().negate()));
    return { c, Xa, Ya, Za, edges, lm, pm, fm, card, hq };
  }
  const vs = VW.frames.map((f, k) => makeView(k)), c0v = V3(D.c0);
  const pathMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0 }); scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(VW.path.map(V3)), pathMat));
  const lp = []; for (let i = 1; i < NV; i++) for (let j = i + 1; j < Math.min(NV, i + 4); j++) lp.push(vs[i].c, vs[j].c);
  const linkGeo = new THREE.BufferGeometry().setFromPoints(lp), linkMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }); scene.add(new THREE.LineSegments(linkGeo, linkMat));

  const GW = 64, GH = 30, grid = new Int32Array(GW * GH).fill(-1);
  for (let j = 0; j < D.m; j += 3) if (D.kind[j] === 0) { const x = D.uv[j * 2], y = D.uv[j * 2 + 1]; if (x > 0 && x < 1 && y > 0 && y < 1) { const c = Math.floor(y * GH) * GW + Math.floor(x * GW); if (grid[c] < 0 || D.seed[j] < 0.05) grid[c] = j; } }
  const vend = new Float32Array(GW * GH * 3), vok = new Uint8Array(GW * GH); { let ymax = -1e9; for (let j = 0; j < D.m; j += 7) ymax = Math.max(ymax, D.pos[j * 3 + 1]);
    const A0 = vs[0], tx = WF / 2 / DEPTH, ty = HF / 2 / DEPTH;
    for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { if (grid[r * GW + c] >= 0) continue; const a = 2 * (c + 0.5) / GW - 1, b = 2 * (r + 0.5) / GH - 1;
      const dx = A0.Za.x + a * tx * A0.Xa.x + b * ty * A0.Ya.x, dy = A0.Za.y + a * tx * A0.Xa.y + b * ty * A0.Ya.y, dz = A0.Za.z + a * tx * A0.Xa.z + b * ty * A0.Ya.z; if (dy <= 0.02) continue;
      const sdist = Math.min((ymax - D.c0[1]) / dy * 1.12, 3.2); vend.set([D.c0[0] + dx * sdist, D.c0[1] + dy * sdist, D.c0[2] + dz * sdist], (r * GW + c) * 3); vok[r * GW + c] = 1; } }
  const NR = GH * 10, rayPos = new Float32Array(NR * 6), rayCol = new Float32Array(NR * 8), rayGeo = new THREE.BufferGeometry();
  rayGeo.setAttribute("position", new THREE.BufferAttribute(rayPos, 3)); rayGeo.setAttribute("color", new THREE.BufferAttribute(rayCol, 4));
  const rayMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: false }), rays = new THREE.LineSegments(rayGeo, rayMat);
  rays.frustumCulled = false; rays.visible = false; scene.add(rays);
  const hitGeo = new THREE.BufferGeometry(), hitPos = new Float32Array(NR * 3); hitGeo.setAttribute("position", new THREE.BufferAttribute(hitPos, 3));
  const hitMat = new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, transparent: true, opacity: 0.95, depthWrite: false }), hits = new THREE.Points(hitGeo, hitMat); hits.frustumCulled = false; hits.visible = false; scene.add(hits);
  const scanMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), fillMat = scanMat.clone();
  const scanBar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), scanMat), scanFill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fillMat); scanBar.renderOrder = scanFill.renderOrder = 20; vs[0].card.add(scanFill, scanBar);
  const pixGeo = new THREE.BufferGeometry(), pixPos = new Float32Array(NR * 3); pixGeo.setAttribute("position", new THREE.BufferAttribute(pixPos, 3));
  const pixMat = new THREE.PointsMaterial({ size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false }), pix = new THREE.Points(pixGeo, pixMat); pix.frustumCulled = false; pix.visible = false; pix.renderOrder = 21; scene.add(pix);
  const PLANE = DEPTH * SC0, Z0 = vs[0].Za;
  const RC = new THREE.Color();
  function setRays(sweep, ncol = 3) {
    const f = sweep * GW, col = Math.floor(f), fr = f - col, smooth9 = ncol > 3; let k = 0, hk = 0;
    for (let dc = smooth9 ? -1 : 0; dc < ncol; dc++) { const c = col - dc, w = (smooth9 ? (dc < 0 ? fr : Math.pow(0.70, dc + fr)) : [1, 0.42, 0.16][dc]) * (light ? 0.75 : 0.55); if (c < 0 || c >= GW) continue;
      for (let r = 0; r < GH; r++) { const cell = r * GW + c, j = grid[cell], virt = j < 0; if (virt && !vok[cell]) continue;
        const end = virt ? vend.subarray(cell * 3, cell * 3 + 3) : D.pos.subarray(j * 3, j * 3 + 3);
        rayPos.set(D.c0, k * 6); rayPos.set(end, k * 6 + 3);
        const hx = end[0] - D.c0[0], hy = end[1] - D.c0[1], hz = end[2] - D.c0[2], sp = PLANE / (hx * Z0.x + hy * Z0.y + hz * Z0.z);
        pixPos[k * 3] = D.c0[0] + hx * sp; pixPos[k * 3 + 1] = D.c0[1] + hy * sp; pixPos[k * 3 + 2] = D.c0[2] + hz * sp;
        for (let e = 0; e < 2; e++) { const we = virt && e ? 0 : w; rayCol.set(light ? [RC.r, RC.g, RC.b, we] : [RC.r * we, RC.g * we, RC.b * we, 1], k * 8 + e * 4); }
        if (dc === 0 && !virt) { hitPos.set(end, hk * 3); hk++; } k++; } }
    rayGeo.setDrawRange(0, k * 2); rayGeo.attributes.position.needsUpdate = true; rayGeo.attributes.color.needsUpdate = true; pixGeo.setDrawRange(0, k); pixGeo.attributes.position.needsUpdate = true;
    hitGeo.setDrawRange(0, hk); hitGeo.attributes.position.needsUpdate = true;
  }

  let light = false; const C_CAM = new THREE.Color(), C_CARD = new THREE.Color(), C_F0 = new THREE.Color();
  function setMode(name) {
    light = name === "light"; const L = LOOK[light ? "light" : "dark"]; root.classList.toggle("light", light);
    renderer.setClearColor(L.bg, 1); U.uBg.value.set(L.bg); U.uLight.value = light ? 1 : 0; U.uSizeK.value = L.sizeK; U.uDesat.value = L.desat; U.uGain.value = L.gain; U.uGlow.value = L.glow;
    U.uColReal.value.set(...L.real); U.uColGen.value.set(...L.gen); U.uColOk.value.set(...L.ok); C_CAM.set(L.cam); C_CARD.set(L.card); C_F0.set(L.f0); RC.set(L.ray);
    pathMat.color.set(L.cam); linkMat.color.set(L.link); linkMat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending; linkMat.needsUpdate = true;
    scanMat.color.set(L.ray); fillMat.color.set(L.ray); pixMat.color.set(light ? 0xb36f00 : 0xfff1c2);
    rayMat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending; rayMat.needsUpdate = true; hitMat.color.set(L.ray); hitMat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending; hitMat.needsUpdate = true;
    vs.forEach((v, k) => { v.fm.color.copy(k ? C_CARD : C_F0); v.lm.color.copy(k ? C_CAM : C_F0); });
    glowPts.userData.on = sparkPts.userData.on = genGlow.userData.on = !light;
  }

  const capN = root.querySelector(".w3-n"), capT = root.querySelector(".w3-t"), capK = root.querySelector(".w3-k"), lab0 = root.querySelector(".w3-f0"), tl = root.querySelector(".w3-tl"), btn = root.querySelector(".w3-play"), capBox = root.querySelector(".w3-cap");
  tl.style.gridTemplateColumns = ACTS.map(a => `${a.t1 - a.t0}fr`).join(" ");
  const segs = ACTS.map((a, i) => { const s = document.createElement("button"); s.className = "w3-seg"; s.innerHTML = `<i></i><span>${i + 1} · ${a.short}</span>`; s.onclick = () => { tNow = a.t0 + 0.01; last = null; if (!playing) frame(tNow); }; tl.appendChild(s); return s; });
  let curAct = -1;
  function overlay(t) {
    const i = Math.max(0, ACTS.findIndex(a => t < a.t1)), a = ACTS[i], lastAct = i === ACTS.length - 1;
    if (i !== curAct) { curAct = i; capN.textContent = `STEP ${i + 1} / ${ACTS.length}`; capT.textContent = a.cap; capK.innerHTML = a.sub; segs.forEach((s, k) => s.classList.toggle("on", k === i)); }
    capBox.style.opacity = (ease(t, a.t0 + 0.1, a.t0 + 0.7) * (lastAct ? 1 - ease(t, TOTAL - FADE, TOTAL - 0.1) : 1 - ease(t, a.t1 - 0.45, a.t1 - 0.05))).toFixed(3);
    segs.forEach((s, k) => { s.firstChild.style.width = (100 * c01((t - ACTS[k].t0) / (ACTS[k].t1 - ACTS[k].t0))).toFixed(1) + "%"; });
  }

  const tgX = new THREE.Vector3(), TA = new THREE.Vector3(-0.24, 0.02, -0.26), TB = new THREE.Vector3(D.ctr[0] + 0.04, D.ctr[1] - 0.04, D.ctr[2] + 0.10), TC = new THREE.Vector3(D.ctr[0] + 0.20, D.ctr[1] + 0.02, D.ctr[2] - 0.12);
  function view(t) {
    const o = t - S, k = ease(o, 10.6, 14.0), kc = ease(o, 15.2, 17.2) * (1 - ease(o, 20.6, 22.3)), k5 = ease(o, 29.5, 39);
    const k4 = ease(o, 22.3, 23.5) * (1 - ease(o, 28.4, 29.8));
    const az = lerp(16 + 1.3 * t, 62, k) + 5 * Math.sin((o - 14) * 0.21) * k * (1 - kc) - 10 * kc - 14 * k4 + k5 * 14 + X.az, el = lerp(31, 27, k) + 5 * kc + X.el;
    const dist = (lerp(4.35, 3.35, k) - 1.25 * kc) * (camera.aspect < 1.3 ? 1.5 : 1) / X.zoom, tg = TA.clone().lerp(TB, k).lerp(TC, kc), a = rad(az), e = rad(el);
    if (X.tk > 0 && X.tg) tg.lerp(tgX.set(X.tg[0], X.tg[1], X.tg[2]), X.tk);
    camera.position.set(tg.x + dist * Math.cos(e) * Math.sin(a), tg.y + dist * Math.sin(e), tg.z + dist * Math.cos(e) * Math.cos(a)); camera.lookAt(tg); camera.updateMatrixWorld();
  }
  const tmp = new THREE.Vector3(), gp = new THREE.Vector3(), hp = new THREE.Vector3(), pp = new THREE.Vector3(), pj = new THREE.Vector3();
  function cards(t, out, gone) {
    const vh = 2 * GD * Math.tan(rad(camera.fov) / 2), vw = vh * camera.aspect, narrow = camera.aspect < 1.3, sx = fx => (fx - 0.5 - X.ox) * vw, sy = fy => (0.5 + X.oy - fy) * vh;
    const G = X.grid || (narrow ? { cx: 0.5, cy: 0.56, w: 0.86 } : { cx: 0.5, cy: 0.545, w: 0.56 }), P = X.park || (narrow ? { cx: 0.19, cy: 0.33, w: 0.28 } : { cx: 0.092, cy: 0.36, w: 0.13 });
    const px = G.w * vw / VW.cols, cw = px * 0.90, py = cw / ASP + (px - cw), gx0 = sx(G.cx) - (VW.cols - 1) / 2 * px, gy0 = sy(G.cy) + (VW.rows - 1) / 2 * py;
    const o = t - S, gq = camera.quaternion; let land = 0;
    const wrap = t > TOTAL - LEAD, tw = wrap ? t - TOTAL : t;
    vs.forEach((v, k) => {
      const tb = k ? 0.05 - LEAD + (k - 1) * GRID_DT : 0.05, born = ease(k ? tw : t, tb, tb + 0.35), wg = cw * (0.86 + 0.14 * born);
      gp.set(gx0 + (k % VW.cols) * px, gy0 - Math.floor(k / VW.cols) * py, -GD).applyMatrix4(camera.matrixWorld);
      let e, sc, a, w;
      if (k) {
        const tf = FLY0 + (k - 1) * FLY_DT, fire = Math.exp(-Math.pow((t - (REV0 + (k - 1) * REV_DT + 0.15)) / 0.22, 2));
        e = ease(tw, tf, tf + FLY_LEN); sc = 1 + 0.28 * fire; a = born * (wrap ? 1 : gone * out); w = lerp(wg, WF * sc, e);
        v.pm.depthTest = v.fm.depthTest = !wrap;
        v.lm.opacity = Math.min(1, 0.8 + 0.2 * fire) * ease(e, 0.8, 1) * a;
      } else {
        const p1 = ease(t, FLY0, FLY0 + 1.0), wp = P.w * vw;
        pp.set(sx(P.cx), sy(P.cy), -GD).applyMatrix4(camera.matrixWorld); gp.lerp(pp, p1);
        e = ease(o, 8.7, 10.1); sc = SC0; a = born * out * X.f0a; w = lerp(lerp(wg, wp, p1), WF * sc, e); land = e; F0.a = p1 * a;
        v.lm.opacity = ease(e, 0.75, 1) * a; lab0.style.opacity = (p1 * a).toFixed(2);
      }
      hp.copy(v.c).addScaledVector(v.Za, DEPTH * sc);
      v.card.position.lerpVectors(gp, hp, e); v.card.quaternion.slerpQuaternions(gq, v.hq, e); v.card.scale.set(w, w / ASP, 1);
      v.pm.opacity = 0.97 * a; v.fm.opacity = a; v.card.visible = a > 0.01;
      v.edges.visible = v.lm.opacity > 0.01; v.edges.scale.setScalar(sc); v.edges.position.copy(v.c).multiplyScalar(1 - sc);
    });
    const c0 = vs[0].card; c0.updateMatrixWorld();
    tmp.set(0.5, 0.5, 0).applyMatrix4(c0.matrixWorld).project(camera); pp.copy(vs[0].c).project(camera); const w = stage.clientWidth, h = stage.clientHeight;
    const lx = lerp((tmp.x + 1) / 2 * w + 9, (pp.x + 1) / 2 * w - 54, land), ly = lerp((1 - tmp.y) / 2 * h + 1, (1 - pp.y) / 2 * h - 5, land);
    lab0.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`; if (tmp.z >= 1) lab0.style.opacity = 0;
    F0.cx = (tmp.x + 1) / 2 * w; F0.cy = (1 - tmp.y) / 2 * h; F0.ax = (pp.x + 1) / 2 * w; F0.ay = (1 - pp.y) / 2 * h; F0.land = land;
  }
  const HT = 30, H_SW0 = 2.2, H_SW1 = 21.4, H_OUT = 27.6, H_AZ0 = 40, H_AZ1 = 62;
  const HTG = new THREE.Vector3(D.ctr[0] - 0.02, D.ctr[1] - 0.02, D.ctr[2] + 0.22);
  const NB = 900, bPos = new Float32Array(NB * 3), bSeed = new Float32Array(NB), bSize = new Float32Array(NB);
  { let s3 = 4242; const r3 = () => { s3 = (Math.imul(s3, 1664525) + 1013904223) >>> 0; return s3 / 4294967296; };
    for (let i = 0; i < NB; i++) {
      const az = rad(lerp(H_AZ0 - 38, H_AZ1 + 38, r3())), el = rad(lerp(0, 54, r3())), rr = r3() < 0.3 ? lerp(2.0, 2.95, r3()) : lerp(0.5, 3.0, Math.pow(r3(), 0.6));
      bPos[i * 3] = HTG.x + rr * Math.cos(el) * Math.sin(az); bPos[i * 3 + 1] = HTG.y + rr * Math.sin(el); bPos[i * 3 + 2] = HTG.z + rr * Math.cos(el) * Math.cos(az);
      bSeed[i] = r3(); bSize[i] = lerp(0.006, 0.040, Math.pow(r3(), 2.2)); } }
  const bGeo = new THREE.BufferGeometry(); bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3)); bGeo.setAttribute("seed", new THREE.BufferAttribute(bSeed, 1)); bGeo.setAttribute("bsize", new THREE.BufferAttribute(bSize, 1));
  const bU = { uTime: { value: 0 }, uScale: U.uScale, uAlpha: { value: 0 } };
  const bokeh = new THREE.Points(bGeo, new THREE.ShaderMaterial({ uniforms: bU, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
    vertexShader: `attribute float seed; attribute float bsize; uniform float uTime, uScale, uAlpha; varying float vA; varying float vS; varying float vW;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z, size = bsize * uScale / max(d, 0.05);
  float tw = pow(max(0.0, sin(uTime * (0.6 + 2.4 * seed) + seed * 97.0)), 3.0);
  vA = uAlpha * smoothstep(0.10, 0.40, d) * (0.10 + 1.25 * tw) * mix(1.0, 0.32, smoothstep(14.0, 80.0, size));
  vS = size; vW = fract(seed * 7.31); gl_PointSize = clamp(size, 1.5, 120.0); }`,
    fragmentShader: `varying float vA; varying float vS; varying float vW;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;
  float core = exp(-r2 * mix(4.0, 1.4, smoothstep(6.0, 60.0, vS))) + 0.6 * exp(-r2 * 26.0);
  gl_FragColor = vec4(mix(vec3(0.80, 0.90, 1.0), vec3(1.0, 0.90, 0.72), step(0.78, vW)), core * vA); }` }));
  bokeh.frustumCulled = false; bokeh.renderOrder = 30; bokeh.visible = false; scene.add(bokeh);
  function hero(t) {
    const al = ease(t, 0, 1.2) * (1 - ease(t, H_OUT, HT - 0.25)), w = stage.clientWidth, h = stage.clientHeight;
    if (offKey !== "hero" && w && h) { offKey = "hero"; camera.clearViewOffset(); camera.updateProjectionMatrix(); }
    const sw = t < H_SW0 ? -1 : lerp(-0.03, 1.04, c01((t - H_SW0) / (H_SW1 - H_SW0))), swOn = t >= H_SW0 && t < H_SW1;
    U.uTime.value = t; U.uAlpha.value = al; U.uRevDT.value = REV_DT; U.uRev.value = 100; U.uKeep.value = 0; U.uLayer.value = 0; U.uLTint.value = 0; U.uTint.value = 0; U.uMatch.value = 0; U.uDim.value = 0.62;
    U.uSweep.value = t >= H_SW1 ? 2 : sw; U.uMaxPt.value = 18; U.uPulse.value = 0; U.uSpark.value = 0.34 + 0.18 * Math.sin(t * 0.9) + 0.12 * Math.sin(t * 2.3 + 1);
    genPts.visible = genGlow.visible = false; glowPts.visible = glowPts.userData.on; sparkPts.visible = sparkPts.userData.on; linkMat.opacity = 0; pathMat.opacity = 0; lab0.style.opacity = 0;
    const az = rad(lerp(H_AZ0, H_AZ1, t / HT)), el = rad(25 + 1.6 * Math.sin(t * 0.21)), dist = lerp(3.5, 3.1, t / HT);
    camera.position.set(HTG.x + dist * Math.cos(el) * Math.sin(az), HTG.y + dist * Math.sin(el), HTG.z + dist * Math.cos(el) * Math.cos(az)); camera.lookAt(HTG); camera.updateMatrixWorld();
    vs.forEach((v, i) => {
      const a = i ? 0 : al;
      if (!i) { v.card.position.copy(v.c).addScaledVector(v.Za, DEPTH * SC0); v.card.quaternion.copy(v.hq); v.card.scale.set(WF * SC0, HF * SC0, 1); v.edges.scale.setScalar(SC0); v.edges.position.copy(v.c).multiplyScalar(1 - SC0); }
      v.pm.opacity = 0.97 * a; v.fm.opacity = a; v.lm.opacity = a; v.pm.depthTest = v.fm.depthTest = true; v.card.visible = v.edges.visible = a > 0.01; });
    rays.visible = hits.visible = pix.visible = swOn; if (swOn) setRays(c01(sw), 9); rayMat.opacity = al;
    const su = c01(sw), sOn = t >= H_SW0 ? 1 - ease(t, H_SW1, H_SW1 + 0.8) : 0;
    scanBar.position.set(su - 0.5, 0, 0.002); scanBar.scale.set(0.016, 1, 1); scanFill.position.set(su / 2 - 0.5, 0, 0.001); scanFill.scale.set(Math.max(su, 1e-4), 1, 1);
    scanMat.opacity = (swOn ? 0.95 : 0) * al; fillMat.opacity = 0.22 * sOn * al; scanBar.visible = scanMat.opacity > 0.01; scanFill.visible = fillMat.opacity > 0.005;
    bokeh.visible = true; bU.uTime.value = t; bU.uAlpha.value = al;
    renderer.render(scene, camera);
  }
  let offKey = "";
  function frame(t) {
    const o = t - S, out = (1 - ease(t, TOTAL - FADE, TOTAL - 0.05)) * X.alpha; bokeh.visible = false; U.uRevDT.value = REV_DT; U.uMaxPt.value = 72;
    const w = stage.clientWidth, h = stage.clientHeight, key = `${w},${h},${X.ox},${X.oy}`;
    if (key !== offKey && w && h) { offKey = key; camera.setViewOffset(w, h, -X.ox * w, -X.oy * h, w, h); camera.updateProjectionMatrix(); }
    U.uTime.value = t; U.uAlpha.value = out; U.uRev.value = t - REV0; U.uDim.value = X.dim;
    U.uKeep.value = c01((o - 9.2) / 2.4) * X.keep;
    U.uLTint.value = ease(o, 15.4, 16.4) * (1 - ease(o, 19.2, 20.6));
    U.uLayer.value = 1 - ease(o, 18.4, 20.5);
    U.uPulse.value = Math.exp(-Math.pow((o - 20.5) / 0.32, 2));
    const sw = o < 23.0 ? -1 : lerp(-0.03, 1.04, Math.pow(c01((o - 23.0) / 5.2), 1.35)); U.uSweep.value = o >= 28.2 ? 2 : sw;
    U.uTint.value = ease(o, 29.7, 30.9); U.uMatch.value = ease(o, 34.4, 36.0);
    const revEnd = REV0 + (NV - 1) * REV_DT + 1.0; U.uSpark.value = 0.5 * ease(t, REV0, REV0 + 0.5) * (1 - 0.9 * ease(t, revEnd - 0.6, revEnd + 0.6)) + 0.3 * U.uPulse.value;
    const gi = ease(o, 30.9, 33.6), genOn = o > 30.7 && out > 0; genPts.visible = genOn; genGlow.visible = genOn && genGlow.userData.on; glowPts.visible = glowPts.userData.on; sparkPts.visible = sparkPts.userData.on;
    [genPts, genGlow].forEach(g => g.material.uniforms.uShift.value.set(1.9 * (1 - gi), 0.25 * (1 - gi), 0.0));
    const gone = 1 - ease(o, 8.8, 10.0);
    view(t); cards(t, out, gone);
    pathMat.opacity = 0.5 * ease(t, 4.3, 5.3) * gone * out; linkMat.opacity = (light ? 0.42 : 0.62) * ease(t, 4.9, 5.3) * (1 - ease(t, REV0 + 1.0, REV0 + 2.6)) * out; linkGeo.setDrawRange(0, 2 * Math.floor(lp.length / 2 * c01((t - 4.9) / 1.0)));
    const rayOn = o >= 23.0 && o < 28.25; rays.visible = hits.visible = pix.visible = rayOn; if (rayOn) setRays(c01(sw)); rayMat.opacity = out;
    const su = c01(sw), sOn = o >= 23.0 ? 1 - ease(o, 28.2, 28.9) : 0;
    scanBar.position.set(su - 0.5, 0, 0.002); scanBar.scale.set(0.016, 1, 1); scanFill.position.set(su / 2 - 0.5, 0, 0.001); scanFill.scale.set(Math.max(su, 1e-4), 1, 1);
    scanMat.opacity = (rayOn ? 0.95 : 0) * out; fillMat.opacity = 0.22 * sOn * out; scanBar.visible = scanMat.opacity > 0.01; scanFill.visible = fillMat.opacity > 0.005;
    renderer.render(scene, camera); overlay(t);
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; offKey = ""; camera.updateProjectionMatrix();
    U.uScale.value = h * renderer.getPixelRatio() / (2 * Math.tan(rad(camera.fov) / 2)); if (!playing) frame(tNow);
  }
  let playing = true, tNow = 0, last = null, visible = false, raf = 0;
  const ICON = { pause: '<svg viewBox="0 0 14 14"><rect x="2.5" y="2" width="3" height="10" rx=".8"/><rect x="8.5" y="2" width="3" height="10" rx=".8"/></svg>', play: '<svg viewBox="0 0 14 14"><path d="M3.5 2.2v9.6a.6.6 0 0 0 .92.5l7.3-4.8a.6.6 0 0 0 0-1L4.42 1.7a.6.6 0 0 0-.92.5z"/></svg>' };
  const setBtn = () => { btn.innerHTML = playing ? ICON.pause : ICON.play; btn.setAttribute("aria-label", playing ? "Pause" : "Play"); };
  function tick(ts) { raf = 0; if (!visible) { last = null; return; } if (playing) { if (last != null) tNow = (tNow + Math.min(0.1, (ts - last) / 1000)) % TOTAL; last = ts; } else last = null; frame(tNow); if (playing) raf = requestAnimationFrame(tick); }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  setMode(root.dataset.stage || "light");
  setBtn(); btn.onclick = () => { playing = !playing; setBtn(); kick(); };
  new ResizeObserver(resize).observe(stage); resize();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }, { threshold: 0.05 }).observe(stage);
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { playing = false; tNow = 37.5 + S; setBtn(); }
  root.classList.add("ready"); frame(tNow);
  window.WW3D = { duration: TOTAL, acts: ACTS.map(a => [a.t0, a.t1]), seek: s => { tNow = ((s % TOTAL) + TOTAL) % TOTAL; frame(tNow); }, play: () => { playing = true; setBtn(); kick(); }, pause: () => { playing = false; setBtn(); },
                  info: { points: D.m, inside: D.nIn, firstHit: D.nSeen, views: NV, tau: D.tau }, ui: on => root.classList.toggle("bare", !on),
                  mode: name => { setMode(name); frame(tNow); },
                  set: (o, quiet) => { Object.assign(X, o); if (!quiet) frame(tNow); }, f0: () => F0,
                  proj: p => { pj.set(p[0], p[1], p[2]).project(camera); return [(pj.x + 1) / 2 * stage.clientWidth, (1 - pj.y) / 2 * stage.clientHeight, pj.z < 1]; },
                  hero, heroT: HT,
                  look: o => { if (o.size != null) U.uSizeK.value = o.size; if (o.desat != null) U.uDesat.value = o.desat; if (o.gain != null) U.uGain.value = o.gain; if (o.glow != null) U.uGlow.value = o.glow; if (o.glowS != null) U.uGlowS.value = o.glowS; frame(tNow); } };
}

if (root) new IntersectionObserver((es, ob) => {
  if (!es[0].isIntersecting) return; ob.disconnect();
  load().then(start).catch(e => { console.error(e); root.classList.add("failed"); const l = root.querySelector(".w3-load"); if (l) l.textContent = "The 3D animation could not be loaded"; });
}, { rootMargin: "500px" }).observe(root);
