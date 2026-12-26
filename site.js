{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // projects menu
  const mbs = $$('.mb'), show = m => mbs.forEach(b => { const p = document.getElementById(b.getAttribute('aria-controls')), o = b === m; b.setAttribute('aria-expanded', o); p.classList.toggle('on', o); p.inert = !o });
  mbs.forEach(b => b.onclick = () => show(b.getAttribute('aria-expanded') === 'true' ? null : b));
  addEventListener('keydown', e => { const b = mbs.find(b => b.getAttribute('aria-expanded') === 'true'); if (e.key === 'Escape' && b) { show(null); b.focus() } });
  document.addEventListener('click', e => { if (!e.target.closest('nav')) show(null) });

  // links to a project open it first
  const go = (id, jump) => { const el = id && document.getElementById(id); if (!el) return false; if (el.tagName === 'DETAILS') el.open = true; if (jump) setTimeout(() => el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }), 30); return true };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1); show(null); if (go(id, true)) { e.preventDefault(); try { history.replaceState(null, '', '#' + id) } catch { } } });
  addEventListener('hashchange', () => go(location.hash.slice(1), true)); if (location.hash) go(location.hash.slice(1), true);
  for (const all of $$('.all')) { const sec = all.closest('section'), pj = $$('.pj', sec), lbl = () => all.textContent = pj.every(d => d.open) ? 'Close all' : 'Open all';
    all.onclick = () => { const o = !pj.every(d => d.open); pj.forEach(d => d.open = o); if (o) $$('.sb', sec).forEach(d => d.open = true); lbl() }; pj.forEach(d => d.addEventListener('toggle', lbl)); lbl() }

  // image viewer with a morph from the thumbnail
  const box = $('#box'), big = $('img', box); let set = [], at = 0;
  const load = () => { const a = set[at], s = $('img', a); big.src = a.getAttribute('href'); big.alt = s.alt; $('span', box).textContent = a.parentNode.querySelector('figcaption').textContent; $$('[data-d]', box).forEach(b => b.hidden = set.length < 2) };
  const morph = (from, fn, to) => { if (!document.startViewTransition || calm) return fn(); from.style.viewTransitionName = 'pic'; const t = document.startViewTransition(() => { from.style.viewTransitionName = ''; fn(); to.style.viewTransitionName = 'pic' }); t.finished.finally(() => to.style.viewTransitionName = '') };
  document.addEventListener('click', e => { const a = e.target.closest('a.z'); if (!a) return; e.preventDefault(); set = $$('a.z', a.closest('.sbi,.pj,section')); at = set.indexOf(a); morph($('img', a), () => { load(); box.showModal() }, big) });
  const shut = () => morph(big, () => box.close(), $('img', set[at])), move = d => { at = (at + d + set.length) % set.length; load() };
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('.x')) shut(); const b = e.target.closest('[data-d]'); if (b) move(+b.dataset.d) });
  box.addEventListener('cancel', e => { e.preventDefault(); shut() }); box.addEventListener('keydown', e => { if (set.length > 1 && /^Arrow(Left|Right)$/.test(e.key)) move(e.key === 'ArrowLeft' ? -1 : 1) });

  // steering geometry: 2.5 m wheelbase, 0.95 m track
  const ack = $('#ack svg'), rad = $('#rad');
  // the car keeps one size; the turning center stays put and the car moves out
  if (ack) { let R = 6; ack.setAttribute('viewBox', '0 -8 650 232');
    const draw = () => { const w = 2.5, t = .95, fs = Math.max(15, Math.min(24, 13.5 * 650 / (ack.clientWidth || 650))), s = 52, oy = 184, X = x => 14 + x * s, Y = y => oy - y * s, ai = Math.atan(w / R), ao = Math.atan(w / (R + t)), dg = a => (a * 180 / Math.PI).toFixed(1) + '°';
      const ln = (x, y, c) => `<path d="M${X(0)} ${Y(0)}L${X(x)} ${Y(y)}" stroke="${c}" stroke-width="1.6" stroke-dasharray="5 4"/>`, wh = (x, y, a) => `<rect x="${X(x) - .1 * s}" y="${Y(y) - .3 * s}" width="${.2 * s}" height="${.6 * s}" rx="${.06 * s}" fill="#2b2a2c" transform="rotate(${-a * 180 / Math.PI} ${X(x)} ${Y(y)})"/>`;
      ack.innerHTML = `<rect x="${X(R)}" y="${Y(w) - .4 * s}" width="${t * s}" height="${(w + .8) * s}" rx="${.4 * s}" fill="#fbe2b8"/>` + ln(R, w, '#b9822e') + ln(R + t, w, '#7d7a80') + ln(R + t, 0, '#bdb8b2') + wh(R, w, ai) + wh(R + t, w, ao) + wh(R, 0, 0) + wh(R + t, 0, 0) + `<circle cx="${X(0)}" cy="${Y(0)}" r="5" fill="#2b2a2c"/><g font-size="${fs}" fill="#2c2b2c"><text x="2" y="${Y(0) + fs + 10}">Turning center</text><text x="${X(R) - .3 * s - 8}" y="${Y(w) - 4}" text-anchor="end">Inside <tspan font-weight="600">${dg(ai)}</tspan></text><text x="${X(R + t) + .3 * s + 6}" y="${Y(w) - 4}">Outside</text><text x="${X(R + t) + .3 * s + 6}" y="${Y(w) + fs}" font-weight="600">${dg(ao)}</text></g>`; $('#rado').textContent = R.toFixed(1) + ' m' };
    rad.oninput = () => { R = +rad.value; draw() }; draw(); addEventListener('resize', draw) }

  const cp = $('#cp'); cp.onclick = async () => { try { await navigator.clipboard.writeText('cnmengis@uwaterloo.ca'); cp.textContent = 'Email copied' } catch { getSelection().selectAllChildren($('.ml a')); cp.textContent = 'Email selected' } setTimeout(() => cp.textContent = 'Copy email', 2200) };

  // 3D robot, loaded after the page is readable
  const top = $('#top'), q = [1, 2, 3].map(n => $('#q' + n)); let qt = 0;
  const add = s => new Promise((y, n) => { const e = document.createElement('script'); e.src = s; e.onload = y; e.onerror = n; document.body.append(e) });
  const start = () => add('three.min.js').then(() => Promise.all([add('kit.js'), add('robot.js')])).then(() => add('dog.js')).then(() => startDog(top, $$('.pn'), p => { const n = performance.now(); if (n - qt < 70) return; qt = n; q[0].textContent = p.hip.toFixed(0).replace('-0', '0') + '°'; q[1].textContent = p.knee.toFixed(0).replace(/^-0$/, '0') + '°'; q[2].textContent = p.y.toFixed(0) + ' mm' })).catch(e => { console.error(e); top.classList.add('no3d'); throw e })
    .then(() => Promise.all([add('viewer.js'), add('models.js')])).then(() => { // each model loads just before it scrolls into view
      const load = el => (el.id === 'arm3d' ? Promise.all([add('arm-parts.js'), add('arm.js')]).then(() => startArm(el)) : (m => add(m.file).then(() => startModel(el, window[m.key], m.opt)))(MODELS[el.dataset.m])).catch(e => { console.error(e); el.classList.add('flat') });
      const io = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); load(x.target) } }), { rootMargin: '500px 0px' }); $$('.arm').forEach(el => io.observe(el)) }).catch(() => $$('.arm').forEach(el => el.classList.add('flat')));
  document.readyState === 'complete' ? start() : addEventListener('load', start);
}
