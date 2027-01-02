// 화성 도시: 붉은 협곡 바닥에 세운 유리 돔 도시. 중력이 약하고 가끔 모래 폭풍이 분다
import * as THREE from 'three';
import { col, tint } from './geo.js';
import { wayZ } from './park.js';
import { echo, gate, fold } from './wide.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const DOMES = [[-34, 30, 12], [0, 32, 10], [44, 32, 10], [-14, -30, 9], [30, -31, 12], [51, -35, 6.5], [104, 32, 11], [122, -31, 9], [-130, 30, 11], [-158, -31, 9]];
const DECK = [-88, -28, 26, 18, 4.4], SHIP = [152, 30];

export function mars(h) {
  const { brk, B, solid, tower, barrier, boxes, ramps, pads, roofs, rnd, W, D } = h;
  const WH = col('#d8d2c6'), OR = col('#e0813a'), STL = col('#6a6a6a'), DK = col('#2c2a2b'), PNL = col('#8f8a83'), GL = col('#ffffff'), LAMP = col('#bfe6ff', 3), WARM = col('#ffc88a', 2.6), ROCK = col('#f3bd96', 1.05), GRN = ['#5f8a45', '#7a9a4a', '#4a7a50'];

  /* 바위 */
  const ico = [new THREE.IcosahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 2)].map(g => { const a = g.attributes.position, o = []; for (let i = 0; i < a.count; i++) o.push(V(a.getX(i), a.getY(i), a.getZ(i))); return o; });
  const rock = (x, y, z, sx, sy, sz, det = 1, c = ROCK) => {
    const s = [rnd() * 9, rnd() * 9, rnd() * 9], r = rnd() * TAU, cs = Math.cos(r), sn = Math.sin(r), P = ico[det].map(p => { const k = 1 + .2 * Math.sin(p.x * 3.1 + s[0]) * Math.cos(p.z * 2.7 + s[1]) + .13 * Math.sin(p.y * 6 + p.x * 4 + s[2]) + (det ? .07 * Math.sin(p.z * 11 + p.x * 9 + s[0]) : 0), a = p.x * k * sx, b = p.z * k * sz; return V(x + a * cs - b * sn, y + p.y * k * sy, z + a * sn + b * cs); });
    for (let i = 0; i < P.length; i += 3) { const k = .8 + .35 * Math.max(0, Math.min(1, (P[i].y - y) / sy * .5 + .5)); B.rock.face([P[i], P[i + 1], P[i + 2]], tint(c, k)); }
  };
  const boulder = (x, z, w, d, H) => { solid(x, z, w * 1.5, d * 1.5, H * .92); rock(x, H * .3, z, w, H * .72, d); rock(x + w * .7, .2, z + d * .6, w * .4, H * .3, d * .45); };
  const strip = (x0, x1, z0, z1, H, n) => { const s = Math.sign(x1 - x0), L = Math.abs(x1 - x0); ramps.push(1); for (let i = 0; i < n; i++) { const a = x0 + s * L * i / n, b = x0 + s * L * (i + 1) / n; boxes.push({ x0: Math.min(a, b), x1: Math.max(a, b), y0: 0, y1: H * (i + .5) / n, z0, z1, ramp: 1 }); } };
  // 바위 언덕: 양옆 비탈로 걸어 올라간다
  const mesa = (x, z, w, d, H, r) => {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, N = 14; solid(x, z, w, d, H, 0, 1); strip(a - r, a, c, e, H, 24); strip(b + r, b, c, e, H, 24); roofs.push({ x, y: H, z });
    const X0 = a - r, L = w + r * 2, hy = q => q < a ? H * (q - X0) / r : q > b ? H * (b + r - q) / r : H, wob = i => .35 * Math.sin(i * 2.3 + x);
    for (let i = 0; i < N; i++) { const p = X0 + L * i / N, q = X0 + L * (i + 1) / N, ks = [p, ...[a, b].filter(v => v > p + .01 && v < q - .01), q]; for (let j = 0; j < ks.length - 1; j++) { const u = ks[j], v = ks[j + 1], U = hy(u), T = hy(v); B.sand.face([V(u, U, e), V(v, T, e), V(v, T, c), V(u, U, c)], GL); for (const [s, o] of [[1, e], [-1, c]]) { const f = [V(u, 0, o + s * (U * .28 + wob(i))), V(v, 0, o + s * (T * .28 + wob(i + 1))), V(v, T, o), V(u, U, o)]; B.rock.face(s > 0 ? f : f.reverse(), s > 0 ? [tint(ROCK, .75), tint(ROCK, .75), ROCK, ROCK] : [ROCK, ROCK, tint(ROCK, .75), tint(ROCK, .75)]); } } }
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; rock(X0 + rnd() * L, .1, z + s * (d / 2 + 1.1 + rnd() * .7), .5 + rnd() * .8, .4 + rnd() * .7, .5 + rnd() * .6, 0); }
  };

  /* 유리 돔: 테두리는 뼈대, 안에는 온실과 작은 집. 꼭대기 원판이 높은 자리 */
  const dome = (x, z, R, far) => {
    const H = R * .72, y0 = far ? 0 : 1.2, n = far ? 28 : 24, m = 7, a1 = Math.acos(.3), P = (i, j) => { const t = i / n * TAU, e = j / m * a1; return V(x + Math.cos(t) * Math.cos(e) * R, y0 + Math.sin(e) * H, z + Math.sin(t) * Math.cos(e) * R); }, C = V(x, y0, z), N = p => V((p.x - x) / R, (p.y - y0) / H * 1.2, (p.z - z) / R).normalize();
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1)]; B.dome.face(q, GL, undefined, q.map(N)); }
    const w = far ? R * .012 : .16, bar = (p, q, k = w) => { const l = p.distanceTo(q); B.frame.box(l, k, k, WH, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2, ry: -Math.atan2(q.z - p.z, q.x - p.x), rz: Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)), c: 0 }); };
    for (let i = 0; i < n; i += 2) for (let j = 0; j < m; j++) { bar(P(i, j), P(i, j + 1)); if (j && j % 2 === 0) { bar(P(i, j), P(i + 1, j)); bar(P(i + 1, j), P(i + 2, j)); } if (!far && j < 4) bar(P(i, j), P(i + 2 * (j % 2 ? -1 : 1), j + 1), .09); }
    const top = y0 + Math.sin(a1) * H; B.prop.cyl(R * .31, R * .33, far ? 1.5 : .5, WH, { x, y: top - .1, z, up: 1, n: 20, cap: PNL });
    if (far) { B.far.cyl(R * 1.01, R * 1.03, 5, WH, { x, y: 1, z, up: 1, n: 28 }); return; }
    B.prop.cyl(R + .35, R + .7, 1.3, WH, { x, y: .65, z, up: 1, n: 24, cap: STL }).cyl(R + .62, R + .66, .3, OR, { x, y: .62, z, up: 1, n: 24 }); B.glow.cyl(R + .42, R + .42, .1, LAMP, { x, y: 1.23, z, up: 1, n: 24 }); B.glow.cyl(R * .29, R * .29, .06, OR, { x, y: top + .17, z, up: 1, n: 20, cap: col('#e0702f', 1.2) }); B.prop.cyl(R * .26, R * .26, .06, STL, { x, y: top + .2, z, up: 1, n: 20, cap: PNL });
    // 부딪힘: 여덟 층의 둥근 계단. 위쪽은 걸어 오를 수 있다
    const oct = (r, y1, fl) => { for (const [p, q] of [[.96, .4], [.72, .72], [.4, .96]]) boxes.push({ x0: x - r * p, x1: x + r * p, y0: 0, y1, z0: z - r * q, z1: z + r * q, floor: fl }); };
    oct(R + .6, 1.3, 0); const K = Math.ceil((top - 1.3) / .8); for (let i = 1; i <= K; i++) { const y = 1.3 + (top - 1.3) * i / K, s = Math.min(.999, (y - y0 - .4) / H); oct(R * Math.sqrt(1 - Math.max(0, s) ** 2), i === K ? top + .2 : y, 0); } roofs.push({ x, y: top + .2, z, hop: 1 });
    // 안쪽 풍경
    B.leaf.cyl(R * .96, R * .96, .1, col('#5d6b3c'), { x, y: 1.36, z, up: 1, n: 24, cap: col('#66753f') });
    for (let i = 0; i < R * 2.4; i++) { const t = rnd() * TAU, r = Math.sqrt(rnd()) * R * .8, q = x + Math.cos(t) * r, e = z + Math.sin(t) * r, hh = (1 - r / R) * H * .55 + .8; if (i % 4 === 0) { const g = 1.6 + rnd() * 1.6; B.prop.box(g, hh, g, i % 8 ? WH : OR, { x: q, y: 1.4 + hh / 2, z: e, c: .08 }); for (let f = 0; f < hh / 1.2 - .5; f++) B.glow.box(g + .04, .28, g * .7, WARM, { x: q, y: 2.2 + f * 1.2, z: e, c: 0 }); } else for (let f = 0; f < 3; f++) { const g = .7 + rnd() * .8; B.leaf.box(g * 1.5, g, g * 1.5, col(GRN[(i + f) % 3], .8 + rnd() * .5), { x: q + (rnd() - .5), y: 1.7 + f * .7, z: e + (rnd() - .5), rx: rnd(), ry: rnd() * 3, c: g * .3 }); } }
  };
  for (const [x, z, R] of DOMES) dome(x, z, R);

  /* 연결 통로: 낮은 것은 엄폐물이자 길, 높은 것은 밑으로 지나간다 */
  const tube = (x0, x1, z, y) => { const L = x1 - x0, x = (x0 + x1) / 2, r = 1.9; solid(x, z, L, r * 1.7, r * 1.95, y, 0); B.prop.cyl(r, r, L, WH, { x, y: y + r, z, ry: Math.PI / 2, n: 16 }); for (let i = 0; i <= L / 3; i++) B.prop.cyl(r + .16, r + .16, .4, i % 2 ? OR : STL, { x: x0 + i * L / Math.floor(L / 3 + 1) + .5, y: y + r, z, ry: Math.PI / 2, n: 16 }); for (const s of [-1, 1]) B.glow.box(L - 1, .34, .08, WARM, { x, y: y + r + .5, z: z + s * (r - .1), c: 0 }); B.prop.box(L, .14, 1.7, STL, { x, y: y + r * 2, z, c: 0 }); if (y > 2) for (let i = 1; i < L / 9; i++) { const q = x0 + i * 9; solid(q, z, 1, 1, y); B.prop.box(.8, y, .8, STL, { x: q, y: y / 2, z, c: .08 }).box(2, .5, 2, PNL, { x: q, y: .25, z, c: .06 }); } };
  tube(-22.5, -9.5, 31, 0); tube(9, 35, 32, 6); tube(-6, 19, -31, 6);

  /* 착륙장: 경사로가 있는 높은 갑판과 화물선 */
  { const [x, z, w, d, H] = DECK, a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, r = 12; solid(x, z, w, d, H, 0, 1); strip(a - r, a, c + 3, e - 3, H, 26); strip(b + r, b, c + 3, e - 3, H, 26); roofs.push({ x: x + 6, y: H, z: z + 4 }, { x: x - 7, y: H, z: z + 5 });
    B.wall.box(w, H, d, PNL, { x, y: H / 2, z, c: .1 }); for (const [s, o] of [[1, b], [-1, a]]) { const T = [V(o, H, e - 3), V(o + s * r, 0, e - 3), V(o + s * r, 0, c + 3), V(o, H, c + 3)]; B.wall.face(s > 0 ? T : T.reverse(), tint(PNL, 1.1)); for (const [q, u] of [[e - 3, 1], [c + 3, -1]]) { const f = [V(o, 0, q), V(o + s * r, 0, q), V(o, H, q)]; B.wall.face(s * u > 0 ? f : f.reverse(), tint(PNL, .65)); } }
    for (let i = 0; i < w; i++) for (const o of [c, e]) B.prop.box(1, .35, .2, i % 2 ? DK : col('#e2a53a'), { x: a + .5 + i, y: H - .2, z: o, c: 0 }); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; B.glow.box(.4, .12, .4, i % 2 ? LAMP : col('#ff7a3a', 3), { x: x + 4 + Math.cos(t) * 6.6, y: H + .05, z: z + Math.sin(t) * 6.6, c: 0 }); } B.prop.cyl(6.9, 6.9, .06, col('#4c4a49'), { x: x + 4, y: H + .03, z, up: 1, n: 28 }).cyl(6, 6, .06, PNL, { x: x + 4, y: H + .05, z, up: 1, n: 28 }).cyl(2.4, 2.4, .06, OR, { x: x + 4, y: H + .07, z, up: 1, n: 24 });
    for (let i = 0; i < 6; i++) B.prop.box(.9, H - .8, .3, STL, { x: a + 2 + i * 4.4, y: H / 2, z: e + .1, c: .05 }).box(.9, H - .8, .3, STL, { x: a + 2 + i * 4.4, y: H / 2, z: c - .1, c: .05 }); lander(x - 7.5, H, z - 3.5); }
  function lander(x, y, z) { solid(x, z, 5.4, 5.4, 7, y); const q = B.prop; q.cyl(1.5, 2.3, 3, WH, { x, y: y + 5, z, up: 1, n: 10 }).cyl(2.4, 2.4, 1.6, OR, { x, y: y + 2.8, z, up: 1, n: 10 }).cyl(.5, 1.5, 1.2, STL, { x, y: y + 7.1, z, up: 1, n: 10 }).cyl(.7, 1.2, 1.2, DK, { x, y: y + 1.4, z, up: 1, n: 12 }); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + .78, c = Math.cos(t), s = Math.sin(t); q.box(.24, 3.4, .24, STL, { x: x + c * 2.7, y: y + 1.5, z: z + s * 2.7, rz: c * .45, rx: -s * .45, c: 0 }).cyl(.6, .7, .16, DK, { x: x + c * 3.2, y: y + .1, z: z + s * 3.2, up: 1, n: 8 }); } for (const s of [-1, 1]) B.glow.box(.5, .6, .1, LAMP, { x: x + s * .7, y: y + 5.4, z: z + 1.75, c: 0 }); }

  /* 발사대의 로켓: 맵 어디서나 보이는 길잡이 */
  { const [x, z] = SHIP, q = B.prop, y = 2.6; solid(x, z, 15, 13, 1.6, 0, 1); solid(x, z, 7, 7, 40, 1.6); B.wall.box(15, 1.6, 13, PNL, { x, y: .8, z, c: .1 }); q.cyl(3.2, 3.4, 24, WH, { x, y: y + 13, z, up: 1, n: 24 }).cyl(1.8, 3.2, 6, WH, { x, y: y + 28, z, up: 1, n: 24 }).cyl(.2, 1.8, 4, WH, { x, y: y + 33, z, up: 1, n: 24 }).cyl(3.44, 3.44, 1.4, OR, { x, y: y + 20, z, up: 1, n: 24 }).cyl(3.46, 3.46, 4, DK, { x, y: y + 3, z, up: 1, n: 24 }); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + .78; q.box(3.2, 6, .4, DK, { x: x + Math.cos(t) * 4, y: y + 3.4, z: z + Math.sin(t) * 4, ry: -t, c: .05, tx: .35, sx: -1 }); } for (let i = 0; i < 5; i++) B.glow.box(.5, .8, .1, WARM, { x: x - 1.6 + i * .8, y: y + 23.6, z: z - 3.25, c: 0 });
    q.box(2.2, 34, 2.2, STL, { x: x + 7.6, y: 17, z: z + 3, c: 0 }); solid(x + 7.6, z + 3, 2.2, 2.2, 34); for (let i = 0; i < 9; i++) q.box(2.6, .3, 2.6, OR, { x: x + 7.6, y: 2 + i * 3.8, z: z + 3, c: 0 }); for (const u of [14, 26]) q.box(5, .8, 1.2, STL, { x: x + 5, y: u, z: z + 2, c: 0 }); B.glow.box(.6, .6, .6, col('#ff3a2a', 7), { x: x + 7.6, y: 34.6, z: z + 3, c: 0 }); }

  /* 통신탑: 층마다 발판이 있다 */
  { const x = 92, z = -33, q = B.prop; for (const [y, w] of [[7, 10], [14, 8]]) { solid(x, z, w, w, .5, y - .5, 1); roofs.push({ x, y, z }); q.box(w, .5, w, PNL, { x, y: y - .25, z, c: .06 }); for (const s of [-1, 1]) q.box(w, .2, .2, OR, { x, y: y - .1, z: z + s * w / 2, c: 0 }).box(.2, .2, w, OR, { x: x + s * w / 2, y: y - .1, z, c: 0 }); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { solid(x + a * 3, z + b * 3, .9, .9, 14); q.box(.7, 14, .7, STL, { x: x + a * 3, y: 7, z: z + b * 3, c: .05 }); q.box(.4, 19, .4, STL, { x: x + a * 1.6, y: 23, z: z + b * 1.6, rz: a * .09, rx: -b * .09, c: 0 }); } for (let i = 0; i < 7; i++) q.box(4 - i * .4, .2, .2, STL, { x, y: 15.5 + i * 2.6, z: z + 1.7 - i * .2, rz: i % 2 ? .5 : -.5, c: 0 }).box(4 - i * .4, .2, .2, STL, { x, y: 15.5 + i * 2.6, z: z - 1.7 + i * .2, rz: i % 2 ? -.5 : .5, c: 0 }); solid(x, z, 3, 3, 18, 14); q.cyl(.12, .2, 9, STL, { x, y: 36, z, up: 1, n: 6 }); B.glow.box(.5, .5, .5, col('#ff3a2a', 8), { x, y: 40.6, z, c: 0 });
    for (const [y, t, r] of [[21, .4, 2.6], [26, 2.6, 2], [30, 4.4, 1.5]]) q.cyl(r, .3, .9, WH, { x: x + Math.cos(t) * 2.4, y, z: z + Math.sin(t) * 2.4, ry: -t - Math.PI / 2, n: 16, cap: col('#b8b2a8') }); }

  /* 바위 언덕, 태양광판, 탱크, 거주 모듈, 탐사차 */
  mesa(-62, 33, 12, 9, 3.8, 8); mesa(75, 33, 11, 9, 3.8, 7); mesa(-126, -31, 12, 9, 3.6, 7); mesa(174, -36, 9, 8, 3.2, 6);
  for (const [x, z] of [[-106, 27], [-106, 38], [-119, 20], [-181, 34], [-168, 34]]) { solid(x, z, 9.4, 2.2, 3.4); B.prop.box(.4, 2.4, .4, STL, { x: x - 3, y: 1.2, z, c: 0 }).box(.4, 2.4, .4, STL, { x: x + 3, y: 1.2, z, c: 0 }).box(9.6, .18, 4.6, WH, { x, y: 2.4, z, rx: .5, c: 0 }).box(9.3, .2, 4.3, col('#22365a', 1.1), { x, y: 2.44, z, rx: .5, c: 0 }); for (let i = -3; i <= 3; i++) B.prop.box(.06, .22, 4.3, WH, { x: x + i * 1.33, y: 2.45, z, rx: .5, c: 0 }); }
  for (const [x, z] of [[122, 28], [131, 28], [126.5, 37], [-60, -36]]) { solid(x, z, 5.6, 5.6, 8); B.prop.cyl(3, 3, 6, WH, { x, y: 4, z, up: 1, n: 20 }).cyl(1.2, 3, 1.2, WH, { x, y: 7.6, z, up: 1, n: 20 }).cyl(3.06, 3.06, .7, OR, { x, y: 5.6, z, up: 1, n: 20 }).cyl(3.3, 3.3, 1, STL, { x, y: .5, z, up: 1, n: 20 }); }
  for (const [x, z] of [[140, -34], [-178, -14], [-46, -37]]) { solid(x, z, 13, 5, 5.2); B.prop.cyl(2.4, 2.4, 11, WH, { x, y: 2.9, z, ry: Math.PI / 2, n: 18 }).cyl(1.3, 2.4, 1.2, STL, { x: x + 6, y: 2.9, z, ry: -Math.PI / 2, n: 18 }).cyl(1.3, 2.4, 1.2, STL, { x: x - 6, y: 2.9, z, ry: Math.PI / 2, n: 18 }); for (const i of [-4, 0, 4]) B.prop.cyl(2.5, 2.5, .5, i ? STL : OR, { x: x + i, y: 2.9, z, ry: Math.PI / 2, n: 18 }).box(.7, 1, 4, DK, { x: x + i, y: .5, z, c: .05 }); for (const s of [-1, 1]) for (const i of [-2, 2]) B.glow.box(1.6, .7, .1, WARM, { x: x + i, y: 3.6, z: z + s * 2.3, c: 0 }); }
  const rover = brk('rover', (x, z) => { solid(x, z, 7, 4, 3.4); const q = B.prop; q.box(6, 1.1, 2.8, WH, { x, y: 1.7, z, c: .15 }).box(2.6, 1.3, 2.6, WH, { x: x + 1.5, y: 2.8, z, c: .3, tx: .8 }).box(1.2, .8, 2.3, DK, { x: x + 2.5, y: 2.9, z, c: .15 }).box(2.6, .2, 2.6, col('#22365a'), { x: x - 1.6, y: 2.5, z, c: 0 }).box(6.1, .25, 2.86, OR, { x, y: 1.5, z, c: 0 }).cyl(.05, .05, 2.4, STL, { x: x - 2.4, y: 3.6, z: z + .8, up: 1, n: 5 }); for (const a of [-2.3, 0, 2.3]) for (const b of [-1.6, 1.6]) q.cyl(.8, .8, .6, DK, { x: x + a, y: .8, z: z + b, n: 14 }); B.glow.box(.1, .25, 1.8, LAMP, { x: x + 3.06, y: 1.9, z, c: 0 }); });
  rover(-160, 9); rover(118, -9.5); rover(-44, 14); rover(16, 15);
  const crate = brk('crate', (x, z, r) => { solid(x, z, r ? 2.6 : 6.4, r ? 6.4 : 2.6, 2.6); for (const s of [-1, 1]) { const o = { x: x + (r ? 0 : s * 1.6), z: z + (r ? s * 1.6 : 0) }; B.cont.box(r ? 2.5 : 3, 2.5, r ? 3 : 2.5, s > 0 ? WH : OR, { ...o, y: 1.27, c: .1 }); B.prop.box(r ? 2.6 : .3, 2.6, r ? .3 : 2.6, STL, { ...o, y: 1.3, c: 0 }); } });
  for (const [x, z, r] of [[-104, -8, 1], [-66, 12, 0], [-60, 22, 1], [-94, 8, 0], [136, 14, 1], [150, -16, 0], [166, -20, 1], [58, -12, 1], [100, 12, 0], [-130, 12, 0], [-28, 12, 0], [82, -13, 0]]) crate(x, z, r);
  for (const [x, z, r] of [[-150, -12, 0], [28, -9, 0], [-44, -13, 0], [146, 14, 0], [-170, 14, 1]]) barrier(x, z, r);
  for (const [x, s] of [[-50, 1], [-36, -1], [-22, 1], [-8, -1], [8, 1], [22, -1], [38, 1], [52, -1], [-124, 1], [-170, -1], [66, 1], [106, -1], [122, 1]]) boulder(x, wayZ(x) + s * 6.4, 1.9, 1.3, 2.7);
  for (const [x, z] of [[14, -42], [-64, -43], [-112, 42], [-146, 42], [22, 43], [60, 42], [106, -42], [150, -42], [-182, -36]]) boulder(x, z, 2 + rnd(), 1.8 + rnd(), 3 + rnd() * 2);

  /* 길가 등과 수리 지점, 결승 문 */
  for (let x = -182, i = 0; x < 186; x += 14, i++) { const s = i % 2 ? 1 : -1, z = wayZ(x) + s * 11.6; if (boxes.some(b => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue; brk('lamp', () => { B.prop.cyl(.1, .16, 6, STL, { x, y: 3, z, up: 1, n: 6 }).box(.3, .16, 1.8, WH, { x, y: 6, z: z - s * .7, c: 0 }); B.glow.box(.2, .08, 1.3, LAMP, { x, y: 5.88, z: z - s * .8, c: 0 }); })(); }
  for (const [x, z] of [[-86, 12], [-72, -29], [6, -40], [22, 27], [66, -28], [138, -22], [-150, 27], [-174, -27]]) { pads.push({ x, z, r: 4.6 }); B.prop.cyl(4.6, 4.8, .14, col('#4b5257'), { x, y: .07, z, up: 1, n: 18 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; B.glow.box(.2, 1.6, .2, col('#7dffc0', 3), { x: x + Math.cos(a) * 4.7, y: .9, z: z + Math.sin(a) * 4.7, c: 0 }); } }
  gate('mars', B, solid, col);
  echo(h, 48, wayZ, (x, z) => x > 140 && z > 19 || z < 0 && x > -115 && x < -62 && z > -38.5 || z > 0 && x > 58 && x < 90 && z > 24);
  mesa(150, -68, 12, 9, 3.8, 8); mesa(88, -48, 8, 7, 3.8, 6); mesa(57, -77, 7, 5, 3.6, 5); mesa(-104, 57, 9, 6, 3.8, 6);
  const paved = (x, z) => Math.abs(fold(z, 48) - wayZ(x)) < 10; for (let i = 0; i < 1000; i++) { const x = (rnd() - .5) * 2 * W, z = (rnd() - .5) * 2 * D; if (paved(x, z) && i % 5) continue; const s = .12 + rnd() * rnd() * .7; rock(x, s * .2, z, s, s * .7, s, 0, tint(ROCK, .7 + rnd() * .4)); }

  /* 협곡 벽: 둘레를 따라 층층이 깎인 절벽 */
  { const pts = [], S = 3.4, e = 1.2, X = W + e, Z = D + e, seg = (ax, az, bx, bz, nx, nz) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / S); for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n, nx, nz]); }, q = .707, c = 5; seg(-X + c, -Z, X - c, -Z, 0, -1); pts.push([X - 1.5, -Z + 1.5, q, -q]); seg(X, -Z + c, X, Z - c, 1, 0); pts.push([X - 1.5, Z - 1.5, q, q]); seg(X - c, Z, -X + c, Z, 0, 1); pts.push([-X + 1.5, Z - 1.5, -q, q]); seg(-X, Z - c, -X, -Z + c, -1, 0); pts.push([-X + 1.5, -Z + 1.5, -q, -q]);
    const n = pts.length, prof = [[0, -1], [.5, 2.5], [1.4, 5.5], [3.6, 6.4], [4.2, 10], [5.2, 13], [8.6, 14.2], [9.2, 18], [11, 22], [18, 23.4], [60, 25], [190, 20]], pos = [], uv = [], cl = [], ix = []; let L = 0;
    for (let i = 0; i <= n; i++) { const p = pts[i % n], a = i % n / n * TAU, f = (k, s) => Math.sin(a * k + s), w = 1.1 * f(23, 1) + .9 * f(57, 2) + .6 * f(131, 0), hh = 1 + .22 * f(5, 1) + .16 * f(13, 4) + .1 * f(41, 2); if (i) { const o = pts[i - 1]; L += Math.hypot(p[0] - o[0], p[1] - o[1]); } prof.forEach(([o, y], j) => { const t = Math.min(1, j / 3), off = o * (.8 + .3 * f(17, j)) + (j < 10 ? w * t * 1.2 : 0) + .5 * f(211, j * 2) * t, d = Math.max(-.3, off); pos.push(p[0] + p[2] * d, y < 0 ? y : y * hh, p[1] + p[3] * d); uv.push(L / 11, (y + o * .35) / 11); const k = j < 1 ? .62 : j > 8 ? 1.1 : [.82, .95, 1.12][j % 3]; const c = j > 8 ? col('#c8663f', k) : tint(ROCK, k); cl.push(c.r, c.g, c.b); if (i < n && j < prof.length - 1) { const M = prof.length, u = i * M + j; ix.push(u, u + M, u + 1, u + M, u + M + 1, u + 1); } }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals(); h.cliff = g; }
  // 멀리: 돔 도시와 탑, 탁상 모양 산
  for (const [x, z, R] of [[-70, -210, 52], [95, -225, 66], [40, 220, 58], [-150, 210, 46], [262, 40, 54], [-275, -30, 60]]) { dome(x, z, R, 1); for (let i = 0; i < 7; i++) { const t = rnd() * TAU, r = rnd() * R * .55, w = 7 + rnd() * 7; tower(B.glassO, x + Math.cos(t) * r, z + Math.sin(t) * r, w, w, Math.round((R * .62 * (1 - r / R * .8) * (.6 + rnd() * .4) + 8) / 3.2) * 3.2, col('#d8c4b0'), 0); } }
  for (let i = 0; i < 26; i++) { const t = i / 26 * TAU + rnd() * .2, r = 1 + rnd() * .6, w = 12 + rnd() * 10; tower(rnd() < .7 ? B.glassO : B.out, Math.cos(t) * 285 * r, Math.sin(t) * 210 * r, w, w, Math.round((44 + rnd() * 70) / 3.2) * 3.2, col('#cdb6a2'), 1); }
  for (let i = 0; i < 15; i++) { const t = i / 15 * TAU + rnd() * .3, r = 1.25 + rnd() * .35, R = 40 + rnd() * 50; const x = Math.cos(t) * 330 * r, z = Math.sin(t) * 370 * r, H = 50 + rnd() * 55; B.rock.cyl(R * .62, R * .8, H * .5, tint(ROCK, .95), { x, y: H * .75, z, up: 1, n: 11, cap: ROCK }); B.rock.cyl(R * .85, R * 1.5, H * .5, tint(ROCK, .8), { x, y: H * .25, z, up: 1, n: 11, cap: ROCK }); }
}

// 바닥: 눌러 다진 길, 바퀴 자국, 착륙 표시, 작은 구덩이
export function marsPaint(x, W, D, rnd) {
  for (let i = 0; i < 90; i++) { const a = (rnd() - .5) * 2 * W, b = (rnd() - .5) * 2 * D, r = 4 + rnd() * 12, g = x.createRadialGradient(a, b, 0, a, b, r), k = rnd() < .5 ? '70,24,14' : '236,150,100'; g.addColorStop(0, `rgba(${k},${.1 + rnd() * .16})`); g.addColorStop(1, `rgba(${k},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
  const way = (o, w, c, dash) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'round'; if (dash) x.setLineDash(dash); x.beginPath(); for (let a = -W; a <= W; a += 2) x.lineTo(a, wayZ(a) + o); x.stroke(); x.setLineDash([]); };
  way(0, 21.5, 'rgba(70,34,24,.5)'); way(0, 19.4, '#7c5b4c'); x.strokeStyle = 'rgba(42,24,18,.5)'; x.lineWidth = .1; for (let a = -W; a < W; a += 3.2) { const z = wayZ(a); x.beginPath(); x.moveTo(a, z - 9.7); x.lineTo(a, z + 9.7); x.stroke(); } for (let o = -6.4; o < 9; o += 3.2) way(o, .1, 'rgba(42,24,18,.5)');
  for (let i = 0; i < 520; i++) { const a = Math.floor((rnd() - .5) * 2 * W / 3.2) * 3.2, o = -9.6 + Math.floor(rnd() * 6) * 3.2; x.fillStyle = rnd() < .5 ? 'rgba(30,18,14,.16)' : 'rgba(230,190,160,.12)'; x.fillRect(a, wayZ(a) + o, 3.2, 3.2); }
  way(9.4, .3, 'rgba(232,140,60,.85)'); way(-9.4, .3, 'rgba(232,140,60,.85)'); way(0, .34, 'rgba(240,228,210,.7)', [3.2, 3.2]);
  // 바퀴 자국
  x.strokeStyle = 'rgba(48,18,10,.32)'; x.lineWidth = .7; for (let i = 0; i < 16; i++) { const a = (rnd() - .5) * 2 * W, s = rnd() < .5 ? 1 : -1, b = s * (16 + rnd() * 26), e = rnd() * .8 - .4; for (const o of [0, 3.2]) { x.beginPath(); x.moveTo(a, b + o); x.quadraticCurveTo(a + 22, b + o + e * 26, a + 46, b + o + e * 8); x.stroke(); } }
  // 착륙 표시
  for (const [a, b, r] of [[136, 0, 9], [-86, 13, 8]]) { x.strokeStyle = 'rgba(240,228,210,.6)'; x.lineWidth = .5; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); x.strokeStyle = 'rgba(232,120,50,.7)'; x.lineWidth = 1; x.beginPath(); x.arc(a, b, r * .6, 0, 7); x.stroke(); }
  for (let i = 0; i < 26; i++) { const a = (rnd() - .5) * 2 * W, b = (rnd() < .5 ? 1 : -1) * (13 + rnd() * 32), r = 1.4 + rnd() * 3.6, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(60,20,12,.6)'); g.addColorStop(.62, 'rgba(70,26,16,.5)'); g.addColorStop(.78, 'rgba(246,170,120,.5)'); g.addColorStop(1, 'rgba(246,170,120,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
  // 길 위로 흘러든 모래
  for (let i = 0; i < 90; i++) { const a = (rnd() - .5) * 2 * W, s = rnd() < .5 ? 1 : -1, b = wayZ(a) + s * (6 + rnd() * 5), r = 2 + rnd() * 5; x.save(); x.translate(a, b); x.scale(2.2, .7); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(168,104,72,.7)'); g.addColorStop(1, 'rgba(168,104,72,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore(); }
}

/* ---------- 모래 폭풍 ---------- */
const FIRST = 45, EVERY = 100, LAST = 30; // 처음 부는 때, 다음까지, 부는 시간(초)
export const stormAt = t => { const p = t < FIRST ? -1 : (t - FIRST) % EVERY, u = Math.max(0, Math.min(1, p < 0 ? 0 : p < 4 ? p / 4 : p < LAST - 3 ? 1 : (LAST - p) / 3)); return u * u * (3 - 2 * u); };
export const stormSoon = t => { const p = (t - FIRST + EVERY) % EVERY; return t > 10 && p > EVERY - 5; };
export class Storm {
  constructor(scene) {
    const N = 1100, L = 34, p = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = [Math.random(), Math.random(), Math.random()]; for (let j = 0; j < 2; j++) { p.set(a, (i * 2 + j) * 3); e[i * 2 + j] = j; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.u = { c: { value: new THREE.Vector3() }, t: { value: 0 }, k: { value: 0 } };
    this.lines = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `attribute float e;uniform vec3 c;uniform float t,k;varying float a;void main(){vec3 B=vec3(${L}.,16.,${L}.),q=position*B*2.;q+=vec3(-1.,-.06,.32)*(t*(.5+position.y*.5));vec3 w=mod(q-c,B*2.)-B;w+=vec3(1.,.05,-.32)*e*(.15+k*1.1);float d=length(w);a=smoothstep(${L}.,8.,d)*smoothstep(1.,4.,d)*(.12+.5*k)*(1.-e*.7);gl_Position=projectionMatrix*viewMatrix*vec4(w+c,1.);}`, fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(1.,.7,.46,a);}' }));
    this.lines.frustumCulled = false; this.sky = new THREE.Mesh(new THREE.SphereGeometry(640, 20, 12), new THREE.MeshBasicMaterial({ color: '#a4603a', side: THREE.BackSide, transparent: true, opacity: 0, fog: false, toneMapped: false, depthWrite: false })); this.sky.renderOrder = -5; this.sky.frustumCulled = false; scene.add(this.lines, this.sky); this.k = 0; this.base = null;
  }
  // 안개를 짙게 하고 햇빛을 줄인다. 원래 값은 base에 두었다가 되돌린다
  update(dt, k, cam, scene, sun, fx) {
    this.k = k; const b = this.base ||= { d: scene.fog.density, c: scene.fog.color.clone(), s: sun.intensity }; scene.fog.density = b.d + k * k * .03; scene.fog.color.copy(b.c).lerp(_c, k); sun.intensity = b.s * (1 - .72 * k); this.sky.material.opacity = k; this.sky.visible = k > .01; this.sky.position.copy(cam.position);
    this.u.k.value = k; this.u.c.value.copy(cam.position); this.u.t.value += dt * (7 + k * 40);
    if (k > .1 && Math.random() < dt * 22 * k) { const a = Math.random() * 6.28, r = 12 + Math.random() * 22; fx.add(cam.position.x + Math.cos(a) * r + 8, .5 + Math.random() * 6, cam.position.z + Math.sin(a) * r, -17, .2, 5, 1.7, 4, 9, .62, .35, .21, .2, 0, 0, .1); }
  }
}
const _c = new THREE.Color('#a4603a');
