/* Shared 3D helpers for the robot dog and the arm */
window.KIT = (() => {
  const T = window.THREE;
  // one colour per job, used by every model on the site: [colour, roughness, metalness]
  const look = { w: [0xe6e3de, .5, 0], h: [0xcfccc8, .5, 0], g: [0xb4c6da, .36, .4], d: [0x4a4a53, .42, .15], a: [0xf0ab3c, .4, .1], b: [0x4f86e8, .38, .25], n: [0x35b6a2, .42, .05], r: [0xd9513f, .42, .1], p: [0x8f79e6, .45, .05], m: [0xd6d8dd, .28, .85], s: [0x85888f, .5, .3] };
  const kinds = { w: 'Structure', g: 'Sheet metal', d: 'Motors and electronics', a: 'Moving parts', b: 'Rails and bearings', n: 'Gas, vacuum and precision fit', r: 'Adjusters and drives', p: 'Contact points', m: 'Fasteners and springs' };
  // colour key: press a colour to see only those parts
  function legend(el, keys, names, pick) { el.innerHTML = keys.map(k => `<button type="button" data-k="${k}" aria-pressed="false"><i style="background:#${look[k][0].toString(16).padStart(6, '0')}"></i>${(names || {})[k] || kinds[k]}</button>`).join(''); let on = null; el.onclick = e => { const b = e.target.closest('button'); if (!b) return; on = on === b.dataset.k ? null : b.dataset.k; el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === on)); pick(on) } }
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  // quantised positions, creased normals, feature edges
  function geo(p) {
    const q = new Uint16Array(bytes(p.v)), n = q.length / 3, f = new (p.w ? Uint32Array : Uint16Array)(bytes(p.f)), P = new Float32Array(f.length * 3), id = new Int32Array(n), seen = new Map;
    for (let i = 0; i < n; i++) { const k = q[3 * i] + ',' + q[3 * i + 1] + ',' + q[3 * i + 2]; let h = seen.get(k); if (h === undefined) seen.set(k, h = seen.size); id[i] = h }
    for (let i = 0; i < f.length; i++) for (let a = 0; a < 3; a++) P[3 * i + a] = p.o[a] + q[3 * f[i] + a] * p.s;
    const nt = f.length / 3, FN = new Float32Array(nt * 3), FL = new Float32Array(nt), A = new T.Vector3, B = new T.Vector3, C = new T.Vector3, at = Array.from({ length: seen.size }, () => []);
    for (let t = 0; t < nt; t++) { A.fromArray(P, 9 * t); B.fromArray(P, 9 * t + 3).sub(A); C.fromArray(P, 9 * t + 6).sub(A); B.cross(C); FL[t] = B.length() || 1; B.toArray(FN, 3 * t); for (let c = 0; c < 3; c++) at[id[f[3 * t + c]]].push(t) }
    const N = new Float32Array(P.length);
    for (let t = 0; t < nt; t++) for (let c = 0; c < 3; c++) { let x = 0, y = 0, z = 0; const a = 3 * t;
      for (const u of at[id[f[a + c]]]) { const b = 3 * u; if ((FN[a] * FN[b] + FN[a + 1] * FN[b + 1] + FN[a + 2] * FN[b + 2]) / FL[t] / FL[u] > .84) { x += FN[b]; y += FN[b + 1]; z += FN[b + 2] } }
      const l = Math.hypot(x, y, z) || 1, i = 3 * (a + c); N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l }
    const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
    return [g, new T.EdgesGeometry(g, 34)];
  }
  // soft studio reflections
  function studio(gl) { const e = new T.Scene(), box = (x, y, z, w, h, d, i) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(i, i, i) })); m.position.set(x, y, z); e.add(m) };
    e.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x4a484c, side: T.BackSide })));
    box(0, 9, 0, 9, .2, 9, 5); box(-9, 3, 3, .2, 6, 5, 3.4); box(8, 2, -6, 3, 7, .2, 2); box(0, -9, 0, 18, .2, 18, .16);
    const p = new T.PMREMGenerator(gl); const t = p.fromScene(e, .035).texture; p.dispose(); return t }
  return { look, kinds, legend, geo, studio };
})();
