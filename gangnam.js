// 강남 거리: 좁은 도로와 광장이 번갈아 이어지는 380m 전장. 간판 글자는 모두 업종 이름으로 새로 만들었다
import * as THREE from 'three';
import { col, tint } from './geo.js';

export const ROUTE = [[-158, 0], [-112, 0], [-86, -8], [-60, 0], [12, 0], [36, 8], [60, 0], [128, 0], [164, 0]];
// 건물 줄: [중심 x, 너비, 북쪽 종류, 남쪽 종류]  o=들어갈 수 있는 폐건물, g=유리 빌딩, f=낡은 상가
const ROWS = [[-176, 24, 'g', 'f'], [-148, 24, 'o', 'g'], [-121, 20, 'f', 'o'], [-48, 22, 'o', 'g'], [-21, 24, 'g', 'o'], [4, 20, 'o', 'f'], [73, 22, 'f', 'o'], [99, 24, 'o', 'g'], [124, 20, 'g', 'o']];
export const Z0 = 14, Z1 = 28;

export function gangnam(h) {
  const { brk, B, solid, tower, barrier, car, bus, container, boxes, ramps, pads, roofs, rnd, W, D } = h;
  const CON = col('#a8a69c'), DK = col('#2b2d30'), STL = col('#5c6166'), REB = col('#6b4a38'), TREE = ['#5f6b45', '#6d7348', '#515e40'];
  const sign = signs(B.sign);

  const ramp = (x0, x1, z0, z1, y0, y1, n) => { // x0(낮은 쪽)에서 x1(높은 쪽)으로
    const s = Math.sign(x1 - x0), L = Math.abs(x1 - x0); ramps.push(1);
    for (let i = 0; i < n; i++) { const a = x0 + s * L * i / n, b = x0 + s * L * (i + 1) / n; boxes.push({ x0: Math.min(a, b), x1: Math.max(a, b), y0: 0, y1: y0 + (y1 - y0) * (i + .5) / n, z0, z1, ramp: 1 }); }
    const V = (x, y, z) => new THREE.Vector3(x, y, z), k = tint(CON, .6), f = (q, c, n) => { const a = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])); B.wall.face(a.dot(n) < 0 ? q.reverse() : q, c); };
    f([V(x0, y0, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y0, z1)], CON, V(0, 1, 0)); f([V(x0, y0, z0), V(x1, 0, z0), V(x1, y1, z0)], k, V(0, 0, -1)); f([V(x0, y0, z1), V(x1, 0, z1), V(x1, y1, z1)], k, V(0, 0, 1));
    for (const z of [z0 + .1, z1 - .1]) B.prop.box(L, .12, .12, col('#c79a3a'), { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + .06, z, rz: Math.atan2(y1 - y0, x1 - x0) * (s > 0 ? 1 : -1) + (s > 0 ? 0 : 0), c: 0 });
  };
  const slab = (x0, x1, z0, z1, top, c = CON) => { solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, .6, top - .6, 1); B.wall.box(x1 - x0, .6, z1 - z0, c, { x: (x0 + x1) / 2, y: top - .3, z: (z0 + z1) / 2, c: .05 }); };

  // 들어갈 수 있는 폐건물: 1층은 뚫려 있고, 뒷골목 경사로로 2층에 오른다. 옥상은 부스터로 오른다
  const ruin = (x, w, s) => {
    const a = x - w / 2, b = x + w / 2, z = q => s * q, zz = (p, q) => s > 0 ? [p, q] : [-q, -p], F2 = 6.8, F3 = 13.8, c = col(['#a59f90', '#98988f', '#ada38f'][Math.floor(rnd() * 3)]);
    slab(a, b, ...zz(Z0, Z1), F2, c); slab(a, b - 7, ...zz(Z0, Z1), F3, c); slab(b - 7, b, ...zz(Z0 + 5, Z1), F3, c);
    for (const px of [a + .8, x, b - .8]) for (const pz of [Z0 + .8, Z1 - .8]) { solid(px, z(pz), 1.3, 1.3, F3 - .6); B.wall.box(1.3, F3 - .6, 1.3, c, { x: px, y: (F3 - .6) / 2, z: z(pz), c: .08 }); }
    // 난간: 군데군데 뚫려 있어 뛰어내릴 수 있다
    for (const [y, n] of [[F2, 0], [F3, 1]]) for (const [p, q] of [[a, a + w * .3], [x - 2, x + w * .24]]) { if (n && q > b - 7) continue; solid((p + q) / 2, z(Z0 + .25), q - p, .5, 1.3, y); B.wall.box(q - p, 1.3, .5, c, { x: (p + q) / 2, y: y + .65, z: z(Z0 + .25), c: .04 }); }
    // 뒷벽 일부, 부서진 벽 조각과 철근
    solid(a + 3, z(Z1 - .3), 6, .6, F3 - .6); B.fac.box(6, F3 - .6, .6, tint(c, .9), { x: a + 3, y: (F3 - .6) / 2, z: z(Z1 - .3), c: 0 });
    for (let i = 0; i < 9; i++) { const q = b - 7 + rnd() * 7; B.prop.box(.07, .9 + rnd(), .07, REB, { x: q, y: F3 + .1, z: z(Z0 + 4.6 + rnd() * .6), rx: (rnd() - .5) * 2, c: 0 }); B.wall.box(.4 + rnd() * 1.4, .3 + rnd() * .8, .4 + rnd(), tint(c, .85), { x: a + rnd() * w, y: F3 + 1 - rnd() * .8 - (i % 2 ? F3 - F2 : 0), z: z(Z0 + 1.6 + rnd() * 9), ry: rnd() * 3, rx: rnd() * .5, c: .05 }); }
    for (const f of [F2, F3]) for (let i = 0; i < 3; i++) B.prop.box(w * .98, .14, .14, STL, { x, y: f - .75, z: z(Z0 + 3 + i * 4), c: 0 });
    // 뒷골목 경사로와 층계참
    ramp(b - 25, b - 5, ...zz(Z1, Z1 + 4.6), 0, F2, 36); slab(b - 5, b, ...zz(Z1, Z1 + 4.6), F2);
    sign.long(a + 5, F2 - 1.5, z(Z0 - .12), s, 7, 1.7); sign.long(b - 5, F3 - 1.6, z(Z0 + (b - 5 > b - 7 ? 4.8 : -.12)), s, 6, 1.5); sign.tall(a - .1, F2 + 2.2, z(Z0 - 1), s, 1.5, 5.4);
    roofs.push({ x: x - 4, y: F3, z: z(Z0 + 7) }, { x: x, y: F2, z: z(Z0 + 7) });
  };
  const shop = (x, w, s, kind) => { // 막힌 상가: 아래층 점포와 층층이 달린 간판
    const H = (kind === 'g' ? 25.6 : 16) + Math.floor(rnd() * 4) * 3.2, z = s * (Z0 + Z1) / 2, c = col(kind === 'g' ? '#c4ccca' : ['#b9ae98', '#a7a294', '#c2b7a0'][Math.floor(rnd() * 3)]);
    solid(x, z, w, Z1 - Z0, H); tower(kind === 'g' ? B.glass : B.fac, x, z, w, Z1 - Z0, H, c, 1);
    B.prop.box(w + .3, .5, .9, STL, { x, y: 4.4, z: s * (Z0 - .3), c: .05 }).box(w - 1, 3.8, .2, col('#262b2e'), { x, y: 2.1, z: s * (Z0 - .08), c: 0 });
    for (let i = 0; i <= 4; i++) B.prop.box(.5, 4.2, .5, col('#8d8a80'), { x: x - w / 2 + .3 + i * (w - .6) / 4, y: 2.1, z: s * (Z0 - .1), c: .03 });
    for (let i = 0; i < 3; i++) sign.long(x - w / 3 + i * w / 3, 5.6, s * (Z0 - .5), s, w / 3 - .6, 1.6);
    const R = kind === 'g' ? 2 : 4; for (let f = 0; f < R; f++) for (let i = 0; i < 2; i++) if (rnd() < .8) sign.long(x + (i ? 1 : -1) * w * (.18 + rnd() * .1), 8.6 + f * 3.2, s * (Z0 - .14), s, 5 + rnd() * 2, 1.5);
    for (const e of [-1, 1]) sign.tall(x + e * (w / 2 - .4), 9.4, s * (Z0 - 1), s, 1.5, 6);
    if (kind === 'g') sign.screen(x, H - 6, s * (Z0 - .25), s, 6.4, 9);
  };
  for (const [x, w, n, s] of ROWS) for (const [k, e] of [[n, 1], [s, -1]]) k === 'o' ? ruin(x, w, e) : shop(x, w, e, k);

  // 미디어폴: 강남대로를 따라 선 전광판 기둥
  for (const [a, b] of [[-186, -112], [-58, 12], [62, 132]]) for (let x = a + 9, i = 0; x < b; x += 24, i++) { const s = i % 2 ? 1 : -1, z = s * 12.4; solid(x, z, 1.5, .6, 10); B.prop.box(1.5, 10.4, .5, col('#33373a'), { x, y: 5.2, z, c: .06 }); sign.screen(x, 6.4, z - s * .28, s, 1.25, 6.6); sign.screen(x, 6.4, z + s * .28, -s, 1.25, 6.6); }
  // 가로수
  const tree = brk('tree', (x, z) => { B.prop.cyl(.14, .24, 4.4, col('#5a4a38'), { x, y: 2.2, z, up: 1, n: 7 }); for (let i = 0; i < 7; i++) B.leaf.box(1.3 + rnd() * 1.6, 1 + rnd() * 1.2, 1.3 + rnd() * 1.6, col(TREE[i % 3], .75 + rnd() * .5), { x: x + (rnd() - .5) * 2.2, y: 4.4 + rnd() * 2.6, z: z + (rnd() - .5) * 2.2, rx: rnd() * 3, ry: rnd() * 3, c: .3 }); });
  for (const [a, b] of [[-186, -114], [-57, 11], [63, 131]]) for (let x = a, i = 0; x < b; x += 12, i++) tree(x, (i % 2 ? 1 : -1) * 12.6);
  for (const [x, z] of [[-104, 24], [-96, 30], [-68, -30], [-74, 33], [18, 30], [26, -26], [50, -32], [54, 26], [140, 30], [150, -28], [176, 22], [178, -20], [142, -32]]) tree(x, z);

  // 광장: 지하철 출입구, 버스, 엄폐물
  const subway = (x, z, s, no) => {
    solid(x, z, 5, 9.4, 3.6); B.wall.box(5, 1.1, 9.4, CON, { x, y: .55, z, c: .05 }).box(5, 3.5, .4, CON, { x, y: 1.75, z: z + s * 4.5, c: .04 }); B.prop.box(4.2, .1, 8.4, DK, { x, y: 1.12, z, c: 0 }).box(5.6, .22, 10, col('#3b4144'), { x, y: 3.7, z, rx: s * .05, c: .04 });
    for (const a of [-2.3, 2.3]) for (const b of [-4, 0, 4]) B.prop.box(.18, 2.6, .18, STL, { x: x + a, y: 2.4, z: z + b, c: 0 });
    B.prop.box(.2, 6, .2, STL, { x: x + 3.4, y: 3, z: z - s * 4.6, c: 0 }); for (const e of [1, -1]) sign.pick(no, x + 3.4, 5.6, z - s * 4.6 + e * .14, -e, 3.2, .9);
  };
  subway(-100, 22, 1, 0); subway(-70, -22, -1, 0); subway(22, -22, -1, 1); subway(52, 20, 1, 1); subway(146, 22, 1, 0);
  const slabUp = brk('slab', (x, z, r) => { solid(x, z, r ? 2 : 6.4, r ? 6.4 : 2, 2.6); B.wall.box(6.4, 2.8, 1.1, CON, { x, y: 1.2, z, ry: r ? 1.571 : 0, rx: .28, rz: .06, c: .08 }).box(2.4, 1.2, 1.8, tint(CON, .8), { x: x + 1, y: .5, z: z + .6, ry: .6, rz: .3, c: .1 }); for (let i = 0; i < 4; i++) B.prop.box(.07, 1.3, .07, REB, { x: x - 1.5 + i, y: 2.6, z, rx: (i - 1.5) * .4, c: 0 }); });
  bus(-84, 15); bus(34, -14); bus(-160, 9.4); bus(108, -9.6); bus(152, -13);
  for (const [x, z, r] of [[-105, -14, 0], [-92, 27, 1], [-66, 13, 0], [-77, -28, 1], [16, 16, 0], [44, 26, 1], [30, -28, 0], [56, -14, 1], [140, 13, 0], [160, 22, 1], [172, -10, 0], [-140, 35, 1], [-30, -35, 1], [84, 36, 1], [116, -36, 1], [-38, 36, 1], [6, -36, 1]]) slabUp(x, z, r);
  barrier(-128, -9, 0); barrier(-36, 9, 0); barrier(-8, -9, 0); barrier(82, 9.4, 0); barrier(-96, -25, 1); barrier(40, 15, 0); barrier(148, 6, 1); barrier(-115, 24, 1);
  container(-88, -33, 0, 2); container(46, -30, 1, 1); container(154, 33, 0, 2);
  const CAR = ['#d9731f', '#c9c4ba', '#3a3d42', '#d9731f', '#6b6f72', '#a03a2e', '#ddd8cc'];
  for (const [x, z, r] of [[-170, -6, 1.4], [-138, 5, 1.7], [-131, 9, .3], [-118, -4, 2.2], [-94, 8, .9], [-73, 5, 1.8], [-63, -8, 1.2], [-42, -6, 1.5], [-27, 7, 1.9], [-12, 5, 1.4], [8, -7, .5], [20, 5, 1.2], [46, 4, 2], [66, -6, 1.6], [90, 6, 1.4], [104, 7, 2.4], [121, 6, 1.7], [136, -6, .8], [158, 10, 1.9], [170, 12, .4], [-150, 34, .2], [92, -35, 3], [-20, 34, .1]]) car(x, z, r, col(CAR[Math.floor(rnd() * 7)]));
  for (const [x, z] of [[-90, 38], [-56, -36], [28, 38], [-2, 36], [142, -38], [68, -36], [-150, -36], [112, 36]]) { pads.push({ x, z, r: 4.6 }); B.prop.cyl(4.6, 4.8, .14, col('#4b5257'), { x, y: .07, z, up: 1, n: 18 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; B.glow.box(.2, 1.6, .2, col('#7dffc0', 3), { x: x + Math.cos(a) * 4.7, y: .9, z: z + Math.sin(a) * 4.7, c: 0 }); } }
  // 도로 표지와 신호등
  for (const [x, s, t] of [[-114, 1, 2], [-57, -1, 3], [15, 1, 2], [61, -1, 3], [133, 1, 2]]) { brk('lamp', () => { const z = s * 13; B.prop.box(.3, 7.4, .3, STL, { x, y: 3.7, z, c: 0 }).box(.24, .24, 5, STL, { x, y: 7.2, z: z - s * 2.4, c: 0 }); sign.pick(t, x, 6.3, z - s * 2.6, s, 4.6, 1.9, 1); B.prop.box(.5, .5, 1.6, DK, { x, y: 7.2, z: z - s * 5, c: .05 }); B.glow.box(.1, .3, .3, col('#ff5a30', 5), { x: x - .28, y: 7.2, z: z - s * 5.5, c: 0 }); })(); }
  // 돌무더기
  for (let i = 0; i < 260; i++) { const x = (rnd() - .5) * 2 * W, z = (rnd() - .5) * 2 * (D - 3); if (Math.abs(z) > 6 && Math.abs(z) < 11) continue; const q = .2 + rnd() * rnd() * 1.1; B.wall.box(q * 1.6, q, q * 1.2, tint(CON, .6 + rnd() * .4), { x, y: q * .3, z, rx: rnd(), ry: rnd() * 3, rz: rnd() * .5, c: .05 }); }
  // 도착 지점
  B.glow.box(.3, .1, 22, col('#ffcf4a', 2.4), { x: 164, y: .06, z: 0, c: 0 }); for (const s of [-1, 1]) { B.prop.box(1, 9, 1, col('#4b5257'), { x: 164, y: 4.5, z: s * 11.4, c: .1 }); solid(164, s * 11.4, 1, 1, 9); B.glow.box(.2, 6, .2, col('#ffcf4a', 3), { x: 163.4, y: 5, z: s * 11.4, c: 0 }); }

  // 바깥 거리와 고층 빌딩
  const FC = ['#b5b2a2', '#a3a298', '#8f9088', '#c0bcab'];
  for (const s of [-1, 1]) for (let x = -W - 6; x < W + 6;) { const w = 16 + rnd() * 14, g = rnd() < .5, H = 16 + Math.floor(rnd() * 9) * 3.2; tower(g ? B.glassO : B.out, x + w / 2, s * (D + 11), w, 16, H, col(g ? '#c0c8c6' : FC[Math.floor(rnd() * 4)]), 1); if (rnd() < .6) sign.tall(x + w / 2, 11, s * (D + 2.6), s, 1.6, 6.4); x += w + (rnd() < .25 ? 6 : .5); }
  for (const s of [-1, 1]) for (let z = -D; z < D; z += 27) tower(B.glassO, s * (W + 12), z + 13, 18, 26, 32 + Math.floor(rnd() * 8) * 3.2, col('#b9c2c0'), 1);
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, r = 1 + rnd(), g = rnd() < .6, w = 18 + rnd() * 18, H = Math.round((34 + rnd() * rnd() * 120) / 3.2) * 3.2; tower(g ? B.glassO : B.out, Math.cos(a) * (230 + r * 60), Math.sin(a) * (80 + r * 70), w, w * (.7 + rnd() * .4), H, col(g ? '#b4bebc' : '#99978b', .9), 0); }
  // 비틀린 유리 탑(이 전장의 이정표)
  for (let i = 0; i < 26; i++) { const t = i / 26, w = 26 - Math.sin(t * 3.14) * 5; B.glassO.box(w, 5.3, w, col('#b8c6c4'), { x: 214, y: i * 5.2 + 2.6, z: -74, ry: t * 1.25, c: 0 }); }
}

// 바닥 도색
export function gangnamPaint(x, W, D, rnd) {
  const road = 'rgba(30,31,32,.34)', walk = 'rgba(176,172,160,.32)'; x.fillStyle = road; x.fillRect(-W, -10.4, W * 2, 20.8);
  for (const a of [-86, 36]) { x.fillStyle = road; x.fillRect(a - 9, -D, 18, D * 2); }
  x.fillStyle = walk; for (const s of [-1, 1]) x.fillRect(-W, s > 0 ? 10.6 : -14, W * 2, 3.4);
  x.strokeStyle = 'rgba(60,58,54,.35)'; x.lineWidth = .06; for (let a = -W; a < W; a += 1.2) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(a, s * 10.6); x.lineTo(a, s * 14); x.stroke(); }
  x.lineWidth = .26; x.strokeStyle = 'rgba(222,168,52,.9)'; for (const o of [-.28, .28]) { x.beginPath(); x.moveTo(-W, o); x.lineTo(W, o); x.stroke(); }
  x.strokeStyle = 'rgba(64,116,190,.8)'; for (const o of [-3.7, 3.7]) { x.beginPath(); x.moveTo(-W, o); x.lineTo(W, o); x.stroke(); } // 버스 전용 차로
  x.strokeStyle = 'rgba(232,228,214,.65)'; x.setLineDash([3, 4]); for (const o of [-7.1, 7.1]) { x.beginPath(); x.moveTo(-W, o); x.lineTo(W, o); x.stroke(); } for (const a of [-86, 36]) for (const o of [-4, 4]) { x.beginPath(); x.moveTo(a + o, -D); x.lineTo(a + o, D); x.stroke(); } x.setLineDash([]);
  x.fillStyle = 'rgba(232,228,214,.66)'; for (const a of [-97.5, -73.5, 24.5, 47.5]) for (let i = -6; i <= 6; i++) x.fillRect(a - 2, i * 1.6 - .4, 4, .8);
  x.font = '900 5px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const a of [-140, -30, 95]) { x.save(); x.translate(a, 1.9); x.rotate(Math.PI / 2); x.scale(.62, 1.3); x.fillText('버스', 0, 0); x.restore(); }
  for (let i = 0; i < 24; i++) { const a = (rnd() - .5) * 2 * W, b = (rnd() - .5) * 60, r = 2 + rnd() * 4, g = x.createRadialGradient(a, b, r * .15, a, b, r); g.addColorStop(0, 'rgba(8,7,6,.75)'); g.addColorStop(.55, 'rgba(20,17,14,.4)'); g.addColorStop(1, 'rgba(20,17,14,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
}

/* ---------- 간판 ---------- */
const PICK = [['강남역 11', '#f3f1e8', '#2a8f4c'], ['강남역 5', '#f3f1e8', '#2a8f4c'], ['강남대로 ↑', '#1d6a45', '#f2f4ee'], ['테헤란로 →', '#1d6a45', '#f2f4ee']];
const LONG = ['24시 국밥', '영어학원', '안과 3층', '노래연습장', '커피', '약국', '면접 정장', '치과', '떡볶이', '만화카페', '피부과', '분식', '당구장', '사진관', '빵집', '미용실', '한의원', '고기집', '문구', '필라테스', '중고폰', '볼링장', '토익', '냉면', '꽃집', '안경', '치킨', '세탁소'];
const TALL = ['성형외과', '피씨방', '노래방', '임대문의', '한식뷔페', '공인중개', '찜질방', '코인세탁', '방탈출', '수학학원', '이자카야', '정형외과', '스크린골프', '고시원', '횟집', '헬스장'];
const PAL = [['#e8e2d0', '#b3261e'], ['#b3261e', '#fff3d6'], ['#1f4e8c', '#f4f1e6'], ['#f0c419', '#2a2118'], ['#1e6b52', '#f3efe0'], ['#22252a', '#ffd76a'], ['#f3efe6', '#1f4e8c'], ['#d9621e', '#fff6e2'], ['#5b2a6e', '#ffe6f2']];
export function signTexture(J) { // J: 다른 도시의 간판 글자
  const pick = J?.pick || PICK, long = J?.long || LONG, tall = J?.tall || TALL, FN = J?.font || '"Black Han Sans",sans-serif';
  const c = document.createElement('canvas'); c.width = c.height = 2048; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  const put = (a, b, w, h, bg, fg, t, vert) => {
    x.fillStyle = bg; x.fillRect(a, b, w, h); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 6; x.strokeRect(a + 3, b + 3, w - 6, h - 6); x.fillStyle = fg; const n = [...t];
    if (vert) { const s = Math.min(w * .78, h * .92 / n.length); x.font = `${s}px ${FN}`; n.forEach((k, i) => { x.save(); x.translate(a + w / 2, b + h / 2 + (i - (n.length - 1) / 2) * s * 1.02); if (k === 'ー') x.rotate(Math.PI / 2); x.fillText(k, 0, 0); x.restore(); }); } else { let s = h * .7; x.font = `${s}px ${FN}`; const m = x.measureText(t).width; if (m > w * .88) x.font = `${s * w * .88 / m}px ${FN}`; x.fillText(t, a + w / 2, b + h * .53); }
  };
  [...pick, ...long.map((t, i) => [t, ...PAL[(i * 4) % 9]])].forEach(([t, bg, fg], i) => put(i % 4 * 512, (i >> 2) * 128, 512, 128, bg, fg, t));
  tall.forEach((t, i) => put(i * 128, 1024, 128, 512, ...PAL[(i * 5 + 1) % 9], t, 1));
  for (let i = 0; i < 8; i++) { // 전광판 화면
    const a = i * 256, b = 1536; x.save(); x.beginPath(); x.rect(a, b, 256, 512); x.clip(); const P = [['#123a7a', '#53d6ff'], ['#7a1230', '#ffb14a'], ['#0d4a44', '#a8ffcf'], ['#2d1a5e', '#ff7ad0'], ['#8a3a08', '#ffe27a'], ['#0c1220', '#ff4a3a'], ['#1a2c1c', '#d8ff5a'], ['#101418', '#8fd0e8']][i], g = x.createLinearGradient(a, b, a + 256, b + 512); g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); x.fillStyle = g; x.fillRect(a, b, 256, 512);
    if (i === 5) { x.fillStyle = '#ff4a3a'; x.font = '74px ' + FN; (J?.warn || ['대피', '하십', '시오']).forEach((t, j) => x.fillText(t, a + 128, b + 150 + j * 92)); } else if (i === 7) { for (let j = 0; j < 260; j++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .5})`; x.fillRect(a + Math.random() * 256, b + Math.random() * 512, 30, 3); } } else { x.fillStyle = 'rgba(255,255,255,.88)'; for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(a + 60 + j * 70, b + 170 + Math.sin(i + j * 2) * 60, 26 + (i * 13 + j * 17) % 40, 0, 7); x.globalAlpha = .35; x.fill(); } x.globalAlpha = 1; x.font = '58px ' + FN; x.fillText((J?.screen || ['새해', '세일', '여행', '공연', '개업', '', '운동'])[i] || '', a + 128, b + 400); }
    for (let j = 0; j < 512; j += 4) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(a, b + j, 256, 1.6); } x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function signs(b) {
  let n = 0; const V = (x, y, z) => new THREE.Vector3(x, y, z), lit = () => [1.5, .34, 1.1, .3, .8, 1.7, .42][n % 7];
  // s: 벽이 있는 쪽. 간판은 도로(-s) 쪽을 본다
  const quad = (x, y, z, s, w, h, r, k, side) => { const c = new THREE.Color(k, k, k), u0 = r[0] / 2048 + .001, u1 = (r[0] + r[2]) / 2048 - .001, v1 = 1 - r[1] / 2048 - .001, v0 = 1 - (r[1] + r[3]) / 2048 + .001, e = side ? 0 : -s; const p = side ? [V(x, y - h / 2, z - w / 2 * -side), V(x, y - h / 2, z + w / 2 * -side), V(x, y + h / 2, z + w / 2 * -side), V(x, y + h / 2, z - w / 2 * -side)] : [V(x - w / 2 * e, y - h / 2, z), V(x + w / 2 * e, y - h / 2, z), V(x + w / 2 * e, y + h / 2, z), V(x - w / 2 * e, y + h / 2, z)]; b.face(p, c, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); };
  return {
    long(x, y, z, s, w, h) { const i = 4 + (n++ * 11) % 28; quad(x, y, z, s, w, h, [i % 4 * 512, (i >> 2) * 128, 512, 128], lit()); },
    tall(x, y, z, s, w, h) { const i = (n++ * 7) % 16, r = [i * 128, 1024, 128, 512], k = lit(); quad(x - .16, y, z, s, w, h, r, k, 1); quad(x + .16, y, z, s, w, h, r, k, -1); },
    screen(x, y, z, s, w, h) { quad(x, y, z, s, w, h, [(n++ * 5) % 8 * 256, 1536, 256, 512], n % 5 ? 1.7 : .2); },
    pick(i, x, y, z, s, w, h, side) { const r = [i % 4 * 512, 0, 512, 128]; if (side) { quad(x - .1, y, z, s, w, h, r, 1, 1); quad(x + .1, y, z, s, w, h, r, 1, -1); } else quad(x, y, z, s, w, h, r, 1); },
  };
}
