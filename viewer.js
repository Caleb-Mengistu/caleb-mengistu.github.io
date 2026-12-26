/* Exploding 3D model: parts carry an explode offset, labels name them.
   startModel(box, parts, opt) with opt = { cam:{az,el,h,w,c}, ex:{az,el,h,w,c}, scale, names:[text, point, side], glass:[names], tick(api, clock, e) } */
window.startModel = function (box, parts, opt) {
  const T = window.THREE, { geo, look, studio } = window.KIT, $ = s => box.querySelector(s), cv = $('canvas'), ov = $('.ov'), lab = $('.labels'), btn = [...box.querySelectorAll('.sg button')], NS = 'http://www.w3.org/2000/svg';
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }), U = opt.scale || .01, V = (...a) => new T.Vector3(...a);
  gl.outputColorSpace = T.SRGBColorSpace; gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene, cam = new T.PerspectiveCamera(24, 1, 1, 100); scene.environment = studio(gl);
  const key = new T.DirectionalLight(0xfff2de, 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); scene.add(key, key.target);
  const rim = new T.DirectionalLight(0xffd9a0, 1.3); rim.position.set(-6, 4, -7); scene.add(rim);
  const pal = look, M = {}, line = new T.LineBasicMaterial({ color: 0x17161a, transparent: true, opacity: .55 }), faint = line.clone(); faint.opacity = .12;
  for (const k in pal) { const [c, r, m] = pal[k]; M[k] = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: T.DoubleSide }) }
  const root = new T.Group; root.scale.setScalar(U); scene.add(root); const items = [], by = {};
  for (const p of parts) { const q = geo(p); for (const it of p.i || [{ e: p.e }]) { const g = new T.Group, glass = (opt.glass || []).includes(p.n), m = new T.Mesh(q[0], M[p.c]), l = new T.LineSegments(q[1], line); if (it.m) for (const o of [m, l]) { o.matrixAutoUpdate = false; o.matrix.fromArray(it.m) } g.k = p.c; g.l = l; g.m = m; m.castShadow = m.receiveShadow = true; if ((opt.plain || []).includes(p.n)) l.material = faint;
    if (glass) { m.material = M[p.c].clone(); m.material.transparent = true; g.glass = m.material } g.add(m, l); root.add(g); g.ex = V(...it.e); items.push(g); (by[p.n] = by[p.n] || []).push(g) } }
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .36 })); floor.rotation.x = -Math.PI / 2; floor.position.y = (opt.floor ?? 0) * U; floor.receiveShadow = true; if (opt.floor !== undefined) scene.add(floor);
  const names = (opt.names || []).map(([t, p, dir]) => { const el = document.createElement('span'), ln = document.createElementNS(NS, 'path'); el.textContent = t; ln.setAttribute('class', 'ld'); lab.append(el); ov.append(ln); return { p, dir, el, ln } }), box3 = new T.Box3;
  // a label point is either [x, y, z] or 'part:index', which follows that part
  const spot = p => { if (typeof p !== 'string') return p; const [n, i] = p.split(':'), g = by[n][+i || 0]; if (!g.mid) { g.m.geometry.computeBoundingBox(); g.mid = g.m.geometry.boundingBox.getCenter(V()).applyMatrix4(g.m.matrix) } return g.mid.clone().add(g.position).toArray() };
  const mix = (a, b, t) => a + (b - a) * t, ss = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }, v3 = V(); let W = 1, H = 1;
  const px = p => { v3.set(...p).multiplyScalar(U).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H] };
  const size = () => { const b = cv.getBoundingClientRect(); if (!b.width || !b.height) return; W = b.width; H = b.height; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); ov.setAttribute('viewBox', `0 0 ${W} ${H}`); names.forEach(n => n.w = 0) }; new ResizeObserver(size).observe(box); size();
  let iso = null; const key2 = $('.lg2'); if (key2) KIT.legend(key2, [...new Set(parts.map(p => p.c))].filter(k => k !== 's').sort((a, b) => Object.keys(KIT.kinds).indexOf(a) - Object.keys(KIT.kinds).indexOf(b)), opt.kinds, k => iso = k); const ghost = new T.MeshStandardMaterial({ color: 0x9a979d, transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide });
  let pick = null, e = 0, clock = 0, last = 0, spin = 0, tilt = 0, vy = 0, drag = null, seen = false, first = true, dist = 0, mk = -1, still = 0; const ctl = { value: 0, show: 0, user: false };
  const mark = () => btn.forEach(b => b.setAttribute('aria-pressed', String((pick ?? Math.round(e)) === +b.dataset.e))); btn.forEach(b => b.onclick = () => { pick = +b.dataset.e; mark() });
  const sl = $('input[type=range]'); if (sl) sl.oninput = () => ctl.value = +sl.value;
  // steering: grab the wheel and turn it, or use the slider
  const st = opt.steer, hint = st && document.createElement('span'); let grab = null;
  if (st) {
    hint.textContent = 'Drag the wheel to steer'; hint.className = 'stip'; lab.append(hint);
    const n = V(...st.axis).normalize(), mid = V(...st.centre), ex = V(1, 0, 0), ey = n.clone().cross(ex), ray = new T.Raycaster, pl = new T.Plane, hit = V(), lim = a => Math.max(-st.max, Math.min(st.max, a)), inp = document.querySelector(st.input);
    const at = ev => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2), cam); pl.setFromNormalAndCoplanarPoint(n, mid.clone().multiplyScalar(U)); if (e > .15 || !ray.ray.intersectPlane(pl, hit)) return null; hit.divideScalar(U).sub(mid); return { a: Math.atan2(hit.dot(ey), hit.dot(ex)), r: hit.length() } };
    const take = () => { if (!ctl.user) { ctl.value = ctl.show; ctl.user = true } };
    cv.addEventListener('pointerdown', ev => { const h = at(ev); if (h && h.r < st.radius && h.r > 12) { ev.preventDefault(); take(); grab = h.a; cv.setPointerCapture(ev.pointerId); cv.style.cursor = 'grabbing'; ev.stopImmediatePropagation() } });
    cv.addEventListener('pointermove', ev => { const h = at(ev); if (grab === null) { cv.style.cursor = h && h.r < st.radius ? 'pointer' : ''; return } ev.stopImmediatePropagation(); if (!h) return; let d = h.a - grab; d -= Math.round(d / 2 / Math.PI) * 2 * Math.PI; grab = h.a; ctl.value = lim(ctl.value - d) });
    for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { grab = null; cv.style.cursor = '' });
    cv.addEventListener('touchstart', ev => { const h = at(ev.touches[0]); if (h && h.r < st.radius) ev.preventDefault() }, { passive: false });
    if (inp) inp.oninput = () => { take(); ctl.value = inp.value * Math.PI / 180; if (e > .5) { pick = 0; mark() } };
  }
  cv.addEventListener('pointerdown', ev => { drag = [ev.clientX, ev.clientY]; cv.setPointerCapture(ev.pointerId) });
  cv.addEventListener('pointermove', ev => { if (!drag) return; vy = (ev.clientX - drag[0]) * .35; spin += vy; tilt = Math.max(-25, Math.min(45, tilt + (ev.clientY - drag[1]) * .2)); drag = [ev.clientX, ev.clientY] });
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => drag = null);
  function draw(dt) {
    const ease = r => first ? 1 : 1 - Math.exp(-dt * r), a = opt.cam, b = opt.ex;
    for (const g of items) { g.position.copy(g.ex).multiplyScalar(e); const off = iso && iso !== g.k; g.l.visible = !off; g.m.castShadow = !off; g.m.material = off ? ghost : g.glass || M[g.k]; if (g.glass && !off) { const o = mix(1, .3, ss(e * 1.4)); g.glass.opacity = o; g.glass.depthWrite = o > .6; g.m.castShadow = o > .6 } }
    opt.tick && opt.tick({ T, by, root, ctl, U, box }, calm ? 0 : clock, e);
    if (!drag) { spin += vy; vy *= .92; if (e > .4) spin *= .99; tilt *= .985 }
    floor.material.opacity = .36 * (1 - e);
    still = mix(still, ctl.user ? 1 : 0, first ? 1 : 1 - Math.exp(-dt * 3));
    const sway = calm ? 0 : Math.sin(clock * .35) * (opt.sway ?? 7) * (1 - e) * (1 - still), az = (mix(a.az, b.az, e) + sway - spin) * Math.PI / 180, el = (mix(a.el, b.el, e) + tilt) * Math.PI / 180, th = Math.tan(cam.fov * Math.PI / 360) * 2, c = [0, 1, 2].map(i => mix(a.c[i], b.c[i], e) * U), d = Math.max(mix(a.h, b.h, e) * U / th / .84, mix(a.w, b.w, e) * U / th / cam.aspect / .92); dist = first ? d : mix(dist, d, ease(14));
    cam.position.set(c[0] + Math.sin(az) * Math.cos(el) * dist, c[1] + Math.sin(el) * dist, c[2] + Math.cos(az) * Math.cos(el) * dist); cam.lookAt(...c); cam.updateMatrixWorld(); key.target.position.set(...c); key.position.set(cam.position.x * .45 + c[0] - 4, c[1] + 10, cam.position.z * .45 + 2); gl.render(scene, cam);
    if (st) { hint.style.opacity = ctl.user ? 0 : Math.max(0, 1 - e * 6); const [x, y] = px([st.centre[0], st.centre[1] - st.radius * .9, st.centre[2]]); hint.w = hint.w || hint.offsetWidth; hint.style.transform = `translate(${Math.max(8, Math.min(W - hint.w - 8, x - hint.w / 2))}px,${y + 14}px)` }
    const f = Math.max(0, (e - .75) * 4) * (Math.abs(spin) < 35 ? 1 : 0); names.forEach((n, i) => { n.on = f && (W > 560 || i < (opt.few || 8)); n.el.style.opacity = n.ln.style.opacity = n.on ? f : 0; if (!n.on) return; n.w = n.w || n.el.offsetWidth; n.s = px(spot(n.p)); const side = n.dir === 'l' ? -1 : n.dir === 'r' ? 1 : 0, gap = Math.min(90, W * .07); n.X = Math.max(n.w / 2 + 6, Math.min(W - n.w / 2 - 6, n.s[0] + side * (gap + n.w / 2))); n.Y = n.s[1] + (side ? 0 : n.dir * H * .12) });
    if (f) { for (const d of ['l', 'r', -1, 1]) { const r = names.filter(n => n.on && n.dir === d).sort((a, b) => typeof d === 'string' ? a.Y - b.Y : a.X - b.X); r.forEach((n, i) => { if (!i) return; if (typeof d === 'string') { n.Y = Math.max(n.Y, r[i - 1].Y + 32); return } for (let z = 0, hit = true; hit && z < 9; z++) { hit = false; for (const q of r.slice(0, i)) if (Math.abs(n.X - q.X) < (n.w + q.w) / 2 + 6 && Math.abs(n.Y - q.Y) < 28) { n.Y = q.Y + d * 30; hit = true } } }) }
      for (const n of names) if (n.on) { n.el.style.transform = `translate(${n.X - n.w / 2}px,${n.Y - 15}px)`; n.ln.setAttribute('d', `M${n.s[0]} ${n.s[1]}L${n.X} ${n.Y}`) } }
  }
  function frame(now) { requestAnimationFrame(frame); if (!seen || !cv.offsetWidth) { last = now; return } const dt = Math.min(.05, (now - last) / 1e3 || .016); last = now; if (!calm) clock += dt;
    const r = box.getBoundingClientRect(), want = pick ?? ss((innerHeight * .5 - r.top) / (innerHeight * .34)); e = calm ? Math.round(want) : mix(e, want, 1 - Math.exp(-dt * 5)); if (Math.abs(e - want) < .002) e = want; const m = pick ?? Math.round(e); if (m !== mk) { mk = m; mark() } draw(dt); first = false; box.classList.add('live') }
  new IntersectionObserver(x => seen = x[x.length - 1].isIntersecting).observe(box);
  box.shot = (x, c, v) => { seen = false; first = true; e = pick = x; clock = c || 0; spin = tilt = vy = 0; if (v !== undefined) ctl.value = v; mark(); draw(0); first = false; box.classList.add('live') }; // still frame, for tests
  requestAnimationFrame(frame);
};
