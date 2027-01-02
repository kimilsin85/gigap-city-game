// 600×600m 도심 시험 맵. 벽은 Poly Haven(CC0) 건물 조각을 정면에서 구운 그림이고, 가까운 벽만 창틀과 벽돌 턱이 튀어나온 실제 모양으로 바꿔 그린다
import * as THREE from 'three';
import { Builder, col, tint } from './geo.js';

const PW = 12, FH = 3, NEAR = 34;                     // 벽 한 판의 너비, 한 층의 높이, 실제 모양으로 바꾸는 거리(m)
const STY = ['plaster', 'brick', 'loft'];
const BX = [[-292, -214], [-192, -114], [-94, -12], [12, 84], [106, 192], [212, 292]], BZ = [[-298, -216], [-198, -114], [-96, -16], [16, 96], [114, 198], [216, 298]]; // 블록. 사이가 길이고, 가운데 z=0이 너비 32m 큰길
const TINT = { plaster: [[1, 1, 1], [1.25, 1.62, 1.9], [1.35, 1.75, 1.95], [.95, 1.35, 1.75], [1.4, 1.65, 1.6], [1.1, 1.05, .95]], brick: [[1, 1, 1], [.85, .95, 1.05], [1.3, 1.45, 1.55], [.72, .72, .75], [1.1, 1, .9]], loft: [[1, 1, 1], [1.35, 1.5, 1.6], [.8, .9, 1], [1.15, 1.1, .95]] }; // 벽돌과 칠 색을 건물마다 다르게
const SPECIAL = { '3,2': 'park', '1,3': 'lot', '4,4': 'lot', '2,3': 'glass', '4,2': 'glass', '3,4': 'glass', '1,1': 'glass' };

// 도심 키트 건물: 상자(x0, x1, 높이, z0, z1)와 배율
const KB = { large: [-9.2, 11.2, 28, -16.2, .2], medium: [-7.35, 7.35, 25, -12.35, .35], small: [-7.2, 5.2, 17, -12.2, .2] }, KS = 1.2, KTINT = [[1, 1, 1], [1.1, 1.1, 1.12], [.78, .8, .86], [1.25, 1.22, 1.15], [.95, .9, .82], [1.15, 1.25, 1.35]];
let kits;
let P;                                                 // 벽 판 목록: [x, y, z, 방향, 색, 그림 줄, 종류]
let props, chunks, trimB, lines, soft;

export function city({ B, solid, tower, barrier, bus, pads, things, boxes, trees, rnd, W, D }) {
  P = []; kits = []; props = []; chunks = new Map(); trimB = new Map(); lines = new Builder(.25); soft = [];
  const pick = a => a[Math.floor(rnd() * a.length)], DK = col('#33363a'), STL = col('#6d7276'), CON = col('#b5aea2'), ROOF = col('#5b5a57');
  const near = (x, z, r) => pads.some(p => Math.hypot(p.x - x, p.z - z) < r);
  for (const [x, z] of [[-204, 0], [-103, 0], [0, 105], [95, 0], [202, 0], [0, -106], [-103, 207], [95, -207], [202, 106], [-204, -106]]) { pads.push({ x, z, r: 4.6 }); B.prop.cyl(4.6, 4.8, .14, col('#4b5257'), { x, y: .07, z, up: 1, n: 24 }).box(5.4, .1, 1.5, col('#4fd69a', 1.6), { x, y: .17, z, c: 0 }).box(1.5, .1, 5.4, col('#4fd69a', 1.6), { x, y: .17, z, c: 0 }); }

  /* 건물 한 채. 네 면을 12m×3m 판으로 나눠 담는다 */
  const house = (x0, x1, z0, z1, fl, sty, out = 0) => {
    const c = new THREE.Color().fromArray(pick(TINT[sty])), H = fl * FH, row = Math.floor(rnd() * 4), id = `${Math.round(x0 / 100)},${Math.round(z0 / 100)}`; if (!trimB.has(id)) trimB.set(id, new Builder(.3)); const t = trimB.get(id);
    const side = (ax, az, bx, bz, f) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / PW), sx = (bx - ax) / n, sz = (bz - az) / n; for (let i = 0; i < n; i++) for (let y = 0; y < fl; y++) { const k = y === 0 ? .82 : y === 1 ? .93 : .98 + .05 * Math.sin(y * 2.3 + row); P.push({ x: ax + sx * (i + .5), y: y * FH, z: az + sz * (i + .5), f, c: new THREE.Color(c.r * k, c.g * k, c.b * k), row: (y + row) % 4, key: `${sty}_${y ? 'mid' : 'gr'}`, id, s: Math.hypot(sx, sz) / PW }); } };
    // f: 0 +z, 1 +x, 2 -z, 3 -x. 바깥에서 볼 때 왼쪽에서 오른쪽으로
    side(x0, z1, x1, z1, 0); side(x1, z1, x1, z0, 1); side(x1, z0, x0, z0, 2); side(x0, z0, x0, z1, 3);
    const cap = { plaster: col('#a79d8f'), brick: col('#9a8f82'), loft: col('#7f7b75') }[sty], V = (a, y, b) => new THREE.Vector3(a, y, b);
    // 처마와 띠: 네 모서리를 맞춘 돌림띠
    const ring = (y, prof, k) => { for (let i = 0; i < prof.length - 1; i++) { const [o, h] = prof[i], [o2, h2] = prof[i + 1], a = [V(x0 - o, y + h, z1 + o), V(x1 + o, y + h, z1 + o), V(x1 + o, y + h, z0 - o), V(x0 - o, y + h, z0 - o)], b = [V(x0 - o2, y + h2, z1 + o2), V(x1 + o2, y + h2, z1 + o2), V(x1 + o2, y + h2, z0 - o2), V(x0 - o2, y + h2, z0 - o2)]; for (let e = 0; e < 4; e++) { const g = (e + 1) % 4; t.face([a[e], a[g], b[g], b[e]], k); } } };
    ring(FH - .12, [[0, 0], [.16, .05], [.16, .2], [.06, .3], [0, .3]], cap); ring(H, [[0, -.55], [.14, -.5], [.14, -.3], [.5, .05], [.62, .1], [.62, .45], [.3, .5], [.3, 1.15], [-.1, 1.15], [-.1, .1]], cap); ring(0, [[.12, 0], [.12, .55], [0, .62]], tint(cap, .7));
    t.face([V(x0, H + .1, z1), V(x1, H + .1, z1), V(x1, H + .1, z0), V(x0, H + .1, z0)], ROOF);
    if (out) return; solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, H + .1); soft.push([x0, x1, z0, z1]);
    // 옥상: 계단실, 냉방기, 물탱크
    const w = x1 - x0, d = z1 - z0, rx = x0 + w * (.25 + rnd() * .5), rz = z0 + d * (.3 + rnd() * .4); t.box(4.6, 3, 5.6, tint(cap, .8), { x: rx, y: H + 1.6, z: rz, c: .04 }).box(5, .25, 6, DK, { x: rx, y: H + 3.2, z: rz, c: .03 });
    for (let i = 0; i < 3; i++) { const a = x0 + 2.5 + rnd() * (w - 5), b = z0 + 2.5 + rnd() * (d - 5); t.box(1.8, 1.3, 1.5, STL, { x: a, y: H + .85, z: b, c: .05 }).cyl(.5, .5, .1, DK, { x: a, y: H + 1.55, z: b, up: 1, n: 12 }); }
    if (rnd() < .5) { const a = x0 + 4 + rnd() * (w - 8), b = z0 + 4 + rnd() * (d - 8), wd = col('#7a5a3c'); for (const i of [-1.1, 1.1]) for (const j of [-1.1, 1.1]) t.box(.18, 3, .18, DK, { x: a + i, y: H + 1.5, z: b + j, c: 0 }); t.cyl(1.9, 1.8, 3.2, wd, { x: a, y: H + 4.6, z: b, up: 1, n: 16 }).cyl(.15, 2.1, 1.3, DK, { x: a, y: H + 6.85, z: b, up: 1, n: 16 }); for (const y of [3.6, 4.6, 5.6]) t.cyl(1.94, 1.94, .1, DK, { x: a, y: H + y, z: b, up: 1, n: 16 }); }
  };
  // 키트 건물을 a~e 구간에 한 줄로 세운다. f = 1이면 +z, -1이면 -z 쪽 길을 본다. 남는 폭은 골목 하나로 모은다
  const row = (a, e, z, f) => {
    // 양 끝은 두 면에 창이 있는 large를 돌려 세워, 창 없는 벽이 길을 보지 않게 한다
    const W = k => (KB[k][1] - KB[k][0]) * KS, D = k => (KB[k][4] - KB[k][3]) * KS, L = [{ k: 'large', w: W('large'), d: D('large'), q: f > 0 ? 0 : 2 }], E = { k: 'large', w: D('large'), d: W('large'), q: f > 0 ? 1 : 3 }; let r = e - a - L[0].w - E.w, last;
    for (;;) { const c = Object.keys(KB).filter(k => W(k) <= r && k !== last), o = c.length ? c : Object.keys(KB).filter(k => W(k) <= r); if (!o.length) break; last = pick(o); L.push({ k: last, w: W(last), d: D(last), q: f > 0 ? 0 : 2 }); r -= W(last); } L.push(E); if (f < 0) L.reverse();
    const al = r > 4.5 ? 1 + Math.floor(rnd() * (L.length - 1)) : -1, sp = al < 0 ? r / (L.length - 1) : 0, id = `k${Math.round(a / 100)},${Math.round(z / 100)}`; if (!trimB.has(id)) trimB.set(id, new Builder(.3)); const t = trimB.get(id);
    L.forEach(({ k, w, d, q }, i) => { if (i === al) a += r; const h = KB[k][2] * KS, cx = a + w / 2, cz = z - f * d / 2, x0 = a, z0 = cz - d / 2; kits.push({ k, x: cx, z: cz, q, h, x0, x1: a + w, z0, z1: z0 + d, c: new THREE.Color().fromArray(pick(KTINT)) }); solid(cx, cz, w - .3, d - .3, h); soft.push([a, a + w, z0, z0 + d]); a += w + sp;
      // 옥상: 계단실, 냉방기, 물탱크
      const H = h - .9, rx = x0 + w * (.3 + rnd() * .4), rz = z0 + d * (.35 + rnd() * .3); t.box(3.6, 3, 4.2, col('#8d8378'), { x: rx, y: H + 1.6, z: rz, c: .04 }).box(4, .25, 4.6, DK, { x: rx, y: H + 3.2, z: rz, c: .03 }); for (let n = 0; n < 2; n++) t.box(1.8, 1.3, 1.5, STL, { x: x0 + 2.5 + rnd() * (w - 5), y: H + .85, z: z0 + 2.5 + rnd() * (d - 5), c: .05 });
      if (rnd() < .45) { const u = x0 + 3.5 + rnd() * (w - 7), v = z0 + 3.5 + rnd() * (d - 7); for (const i of [-1.1, 1.1]) for (const j of [-1.1, 1.1]) t.box(.18, 3, .18, DK, { x: u + i, y: H + 1.5, z: v + j, c: 0 }); t.cyl(1.9, 1.8, 3.2, col('#7a5a3c'), { x: u, y: H + 4.6, z: v, up: 1, n: 16 }).cyl(.15, 2.1, 1.3, DK, { x: u, y: H + 6.85, z: v, up: 1, n: 16 }); } });
  };
  const put = (k, x, z, r, s = 1, far = 60, y = .12) => props.push({ k, far, x, z, c: 1, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(s, s, s)) });
  const tree = (k, x, z, H) => { const t = { k, x, z, H, r: rnd() * 6.283, c: .8 + rnd() * .3 }; trees.push(t); solid(x, z, 1, 1, 9); things.push({ kind: 'forest', tree: t, parts: [], boxes: [boxes[boxes.length - 1]] }); };
  const lamp = (x, z, r) => { put('lamp', x, z, r, 1.75, 120); const q = props[props.length - 1]; q.H = 6.8; q.r = r; solid(x, z, .5, .5, 6.5); things.push({ kind: 'lamp', tree: q, parts: [], boxes: [boxes[boxes.length - 1]] }); };
  const car = (x, z, r) => { if (near(x, z, 8)) return; put('car', x, z, r, 1.12, 90, .02); const al = Math.abs(Math.sin(r)) > .7; solid(x, z, al ? 4.8 : 2, al ? 2 : 4.8, 1.55); };

  /* 블록마다 인도와 건물 */
  BX.forEach(([x0, x1], i) => BZ.forEach(([z0, z1], j) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, kind = SPECIAL[`${i},${j}`]; chunks.set(`${i},${j}`, { x0, x1, z0, z1, park: kind === 'park' }); solid(cx, cz, x1 - x0, z1 - z0, .12);
    const hi = Math.max(0, 1 - Math.hypot(cx, cz) / 330), M = 4, X0 = x0 + M, X1 = x1 - M, Z0 = Math.max(z0 + M, -296), Z1 = Math.min(z1 - M, 296); // 인도 너비 4m
    if (kind === 'park') {
      for (let k = 0; k < 26; k++) { const a = x0 + 7 + rnd() * (x1 - x0 - 14), b = z0 + 7 + rnd() * (z1 - z0 - 14); if (Math.hypot(a - cx, b - cz) < 15 || Math.abs(a - cx) < 5 || Math.abs(b - cz) < 5 || trees.some(t => Math.hypot(t.x - a, t.z - b) < 7)) continue; tree(pick(['oak', 'oak2', 'ash', 'ginkgo']), a, b, 10 + rnd() * 4); }
      solid(cx, cz, 9, 9, 1.3); solid(cx, cz, 3.4, 3.4, 9); const q = B.wall; q.cyl(5.4, 5.8, .9, CON, { x: cx, y: .55, z: cz, up: 1, n: 32 }).cyl(4.9, 4.9, .1, col('#4f6a70'), { x: cx, y: 1.02, z: cz, up: 1, n: 32 }).box(3.4, 3, 3.4, CON, { x: cx, y: 1.6, z: cz, c: .15 }).box(2.2, 12, 2.2, tint(CON, 1.1), { x: cx, y: 9, z: cz, tx: .62, tz: .62, c: .05 }).box(1.36, 1.5, 1.36, tint(CON, 1.1), { x: cx, y: 15.7, z: cz, tx: .02, tz: .02, c: .01 });
      for (const [a, b] of [[-9, 0], [9, 0], [0, -9], [0, 9]]) lamp(cx + a * 1.6, cz + b * 1.6, 0); for (const [a, b] of [[-22, -18], [20, 22], [-20, 20], [22, -20]]) barrier(cx + a, cz + b, rnd() < .5); return;
    }
    if (kind === 'lot') { // 철거하고 남은 빈터: 엄폐물이 많은 싸움터
      house(X0, X0 + 24, Z0, Z0 + 24, 4 + Math.floor(rnd() * 2), 'brick'); house(X1 - 24, X1, Z1 - 24, Z1, 5, 'loft'); bus(cx, cz - 4); bus(cx + 18, cz - 22);
      for (let k = 0; k < 9; k++) { const a = X0 + 30 + rnd() * (X1 - X0 - 40), b = Z0 + 5 + rnd() * (Z1 - Z0 - 34); if (Math.hypot(a - cx, b - cz + 4) > 11 && Math.hypot(a - cx - 18, b - cz + 22) > 9) barrier(a, b, rnd() < .5); } for (let k = 0; k < 7; k++) car(X0 + 6 + k * 5.2, Z1 - 5 - (k % 2), .05 * (k % 3)); return;
    }
    if (kind === 'glass') { // 광장이 딸린 유리 고층
      const w = 38.4, H = (20 + Math.floor(rnd() * 14)) * 3.2 * (.85 + hi * .5); solid(cx, cz, w, 32, H); tower(B.glass, cx, cz, w, 32, Math.round(H / 3.2) * 3.2, col(pick(['#b9c6ca', '#a9b6c4', '#c6c2b4'])), 1); soft.push([cx - w / 2, cx + w / 2, cz - 16, cz + 16]);
      B.wall.box(w + 2.4, .9, 34.4, CON, { x: cx, y: 5.2, z: cz, c: .06 }); for (const e of [-1, 1]) for (let k = -2; k <= 2; k++) B.wall.box(1, 5, 1, tint(CON, .9), { x: cx + k * 9, y: 2.6, z: cz + e * 16.8, c: .05 });
      for (const a of [x0 + 6, x1 - 6]) for (let b = z0 + 12; b < z1 - 8; b += 14) tree(pick(['ash', 'ginkgo2']), a, b, 8 + rnd() * 2); for (const e of [-1, 1]) { barrier(cx - 24 * e, cz + e * 26, 0); barrier(cx + 12 * e, cz + e * 28, 0); } return;
    }
    // 두 줄로 늘어선 건물과 그 사이 골목
    for (const s of [0, 1]) {
      if ((s ? j === 2 : j === 3) || rnd() < .4) { row(X0, X1, s ? Z1 : Z0, s ? 1 : -1); continue; }
      const L = X1 - X0; let ws = pick(L >= 78 ? [[36, 36], [24, 48], [48, 24], [24, 24, 24]] : L >= 72 ? [[36, 36], [24, 48], [48, 24], [24, 24, 24]] : [[36, 24], [24, 36], [60]]), gap = (L - ws.reduce((a, b) => a + b, 0)) / Math.max(1, ws.length - 1); let a = X0; if (gap > 9) { a += (gap - 7) * (ws.length - 1) / 2; gap = 7; } if (gap < 5 && ws.length > 1) { a += gap * (ws.length - 1) / 2; gap = 0; }
      const dep = Z1 - Z0 > 74 ? 36 : 24; for (const w of ws) { const d = rnd() < .3 ? dep - 12 : dep, fl = Math.round(4 + rnd() * 4 + hi * (4 + rnd() * 8)); house(a, a + w, s ? Z1 - d : Z0, s ? Z1 : Z0 + d, fl, pick(hi > .55 ? ['loft', 'plaster', 'brick', 'loft'] : STY)); a += w + gap; }
    }
    for (let k = 0; k < 5; k++) put(pick(['bag', 'bag', 'can']), X0 + rnd() * (X1 - X0), cz + (rnd() - .5) * 3, rnd() * 6, 1.3, 40);
  }));
  // 가로등과 가로수, 세워 둔 차
  BX.forEach(([x0, x1], i) => BZ.forEach(([z0, z1], j) => {
    for (let x = x0 + 9; x < x1 - 4; x += 24) { lamp(x, z0 + 1.1, 0); lamp(x + 8, z1 - 1.1, 0); } for (let z = z0 + 20; z < z1 - 8; z += 26) { lamp(x0 + 1.1, z, 1.571); lamp(x1 - 1.1, z + 7, 1.571); }
    if (j === 2 || j === 3) for (let x = x0 + 17; x < x1 - 4; x += 16) tree(pick(['ginkgo', 'ginkgo2', 'ash']), x, j === 2 ? z1 - 2 : z0 + 2, 8 + rnd() * 2.5);
    put('hydrant', x0 + 2, z0 + 1, rnd() * 6, 1.3, 40); put('box', x1 - 6, z1 - 1.2, 0, 1.3, 40); put('can', x0 + 15, z1 - 1, rnd() * 6, 1.3, 40);
    for (const e of [0, 1]) for (let x = x0 + 8; x < x1 - 8; x += 7) if (rnd() < .16) car(x, e ? z1 + 1.9 : z0 - 1.9, 1.571 + (rnd() - .5) * .08); for (const e of [0, 1]) for (let z = z0 + 10; z < z1 - 8; z += 7) if (rnd() < .14) car(e ? x1 + 1.9 : x0 - 1.9, z, (rnd() - .5) * .08);
  }));
  // 큰길과 네거리의 엄폐물. 가운데(z -8~8)는 보스가 지나가므로 비운다
  for (const [x, z, r] of [[-250, 11, 0], [-230, -11, 0], [-170, 11, 0], [-140, -11, 0], [-70, 11, 0], [-44, -11, 0], [30, 11, 0], [62, -11, 0], [126, 11, 0], [160, -11, 0], [236, 11, 0], [262, -11, 0], [-204, 60, 1], [-100, -60, 1], [0, 60, 1], [-4, -62, 1], [92, 58, 1], [202, -58, 1], [-60, 105, 0], [56, 106, 0], [-150, -106, 0], [150, 105, 0], [0, 160, 1], [95, -160, 1], [-103, 160, 1], [202, 160, 1], [-204, -160, 1]]) barrier(x, z, r);
  bus(-120, 11.4); bus(146, -11.2); bus(50, -106); bus(-150, 106); bus(-40, 207); bus(150, -207);
  // 맵 밖을 막아 서는 건물들. 부딪힘과 상관없다
  for (const s of [-1, 1]) { for (let x = -330; x < 330; x += 36 + (rnd() < .4 ? 8 : 0)) { const w = pick([24, 36]); house(x, x + w, s > 0 ? 312 : -336, s > 0 ? 336 : -312, 6 + Math.floor(rnd() * 9), pick(STY), 1); } for (let z = -306; z < 290; z += 36 + (rnd() < .4 ? 8 : 0)) { const w = pick([24, 36]); house(s > 0 ? 312 : -336, s > 0 ? 336 : -312, z, z + w, 6 + Math.floor(rnd() * 9), pick(STY), 1); } }
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = 400 + rnd() * 110, w = 24 + rnd() * 16; tower(rnd() < .6 ? B.glassO : B.out, Math.cos(a) * r, Math.sin(a) * r, w, w * .8, Math.round((60 + rnd() * rnd() * 130) / 3.2) * 3.2, col('#a9b2b4'), 0); }
}

/* ---------- 그리기 ---------- */
const uC = { value: new THREE.Vector3(1e9, 0, 0) }, uR = { value: NEAR };
export class CityView {
  constructor(scene, data, tex, aniso, kit) {
    const g = new THREE.Group(); scene.add(g); this.at = new THREE.Vector3(1e9, 0, 0); this.far = NEAR; this.props = props; this.mats = [];
    for (const k in tex) { const t = tex[k]; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, aniso); t.colorSpace = /_(n|r)$/.test(k) ? THREE.NoColorSpace : THREE.SRGBColorSpace; }
    // 먼 벽: 판마다 네모 하나. 가까운 판은 꼭짓점을 한 점으로 모아 지우고 그 자리에 실제 모양을 그린다
    const by = new Map(); P.forEach(p => { const k = p.key + '|' + p.id; by.has(k) || by.set(k, []); by.get(k).push(p); }); const mat = {}, geo = {}; this.near = {}; this.cells = [...by.values()].map(L => ({ L, x0: Math.min(...L.map(p => p.x)), x1: Math.max(...L.map(p => p.x)), z0: Math.min(...L.map(p => p.z)), z1: Math.max(...L.map(p => p.z)) }));
    for (const s of STY) for (const q of ['mid', 'gr']) { const k = `${s}_${q}`, o = { map: tex[k], normalMap: tex[k + '_n'], roughnessMap: tex[k + '_r'], metalnessMap: tex[k + '_r'], roughness: 1, metalness: 1, envMapIntensity: 1.25, color: s === 'plaster' ? '#f4ece4' : '#ffffff' };
      const m = mat[k] = new THREE.MeshStandardMaterial({ ...o, vertexColors: true }); m.onBeforeCompile = z => { z.uniforms.uC = uC; z.uniforms.uR = uR; z.vertexShader = z.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pc;uniform vec3 uC;uniform float uR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(distance(pc,uC)<uR)transformed=pc;'); };
      const n = new THREE.MeshStandardMaterial(o); n.onBeforeCompile = z => { z.vertexShader = z.vertexShader.replace('#include <common>', '#include <common>\nattribute float row;').replace('#include <uv_vertex>', `#include <uv_vertex>\n${q === 'mid' ? 'vec2 rw=vec2(0.,row*.25);vMapUv+=rw;vNormalMapUv+=rw;vRoughnessMapUv+=rw;vMetalnessMapUv+=rw;' : ''}`); };
      const d = data[k], a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); a.setIndex(d.i); const b = a.toNonIndexed(); b.computeVertexNormals(); const pos = b.attributes.position, uv = new Float32Array(pos.count * 2); for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / PW; uv[i * 2 + 1] = pos.getY(i) / (q === 'mid' ? 12 : 3); } b.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); b.translate(-PW / 2, 0, 0);
      // 창 뒤가 비쳐 보이지 않게 막는 검은 판
      const N = 360, I = new THREE.InstancedMesh(b, n, N); b.setAttribute('row', new THREE.InstancedBufferAttribute(new Float32Array(N), 1)); I.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); I.count = 0; I.frustumCulled = false; I.receiveShadow = true; g.add(I); this.near[k] = I; this.mats.push(m, n); }
    const DIR = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]]; // 오른쪽(x, z), 바깥(x, z)
    for (const [k, L] of by) { const key = k.split('|')[0], mid = key.endsWith('mid'), p = [], n = [], u = [], c = [], e = [], ix = []; for (const q of L) { const [rx, rz, nx, nz] = DIR[q.f], h = PW / 2 * q.s, b = p.length / 3; for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(q.x + rx * h * i, q.y + FH * j, q.z + rz * h * i); n.push(nx, 0, nz); u.push((i + 1) / 2, mid ? (q.row + j) / 4 : j); c.push(q.c.r, q.c.g, q.c.b); e.push(q.x, q.y + 1.5, q.z); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); q.m = new THREE.Matrix4().makeBasis(new THREE.Vector3(rx, 0, rz).multiplyScalar(q.s), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz)).setPosition(q.x, q.y, q.z); q.nx = nx; q.nz = nz; }
      const a = new THREE.BufferGeometry(); for (const [nm, v, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3], ['pc', e, 3]]) a.setAttribute(nm, new THREE.Float32BufferAttribute(v, s)); a.setIndex(ix); const o = new THREE.Mesh(a, mat[key]); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; g.add(o); }
    const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...o }), tm = std({ map: tex.trim, normalMap: tex.trim_n }); for (const b of trimB.values()) { const o = new THREE.Mesh(b.geometry(), tm); o.castShadow = o.receiveShadow = true; g.add(o); }
    // 인도: 돌바닥 윗면과 턱
    { const p = new Builder(1 / 4.5), k = new Builder(.3), c = col('#d5d0c8'), V = (x, y, z) => new THREE.Vector3(x, y, z); for (const { x0, x1, z0, z1, park } of chunks.values()) { p.face([V(x0, .12, z1), V(x1, .12, z1), V(x1, .12, z0), V(x0, .12, z0)], c); const q = (a, b) => k.face([V(a[0], 0, a[1]), V(b[0], 0, b[1]), V(b[0], .125, b[1]), V(a[0], .125, a[1])], col('#a8a59d')); q([x0, z1], [x1, z1]); q([x1, z1], [x1, z0]); q([x1, z0], [x0, z0]); q([x0, z0], [x0, z1]); for (const [a, b, w, d] of [[(x0 + x1) / 2, z1, x1 - x0, .36], [(x0 + x1) / 2, z0, x1 - x0, .36], [x0, (z0 + z1) / 2, .36, z1 - z0], [x1, (z0 + z1) / 2, .36, z1 - z0]]) k.face([V(a - w / 2, .135, b + d / 2), V(a + w / 2, .135, b + d / 2), V(a + w / 2, .135, b - d / 2), V(a - w / 2, .135, b - d / 2)], col('#b9b6ae')); if (park) for (const [a, b] of [[x0 + 5, (x0 + x1) / 2 - 4], [(x0 + x1) / 2 + 4, x1 - 5]]) for (const [e, f] of [[z0 + 5, (z0 + z1) / 2 - 4], [(z0 + z1) / 2 + 4, z1 - 5]]) this.lawn = [...(this.lawn || []), [a, b, e, f]]; }
      const a = new THREE.Mesh(p.geometry(), std({ map: tex.pave, normalMap: tex.pave_n, roughness: .85 })), b = new THREE.Mesh(k.geometry(), tm); a.receiveShadow = b.receiveShadow = true; g.add(a, b);
      const l = new Builder(1 / 6); for (const [x0, x1, z0, z1] of this.lawn || []) l.face([V(x0, .16, z1), V(x1, .16, z1), V(x1, .16, z0), V(x0, .16, z0)], col('#c4cc96')); if (tex.grass && l.p.length) { const o = new THREE.Mesh(l.geometry(), std({ map: tex.grass, normalMap: tex.grass_n, roughness: 1 })); o.receiveShadow = true; g.add(o); } }
    this.road(g, tex); this.kit(g, tex, kit);
    // 작은 물건. 가까이 있는 것만 그린다
    this.inst = {}; for (const k of ['lamp', 'hydrant', 'car', 'bag', 'can', 'box']) { const d = data[k], a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); a.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); a.setAttribute('uv', new THREE.Float32BufferAttribute(d.u.map((v, i) => i % 2 ? 1 - v : v), 2)); a.setIndex(d.i); const n = props.filter(p => p.k === k).length, o = new THREE.InstancedMesh(a, new THREE.MeshStandardMaterial({ map: tex['p_' + k], color: k === 'car' ? new THREE.Color(2.6, 2.7, 2.9) : '#ffffff', roughness: k === 'car' ? .95 : .6, metalness: k === 'can' ? .6 : k === 'lamp' ? .35 : .05 }), n); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; g.add(o); this.inst[k] = o; }
    { const a = new THREE.CylinderGeometry(.06, .1, 3.6, 5, 1, true).translate(0, 1.8, 0), n = props.filter(p => p.k === 'lamp').length; const o = this.inst.pole = new THREE.InstancedMesh(a, new THREE.MeshStandardMaterial({ color: '#2c2f31', roughness: .7 }), n); o.count = 0; o.frustumCulled = false; g.add(o); }
    for (const k in this.near) for (const a of [this.near[k].instanceMatrix, this.near[k].instanceColor, this.near[k].geometry.attributes.row]) a.setUsage(THREE.DynamicDrawUsage); for (const k in this.inst) this.inst[k].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  // 키트 건물: 가까우면 실제 모양, 멀면 네 면을 구운 그림을 붙인 상자. 그림자는 늘 상자가 만든다
  kit(g, tex, data) {
    for (const k of ['metal', 'trim', 'brick']) for (const e of ['', '_n', '_r']) tex['k_' + k + e].flipY = false; tex.k_int.flipY = false;
    const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, geo = d => { const a = new THREE.BufferGeometry(), q = new Int16Array(un(d.p)), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] / 1000; a.setAttribute('position', new THREE.BufferAttribute(p, 3)); a.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(un(d.no)), 4, true)); a.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(un(d.uv)), 2)); const ix = new Uint32Array(un(d.i)); a.setIndex(new THREE.BufferAttribute(d.v < 65536 ? new Uint16Array(ix) : ix, 1)); return a; };
    const pbr = k => new THREE.MeshStandardMaterial({ map: tex['k_' + k], normalMap: tex['k_' + k + '_n'], roughnessMap: tex['k_' + k + '_r'], metalnessMap: tex['k_' + k + '_r'], roughness: 1, metalness: 1, envMapIntensity: 1.2, color: new THREE.Color(1.15, 1.15, 1.15) });
    const M = { metal: pbr('metal'), trim: pbr('trim'), brick: pbr('brick'), int: new THREE.MeshStandardMaterial({ map: tex.k_int, emissiveMap: tex.k_int, emissive: '#ffe2b8', emissiveIntensity: .22, roughness: .9 }), glass: new THREE.MeshStandardMaterial({ color: '#0e1214', transparent: true, opacity: .42, roughness: .08, metalness: .2, envMapIntensity: 2, depthWrite: false }), plain: new THREE.MeshStandardMaterial({ color: '#4b4946', roughness: .95 }), dark: new THREE.MeshBasicMaterial({ color: '#0b0b0c' }) };
    for (const m of [M.metal, M.trim, M.brick]) m.side = THREE.DoubleSide; const hide = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.K = {}; this.KL = kits; const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(KS, KS, KS);
    for (const b of kits) { const o = KB[b.k]; q.setFromAxisAngle(Y, b.q * Math.PI / 2); b.m = new THREE.Matrix4().compose(new THREE.Vector3(b.x, .12, b.z), q, S).multiply(new THREE.Matrix4().makeTranslation(-(o[0] + o[1]) / 2, 0, -(o[3] + o[4]) / 2)); }
    for (const k in KB) {
      const [x0, x1, H, z0, z1] = KB[k], n = kits.filter(b => b.k === k).length, w = x1 - x0, d = z1 - z0, T = 2 * (w + d), I = (a, m, c) => { const o = new THREE.InstancedMesh(a, m, c); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3).fill(1), 3); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.frustumCulled = false; g.add(o); return o; };
      // 먼 상자. 그림은 앞, 오른쪽, 뒤, 왼쪽 순서로 놓여 있고 맨 아래가 지붕
      const p = [], nn = [], u = [], ix = [], V0 = 124 / 1024, F = (A, N, uu) => { const b = p.length / 3; A.forEach((v, i) => { p.push(...v); nn.push(...N); u.push(...uu[i]); }); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }; let s = 0;
      for (const [a, b, N, l] of [[[x0, z1], [x1, z1], [0, 0, 1], w], [[x1, z1], [x1, z0], [1, 0, 0], d], [[x1, z0], [x0, z0], [0, 0, -1], w], [[x0, z0], [x0, z1], [-1, 0, 0], d]]) { const e = .0008, l0 = s / T + e, l1 = (s + l) / T - e; s += l; F([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], H, b[1]], [a[0], H, a[1]]], N, [[l0, V0 + .002], [l1, V0 + .002], [l1, .999], [l0, .999]]); }
      F([[x0, H, z1], [x1, H, z1], [x1, H, z0], [x0, H, z0]], [0, 1, 0], [[.01, .01], [.99, .01], [.99, .105], [.01, .105]]);
      const a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); a.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); a.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); a.setIndex(ix);
      const far = I(a, pbr(k), n), sh = new THREE.InstancedMesh(a, hide, n), near = Object.keys(data[k]).map(t => I(geo(data[k][t]), M[t], 14)); far.receiveShadow = true; far.material.color.setScalar(1.25); near.forEach(o => { o.receiveShadow = true; }); sh.castShadow = true; sh.frustumCulled = false; kits.filter(b => b.k === k).forEach((b, i) => sh.setMatrixAt(i, b.m)); g.add(sh); this.K[k] = { far, near };
    }
  }
  kitUpdate(p, far) {
    const N = {}, R = {}; for (const k in this.K) N[k] = R[k] = 0; for (const b of this.KL) { const K = this.K[b.k], r = Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.z0 - p.z, 0, p.z - b.z1)); if (far && r < far && N[b.k] < 14) { const i = N[b.k]++; for (const o of K.near) { o.setMatrixAt(i, b.m); o.setColorAt(i, b.c); } } else { const i = R[b.k]++; K.far.setMatrixAt(i, b.m); K.far.setColorAt(i, b.c); } }
    for (const k in this.K) { const K = this.K[k], set = (o, n) => { o.count = n; o.visible = n > 0; if (n) for (const [a, w] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } }; set(K.far, R[k]); for (const o of K.near) set(o, N[k]); }
  }
  road(g, tex) {
    const b = new Builder(.18), w = col('#d8d6cc'), y = col('#d9a93a'), q = (x, z, a, d, c) => b.face([new THREE.Vector3(x - a / 2, .03, z + d / 2), new THREE.Vector3(x + a / 2, .03, z + d / 2), new THREE.Vector3(x + a / 2, .03, z - d / 2), new THREE.Vector3(x - a / 2, .03, z - d / 2)], c);
    const SX = [], SZ = []; for (let i = 0; i < 5; i++) { SX.push([BX[i][1], BX[i + 1][0]]); SZ.push([BZ[i][1], BZ[i + 1][0]]); }
    for (const [x0, x1] of BX) for (const [a, c] of SZ) { const m = (a + c) / 2, wide = c - a > 25; for (const e of [-.22, .22]) q((x0 + x1) / 2, m + e, x1 - x0 - 12, .16, y); if (wide) for (const e of [-1, 1]) for (const l of [5.2, 10.4]) for (let x = x0 + 9; x < x1 - 8; x += 7) q(x, m + e * l, 3, .16, w); else for (const e of [-1, 1]) for (let x = x0 + 9; x < x1 - 8; x += 7) q(x, m + e * 4.6, 3, .14, w);
      for (const [x, s] of [[x0, 1], [x1, -1]]) { for (let z = a + 1; z < c - .5; z += 1.15) q(x + s * 2.2, z, 3, .58, w); q(x + s * 5, m - s * (c - a) / 4, .45, (c - a) / 2 - .6, w); } }
    for (const [z0, z1] of BZ) for (const [a, c] of SX) { const m = (a + c) / 2; for (const e of [-.22, .22]) q(m + e, (z0 + z1) / 2, .16, z1 - z0 - 12, y); for (const e of [-1, 1]) for (let z = z0 + 9; z < z1 - 8; z += 7) q(m + e * (c - a) / 4, z, .14, 3, w);
      for (const [z, s] of [[z0, 1], [z1, -1]]) { for (let x = a + 1; x < c - .5; x += 1.15) q(x, z + s * 2.2, .58, 3, w); q(m + s * (c - a) / 4, z + s * 5, (c - a) / 2 - .6, .45, w); } }
    // 도색은 아스팔트 결대로 벗겨져 보이게 한다
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.road, color: '#ffffff', roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.onBeforeCompile = z => { z.fragmentShader = z.fragmentShader.replace('#include <map_fragment>', 'vec3 tx=texture2D(map,vMapUv).rgb;float lm=dot(tx,vec3(.33)),pk=texture2D(map,vMapUv*.31).g;if(lm<.055+.05*smoothstep(.08,.14,pk))discard;diffuseColor.rgb*=.62+lm*1.6;'); };
    const o = new THREE.Mesh(b.geometry(), m); o.receiveShadow = true; o.renderOrder = 1; g.add(o);
    // 벽 밑 그늘과 길바닥 얼룩: 가장자리로 갈수록 옅어지는 검은 면
    const p = [], c = [], F = (v, a) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...v[i]); c.push(0, 0, 0, a[i]); } }, Y = .145; for (const [x0, x1, z0, z1] of soft) { const R = 2.6, k = .62, I = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], O = [[x0 - R, z1 + R], [x1 + R, z1 + R], [x1 + R, z0 - R], [x0 - R, z0 - R]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F([[O[i][0], Y, O[i][1]], [O[j][0], Y, O[j][1]], [I[j][0], Y, I[j][1]], [I[i][0], Y, I[i][1]]], [0, 0, k, k]); } }
    for (const { x0, x1, z0, z1 } of chunks.values()) for (const [a, e, s] of [[x0, x1, z1], [x0, x1, z0]]) { const d = s === z1 ? 1.1 : -1.1, v = [[a, .012, s], [e, .012, s], [e, .012, s + d], [a, .012, s + d]]; F(d > 0 ? [v[3], v[2], v[1], v[0]] : v, d > 0 ? [0, 0, .4, .4] : [.4, .4, 0, 0]); }
    const a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); a.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); const s = new THREE.Mesh(a, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); s.renderOrder = 1; s.userData.skip = 1; g.add(s);
    // 오래된 얼룩, 덧댄 자국
    const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'); for (let i = 0; i < 26; i++) { const u = 34 + Math.random() * 60, v = 34 + Math.random() * 60, r = 8 + Math.random() * 26, l = x.createRadialGradient(u, v, 0, u, v, r); l.addColorStop(0, 'rgba(255,255,255,.3)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, 128, 128); }
    let sd = 3; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, I = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ alphaMap: new THREE.CanvasTexture(k), color: '#15140f', transparent: true, depthWrite: false, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 420), M = new THREE.Matrix4(); for (let i = 0; i < 420; i++) { const al = R() < .55, st = al ? SZ[Math.floor(R() * 5)] : SX[Math.floor(R() * 5)], t = st[0] + R() * (st[1] - st[0]), u = (R() - .5) * 590, s = 2 + R() * 7; I.setMatrixAt(i, M.makeRotationY(R() * 6).scale(new THREE.Vector3(s, 1, s * (.4 + R() * .6))).setPosition(al ? u : t, .016 + (i % 9) * .001, al ? t : u)); } I.frustumCulled = false; I.receiveShadow = true; I.renderOrder = 1; g.add(I);
  }
  update(cam, far = NEAR) {
    const p = cam.position; if (this.far === far && !this.dirty && this.at.distanceTo(p) < 2) return; this.dirty = false; this.far = far; this.at.copy(p); uC.value.copy(p); uR.value = far; this.kitUpdate(p, far); const n = {}; for (const k in this.near) n[k] = 0; let T = 0;
    for (const c of this.cells) { if (p.x < c.x0 - far || p.x > c.x1 + far || p.z < c.z0 - far || p.z > c.z1 + far) continue; for (const q of c.L) { const dx = q.x - p.x, dy = q.y + 1.5 - p.y, dz = q.z - p.z; if (dx * dx + dy * dy + dz * dz >= far * far) continue; if (dx * q.nx + dz * q.nz > 0) continue; const I = this.near[q.key], i = n[q.key]; if (i >= 360) continue; I.setMatrixAt(i, q.m); I.setColorAt(i, q.c); I.geometry.attributes.row.setX(i, q.row); n[q.key]++; } }
    for (const k in n) { const I = this.near[k]; I.count = n[k]; I.visible = n[k] > 0; if (n[k]) for (const [a, w] of [[I.instanceMatrix, 16], [I.instanceColor, 3], [I.geometry.attributes.row, 1]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n[k] * w); a.needsUpdate = true; } T += n[k]; } this.panels = T;
    for (const k in this.inst) this.inst[k].count = 0; for (const q of this.props) { const r = Math.hypot(q.x - p.x, q.z - p.z), k = q.k === 'lamp' && r > 42 ? 'pole' : q.k; if (r > (k === 'pole' ? 210 : q.far)) continue; const I = this.inst[k]; I.setMatrixAt(I.count++, q.m); } for (const k in this.inst) { const I = this.inst[k]; I.visible = I.count > 0; if (I.count) { I.instanceMatrix.clearUpdateRanges(); I.instanceMatrix.addUpdateRange(0, I.count * 16); I.instanceMatrix.needsUpdate = true; } }
  }
}
