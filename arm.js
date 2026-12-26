/* Robotic arm in 3D: moves by inverse kinematics, comes apart as it scrolls into place */
window.startArm = function (box) {
  const T = window.THREE, { geo, look, studio } = window.KIT, cv = box.querySelector('canvas'), ov = box.querySelector('.ov'), lab = box.querySelector('.labels'), btn = [...box.querySelectorAll('.sg button')], NS = 'http://www.w3.org/2000/svg';
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  gl.outputColorSpace = T.SRGBColorSpace; gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene, cam = new T.PerspectiveCamera(24, 1, 1, 100), U = .01; scene.environment = studio(gl);
  const key = new T.DirectionalLight(0xfff2de, 2.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(key, key.target);
  const rim = new T.DirectionalLight(0xffd9a0, 1.4); rim.position.set(-6, 4, -7); scene.add(rim);
  const G = Object.fromEntries(window.ARM.map(p => [p.n, geo(p)])), M = {}, line = new T.LineBasicMaterial({ color: 0x17161a, transparent: true, opacity: .55 });
  for (const k in look) { const [c, r, m] = look[k]; M[k] = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }) }
  const root = new T.Group; root.scale.setScalar(U); scene.add(root);
  // joint positions measured from the pivot bores in the CAD parts, in mm
  const D1 = 167, L1 = 190, L2 = 112, L3 = 255, moves = [], V = (...a) => new T.Vector3(...a);
  // every part has an assembled and an exploded position in its parent's frame
  const add = (par, a, b) => { const g = new T.Group; par.add(g); moves.push([g, V(...a), V(...b)]); return g };
  const mesh = (n, c, g) => { const m = new T.Mesh(G[n][0], M[c]), l = new T.LineSegments(G[n][1], line); m.castShadow = m.receiveShadow = true; g.add(m); if (n !== 'ball') g.add(l); return g };
  const servo = (par, a, b, x, y) => { const g = add(par, a, b), r = mesh('servo', 'd', new T.Group), X = V(...x), Y = V(...y); r.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); g.add(r); return g };
  mesh('base', 'w', root); mesh('stepper', 'd', add(root, [0, 22, 0], [0, 104, 0])); mesh('plate', 'w', add(root, [0, 86, 0], [0, 182, 0]));
  const yaw = new T.Group; root.add(yaw); const balls = add(yaw, [0, 96, 0], [0, 226, 0]);
  for (let i = 0; i < 24; i++) { const m = new T.Mesh(G.ball[0], M.b), a = i * Math.PI / 12; m.position.set(60 * Math.cos(a), 0, 60 * Math.sin(a)); m.castShadow = true; balls.add(m) }
  const turn = mesh('turn', 'w', add(yaw, [0, 97, 0], [0, 262, 0])); servo(turn, [0, 70, 73], [0, 70, 155], [0, -1, 0], [0, 0, -1]);
  const sh = new T.Group; sh.position.y = 70; turn.add(sh);
  const upper = mesh('upper', 'w', add(sh, [0, 0, 0], [118, 0, 0])); servo(upper, [L1, 0, 72], [L1, 0, 155], [-1, 0, 0], [0, 0, -1]);
  const elO = add(upper, [L1, 0, 0], [L1 + 92, 0, 0]), el = new T.Group; elO.add(el); mesh('fore', 'h', el);
  const wrO = add(el, [L2, 0, 0], [L2 + 66, 0, 0]), wr = new T.Group; wrO.add(wr); mesh('wrist', 'w', wr); servo(wr, [0, 0, 66], [0, 0, 148], [1, 0, 0], [0, 0, -1]); servo(wr, [52, 13, 0], [128, 13, 0], [0, -1, 0], [1, 0, 0]);
  const grip = mesh('grip', 'h', add(wr, [95, 0, 0], [198, 0, 0])); servo(grip, [30, -48, 0], [30, -100, 0], [-1, 0, 0], [0, 1, 0]); mesh('pinion', 'a', add(grip, [30, -4, 0], [30, 52, 0]));
  const jaws = [['jawA', 1], ['jawB', -1]].map(([n, s]) => { const g = new T.Group; mesh(n, 'a', g); add(grip, [68, -4, -15 * s], [130, -4, -15 * s]).add(g); return [g, s] });

  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // assembly axes
  const axM = new T.LineDashedMaterial({ color: 0xf4c47c, dashSize: 9, gapSize: 5, transparent: true }), ax = new T.Group; root.add(ax); const Y = 332;
  for (const [a, b] of [[[0, 60, 0], [0, 262, 0]], [[30, Y, 0], [806, Y, 0]], [[0, Y, 36], [0, Y, 112]], [[308, Y, 40], [308, Y, 112]], [[578, Y, 34], [578, Y, 105]], [[806, Y - 56, 0], [806, Y + 52, 0]]]) { const l = new T.Line(new T.BufferGeometry().setFromPoints([V(...a), V(...b)]), axM); l.computeLineDistances(); ax.add(l) }

  const names = [['Vented base', [40, 45, 60], 1], ['Stepper motor', [18, 130, 20], 1], ['Ball bearing', [58, 228, 20], 1], ['Turntable', [-20, 372, 38], -1], ['Upper arm', [215, 356, 40], -1], ['MG996R servos', [330, 330, 190], 1], ['Forearm', [450, 350, 20], -1], ['Wrist', [640, 350, 34], -1], ['Geared gripper', [960, 340, 20], -1]].map(([t, p, dir]) => { const el = document.createElement('span'), ln = document.createElementNS(NS, 'path'); el.textContent = t; ln.setAttribute('class', 'ld'); lab.append(el); ov.append(ln); return { p, dir, el, ln } });
  const mix = (a, b, t) => a + (b - a) * t, ss = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }, v3 = V(); let W = 1, H = 1;
  const px = p => { v3.set(...p).multiplyScalar(U).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H] };
  const size = () => { const b = cv.getBoundingClientRect(); if (!b.width || !b.height) return; W = b.width; H = b.height; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); ov.setAttribute('viewBox', `0 0 ${W} ${H}`); names.forEach(n => n.w = 0) }; new ResizeObserver(size).observe(box); size();

  // inverse kinematics model drawn over the arm: links, joint angles, reach limit and live numbers
  const ik = document.createElementNS(NS, 'g'), pan = document.createElement('div'); ov.prepend(ik); pan.className = 'ik'; pan.setAttribute('aria-hidden', 'true');
  pan.innerHTML = `<h4>Inverse kinematics</h4><p class="tg">Target <b></b></p><ul>${[['θ1', 'Base', '#f4b65a'], ['θ2', 'Shoulder', '#6ea2ff'], ['θ3', 'Elbow', '#4fd0ba'], ['θ4', 'Wrist', '#b7a4ff']].map(([a, n, c]) => `<li><i style="background:${c}"></i>${a}<span>${n}</span><b></b></li>`).join('')}</ul><div class="eq"><p>r = √(x² + y²) − L3, &nbsp;h = z − d1</p><p>θ1 = atan2(y, x)</p><p>cos θ3 = (r² + h² − L1² − L2²) / 2 L1 L2</p><p>θ2 = atan2(h, r) − atan2(L2 sin θ3, L1 + L2 cos θ3)</p><p>θ4 = −(θ2 + θ3), so the gripper stays level</p></div><p class="dm">d1 ${D1}, L1 ${L1}, L2 ${L2}, L3 ${L3} mm</p>`; box.append(pan);
  const num = [...pan.querySelectorAll('li b')], tgt = pan.querySelector('.tg b'), deg = a => (a * 180 / Math.PI).toFixed(0).replace('-', '−') + '°', wp = V();
  const scr = (o, x, y, z) => { o.localToWorld(wp.set(x, y, z)); const [X, Y] = px([wp.x / U, wp.y / U, wp.z / U]); return [X.toFixed(1), Y.toFixed(1)] };
  function model(q1, q2, f) {
    ik.style.opacity = pan.style.opacity = f; if (f <= 0) { ik.innerHTML = ''; return } scene.updateMatrixWorld(true); const u = Math.max(.62, Math.min(1, W / 1000));
    const P = [scr(yaw, 0, 0, 0), scr(sh, 0, 0, 0), scr(el, 0, 0, 0), scr(wr, 0, 0, 0), scr(wr, L3, 0, 0)], C = ['#f4b65a', '#6ea2ff', '#4fd0ba', '#b7a4ff', '#fff'], e2 = [L1 * Math.cos(q1), L1 * Math.sin(q1)], w2 = [e2[0] + L2 * Math.cos(q1 + q2), e2[1] + L2 * Math.sin(q1 + q2)], hy = D1;
    const arc = (cx, cy, r, a, b, flat) => { const n = 28, o = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; o.push(flat ? scr(root, r * Math.cos(t), 2, -r * Math.sin(t)).join() : scr(yaw, cx + r * Math.cos(t), hy + cy + r * Math.sin(t), 0).join()) } return 'M' + o.join('L') };
    const lbl = (cx, cy, r, t, s, c) => { const [x, y] = scr(yaw, cx + r * Math.cos(t), hy + cy + r * Math.sin(t), 0); return `<text x="${x}" y="${+y + 5}" fill="${c}">${s}</text>` }, dash = (a, b) => `<path class="kd" d="M${a.join()}L${b.join()}"/>`, x2 = [e2[0] + 78 * Math.cos(q1), e2[1] + 78 * Math.sin(q1)];
    ik.innerHTML = `${W > 800 ? `<path class="kr" d="${arc(0, 0, L1 + L2, -.45, 1.75)}"/>` : ''}${dash(P[0], scr(root, 150, 2, 0))}${dash(P[0], scr(yaw, 150, 2, 0))}${dash(P[1], scr(yaw, 105, hy, 0))}${dash(P[2], scr(yaw, x2[0], hy + x2[1], 0))}<path class="ka" stroke="${C[0]}" d="${arc(0, 0, 118, 0, yaw.rotation.y, 1)}"/><path class="ka" stroke="${C[1]}" d="${arc(0, 0, 72, 0, q1)}"/><path class="ka" stroke="${C[2]}" d="${arc(e2[0], e2[1], 52, q1, q1 + q2)}"/><path class="ka" stroke="${C[3]}" d="${arc(w2[0], w2[1], 44, q1 + q2, 0)}"/>`
      + C.slice(0, 4).map((c, i) => `<path d="M${P[i].join()}L${P[i + 1].join()}" stroke="${c}" stroke-width="${5 * u}" stroke-linecap="round"/>`).join('') + P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${(i === 4 ? 6 : 8.5) * u}" fill="${C[Math.min(i, 4)]}" stroke="#1f1e20" stroke-width="2"/>`).join('') + `<circle cx="${P[4][0]}" cy="${P[4][1]}" r="${14 * u}" class="kt"/>`
      + (([x, y]) => `<text x="${x}" y="${+y + 5}" fill="${C[0]}">θ1</text>`)(scr(yaw, 172, 2, 0)) + lbl(0, 0, 100, q1 / 2, 'θ2', C[1]) + lbl(e2[0], e2[1], 80, q1 + q2 / 2, 'θ3', C[2]) + lbl(w2[0], w2[1], 70, (q1 + q2) / 2, 'θ4', C[3]);
    wr.localToWorld(wp.set(L3, 0, 0)); tgt.textContent = [wp.x, -wp.z, wp.y].map((v, i) => 'xyz'[i] + ' ' + String(Math.round(v / U)).replace('-', '−')).join('   ') + ' mm'; [yaw.rotation.y, q1, q2, -(q1 + q2)].forEach((a, i) => num[i].textContent = deg(a));
  }

  let pick = null, e = 0, clock = 0, last = 0, spin = 0, tilt = 0, vy = 0, drag = null, at = [195, 0], seen = false, first = true, dist = 0; const ray = new T.Raycaster, plane = new T.Plane, hit = V();
  btn.forEach(b => b.onclick = () => { pick = +b.dataset.e; mark() }); const key2 = box.querySelector('.lg2'); if (key2) window.KIT.legend(key2, ['w', 'd', 'a', 'b'], { a: 'Geared gripper', b: 'Ball bearing' }, k => { for (const n in M) { const off = k && (n === 'h' ? 'w' : n) !== k; if (M[n].transparent !== !!off) { M[n].transparent = !!off; M[n].needsUpdate = true } M[n].opacity = off ? .1 : 1; M[n].depthWrite = !off } line.opacity = k ? .12 : .55 }); const mark = () => btn.forEach(b => b.setAttribute('aria-pressed', String((pick ?? Math.round(e)) === +b.dataset.e)));
  // grab the fingertip to set the target; it stays where it is left. The gripper has its own button
  let tip = null, held = null, shut = null, jaw = .2; const OPEN = .3, CLOSED = -.455, hint = document.createElement('span'), gr = document.createElement('div');
  hint.className = 'stip'; hint.textContent = 'Drag the gripper to move it'; lab.append(hint); gr.className = 'grab'; gr.innerHTML = '<button type="button">Close gripper</button>'; box.append(gr);
  gr.firstChild.onclick = () => { shut = !shut; gr.firstChild.textContent = shut ? 'Open gripper' : 'Close gripper' };
  const tipAt = () => wr.localToWorld(V(L3, 0, 0)).divideScalar(U), near = ev => { if (e > .1) return false; const b = cv.getBoundingClientRect(), [x, y] = px(tipAt().toArray()); return Math.hypot(ev.clientX - b.left - x, ev.clientY - b.top - y) < (ev.pointerType === 'mouse' ? 64 : 76) };
  const cast = (ev, at) => { const b = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((ev.clientX - b.left) / b.width * 2 - 1, 1 - (ev.clientY - b.top) / b.height * 2), cam); plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(V()), at.clone().multiplyScalar(U)); return ray.ray.intersectPlane(plane, hit) ? hit.clone().divideScalar(U) : null };
  cv.addEventListener('pointerdown', ev => { if (!near(ev)) return; const p = tipAt(), h = cast(ev, p); if (!h) return; held = { off: p.clone().sub(h), at: p }; tip = p; cv.setPointerCapture(ev.pointerId); cv.style.cursor = 'grabbing'; ev.preventDefault(); ev.stopImmediatePropagation(); cv.focus({ preventScroll: true }) });
  cv.addEventListener('pointermove', ev => { if (!held) { if (!drag) cv.style.cursor = near(ev) ? 'grab' : ''; return } ev.stopImmediatePropagation(); const h = cast(ev, held.at); if (h) tip = h.add(held.off) });
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { if (held) { held = null; tip = tipAt(); cv.style.cursor = '' } });
  cv.addEventListener('touchstart', ev => { const t = ev.touches[0]; if (near({ clientX: t.clientX, clientY: t.clientY, pointerType: 'touch' })) ev.preventDefault() }, { passive: false });
  cv.tabIndex = 0; cv.setAttribute('aria-label', 'Interactive 3D model of the robotic arm. Arrow keys move the gripper.');
  cv.addEventListener('keydown', ev => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[ev.key]; if (!d || e > .1) return; ev.preventDefault(); const p = tipAt(), r = Math.hypot(p.x, p.z), k = (r + d[0]) / r; tip = V(p.x * k, p.y + d[1], p.z * k) });
  cv.addEventListener('pointerdown', ev => { drag = [ev.clientX, ev.clientY]; cv.setPointerCapture(ev.pointerId) });
  cv.addEventListener('pointermove', ev => { if (drag) { vy = (ev.clientX - drag[0]) * .35; spin += vy; tilt = Math.max(-14, Math.min(40, tilt + (ev.clientY - drag[1]) * .15)); drag = [ev.clientX, ev.clientY] } });
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => drag = null); 

  function draw(dt, now) {
    const ease = r => first ? 1 : 1 - Math.exp(-dt * r), k = 1 - e;
    for (const [g, a, b] of moves) g.position.lerpVectors(a, b, e);
    let t = calm ? [185, -20] : [205 + 42 * Math.cos(clock * .9), 12 + 62 * Math.sin(clock * .9)], quick = held ? 22 : 6;
    if (tip) t = [Math.hypot(tip.x, tip.z) - L3, tip.y - D1];
    t[0] = Math.max(t[1] < -20 ? 150 : 110, Math.min(285, t[0])); t[1] = Math.max(-105, Math.min(190, t[1])); { const r = Math.hypot(...t), c = Math.max(140, Math.min(292, r)) / r; t = [t[0] * c, t[1] * c] }
    at = [mix(at[0], t[0], ease(quick)), mix(at[1], t[1], ease(quick))]; const r2 = at[0] ** 2 + at[1] ** 2, q2 = -Math.acos(Math.max(-1, Math.min(1, (r2 - L1 * L1 - L2 * L2) / 2 / L1 / L2))), q1 = Math.atan2(at[1], at[0]) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
    sh.rotation.z = q1 * k; el.rotation.z = q2 * k; wr.rotation.z = -(q1 + q2) * k; const ty = tip ? Math.max(-2.6, Math.min(2.6, Math.atan2(-tip.z, tip.x))) : calm ? 0 : .32 * Math.sin(clock * .45); yaw.rotation.y = mix(yaw.rotation.y, ty * k, ease(held ? 22 : 4)); if (e > .98) yaw.rotation.y = 0;
    jaw = mix(jaw, shut === null ? (calm || tip ? OPEN : .2 + .16 * Math.sin(clock * 1.8)) : shut ? CLOSED : OPEN, ease(5)); jaws.forEach(([g, s]) => g.rotation.y = s * jaw * k);
    ax.visible = e > .5; axM.opacity = Math.max(0, e - .5) * 1.8; floor.material.opacity = .4 * (1 - e * .45);
    if (!drag) { spin += vy; vy *= .92; if (e > .4) spin *= .985; tilt *= .98 }
    const az = (mix(-30, -25, e) - spin) * Math.PI / 180, elv = (mix(17, 21, e) + tilt) * Math.PI / 180, th = Math.tan(cam.fov * Math.PI / 360) * 2, c = [mix(W > 800 ? 2.55 : 1.7, 4.35, e), mix(W < 520 ? 2.1 : 1.35, 1.95, e) + (W < 520 ? e * 1.5 : 0), 0], d = Math.max(mix(4.6, 5.4, e) / th / .8, mix(6.4, 11.4, e) / th / cam.aspect / .92); dist = first ? d : mix(dist, d, ease(14));
    cam.position.set(c[0] + Math.sin(az) * Math.cos(elv) * dist, c[1] + Math.sin(elv) * dist, Math.cos(az) * Math.cos(elv) * dist); cam.lookAt(...c); cam.updateMatrixWorld(); key.target.position.set(...c); key.position.set(c[0] - 5, 11, 7); gl.render(scene, cam); model(q1, q2, Math.max(0, 1 - e * 4)); gr.style.opacity = Math.max(0, 1 - e * 4); gr.style.visibility = e > .25 ? 'hidden' : ''; { const [x, y] = px(tipAt().toArray()); hint.w = hint.w || hint.offsetWidth; hint.style.opacity = tip ? 0 : Math.max(0, 1 - e * 6); hint.style.transform = `translate(${Math.max(8, Math.min(W - hint.w - 8, x - hint.w / 2))}px,${y + 34}px)` }
    const f = Math.max(0, (e - .75) * 4) * (Math.abs(spin) < 40 ? 1 : 0), small = W < 800; for (const n of names) if (small && n.el.textContent.startsWith('MG')) { n.el.style.opacity = n.ln.style.opacity = 0; n.off = 1 } else { n.off = 0; n.el.style.opacity = n.ln.style.opacity = f; if (!f) continue; n.w = n.w || n.el.offsetWidth; n.s = px(n.p); n.X = Math.max(n.w / 2 + 6, Math.min(W - n.w / 2 - 6, n.s[0] + (n.p[1] < 260 ? n.w * .5 + (small ? 26 : 70) : 0))); n.Y = n.p[1] < 260 ? n.s[1] + 6 : n.s[1] + n.dir * H * .12 }
    if (f) { const low = names.filter(n => n.p[1] < 260).sort((a, b) => a.Y - b.Y); low.forEach((n, i) => { if (i) n.Y = Math.max(n.Y, low[i - 1].Y + 32) }); for (const g of [-1, 1]) { const r = names.filter(n => n.dir === g && !low.includes(n)).sort((a, b) => a.X - b.X); r.forEach((n, i) => { for (let z = 0, again = true; again && z < 8; z++) { again = false; for (let b = 0; b < i; b++) if (Math.abs(n.X - r[b].X) < (n.w + r[b].w) / 2 + 6 && Math.abs(n.Y - r[b].Y) < 30) { n.Y = r[b].Y + g * 32; again = true } } }) } for (const n of names) if (!n.off) { n.el.style.transform = `translate(${n.X - n.w / 2}px,${n.Y - 15}px)`; n.ln.setAttribute('d', `M${n.s[0]} ${n.s[1]}L${n.X} ${n.Y}`) } }
  }
  let lastMark = -1;
  function frame(now) { requestAnimationFrame(frame); if (!seen) { last = now; return } const dt = Math.min(.05, (now - last) / 1e3 || .016); last = now; if (!calm) clock += dt;
    const b = box.getBoundingClientRect(), want = pick ?? ss((innerHeight * .5 - b.top) / (innerHeight * .34)); e = calm ? Math.round(want) : mix(e, want, 1 - Math.exp(-dt * 5)); if (Math.abs(e - want) < .002) e = want; const m = pick ?? Math.round(e); if (m !== lastMark) { lastMark = m; mark() } draw(dt, now); first = false; box.classList.add('live') }
  new IntersectionObserver(x => seen = x[x.length - 1].isIntersecting).observe(box);
  box.shot = (x, c) => { seen = false; first = true; e = x; clock = c || 0; spin = tilt = vy = 0; tip = held = null; pick = x; mark(); draw(0, 0); first = false; box.classList.add('live') }; // still frame, for tests
  requestAnimationFrame(frame);
};
