// 맵 넓히기: 가운데 길 양옆에 큰길을 하나씩 더 놓고, 그 사이를 원래 거리의 건물과 물건으로 채운다
// 북쪽 띠는 남쪽 절반을, 남쪽 띠는 북쪽 절반을 그대로 옮겨 쓰므로 뒷골목끼리 맞닿고 바깥에 큰길이 하나씩 생긴다
export const EDGE = 11; // 바깥 큰길의 가운데에서 벽까지(m)
// 맵마다: h 원래 절반 너비, c1·c2 세로로 잇는 길의 x, r 보스 길. 세로 길에서 ㄱ자로 꺾인다
export const WIDE = {
  gangnam: { h: 42, c: [-86, 36], x0: -120, x1: 68, mid: [[-60, 0], [12, 0]] },
  park: { h: 48, c: [-70, 36], x0: -110, x1: 70, mid: [[-60, 0], [10, 0], [19, 4.5]] },
  mars: { h: 48, c: [-85, 72], x0: -116, x1: 102, mid: [[-60, 0], [12, 0], [36, 8], [60, 0]] },
  tokyo: { h: 48, c: [-79, 79], x0: -112, x1: 112, mid: [[0, 0]] },
};
export const fold = (z, h) => z - 2 * h * Math.round(z / (2 * h));
// 보스가 가는 길: 북쪽 큰길 → 꺾어서 가운데 길 → 꺾어서 남쪽 큰길. 모퉁이는 둥글게 돈다
export function bentRoute(map) {
  const w = WIDE[map], P = 2 * w.h, [a, b] = w.c, z0 = map === 'mars' ? -6 : map === 'park' ? -1 : 0, zb = map === 'park' ? 4.5 : 0, K = [[w.x0, P], [a, P], [a, z0], ...w.mid, [b, zb], [b, -P], [w.x1, -P]], o = [K[0]];
  for (let i = 1; i < K.length - 1; i++) {
    const p = K[i - 1], q = K[i], r = K[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.hypot(r[0] - q[0], r[1] - q[1]), u = [(p[0] - q[0]) / l, (p[1] - q[1]) / l], v = [(r[0] - q[0]) / m, (r[1] - q[1]) / m];
    if (Math.abs(u[0] * v[0] + u[1] * v[1]) > .8) { o.push(q); continue; } const R = Math.min(10, l * .45, m * .45); for (let k = 0; k <= 6; k++) { const t = k / 6, s = (1 - t) ** 2 * R, e = t * t * R; o.push([q[0] + u[0] * s + v[0] * e, q[1] + u[1] * s + v[1] * e]); }
  }
  return o;
}
// 원래 거리의 절반을 반대쪽 바깥 띠로 옮겨 그린다. skip(x, z)는 하나뿐이어야 하는 것(로켓, 철탑 따위)을 뺀다
export function echo({ B, boxes, things, pads, roofs }, h, way = () => 0, skip = () => false) {
  const P = 2 * h, out = (x, z) => Math.abs(x - 164) < 5 && Math.abs(z) < 14 || skip(x, z), side = (x, z) => Math.abs(z) < h + 2 && Math.abs(z - way(x)) > 10.7 && Math.sign(z - way(x)) === Math.sign(z), own = new Map(), nT = things.length, nB = boxes.length, nP = pads.length, nR = roofs.length, held = new Set(things.flatMap(t => t.boxes));
  for (const t of things) for (const r of [...t.parts, t.rub]) if (r) { if (!own.has(r.b)) own.set(r.b, []); own.get(r.b).push(r); }
  const put = (b, i, n, dz) => { const at = b.p.length / 3; for (let v = i; v < i + n; v++) { b.p.push(b.p[v * 3], b.p[v * 3 + 1], b.p[v * 3 + 2] + dz); b.n.push(b.n[v * 3], b.n[v * 3 + 1], b.n[v * 3 + 2]); b.u.push(b.u[v * 2], b.u[v * 2 + 1]); b.c.push(b.c[v * 3], b.c[v * 3 + 1], b.c[v * 3 + 2]); } return { b, i: at, n }; };
  const box = (b, dz) => ({ ...b, z0: b.z0 + dz, z1: b.z1 + dz }), to = z => z > 0 ? -P : P;
  for (const b of new Set(Object.values(B))) if (b?.p) { const n = b.p.length / 3, no = new Uint8Array(n); for (const r of own.get(b) || []) no.fill(1, r.i, r.i + r.n); for (let v = 0; v < n; v += 3) { if (no[v]) continue; let ok = true, s = 0; for (let k = 0; ok && k < 3; k++) { const x = b.p[(v + k) * 3], z = b.p[(v + k) * 3 + 2]; ok = side(x, z) && !out(x, z) && (!s || Math.sign(z) === s); s = Math.sign(z); } if (ok) put(b, v, 3, to(s)); } }
  for (let i = 0; i < nB; i++) { const b = boxes[i], z = (b.z0 + b.z1) / 2, x = (b.x0 + b.x1) / 2; if (held.has(b) || b.z0 * b.z1 <= 0 || !side(x, b.z0) || !side(x, b.z1) || out(x, z)) continue; boxes.push(box(b, to(z))); }
  for (let i = 0; i < nT; i++) { // 부서지는 물건은 묶음째. 길 위의 차와 엄폐물은 바깥 큰길에도 놓는다
    const t = things[i]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of t.parts) for (let v = r.i; v < r.i + r.n; v++) { const x = r.b.p[v * 3], z = r.b.p[v * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (x0 > x1) continue; const x = (x0 + x1) / 2, z = (z0 + z1) / 2; if (out(x, z) || Math.abs(z) > h + 2) continue;
    for (const dz of Math.abs(z - way(x)) < 10.7 ? [-P, P] : [to(z)]) { if (Math.abs(z + dz) + (z1 - z0) / 2 > P + EDGE - 1) continue; things.push({ kind: t.kind, parts: t.parts.map(r => put(r.b, r.i, r.n, dz)), boxes: t.boxes.map(b => { const c = box(b, dz); boxes.push(c); return c; }), rub: t.rub && put(t.rub.b, t.rub.i, t.rub.n, dz) }); }
  }
  for (let i = 0; i < nP; i++) { const p = pads[i]; if (side(p.x, p.z) && !out(p.x, p.z)) pads.push({ ...p, z: p.z + to(p.z) }); }
  for (let i = 0; i < nR; i++) { const r = roofs[i]; if (side(r.x, r.z) && !out(r.x, r.z)) roofs.push({ ...r, z: r.z + to(r.z) }); }
}
// 도착 지점: 보스 길 끝의 빛나는 문
export function gate(map, B, solid, c, w = 1) {
  const g = WIDE[map], x = g.x1, z = -2 * g.h; B.glow.box(.3, .1, 19, c('#ffcf4a', 2.4), { x, y: .06, z, c: 0 }); for (const s of [-1, 1]) { B.prop.box(w, 9, w, c('#4b5257'), { x, y: 4.5, z: z + s * 9.8, c: .1 }); solid(x, z + s * 9.8, w, w, 9); B.glow.box(.2, 6, .2, c('#ffcf4a', 3), { x: x - w / 2 - .1, y: 5, z: z + s * 9.8, c: 0 }); }
}
