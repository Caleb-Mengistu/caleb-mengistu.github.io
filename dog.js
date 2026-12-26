/* Little Brother in 3D. Geometry and pivots come from the SolidWorks assembly (robot.js).
   Legs are posed by inverse kinematics through the six-bar linkage. */
window.startDog = function (stage, panels, onPose) {
  const T = window.THREE, R = window.ROBOT, cv = stage.querySelector('canvas'), ov = stage.querySelector('.cv>svg'), lab = stage.querySelector('.labels');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, NS = 'http://www.w3.org/2000/svg';
  const gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.outputColorSpace = T.SRGBColorSpace; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .5, 80), U = .01;

  scene.environment = window.KIT.studio(gl);
  const key = new T.DirectionalLight(0xfff2de, 2.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 22 }); scene.add(key, key.target);
  const rim = new T.DirectionalLight(0xffd9a0, 1.5); rim.position.set(6, 3, 7); scene.add(rim);

  // two material sets: the featured leg, and everything that can fade away
  const look = window.KIT.look;
  const mats = () => Object.fromEntries(Object.entries(look).map(([k, [c, r, m]]) => [k, new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })]));
  const Mf = mats(), Mr = mats(), Lf = new T.LineBasicMaterial({ color: 0x17161a, transparent: true, opacity: .55 }), Lr = Lf.clone(), rest = [];

  const geo = window.KIT.geo;
  const job = { MG996R_servo: 'd', 'SERVO ARM HORN 25T ALUMINIUM': 'r', circular_servo_horn: 'r', '5972K241_Ball Bearing': 'b', hipbearing: 'b' };
  const parts = R.parts.map(p => ({ ...p, c: job[p.n] || p.c, geo: geo(p) })), O = [0, 0, 0];
  const root = new T.Group; root.scale.setScalar(U); scene.add(root);
  const put = (p, par, focus, off) => { const m = new T.Mesh(p.geo[0], (focus ? Mf : Mr)[p.c]), l = new T.LineSegments(p.geo[1], focus ? Lf : Lr), g = new T.Group; m.castShadow = m.receiveShadow = true; g.add(m, l); if (!focus) rest.push(m, l); g.position.set(-off[0], -off[1], -off[2]); g.home = g.position.clone(); par.add(g); return g };

  // chassis
  const body = { top: new T.Group, bot: new T.Group, bat: new T.Group }; for (const k in body) root.add(body[k]);
  for (const p of parts) if (body[p.g]) put(p, body[p.g], false, O);

  // explode distance of each leg part along the pivot axis (mm)
  const EX = { MG996R_servo: 66, horn: 118, circular_servo_horn: 118, thigh_linkage: 166, bearing_spacer: 250, link: 292, rod: 292, calf: 345, calf_clevisv2: 368, '5972K241_Ball Bearing': 404, shaft_cap: 432 };
  const V = R.piv, X0 = V.H[0], [H, S, C, LL, UU, PP, K, F] = [...'HSCLUPKF'].map(k => [V[k][2], V[k][1]]), legs = [];
  for (const [side, dz] of [[1, 0], [1, R.dz], [-1, 0], [-1, R.dz]]) {
    const focus = !legs.length, L = { focus, g: {}, mv: [] }, out = L.out = new T.Group, mir = new T.Group, ab = new T.Group; L.mnt = new T.Group;
    mir.scale.x = side; mir.position.z = dz; root.add(mir); mir.add(out, L.mnt); ab.position.set(...R.hip); out.add(ab);
    for (const [k, piv] of Object.entries({ thigh: 'H', bell: 'H', horn: 'S', link: 'L', rod: 'P', calf: 'K' })) { const g = L.g[k] = new T.Group; g.piv = piv; ab.add(g) }
    for (const p of parts) {
      if (p.g === 'mnt') put(p, L.mnt, false, O);
      else if (p.g === 'hip') L.hs = put(p, out, focus, O);
      else if (p.g === 'house') L.mv.push([put(p, ab, focus, R.hip), p.n === 'MG996R_servo' ? EX.MG996R_servo : 0]);
      else if (L.g[p.g]) L.mv.push([put(p, L.g[p.g], focus, V[L.g[p.g].piv]), EX[p.n] ?? EX[p.g] ?? 0]);
    }
    legs.push(L);
  }

  // colour key
  let iso = null; stage.querySelectorAll('.lg2').forEach(el => window.KIT.legend(el, ['w', 'd', 'a', 'r', 'b', 'p'], { a: 'Linkage', r: 'Servo horns', p: 'Feet' }, k => { iso = k; for (const n in Mf) { const off = k && (n === 'h' ? 'w' : n) !== k; if (Mf[n].transparent !== !!off) { Mf[n].transparent = !!off; Mf[n].needsUpdate = true } Mf[n].opacity = off ? .1 : 1; Mf[n].depthWrite = !off } Lf.opacity = k ? .12 : .55 }));

  // six-bar inverse kinematics in the leg plane, (z, y) in mm
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), rot = (c, p, t) => { const x = p[0] - c[0], y = p[1] - c[1], s = Math.sin(t), k = Math.cos(t); return [c[0] + x * k - y * s, c[1] + x * s + y * k] };
  function meet(a, ra, b, rb) { const d = D(a, b); if (d > ra + rb || d < Math.abs(ra - rb)) return null; const x = (ra * ra - rb * rb + d * d) / 2 / d, h = Math.sqrt(Math.max(0, ra * ra - x * x)), u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d; return [a[0] + u * x - v * h, a[1] + v * x + u * h] }
  const len = { HK: D(H, K), KF: D(K, F), HU: D(H, UU), UP: D(UU, PP), SC: D(S, C), CL: D(C, LL) };
  function solve(f) {
    const k = meet(H, len.HK, f, len.KF); if (!k) return null;
    const t = ang(k, f) - ang(K, F), p = rot(k, [PP[0] - K[0] + k[0], PP[1] - K[1] + k[1]], t), u = meet(H, len.HU, p, len.UP); if (!u) return null;
    const b = ang(H, u) - ang(H, UU), l = rot(H, LL, b), c = meet(S, len.SC, l, len.CL); if (!c) return null;
    return { H, S, C: c, L: l, U: u, P: p, K: k, F: f, thigh: ang(H, k) - ang(H, K), bell: b, horn: ang(S, c) - ang(S, C), link: ang(l, c) - ang(LL, C), rod: ang(p, u) - ang(PP, UU), calf: t };
  }
  function pose(L, f) {
    const q = solve(f); if (!q) return; L.q = q;
    for (const k in L.g) { const g = L.g[k], p = q[g.piv]; g.rotation.x = -q[k]; g.position.set(X0 - R.hip[0], p[1] - R.hip[1], p[0] - R.hip[2]) }
  }

  const deg = a => Math.atan2(Math.sin(a), Math.cos(a)) * 180 / Math.PI;

  // floor: soft shadow and a fine grid that moves with the gait
  const Y0 = (H[1] - 155) * U, floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .42 })); floor.rotation.x = -Math.PI / 2; floor.position.y = Y0; floor.receiveShadow = true; scene.add(floor);
  const grid = new T.Mesh(floor.geometry, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'uniform float o,a;varying vec3 w;void main(){vec2 q=vec2(w.x,w.z+o)/.8,g=abs(fract(q-.5)-.5)/fwidth(q);float l=1.-min(min(g.x,g.y),1.),r=length(w.xz);gl_FragColor=vec4(.96,.77,.49,l*a*.24*smoothstep(9.,1.,r));}' }));
  grid.rotation.x = -Math.PI / 2; grid.position.y = Y0 - .002; scene.add(grid);

  // pivot axes shown when the leg is exploded
  const ax = new T.Group, axM = new T.LineDashedMaterial({ color: 0xf4c47c, dashSize: 7, gapSize: 4, transparent: true, opacity: 0 }); legs[0].out.add(ax);
  for (const [k, a, b] of [['H', 92, 474], ['S', 92, 150], ['C', 148, 330], ['L', 324, 412], ['U', 324, 412], ['P', 324, 410], ['K', 222, 410]]) { const x = X0 + 41, l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(x - a, V[k][1], V[k][2]), new T.Vector3(x - b, V[k][1], V[k][2])]), axM); l.computeLineDistances(); ax.add(l) }

  // one key frame per panel: camera azimuth, elevation, target, size to fit, and what is shown
  const KEY = [
    { az: 128, el: 15, t: [0, -.12, 0], w: 7.2, h: 3.7, ex: 0, fo: 0, le: 0, lk: 0, go: 1 },
    { az: 137, el: 25, t: [0, .05, 0], w: 8.6, h: 5.6, ex: 1, fo: 0, le: 0, lk: 0, go: 0 },
    { az: 92, el: 5, t: [-1.2, -.33, -1.42], w: 3.1, h: 2.6, ex: 0, fo: 1, le: 0, lk: 1, go: 0 },
    { az: 133, el: 17, t: [-3.15, -.28, -1.4], w: 5.2, h: 3.1, ex: 0, fo: 1, le: 1, lk: 0, go: 0 }];
  const mix = (a, b, t) => a + (b - a) * t, ss = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) };

  // labels: panel, text, anchor (mm), side
  const names = [[1, 'Upper frame', [62, 100, -190], -1], [1, 'Lower frame', [62, -90, -215], 1], [1, 'Battery bay', [30, 28, 40], 1], [1, 'Leg module, three servos', [-217, 62, 206], -1],
    [3, 'Hip housing', [X0 + 41, 62, -140], -1], [3, 'Hip and knee servos', [X0 - 51, 12, -165], 1], [3, 'Servo horns', [X0 - 103, 45, -152], -1], [3, 'Upper leg', [X0 - 152, 5, -115], 1], [3, 'Push rod', [X0 - 283, 20, -95], -1], [3, 'Bellcrank', [X0 - 359, 40, -150], -1], [3, 'Bearing and cap', [X0 - 418, 40, -152], -1], [3, 'Lower leg', [X0 - 345, -50, -125], 1]].map(([at, text, p, dir]) => {
      const el = document.createElement('span'), ln = document.createElementNS(NS, 'path'); el.textContent = text; ln.setAttribute('class', 'ld'); lab.append(el); ov.append(ln); return { at, p, dir, el, ln } });
  const bars = document.createElementNS(NS, 'g'); bars.setAttribute('class', 'bars'); ov.append(bars);
  const v3 = new T.Vector3; let W = 1, Hh = 1, wide = true;
  const px = (x, y, z) => { v3.set(x * U, y * U, z * U).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * Hh] };
  function size() { const b = cv.parentNode.getBoundingClientRect(); if (!b.width || !b.height) return; W = b.width; Hh = b.height; wide = W > 820; gl.setPixelRatio(Math.min(devicePixelRatio || 1, W * Hh > 1.6e6 ? 1.5 : 2)); gl.setSize(W, Hh, false); cam.aspect = W / Hh; ov.setAttribute('viewBox', `0 0 ${W} ${Hh}`); names.forEach(n => n.w = 0) }
  new ResizeObserver(size).observe(cv.parentNode); size();

  // pointer: drag to turn, or move to place the foot in the linkage view
  let yaw = 0, tilt = 0, vy = 0, drag = null, mouse = null, cur = 0, clock = 0, last = 0, foot = F.slice(), dist = 0, seen = true, first = true;
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId) });
  cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mouse = [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, performance.now()]; if (!drag) return; if (cur < 1.6 || cur > 2.5) { vy = (e.clientX - drag[0]) * .35; yaw += vy; tilt = Math.max(-10, Math.min(35, tilt + (e.clientY - drag[1]) * .15)) } drag = [e.clientX, e.clientY] });
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => drag = null); cv.addEventListener('pointerleave', () => mouse = null);
  const ray = new T.Raycaster, plane = new T.Plane(new T.Vector3(1, 0, 0), -X0 * U), hit = new T.Vector3;
  // trot: diagonal legs move together, front is towards -z
  const gait = ph => { ph = ((ph % 1) + 1) % 1; const s = 36, d = .56; if (ph < d) return [mix(-s, s, ph / d), 0]; const t = (ph - d) / (1 - d); return [mix(s, -s, ss(t)), 34 * Math.sin(Math.PI * t)] };
  function step() { const mid = innerHeight / 2, c = panels.map(p => { const b = p.getBoundingClientRect(); return b.top + b.height / 2 }); let a = 0; for (let i = 0; i < c.length - 1; i++) if (c[i] <= mid) a = i + Math.min(1, (mid - c[i]) / (c[i + 1] - c[i])); return a }

  function draw(s, dt, now) {
    const i = Math.min(KEY.length - 2, Math.floor(s)), e = ss((s - i - .18) / .64), A = KEY[i], B = KEY[i + 1], k = n => mix(A[n], B[n], e);
    const ex = k('ex'), fo = k('fo'), le = k('le'), lk = k('lk'), go = calm ? 0 : k('go'), ease = r => first ? 1 : 1 - Math.exp(-dt * r);
    body.top.position.y = 72 * ex; body.bot.position.y = -78 * ex; body.bat.position.y = 30 * ex; root.position.y = ex * .25;
    if (!drag) { yaw += vy; vy *= .92; if (fo > .4) yaw = ((yaw + 180) % 360 + 360) % 360 - 180, yaw *= .93; tilt *= .97 }
    const ph = clock / 1.15, sway = Math.sin(ph * Math.PI * 2); root.position.x = go * .03 * sway; root.rotation.z = go * .012 * sway;
    legs.forEach((L, n) => {
      const g = gait(ph + (n === 0 || n === 3 ? 0 : .5)); let f = [H[0] - 4 + g[0] * go, H[1] - 145 + g[1] * go];
      if (!L.focus) { if (fo < 1) pose(L, f) } else {
        if (fo > .01) { let tg = calm ? F : [H[0] + 46 * Math.cos(clock * 1.5), H[1] - 146 + 22 * Math.sin(clock * 1.5)];
          if (mouse && lk > .6 && now - mouse[2] < 3000) { ray.setFromCamera(new T.Vector2(mouse[0], mouse[1]), cam); if (ray.ray.intersectPlane(plane, hit)) { let x = hit.z / U - H[0], y = hit.y / U - H[1]; x = Math.max(-95, Math.min(95, x)); y = Math.max(-190, Math.min(x < -45 ? -122 : -104, y)); const q = Math.min(1, 203 / Math.hypot(x, y)); tg = [H[0] + x * q, H[1] + y * q] } }
          tg = [mix(tg[0], F[0], le), mix(tg[1], F[1], le)]; const w = ease(9); foot = le > .97 ? F.slice() : [mix(foot[0], tg[0], w), mix(foot[1], tg[1], w)]; f = [mix(f[0], foot[0], fo), mix(f[1], foot[1], fo)] } else foot = f.slice();
        pose(L, f); L.hs.position.z = -40 * le; L.mv.forEach(([g, d]) => g.position.x = g.home.x - d * le) }
      L.out.position.x = -95 * ex; L.mnt.position.x = -38 * ex });
    // fade everything but the featured leg
    const op = mix(1, .13, fo) * (1 - ss(le * 2)); for (const n in Mr) { const m = Mr[n], o = iso && (n === 'h' ? 'w' : n) !== iso ? op * .12 : op, t = o < .995; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true } m.opacity = o; m.depthWrite = o > .5 } Lr.opacity = (iso ? .12 : .55) * Math.min(1, op * 1.6);
    for (const o of rest) { o.visible = op > .01; if (o.isMesh) o.castShadow = op > .5 }
    axM.opacity = le * .9; ax.visible = le > .02; const fl = (1 - ex * .75) * (1 - fo); floor.material.opacity = .42 * fl; grid.material.uniforms.a.value = fl; grid.visible = floor.visible = fl > .01;
    grid.material.uniforms.o.value = -(clock * go * 72 * U / (.56 * 1.15)) % .8;
    // camera
    const lean = mouse && !drag && lk < .3 && !calm ? mouse[0] * 4 : 0, az = (k('az') - yaw - lean) * Math.PI / 180, el = (k('el') + tilt) * Math.PI / 180, th = Math.tan(cam.fov * Math.PI / 360) * 2, fw = wide ? .56 : .94, fh = wide ? .74 : .43;
    const d = Math.max(k('h') / th / fh, k('w') / th / cam.aspect / fw); dist = first ? d : mix(dist, d, ease(16));
    const t = [0, 1, 2].map(j => mix(A.t[j], B.t[j], e)); cam.position.set(t[0] - Math.sin(az) * Math.cos(el) * dist, t[1] + Math.sin(el) * dist, t[2] + Math.cos(az) * Math.cos(el) * dist); cam.lookAt(...t);
    cam.setViewOffset(W, Hh, wide ? -.2 * W : 0, wide ? 0 : .2 * Hh, W, Hh); cam.updateMatrixWorld();
    key.target.position.set(...t); key.position.set(t[0] - 5, t[1] + 9, t[2] - 4); gl.render(scene, cam);
    // part labels
    const at = ex > .6 ? 1 : le > .6 ? 3 : 0, fade = Math.min(1, ((at === 1 ? ex : le) - .6) / .35), on = [];
    for (const n of names) { const v = n.at === at && Math.abs(yaw) < 40 ? fade : 0; n.el.style.opacity = n.ln.style.opacity = v; if (!v) continue; n.w = n.w || n.el.offsetWidth; n.s = px(n.p[0], n.p[1] + ex * 25, n.p[2]); n.X = Math.max(n.w / 2 + 8, Math.min(W - n.w / 2 - 8, n.s[0])); n.Y = n.s[1] + n.dir * Hh * (wide ? .13 : .06); on.push(n) }
    for (const g of [-1, 1]) { const r = on.filter(n => n.dir === g).sort((a, b) => a.X - b.X); r.forEach((n, a) => { for (let hitAny = true, z = 0; hitAny && z < 8; z++) { hitAny = false; for (let b = 0; b < a; b++) if (n.X - r[b].X < (n.w + r[b].w) / 2 + 8 && Math.abs(n.Y - r[b].Y) < 33) { n.Y = r[b].Y + g * 34; hitAny = true } } }) }
    for (const n of on) { n.el.style.transform = `translate(${n.X - n.w / 2}px,${n.Y - 15}px)`; n.ln.setAttribute('d', `M${n.s[0]} ${n.s[1]}L${n.X} ${n.Y}`) }
    // linkage overlay
    bars.style.opacity = lk > .5 ? (lk - .5) * 2 : 0;
    if (lk > .5) { const q = legs[0].q, J = Object.fromEntries([...'HSCLUPKF'].map(n => [n, px(X0 - 14, q[n][1], q[n][0])])), ln = a => 'M' + [...a].map(n => J[n].map(x => x.toFixed(1)).join(' ')).join('L'), dd = ln('HKF') + ln('KP') + ln('PU') + ln('HULH') + ln('LC') + ln('CS');
      bars.innerHTML = `<path class="b1" d="${dd}"/><path class="b2" d="${dd}"/>` + [...'HSCLUPK'].map(n => { const g = n === 'H' || n === 'S'; return `<circle class="${g ? 'gr' : ''}" cx="${J[n][0]}" cy="${J[n][1]}" r="${g ? 7 : 5}"/>` }).join('');
      onPose && onPose({ hip: deg(q.thigh), knee: deg(q.horn), y: H[1] - q.F[1] }) }
  }
  function frame(now) {
    requestAnimationFrame(frame); if (!seen) { last = now; return }
    const dt = Math.min(.05, (now - last) / 1e3 || .016); last = now; if (!calm) clock += dt;
    const want = step(); cur = first || calm ? want : mix(cur, want, 1 - Math.exp(-dt * 7)); draw(cur, dt, now); if (first) { first = false; stage.classList.add('live') }
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting }, { rootMargin: '80px' }).observe(stage);
  stage.shot = (s, c) => { seen = false; first = true; clock = c || 0; yaw = tilt = vy = 0; mouse = null; cur = s; draw(s, 0, 0); first = false; stage.classList.add('live') }; // still frame, for tests
  requestAnimationFrame(frame);
};
