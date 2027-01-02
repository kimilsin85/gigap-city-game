// 여의도 공원: 산책로를 따라 숲, 광장, 연못, 잔디마당, 전통 마당이 이어지는 380m 전장
import { things } from './world.js';
import * as THREE from 'three';
import { col, tint } from './geo.js';
import { ROUTE } from './gangnam.js';
import { echo, gate, fold } from './wide.js';

export const wayZ = x => { let i = 1; while (i < ROUTE.length - 1 && ROUTE[i][0] < x) i++; const p = ROUTE[i - 1], q = ROUTE[i], t = Math.max(0, Math.min(1, (x - p[0]) / (q[0] - p[0]))); return p[1] + (q[1] - p[1]) * t; };
const PLAZA = [[-112, -58, -34, 34], [128, 176, -30, 30]], POND = [-20, 31, 19, 10.5], LAWN = [36, -28, 22, 15];
const inPond = (x, z, m = 0) => (z = fold(z, 48),  ((x - POND[0]) / (POND[2] + m)) ** 2 + ((z - POND[1]) / (POND[3] + m)) ** 2 < 1);
const paved = (x, z, m = 0) => (z = fold(z, 48), Math.abs(z - wayZ(x)) < 10.5 + m || PLAZA.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m));

export function park(h) {
  const { brk, B, solid, tower, barrier, bus, boxes, ramps, pads, roofs, rnd, W, D, trees, tufts } = h;
  const CON = col('#b4b1a6'), STONE = col('#9b978c'), DK = col('#2b2d30'), STL = col('#5c6166'), WOOD = col('#7a4c33'), RED = col('#8c3b2c'), TILE = col('#3b4248'), GRN = col('#3f6b58'), GRASS = col('#7d8250'), SOIL = col('#6d6548'), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const keep = [], free = (x, z, w, d) => keep.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);

  const strip = (x0, x1, z0, z1, H, n) => { const s = Math.sign(x1 - x0), L = Math.abs(x1 - x0); ramps.push(1); for (let i = 0; i < n; i++) { const a = x0 + s * L * i / n, b = x0 + s * L * (i + 1) / n; boxes.push({ x0: Math.min(a, b), x1: Math.max(a, b), y0: 0, y1: H * (i + .5) / n, z0, z1, ramp: 1 }); } };
  // 잔디 언덕: 양옆 비탈로 올라가 내려다보며 쏜다
  const mound = (x, z, w, d, H, r) => {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; solid(x, z, w, d, H, 0, 1); strip(a - r, a, c, e, H, 24); strip(b + r, b, c, e, H, 24); free(x, z, w + r * 2 + 5, d + 5); roofs.push({ x, y: H, z });
    const q = 2.2, f = (p, k) => B.turf.face(p, k), G = [tint(GRASS, .8), tint(GRASS, .8), GRASS, GRASS];
    f([V(a, H, e), V(b, H, e), V(b, H, c), V(a, H, c)], GRASS); f([V(a - r, 0, e), V(a, H, e), V(a, H, c), V(a - r, 0, c)], GRASS); f([V(b, H, e), V(b + r, 0, e), V(b + r, 0, c), V(b, H, c)], GRASS);
    for (const [s, o] of [[1, e], [-1, c]]) { const P = [V(a - r, 0, o + s * q * .2), V(a, 0, o + s * q), V(b, 0, o + s * q), V(b + r, 0, o + s * q * .2)], T = [V(a - r, 0, o), V(a, H, o), V(b, H, o), V(b + r, 0, o)]; for (let i = 0; i < 3; i++) { const u = [P[i], P[i + 1], T[i + 1], T[i]]; f(s > 0 ? u : u.reverse(), s > 0 ? G : [...G].reverse()); } }
    for (let i = 0; i < 7; i++) B.wall.box(.8 + rnd(), .5 + rnd() * .5, .8 + rnd(), STONE, { x: a + rnd() * w, y: .25, z: (rnd() < .5 ? e + 1.8 : c - 1.8), ry: rnd() * 3, rx: rnd() * .4, c: .12 });
  };
  // 정자: 기둥 사이로 지나다니고, 지붕에는 부스터로 오른다
  const pavilion = (x, z, w, d) => {
    solid(x, z, w + 1.6, d + 1.6, .7, 6.3, 1); solid(x, z, w + 3, d + 3, .5, 0, 1); roofs.push({ x, y: 7, z }); free(x, z, w + 9, d + 9);
    B.wall.box(w + 3, .5, d + 3, STONE, { x, y: .25, z, c: .06 }); const px = [-w / 2 + .5, w / 2 - .5], pz = [-d / 2 + .5, d / 2 - .5];
    for (const a of px) for (const b of pz) { solid(x + a, z + b, .8, .8, 6.3); B.prop.cyl(.34, .38, 5.8, RED, { x: x + a, y: 3.4, z: z + b, up: 1, n: 12 }).cyl(.52, .56, .4, STONE, { x: x + a, y: .7, z: z + b, up: 1, n: 10 }); }
    for (const b of pz) B.prop.box(w, .5, .34, GRN, { x, y: 6, z: z + b, c: .04 }).box(w, .16, .36, RED, { x, y: 5.6, z: z + b, c: 0 }); for (const a of px) B.prop.box(.34, .5, d, GRN, { x: x + a, y: 6, z, c: .04 }).box(.36, .16, d, RED, { x: x + a, y: 5.6, z, c: 0 });
    hanok(x, 6.3, z, w + 3.4, d + 3.4, 2.7);
  };
  // 기와지붕: 처마 끝이 들린 네 면
  const hanok = (x, y, z, w, d, H) => {
    const a = w / 2, b = d / 2, rl = Math.max(.6, a - b * .9), N = 8, lift = t => .95 * Math.pow(Math.abs(t), 3), T2 = tint(TILE, 1.5), edge = (s, i) => { const t = i / N * 2 - 1; return s < 2 ? V(x + a * t, y + .1 + lift(t), z + (s ? -b : b)) : V(x + (s === 2 ? a : -a), y + .1 + lift(t), z + b * t); }, top = (s, i) => { const t = i / N * 2 - 1; return s < 2 ? V(x + rl * t, y + H, z) : V(x + (s === 2 ? rl : -rl), y + H, z); }, mid = (p, q) => p.clone().lerp(q, .5).add(V(0, -.42, 0));
    for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) { const p = edge(s, i), q = edge(s, i + 1), P = top(s, i), Q = top(s, i + 1), m = mid(p, P), n = mid(q, Q), k = i % 2 ? TILE : tint(TILE, 1.18), F = (u, c) => B.prop.face(s === 0 || s === 3 ? u : u.reverse(), c); F([p, q, n, m], k); F([m, n, Q, P], tint(k, .9)); const lo = V(0, -.34, 0); F([p.clone().add(lo), q.clone().add(lo), q, p], T2); F([q.clone().add(lo), p.clone().add(lo), V(x + (p.x - x) * .8, y - .1, z + (p.z - z) * .8), V(x + (q.x - x) * .8, y - .1, z + (q.z - z) * .8)], GRN); }
    B.prop.box(rl * 2 + 1.4, .5, .5, T2, { x, y: y + H + .1, z, c: .1 }); for (const s of [-1, 1]) { B.prop.box(.45, .9, .5, T2, { x: x + s * (rl + .7), y: y + H + .4, z, c: .1 }); for (const e of [-1, 1]) { const p = V(x + s * rl, y + H, z), q = V(x + s * a, y + 1, z + e * b), l = p.distanceTo(q); B.prop.box(l, .26, .34, T2, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 - .02, z: (p.z + q.z) / 2, ry: -Math.atan2(q.z - p.z, q.x - p.x), c: .06, rz: Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)) }); } }
  };
  const wall = brk('wall', (x, z, L, along) => { const w = along ? 1 : L, d = along ? L : 1; solid(x, z, w, d, 2.7); free(x, z, w + 4, d + 4); B.wall.box(w, 1.1, d, STONE, { x, y: .55, z, c: .05 }).box(w - .1, 1.2, d - .1, col('#d6cdb8'), { x, y: 1.7, z, c: .02 }); B.prop.box(w + (along ? .7 : .2), .34, d + (along ? .2 : .7), TILE, { x, y: 2.46, z, c: .12 }); for (let i = 0; i < L / .55; i++) { const t = -L / 2 + .3 + i * .55; B.prop.box(along ? 1.76 : .16, .1, along ? .16 : 1.76, tint(TILE, 1.4), { x: x + (along ? 0 : t), y: 2.66, z: z + (along ? t : 0), c: 0 }); } });
  // 유리 카페: 평평한 옥상이 저격 자리
  const cafe = (x, z, w, d, s) => { solid(x, z, w, d, 5.4, 0, 0); roofs.push({ x, y: 5.4, z }); free(x, z, w + 6, d + 6); B.prop.box(w - .8, 4.6, d - .8, col('#33424a'), { x, y: 2.5, z, c: .02 }).box(w + 1.4, .5, d + 1.4, col('#d8d4c8'), { x, y: 5.15, z, c: .06 }).box(w, .4, d, STONE, { x, y: .2, z, c: .03 }); for (let i = 0; i <= w / 2; i++) B.prop.box(.14, 4.6, d - .6, STL, { x: x - w / 2 + .4 + i * (w - .8) / (w / 2), y: 2.7, z, c: 0 }); B.prop.box(w * .5, 1, .3, col('#6a3d2a'), { x, y: 4.2, z: z + s * (d / 2 - .1), c: .04 }); B.glow.box(w - 2, .14, .2, col('#ffd9a0', 2.4), { x, y: 4.75, z: z + s * (d / 2 + .3), c: 0 }); for (let i = 0; i < 3; i++) { const q = x - w / 3 + i * w / 3, r = z + s * (d / 2 + 3); B.prop.cyl(.05, .05, 2.4, STL, { x: q, y: 1.2, z: r, up: 1, n: 6 }).cyl(.1, 1.5, .7, col(['#c5492f', '#e4dcc6', '#2f6b57'][i]), { x: q, y: 2.5, z: r, up: 1, n: 8 }).cyl(.6, .6, .08, WOOD, { x: q, y: .9, z: r, up: 1, n: 10 }); } };

  /* 문화의 마당: 전시된 수송기와 무대 */
  plane(B, solid, -92, 23); free(-92, 23, 34, 24);
  solid(-72, -25, 16, 9, 1.6, 0, 1); free(-72, -25, 24, 16); B.wall.box(16, 1.6, 9, CON, { x: -72, y: .8, z: -25, c: .05 }); solid(-72, -29, 16, .8, 6.6, 1.6); B.prop.box(16, 6.6, .7, DK, { x: -72, y: 4.9, z: -29, c: .05 }); for (const s of [-1, 1]) B.prop.box(.7, 8.6, .7, STL, { x: -72 + s * 8, y: 4.3, z: -28.4, c: 0 }).box(.6, .6, 8, STL, { x: -72 + s * 8, y: 8.4, z: -25, c: 0 }); B.prop.box(16.6, .6, .6, STL, { x: -72, y: 8.4, z: -21, c: 0 }); for (let i = 0; i < 6; i++) B.glow.box(.5, .3, .5, col('#ffe0b0', 3), { x: -78.5 + i * 2.6, y: 7.95, z: -21, c: 0 });
  for (const [x, z, r] of [[-104, -8, 1], [-66, 12, 0], [-104, -26, 0], [-60, 26, 1], [-94, 6, 0], [136, 14, 1], [150, -16, 0], [146, 22, 0], [166, -20, 1], [58, -12, 1], [10, 13, 0], [-44, -13, 0], [100, 12, 0], [-130, 12, 0], [-150, -12, 0], [28, -8, 0], [-28, 11, 0], [82, -11, 0]]) { barrier(x, z, r); free(x, z, 9, 9); }
  bus(-160, 9); bus(118, -9.5); free(-160, 9, 16, 8); free(118, -9.5, 16, 8);
  // 산책로 화단: 긴 길에서 몸을 숨길 자리
  const PL = []; for (const [x, s] of [[-50, 1], [-36, -1], [-22, 1], [-8, -1], [8, 1], [22, -1], [38, 1], [52, -1], [-124, 1], [-170, -1], [66, 1], [106, -1], [122, 1]]) { const z = wayZ(x) + s * 6.4; solid(x, z, 5.4, 3.4, 2.5); free(x, z, 8, 6); B.wall.box(5.4, 1.3, 3.4, STONE, { x, y: .65, z, c: .08 }).box(5.7, .2, 3.7, tint(STONE, 1.2), { x, y: 1.35, z, c: .05 }); PL.push([x, z]); }
  /* 언덕, 정자, 카페 */
  mound(-22, -29, 15, 11, 3.6, 9); mound(88, 31, 14, 10, 3.4, 8); mound(-140, 29, 15, 11, 3.8, 9); mound(152, -38, 10, 7, 3, 6);
  pavilion(12, 33, 8, 7); pavilion(96, -30, 9, 7); pavilion(-140, -30, 8, 7); cafe(62, 34, 14, 8, -1); cafe(-52, -36, 13, 8, 1); cafe(8, -38, 12, 7, 1);
  wall(76, -22, 14, 0); wall(114, -22, 12, 0); wall(68, -31, 14, 1); wall(122, -31, 14, 1); wall(84, -44, 18, 0);
  // 솟을대문
  { const x = 95, z = -17.4; for (const s of [-1, 1]) { solid(x + s * 5, z, 1.2, 1.2, 6.6); free(x, z, 16, 6); B.prop.cyl(.42, .46, 6.6, RED, { x: x + s * 5, y: 3.3, z, up: 1, n: 12 }); } solid(x, z, 12, 3, .6, 6.6, 1); B.prop.box(11, .6, .6, GRN, { x, y: 6.3, z, c: .05 }).box(11, .2, .7, RED, { x, y: 5.9, z, c: 0 }); hanok(x, 6.8, z, 14, 4.6, 1.8); }
  /* 연못: 얕아서 걸어 건널 수 있다 */
  { const [cx, cz, a, b] = POND, n = 40, P = (i, k, y) => V(cx + Math.cos(i / n * 6.2832) * a * k * (1 + .07 * Math.sin(i * .9)), y, cz + Math.sin(i / n * 6.2832) * b * k * (1 + .07 * Math.sin(i * .9))); const w = col('#ffffff'); for (let i = 0; i < n; i++) { B.water.face([V(cx, .07, cz), P(i, 1, .07), P(i + 1, 1, .07)].reverse(), w); const q = P(i, 1.03, 0); if (i % 4 !== 1) B.wall.box(.9 + rnd() * 1.1, .4 + rnd() * .6, .8 + rnd() * .8, tint(STONE, .75 + rnd() * .4), { x: q.x, y: .18, z: q.z, ry: rnd() * 3, rx: rnd() * .3, c: .16 }); }
    for (let i = 0; i < 46; i++) { const t = rnd() * 6.28, k = .55 + rnd() * .4; B.leaf.cyl(.35 + rnd() * .4, .3, .05, col('#5f7a3c', .8 + rnd() * .5), { x: cx + Math.cos(t) * a * k, y: .1, z: cz + Math.sin(t) * b * k, up: 1, n: 8 }); } for (let i = 0; i < 110; i++) { const t = rnd() * 6.28, k = .9 + rnd() * .13; B.leaf.box(.05, 1.2 + rnd() * 1.1, .05, col('#8a8a4c', .8 + rnd() * .5), { x: cx + Math.cos(t) * a * k, y: .7, z: cz + Math.sin(t) * b * k, rx: (rnd() - .5) * .3, rz: (rnd() - .5) * .3, c: 0 }); }
    // 나무 다리
    B.prop.box(3.4, .22, 25, WOOD, { x: cx + 5, y: .42, z: cz, c: .03 }); solid(cx + 5, cz, 3.4, 25, .5, 0, 1); for (const s of [-1, 1]) { B.prop.box(.12, .12, 25, WOOD, { x: cx + 5 + s * 1.6, y: 1.45, z: cz, c: 0 }); for (let i = -5; i <= 5; i++) B.prop.box(.14, 1.1, .14, WOOD, { x: cx + 5 + s * 1.6, y: .95, z: cz + i * 2.45, c: 0 }); } }
  /* 산책로 등, 의자, 표지 */
  for (let x = -182, i = 0; x < 186; x += 13, i++) { const s = i % 2 ? 1 : -1, z = wayZ(x) + s * 11.6; if (Math.abs(x - 95) < 8 && s < 0) continue; B.prop.cyl(.08, .13, 5.6, DK, { x, y: 2.8, z, up: 1, n: 7 }).cyl(.42, .2, .3, DK, { x, y: 5.75, z, up: 1, n: 9 }); B.glow.cyl(.2, .26, .5, col('#ffe2b0', 2.6), { x, y: 5.4, z, up: 1, n: 9 }); const bx = x + 5; B.prop.box(2, .1, .6, WOOD, { x: bx, y: .5, z, c: .02 }).box(2, .5, .08, WOOD, { x: bx, y: .9, z: z + s * .3, rx: s * .15, c: .02 }); for (const e of [-.8, .8]) B.prop.box(.08, .5, .5, STL, { x: bx + e, y: .25, z, c: 0 }); }
  for (const [x, z] of [[-86, -14], [-36, -38], [40, 26], [-10, 18], [120, 34], [146, -24], [-170, -30], [36, -40]]) { pads.push({ x, z, r: 4.6 }); free(x, z, 13, 13); B.prop.cyl(4.6, 4.8, .14, col('#4b5257'), { x, y: .07, z, up: 1, n: 18 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; B.glow.box(.2, 1.6, .2, col('#7dffc0', 3), { x: x + Math.cos(a) * 4.7, y: .9, z: z + Math.sin(a) * 4.7, c: 0 }); } }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = 134 + i * 8, z = s * 28; B.prop.cyl(.09, .13, 12, col('#c9ccca'), { x, y: 6, z, up: 1, n: 8 }).box(2.6, 1.6, .05, col(['#c5492f', '#e6e0cf', '#2f6b8f', '#d9a441', '#3f7a55'][i]), { x: x + 1.4, y: 10.8, z, rz: -.08, c: 0 }); }
  gate('park', B, solid, col);
  free(73, 0, 28, 40); free(-73, 0, 28, 40);                                              // 팀전 출격 자리
  { const [x, z, w, d] = LAWN; free(x, z, w, d); }

  for (const c of [-70, 36]) free(c, 0, 21, 96); free(-125, 0, 26, 24); free(125, 0, 26, 24); // 세로로 잇는 길과 출격 자리
  echo(h, 48, wayZ, (x, z) => x > -112 && x < -72 && z > 5 || x > -84 && x < -60 && z < -18);
  /* 나무 */
  const plant = (k, x, z, H, hit = 1) => { trees.push({ k, x, z, H, r: rnd() * 6.283, c: .82 + rnd() * .36 }); if (hit) { const q = k[0] === 'g' ? .95 : k === 'pine' ? 1 : 1.25; solid(x, z, q, q, 9); things.push({ kind: 'forest', tree: trees[trees.length - 1], parts: [], boxes: [boxes[boxes.length - 1]] }); } };
  const placed = [], near = (x, z, r) => placed.some(p => Math.hypot(p[0] - x, p[1] - z) < r), clear = (x, z) => { const q = fold(z, 48); return !keep.some(b => x > b[0] && x < b[1] && q > b[2] && q < b[3]) && !inPond(x, z, 2.2); };
  for (const [x, z] of PL) for (const e of [-1.5, 0, 1.5]) { plant('bush', x + e, z, 2.3 + rnd() * .4, 0); trees[trees.length - 1].y = 1; }
  // 은행나무 가로수
  for (const k of [0, -96, 96]) for (let x = -184; x < 186; x += 9.5) for (const s of [-1, 1]) { const z = wayZ(x) + s * 14.6 + k; if (Math.abs(z) > D - 2 || !clear(x, z) || PLAZA.some(p => x > p[0] && x < p[1])) continue; plant(rnd() < .5 ? 'ginkgo' : 'ginkgo2', x, z, 12.5 + rnd() * 3); placed.push([x, z]); }
  for (let i = 0; i < 9000; i++) { const x = (rnd() - .5) * 2 * (W - 3), z = (rnd() - .5) * 2 * (D - 2.5); if (paved(x, z, 3.6) || !clear(x, z) || near(x, z, Math.abs(z) > 48 ? 11.5 : 9)) continue; placed.push([x, z]); const P = x > 58 && x < 130 ? .62 : x < -118 ? .3 : .12, r = rnd(); r < P ? plant('pine', x, z, 13 + rnd() * 5) : r < P + .3 ? plant('ginkgo', x, z, 12 + rnd() * 4) : r < P + .6 ? plant(rnd() < .5 ? 'oak' : 'oak2', x, z, 13 + rnd() * 4) : plant('ash', x, z, 14 + rnd() * 4); }
  for (let i = 0; i < 260; i++) { const x = (rnd() - .5) * 2 * W, z = (rnd() - .5) * 2 * D; if (paved(x, z, 1) || !clear(x, z) || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.4)) continue; plant('bush', x, z, 1.5 + rnd() * 1.1, 0); }
  // 담 밖 숲
  for (let i = 0; i < 1500; i++) { const e = 34, x = (rnd() - .5) * 2 * (W + e), z = (rnd() - .5) * 2 * (D + e); if (Math.abs(x) < W + 5 && Math.abs(z) < D + 5 || near(x, z, 8.5)) continue; placed.push([x, z]); const r = rnd(); plant(r < .3 ? 'ginkgo2' : r < .5 ? 'pine' : r < .75 ? 'oak' : 'ash', x, z, 14 + rnd() * 6, 0); }
  // 풀
  for (let i = 0; i < 16000 && tufts.length < 10500; i++) { const x = (rnd() - .5) * 2 * (W + 4), z = (rnd() - .5) * 2 * (D + 5); if (paved(x, z, .3) || inPond(x, z, .6)) continue; const y = roofs.reduce((v, r) => v, 0); tufts.push([x, y, z, .7 + rnd() * .8, rnd() * 3.14]); }

  /* 낮은 울타리와 바깥 여의도 */
  for (const s of [-1, 1]) { for (let x = -W; x <= W; x += 4) B.prop.box(.16, 1.8, .16, DK, { x, y: .9, z: s * (D + .4), c: 0 }); for (const y of [.5, 1.6]) B.prop.box(W * 2, .1, .08, DK, { y, z: s * (D + .4), c: 0 }); for (let z = -D; z <= D; z += 4) B.prop.box(.16, 1.8, .16, DK, { x: s * (W + .4), y: .9, z, c: 0 }); for (const y of [.5, 1.6]) B.prop.box(.08, .1, D * 2, DK, { x: s * (W + .4), y, z: 0, c: 0 }); }
  for (const s of [-1, 1]) for (let x = -W - 60; x < W + 60;) { const w = 22 + rnd() * 20, H = 32 + Math.floor(rnd() * 16) * 3.2; tower(rnd() < .65 ? B.glassO : B.out, x + w / 2, s * (D + 62 + rnd() * 14), w, 22, H, col(rnd() < .5 ? '#b9c2c0' : '#c3bba6'), 1); x += w + 8 + rnd() * 16; }
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, r = 1 + rnd(), w = 20 + rnd() * 20; tower(rnd() < .6 ? B.glassO : B.out, Math.cos(a) * (270 + r * 70), Math.sin(a) * (170 + r * 90), w, w * .8, Math.round((40 + rnd() * rnd() * 110) / 3.2) * 3.2, col('#aab3b0'), 0); }
  { const g = col('#e0a552', 1.15); for (const [w, y0, H] of [[34, 0, 60], [30, 60, 70], [26, 130, 62]]) B.glassO.box(w, H, w * .62, g, { x: 150, y: y0 + H / 2, z: -232, c: 0 }); for (const s of [-1, 1]) B.glassO.box(9, 176, 20, tint(g, .8), { x: 150 + s * 15, y: 88, z: -232, c: 0 }); } // 강변의 금빛 고층 탑
  { const x = -262, z = 6, c = col('#cfc9b8'); B.far.box(34, 24, 120, c, { x, y: 12, z, c: 0 }).box(40, 3, 128, tint(c, .8), { x, y: 25, z, c: 0 }); for (let i = 0; i < 12; i++) B.far.box(2.2, 24, 2.2, tint(c, 1.1), { x: x + 19, y: 12, z: z - 55 + i * 10, c: 0 }); for (let i = 0; i < 6; i++) { const r = 25 * Math.cos(i * .26), q = 25 * Math.cos((i + 1) * .26); B.far.cyl(q, r, 3.4, col('#6f9a8c', .95 + i * .04), { x, y: 28 + i * 3.3, z, up: 1, n: 22 }); } } // 멀리 보이는 둥근 지붕 의사당
}

// 전시된 옛 수송기: 날개와 동체가 엄폐물이 된다
function plane(B, solid, x, z) {
  const A = col('#a9adaa', 1.05), D = tint(A, .6), G = col('#33383b'), q = B.prop, y = 3.4; solid(x, z, 21, 3, 5); solid(x + 1.5, z, 5, 27, 1, 2.6, 1);
  q.cyl(1.45, 1.45, 13, A, { x: x + 1, y, z, ry: Math.PI / 2, n: 16 }).cyl(1.45, .5, 3, A, { x: x + 8.9, y: y - .1, z, ry: Math.PI / 2, n: 16 }).cyl(.45, 1.45, 7, A, { x: x - 8.9, y: y + .2, z, ry: Math.PI / 2, n: 16 }).box(1.6, .7, 1.9, G, { x: x + 7.4, y: y + 1.1, z, c: .2, tx: .6 });
  q.box(4.6, .4, 28, A, { x: x + 1.5, y: y - .8, z, c: .12, tx: .8 }).box(2.6, .22, 9.6, A, { x: x - 10.6, y: y + .7, z, c: .08 }).box(3, 4, .24, A, { x: x - 10.6, y: y + 2.4, z, c: .08, tx: .5 }).box(3.02, .9, .26, col('#3f6fae'), { x: x - 10.7, y: y + 2.7, z, c: 0, tx: .7 });
  for (const s of [-1, 1]) { q.cyl(.85, .7, 3.6, D, { x: x + 3.4, y: y - .6, z: z + s * 4.6, ry: Math.PI / 2, n: 14 }).cyl(.2, .2, .7, G, { x: x + 5.5, y: y - .6, z: z + s * 4.6, ry: Math.PI / 2, n: 8 }); for (let i = 0; i < 3; i++) q.box(.1, 1.7, .26, G, { x: x + 5.6, y: y - .6 + Math.cos(i * 2.094) * .85, z: z + s * 4.6 + Math.sin(i * 2.094) * .85, rx: i * 2.094, c: 0 }); q.cyl(.62, .62, .42, G, { x: x + 3.2, y: .62, z: z + s * 4.6, n: 14 }).box(.24, 1.9, .24, D, { x: x + 3.2, y: 1.6, z: z + s * 4.6, c: 0 }); for (let i = 0; i < 6; i++) q.box(.5, .42, .06, G, { x: x + 4.6 - i * 1.7, y: y + .45, z: z + s * 1.42, c: 0 }); q.box(9, .24, .04, col('#3f6fae'), { x, y: y - .1, z: z + s * 1.47, c: 0 }); }
}

// 바닥: 산책로 포장, 자전거길, 광장 무늬
export function parkPaint(x, W, D, rnd) {
  const way = (o, w, c, dash) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'round'; if (dash) x.setLineDash(dash); x.beginPath(); for (let a = -W; a <= W; a += 2) x.lineTo(a, wayZ(a) + o); x.stroke(); x.setLineDash([]); };
  way(0, 22, 'rgba(64,56,42,.55)'); way(0, 20.6, '#8b867b'); way(-6.2, 5, '#7d4a3a'); way(-6.2, .22, 'rgba(240,226,190,.8)', [2.4, 2.4]);
  x.fillStyle = '#918c80'; for (const [a, b, c, d] of PLAZA) x.fillRect(a, c, b - a, d - c);
  x.save(); x.beginPath(); for (const [a, b, c, d] of PLAZA) x.rect(a, c, b - a, d - c); x.clip(); for (const [a, b, c, d] of PLAZA) { for (let i = a; i < b; i += 3) for (let j = c; j < d; j += 3) { const k = rnd(); x.fillStyle = k < .3 ? 'rgba(60,56,50,.16)' : k > .75 ? 'rgba(230,222,204,.14)' : 'rgba(0,0,0,0)'; x.fillRect(i, j, 3, 3); } x.strokeStyle = 'rgba(48,44,38,.45)'; x.lineWidth = .07; for (let i = a; i < b; i += 1.5) { x.beginPath(); x.moveTo(i, c); x.lineTo(i, d); x.stroke(); } for (let j = c; j < d; j += 1.5) { x.beginPath(); x.moveTo(a, j); x.lineTo(b, j); x.stroke(); } const cx = (a + b) / 2; for (const [r, k] of [[13, 'rgba(120,66,50,.5)'], [9, 'rgba(226,216,194,.35)'], [5, 'rgba(120,66,50,.5)']]) { x.strokeStyle = k; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, 0, r, 0, 7); x.stroke(); } } x.restore();
  x.strokeStyle = 'rgba(48,44,38,.3)'; x.lineWidth = .06; for (let a = -W; a < W; a += 1.6) { const z = wayZ(a); x.beginPath(); x.moveTo(a, z - 3.6); x.lineTo(a, z + 10.2); x.stroke(); } for (let o = -3.6; o < 10.4; o += 1.6) way(o, .06, 'rgba(48,44,38,.3)');
  // 숲길: 산책로에서 갈라져 나가는 흙길
  x.lineCap = 'round'; for (const [w, c] of [[4.6, 'rgba(112,98,72,.5)'], [3.4, 'rgba(142,124,92,.75)']]) { x.strokeStyle = c; x.lineWidth = w; for (const P of [[[-170, 8], [-164, 30], [-112, 38], [-62, 38], [-46, 10]], [[-172, -8], [-160, -22], [-116, -40], [-60, -44], [-40, -10]], [[-6, 10], [2, 26], [28, 40], [50, 24], [52, 14]], [[-4, -10], [0, -28], [24, -44], [60, -40], [60, -10]], [[95, -10], [95, -30], [106, -42], [130, -40], [134, -12]], [[70, 12], [74, 24], [100, 42], [128, 36], [130, 10]]]) { x.beginPath(); x.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) x.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); x.lineTo(...P[P.length - 1]); x.stroke(); } }
  { const [a, b, r, q] = POND; const g = x.createRadialGradient(0, 0, .8, 0, 0, 1.16); g.addColorStop(0, 'rgba(58,50,34,.9)'); g.addColorStop(1, 'rgba(58,50,34,0)'); x.save(); x.translate(a, b); x.scale(r, q); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1.2, 0, 7); x.fill(); x.restore(); }
  for (let i = 0; i < 34; i++) { const a = (rnd() - .5) * 2 * W, b = (rnd() - .5) * 70, r = 1.6 + rnd() * 3.4, g = x.createRadialGradient(a, b, r * .15, a, b, r); g.addColorStop(0, 'rgba(18,14,10,.75)'); g.addColorStop(.55, 'rgba(34,28,20,.4)'); g.addColorStop(1, 'rgba(34,28,20,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
  // 떨어진 은행잎
  for (let i = 0; i < 9000; i++) { const a = (rnd() - .5) * 2 * W, b = wayZ(a) + (rnd() - .5) * 2 * (4 + 12 * Math.sqrt(rnd())); x.fillStyle = ['rgba(214,164,48,.8)', 'rgba(178,120,40,.75)', 'rgba(150,84,40,.7)'][i % 3]; x.fillRect(a, b, .16 + rnd() * .14, .12 + rnd() * .1); }
}

/* ---------- 나무 그리기 ---------- */
// ez-tree(MIT)로 만든 나무 7종을 미리 가볍게 줄여 trees.json에 담았다. 같은 나무는 한 번에 그리고, 먼 나무는 잎과 가지를 줄인 모양으로 바꾼다
const KIND = ['ginkgo', 'ginkgo2', 'oak', 'oak2', 'ash', 'pine', 'bush'], dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const TINT = { ginkgo: '#fff0c8', ginkgo2: '#ffe2b0', oak: '#c9c98e', oak2: '#d8b483', ash: '#b9cc9c', pine: '#a9c2a0', bush: '#b4c48e' }, BARK = { ginkgo: '#b3a893', ginkgo2: '#a89c88', oak: '#a08a72', oak2: '#a08a72', ash: '#9a8b78', pine: '#a8785a', bush: '#8a7864' };
export class Forest {
  constructor(scene, data, tex, trees, tufts) {
    this.t = trees; this.time = { value: 0 }; this.meshes = {}; this.at = new THREE.Vector3(1e9, 0, 0); this.dir = new THREE.Vector3(); this.age = 9; this.far = 32; const time = this.time;
    const wind = s => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;transformed.xz+=vec2(sin(uT*1.3+ph),cos(uT*1.1+ph))*.011*position.y+vec2(sin(uT*3.1+position.y*19.+ph),cos(uT*2.7+position.x*23.))*.0035;\n#endif'); };
    // 카메라 바로 앞의 잎은 비쳐 보이게 해서 시야를 가리지 않는다
    const lm = new THREE.MeshStandardMaterial({ map: tex.leaf, alphaTest: .42, side: THREE.DoubleSide, roughness: .86, envMapIntensity: .75 }); lm.onBeforeCompile = s => { wind(s); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nfloat cd=length(vViewPosition);if(cd<12.&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>smoothstep(5.,12.,cd))discard;'); };
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.leaf, alphaTest: .42, side: THREE.DoubleSide }), bm = new THREE.MeshStandardMaterial({ map: tex.bark, roughness: .95 }); bm.onBeforeCompile = s => { wind(s); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nfloat cd=length(vViewPosition);if(cd<8.&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>smoothstep(3.,8.,cd))discard;'); }; this.mats = [lm, dm, bm];
    for (const k of KIND) {
      const n = trees.filter(t => t.k === k).length; if (!n) continue; const d = data[k], S = 1 / 16000, P = Float32Array.from(dec(d.b, Int16Array), v => v * S), U = Float32Array.from(dec(d.u, Uint8Array), v => v / 255), I = dec(d.i, Uint16Array), L = Float32Array.from(dec(d.l, Int16Array), v => v * S);
      for (let i = 1; i < U.length; i += 2) U[i] = P[i / 2 * 3 - .5 + 0 | 0] * 5; for (let i = 0; i < U.length / 2; i++) { U[i * 2] *= 2; U[i * 2 + 1] = P[i * 3 + 1] * 5; }
      const bark = f => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I.slice(0, Math.floor(I.length / 3 * f) * 3), 1)); g.computeVertexNormals(); return g; };
      const leaf = (step, grow) => { // step개마다 한 묶음(잎 두 장)만 남기고 그만큼 키운다
        const q = Math.floor(L.length / 24), p = [], nr = [], uv = [], ix = [], c = new THREE.Vector3(), v = new THREE.Vector3(), u0 = (d.leaf % 2) * .5 + .003, v0 = .5 - (d.leaf >> 1) * .5 + .003, z = .494;
        for (let i = 0; i < q; i += step) { c.set(0, 0, 0); for (let j = 0; j < 8; j++) c.add(v.fromArray(L, (i * 8 + j) * 3)); c.divideScalar(8); const b = p.length / 3; for (let j = 0; j < 8; j++) { v.fromArray(L, (i * 8 + j) * 3).sub(c).multiplyScalar(grow).add(c); p.push(v.x, v.y, v.z); v.y -= .5; v.y += .22; v.normalize(); nr.push(v.x, v.y, v.z); const [a, e] = [[0, 1], [0, 0], [1, 0], [1, 1]][j % 4]; uv.push(u0 + a * z, v0 + e * z); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 4, b + 5, b + 6, b + 4, b + 6, b + 7); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
      };
      const mk = (g, m, near, lf) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.count = 0; o.castShadow = near; o.receiveShadow = true; if (lf) { o.customDepthMaterial = dm; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); } scene.add(o); return o; };
      this.meshes[k] = { near: [mk(bark(1), bm, true), mk(leaf(1, 1), lm, true, 1)], far: [mk(bark(k === 'bush' ? .1 : .22), bm, false), mk(leaf(3, 1.75), lm, false, 1)], c: new THREE.Color(TINT[k]) }; for (const s of ['near', 'far']) { const o = this.meshes[k][s][0]; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); const c = new THREE.Color(BARK[k]); for (let i = 0; i < n; i++) o.setColorAt(i, c); }
    }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(); for (const t of trees) { t.m = M.compose(p.set(t.x, t.y || -.1, t.z), q.setFromAxisAngle(Y, t.r), s.set(t.H, t.H, t.H)).clone(); }
    // 풀 포기
    const gp = [], gc = [], A = new THREE.Color('#8a8a4a'), Z = new THREE.Color('#c9bd74'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + i * .035, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .022, h = .2 + (i % 4) * .07; gp.push(x - Math.sin(a) * w, 0, z + Math.cos(a) * w, x + Math.sin(a) * w, 0, z - Math.cos(a) * w, x * 1.35, h, z * 1.35); for (const c of [A, A, Z]) gc.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(gp.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); const gm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }); this.mats.push(gm);
    this.grass = new THREE.InstancedMesh(g, gm, tufts.length); this.grass.frustumCulled = false; this.grass.receiveShadow = true; tufts.forEach(([x, y, z, k, r], i) => this.grass.setMatrixAt(i, M.compose(p.set(x, y, z), q.setFromAxisAngle(Y, r), s.set(k * 1.3, k, k * 1.3)))); scene.add(this.grass);
  }
  // 카메라가 움직이거나 돌았을 때만 어느 나무를 자세히 그릴지 다시 고른다
  update(cam, dt) {
    this.time.value += dt; this.age += dt; const p = cam.position, d = _d.set(0, 0, -1).applyQuaternion(cam.quaternion); if (this.age < .12 || (this.at.distanceTo(p) < 1.5 && this.dir.dot(d) > .995)) if (!this.dirty) return; this.dirty = false; this.at.copy(p); this.dir.copy(d); this.age = 0;
    const l = Math.hypot(d.x, d.z) || 1, fx = d.x / l, fz = d.z / l, up = Math.abs(d.y) > .6, cs = -.05 + Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * .00873) * cam.aspect) + .22)); for (const k in this.meshes) { const m = this.meshes[k]; m.i = m.j = 0; }
    for (const t of this.t) { const dx = t.x - p.x, dz = t.z - p.z, r = Math.hypot(dx, dz); if (r > 34 && !up && (dx * fx + dz * fz) / r < cs) continue; const m = this.meshes[t.k], n = r < (t.k === 'bush' ? 15 : this.far), g = n ? m.near : m.far, i = n ? m.i++ : m.j++; g[0].setMatrixAt(i, t.m); g[1].setMatrixAt(i, t.m); g[1].setColorAt(i, _c.copy(m.c).multiplyScalar(t.c)); }
    for (const k in this.meshes) { const m = this.meshes[k]; for (const [g, n] of [[m.near, m.i], [m.far, m.j]]) for (const o of g) { o.count = n; o.visible = n > 0; if (n) { o.instanceMatrix.needsUpdate = true; if (o === g[1]) o.instanceColor.needsUpdate = true; } } }
  }
}
const _d = new THREE.Vector3(), _c = new THREE.Color();
