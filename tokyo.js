// 도쿄 노을: 가상의 신호탑 밑 광장, 고가 철길과 옥상 테라스, 남쪽 골목. 간판 글자는 모두 업종 이름으로 새로 만들었다
import * as THREE from 'three';
import { col, tint } from './geo.js';
import { signs } from './gangnam.js';
import { echo, gate } from './wide.js';

export const JP = {
  font: '"Dela Gothic One","Black Han Sans",sans-serif',
  pick: [['公園 →', '#1f4e8c', '#f4f6f2'], ['高架下 ↑', '#1f4e8c', '#f4f6f2'], ['駅 入口', '#f3f1e8', '#2a8f4c'], ['止まれ', '#b3261e', '#ffffff']],
  long: ['ラーメン', '寿司', '居酒屋', '喫茶店', '薬局', '本屋', '焼肉', '牛丼', '弁当', '写真館', '花屋', '電器', '時計', '文具', '古着', '歯科', '眼科 3階', '餃子', '天ぷら', 'うどん', 'そば', 'カレー', 'たこ焼き', '美容室', '質屋', '洋食', 'パン', '和菓子'],
  tall: ['カラオケ', '居酒屋', '焼鳥', '麻雀', '漫画喫茶', '占い', '寿司', 'ラーメン', '英会話', '予備校', '内科', '整骨院', '空室あり', '古本', '銭湯', '焼肉'],
  screen: ['新年', 'セール', '旅行', '公演', '開店', '', '運動'], warn: ['避難', 'して', '下さい'],
};
export const RAIL = 8, RZ0 = 32.5, RZ1 = 44; // 고가 철길 높이와 너비

export function tokyo(h) {
  const { brk, B, solid, tower, barrier, car, bus, boxes, ramps, pads, roofs, rnd, W, D } = h;
  const CON = col('#aaa49a'), DK = col('#2b2d30'), STL = col('#5c6166'), RED = col('#d8452a', 1.1), WHT = col('#e9e3d8'), LAMP = col('#ffd09a', 4), VER = col('#c23a24', 1.05), LIT = col('#ffb974', 1.15);
  const sign = signs(B.sign), V = (x, y, z) => new THREE.Vector3(x, y, z), mir = f => { f(1); f(-1); };
  // 두 점을 잇는 각재
  const d = V(), u = V(), v = V(), bar = (b, p, q, w, c) => {
    d.subVectors(q, p).normalize(); u.crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize().multiplyScalar(w / 2); v.crossVectors(d, u).normalize().multiplyScalar(w / 2);
    const K = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => u.clone().multiplyScalar(i).addScaledVector(v, j)); for (let i = 0; i < 4; i++) { const a = K[i], e = K[(i + 1) % 4]; b.face([p.clone().add(a), p.clone().add(e), q.clone().add(e), q.clone().add(a)], i % 2 ? c : tint(c, .82)); }
  };
  const slab = (x0, x1, z0, z1, top, c = CON, t = .9) => { solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, t, top - t, 1); B.wall.box(x1 - x0, t, z1 - z0, c, { x: (x0 + x1) / 2, y: top - t / 2, z: (z0 + z1) / 2, c: .05 }); };
  const wall = (x0, x1, z0, z1, y, H, c = CON) => { solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, H, y); B.wall.box(x1 - x0, H, z1 - z0, c, { x: (x0 + x1) / 2, y: y + H / 2, z: (z0 + z1) / 2, c: .05 }); };
  const ramp = (x0, x1, z0, z1, y1, n) => { // x0(바닥)에서 x1(높은 쪽)으로
    const s = Math.sign(x1 - x0), L = Math.abs(x1 - x0), k = tint(CON, .6); ramps.push(1);
    for (let i = 0; i < n; i++) { const a = x0 + s * L * i / n, b = x0 + s * L * (i + 1) / n; boxes.push({ x0: Math.min(a, b) - .02, x1: Math.max(a, b) + .02, y0: 0, y1: y1 * (i + .5) / n, z0, z1, ramp: 1 }); }
    const f = (q, c, n) => { const a = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])); B.wall.face(a.dot(n) < 0 ? q.reverse() : q, c); };
    f([V(x0, 0, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, 0, z1)], CON, V(0, 1, 0)); f([V(x0, 0, z0), V(x1, 0, z0), V(x1, y1, z0)], k, V(0, 0, -1)); f([V(x0, 0, z1), V(x1, 0, z1), V(x1, y1, z1)], k, V(0, 0, 1)); f([V(x1, 0, z0), V(x1, 0, z1), V(x1, y1, z1), V(x1, y1, z0)], k, V(s, 0, 0));
    for (const z of [z0 + .1, z1 - .1]) bar(B.prop, V(x0, .06, z), V(x1, y1 + .06, z), .14, col('#c79a3a'));
  };

  /* 신호탑: 이 게임만의 가상 건축물. 굽은 네 기둥 위에 배 모양 갑판, 그 위로 높이가 다른 두 판 탑이 나란히 솟는다 */
  const PR = [[0, 25], [14, 21.4], [28, 17.4], [42, 12.4], [52, 9.2]], rad = y => { let i = 1; while (i < PR.length - 1 && PR[i][0] < y) i++; const [a, p] = PR[i - 1], [b, q] = PR[i]; return p + (q - p) * (y - a) / (b - a); };
  const GUN = col('#4a4f57'), GUN2 = col('#31353c'), EDGE = col('#8b8f92'), TEAL = col('#3fe0c0', 2.6), AMB = col('#ffb04a', 3.2);
  // 네 점씩의 단면을 이어 매끈한 기둥을 만든다. ring(k)는 단면의 네 모서리
  const skin = (b, R, c) => { for (let i = 0; i < R.length - 1; i++) for (let j = 0, n = R[0].length; j < n; j++) { const e = (j + 1) % n; b.face([R[i][j], R[i][e], R[i + 1][e], R[i + 1][j]], j % 2 ? c : tint(c, .84)); } };
  mir(sx => mir(sz => {
    solid(sx * 25, sz * 25, 8, 8, 2.4); B.wall.box(8.4, 2.4, 8.4, CON, { x: sx * 25, y: 1.2, z: sz * 25, c: .3 });
    for (let i = 0; i < 4; i++) { const y = i * 7 + (i ? 0 : 2.4), r = rad(i * 7 + 3.5); solid(sx * r, sz * r, 5.6 - i * .5, 5.6 - i * .5, 7 * (i + 1) - y, y); }
    const f = sx * sz, at = (y, u, v) => { const r = rad(y); return V(sx * (r + (u + v) * .7071), y, sz * (r + (u - v) * .7071)); }, R = [], Y = [2.2, 6, 10.5, 15, 20, 25, 30, 35, 40, 45, 50]; // u: 바깥쪽, v: 옆
    for (const y of Y) { const k = y / 50, w = 2.5 - k * .5, d = 3 - 1.1 * k, c = w * .5; const P = [at(y, d, -c), at(y, d, c), at(y, d * .3, w), at(y, -d * .8, c), at(y, -d * .8, -c), at(y, d * .3, -w)]; R.push(f > 0 ? P : P.reverse()); } skin(B.prop, R, GUN);
    for (let i = 1; i < Y.length - 1; i += 2) for (const [u, v] of [[2.9 - i * .1, 0], [-2.2, 0]]) bar(B.glow, at(Y[i], u, v), at(Y[i + 1], u - .1, v), .22, u > 0 ? TEAL : AMB); // 기둥의 빛 줄
    for (const y of [10.5, 25, 40]) { const k = y / 50, w = 2.75 - k * .5, d = 3.25 - 1.1 * k, q = [[d, -w * .5], [d, w * .5], [d * .3, w], [-d * .8, w * .5], [-d * .8, -w * .5], [d * .3, -w]]; q.forEach(([u, v], j) => { const [e, g] = q[(j + 1) % 6]; bar(B.trim, at(y, u, v), at(y, e, g), .5, EDGE); }); }
  }));
  // 배 모양 갑판: 길을 가로질러 길게 뻗은 육각형을 층층이 쌓는다
  const hex = (y, x, z, t) => [V(-x, y, -z), V(0, y, -t), V(x, y, -z), V(x, y, z), V(0, y, t), V(-x, y, z)], hull = (L, c) => { const R = L.map(([y, x, z, t]) => hex(y, x, z, t)).map(r => r.reverse()); skin(B.far, R, c); const lid = (r, up) => { const q = [[0, 1, 2, 3], [0, 3, 4, 5]]; for (const k of q) B.far.face((up ? k : [...k].reverse()).map(i => r[i]), up ? c : tint(c, 1.5)); }; lid(R[0], false); lid(R[R.length - 1], true); }, rim = (b, y, x, z, t, w, c) => { const P = hex(y, x, z, t); P.forEach((p, i) => bar(b, p, P[(i + 1) % 6], w, c)); };
  hull([[47, 11.5, 13, 24], [50, 14, 15, 31]], GUN); hull([[50, 12.6, 14, 28], [55, 12.6, 14, 28]], GUN2); hull([[55, 14.4, 15.6, 33], [57, 13.4, 14.6, 30]], GUN); rim(B.glow, 50.3, 14, 15, 31, .35, TEAL); rim(B.glow, 53, 12.75, 14.15, 28.2, .6, LAMP); rim(B.glow, 46.9, 8, 9, 17, .3, AMB); for (let i = -3; i <= 3; i++) bar(B.glow, V(-5, 46.9, i * 4.2), V(5, 46.9, i * 4.2), .22, i % 2 ? TEAL : AMB);
  // 높이가 다른 두 판 탑: 나란히 서서 꼭대기가 비스듬히 잘렸다
  const slabT = (z, H, w, c) => { const R = [[57, 5.4], [90, 4.6], [H - 16, 3.6]].map(([y, d]) => [V(-d, y, z - w), V(d, y, z - w), V(d, y, z + w), V(-d, y, z + w)].reverse()), q = z > 0 ? 1 : -1, d = 3.2; R.push([V(-d, z * q > 0 ? H - 9 * (q > 0 ? 1 : 0) : H, z - w), V(d, H - 9 * (q > 0 ? 1 : 0), z - w), V(d, H - 9 * (q > 0 ? 0 : 1), z + w), V(-d, H - 9 * (q > 0 ? 0 : 1), z + w)].reverse()); skin(B.far, R, c); B.far.face(R[3], tint(c, 1.3)); for (const s of [-1, 1]) { bar(B.glow, V(s * 5.3, 60, z), V(s * 4.55, 90, z), .5, TEAL); bar(B.glow, V(s * 4.55, 92, z), V(s * 3.55, H - 18, z), .4, TEAL); } for (let y = 64; y < H - 18; y += 8) for (const s of [-1, 1]) B.far.box(.5, .5, w * 2 + .5, EDGE, { x: s * (5.5 - (y - 57) * .025), y, z, c: 0 }); B.glow.box(.9, .9, .9, col('#ff4a2a', 8), { y: H + .5, z: z + q * (w - .5), c: 0 }); };
  slabT(-10, 158, 3.4, GUN); slabT(9.5, 118, 4.4, col('#5b5f66')); for (const y of [72, 88, 103]) { B.far.box(4.4, 2.6, 17, GUN2, { y, z: -.4, c: .2 }); B.glow.box(4.5, .5, 12, LAMP, { y, z: -.9, c: 0 }); }
  // 다리 밑 단: 올라서서 길을 내려다본다
  mir(s => {
    const z = (a, b) => s > 0 ? [a, b] : [-b, -a]; wall(-9, 9, ...z(15.4, 27), 0, 3.4, col('#b9b0a3')); boxes[boxes.length - 1].floor = 1;
    mir(e => ramp(e * 19.5, e * 9, ...z(15.4, 20.8), 3.4, 20)); wall(-6, -1.6, ...z(16, 16.7), 3.4, 1.7); wall(1.6, 6, ...z(16, 16.7), 3.4, 1.7); wall(-3, 3, ...z(23.6, 26.4), 3.4, 2.8, col('#8f8a80')); sign.pick(s > 0 ? 1 : 0, 0, 5.2, s * 23.5, s, 5, 1.25);
    for (let i = 0; i < 18; i++) B.trim.box(1, .34, .16, i % 2 ? DK : col('#d9a83a'), { x: -8.5 + i, y: 3.22, z: s * 15.36, c: 0 });
  });

  /* 고가 철길: 위는 저격 자리, 아래는 숨는 길 */
  const CUT = [[-W, -91], [-67, 67], [91, W]], cut = (a, b, f) => { for (const [p, q] of CUT) { const u = Math.max(a, p), v = Math.min(b, q); if (v - u > .5) f(u, v); } }; cut(-W, W, (a, b) => slab(a, b, RZ0, RZ1, RAIL, col('#9d978c')));
  for (const c of [-91, -67, 67, 91]) for (let i = 0; i < 7; i++) { const s = Math.abs(c) > 80 ? -Math.sign(c) : Math.sign(c); B.prop.box(1.4 + (i % 3) * .7, .12, .12, col('#6b4a38'), { x: c + s * .8, y: RAIL - .3 - (i % 2) * .4, z: RZ0 + .8 + i * 1.6, rz: -s * (.2 + (i % 3) * .2), c: 0 }); B.wall.box(.9 + (i * 7 % 5) * .3, .5 + (i % 3) * .25, .9, tint(CON, .75), { x: c + s * (i * 5 % 4) * .7, y: .25, z: RZ0 + 1 + i * 1.5, ry: i, rx: i * .3, c: .08 }); } B.far.box(140, .9, 11.5, col('#9d978c'), { x: -W - 74, y: RAIL - .45, z: 38.2, c: 0 }).box(140, .9, 11.5, col('#9d978c'), { x: W + 74, y: RAIL - .45, z: 38.2, c: 0 });
  for (let x = -186; x <= 186; x += 12) if (Math.abs(Math.abs(x) - 79) > 11) for (const z of [34, 42.6]) { solid(x, z, 1.5, 1.5, RAIL - .9); B.wall.box(1.5, RAIL - .9, 1.5, CON, { x, y: (RAIL - .9) / 2, z, c: .12 }); }
  for (let x = -186; x <= 186; x += 12) if (Math.abs(Math.abs(x) - 79) > 11) B.wall.box(1.2, .8, 10.6, tint(CON, .8), { x, y: RAIL - 1.2, z: 38.3, c: .05 });
  for (const z of [40.9, 42.5]) cut(-W, W, (a, b) => B.trim.box(b - a, .18, .14, STL, { x: (a + b) / 2, y: RAIL + .22, z, c: 0 })); for (let x = -W + 1; x < W; x += 2.6) if (Math.abs(Math.abs(x) - 79) > 12) B.trim.box(.4, .12, 2.7, col('#6b5a48'), { x, y: RAIL + .08, z: 41.7, c: 0 });
  // 난간. 경사로와 테라스가 붙는 곳은 비운다
  for (const [a, b] of [[-190, -131], [-121, -108], [-100, -68], [-60, -50], [-33, -22], [-14, -4], [4, 14], [22, 33], [50, 60], [68, 100], [108, 121], [131, 190]]) cut(a, b, (a, b) => wall(a, b, RZ0, RZ0 + .3, RAIL, 1.35, col('#b4aea2')));
  cut(-W, W, (a, b) => wall(a, b, RZ1 - .3, RZ1, RAIL, 1.6, col('#b4aea2')));
  for (let x = -180; x <= 180; x += 24) if (Math.abs(Math.abs(x) - 79) > 12) { bar(B.trim, V(x, RAIL, 43.4), V(x, RAIL + 6.4, 43.4), .3, STL); bar(B.trim, V(x, RAIL + 6, 43.4), V(x, RAIL + 6, 40.6), .18, STL); } bar(B.trim, V(-W, RAIL + 5.7, 41.7), V(W, RAIL + 5.7, 41.7), .06, DK);
  const train = (x, n) => { for (let i = 0; i < n; i++) { const X = x + i * 18.6, q = B.prop; solid(X, 41.7, 18, 2.9, 3.9, RAIL); q.box(18, 2.9, 2.8, col('#cfd2d0'), { x: X, y: RAIL + 2.1, z: 41.7, c: .2 }).box(17, .4, 2.3, col('#8f9492'), { x: X, y: RAIL + 3.7, z: 41.7, c: .1 }).box(18.04, .42, 2.86, col('#4f9a4a'), { x: X, y: RAIL + 1.2, z: 41.7, c: 0 }).box(16, .5, 2.2, DK, { x: X, y: RAIL + .5, z: 41.7, c: 0 }); for (let j = 0; j < 8; j++) (rnd() < .6 ? B.glow : B.trim).box(1.5, .95, 2.86, rnd() < .6 ? LIT : col('#2a3238'), { x: X - 7.7 + j * 2.2, y: RAIL + 2.35, z: 41.7, c: 0 }); } };
  train(-47, 3); train(38, 2); train(-150, 2); train(112, 3);
  // 경사로, 층계참, 옥상 테라스
  mir(e => {
    const lp = (a, b, ...r) => slab(Math.min(e * a, e * b), Math.max(e * a, e * b), ...r);
    ramp(e * 74, e * 50, 28.2, 32.5, RAIL, 40); lp(34, 50, 28.2, 32.5, RAIL); lp(34, 50, 19.6, 28.2, RAIL, col('#a39a8a'));
    for (const x of [35, 42, 49]) for (const z of [20.6, 27.4]) { solid(e * x, z, 1.2, 1.2, RAIL - .9); B.wall.box(1.2, RAIL - .9, 1.2, col('#8f8a80'), { x: e * x, y: (RAIL - .9) / 2, z, c: .08 }); }
    wall(Math.min(e * 35, e * 39.6), Math.max(e * 35, e * 39.6), 19.7, 20.1, RAIL, 1.5); wall(Math.min(e * 44.4, e * 49), Math.max(e * 44.4, e * 49), 19.7, 20.1, RAIL, 1.5);
    B.prop.box(2.6, 1.9, 1.7, STL, { x: e * 47.6, y: RAIL + .95, z: 26.6, c: .1 }); solid(e * 47.6, 26.6, 2.6, 1.7, 1.9, RAIL); for (let i = 0; i < 3; i++) sign.long(e * (37 + i * 5), RAIL - .1, 19.5, 1, 4.6, 1.3);
    roofs.push({ x: e * 42, y: RAIL, z: 24.5 }, { x: e * 42, y: RAIL, z: 35.5 }, { x: e * 18, y: RAIL, z: 35.5 });
    ramp(e * 157, e * 131, 28.2, 32.5, RAIL, 36); lp(121, 131, 28.2, 32.5, RAIL); lp(121, 128.4, 19.6, 28.2, RAIL, col('#a39a8a')); roofs.push({ x: e * 125, y: RAIL, z: 24.5 }, { x: e * 82, y: RAIL, z: 35.5 }, { x: e * 72, y: RAIL, z: 35.5 });
    for (const x of [122, 127.4]) for (const z of [20.6, 27.4]) { solid(e * x, z, 1.2, 1.2, RAIL - .9); B.wall.box(1.2, RAIL - .9, 1.2, col('#8f8a80'), { x: e * x, y: (RAIL - .9) / 2, z, c: .08 }); } wall(Math.min(e * 121.2, e * 123.4), Math.max(e * 121.2, e * 123.4), 19.7, 20.1, RAIL, 1.5); wall(Math.min(e * 126.4, e * 128.4), Math.max(e * 126.4, e * 128.4), 19.7, 20.1, RAIL, 1.5);
  });

  /* 건물 */
  const PC = ['#c9bda8', '#b3aca0', '#cbb7a2', '#a9a6a4', '#bfb09a', '#b89f8c'];
  const shop = (x, w, z0, z1, s, H, g) => { // s: 도로에서 본 건물 쪽(+는 북쪽). z0이 도로 쪽
    const z = s * (z0 + z1) / 2, F = s * z0, c = g ? col('#c9c6c8') : col(PC[Math.floor(rnd() * 6)]); solid(x, z, w, z1 - z0, H); tower(g ? B.glass : B.fac, x, z, w, z1 - z0, H, c, 1);
    B.prop.box(w + .2, .4, 1.1, tint(c, .55), { x, y: 4.3, z: F - s * .3, c: .05 }).box(w - .8, 3.7, .2, col('#2a2625'), { x, y: 1.95, z: F - s * .06, c: 0 }); const n = Math.max(2, Math.round(w / 3.4)); for (let i = 0; i < n; i++) { const X = x - w / 2 + (i + .5) * w / n; if (rnd() < .55) { B.glow.box(w / n - 1, 1.7, .1, tint(LIT, .4 + rnd() * .5), { x: X, y: 1.9, z: F - s * .18, c: 0 }); B.trim.box(.09, 1.8, .1, DK, { x: X, y: 1.9, z: F - s * .24, c: 0 }).box(w / n - .9, .09, .1, DK, { x: X, y: 2.2, z: F - s * .24, c: 0 }).box(w / n - .9, .8, .12, col('#4a4038'), { x: X, y: .65, z: F - s * .2, c: 0 }); } if (rnd() < .5) B.trim.box(w / n - .8, .8, .08, col(['#24365e', '#8c2a22', '#3d5a3a', '#e4dcc8'][Math.floor(rnd() * 4)]), { x: X, y: 3.2, z: F - s * .5, c: 0 }); }
    sign.long(x, 5.4, F - s * .16, s, Math.min(w - 1, 8), 1.5); for (let f = 0; 8.4 + f * 3.2 < H - 2 && f < 3; f++) if (rnd() < .75) sign.long(x + (rnd() - .5) * w * .3, 8.6 + f * 3.2, F - s * .16, s, Math.min(w - 1.5, 5.5), 1.35);
    for (const e of [-1, 1]) if (rnd() < .8) sign.tall(x + e * (w / 2 - .4), Math.min(H - 3.4, 8.8), F - s * 1, s, 1.35, 5.4); if (g) sign.screen(x, H - 5.4, F - s * .2, s, Math.min(w - 3, 6), 8.4);
    for (let i = 0; i < 3; i++) B.trim.box(.9, .7, .5, col('#b9bab4'), { x: x + (rnd() - .5) * (w - 2), y: 6 + Math.floor(rnd() * 3) * 3.2, z: F - s * .3, c: .04 });
  };
  const ho = () => 9.6 + Math.floor(rnd() * 4) * 3.2;
  mir(e => { shop(e * 57.6, 11, 14.5, 27, 1, 22.4, 1); // 북쪽: 유리 건물
    for (const [x, w, H, g] of [[101, 13, 19.2, 0], [114, 12, 25.6, 1], [136, 14, 16, 0], [150, 12, 22.4, 0], [163, 12, 28.8, 1], [180, 14, 19.2, 0]]) shop(e * x, w, 14.5, 27, 1, H, g);
    // 남쪽 골목: 작은 건물 두 줄 사이로 좁은 길
    for (const [x, w] of [[36.5, 9], [46, 9], [59.5, 9], [99, 10], [109.5, 10], [125, 11], [136.5, 11], [153, 11], [164.5, 11], [181, 13]]) shop(e * x, w, 14.5, 25.4, -1, ho(), 0);
    for (const [x, w] of [[34, 8], [50, 10], [60.5, 10], [98, 9], [115, 11], [126.5, 11], [144, 12], [156.5, 12], [175, 12]]) shop(e * x, w, 32.6, 43, -1, ho() - 1.6 - 1.6, 0);
  });
  // 큰 교차로 모퉁이의 전광판
  for (const [x, z, s] of [[-57.6, 14.2, 1], [57.6, 14.2, 1], [-101, 14.2, 1], [101, 14.2, 1]]) { B.prop.box(10.4, 7, .3, DK, { x, y: 14.6, z: z - .1, c: .05 }); sign.screen(x - 2.6, 14.6, z - .3, s, 4.9, 6.4); sign.screen(x + 2.6, 14.6, z - .3, s, 4.9, 6.4); }
  // 골목의 전봇대와 전선, 자판기, 등롱
  for (const s of [-1, 1]) { let p = null; for (let x = 33; x <= 185; x += 15) { if (x > 64 && x < 92) { p = null; continue; } const X = s * x, z = -26.3; bar(B.prop, V(X, 0, z), V(X, 9.6, z), .3, col('#8d877c')); for (const y of [8, 9]) bar(B.prop, V(X, y, z - 1.1), V(X, y, z + 1.1), .14, STL); B.prop.cyl(.3, .3, .9, STL, { x: X + .4, y: 7, z, up: 1, n: 8 }); if (p !== null) for (const [y, o] of [[9.1, -1], [9.1, 1], [8.1, -1], [8.1, 1]]) { const m = V((p + X) / 2, y - .7, z + o); bar(B.trim, V(p, y, z + o), m, .05, DK); bar(B.trim, m, V(X, y, z + o), .05, DK); } p = X; } }
  const VC = ['#c8342a', '#e8e6de', '#2f6aa8', '#e8e6de', '#c8342a']; const vend = brk('vend', (x, z, s, n) => { solid(x + (n - 1) * .6, z, n * 1.2, .9, 2); for (let i = 0; i < n; i++) { B.prop.box(1.1, 2, .85, col(VC[(i + n) % 5]), { x: x + i * 1.2, y: 1, z, c: .05 }); B.glow.box(.86, .85, .05, col('#eaf4ff', 1.5), { x: x + i * 1.2, y: 1.35, z: z - s * .44, c: 0 }); for (let j = 0; j < 4; j++) B.trim.box(.12, .26, .08, col(['#c8342a', '#2f6aa8', '#e0a63a', '#4f9a4a'][j]), { x: x + i * 1.2 - .3 + j * .2, y: 1.35, z: z - s * .47, c: 0 }); } });
  for (const e of [-1, 1]) { vend(e * 42 - 1, -32, -1, 3); vend(e * 121 - 1, -32, -1, 2); vend(e * 63 - 1, 13.6, 1, 2); vend(e * 30, 30.5, 1, 3); vend(e * 93.4, 26.4, 1, 2); }
  for (const e of [-1, 1]) for (const x of [36, 44, 57, 62, 100, 110, 124, 134, 152, 166]) for (let i = 0; i < 2; i++) { const X = e * (x + i * 1.2); B.glow.cyl(.24, .24, .62, col('#ff5a34', 1.6), { x: X, y: 3.1, z: -32.2, up: 1, n: 8 }); B.trim.box(.3, .08, .3, DK, { x: X, y: 3.45, z: -32.2, c: 0 }); }

  /* 탑 남쪽의 작은 신사와 벚나무 */
  const torii = (x, z, k) => { mir(e => { solid(x + e * 4.4 * k, z, .9, .9, 8 * k); B.prop.cyl(.36 * k, .44 * k, 8 * k, VER, { x: x + e * 4.4 * k, y: 4 * k, z, up: 1, n: 12 }).cyl(.56 * k, .56 * k, .8, DK, { x: x + e * 4.4 * k, y: .4, z, up: 1, n: 12 }); }); B.prop.box(10.6 * k, .55 * k, .5 * k, VER, { x, y: 6.5 * k, z, c: .04 }).box(12.4 * k, .6 * k, .8 * k, VER, { x, y: 8 * k, z, c: .05 }).box(13.2 * k, .34 * k, 1.1 * k, DK, { x, y: 8.45 * k, z, c: .08 }).box(.7 * k, 1 * k, .4 * k, VER, { x, y: 7.2 * k, z, c: 0 }); };
  torii(0, -31.5, 1); { const z = -42.6, r = col('#3c4a48'); wall(-7, 7, z - 3.4, z + 3.4, 0, 1.1, col('#9a958a')); solid(0, z, 12, 5.8, 5.6, 1.1); B.prop.box(11, 3.9, 5, col('#7a4a32'), { y: 3, z, c: .05 }); for (let i = 0; i < 6; i++) B.prop.box(.36, 4, .36, VER, { x: -5.6 + i * 2.24, y: 3, z: z + 2.75, c: 0 }); for (let i = 0; i < 4; i++) B.prop.box(15 - i * 2.5, .6, 8.8 - i * 2.1, r, { y: 5.2 + i * .55, z, c: .12 }); B.prop.box(8, .5, .6, tint(r, .7), { y: 7.4, z, c: .1 }); for (let i = 0; i < 3; i++) B.glow.box(1.7, 2, .06, LIT, { x: -3.4 + i * 3.4, y: 2.7, z: z + 2.55, c: 0 }); }
  for (const x of [-4, 4]) for (const z of [-34.5, -37.8]) { B.wall.box(.9, 1.5, .9, CON, { x: x * 1.4, y: .75, z, c: .1 }).box(1.3, .3, 1.3, CON, { x: x * 1.4, y: 2.25, z, c: .1 }); B.glow.box(.6, .6, .6, LIT, { x: x * 1.4, y: 1.8, z, c: 0 }); solid(x * 1.4, z, .9, .9, 2.4); }
  const PK = ['#e8a9b8', '#f0bfc8', '#dd97aa']; const cherry = brk('tree', (x, z, k = 1) => { solid(x, z, .7, .7, 4); bar(B.prop, V(x, 0, z), V(x + .3, 4.8 * k, z), .5, col('#4a3a34')); for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(); bar(B.prop, V(x + .2, 4 * k, z), V(x + Math.cos(a) * 2 * k, 6.6 * k, z + Math.sin(a) * 2 * k), .22, col('#4a3a34')); } for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 2.9 * k; B.leaf.box(1.3 + rnd() * 1.3, .8 + rnd() * .9, 1.3 + rnd() * 1.3, col(PK[i % 3], .8 + rnd() * .35), { x: x + Math.cos(a) * r, y: (6.6 + rnd() * 2) * k, z: z + Math.sin(a) * r, rx: rnd() * 3, ry: rnd() * 3, c: .35 }); } });
  for (const [x, z, k] of [[-12, -35, 1.1], [12, -35, 1.1], [-20, -41, 1.3], [20, -41, 1.3], [-26, -34, 1], [26, -34, 1], [-14, -44, 1], [14, -44, 1], [-68, -40, 1.1], [68, -40, 1.1]]) cherry(x, z, k);

  /* 엄폐물 */
  mir(e => {
    bus(e * 38, -11.4); bus(e * 93, 11.2); bus(e * 118, -10.6); barrier(e * 63, -10.8, 0); barrier(e * 66, 9.6, 1); barrier(e * 86, -22, 0); barrier(e * 72, 24, 0); barrier(e * 27, 12.6, 0); barrier(e * 18, -12.4, 1); barrier(e * 140, 11.4, 0); barrier(e * 105, 30, 1); barrier(e * 16, 30, 0); barrier(e * 30, -29.5, 1); barrier(e * 54, -29.2, 0); barrier(e * 150, -11, 0);
    pads.push({ x: e * 96, z: 38.3, r: 4 }, { x: e * 78, z: -40, r: 4.6 }, { x: e * 170, z: 38, r: 4.4 }, { x: e * 135, z: -38, r: 4.4 });
  });
  for (const { x, z, r } of pads) { B.prop.cyl(r, r + .2, .14, col('#4b5257'), { x, y: .07, z, up: 1, n: 14 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; B.glow.box(.2, 1.6, .2, col('#7dffc0', 3), { x: x + Math.cos(a) * r, y: .9, z: z + Math.sin(a) * r, c: 0 }); } }
  const CAR = ['#e0b02c', '#d8d5cc', '#2c2f36', '#3d6a4a', '#e0b02c', '#8d3a30', '#c9ccd0'];
  for (const [x, z, r] of [[52, 5, 1.5], [44, -6, 1.7], [84, 7, 2.2], [100, -5, 1.6], [112, 6, 1.4], [138, 5, 1.5], [21, 8, 1.3], [40, -29.4, 1.6]]) mir(e => car(x * e, z, r * e, col(CAR[Math.floor(rnd() * 7)])));
  // 가로등, 표지, 신호등
  for (const e of [-1, 1]) for (const x of [32, 54, 96, 116, 136, 156, 176]) for (const s of [-1, 1]) { const X = e * x, z = s * 13; brk('lamp', () => { B.trim.cyl(.09, .15, 7, STL, { x: X, y: 3.5, z, up: 1, n: 6 }).box(.14, .14, 2.2, STL, { x: X, y: 7, z: z - s, c: 0 }); B.glow.box(.34, .1, 1, LAMP, { x: X, y: 6.9, z: z - s * 1.7, c: 0 }); })(); }
  for (const e of [-1, 1]) for (const x of [64.6, 91.4]) { const X = e * x, s = x < 80 ? 1 : -1, z = s * 12.6; brk('lamp', () => { B.prop.box(.28, 6.8, .28, STL, { x: X, y: 3.4, z, c: 0 }).box(.2, .2, 4.4, STL, { x: X, y: 6.6, z: z - s * 2.2, c: 0 }).box(.4, .6, 1.8, DK, { x: X, y: 6.6, z: z - s * 4.2, c: .05 }); for (let i = 0; i < 3; i++) B.glow.box(.44, .34, .34, col(['#38d08a', '#5a4a20', '#5a201a'][i], i ? .5 : 2.2), { x: X, y: 6.6, z: z - s * (3.65 + i * .55), c: 0 }); sign.pick(x < 80 ? 0 : 2, X, 5.4, z - s * 1.6, s, 3.4, .9, 1); })(); }
  // 도착 지점
  gate('tokyo', B, solid, col);

  echo(h, 48, undefined, (x, z) => Math.abs(x) < 31.5 && Math.abs(z) < 30.8);
  // 신호탑이 없는 바깥 띠 가운데: 벚나무 공원
  for (const s of [-1, 1]) { for (const [x, z, k] of [[-24, 72, 1.3], [-12, 78, 1.1], [4, 70, 1.2], [16, 80, 1.3], [26, 72, 1], [-27, 84, 1], [27, 84.5, 1]]) cherry(x * s, z * s, k); for (const [x, z, r] of [[-18, 82, 0], [10, 75, 1], [-4, 82, 0], [20, 74, 0], [-16, 72, 1]]) barrier(x * s, z * s, r); vend(-2 * s, 76 * s, 1, 3); bus(8 * s, 91 * s); for (const x of [-20, -7, 7, 20]) B.prop.box(3, .5, .8, CON, { x: x * s, y: .3, z: 86 * s, c: .06 }); }
  /* 바깥 거리와 도심 */
  for (const s of [-1, 1]) for (let x = -W - 6; x < W + 6;) { const w = 13 + rnd() * 12, g = rnd() < .35, H = 12.8 + Math.floor(rnd() * 6) * 3.2; tower(g ? B.glassO : B.out, x + w / 2, s * (D + 11), w, 16, H, col(g ? '#c4bfc4' : PC[Math.floor(rnd() * 6)]), 1); x += w + (rnd() < .3 ? 5 : .5); }
  for (const s of [-1, 1]) for (const k of [-96, 0, 96]) for (const [z0, dd] of [[-36, 24], [-18.5, 9], [18.5, 9], [28, 8]]) { const z = z0 + k; if (Math.abs(z) < D) tower(B.glassO, s * (W + 13), z, 18, dd, 19.2 + Math.floor(rnd() * 7) * 3.2, col('#bdb6ba'), 1); }
  for (let i = 0; i < 64; i++) { const a = rnd() * 6.283, r = 1 + rnd(), g = rnd() < .5, w = 16 + rnd() * 18, H = Math.round((22 + rnd() * rnd() * 95) / 3.2) * 3.2, x = Math.cos(a) * (240 + r * 60), z = Math.sin(a) * (85 + r * 70); if (Math.abs(z) < 16) continue; tower(g ? B.glassO : B.out, x, z, w, w * (.7 + rnd() * .4), H, col(g ? '#b7afb6' : '#a3958c', .9), 0); }
}

// 바닥 도색: 대각선까지 건너는 교차로 두 곳
export function tokyoPaint(x, W, D, rnd) {
  const road = 'rgba(28,28,32,.42)', walk = 'rgba(178,168,158,.34)', L = 'rgba(236,232,222,.78)'; x.fillStyle = road; x.fillRect(-W, -10.4, W * 2, 20.8); for (const a of [-78, 78]) { x.fillRect(a - 12, -D, 24, D * 2); } x.fillStyle = 'rgba(28,28,32,.22)'; x.fillRect(-W, -32, W * 2, 6.2);
  x.fillStyle = walk; for (const s of [-1, 1]) for (const [a, b] of [[-W, -90], [-66, 66], [90, W]]) x.fillRect(a, s > 0 ? 10.6 : -14.4, b - a, 3.8);
  x.fillStyle = 'rgba(190,176,160,.4)'; x.fillRect(-30, -31, 60, 62); x.strokeStyle = 'rgba(70,58,50,.35)'; x.lineWidth = .08; for (let a = -30; a <= 30; a += 2.5) { x.beginPath(); x.moveTo(a, -31); x.lineTo(a, 31); x.moveTo(-30, a); x.lineTo(30, a); x.stroke(); } // 탑 밑 광장
  x.fillStyle = 'rgba(196,184,168,.5)'; x.fillRect(-3, -46, 6, 15);
  x.strokeStyle = L; x.lineWidth = .24; for (const [a, b] of [[-W, -92], [-64, -31], [31, 64], [92, W]]) { for (const o of [-10, 10]) { x.beginPath(); x.moveTo(a, o); x.lineTo(b, o); x.stroke(); } x.setLineDash([3, 4]); for (const o of [-5, 5]) { x.beginPath(); x.moveTo(a, o); x.lineTo(b, o); x.stroke(); } x.setLineDash([]); x.save(); x.strokeStyle = 'rgba(226,166,46,.85)'; for (const o of [-.26, .26]) { x.beginPath(); x.moveTo(a, o); x.lineTo(b, o); x.stroke(); } x.restore(); }
  for (const c of [-78, 78]) { x.save(); x.translate(c, 0); x.fillStyle = L; for (const s of [-1, 1]) { for (let i = -5; i <= 5; i++) x.fillRect(s * 14.4 - 1.8, i * 1.7 - .45, 3.6, .9); for (let i = -6; i <= 6; i++) x.fillRect(i * 1.7 - .45, s * 12.8 - 1.7, .9, 3.4); x.save(); x.rotate(s * .72); for (let i = -7; i <= 7; i++) x.fillRect(i * 1.7 - .45, -1.9, .9, 3.8); x.restore(); }
    x.strokeStyle = L; x.lineWidth = .24; for (const s of [-1, 1]) { x.setLineDash([3, 3]); x.beginPath(); x.moveTo(0, s * 17); x.lineTo(0, s * D); x.stroke(); x.setLineDash([]); x.fillRect(s > 0 ? -11 : 1, s * 16.4 - .25, 10, .5); x.save(); x.translate(s > 0 ? -6 : 6, s * 21); if (s < 0) x.rotate(Math.PI); x.scale(.8, 1.4); x.font = '3px ' + JP.font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('止まれ', 0, 0); x.restore(); } x.restore(); }
  for (let i = 0; i < 260; i++) { const a = (rnd() - .5) * 70, b = -26 - rnd() * 21; x.fillStyle = `rgba(240,190,204,${.3 + rnd() * .5})`; x.fillRect(a, b, .22, .16); } // 떨어진 꽃잎
}
