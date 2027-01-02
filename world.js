// 폐항구 7번 부두: 지형, 충돌 상자, 길 찾기 격자
import * as THREE from 'three';
import { Builder, col, tint } from './geo.js';
import { gangnam, gangnamPaint, signTexture } from './gangnam.js';
import { park, parkPaint, Forest } from './park.js';
import { mars, marsPaint } from './mars.js';
import { tokyo, tokyoPaint, JP } from './tokyo.js';
import { rangeMap, rangePaint } from './range.js';
import { city, CityView } from './city.js';
import { WIDE, EDGE, fold } from './wide.js';
export let view = null;

export let W = 84, D = 54, MAP = '';       // 맵 절반 크기(m)
export const SUN = new THREE.Vector3(-.62, .5, .42).normalize();
export const boxes = [], pads = [], ramps = [], roofs = [];
export const things = []; // 부서지는 물건. smash.js가 쓴다
const CELL = 2, LAY = 3; let NX = 84, NZ = 54, NC = NX * NZ; // 길 찾기 격자. 한 칸에 최대 3개 층
export const nav = { h: new Float32Array(0), ok: new Uint8Array(0) };

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mir = f => { f(1); f(-1); };          // 점대칭으로 양 팀 조건을 같게 한다

export let root; export let forest = null; const LONG = { ...Object.fromEntries(Object.entries(WIDE).map(([k, w]) => [k, w.h * 2 + EDGE])), city: 300 }; // 긴 맵의 절반 너비(z)
export function buildWorld(top, tex, aniso, map = 'dock') {
  if (root) { top.remove(root); root.traverse(o => { if (o.geometry) { o.geometry.dispose(); if (o.material.userData.own) o.material.map?.dispose(); o.material.dispose(); } }); }
  root = new THREE.Group(); top.add(root); const scene = root; seed = 7; MAP = map; gN = -1; view = null; const C = map === 'city'; things.length = boxes.length = pads.length = ramps.length = roofs.length = 0;
  W = C ? 300 : LONG[map] ? 190 : map === 'dock' ? 126 : 84; D = LONG[map] || (map === 'dock' ? 72 : 54); forest = null; const P = map === 'park', M = map === 'mars', trees = [], tufts = []; NX = W; NZ = D; NC = NX * NZ;
  const B = { wall: new Builder(1 / 9), cont: new Builder(1 / 3), side: new Builder(1 / 5), prop: new Builder(.25), glow: new Builder(.25), fac: new Builder(1 / 12.8), out: new Builder(1 / 12.8), glass: new Builder(1 / 12.8), glassO: new Builder(1 / 12.8), sign: new Builder(1), leaf: new Builder(.2), turf: new Builder(.2), water: new Builder(.1) };
  const solid = (x, z, w, d, h, y0 = 0, floor = 0) => boxes.push({ floor, x0: x - w / 2, x1: x + w / 2, y0, y1: y0 + h, z0: z - d / 2, z1: z + d / 2 });
  // 이 안에서 그린 꼭짓점과 충돌 상자를 한 물건으로 묶어 둔다
  const brk = (kind, fn) => (...q) => { const L = Object.values(B), s = L.map(b => b.p.length), n = boxes.length; const r = fn(...q); const parts = []; L.forEach((b, i) => { if (b.p.length > s[i]) parts.push({ b, i: s[i] / 3, n: (b.p.length - s[i]) / 3 }); }); things.push({ kind, parts, boxes: boxes.slice(n), rub: rubble(kind, parts, B.prop) }); return r; };
  // 바닥에 닿는 쪽을 어둡게 해서 무게감을 준다
  const block = (b, x, z, w, d, h, c, y0 = 0, roof = c) => {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, ym = Math.min(h * .5, 2.6), V = (a, y, q) => new THREE.Vector3(a, y0 + y, q), k = tint(c, .5);
    const quad = (ax, az, bx, bz) => { b.face([V(ax, 0, az), V(bx, 0, bz), V(bx, ym, bz), V(ax, ym, az)], [k, k, c, c]); b.face([V(ax, ym, az), V(bx, ym, bz), V(bx, h, bz), V(ax, h, az)], c); };
    quad(x0, z1, x1, z1); quad(x1, z0, x0, z0); quad(x1, z1, x1, z0); quad(x0, z0, x0, z1);
    b.face([V(x0, h, z1), V(x1, h, z1), V(x1, h, z0), V(x0, h, z0)], roof);
  };
  const CC = ['#c8553a', '#3f7f96', '#d8a03c', '#6d8f5a', '#b9b4a6', '#8b4a4f', '#4a5d7d'];
  const container = (x, z, along, n) => {
    const w = along ? 4.9 : 12.2, d = along ? 12.2 : 4.9; solid(x, z, w, d, 2.6 * n);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const c = col(CC[Math.floor(rnd() * CC.length)], .8), cx = x + (along ? s * 1.23 : 0), cz = z + (along ? 0 : s * 1.23), a = along ? 2.4 : 12.1, b = along ? 12.1 : 2.4, y = i * 2.6;
      block(B.cont, cx, cz, a, b, 2.55, c, y);
      const F = tint(c, .62);
      for (const e of [-1, 1]) for (const g of [-1, 1]) B.prop.box(.16, 2.58, .16, F, { x: cx + e * a / 2, y: y + 1.28, z: cz + g * b / 2, c: 0 });
      for (const g of [-1, 1]) for (const yy of [.08, 2.48]) along ? B.prop.box(.12, .16, b, F, { x: cx + g * a / 2, y: y + yy, z: cz, c: 0 }) : B.prop.box(a, .16, .12, F, { x: cx, y: y + yy, z: cz + g * b / 2, c: 0 });
    }
  };
  const HAZ = [col('#e2b23a', .85), col('#22211f')], STL = col('#5c6166'), DK = col('#2b2d30'), CON = col('#b9b0a3'), LAMP = col('#ffd9a0', 6), WIN = col('#1d2730'), WLIT = col('#ffc27a', 3.2);
  const barrier = brk('barrier', (x, z, along) => {
    const w = along ? 1.5 : 6.5, d = along ? 6.5 : 1.5; solid(x, z, w, d, 2.4);
    along ? B.prop.box(1.5, 2.4, 6.5, CON, { x, y: 1.2, z, tx: .5, c: .1 }) : B.prop.box(6.5, 2.4, 1.5, CON, { x, y: 1.2, z, tz: .5, c: .1 });
    for (let i = 0; i < 6; i++) { const t = -2.7 + i * 1.08; along ? B.prop.box(.84, .35, 1.08, HAZ[i % 2], { x, y: 2.28, z: z + t, c: 0 }) : B.prop.box(1.08, .35, .84, HAZ[i % 2], { x: x + t, y: 2.28, z, c: 0 }); }
  });
  const car = brk('car', (x, z, r, c) => { // 사람 크기의 차: 기체가 얼마나 큰지 보여 준다
    const q = new Builder(.25); q.box(1.75, .6, 4.2, c, { y: .62, c: .14 }).box(1.5, .55, 2.1, tint(c, .8), { y: 1.15, z: .15, c: .1, tx: .8, tz: .7 }).box(1.54, .36, 1.75, WIN, { y: 1.16, z: .15, c: .04, tx: .84, tz: .8 });
    for (const a of [-1, 1]) for (const e of [-1.35, 1.35]) q.cyl(.33, .33, .22, DK, { x: a * .82, y: .33, z: e, ry: Math.PI / 2, n: 9 });
    merge(B.prop, q, new THREE.Matrix4().makeRotationY(r).setPosition(x, 0, z));
  });

  // 창문이 있는 건물. 옆면은 외벽 그림, 지붕은 콘크리트와 난간
  const tower = (b, x, z, w, d, h, c, det) => {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, V = (a, y, q) => new THREE.Vector3(a, y, q), k = tint(c, .55), m = Math.min(6, h / 2), S = 1 / 12.8;
    const side = (ax, az, bx, bz, L) => { const u = p => p * S * L; b.face([V(ax, 0, az), V(bx, 0, bz), V(bx, m, bz), V(ax, m, az)], [k, k, c, c], [[0, 0], [u(1), 0], [u(1), m * S], [0, m * S]]); b.face([V(ax, m, az), V(bx, m, bz), V(bx, h, bz), V(ax, h, az)], c, [[0, m * S], [u(1), m * S], [u(1), h * S], [0, h * S]]); };
    const Lx = Math.max(3.2, Math.round(w / 3.2) * 3.2), Lz = Math.max(3.2, Math.round(d / 3.2) * 3.2); side(x0, z1, x1, z1, Lx); side(x1, z0, x0, z0, Lx); side(x1, z1, x1, z0, Lz); side(x0, z0, x0, z1, Lz);
    const r = tint(c, .62); B.far.box(w + .8, 1, d + .8, r, { x, y: h + .3, z, c: 0 });
    if (det) { B.far.box(w * .3, 2.6, d * .3, r, { x: x + w * .18, y: h + 1.8, z: z - d * .15, c: 0 }); if (rnd() < .5) B.far.cyl(1.3, 1.3, 2.6, tint(c, .5), { x: x - w * .22, y: h + 2.6, z: z + d * .2, up: 1, n: 10 }); for (let i = 0; i < 3; i++) B.far.box(.12, 3 + rnd() * 4, .12, r, { x: x + (rnd() - .5) * w * .7, y: h + 2.4, z: z + (rnd() - .5) * d * .7, c: 0 }); }
  };
  B.far = new Builder(.12); B.trim = new Builder(.25); B.rock = new Builder(1 / 7); B.sand = new Builder(1 / 5); B.dome = new Builder(.1); B.frame = new Builder(.25); const cliff = {};
  const bus = brk('bus', (x, z) => { // 버려진 버스: 엄폐물
    solid(x, z, 11.4, 2.9, 3.3); const c = col('#8f8a72', .9), q = B.prop; q.box(11.2, 2.3, 2.7, c, { x, y: 1.75, z, c: .16 }).box(11, .5, 2.6, col('#c4bea8', .9), { x, y: 3.05, z, c: .16, tz: .85 }).box(11.24, .22, 2.74, col('#5c4632'), { x, y: 1.35, z, c: 0 });
    for (let i = 0; i < 7; i++) q.box(1.22, .85, 2.76, WIN, { x: x - 4.3 + i * 1.42, y: 2.25, z, c: 0 }); q.box(11.26, .95, 2.2, WIN, { x, y: 2.2, z, c: 0 });
    for (const a of [-3.9, 3.4]) for (const e of [-1.2, 1.2]) q.cyl(.52, .52, .34, DK, { x: x + a, y: .52, z: z + e, n: 14 }); q.box(2.2, .3, 1.6, STL, { x: x - 2, y: 3.4, z, c: .05 });
  });

  if (map === 'gangnam') gangnam({ brk, B, solid, tower, barrier, car, bus, container, boxes, ramps, pads, roofs, rnd, W, D, things }); else if (map === 'tokyo') tokyo({ brk, B, solid, tower, barrier, car, bus, boxes, ramps, pads, roofs, rnd, W, D, things }); else if (P) park({ brk, B, solid, tower, barrier, bus, boxes, ramps, pads, roofs, rnd, W, D, trees, tufts, things }); else if (M) mars(Object.assign(cliff, { brk, B, solid, tower, barrier, boxes, ramps, pads, roofs, rnd, W, D, things })); else {
  if (C) city({ B, solid, tower, barrier, bus, pads, things, boxes, trees, rnd, W, D }); else if (map === 'range') rangeMap({ B, solid, block, container, barrier, STL, HAZ, LAMP, DK }); else {
  // 가운데 단과 경사로
  solid(0, 0, 24, 16, 4, 0, 1); block(B.wall, 0, 0, 24, 16, 4, col('#c9c0b2'));
  for (const s of [-1, 1]) { for (let i = 0; i < 24; i++) B.prop.box(1, .4, .25, HAZ[i % 2], { x: -11.5 + i, y: 3.85, z: s * 8, c: 0 }); }
  mir(s => {
    const x0 = 12 * s, x1 = 24 * s; ramps.push({ x0, x1, z0: -3.5, z1: 3.5, h: 4 });
    for (let i = 0; i < 24; i++) boxes.push({ x0: Math.min(x0 + i * .5 * s, x0 + (i + 1) * .5 * s), x1: Math.max(x0 + i * .5 * s, x0 + (i + 1) * .5 * s), y0: 0, y1: 4 * (1 - (i + .5) / 24), z0: -3.5, z1: 3.5, ramp: 1 });
    const V = (x, y, z) => new THREE.Vector3(x, y, z), c = col('#b5ac9e'), k = tint(c, .6);
    const top = [V(x0, 4, 3.5), V(x1, 0, 3.5), V(x1, 0, -3.5), V(x0, 4, -3.5)], a = [V(x0, 0, 3.5), V(x1, 0, 3.5), V(x0, 4, 3.5)], b = [V(x0, 0, -3.5), V(x0, 4, -3.5), V(x1, 0, -3.5)];
    B.wall.face(s > 0 ? top : top.reverse(), c); B.wall.face(s > 0 ? a : a.reverse(), k); B.wall.face(s > 0 ? b : b.reverse(), k);
  });
  solid(0, 0, 4.9, 4.9, 2.6, 4); block(B.cont, 0, 0, 4.9, 4.9, 2.6, col('#d8a03c', .85), 4);
  mir(s => { solid(-7 * s, 5.6 * s, 5, 1.4, 2.2, 4); B.prop.box(5, 2.2, 1.4, CON, { x: -7 * s, y: 5.1, z: 5.6 * s, tz: .5, c: .1 }); });

  mir(s => {
    // 창고
    let x, z; for (const [hx, hz] of [[-36, -30], [-101, -34]]) { x = hx * s; z = hz * s; solid(x, z, 28, 18, 10); block(B.side, x, z, 28, 18, 10, col('#9aa7a8'), 0, col('#6d7476'));
    for (let i = 0; i < 4; i++) B.prop.box(6.4, 1.9, 18.6, col('#59646a'), { x: x - 10.5 + i * 7, y: 10.7, z, c: .05, tx: .25, sx: 1.8 });
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) {
      B.prop.box(5.2, 5.6, .3, col(i === 1 ? '#7d5a3a' : '#5a666c'), { x: x - 8.5 + i * 8.5, y: 2.8, z: z + e * 9.05, c: .05 });
      for (let j = 1; j < 6; j++) B.prop.box(5.2, .08, .4, DK, { x: x - 8.5 + i * 8.5, y: j * .93, z: z + e * 9.07, c: 0 });
      B.glow.box(1, .16, .3, LAMP, { x: x - 8.5 + i * 8.5, y: 6.4, z: z + e * 9.3, c: 0 }); B.prop.box(1.3, .18, .8, DK, { x: x - 8.5 + i * 8.5, y: 6.58, z: z + e * 9.3, c: 0 });
    } }
    // 관리동
    for (const [hx, hz] of [[-38, 30], [-84, 30]]) { x = hx * s; z = hz * s; solid(x, z, 16, 16, 16); tower(B.fac, x, z, 16, 16, 16, col('#cfc4a8'), 1);
    B.prop.box(16.5, .5, 16.5, STL, { x, y: 3.35, z, c: .06 }); B.glow.box(.35, .35, .35, col('#ff3a2a', 8), { x: x + 5, y: 22, z: z + 5, c: 0 }); B.prop.cyl(.05, .09, 5.4, STL, { x: x + 5, y: 19.2, z: z + 5, up: 1, n: 5 }); }
    // 컨테이너와 엄폐물
    container(-20 * s, -14 * s, 0, 2); container(-15 * s, 22 * s, 1, 2); container(-58 * s, -10 * s, 1, 2); container(-55 * s, 14 * s, 0, 1);
    container(-20 * s, 40 * s, 0, 2); container(-58 * s, -44 * s, 0, 3); container(-62 * s, 36 * s, 1, 2); container(-12 * s, -46 * s, 0, 1);
    barrier(-29 * s, -4 * s, 1); barrier(-31 * s, 11 * s, 0); barrier(-45 * s, 2 * s, 1); barrier(-46 * s, -13 * s, 0); barrier(-3 * s, 15 * s, 0); barrier(-28 * s, 48 * s, 1); bus(-4 * s, -25 * s);
    // 바깥 부두: 줄지어 쌓은 컨테이너가 꺾인 골목을 만든다. [x, z, 세로, 층]
    for (const [a, b, r, n] of [[-76, -18, 0, 3], [-76, -23, 0, 2], [-88, -12, 1, 2], [-112, -14, 0, 2], [-116, 2, 1, 3], [-98, 10, 0, 2], [-104, 20, 1, 3], [-66, 58, 0, 2], [-78, 60, 1, 3], [-48, 62, 0, 3], [-20, 58, 1, 2], [-4, 62, 0, 2], [-34, -60, 0, 3], [-50, -60, 0, 2], [-76, -58, 1, 3], [-90, -62, 0, 2], [-14, -62, 1, 3], [-112, -58, 1, 2]]) container(a * s, b * s, r, n);
    for (const [a, b, r] of [[-94, -4, 1], [-82, 6, 0], [-110, 32, 1], [-108, 54, 0], [-94, 50, 1], [-62, -36, 1], [-64, -56, 0], [-30, 64, 1], [-100, -56, 1], [6, 56, 0], [-72, 46, 0]]) barrier(a * s, b * s, r); bus(-92 * s, 60 * s); bus(-60 * s, -64 * s);
    for (const [tx, tz] of [[-118, 62], [-106, 64]]) { x = tx * s; z = tz * s; solid(x, z, 8, 8, 9); B.cont.cyl(4.6, 4.6, 9, col('#c4c0b4'), { x, y: 4.5, z, up: 1, n: 24, cap: col('#8c8a82') }); B.prop.cyl(4.75, 4.75, .5, HAZ[0], { x, y: 6.6, z, up: 1, n: 24 }).cyl(4.8, 4.8, .3, STL, { x, y: 9, z, up: 1, n: 24 }); }
    // 출격장
    solid(-65 * s, 0, 2, 16, 6); block(B.wall, -65 * s, 0, 2, 16, 6, col('#b0a89c'));
    for (let i = 0; i < 16; i++) B.prop.box(2.2, .5, 1, HAZ[i % 2], { x: -65 * s, y: 5.8, z: -7.5 + i, c: 0 });
    // 저유탱크
    for (const [tx, tz] of [[-76, -40], [-76, 42]]) { x = tx * s; z = tz * s; solid(x, z, 8, 8, 9); B.cont.cyl(4.6, 4.6, 9, col('#c4c0b4'), { x, y: 4.5, z, up: 1, n: 24, cap: col('#8c8a82') }); B.prop.cyl(4.75, 4.75, .5, HAZ[0], { x, y: 6.6, z, up: 1, n: 24 }).cyl(4.8, 4.8, .3, STL, { x, y: 9, z, up: 1, n: 24 }); }
    // 갠트리 크레인 다리
    for (const lx of [-6, 6]) { x = lx * s; z = 35 * s; solid(x, z, 2, 2, 24); B.prop.box(1.6, 24, 1.6, col('#7d6a4c'), { x, y: 12, z, c: .1 }).box(2.6, 1.2, 4, DK, { x, y: .6, z, c: .1 }); }
    B.prop.box(12, 1, 1, col('#7d6a4c'), { x: 0, y: 9, z: 35 * s, c: .1 }).box(15, .5, .5, col('#66563f'), { x: 0, y: 14.5, z: 35 * s, c: 0, rz: .9 });
    // 가로등
    for (const [a, b] of [[-26, 6], [-50, -26], [-50, 24], [-10, -30], [-70, 24], [-96, 2], [-120, -20], [-98, 42], [-40, 56], [-66, -50], [-100, -48]]) {
      x = a * s; z = b * s; brk('lamp', () => { B.prop.cyl(.09, .16, 8, STL, { x, y: 4, z, up: 1, n: 6 }).box(2.4, .14, .2, STL, { x: x + s, y: 8, z, c: 0 }); B.glow.box(1, .1, .34, LAMP, { x: x + 1.7 * s, y: 7.9, z, c: 0 }); })();
    }
    // 수리 지점
    for (const [px, pz] of [[-36, 47], [-62, -28], [-98, -14]]) {
    pads.push({ x: px * s, z: pz * s, r: 5 });
    B.prop.cyl(5, 5.2, .16, col('#4b5257'), { x: px * s, y: .08, z: pz * s, up: 1, n: 20 });
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; B.prop.box(.5, 3, .5, STL, { x: px * s + Math.cos(a) * 5.4, y: 1.5, z: pz * s + Math.sin(a) * 5.4, c: .06 }); B.glow.box(.2, 1.6, .2, col('#7dffc0', 3), { x: px * s + Math.cos(a) * 5.1, y: 1.8, z: pz * s + Math.sin(a) * 5.1, c: 0 }); } }
    car(-47 * s, 45 * s, .4, col('#c9c4ba')); car(-24 * s, 30 * s, 1.9, col('#a03a2e')); car(-66 * s, 22 * s, 0, col('#c79a3a')); car(-70 * s, -32 * s, 2.7, col('#6b6f72')); car(-106 * s, 44 * s, .6, col('#c9c4ba')); car(-86 * s, 16 * s, 1.4, col('#4a6a7a')); car(-104 * s, -50 * s, 2.1, col('#a03a2e'));
    // 자잘한 상자와 드럼통
    for (const [a, b] of [[-26, -20.2], [-46, 21], [-53, -35], [-8, 25], [-68, 9], [-19, 28]]) for (let i = 0; i < 4; i++) {
      const ox = a * s + (rnd() - .5) * 3, oz = b * s + (rnd() - .5) * 3; brk(i % 2 ? 'drum' : 'box', () => i % 2 ? B.prop.cyl(.3, .3, .9, col(['#a5462f', '#4a6a7a', '#c0912f'][i % 3]), { x: ox, y: .45, z: oz, up: 1, n: 10 }) : B.prop.box(1, .9, 1, col('#8a6b48'), { x: ox, y: .45, z: oz, ry: rnd() * 3, c: .05 }))();
    }
  });
  // 크레인 가로보와 매달린 컨테이너
  for (const lx of [-6, 6]) B.prop.box(1.4, 1.8, 84, col('#7d6a4c'), { x: lx, y: 24.5, z: 0, c: .1 });
  for (let i = -5; i <= 5; i++) B.prop.box(12, .5, .5, col('#66563f'), { x: 0, y: 24.6, z: i * 8, c: 0 });
  for (const lx of [-6, 6]) { B.prop.box(.3, .3, 84, col('#66563f'), { x: lx, y: 27.6, z: 0, c: 0 }); for (let i = 0; i < 28; i++) B.prop.box(.18, 3.3, .18, col('#66563f'), { x: lx, y: 26.4, z: -40.5 + i * 3, rx: i % 2 ? .55 : -.55, c: 0 }); for (let i = -13; i <= 13; i += 2) B.prop.box(.12, 1, .12, STL, { x: lx * 1.13, y: 25.8, z: i * 3, c: 0 }); }
  for (const s of [-1, 1]) for (const lx of [-6, 6]) for (let i = 0; i < 7; i++) B.prop.box(1.75, .1, 1.75, col('#4c4130'), { x: lx, y: 2.6 + i * 3.2, z: s * 35, c: 0 });
  B.prop.box(9, 1.6, 5, DK, { y: 26, z: -12, c: .1 }); block(B.cont, 0, -12, 12.1, 2.4, 2.55, col('#3f7f96', .9), 14); for (const a of [-4, 4]) for (const b of [-1, 1]) B.prop.box(.07, 8.6, .07, DK, { x: a, y: 20.8, z: -12 + b, c: 0 });
  }
  if (!C) {
  const far = B.far, FC = ['#b5a98a', '#a39c86', '#8f8873', '#c0b596', '#99917f'];
  // 외벽 바로 뒤 거리 건물, 그 뒤로 도심
  for (const s of [-1, 1]) { for (let x = -W; x < W + 8; x += 0) { const w = 14 + rnd() * 12, h = 12.8 + Math.floor(rnd() * 5) * 3.2; tower(B.out, x + w / 2, s * (D + 14 + rnd() * 5), w, 16, h, col(FC[Math.floor(rnd() * 5)]), 1); x += w + (rnd() < .3 ? 7 : .6); } for (let z = -D - 2; z < D + 6; z += 0) { const d = 14 + rnd() * 12, h = 12.8 + Math.floor(rnd() * 6) * 3.2; tower(B.out, s * (W + 14 + rnd() * 5), z + d / 2, 16, d, h, col(FC[Math.floor(rnd() * 5)]), 1); z += d + (rnd() < .3 ? 7 : .6); } }
  for (let i = 0; i < 95; i++) { const a = rnd() * 6.283, r = 135 + rnd() * 170, h = 22 + rnd() * rnd() * 85, w = 14 + rnd() * 20; tower(B.out, Math.cos(a) * r * 1.2 * W / 84, Math.sin(a) * r * (D + 18) / 72, w, w * (.7 + rnd() * .5), Math.round(h / 3.2) * 3.2, col(FC[Math.floor(rnd() * 5)], .9), 0); }
  // 부두 뒤로 지나가는 고가도로
  for (const s of [-1, 1]) { far.box(420, 1.6, 11, col('#8b8471'), { y: 17, z: s * (D + 38), c: 0 }).box(420, 1.1, .4, col('#a39b85'), { y: 18.3, z: s * (D + 32.7), c: 0 }); }
  for (const [x, z, r] of [[-120, -95, .3], [70, -130, -.2], [140, 60, 1.3], [-60, 130, .1]]) { const q = new Builder(.05), c = col('#7c7059'); for (const a of [-9, 9]) for (const b of [-7, 7]) q.box(2, 42, 2, c, { x: a, y: 21, z: b, c: 0 }); q.box(22, 3, 18, c, { y: 42, c: 0 }).box(5, 3, 84, c, { y: 45, z: -14, c: 0 }).box(1.2, 48, 1.2, c, { y: 58, z: -8, rx: .9, c: 0 }).box(2, 24, 2, c, { y: 56, z: 4, c: 0 }); merge(far, q, new THREE.Matrix4().makeRotationY(r).setPosition(x * W / 84, 0, z * (D + 18) / 72)); }
  }
  }
  // 외벽
  for (const s of [-1, 1]) {
    solid(0, s * (D + 1.5), W * 2 + 8, 3, 30); solid(s * (W + 1.5), 0, 3, D * 2 + 8, 30); if (P || M || C) continue;
    block(B.wall, 0, s * (D + 1.5), W * 2 + 6, 3, 7, col('#a89f92')); block(B.wall, s * (W + 1.5), 0, 3, D * 2 + 6, 7, col('#a89f92'));
    for (let i = -Math.floor(W / 9); i <= W / 9; i++) B.prop.box(.9, 7.8, .5, col('#8f877b'), { x: i * 9, y: 3.9, z: s * (D - .1), c: .08 });
    for (let i = -Math.floor(D / 9.5 - .5); i <= D / 9.5 - .5; i++) B.prop.box(.5, 7.8, .9, col('#8f877b'), { x: s * (W - .1), y: 3.9, z: i * 9.5, c: .08 });
  }
  // 멀리 보이는 도시와 크레인

  if (!C) extras(map, B, brk); bigOnes(map, B);
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, ...o });
  const T = (n, srgb) => { const t = tex[n]; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const add = (b, m, sh = true) => { if (!b.p.length) return; const g = b.geometry(), o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = sh; o.matrixAutoUpdate = false; scene.add(o); b.mesh = o; return o; };
  add(B.wall, std({ map: T('wall', 1), normalMap: T('wall_n') })); add(B.cont, std({ map: T('container', 1), normalMap: T('container_n'), roughness: .62, metalness: .25 }));
  add(B.side, std({ map: T('siding', 1), normalMap: T('siding_n'), roughness: .7, metalness: .2 })); add(B.prop, std({ map: T('paint', 1), roughness: .68, metalness: .15 })); { const t = add(B.trim, std({ map: T('paint', 1), roughness: .68, metalness: .15 }), false); if (t) t.receiveShadow = true; } // 잔 장식은 그림자를 만들지 않아 가볍다
  add(B.glow, new THREE.MeshBasicMaterial({ vertexColors: true }), false); add(B.far, std({ roughness: 1 }), false); const fm = std({ map: T('facade', 1), normalMap: T('facade_n'), roughness: .85 }); add(B.fac, fm); add(B.out, fm, false);
  if (P) { add(B.turf, std({ map: T('grass', 1), normalMap: T('grass_n'), roughness: 1 })); const wm = std({ color: '#8fa59c', roughness: .06, metalness: .92, envMapIntensity: 1.15 }); add(B.water, wm, false); }
  if (M) { // 화성: 절벽과 바위는 지층 그림, 돔은 비치는 유리
    const rm = std({ map: T('cliff', 1), normalMap: T('cliff_n'), roughness: .96 }); add(B.rock, rm); add(B.sand, std({ map: T('mars', 1), normalMap: T('mars_n'), color: new THREE.Color(2.15, 2.2, 1.85), roughness: 1 })); add(B.frame, std({ roughness: .6, metalness: .3 })); const c = new THREE.Mesh(cliff.cliff, rm); c.castShadow = c.receiveShadow = true; scene.add(c);
    const d = new THREE.Mesh(B.dome.geometry(), new THREE.MeshStandardMaterial({ color: '#e8c8b0', roughness: .06, metalness: .55, envMapIntensity: 1.5, transparent: true, opacity: .3, depthWrite: false })); d.renderOrder = 2; scene.add(d); B.dome.mesh = d;
  }
  if (!LONG[map] && B.leaf.p.length) add(B.leaf, std({ roughness: 1 }));
  if (LONG[map]) { const gm = std({ map: T('glass', 1), normalMap: T('glass_n'), roughness: .28, metalness: .35 }); add(B.glass, gm); add(B.glassO, gm, false); add(B.leaf, std({ roughness: 1 })); if (map === 'gangnam' || map === 'tokyo') { const st = signTexture(map === 'tokyo' ? JP : 0); st.anisotropy = aniso; const sm = new THREE.MeshBasicMaterial({ map: st, vertexColors: true }); sm.userData.own = 1; add(B.sign, sm, false); } }

  // 바닥
  const g = new THREE.PlaneGeometry(C ? 1400 : 700, C ? 1400 : 700); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 78, uv.getY(i) * 78);
  const gm = C ? std({ map: T('road', 1), normalMap: T('road_n'), vertexColors: false, color: '#d2d2cf', roughness: .82 }) : M ? std({ map: T('mars', 1), normalMap: T('mars_n'), vertexColors: false, color: new THREE.Color(2.15, 2.2, 1.85), roughness: 1 }) : P ? std({ map: T('grass', 1), normalMap: T('grass_n'), vertexColors: false, color: '#c4cc96', roughness: 1 }) : std({ map: T('ground', 1), normalMap: T('ground_n'), vertexColors: false, color: '#b2aa98', roughness: .8 }); if (P) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * 1.5); const gr = new THREE.Mesh(g, gm); gr.receiveShadow = true; scene.add(gr);
  if (C) { for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.2, uv.getY(i) * 3.2); view = new CityView(scene, tex.city, tex.cityT, aniso, tex.cityK); } else scene.add(groundPaint(aniso, map));
  if (P || C) forest = new Forest(scene, tex.trees, { leaf: T('leaf', 1), bark: T('bark', 1) }, trees, tufts);
  // 물건마다 꼭짓점 범위를 실제 그림에 잇고 크기를 잰다
  for (const t of things) {
    const lo = t.lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = t.hi = new THREE.Vector3(-1e9, -1e9, -1e9), F = t.foot = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }, v = new THREE.Vector3(); if (t.tree) { const q = t.tree; lo.set(q.x - .8, 0, q.z - .8); hi.set(q.x + .8, q.H * .8, q.z + .8); t.m0 = q.m.clone(); t.leaf = t.kind === 'lamp' ? null : new THREE.Color(q.k === 'pine' ? '#6f8a5a' : '#b59a48'); Object.assign(F, { x0: q.x - .5, x1: q.x + .5, z0: q.z - .5, z1: q.z + .5 }); t.c = lo.clone().add(hi).multiplyScalar(.5); continue; }
    if (t.rub) { const r = t.rub, g = r.b.mesh.geometry.attributes; r.pos = g.position; r.nor = g.normal; r.col = g.color; r.mesh = r.b.mesh; delete r.b; }
    t.parts = t.parts.filter(r => r.b.mesh); for (const r of t.parts) { const g = r.b.mesh.geometry.attributes; r.pos = g.position; r.col = g.color; r.mesh = r.b.mesh; if (r.b === B.leaf) { t.leaf = new THREE.Color().fromArray(g.color.array, r.i * 3); } delete r.b; for (let i = r.i; i < r.i + r.n; i++) { v.fromBufferAttribute(g.position, i); lo.min(v); hi.max(v); } }
    for (const r of t.parts) for (let i = r.i; i < r.i + r.n; i++) { v.fromBufferAttribute(r.pos, i); if (v.y > lo.y + 1.6) continue; F.x0 = Math.min(F.x0, v.x); F.x1 = Math.max(F.x1, v.x); F.z0 = Math.min(F.z0, v.z); F.z1 = Math.max(F.z1, v.z); } t.c = lo.clone().add(hi).multiplyScalar(.5); if (t.big) { const q = t.big; Object.assign(F, { x0: q.x - q.w / 2, x1: q.x + q.w / 2, z0: q.z - q.d / 2, z1: q.z + q.d / 2 }); t.c.set(q.x, q.H / 2, q.z); }
  }
  bakeNav();
}

// 부서진 뒤 나올 조각(육면체)을 미리 크기 0으로 넣어 둔다. 색은 그 물건에서 고른다
const RUB = { barrier: 12, slab: 13, wall: 12, vend: 9, crate: 9, bus: 22, rover: 16, drum: 4, box: 4, stall: 12 }, CN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; export const CUBE = { p: [], n: [] };
for (const [x, y, z] of CN) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const s = x + y + z; CUBE.p.push(...(x ? [x, a * s, b] : y ? [b, y, a * s] : [a * s, b, z])); CUBE.n.push(x, y, z); }
function rubble(kind, parts, P) {
  const N = RUB[kind]; if (!N || !parts.length) return null; const i = P.p.length / 3, src = parts.filter(r => r.b.p !== undefined), c0 = src[0].b.p, o = src[0].i * 3, at = [c0[o], .2, c0[o + 2]];
  for (let k = 0; k < N; k++) { const r = src[k % 3 ? 0 : k % src.length], q = (r.i + Math.floor(((k * .618) % 1) * r.n)) * 3, c = [r.b.c[q], r.b.c[q + 1], r.b.c[q + 2]].map(v => Math.min(1, v)); for (let j = 0; j < 36; j++) { P.p.push(...at); P.n.push(CUBE.n[j * 3], CUBE.n[j * 3 + 1], CUBE.n[j * 3 + 2]); P.u.push(k * .37 + (CUBE.n[j * 3] ? CUBE.p[j * 3 + 2] : CUBE.p[j * 3]) * .15, k * .21 + (CUBE.n[j * 3 + 1] ? CUBE.p[j * 3 + 2] : CUBE.p[j * 3 + 1]) * .15); P.c.push(...c); } }
  return { b: P, i, n: N * 36 };
}
// 맵마다 정해진 몇 채는 공격이 쌓이면 무너진다: [x, z, 너비, 깊이, 높이, 바닥 높이, 길 쪽으로 튀어나온 간판까지, 조각 수, 사방으로 튀어나옴]
const BIG = {
  dock: [[-38, 30, 16, 16, 16, 0, 1, 80, 1], [38, -30, 16, 16, 16, 0, 1, 80, 1], [-36, -30, 28, 18, 10, 0, 1, 100, 1], [36, 30, 28, 18, 10, 0, 1, 100, 1]],
  gangnam: [[-21, 21, 24, 14, 35.2, 0, 2.6, 110], [-48, -21, 22, 14, 25.6, 0, 2.6, 90], [4, -21, 20, 14, 22.4, 0, 2.6, 90], [73, 21, 22, 14, 25.6, 0, 2.6, 90], [99, -21, 24, 14, 32, 0, 2.6, 100]],
  tokyo: [[57.6, 20.75, 11, 12.5, 22.4, 0, 2.6, 75], [-57.6, 20.75, 11, 12.5, 22.4, 0, 2.6, 75], [114, 20.75, 12, 12.5, 25.6, 0, 2.6, 75], [-114, 20.75, 12, 12.5, 25.6, 0, 2.6, 75], [-36.5, -19.95, 9, 10.9, 19.2, 0, 2.6, 70]],
  park: [[8, -38, 12, 7, 5.4, 0, 5, 55], [62, 34, 14, 8, 5.4, 0, 5, 55], [-52, -36, 13, 8, 5.4, 0, 5, 55], [12, 33, 11.4, 10.4, 7, .5, 2.4, 55], [96, -30, 12.4, 10.4, 7, .5, 2.4, 55]],
  mars: [[152, 30, 7, 7, 41.6, 1.6, 3.4, 80, 1], [0, 32, 21.2, 21.2, 8.3, 0, 2, 75], [-34, 30, 25.2, 25.2, 9.6, 0, 2, 80], [30, -31, 25.2, 25.2, 9.6, 0, 2, 80], [104, 32, 23.2, 23.2, 9, 0, 2, 75]],
};
function bigOnes(map, B) { const w = WIDE[map]; for (const q of BIG[map] || []) { bigOne(map, B, q); if (w && !(map === 'mars' && q[0] === 152)) { const c = [...q]; c[1] -= Math.sign(q[1]) * 2 * w.h; c[9] = -Math.sign(q[1]); bigOne(map, B, c); } } }
function bigOne(map, B, [x, z, w, d, H, y0, out, N, all, sd]) {
  const side = sd || -Math.sign(z), owned = new Set(things.flatMap(t => t.boxes)), own = new Map(), parts = [], tall = H > 12;
  const mine = boxes.filter(b => !owned.has(b) && b.x0 > x - w / 2 - .3 && b.x1 < x + w / 2 + .3 && b.z0 > z - d / 2 - .3 && b.z1 < z + d / 2 + .3 && b.y1 > y0 + 1); if (!mine.length) return console.warn('big', map, x, z);
  if (y0 < 1) { const L = tall ? w : Math.min(w, 9), n = Math.floor(L / 1.2), a = L / n; for (let k = 0; k < n; k++) { const o = { x: x - L / 2 + a * (k + .5), z: z + side * (d / 2 + (all ? .5 : 1.5)), c: 0 }; B.prop.box(a, .5, .12, k % 2 ? col('#22211f') : col('#e0aa2c'), { ...o, y: 1.15 }); if (k % 3 === 1) B.prop.box(.12, 1.1, .5, col('#5c6166'), { ...o, y: .56 }); } } // 곧 무너질 건물이라는 노랑·검정 가림막
  const e = map === 'park' && y0 === 0 ? .75 : .45, mx = all ? out : e, x0 = x - w / 2 - mx, x1 = x + w / 2 + mx, z0 = z - d / 2 - (all || side < 0 ? out : e), z1 = z + d / 2 + (all || side > 0 ? out : e);
  for (const t of things) for (const r of [...t.parts, t.rub]) if (r) { if (!own.has(r.b)) own.set(r.b, []); own.get(r.b).push([r.i, r.i + r.n]); }
  for (const b of new Set(Object.values(B))) { const P = b.p, O = own.get(b) || []; let run = null; for (let v = 0; v < P.length / 3; v += 3) { let ok = true, hi = 0; for (let k = 0; ok && k < 3; k++) { const o = (v + k) * 3, y = P[o + 1]; ok = P[o] > x0 && P[o] < x1 && P[o + 2] > z0 && P[o + 2] < z1 && y >= y0 - .01 && y < H + 10; hi = Math.max(hi, y); } if (ok && hi > y0 + .35 && !O.some(o => v >= o[0] && v < o[1])) { if (run && run.i + run.n === v) run.n += 3; else parts.push(run = { b, i: v, n: 3 }); } } }
  // 잔해: 회색 콘크리트 조각. 두 무더기는 숨을 수 있을 만큼 쌓인다
  let s = 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, P = B.prop, i0 = P.p.length / 3, pal = map === 'mars' ? ['#d9d6cf', '#c9c4ba', '#b5532a', '#4a4d50', '#8d8f90'] : map === 'park' ? ['#d8d4c8', '#8b8578', '#33424a', '#6a3d2a'] : ['#8f8a80', '#a39c8e', '#77736b', '#6a6763', '#4b4a48', '#8a5a44'];
  for (let k = 0; k < N; k++) { const c = col(pal[Math.floor(r() * pal.length)], .75 + r() * .45); for (let j = 0; j < 36; j++) { P.p.push(x, y0 + .2, z); P.n.push(CUBE.n[j * 3], CUBE.n[j * 3 + 1], CUBE.n[j * 3 + 2]); P.u.push(k * .37 + (CUBE.n[j * 3] ? CUBE.p[j * 3 + 2] : CUBE.p[j * 3]) * .35, k * .21 + (CUBE.n[j * 3 + 1] ? CUBE.p[j * 3 + 2] : CUBE.p[j * 3 + 1]) * .35); P.c.push(c.r, c.g, c.b); } }
  const mw = Math.min(5.5, w * .36), md = Math.min(4.6, d * .55), mound = (w > 26 ? [[-.34, .14 * side], [0, -.16 * side], [.34, .1 * side]] : w > 9 ? [[-.27, .12 * side], [.27, -.1 * side]] : [[0, 0]]).map(([a, b]) => { const X = x + a * w, Z = z + b * d; return { floor: 0, x0: X - mw / 2, x1: X + mw / 2, y0: 0, y1: y0 + 2.5, z0: Z - md / 2, z1: Z + md / 2 }; });
  things.push({ kind: 'big', big: { x, z, w, d, H, y0, side, mound, boom: y0 > 1, reach: tall ? Math.min(12, Math.max(7, H * .4)) : 5, roofs: roofs.filter(r => r.y > 2 && Math.abs(r.x - x) < w / 2 && Math.abs(r.z - z) < d / 2) }, parts, boxes: mine, rub: { b: P, i: i0, n: N * 36 } });
}
// 맵마다 나무와 부술 것을 더 놓는다. 부딪히면 쓰러지거나 부서지므로 길은 막지 않는다
function extras(map, B, brk) {
  let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, WOOD = col('#8a6b48'), DK = col('#2b2d30'), STL = col('#7a8085'), L = { dock: ['#7f8f4e', '#93994f', '#6d7f45'], gangnam: ['#9a8f4a', '#8a8a44', '#b08a3e'], tokyo: ['#7f8f4e', '#93994f', '#6d7f45'], range: ['#7f8f4e', '#93994f', '#6d7f45'] }[map];
  const tree = brk('tree', (x, z) => { const k = .9 + r() * .5; B.prop.cyl(.14 * k, .26 * k, 4.6 * k, col('#5a4a38'), { x, y: 2.3 * k, z, up: 1, n: 7 }); for (let i = 0; i < 8; i++) B.leaf.box((1.3 + r() * 1.7) * k, (1 + r() * 1.3) * k, (1.3 + r() * 1.7) * k, col(L[i % 3], .75 + r() * .5), { x: x + (r() - .5) * 2.5 * k, y: (4.4 + r() * 2.8) * k, z: z + (r() - .5) * 2.5 * k, rx: r() * 3, ry: r() * 3, c: .3 }); });
  const crates = (x, z) => { for (const [a, y, b] of [[-.62, .5, 0], [.62, .5, .1], [0, 1.5, 0]]) brk('box', () => { const o = { x: x + a, y, z: z + b, ry: r() * .5, c: .04 }; B.prop.box(1.1, 1, 1.1, tint(WOOD, .8 + r() * .5), o).box(1.16, .12, 1.16, tint(WOOD, .55), { ...o, y: y - .3, c: 0 }).box(1.16, .12, 1.16, tint(WOOD, .55), { ...o, y: y + .3, c: 0 }); })(); };
  const drums = (x, z) => { for (let i = 0; i < 3; i++) brk('drum', () => { const a = i * 2.1, c = col(['#b5462f', '#c0912f', '#4a6a7a'][Math.floor(r() * 3)]), o = { x: x + Math.cos(a) * .55, z: z + Math.sin(a) * .55, up: 1, n: 12 }; B.prop.cyl(.42, .42, 1.25, c, { ...o, y: .63 }).cyl(.45, .45, .08, tint(c, .6), { ...o, y: .42 }).cyl(.45, .45, .08, tint(c, .6), { ...o, y: .84 }); })(); };
  const stall = brk('stall', (x, z) => { const c = col(map === 'tokyo' ? '#a8322a' : '#d9692a'); for (const a of [-1.5, 1.5]) for (const b of [-.9, .9]) B.prop.box(.08, 2.3, .08, STL, { x: x + a, y: 1.15, z: z + b, c: 0 }); B.prop.box(2.8, .95, 1.5, col('#c9c4ba'), { x, y: .5, z, c: .03 }).box(2.9, .1, 1.6, STL, { x, y: 1.02, z, c: 0 }); for (let i = 0; i < 6; i++) B.prop.box(.6, .1, 2.3, i % 2 ? c : col('#e8e2d4'), { x: x - 1.5 + i * .6, y: 2.4, z, c: 0 }).box(.6, .35, .05, i % 2 ? c : col('#e8e2d4'), { x: x - 1.5 + i * .6, y: 2.2, z: z + 1.14, c: 0 }).box(.6, .35, .05, i % 2 ? c : col('#e8e2d4'), { x: x - 1.5 + i * .6, y: 2.2, z: z - 1.14, c: 0 }); });
  const N = { dock: { tree: 20, crates: 8, drums: 6 }, gangnam: { tree: 22, stall: 9, crates: 5, drums: 4 }, tokyo: { tree: 20, stall: 9, crates: 6 }, mars: { drums: 14, crates: 12 }, park: { stall: 6, crates: 8 }, range: { tree: 10, crates: 4, drums: 4 } }[map] || {}, K2 = map === 'range' ? 1 : 2, F = { tree, crates, drums, stall }, got = [], long = !!LONG[map];
  for (const k in N) for (let n = 0, i = 0; n < N[k] * K2 && i < 1800; i++) {
    const x = (r() - .5) * 2 * (W - 6), z = (r() - .5) * 2 * (D - 5), m = k === 'tree' ? 3 : 2.2; if (long ? Math.abs(fold(z, WIDE[map].h)) < (k === 'tree' ? 13 : 11.5) || WIDE[map].c.some(c => Math.abs(x - c) < 9) : map === 'dock' ? Math.abs(x) > W - 22 && Math.abs(z) > D - 44 : Math.abs(x) > W - 17) continue;
    if (pads.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 3) || got.some(p => Math.hypot(p[0] - x, p[1] - z) < 6.5) || boxes.some(b => b.y0 < 9 && x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m)) continue; got.push([x, z]); F[k](x, z); n++;
  }
}

function merge(dst, src, m) {
  const v = new THREE.Vector3(), n = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < src.p.length; i += 3) { v.set(src.p[i], src.p[i + 1], src.p[i + 2]).applyMatrix4(m); dst.p.push(v.x, v.y, v.z); v.set(src.n[i], src.n[i + 1], src.n[i + 2]).applyMatrix3(n); dst.n.push(v.x, v.y, v.z); }
  for (const x of src.u) dst.u.push(x); for (const x of src.c) dst.c.push(x);
}

// 바닥 도색, 얼룩, 벽 밑 그늘을 그림 한 장으로 굽는다
function groundPaint(aniso, map) {
  const S = LONG[map] ? 10.7 : 12, c = document.createElement('canvas'); c.width = W * 2 * S; c.height = D * 2 * S; const x = c.getContext('2d'); x.scale(S, S); x.translate(W, D);
  const band = f => { const h = WIDE[map].h; for (const k of [0, -1, 1]) { x.save(); x.beginPath(); x.rect(-W, k * 2 * h - h, W * 2, h * 2); x.clip(); x.translate(0, k * 2 * h); f(x, W, h, rnd, k); x.restore(); } };
  if (map === 'park') band(parkPaint); else if (map === 'mars') band(marsPaint); else {
  for (let i = 0; i < 90; i++) { const a = (rnd() - .5) * 2 * W, b = (rnd() - .5) * 2 * D, r = 2 + rnd() * 8, g = x.createRadialGradient(a, b, 0, a, b, r), k = rnd() < .6 ? '20,16,14' : '190,170,145'; g.addColorStop(0, `rgba(${k},${.1 + rnd() * .22})`); g.addColorStop(1, `rgba(${k},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
  x.strokeStyle = 'rgba(24,20,18,.2)'; x.lineWidth = .5; for (let i = 0; i < 22; i++) { const a = (rnd() - .5) * 2 * W, b = (rnd() - .5) * 2 * D, e = rnd() * 6.28, q = rnd() * 6.28; for (const o of [0, 1.6]) { x.beginPath(); x.arc(a, b, 9 + o + rnd(), e, e + .8 + q * .15); x.stroke(); } }
  // 갈라진 아스팔트와 덧댄 자국
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(28,26,22,${.1 + rnd() * .16})`; x.fillRect((rnd() - .5) * 2 * W, (rnd() - .5) * 2 * D, 2 + rnd() * 7, 1.5 + rnd() * 4); }
  x.strokeStyle = 'rgba(18,16,13,.6)'; for (let i = 0; i < (map === 'range' ? 120 : 240); i++) { let a = (rnd() - .5) * 2 * W, b = (rnd() - .5) * 2 * D, e = rnd() * 6.28; x.lineWidth = .06 + rnd() * .1; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 9; j++) { e += (rnd() - .5) * 1.5; a += Math.cos(e) * .9; b += Math.sin(e) * .9; x.lineTo(a, b); } x.stroke(); }
  if (map === 'gangnam') band(gangnamPaint); else if (map === 'tokyo') band(tokyoPaint); else if (map === 'range') rangePaint(x); else {
  x.fillStyle = 'rgba(232,226,206,.6)'; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) x.fillRect(s * 46 - 2.2, s * 19 - 6.6 + i * 1.6, 4.4, .8); // 횡단보도
  x.setLineDash([3, 3]); x.strokeStyle = 'rgba(232,226,206,.6)'; x.lineWidth = .26; for (const s of [-1, 1]) for (const o of [14.5, 23.5]) { x.beginPath(); x.moveTo(-62, s * o); x.lineTo(62, s * o); x.stroke(); } x.setLineDash([]);
  x.strokeStyle = 'rgba(222,168,52,.85)'; x.lineWidth = .26;
  for (const s of [-1, 1]) { x.strokeRect(-62, s > 0 ? 17.5 : -18.5, 0, 1); x.beginPath(); for (const o of [-.28, .28]) { x.moveTo(-62, s * 19 + o); x.lineTo(62, s * 19 + o); } x.stroke(); x.setLineDash([2.4, 2]); x.beginPath(); x.moveTo(s * 50, -52); x.lineTo(s * 50, 52); for (const [a, b, c, d] of [[-120, 54, 120, 54], [s * 94, -68, s * 94, 68]]) { x.moveTo(a, b * s); x.lineTo(c, d * s); } x.stroke(); x.setLineDash([]); }
  x.strokeStyle = 'rgba(235,230,220,.5)'; x.lineWidth = .24; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) x.strokeRect(s * 112 - 4, -s * 46 - 21 + i * 6, 8, 6);
  x.fillStyle = 'rgba(240,235,225,.55)'; x.font = '900 13px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const s of [-1, 1]) { x.save(); x.translate(s * 37, s * 8); x.rotate(s > 0 ? -Math.PI / 2 : Math.PI / 2); x.fillText('7', 0, 0); x.restore(); }
  for (const s of [-1, 1]) { x.fillStyle = 'rgba(230,185,70,.6)'; for (let i = 0; i < 12; i++) { x.beginPath(); const b = -8 + i * 1.4; x.moveTo(s * 26, b); x.lineTo(s * 27.4, b); x.lineTo(s * 28.4, b + .7); x.lineTo(s * 27, b + .7); x.fill(); } }
  }
  }
  x.shadowColor = map === 'park' ? 'rgba(20,18,8,.55)' : 'rgba(8,6,10,.85)'; x.shadowBlur = 2.4 * S; x.fillStyle = map === 'park' ? 'rgba(20,18,10,.8)' : '#0a0809'; const bigs = new Set(things.flatMap(t => t.big ? t.boxes : [])), soft = new Set(things.flatMap(t => t.tree ? [] : t.big ? [t.boxes[0]] : t.boxes)), put = b => x.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); for (const b of boxes) if (!b.ramp && b.y0 === 0 && !soft.has(b) && !bigs.has(b)) put(b); x.globalAlpha = .3; for (const b of soft) put(b); x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, D * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false })); m.material.userData.own = 1;
  m.position.y = .02; m.receiveShadow = true; m.renderOrder = 1; return m;
}

// 하늘: 노을빛 구름을 한 번만 그려 배경과 반사에 함께 쓴다
let skyRT, envRT;
export function buildSky(renderer, scene, cool = 0, red = 0, dusk = 0) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { s: { value: SUN }, k: { value: cool }, r: { value: red }, t: { value: dusk } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 s;uniform float k,r,t;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.03+7.;a*=.5;}return r;}
    vec3 moon(vec3 c,vec3 v,vec3 m,float R,float q){float a=acos(clamp(dot(v,m),-1.,1.))/R;if(a>1.)return c;vec3 X=normalize(cross(vec3(0,1,0),m)),Y=cross(m,X);vec2 p=vec2(dot(v,X),dot(v,Y))/R;float z=sqrt(max(0.,1.-dot(p,p)));vec3 N=normalize(p.x*X+p.y*Y-z*m);float l=smoothstep(-.12,.75,dot(N,normalize(s+vec3(0.,.1,0.)-m*.35))),t=.62+.55*fb(p*2.6+q)-.3*smoothstep(.55,.7,n(p*4.+q));return mix(c,mix(c*.8,vec3(1.,.86,.72)*t*1.15,l),smoothstep(1.,.97,a)*.93);}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),su=max(dot(v,s),0.);
      vec3 c=mix(vec3(.86,.75,.5),vec3(.3,.33,.31),smoothstep(0.,.5,y));c=mix(c,vec3(.7,.62,.44),exp(-y*9.)*.6);
      c+=vec3(1.,.72,.36)*pow(su,5.)*.5+vec3(1.,.8,.55)*pow(su,60.)*.9+vec3(1.,.9,.7)*smoothstep(.9994,.9997,su)*14.;
      vec2 p=v.xz/(y+.12)*.9;float q=fb(p*vec2(1.,1.7)+3.),cl=smoothstep(.32,.62,q)*smoothstep(.02,.16,y);
      float l=fb((p+s.xz*.25)*vec2(1.,1.7)+3.);vec3 e=mix(vec3(.3,.3,.26),vec3(.98,.86,.6),clamp((q-l)*3.+.55,0.,1.));c=mix(c,e,cl*.82);
      if(v.y<0.)c=mix(vec3(.55,.4,.33),vec3(.2,.17,.16),min(1.,-v.y*3.));c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.84,1.,1.),k*.8)*(1.-k*.12);
      if(t>.5&&v.y>=0.)c=c*mix(vec3(1.16,.74,.6),vec3(.66,.64,1.02),smoothstep(0.,.55,y))+vec3(.34,.1,.08)*exp(-y*7.);
      if(r>.5){float su2=max(dot(v,s),0.);c=mix(vec3(.92,.55,.32),vec3(.42,.2,.13),smoothstep(0.,.6,y));c=mix(c,vec3(1.,.66,.4),exp(-y*10.)*.55);c+=vec3(.75,.82,1.)*(pow(su2,24.)*.3+pow(su2,260.)*.9)+vec3(.9,.95,1.)*smoothstep(.99965,.99985,su2)*14.;
        float q2=fb(v.xz/(y+.2)*vec2(.7,2.2)+5.);c=mix(c,vec3(1.,.72,.5),smoothstep(.5,.8,q2)*.35*smoothstep(.03,.2,y));
        float st=step(.9975,h(floor(v.xz/(y+.6)*230.)))*smoothstep(.45,.9,y);c+=st*.5;c=moon(c,v,normalize(vec3(.9,.36,-.34)),.085,2.);c=moon(c,v,normalize(vec3(.86,.5,.2)),.034,7.);c=moon(c,v,normalize(vec3(-.9,.3,-.3)),.05,4.);
        if(v.y<0.)c=mix(vec3(.62,.34,.2),vec3(.24,.12,.08),min(1.,-v.y*3.));}
      gl_FragColor=vec4(c,1.);}`,
  });
  const sky = new THREE.Scene(); sky.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
  skyRT?.dispose(); envRT?.dispose(); const rt = skyRT = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(.1, 100, rt); cam.update(renderer, sky);
  scene.background = rt.texture; const pm = new THREE.PMREMGenerator(renderer); envRT = pm.fromCubemap(rt.texture); scene.environment = envRT.texture; pm.dispose();
}

/* ---------- 충돌과 시선 ---------- */
/* 넓은 맵: 상자를 20m 칸에 나눠 담아 가까운 것만 살핀다. 상자가 늘거나 줄면 다시 담는다 */
const GC = 20, GX = 34, NONE = []; let gN = -1, gL = null, gMap = '', gStamp = 0; const gAt = v => Math.max(0, Math.min(GX - 1, Math.floor((v + GX * GC / 2) / GC)));
function cells() { if (gN === boxes.length && gMap === MAP) return gL; gN = boxes.length; gMap = MAP; gL = Array.from({ length: GX * GX }, () => []); for (const b of boxes) for (let z = gAt(b.z0 - 5); z <= gAt(b.z1 + 5); z++) for (let x = gAt(b.x0 - 5); x <= gAt(b.x1 + 5); x++) gL[x + z * GX].push(b); return gL; }
const around = (x, z) => MAP !== 'range' ? cells()[gAt(x) + gAt(z) * GX] : boxes;
const RL = []; function along(o, d, max) { // 광선이 지나는 칸의 상자
  if (MAP === 'range') return boxes; const C = cells(), X = o.x + d.x * max, Z = o.z + d.z * max, n = Math.ceil(Math.hypot(X - o.x, Z - o.z) / 9) || 1; RL.length = 0; gStamp++; let last = -1; for (let i = 0; i <= n; i++) { const c = gAt(o.x + (X - o.x) * i / n) + gAt(o.z + (Z - o.z) * i / n) * GX; if (c === last) continue; last = c; for (const b of C[c]) if (b.gs !== gStamp) { b.gs = gStamp; RL.push(b); } } return RL;
}

export function groundAt(x, z, y, e = .25) { let h = 0; for (const b of around(x, z)) if (b.y1 > h && b.y1 <= y + .95 && x > b.x0 - e && x < b.x1 + e && z > b.z0 - e && z < b.z1 + e) h = b.y1; return h; }
export function ceilAt(x, z, y, h) { for (const b of around(x, z)) if (b.y0 > 1 && b.y0 < y + h && b.y0 > y + 1 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return b.y0; return 1e9; }
export function pushOut(p, r, h) {
  let hit = false;
  for (const b of around(p.x, p.z)) {
    if (b.y1 <= p.y + .95 || b.y0 >= p.y + h) continue;
    const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue; hit = true;
    if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
    else { const a = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], i = a.indexOf(Math.min(...a)); if (i === 0) p.x = b.x0 - r; else if (i === 1) p.x = b.x1 + r; else if (i === 2) p.z = b.z0 - r; else p.z = b.z1 + r; }
  }
  return hit;
}
// 광선이 처음 닿는 거리와 면. 닿지 않으면 max
export const hitN = new THREE.Vector3();
// 탄이 날아가는 끝(m). 맵을 가로지르고도 남는 길이라 벽이나 적에 닿기 전에 사라지지 않는다
export const reach = () => W > 250 ? 640 : 420;
// 사거리(R)를 넘긴 탄은 차츰 약해진다. 사거리의 2배에서 70%, 3배부터 40%
export const fall = (l, R) => l <= R ? 1 : Math.max(.4, 1 - .3 * (l - R) / R);
export function ray(o, d, max) {
  let best = max; hitN.set(0, 1, 0);
  if (d.y < 0) { const t = -o.y / d.y; if (t < best) best = Math.max(0, t); }
  const X = o.x + d.x * best, Z = o.z + d.z * best, xl = Math.min(o.x, X), xh = Math.max(o.x, X), zl = Math.min(o.z, Z), zh = Math.max(o.z, Z);
  for (const b of along(o, d, best)) {
    if (b.x1 < xl || b.x0 > xh || b.z1 < zl || b.z0 > zh) continue; let t0 = 0, t1 = best, ax = -1, sg = 0;
    const s = (lo, hi, p, q, a) => { if (Math.abs(q) < 1e-9) return p >= lo && p <= hi; let u = (lo - p) / q, v = (hi - p) / q, g = -1; if (u > v) { const w = u; u = v; v = w; g = 1; } if (u > t0) { t0 = u; ax = a; sg = g; } if (v < t1) t1 = v; return t0 <= t1; };
    if (s(b.x0, b.x1, o.x, d.x, 0) && s(b.y0, b.y1, o.y, d.y, 1) && s(b.z0, b.z1, o.z, d.z, 2) && ax >= 0 && t0 < best) { best = t0; hitN.set(ax === 0 ? sg : 0, ax === 1 ? sg : 0, ax === 2 ? sg : 0); }
  }
  return best;
}
const _d = new THREE.Vector3();
export function sees(a, b) { _d.subVectors(b, a); const l = _d.length(); if (l < .01) return true; _d.divideScalar(l); return ray(a, _d, l) >= l - .05; }

/* ---------- 길 찾기 ---------- */
const cellOf = (x, z) => Math.max(0, Math.min(NX - 1, Math.floor((x + W) / CELL))) + NX * Math.max(0, Math.min(NZ - 1, Math.floor((z + D) / CELL)));
export const cellPos = (n, v) => { const c = n % NC; return v.set((c % NX + .5) * CELL - W, nav.h[n], (Math.floor(c / NX) + .5) * CELL - D); };
// 높이 y에 선 기체가 딛게 되는 층. 없으면 -1
const layer = (c, y) => { let best = -1; for (let L = 0; L < LAY; L++) { const n = c + L * NC; if (nav.h[n] <= y + 1.1 && (best < 0 || nav.h[n] > nav.h[best])) best = n; } return best; };
export const okAt = (x, z, y) => { const n = layer(cellOf(x, z), y); return n >= 0 && nav.ok[n] && nav.h[n] > y - 2; };
let G, P, ST, stamp = 0;
function bakeNav() {
  nav.h = new Float32Array(NC * LAY).fill(1e9); nav.ok = new Uint8Array(NC * LAY); G = new Float32Array(NC * LAY); P = new Int32Array(NC * LAY); ST = new Int32Array(NC * LAY); stamp = 0;
  for (let i = 0; i < NC; i++) navCell(i);
}
// 부서진 물건 둘레만 길을 다시 잰다
export function renav(t) { gN = -1; const a = cellOf(t.lo.x - 3, t.lo.z - 3), b = cellOf(t.hi.x + 3, t.hi.z + 3), x0 = a % NX, x1 = b % NX; for (let z = Math.floor(a / NX); z <= Math.floor(b / NX); z++) for (let x = x0; x <= x1; x++) { const i = x + z * NX; for (let L = 0; L < LAY; L++) { nav.h[i + L * NC] = 1e9; nav.ok[i + L * NC] = 0; } navCell(i); } }
function navCell(i) {
    const x = (i % NX + .5) * CELL - W, z = (Math.floor(i / NX) + .5) * CELL - D, near = around(x, z).filter(b => x > b.x0 - 1.9 && x < b.x1 + 1.9 && z > b.z0 - 1.9 && z < b.z1 + 1.9), S = [0];
    for (const b of near) if ((b.ramp || b.floor) && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) { if (b.y0 > 1) S.push(b.y1); else S[0] = Math.max(S[0], b.y1); }
    S.slice(0, LAY).forEach((h, L) => { nav.h[i + L * NC] = h; nav.ok[i + L * NC] = near.some(b => b.y1 > h + .95 && b.y0 < h + 5.3) ? 0 : 1; });
}
export function nearCell(x, z, y = 0) {
  const c = cellOf(x, z), n = layer(c, y); if (n >= 0 && nav.ok[n]) return n; const cx = c % NX, cz = Math.floor(c / NX);
  for (let r = 1; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = cx + i, b = cz + j; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const k = layer(a + b * NX, y); if (k >= 0 && nav.ok[k]) return k; }
  return c;
}
let CL = null;
export function findPath(x0, z0, x1, z1, y0 = 0, y1 = 0) {
  const s = nearCell(x0, z0, y0), e = nearCell(x1, z1, y1), ec = e % NC, ex = ec % NX, ez = Math.floor(ec / NX), heap = [], key = []; if (CL?.length !== ST.length) CL = new ST.constructor(ST.length); stamp++;
  const put = (n, k) => { let i = heap.length; heap.push(n); key.push(k); while (i) { const p = (i - 1) >> 1; if (key[p] <= k) break; heap[i] = heap[p]; key[i] = key[p]; i = p; } heap[i] = n; key[i] = k; };
  const pop = () => { const t = heap[0], n = heap.pop(), k = key.pop(), L = heap.length; if (L) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= L) break; if (c + 1 < L && key[c + 1] < key[c]) c++; if (key[c] >= k) break; heap[i] = heap[c]; key[i] = key[c]; i = c; } heap[i] = n; key[i] = k; } return t; };
  G[s] = 0; P[s] = -1; ST[s] = stamp; put(s, 0); let n = 0;
  while (heap.length && n++ < (MAP !== 'range' ? (MAP === 'city' ? 3000 : 9000) + 60 * Math.hypot(ex - s % NC % NX, ez - Math.floor(s % NC / NX)) : 16000)) {
    const c = pop(); if (CL[c] === stamp) continue; CL[c] = stamp; if (c === e) { const out = []; for (let i = e; i >= 0; i = P[i]) out.push(i); return out.reverse(); }
    const q = c % NC, cx = q % NX, cz = Math.floor(q / NX), y = nav.h[c], go = (a, b) => { const k = layer(a + b * NX, y); return k >= 0 && nav.ok[k] ? k : -1; };
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if (!i && !j) continue; const a = cx + i, b = cz + j; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const k = go(a, b);
      if (k < 0 || (i && j && (go(a, cz) < 0 || go(cx, b) < 0))) continue;
      const g = G[c] + (i && j ? 1.414 : 1); if (ST[k] === stamp && (g >= G[k] || CL[k] === stamp)) continue; G[k] = g; P[k] = c; ST[k] = stamp; const ax = Math.abs(a - ex), az = Math.abs(b - ez); put(k, g + (Math.max(ax, az) + .414 * Math.min(ax, az)) * (MAP !== 'range' ? 1.6 : 1)); // 넓은 맵은 조금 덜 짧아도 빨리 찾는 길
    }
  }
  return null;
}
