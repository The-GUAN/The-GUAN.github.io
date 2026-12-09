(function () {
  "use strict";
  const D = (window.WW || {}).metricviz, root = document.getElementById("mviz");
  if (!D || !root) return;
  const INK = "#111316", ORANGE = "#e39c63", RED = "#d42a2a", RED_RGB = [212, 42, 42], SHEET = "#f7f6f3";
  const FONT = '"Inter", system-ui, sans-serif';
  const PERIOD = 14, T1 = 0.7, T2 = 4.4, T3 = 8.4, TH = 12.6;
  const PHOTO = 0.96;
  const c01 = x => (x < 0 ? 0 : x > 1 ? 1 : x), lerp = (a, b, u) => a + (b - a) * u, smooth = u => u * u * (3 - 2 * u), ease = (t, a, b) => smooth(c01((t - a) / (b - a)));
  const mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const PSI = 22 * Math.PI / 180, PHI = 36 * Math.PI / 180, CP = Math.cos(PSI), SP = Math.sin(PSI), SE = Math.sin(PHI), CE = Math.cos(PHI);
  const A = D.videogpa, GE = D.geco, ME = D.met3r, WS = D.ws3d, IMG = 360, [FW, FH] = A.size;
  const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  const nice = x => [1, 2, 3, 4, 5, 8, 10, 15, 20, 30, 40, 50, 80, 100].reduce((b, v) => Math.abs(Math.log(v / x)) < Math.abs(Math.log(b / x)) ? v : b, 1);
  const REF_S = 108;

  const MT = A.epipolar.matches, FM = A.epipolar.F, EP = A.epipolar.epipole, MAG_E = 20;
  const EPL = MT.map(m => {
    const a = FM[0][0] * m[0] + FM[0][1] * m[1] + FM[0][2], b = FM[1][0] * m[0] + FM[1][1] * m[1] + FM[1][2], cc = FM[2][0] * m[0] + FM[2][1] * m[1] + FM[2][2], pts = [];
    if (Math.abs(b) > 1e-12) [0, FW].forEach(u => { const v = -(a * u + cc) / b; if (v >= 0 && v <= FH) pts.push([u, v]); });
    if (Math.abs(a) > 1e-12) [0, FH].forEach(v => { const u = -(b * v + cc) / a; if (u > 0 && u < FW) pts.push([u, v]); });
    const e = pts.slice(0, 2); if (e.length === 2 && EP && Math.hypot(e[1][0] - EP[0], e[1][1] - EP[1]) < Math.hypot(e[0][0] - EP[0], e[0][1] - EP[1])) e.reverse();
    const n = Math.hypot(a, b) || 1, sgn = (a * m[2] + b * m[3] + cc) > 0 ? -1 : 1;
    return { e, nx: sgn * a / n, ny: sgn * b / n };
  });
  const STOPS = [[38, 37, 35], [86, 84, 80], [138, 135, 129], [189, 186, 179], [226, 223, 216], [246, 244, 239]];
  const gray = x => { x = c01(x) * 5; const i = Math.min(4, Math.floor(x)), f = x - i, a = STOPS[i], b = STOPS[i + 1]; return `rgb(${Math.round(lerp(a[0], b[0], f))},${Math.round(lerp(a[1], b[1], f))},${Math.round(lerp(a[2], b[2], f))})`; };
  const ML = A.mvcs.lattice.map((q, n) => ({ u: q[0], v: q[1], u1: q[2], v1: q[3], near: q[4], col: gray(q[4]), ok: q[7], row: Math.floor(n / A.mvcs.grid) }));
  const far = (a, b) => (b.x * SP + b.y * CP) - (a.x * SP + a.y * CP) || a.z - b.z, hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const box3 = q => Math.abs(q.x) < 1.15 && Math.abs(q.y) < 1.15 && q.z > -0.5 && q.z < 0.8;
  const KC = 0.46, DP = A.dcs.points.map((q, n) => ({ x: q[0] / 400 * KC, y: q[2] / 400 * KC, z: -q[1] / 400 * KC, col: `rgb(${q[3]},${q[4]},${q[5]})`, own: q[6] === A.dcs.frame, su: q[7], sv: q[8], pu: q[9], pv: q[10], j: hash(n) }))
    .filter(box3).sort(far);
  const in1 = (u, v) => u >= 0 && u <= 1 && v >= 0 && v <= 1;
  const MP = ME.points.map((q, n) => ({ su: q[0], sv: q[1], near: q[2], pu: q[3], pv: q[4], col: `rgb(${q[5]},${q[6]},${q[7]})`, j: hash(n), out: !in1(q[3], q[4]) })).sort((a, b) => a.sv - b.sv);
  const in01 = q => [q.a, q.b].every(e => e[0] >= 0.01 && e[0] <= 0.99 && e[1] >= 0.01 && e[1] <= 0.99), gap = q => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
  const thin = (L, g) => L.map((q, n) => Object.assign(q, { r: Math.floor(n / g), c: n % g })).filter(q => q.ok && q.r % 2 === 0 && q.c % 2 === 0 && in01(q));
  const GA = GE.lattice.map(q => ({ ok: q[6], u: q[0], v: q[1], a: [q[2], q[3]], b: [q[4], q[5]] }));
  const MAG_G = nice(9 / Math.max(1e-6, median(GA.filter(q => q.ok).map(gap)) * 2 * REF_S)), GL = thin(GA, GE.grid);
  const WA = WS.lattice.map(q => ({ ok: q[6], u: q[0], v: q[1], b: [q[2], q[3]], a: [q[4], q[5]] }));
  const MAG_W = nice(9 / Math.max(1e-6, median(WA.filter(q => q.ok).map(gap)) * 2 * REF_S)), WL = thin(WA, WS.grid);

  const PANELS = [
    { key: "epipolar", title: "Epipolar", sub: "matched points against their epipolar lines", draw: drawEpipolar,
      steps: ["Match points between two frames", "Fit one fundamental matrix: a line per point", `Measure the point-to-line distance (red, ×${MAG_E})`] },
    { key: "dcs", title: "3DCS", sub: "re-rendered frames against the frames", draw: drawDCS,
      steps: ["Fuse all frames into one colored point cloud", "Render the point cloud back into each camera", "Measure the gap to the original frame (red)"] },
    { key: "geco", title: "GeCo", sub: "observed motion against rigid motion", draw: drawGeCo,
      steps: ["Predict pixel motion for a rigid scene (rings)", "Track where the pixels actually go (dots)", `Measure the gap (red, ×${MAG_G}) and a depth gap`] },
    { more: true, key: "mvcs", title: "MVCS", sub: "depth against depth", draw: drawMVCS,
      steps: ["Estimate depth and camera for each frame", "Carry the depth of frame t into frame t + 1", "Measure the gap to the depth found there (red)"] },
    { more: true, key: "met3r", title: "MEt3R", sub: "image features against image features", draw: drawMEt3R,
      steps: ["Extract image features from two frames", "Carry the features into one view through 3D", "Measure how different the features are (red)"] },
    { more: true, key: "ws3d", title: "WorldScore-3D", sub: "tracked pixels against SLAM reprojection", draw: drawWS,
      steps: ["Track pixels across many frame pairs (dots)", "Solve the cameras and depth that fit (rings)", `Measure the reprojection error left (red, ×${MAG_W})`] }];
  const box = root.querySelector(".mv-panels");
  PANELS.forEach(p => {
    const f = document.createElement("figure"); f.className = "mv-pn" + (p.more ? " mv-more" : "");
    f.innerHTML = `<div class="mv-t"><b>${p.title}</b><span>${p.sub}</span></div><canvas></canvas><ol class="mv-s">${p.steps.map(s => `<li>${s}</li>`).join("")}</ol>`;
    box.appendChild(f); p.el = f; p.cv = f.querySelector("canvas"); p.ctx = p.cv.getContext("2d"); p.li = Array.from(f.querySelectorAll(".mv-s li")); p.cur = -1; p.vis = true;
  });

  const NAMES = ["frame_t", "frame_t1", "depth_t", "depth_t1", "mvcs_err", "dcs_rep", "dcs_err", "geco_src", "geco_tgt", "geco_fused", "met_a", "met_b", "met_feat_a", "met_feat_b", "met_err", "ws_kf0", "ws_kf2"];
  const img = {}, tint = {}; let ready = 0;
  function makeTint(im, gain) {
    const cv = document.createElement("canvas"); cv.width = cv.height = IMG; const x = cv.getContext("2d"); x.drawImage(im, 0, 0, IMG, IMG);
    try { const d = x.getImageData(0, 0, IMG, IMG), a = d.data; for (let i = 0; i < a.length; i += 4) { const v = a[i]; a[i] = RED_RGB[0]; a[i + 1] = RED_RGB[1]; a[i + 2] = RED_RGB[2]; a[i + 3] = Math.min(255, v * gain); } x.putImageData(d, 0, 0); } catch (e) { x.clearRect(0, 0, IMG, IMG); }
    return cv;
  }
  NAMES.forEach(n => { const im = new Image(); im.onload = () => { if (/_err$|_fused$/.test(n)) tint[n] = makeTint(im, 0.92); ready++; if (ready === NAMES.length) start(); }; im.src = `${D.img}_${n}.jpg`; img[n] = im; });

  function layout(p) {
    const r = p.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(200, r.width), h = Math.round(w * 1.2);
    if (p.w !== w || p.dpr !== dpr) { p.cv.width = Math.round(w * dpr); p.cv.height = Math.round(h * dpr); p.cv.style.height = h + "px"; }
    p.w = w; p.h = h; p.dpr = dpr; p.s = w / 3.25; p.cx = w / 2;
    const half = p.s * (SP + CP) * SE; p.y = [h - 24 - half, 8 + half]; p.ym = (p.y[0] + p.y[1]) / 2;
  }
  const X = (p, x, y) => p.cx + p.s * (x * CP - y * SP), Y = (p, l, x, y, z) => (l > 1 ? l : p.y[l]) - p.s * ((x * SP + y * CP) * SE + (z || 0) * CE);
  const iu = u => 2 * u - 1, iv = v => 1 - 2 * v;
  const pt = (p, l, u, v) => [X(p, iu(u), iv(v)), Y(p, l, iu(u), iv(v))];
  const air = (p, q) => [X(p, q.x, q.y), p.ym + p.s * 0.1 - p.s * ((q.x * SP + q.y * CP) * SE + q.z * CE)];
  function quad(p, l, x0, y0, x1, y1) {
    const c = p.ctx; c.beginPath(); c.moveTo(X(p, x0, y0), Y(p, l, x0, y0)); c.lineTo(X(p, x1, y0), Y(p, l, x1, y0)); c.lineTo(X(p, x1, y1), Y(p, l, x1, y1)); c.lineTo(X(p, x0, y1), Y(p, l, x0, y1)); c.closePath();
  }
  const EDGE_ANG = Math.atan2(-SP * SE, CP);
  function sheet(p, l, color, label, alpha) {
    const c = p.ctx; c.save(); c.globalAlpha *= (alpha == null ? 1 : alpha); quad(p, l, -1, -1, 1, 1); c.fillStyle = SHEET; c.fill(); c.lineWidth = 1.6; c.strokeStyle = color; c.stroke();
    if (label) { c.translate(X(p, -1, -1), Y(p, l, -1, -1)); c.rotate(EDGE_ANG); c.font = `600 10px ${FONT}`; c.fillStyle = color; c.textAlign = "left"; c.textBaseline = "top"; c.fillText(label, 6, 6); }
    c.restore();
  }
  function drawImage(p, l, im, alpha) {
    if (alpha <= 0.003 || !im) return; const c = p.ctx, k = 2 * p.s / IMG, d = p.dpr;
    c.save(); c.globalAlpha = alpha; c.setTransform(d * k * CP, -d * k * SP * SE, d * k * SP, d * k * CP * SE, d * X(p, -1, 1), d * Y(p, l, -1, 1)); c.drawImage(im, 0, 0, IMG, IMG); c.restore();
  }
  const base = p => p.ctx.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
  function dot(c, q, r, fill, ring) { c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fillStyle = fill; c.fill(); if (ring) { c.lineWidth = 1.1; c.strokeStyle = ring; c.stroke(); } }
  function mark(c, q, r) { dot(c, q, r, "#fff", INK); dot(c, q, Math.max(0.6, r - 2.1), INK); }
  function ring(c, q, r) { c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.lineWidth = 3.2; c.strokeStyle = "rgba(17,19,22,.62)"; c.stroke(); c.lineWidth = 1.5; c.strokeStyle = "#fff"; c.stroke(); }
  function seg(c, a, b, color, w, dash) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = color; c.lineWidth = w; if (dash) c.setLineDash(dash); c.stroke(); if (dash) c.setLineDash([]); }
  function stem(c, a, b) { seg(c, a, b, "#fff", 4.2); seg(c, a, b, RED, 2.4); }
  const reach = (p, a, b, mag) => { const dx = (b[0] - a[0]) * mag, dy = (b[1] - a[1]) * mag, L = Math.hypot(dx, dy), m = Math.min(1, 0.62 * p.s / Math.max(L, 1e-6)); return [a[0] + dx * m, a[1] + dy * m]; };

  function drawEpipolar(p, t, fade) {
    const c = p.ctx, n = MT.length;
    sheet(p, 0, ORANGE, "FRAME t"); sheet(p, 1, ORANGE, "FRAME t + 1");
    drawImage(p, 0, img.frame_t, PHOTO); drawImage(p, 1, img.frame_t1, PHOTO); base(p);
    const conn = lerp(0.6, 0.14, ease(t, T2, T2 + 1.2)), res = ease(t, T3 + 0.2, T3 + 1.5), lw = lerp(1.5, 1.0, res);
    const A0 = [], A1 = [], UP = [];
    for (let i = 0; i < n; i++) { const m = MT[i]; A0.push(pt(p, 0, m[0] / FW, m[1] / FH)); A1.push(pt(p, 1, m[2] / FW, m[3] / FH)); UP.push(ease(t, T1 + 1.3 + i * 0.05, T1 + 2.3 + i * 0.05)); }
    c.globalAlpha = fade;
    for (let i = 0; i < n; i++) {
      const e = EPL[i].e, g = ease(t, T2 + 0.3 + i * 0.03, T2 + 2.0 + i * 0.03); if (g <= 0 || e.length < 2) continue;
      const q0 = pt(p, 1, e[0][0] / FW, e[0][1] / FH), q1 = mix(q0, pt(p, 1, e[1][0] / FW, e[1][1] / FH), g);
      seg(c, q0, q1, "rgba(17,19,22,.34)", lw + 1.3); seg(c, q0, q1, "#fff", lw);
    }
    for (let i = 0; i < n; i++) if (UP[i] > 0) { c.globalAlpha = fade * conn; seg(c, A0[i], mix(A0[i], A1[i], UP[i]), INK, 1, [3, 3]); }
    c.globalAlpha = fade * res;
    if (res > 0) for (let i = 0; i < n; i++) {
      const m = MT[i], L = m[4] * MAG_E, b = pt(p, 1, (m[2] + EPL[i].nx * L) / FW, (m[3] + EPL[i].ny * L) / FH); stem(c, A1[i], reach(p, A1[i], b, 1));
    }
    for (let i = 0; i < n; i++) {
      const k = ease(t, T1 + 0.2 + i * 0.03, T1 + 0.7 + i * 0.03); c.globalAlpha = fade * k; if (k > 0) mark(c, A0[i], 3.6 * k);
      if (UP[i] > 0.97) { c.globalAlpha = fade; mark(c, A1[i], lerp(3.6, 3.0, res)); }
    }
    c.globalAlpha = 1;
  }

  function drawMVCS(p, t, fade) {
    const c = p.ctx, k = ease(t, T1 + 0.6, T1 + 2.2) * back(t), res = ease(t, T3 + 0.2, T3 + 1.6);
    sheet(p, 0, ORANGE, k < 0.5 ? "FRAME t" : "DEPTH OF FRAME t"); sheet(p, 1, ORANGE, k < 0.5 ? "FRAME t + 1" : "DEPTH OF FRAME t + 1");
    drawImage(p, 0, img.frame_t, PHOTO); drawImage(p, 0, img.depth_t, PHOTO * k);
    drawImage(p, 1, img.frame_t1, PHOTO); drawImage(p, 1, img.depth_t1, PHOTO * k);
    drawImage(p, 1, tint.mvcs_err, 0.9 * fade * res); base(p);
    const show = ease(t, T2, T2 + 0.5) * lerp(1, 0.3, res), r = Math.max(2.1, p.w / 150);
    if (show > 0) for (let i = 0; i < ML.length; i++) {
      const q = ML[i]; if (!q.ok) continue;
      const g = ease(t, T2 + 0.5 + q.row * 0.06, T2 + 2.4 + q.row * 0.06), a = pt(p, 0, q.u, q.v), b = mix(a, pt(p, 1, q.u1, q.v1), g);
      b[1] -= p.s * 0.3 * q.near * Math.sin(Math.PI * g);
      if (g > 0 && g < 1) { c.globalAlpha = fade * 0.22; seg(c, a, b, INK, 0.8); }
      c.globalAlpha = fade * show; dot(c, b, r, q.col, "rgba(17,19,22,.55)");
    }
    c.globalAlpha = 1;
  }

  function drawDCS(p, t, fade) {
    const c = p.ctx, res = ease(t, T3 + 0.2, T3 + 1.6), img1 = ease(t, T2 + 2.3, T2 + 3.5) * back(t);
    c.globalAlpha = 0.5; for (let k = 3; k >= 1; k--) { c.save(); c.translate(0, k * 4); quad(p, 0, -1, -1, 1, 1); c.lineWidth = 1; c.strokeStyle = ORANGE; c.stroke(); c.restore(); }
    c.globalAlpha = 1; sheet(p, 0, ORANGE, "10 FRAMES"); sheet(p, 1, ORANGE, img1 < 0.5 ? "FRAME t" : "RE-RENDERED FRAME");
    drawImage(p, 0, img.frame_t, PHOTO); drawImage(p, 1, img.frame_t, PHOTO); drawImage(p, 1, img.dcs_rep, PHOTO * img1); drawImage(p, 1, tint.dcs_err, 0.9 * fade * res); base(p);
    const r = Math.max(1.15, p.w / 270), gone = 1 - ease(t, T2 + 2.6, T2 + 3.6);
    if (gone > 0) for (let i = 0; i < DP.length; i++) {
      const q = DP[i], up = ease(t, T2 + 0.4 + q.j * 0.5, T2 + 2.5 + q.j * 0.5), mid = air(p, q); let pos, al;
      if (q.own) { const g = ease(t, T1 + 0.4 + q.j * 0.5, T1 + 2.2 + q.j * 0.5); if (g <= 0) continue; pos = mix(pt(p, 0, q.su, q.sv), mid, g); al = 0.9; }
      else { al = 0.9 * ease(t, T1 + 2.0 + q.j * 0.8, T1 + 3.0 + q.j * 0.8); if (al <= 0) continue; pos = mid; }
      if (up > 0) { if (q.pu < 0) al *= 1 - up; else pos = mix(mid, pt(p, 1, q.pu, q.pv), up); }
      c.globalAlpha = fade * al * gone; c.fillStyle = q.col; c.fillRect(pos[0] - r / 2, pos[1] - r / 2, r, r);
    }
    c.globalAlpha = 1;
  }

  function drawGeCo(p, t, fade) {
    const c = p.ctx, res = ease(t, T3 + 0.2, T3 + 1.6), dim = lerp(0.55, 0.12, ease(t, T2 + 2.4, T2 + 3.4));
    sheet(p, 0, ORANGE, "FRAME t"); sheet(p, 1, ORANGE, "A LATER FRAME");
    drawImage(p, 0, img.geco_src, PHOTO); drawImage(p, 0, tint.geco_fused, 0.9 * fade * res); drawImage(p, 1, img.geco_tgt, PHOTO); base(p);
    for (let i = 0; i < GL.length; i++) {
      const q = GL[i], o = pt(p, 0, q.u, q.v), a = pt(p, 1, q.a[0], q.a[1]), b = pt(p, 1, q.b[0], q.b[1]), d = q.c * 0.03;
      const g1 = ease(t, T1 + 0.4 + d, T1 + 2.2 + d), g2 = ease(t, T2 + 0.3 + d, T2 + 2.0 + d);
      c.globalAlpha = fade * dim; if (g1 > 0) seg(c, o, mix(o, a, g1), INK, 1, [3, 3]); if (g2 > 0) seg(c, o, mix(o, b, g2), INK, 1);
      c.globalAlpha = fade * ease(t, T1 + 0.1, T1 + 0.5); dot(c, o, 1.8, INK);
      c.globalAlpha = fade * res; if (res > 0) stem(c, b, reach(p, b, a, MAG_G));
      c.globalAlpha = fade; if (g1 > 0.97) ring(c, a, 4); if (g2 > 0.97) mark(c, b, 3);
    }
    c.globalAlpha = 1;
  }

  function drawMEt3R(p, t, fade) {
    const c = p.ctx, k = ease(t, T1 + 0.6, T1 + 2.2) * back(t), res = ease(t, T3 + 0.2, T3 + 1.6);
    sheet(p, 0, ORANGE, k < 0.5 ? "FRAME t" : "FEATURES OF FRAME t"); sheet(p, 1, ORANGE, k < 0.5 ? "FRAME t − 1" : "FEATURES OF FRAME t − 1");
    drawImage(p, 0, img.met_b, PHOTO); drawImage(p, 0, img.met_feat_b, PHOTO * k);
    drawImage(p, 1, img.met_a, PHOTO); drawImage(p, 1, img.met_feat_a, PHOTO * k);
    drawImage(p, 1, tint.met_err, 0.9 * fade * res); base(p);
    const r = Math.max(1.8, p.w / 150), land = 1 - ease(t, T2 + 3.2, T3 - 0.1);
    if (land > 0) for (let i = 0; i < MP.length; i++) {
      const q = MP[i], g = ease(t, T2 + 0.3 + q.j * 0.2, T2 + 2.9 + q.j * 0.2); if (g <= 0) continue;
      const pos = mix(pt(p, 0, q.su, q.sv), pt(p, 1, q.pu, q.pv), g); pos[1] -= p.s * 0.34 * q.near * Math.sin(Math.PI * g);
      c.globalAlpha = fade * 0.95 * land * (q.out ? 1 - g : 1); c.fillStyle = q.col; c.fillRect(pos[0] - r / 2, pos[1] - r / 2, r, r);
    }
    c.globalAlpha = 1;
  }

  const WK = WS.keyframes.length, WDECK = WS.deck;
  function drawWS(p, t, fade) {
    const c = p.ctx, res = ease(t, T3 + 0.2, T3 + 1.6), yl = [p.y[0], p.ym, p.y[1]], dim = lerp(0.55, 0.12, ease(t, T2 + 2.4, T2 + 3.4));
    sheet(p, 0, ORANGE, "KEYFRAME i"); drawImage(p, 0, img.ws_kf0, PHOTO); base(p);
    c.globalAlpha = 0.32; quad(p, yl[1], -1, -1, 1, 1); c.fillStyle = SHEET; c.fill(); c.globalAlpha = 0.8; c.lineWidth = 1.2; c.strokeStyle = ORANGE; c.stroke(); c.globalAlpha = 1;
    sheet(p, 1, ORANGE, "KEYFRAME j"); drawImage(p, 1, img.ws_kf2, PHOTO); base(p);
    const xn = Math.max(13, p.w * 0.047), ny = k => Y(p, yl[k], -1, 1), gap = Math.min(10, p.h * 0.022), ys = [];
    for (let i = 0; i < WK; i++) {
      const d = WDECK.indexOf(i);
      if (d >= 0) ys.push(ny(d)); else if (i < WDECK[0]) ys.push(ny(0) + (WDECK[0] - i) * gap + 4); else if (i > WDECK[2]) ys.push(ny(2) - (i - WDECK[2]) * gap - 4);
      else { const lo = i < WDECK[1] ? 0 : 1; ys.push(lerp(ny(lo), ny(lo + 1), (i - WDECK[lo]) / (WDECK[lo + 1] - WDECK[lo]))); }
    }
    const E = WS.edges;
    for (let e = 0; e < E.length; e++) {
      const g = ease(t, T1 + 0.2 + e / E.length * 1.6, T1 + 0.9 + e / E.length * 1.6); if (g <= 0) continue;
      const a = ys[E[e][0]], b = ys[E[e][1]], hot = E[e][0] === WDECK[0] && E[e][1] === WDECK[2], rx = Math.min(xn - 3, 3 + Math.abs(a - b) * 0.11);
      c.globalAlpha = fade * g * (hot ? 1 : 0.42); c.beginPath(); c.ellipse(xn, (a + b) / 2, rx, Math.abs(a - b) / 2, 0, Math.PI / 2, Math.PI * 1.5); c.lineWidth = hot ? 1.8 : 0.9; c.strokeStyle = INK; c.stroke();
    }
    c.globalAlpha = fade;
    for (let i = 0; i < WK; i++) { const d = WDECK.indexOf(i); if (d >= 0) { seg(c, [xn, ys[i]], [X(p, -1, 1) - 2, ys[i]], "rgba(17,19,22,.35)", 0.8); dot(c, [xn, ys[i]], 3, INK); } else dot(c, [xn, ys[i]], 2, "#fff", INK); }
    for (let i = 0; i < WL.length; i++) {
      const q = WL[i], o = pt(p, 0, q.u, q.v), a = pt(p, 1, q.a[0], q.a[1]), b = pt(p, 1, q.b[0], q.b[1]), d = q.c * 0.03;
      const g1 = ease(t, T1 + 1.4 + d, T1 + 3.0 + d), g2 = ease(t, T2 + 0.5 + d, T2 + 1.6 + d);
      c.globalAlpha = fade * dim; if (g1 > 0) seg(c, o, mix(o, b, g1), INK, 1);
      c.globalAlpha = fade * ease(t, T1 + 1.1, T1 + 1.5); dot(c, o, 1.8, INK);
      c.globalAlpha = fade * res; if (res > 0) stem(c, b, reach(p, b, a, MAG_W));
      c.globalAlpha = fade * g2; if (g2 > 0) ring(c, a, 4); c.globalAlpha = fade; if (g1 > 0.97) mark(c, b, 3);
    }
    c.globalAlpha = 1;
  }

  function back(t) { return 1 - ease(t, TH, PERIOD - 0.4); }
  function frame(t) {
    const fade = ease(t, 0.05, 0.7) * (1 - ease(t, TH, PERIOD - 0.4)), cur = t < T2 ? 0 : t < T3 ? 1 : 2;
    PANELS.forEach(p => {
      if (p.cur !== cur) { p.cur = cur; p.li.forEach((li, i) => li.classList.toggle("on", i === cur)); }
      if (!p.vis) return; layout(p); base(p); p.ctx.clearRect(0, 0, p.w, p.h); p.draw(p, t, fade);
    });
  }
  let playing = true, tNow = 0, last = null, visible = false, raf = 0;
  const moreBtn = root.querySelector("#mv-more");
  if (moreBtn) moreBtn.onclick = () => { const on = root.classList.toggle("mv-all"); moreBtn.setAttribute("aria-expanded", on ? "true" : "false"); moreBtn.querySelector("span").textContent = on ? moreBtn.dataset.less : moreBtn.dataset.more; if (!playing) requestAnimationFrame(() => frame(tNow)); };
  const btn = root.querySelector("#mv-play"), ICON = { pause: '<svg viewBox="0 0 14 14"><rect x="2.5" y="2" width="3" height="10" rx=".8"/><rect x="8.5" y="2" width="3" height="10" rx=".8"/></svg>', play: '<svg viewBox="0 0 14 14"><path d="M3.5 2.2v9.6a.6.6 0 0 0 .92.5l7.3-4.8a.6.6 0 0 0 0-1L4.42 1.7a.6.6 0 0 0-.92.5z"/></svg>' };
  function setBtn() { btn.innerHTML = (playing ? ICON.pause : ICON.play) + `<span>${playing ? "Pause" : "Play"}</span>`; btn.setAttribute("aria-label", playing ? "Pause" : "Play"); }
  function tick(ts) {
    raf = 0; if (!visible) { last = null; return; }
    if (playing) { if (last != null) tNow = (tNow + Math.min(0.1, (ts - last) / 1000)) % PERIOD; last = ts; } else last = null;
    frame(tNow); if (playing) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf && ready === NAMES.length) raf = requestAnimationFrame(tick); };
  function start() {
    setBtn(); btn.onclick = () => { playing = !playing; setBtn(); kick(); };
    new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }, { threshold: 0.02 }).observe(root);
    const io = new IntersectionObserver(es => es.forEach(e => { const p = PANELS.find(q => q.el === e.target); if (p) p.vis = e.isIntersecting; }), { rootMargin: "80px" }); PANELS.forEach(p => io.observe(p.el));
    window.addEventListener("resize", () => { if (!playing) frame(tNow); });
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { playing = false; tNow = T3 + 2; setBtn(); }
    frame(tNow);
  }
  window.MVIZ = { period: PERIOD, beats: [T1, T2, T3, TH], seek: s => { tNow = ((s % PERIOD) + PERIOD) % PERIOD; if (ready === NAMES.length) { PANELS.forEach(p => { p.vis = true; }); frame(tNow); } }, play: () => { playing = true; setBtn(); kick(); }, pause: () => { playing = false; setBtn(); } };
})();
