(function () {
  const WW = window.WW || {};
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const C = { ink: "#111316", ink2: "#4b4f56", ink3: "#8a8f98", line: "#e6e7ea", red: "#e0463a", ref: "#9aa0a6", ours: "#2f6f93", real: "#5ca8e6", gen: "#f7c59c" };
  const FONT = { family: "Inter, system-ui, sans-serif", size: 13, color: C.ink2 };
  const PCFG = { displayModeBar: false, responsive: true };
  const fmt = (x, d = 4) => (x == null ? "–" : Number(x).toFixed(d));
  const hatch = items => ({ color: items.map(i => i.c), pattern: { shape: items.map(i => (i.h ? "/" : "")), fillmode: "replace", fgcolor: "#ffffff", bgcolor: items.map(i => i.c), size: 8, solidity: 0.34 } });

  const review = /[?&]review=1/.test(location.search);
  if (review) document.body.classList.add("review");
  const HERO = { src: "media/hero/pointcloud_loop.mp4", poster: "media/hero/pointcloud_poster.jpg" };
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  (() => {
    const hero = $(".hero"), old = $("#herobg"); let bg;
    if (!calm) { bg = el("video", "bg"); Object.assign(bg, { muted: true, loop: true, autoplay: true, playsInline: true, preload: "auto" }); bg.poster = HERO.poster; bg.src = HERO.src; }
    else { bg = el("div", "bg"); bg.style.backgroundImage = `url(${HERO.poster})`; }
    bg.id = "herobg"; hero.replaceChild(bg, old); hero.dataset.v = "4";
  })();

  (() => {
    const modal = $("#vmodal"), v = $("#explainer"); if (!modal || !v) return;
    const open = e => { if (e) e.preventDefault(); modal.hidden = false; document.body.classList.add("modal-open"); v.play().catch(() => {}); };
    const close = () => { v.pause(); modal.hidden = true; document.body.classList.remove("modal-open"); };
    document.querySelectorAll("#video, a[href='#video']").forEach(a => a.addEventListener("click", open));
    modal.addEventListener("click", e => { if (e.target === modal || e.target.closest(".vm-close")) close(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) close(); });
    window.VMODAL = { open, close };
  })();

  (() => {
    const box = $("#why-fig"); if (!box) return;
    const NS = "http://www.w3.org/2000/svg", CAM = "#5ca8e6", BLUE = "#3b86c9", INK = "#111316", RED = "#e0463a", GRAY = "#9aa0a6", GHOST = "#aab0b9";
    const mk = (par, tag, at) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); par.appendChild(e); return e; };
    const PTH = [[34, 174], [42, 161], [64, 128], [98, 86], [109, 73]], C = [PTH[1], PTH[2], PTH[3]], OFF = [-30, -24];
    const A = [128, 37], B = [202, 37], A2 = [158, 37], B4 = [154, 37], YA = 13, SZ = 20;
    const curve = P => { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)];
      for (let j = i ? 1 : 0; j <= 12; j++) { const t = j / 12, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(d => 0.5 * (2 * b[d] + (c[d] - a[d]) * t + (2 * a[d] - 5 * b[d] + 4 * c[d] - e[d]) * t2 + (3 * b[d] - a[d] - 3 * c[d] + e[d]) * t3))); } } return out; };
    const dOf = Q => "M" + Q.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L");
    const TRUE = curve(PTH), BENT = TRUE.map((q, i) => { const w = i <= 24 ? 0 : i >= 36 ? 1 : (1 - Math.cos(Math.PI * (i - 24) / 12)) / 2; return [q[0] + OFF[0] * w, q[1] + OFF[1] * w]; });
    const F = C[2], C2 = [F[0] + OFF[0], F[1] + OFF[1]];
    const tri = (svg, p, to, hollow) => mk(svg, "path", { d: "M-6 -7.5L10 0L-6 7.5Z", transform: `translate(${p[0]} ${p[1]}) rotate(${(Math.atan2(to[1] - p[1], to[0] - p[0]) * 180 / Math.PI).toFixed(1)})`,
      fill: hollow ? "#fff" : CAM, stroke: CAM, "stroke-width": 2.4, "stroke-linejoin": "round" });
    const sq = (svg, p, at) => mk(svg, "rect", Object.assign({ x: p[0] - SZ / 2, y: p[1] - SZ / 2, width: SZ, height: SZ, rx: 3.5 }, at));
    const obj = (svg, p) => sq(svg, p, { fill: INK }), seen = (svg, p) => sq(svg, p, { fill: "#fff", stroke: RED, "stroke-width": 2.6 });
    const arrow = (svg, a, b, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, x = b[0] - ux * 9, y = b[1] - uy * 9;
      mk(svg, "line", { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: (x + ux).toFixed(1), y2: (y + uy).toFixed(1), stroke: col, "stroke-width": 3.2, "stroke-linecap": "round" });
      mk(svg, "path", { d: `M${b[0].toFixed(1)} ${b[1].toFixed(1)}L${(x - uy * 5).toFixed(1)} ${(y + ux * 5).toFixed(1)}L${(x + uy * 5).toFixed(1)} ${(y - ux * 5).toFixed(1)}Z`, fill: col, stroke: col, "stroke-width": 1.2, "stroke-linejoin": "round" }); };
    const above = (svg, a, b, col) => arrow(svg, [a[0], YA], [b[0], YA], col);
    const sight = (svg, a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      mk(svg, "line", { x1: (a[0] + ux * 17).toFixed(1), y1: (a[1] + uy * 17).toFixed(1), x2: (b[0] - ux * 16).toFixed(1), y2: (b[1] - uy * 16).toFixed(1), stroke: RED, "stroke-width": 1.7, "stroke-dasharray": "4.5 4.5", "stroke-linecap": "round" }); };
    const given = svg => mk(svg, "path", { d: dOf(TRUE), fill: "none", stroke: CAM, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" });
    const DRAW = [
      svg => { given(svg); sight(svg, F, B); C.forEach(p => tri(svg, p, A)); obj(svg, A); seen(svg, B); above(svg, A, B, RED); },
      svg => { mk(svg, "path", { d: dOf(BENT) + "L" + TRUE.slice().reverse().map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + "Z", fill: "rgba(92,168,230,.22)" }); given(svg);
        mk(svg, "path", { d: dOf(BENT), fill: "none", stroke: CAM, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": "5.5 5" });
        tri(svg, C[0], A); tri(svg, C[1], A); tri(svg, C2, A, true); obj(svg, A);
        const L = Math.hypot(OFF[0], OFF[1]), u = [OFF[0] / L, OFF[1] / L]; arrow(svg, [F[0] + u[0] * 3, F[1] + u[1] * 3], [C2[0] - u[0] * 10, C2[1] - u[1] * 10], BLUE); },
      svg => { given(svg); C.forEach(p => tri(svg, p, A)); sq(svg, A, { fill: "none", stroke: GHOST, "stroke-width": 2, "stroke-dasharray": "2.6 3.2" }); obj(svg, A2); above(svg, A, A2, INK); },
      svg => { given(svg); sight(svg, F, B4); C.forEach(p => tri(svg, p, A)); obj(svg, A); seen(svg, B4); above(svg, A, B4, GRAY); }];
    box.querySelectorAll(".pic").forEach((pic, k) => { const svg = mk(pic, "svg", { viewBox: "0 0 240 180", "aria-hidden": "true" }); DRAW[k](svg); });
    const KEY = {
      cam: svg => { mk(svg, "line", { x1: 2, y1: 7, x2: 34, y2: 7, stroke: CAM, "stroke-width": 3, "stroke-linecap": "round" }); mk(svg, "path", { d: "M12.5 1.5L24.5 7L12.5 12.5Z", fill: CAM, stroke: CAM, "stroke-width": 1.6, "stroke-linejoin": "round" }); },
      rec: svg => { mk(svg, "line", { x1: 2, y1: 7, x2: 34, y2: 7, stroke: CAM, "stroke-width": 3, "stroke-linecap": "round", "stroke-dasharray": "6 5" }); mk(svg, "path", { d: "M12.5 1.5L24.5 7L12.5 12.5Z", fill: "#fff", stroke: CAM, "stroke-width": 2, "stroke-linejoin": "round" }); },
      obj: svg => mk(svg, "rect", { x: 1, y: 1, width: 12, height: 12, rx: 2.5, fill: INK }),
      obs: svg => mk(svg, "rect", { x: 1.5, y: 1.5, width: 11, height: 11, rx: 2.5, fill: "#fff", stroke: RED, "stroke-width": 2 }) };
    document.querySelectorAll("#split .split-key i").forEach(i => { const k = i.dataset.k, wide = k === "cam" || k === "rec"; KEY[k](mk(i, "svg", { viewBox: wide ? "0 0 36 14" : "0 0 14 14", width: wide ? 36 : 14, height: 14, "aria-hidden": "true" })); });
  })();

  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("solid", window.scrollY > window.innerHeight * 0.75);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(e => io.observe(e));

  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (v.dataset.src && v.getAttribute("src") !== v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); }
    else v.pause();
  }), { threshold: 0.2 });
  function setVideo(v, src, poster) {
    v.poster = poster || ""; v.dataset.src = src;
    const r = v.getBoundingClientRect();
    if (r.bottom > 0 && r.top < window.innerHeight) { v.src = src; v.play().catch(() => {}); }
    vio.observe(v);
  }
  function syncGroup(videos) {
    const m = videos[0];
    m.addEventListener("timeupdate", () => videos.slice(1).forEach(v => { if (v.readyState > 1 && Math.abs(v.currentTime - m.currentTime) > 0.12) v.currentTime = m.currentTime; }));
  }

  const T = WW.tables;


  const REAL = C.real, GEN = C.gen;
  function livePath(box, video) {
    const cv = el("canvas"); cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; box.innerHTML = ""; box.appendChild(cv);
    const ctx = cv.getContext("2d"), SA = 0.766, CA = 0.643; let G = null, R = null, proj = null, W = 0, H = 0, dpr = 1, raf = 0, vis = false;
    const at = (P, s) => { const i = Math.max(0, Math.min(P.length - 2, Math.floor(s))), f = s - i; return [0, 1, 2].map(d => P[i][d] + f * (P[i + 1][d] - P[i][d])); };
    function fit() {
      const r = box.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
      if (!G || !W || !H) { proj = null; return; }
      const all = R ? G.concat(R) : G, xs = all.map(q => q[0]), ys = all.map(q => -(q[1] * SA + q[2] * CA));
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const k = Math.min(0.84 * W / Math.max(x1 - x0, 1e-6), 0.80 * H / Math.max(y1 - y0, 1e-6));
      proj = q => [W / 2 + k * (q[0] - (x0 + x1) / 2), H / 2 + k * (-(q[1] * SA + q[2] * CA) - (y0 + y1) / 2)];
    }
    function stroke(P, s) { ctx.beginPath(); const n = Math.floor(s); for (let i = 0; i <= n; i++) { const p = proj(P[i]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } const e = proj(at(P, s)); ctx.lineTo(e[0], e[1]); ctx.stroke(); }
    function head(p, col, t) { const ph = (t * 0.85) % 1; ctx.globalAlpha = 0.55 * (1 - ph); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 7 + 13 * ph, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 6.2832); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (!proj) return;
      const u = calm || !video.duration ? 1 : Math.min(1, video.currentTime / video.duration), s = u * (G.length - 1), t = performance.now() / 1000, full = G.length - 1;
      ctx.lineJoin = ctx.lineCap = "round"; ctx.setLineDash([]);
      ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(92,168,230,.30)"; stroke(G, full); if (R) { ctx.setLineDash([5, 4]); stroke(R, full); ctx.setLineDash([]); }
      if (R && R.length === G.length) {
        ctx.beginPath(); const n = Math.floor(s); for (let i = 0; i <= n; i++) { const p = proj(G[i]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
        let e = proj(at(G, s)); ctx.lineTo(e[0], e[1]); e = proj(at(R, s)); ctx.lineTo(e[0], e[1]); for (let i = n; i >= 0; i--) { const p = proj(R[i]); ctx.lineTo(p[0], p[1]); }
        ctx.closePath(); ctx.fillStyle = "rgba(92,168,230,.22)"; ctx.fill(); }
      ctx.lineWidth = 2.4; ctx.strokeStyle = REAL; stroke(G, s);
      if (R) { ctx.strokeStyle = REAL; ctx.lineWidth = 2.4; ctx.setLineDash([7, 5]); stroke(R, s); ctx.setLineDash([]); }
      const p0 = proj(G[0]); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(p0[0], p0[1], 4, 0, 6.2832); ctx.fill();
      const g = proj(at(G, s)), r = R ? proj(at(R, s)) : null;
      if (r) { ctx.setLineDash([5, 5]); ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(17,19,22,.55)"; ctx.beginPath(); ctx.moveTo(g[0], g[1]); ctx.lineTo(r[0], r[1]); ctx.stroke(); ctx.setLineDash([]); }
      head(g, REAL, t); if (r) { head(r, REAL, t + 0.4); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(r[0], r[1], 2.6, 0, 6.2832); ctx.fill(); }
    }
    function tick() { raf = 0; if (!vis) return; draw(); raf = requestAnimationFrame(tick); }
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(tick); }, { threshold: 0.05 }).observe(box);
    new ResizeObserver(() => { fit(); draw(); }).observe(box);
    return { set(ref, red) {
      const up = p => p.map(q => [q[0], q[2], -q[1]]), g0 = up(ref), r0 = red ? up(red) : null;
      const ang = Math.atan2(g0[g0.length - 1][1] - g0[0][1], g0[g0.length - 1][0] - g0[0][0]) - 42 * Math.PI / 180, c = Math.cos(ang), sn = Math.sin(ang), rot = p => p.map(q => [c * q[0] + sn * q[1], -sn * q[0] + c * q[1], q[2]]);
      G = rot(g0); R = r0 ? rot(r0) : null; fit(); draw(); } };
  }

  (function demoA() {
    if (!WW.warp || !T) return;
    const AMPS = [0, 1, 2, 3, 4, 5, 8], EST = ["VGGT", "VGGT-Ω", "DROID-SLAM", "COLMAP"], K = 2;
    const ia = T.human4.columns.findIndex(c => c.startsWith("ATE")), MODELS = T.human4.models.map(m => ({ name: m.name, v: m.values[ia], c: GEN }));
    const UNI = MODELS.find(m => m.name === "Uni3C"), PAPER = T.warp.amps, GRAYS = ["#c3c7cd", "#9aa0a6", "#6b7078"];
    function bars(real, warped, amp) {
      const items = MODELS.slice(); if (real != null) items.push({ name: "Real video", v: real, c: REAL }); if (warped != null) items.push({ name: `Warped by ${amp} px`, v: warped, c: REAL, h: 1 });
      items.sort((a, b) => b.v - a.v);
      Plotly.react("a-bars", [{ type: "bar", orientation: "h", y: items.map(i => i.name), x: items.map(i => i.v), marker: hatch(items),
        text: items.map(i => fmt(i.v)), textposition: "outside", cliponaxis: false, hoverinfo: "skip" }],
        { title: { text: "ATE", font: { size: 12, color: C.ink3 }, x: 0, xanchor: "left", y: 0.97, yanchor: "top" }, margin: { l: 136, r: 58, t: 24, b: 2 }, font: FONT,
          paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", xaxis: { visible: false, fixedrange: true }, yaxis: { fixedrange: true, ticksuffix: "  " }, bargap: 0.3 }, PCFG);
    }
    function curve(amp) {
      let g = 0;
      const tr = T.warp.ate.map(r => { const on = r.estimator === st.est; return { x: PAPER, y: PAPER.map(a => r.ate[String(a)]), name: r.estimator, mode: "lines+markers", type: "scatter",
        line: { color: on ? REAL : GRAYS[g++ % 3], width: on ? 3 : 1.6 }, marker: { size: on ? 7 : 5 }, hovertemplate: "%{x} px: %{y:.4f}<extra>" + r.estimator + "</extra>" }; });
      Plotly.react("a-curve", tr, { margin: { l: 50, r: 12, t: 26, b: 36 }, font: FONT, paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
        xaxis: { title: { text: "warp (px)", standoff: 4, font: { size: 12, color: C.ink3 } }, tickvals: PAPER, gridcolor: C.line, zeroline: false, fixedrange: true },
        yaxis: { title: { text: "ATE", standoff: 6, font: { size: 12, color: C.ink3 } }, gridcolor: C.line, zeroline: false, nticks: 4, rangemode: "tozero", fixedrange: true },
        shapes: [{ type: "line", x0: amp, x1: amp, yref: "paper", y0: 0, y1: 1, line: { color: C.ink3, dash: "dot", width: 1 } },
                 { type: "line", xref: "paper", x0: 0, x1: 1, y0: UNI.v, y1: UNI.v, line: { color: C.ink3, dash: "dash", width: 1.2 } }],
        annotations: [{ xref: "paper", x: 0.012, y: UNI.v, xanchor: "left", yanchor: "bottom", text: `Uni3C ${fmt(UNI.v)}`, showarrow: false, font: { size: 11, color: C.ink3 } }],
        legend: { orientation: "h", x: 0, y: 1.19, font: { size: 11 }, itemwidth: 30 }, hoverlabel: { font: { family: FONT.family, size: 12 } } }, PCFG);
    }
    const REG = [{ k: "whole", label: "Whole frame", tag: "" }, { k: "half", label: "Half of the frame", tag: "_area0.5" }, { k: "quarter", label: "A quarter of the frame", tag: "_area0.25" }];
    const st = { i: 0, amp: AMPS.indexOf(4), grid: true, reg: "whole", est: "VGGT" };
    const thumbs = $("#a-thumbs");
    WW.warp.forEach((w, i) => {
      const t = el("div", "thumb" + (i === 0 ? " on" : ""), `<img src="media/warp/${w.id}_a0.jpg" alt="${w.id}">`);
      t.onclick = () => { st.i = i; thumbs.querySelectorAll(".thumb").forEach((x, j) => x.classList.toggle("on", j === i)); render(); };
      thumbs.appendChild(t);
    });
    function chips(box, items, key) {
      box.innerHTML = "";
      items.forEach(it => { const b = el("button", "chip" + (it.k === st[key] ? " on" : ""), it.label); b.onclick = () => { st[key] = it.k; chips(box, items, key); render(); }; box.appendChild(b); });
    }
    chips($("#a-region"), REG, "reg");
    const cells = $("#a-est"), cellOf = {};
    cells.appendChild(el("span", "cells-label", "ATE"));
    EST.forEach(n => {
      const b = el("button", "cell" + (n === st.est ? " on" : ""), `<span class="n">${n}</span><b></b>`);
      b.onclick = () => { st.est = n; EST.forEach(k => cellOf[k].classList.toggle("on", k === n)); render(); };
      cells.appendChild(b); cellOf[n] = b;
    });
    $("#a-amp").oninput = e => { st.amp = +e.target.value; render(); };
    $("#a-grid").onclick = e => { st.grid = !st.grid; e.target.classList.toggle("on", st.grid); render(true); };
    const v = $("#a-video"), clean = p => p.filter(q => q), live = livePath($("#a-plot"), v);
    function render(onlyVideo) {
      const w = WW.warp[st.i], amp = AMPS[st.amp], reg = REG.find(r => r.k === st.reg);
      const tag = amp === 0 ? "a0" : `a${amp}_t32${reg.tag}`;
      const name = `media/warp/${w.id}_${tag}${st.grid ? "_grid" : ""}`;
      setVideo(v, name + ".mp4", name + ".jpg");
      $("#a-tag").textContent = amp === 0 ? "Real video" : `Warped by ${amp} px` + (st.reg === "whole" ? "" : ` · only inside the circle (${st.reg === "half" ? "1/2" : "1/4"} of the frame)`);
      $("#a-tag").classList.toggle("real", amp === 0); $("#a-tag").classList.toggle("warped", amp > 0);
      if (onlyVideo) return;
      const lvOf = e => !e ? undefined : amp === 0 ? e.base : (e.regions[st.reg] || []).find(l => l.amp === amp);
      EST.forEach(n => { const x = lvOf(w.est[n]); cellOf[n].querySelector("b").textContent = x ? fmt(x.ate) : "–"; });
      const e = w.est[st.est], lv = lvOf(e);
      if (e) live.set(clean(e.ref_path), lv ? clean(lv.path.map((q, j) => q && e.ref_path[j] ? q.map((x, d) => e.ref_path[j][d] + K * (x - e.ref_path[j][d])) : null)) : null);
      bars(e && e.base ? e.base.ate : null, lv && amp ? lv.ate : null, amp); curve(amp);
    }
    render();
  })();

  (function demoG() {
    const B = WW.blender; if (!B || !$("#demoG") || !T) return;
    const CONDS = [{ k: "ref", label: "Unchanged" }, { k: "all_wobble", label: "All furniture moves ±5 cm" }, { k: "wall_wobble10", label: "Walls move out 10 cm" },
      { k: "wall_wobble20", label: "Walls move out 20 cm" }, { k: "half_split_wide", label: "Half the furniture splits apart" }];
    const K = 2;
    const rooms = B.rooms;
    const cols = T.human4.columns, ia = cols.findIndex(c => c.startsWith("ATE")), ir = cols.findIndex(c => c.startsWith("RTE"));
    const MODELS = T.human4.models.map(m => ({ name: m.name, ate: m.values[ia], rte: m.values[ir] }));
    const st = { i: 0, c: "all_wobble", hl: true }, thumbs = $("#g-thumbs"), v = $("#g-video");
    let live = null;
    rooms.forEach((r, i) => {
      const t = el("div", "thumb" + (i === 0 ? " on" : ""), `<img src="media/blender/${r.id}_thumb.jpg" alt="${r.id}">`);
      t.onclick = () => { st.i = i; thumbs.querySelectorAll(".thumb").forEach((x, j) => x.classList.toggle("on", j === i)); render(); };
      thumbs.appendChild(t);
    });
    function chipsRow() {
      const box = $("#g-conds"); box.innerHTML = "";
      CONDS.forEach(c => { const b = el("button", "chip" + (c.k === st.c ? " on" : ""), c.label); b.onclick = () => { st.c = c.k; chipsRow(); render(); }; box.appendChild(b); });
    }
    $("#g-hl").onclick = e => { st.hl = !st.hl; e.target.classList.toggle("on", st.hl); render(true); };
    function bars(div, key, x, title) {
      const items = MODELS.map(m => ({ name: m.name, v: m[key], c: C.gen }));
      items.push({ name: "This video", v: x, c: C.real, h: 1 });
      items.sort((a, b) => b.v - a.v);
      Plotly.react(div, [{ type: "bar", orientation: "h", y: items.map(i => i.name), x: items.map(i => i.v), marker: hatch(items),
        text: items.map(i => fmt(i.v)), textposition: "outside", cliponaxis: false, hoverinfo: "skip" }],
        { title: { text: title, font: { size: 12, color: C.ink3 }, x: 0, xanchor: "left", y: 0.97, yanchor: "top" }, margin: { l: 136, r: 58, t: 24, b: 2 }, font: FONT,
          paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", xaxis: { visible: false, fixedrange: true }, yaxis: { fixedrange: true, ticksuffix: "  " }, bargap: 0.3 }, PCFG);
    }
    function render(onlyVideo) {
      const r = rooms[st.i], name = `media/blender/${r.id}_${st.c}${st.hl && st.c !== "ref" ? "_hl" : ""}`;
      setVideo(v, name + ".mp4", name + ".jpg");
      $("#g-tag").textContent = CONDS.find(c => c.k === st.c).label; $("#g-tag").classList.toggle("real", st.c === "ref"); $("#g-tag").classList.toggle("warped", st.c !== "ref");
      if (onlyVideo) return;
      const c = r.conds[st.c], ref = r.ref_path; if (!live) live = livePath($("#g-plot"), v);
      bars("g-ate", "ate", c ? c.ate : 0, "ATE"); bars("g-rte", "rte", c ? c.rte : 0, "RTE");
      live.set(ref, c ? c.path.map((q, j) => q.map((x, d) => ref[j][d] + K * (x - ref[j][d]))) : null);
    }
    chipsRow(); render();
  })();

  (function ateBars() {
    if (!T) return;
    const col = T.human4.columns.findIndex(c => c.startsWith("ATE"));
    const vg = T.warp.ate.find(r => r.estimator === "VGGT").ate;
    const items = T.human4.models.map(m => ({ name: m.name, v: m.values[col], c: C.gen }));
    items.push({ name: "Real video, frames warped by 8 px", v: T.warp32["8"], c: C.real, h: 1 }, { name: "Real video", v: vg["0"], c: C.real });
    items.sort((a, b) => a.v - b.v);
    Plotly.react("b-ate", [{ type: "bar", orientation: "h", y: items.map(i => i.name), x: items.map(i => i.v), marker: hatch(items),
      text: items.map(i => fmt(i.v)), textposition: "outside", cliponaxis: false, hovertemplate: "%{y}: %{x:.4f}<extra></extra>" }],
      { margin: { l: 230, r: 60, t: 10, b: 40 }, font: FONT, paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
        xaxis: { title: "ATE (lower is better)", gridcolor: C.line }, yaxis: { automargin: true } }, PCFG);
  })();

  (function demoB() {
    if (!T) return;
    const S = [0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4];
    const SC = [{ id: "sample_12", label: "Exhibition hall" }, { id: "sample_42", label: "Patio" }];
    const st = { sc: 0, i: 4 };
    const box = $("#b-scenes");
    SC.forEach((s, i) => { const b = el("button", "chip" + (i === 0 ? " on" : ""), s.label); b.onclick = () => { st.sc = i; box.querySelectorAll(".chip").forEach((x, j) => x.classList.toggle("on", j === i)); render(); }; box.appendChild(b); });
    $("#b-s").oninput = e => { st.i = +e.target.value; render(); };
    const rows = T.travel.rows;
    const better = r => { const down = r.metric.includes("↓"); return S.map(s => s === 1.0 ? 0 : (down ? -1 : 1) * r.change[String(s)]); };
    const gray = ["#c7cace", "#b4b8be", "#a2a6ad", "#8f949b", "#7d828a", "#6b7078"];
    function render() {
      const s = S[st.i], id = SC[st.sc].id;
      setVideo($("#b-video"), `media/travel/${id}_x${s.toFixed(1)}.mp4`, `media/travel/${id}_x${s.toFixed(1)}.jpg`);
      $("#b-tag").textContent = `${s}× travel`;
      let g = 0;
      const tr = rows.map(r => {
        const ours = /ours/.test(r.metric);
        return { x: S, y: better(r), name: r.metric.replace(" (ours)", " · ours"), type: "scatter", mode: "lines+markers",
          line: { color: ours ? C.ours : gray[g++], width: ours ? 3.5 : 1.6 }, marker: { size: ours ? 7 : 5 } };
      });
      Plotly.react("b-plot", tr, { margin: { l: 56, r: 10, t: 10, b: 44 }, font: FONT, paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
        xaxis: { title: "camera travel s (× original)", tickvals: S, gridcolor: C.line }, yaxis: { title: "change toward better (%)", zeroline: true, zerolinecolor: "#c9ccd1", gridcolor: C.line },
        shapes: [{ type: "line", x0: s, x1: s, yref: "paper", y0: 0, y1: 1, line: { color: C.red, width: 1.5 } }], legend: { font: { size: 11 } } }, PCFG);
    }
    render();
  })();

  (function demoD() {
    if (!T) return;
    const st = { col: 6, n: 4 };
    const tab = () => (st.n === 4 ? T.human4 : T.human5);
    const cols = T.human4.columns;
    const mbox = $("#d-metrics");
    cols.slice(0, 11).forEach((c, i) => {
      const b = el("button", "chip" + (i >= 6 ? " ours" : "") + (i === st.col ? " on" : ""), c);
      b.onclick = () => { st.col = i; mbox.querySelectorAll(".chip").forEach((x, j) => x.classList.toggle("on", j === i)); render(); };
      mbox.appendChild(b);
    });
    const nbox = $("#d-n");
    [4, 5].forEach(n => { const b = el("button", "chip" + (n === 4 ? " on" : ""), `${n} models`); b.onclick = () => { st.n = n; nbox.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === b)); render(); }; nbox.appendChild(b); });
    function slope(models, col) {
      const H = 48 * models.length + 40, W = 460, xl = 150, xr = 310;
      const byH = [...models].sort((a, b) => a.ranks[11] - b.ranks[11]), byM = [...models].sort((a, b) => a.ranks[col] - b.ranks[col]);
      const y = k => 40 + k * 48;
      let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;font-family:Inter,sans-serif">`;
      s += `<text x="${xl}" y="18" text-anchor="end" font-size="12" fill="${C.ink3}">HUMANS</text><text x="${xr}" y="18" font-size="12" fill="${C.ink3}">${cols[col].toUpperCase()}</text>`;
      byH.forEach((m, k) => {
        const k2 = byM.indexOf(m), same = k === k2;
        s += `<line x1="${xl + 8}" y1="${y(k)}" x2="${xr - 8}" y2="${y(k2)}" stroke="${same ? (col >= 6 ? C.ours : C.ink2) : C.red}" stroke-width="${same ? 2.5 : 2}" opacity="${same ? 0.9 : 0.85}"/>`;
        s += `<text x="${xl}" y="${y(k) + 4}" text-anchor="end" font-size="13.5" fill="${C.ink}">${k + 1}. ${m.name}</text>`;
      });
      byM.forEach((m, k) => { s += `<text x="${xr}" y="${y(k) + 4}" font-size="13.5" fill="${C.ink}">${k + 1}. ${m.name}</text>`; });
      return s + "</svg>";
    }
    function render() {
      const t = tab(), col = st.col, ms = t.models;
      $("#d-slope").innerHTML = slope(ms, col);
      const rho = t.rho[0].values[col];
      const match = ms.every(m => m.ranks[col] === m.ranks[11]);
      $("#d-readout").innerHTML = `Rank correlation with humans (model level): <b style="color:${match ? C.ours : C.red}">ρ = ${rho.toFixed(1)}</b>`;
      const order = [...ms].sort((a, b) => a.ranks[col] - b.ranks[col]);
      Plotly.react("d-bars", [{ type: "bar", x: order.map(m => m.name), y: order.map(m => m.values[col]), text: order.map(m => String(m.values[col])),
        textposition: "outside", cliponaxis: false, marker: { color: col >= 6 ? C.ours : "#9aa0a6" }, hovertemplate: "%{x}: %{y}<extra></extra>" }],
        { margin: { l: 50, r: 10, t: 20, b: 70 }, font: FONT, paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
          yaxis: { title: cols[col], gridcolor: C.line }, xaxis: { tickangle: -20 } }, PCFG);
    }
    render();
  })();

  (function demoH() {
    const F = WW.rl && WW.rl.follow, thumbs = $("#h-thumbs"), v = $("#h-video"); if (!F || !v) return;
    const MEAS = { e: { title: "Scene-aligned error <i>e</i>", f: x => fmt(x) }, rot: { title: "Orientation error", f: x => x.toFixed(1) + "°" } };
    const box = $("#h-bars"), plots = {};
    Object.keys(MEAS).forEach(k => { plots[k] = el("div", "plot"); box.appendChild(plots[k]); });
    function render(i) {
      const s = F[i]; setVideo(v, `media/camfollow/${s.id}.mp4`, `media/camfollow/${s.id}.jpg`);
      Object.keys(MEAS).forEach(k => {
        const items = s.models.map(m => ({ name: m.name === "Baseline" ? "Baseline (SolarWM)" : m.name, v: m[k], c: m.name === "Ours" ? C.ours : C.gen })).sort((a, b) => b.v - a.v);
        Plotly.react(plots[k], [{ type: "bar", orientation: "h", y: items.map(x => x.name), x: items.map(x => x.v), marker: { color: items.map(x => x.c) },
          text: items.map(x => MEAS[k].f(x.v)), textposition: "outside", cliponaxis: false, hoverinfo: "skip" }],
          { title: { text: MEAS[k].title, font: { size: 12, color: C.ink3 }, x: 0, xanchor: "left", y: 0.97, yanchor: "top" }, margin: { l: 150, r: 58, t: 24, b: 2 }, font: FONT,
            paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", xaxis: { visible: false, fixedrange: true }, yaxis: { fixedrange: true, ticksuffix: "  " }, bargap: 0.3 }, PCFG);
      });
    }
    F.forEach((s, i) => { const t = el("div", "thumb" + (i === 0 ? " on" : ""), `<img src="media/camfollow/${s.id}_thumb.jpg" alt="${s.id}">`);
      t.onclick = () => { thumbs.querySelectorAll(".thumb").forEach((x, j) => x.classList.toggle("on", j === i)); render(i); }; thumbs.appendChild(t); });
    render(0);
  })();

  (function demoF() {
    if (!WW.rl || !T) return;
    const thumbs = $("#f-thumbs"), bv = $("#f-before"), av = $("#f-after");
    const TITLES = { sample_08: "(a) Consistent Completion of Partially Visible Objects", sample_37: "(b) Rigidity under Viewpoint Change",
                     sample_36: "(c) Persistent Material and Texture", sample_32: "(d) Fine Details without Spurious Objects" };
    function render(i) {
      const s = WW.rl.scenes[i];
      setVideo(bv, `media/rl/${s.id}_before.mp4`, `media/rl/${s.id}_before.jpg`); setVideo(av, `media/rl/${s.id}_after.mp4`, `media/rl/${s.id}_after.jpg`);
      $("#f-readout").innerHTML = (TITLES[s.id] ? `<b>${TITLES[s.id]}</b> &nbsp; ` : "")
        + `F@0.5% in this scene: ${fmt(s.before, 3)} <span style="color:${C.ink3}">→</span> <b class="red">${fmt(s.after, 3)}</b>`;
    }
    WW.rl.scenes.forEach((s, i) => {
      const t = el("div", "thumb" + (i === 0 ? " on" : ""), `<img src="media/rl/${s.id}_thumb.jpg" alt="${s.id}">`);
      t.onclick = () => { thumbs.querySelectorAll(".thumb").forEach((x, j) => x.classList.toggle("on", j === i)); render(i); };
      thumbs.appendChild(t);
    });
    syncGroup([bv, av]);
    const box = $("#f-compare"), bar = $("#f-bar");
    const move = x => { const r = box.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (x - r.left) / r.width)) * 100;
      av.style.clipPath = `inset(0 0 0 ${p}%)`; bar.style.left = p + "%"; };
    let drag = false;
    box.addEventListener("pointerdown", e => { drag = true; box.setPointerCapture(e.pointerId); move(e.clientX); });
    box.addEventListener("pointermove", e => { if (drag) move(e.clientX); });
    box.addEventListener("pointerup", () => { drag = false; });
    render(0);
    const cols = T.rl.columns, rows = T.rl.rows, up = cols.map(c => c.includes("↑")), mx = Math.max(...rows.flatMap(r => r.change.map(Math.abs)));
    $("#f-score").innerHTML = `<table class="scoretab"><thead><tr><th>Reward on</th>${cols.map(c => `<th>${c.replace(/([↑↓])/, ' <i>$1</i>')}</th>`).join("")}</tr></thead><tbody>`
      + rows.map((r, i) => `<tr class="${i === 0 ? "top" : ""}"><th>${r.reward}</th>` + r.change.map((v, j) => { const good = up[j] ? v > 0 : v < 0, a = (0.10 + 0.55 * Math.abs(v) / mx).toFixed(2);
          return `<td style="background:${good ? `rgba(92,168,230,${a})` : `rgba(224,70,58,${a})`}"><b>${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%</b></td>`; }).join("") + "</tr>").join("")
      + "</tbody></table>";
  })();
})();

document.querySelectorAll('input[type=range]').forEach(el => { const f = () => el.style.setProperty("--p", ((el.value - el.min) / (el.max - el.min) * 100) + "%"); el.addEventListener("input", f); f(); });
