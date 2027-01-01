// 기체 7종: 능력치, 모양, 움직임
import { NEO, neo } from './neo.js';
import { FALCON } from './detail.js';
import { SIZE, DOCK, FAN } from './proxy.js';
import * as THREE from 'three';
import { Builder } from './geo.js';

export const CLASSES = [
  {
    id: 'falcon', name: '글리치', type: '소형', desc: '빠른 발과 양손 기관포. 측면으로 돌아 뒤를 칩니다.', perk: { name: '가속 사격', text: '부스터를 쓴 뒤 2초 동안 연사 속도 40% 증가' }, power: .95,
    hp: 280, speed: 13, boost: 30, boostMax: 100, jet: true, r: 1.55, h: 4.7, eye: 3.95, turn: 1,
    main: { name: '30mm 양손 기관포', kind: 'gun', dmg: 9, rate: .095, mag: 60, reload: 1, spread: .011, range: 150 },
    sub: { name: '유도탄 4연장', kind: 'missile', n: 4, dmg: 50.7, cd: 5, splash: 5.25 },
    legs: { n: 2, a: 1.25, b: 1.45, hip: 1.95, w: .85, bend: -1, stride: 1.5, foot: .28 },
  },
  {
    id: 'bear', name: '모놀리스', type: '중형', desc: '두꺼운 장갑과 대포. 정면 싸움을 버팁니다.', perk: { name: '버티기', text: '멈춰 서면 받는 피해 30% 감소' }, power: .8,
    hp: 450, speed: 9, boost: 21, boostMax: 70, jet: true, r: 1.85, h: 5.3, eye: 4.35, turn: .8,
    main: { name: '120mm 활강포', kind: 'cannon', dmg: 58, rate: .95, mag: 6, reload: 1.3, spread: .004, speed: 220, splash: 5 },
    sub: { name: '로켓 일제사격', kind: 'rocket', n: 8, dmg: 39, cd: 8, splash: 6 },
    legs: { n: 2, a: 1.2, b: 1.25, hip: 2.05, w: 1.2, bend: 1, stride: 1.3, foot: .35 },
  },
  {
    id: 'heron', name: '제로사이트', type: '저격형', desc: '레일건으로 멀리서 쏩니다. 부스터로 위로 떠올라 옥상까지 오릅니다.', perk: { name: '표적 표시', text: '맞힌 적의 위치를 5초 동안 팀 전체에 표시' }, power: .9,
    hp: 255, speed: 10.5, boost: 0, boostMax: 100, jet: true, lift: true, r: 1.8, h: 4.5, eye: 3.75, turn: .9,
    main: { name: '레일건', kind: 'rail', dmg: 125, rate: 1.35, mag: 5, reload: 1.4, spread: .02, range: 260 },
    sub: { name: '조준경', kind: 'zoom', cd: 0 },
    pod: { name: '유도탄 2연장', kind: 'missile', n: 2, dmg: 50.7, cd: 8, splash: 5.25 },
    legs: { n: 4, a: 1.35, b: 1.9, hip: 1.95, w: .75, bend: 1, stride: 1.1, foot: .12 },
  },
  {
    id: 'rhino', name: '번아웃', type: '강습형', desc: '보조 버튼을 한 번 누르면 양팔 방패를 모아 앞쪽 피해를 90%, 옆쪽 피해를 50% 막고, 다시 누르면 풉니다. 불길을 뿜을 때는 잠깐 열립니다. 순간 부스터로 들이받고, 좌우로 피합니다.', perk: { name: '전투 회복', text: '적을 격파하면 내구도 90 회복' }, power: 1,
    hp: 540, speed: 13, boost: 32, boostMax: 102, dash: { v: 48, t: .28, cost: 34 }, jet: true, r: 1.75, h: 4.8, eye: 3.95, turn: 1,
    main: { name: '화염방사기', kind: 'flame', dmg: 234, rate: .05, mag: 120, reload: 1, spread: .012, range: 25 },
    sub: { name: '방패 모드', kind: 'shield', cd: 0 },
    pod: { name: '유도탄 2연장', kind: 'missile', n: 2, dmg: 50.7, cd: 8, splash: 5.25 },
    legs: { n: 2, a: 1.2, b: 1.3, hip: 1.95, w: 1.05, bend: 1, stride: 1.4, foot: .32 },
  },
  {
    id: 'otter', name: '리부트', type: '정비형', desc: '모았다가 쏘는 푸른 레이저 포를 듭니다. 수리 광선으로 아군을 고치고, 드론 2대가 곁을 지킵니다.', perk: { name: '정비 구역', text: '12m 안의 아군과 자신을 초당 1.5% 수리' }, power: .5,
    hp: 320, speed: 11.5, boost: 25, boostMax: 90, jet: true, r: 1.6, h: 4.7, eye: 3.9, turn: 1,
    main: { name: '레이저 포', kind: 'laser', dmg: 110, low: 14, charge: 1, splash: 3.5, rate: .35, mag: 8, reload: 1, spread: .002, range: 140 },
    sub: { name: '수리 광선', kind: 'repair', cd: 0, heal: 42, range: 26 },
    pod: { name: '유도탄 2연장', kind: 'missile', n: 2, dmg: 50.7, cd: 8, splash: 5.25 },
    legs: { n: 2, a: 1.15, b: 1.3, hip: 1.9, w: .95, bend: 1, stride: 1.4, foot: .3 },
  },
  {
    id: 'turtle', name: '오버로드', type: '포격형', desc: '보조 버튼으로 시즈 모드에 들어가 쌍열 기관총 500발을 퍼붓습니다. 시즈 중에는 움직일 수 없습니다.', perk: { name: '거물 사냥', text: '시즈 모드 탄환이 보스에게 2배 피해, 정면 피해 30% 감소' }, power: .95,
    hp: 420, speed: 8.5, boost: 19, boostMax: 60, jet: true, r: 1.95, h: 4.7, eye: 3.85, turn: .8,
    main: { name: '20mm 기관총', kind: 'gun', dmg: 8, rate: .0846, tw: .14, mag: 80, reload: 1.1, spread: .013, range: 130 },
    siege: { name: '시즈 기관총', kind: 'gun', dmg: 7, rate: .0385, tw: .19, mag: 500, reload: 3, spread: .011, range: 170 },
    sub: { name: '시즈 모드', kind: 'siege', cd: 0 },
    pod: { name: '유도탄 6연장', kind: 'missile', n: 6, top: true, dmg: 50.7, cd: 8, splash: 5.25 },
    legs: { n: 4, a: 1.3, b: 1.7, hip: 1.9, w: .95, bend: 1, stride: 1.05, foot: .14 },
  },
  {
    id: 'proxy', name: '프록시', type: '드론형', desc: '구석에 숨어 등에 실은 대형 드론을 떼어 내고, 드론을 직접 몰며 싸웁니다. 드론은 기관총을 쏘고 적 곁에서 자폭합니다. 터지면 5초 뒤 새 드론이 준비됩니다.', perk: { name: '숨은 본체', text: '드론을 모는 동안 30m 밖의 적은 본체를 찾지 못함' }, power: .85,
    hp: 300, speed: 10.5, boost: 23, boostMax: 80, jet: true, nest: true, r: 1.85, h: 4.7, eye: 3.4, turn: .9,
    main: { name: '20mm 기관총', kind: 'gun', dmg: 8, rate: .11, mag: 60, reload: 1, spread: .013, range: 130 },
    sub: { name: '드론 분리', kind: 'nest', cd: 0 },
    pod: { name: '유도탄 2연장', kind: 'missile', n: 2, dmg: 50.7, cd: 8, splash: 5.25 },
    legs: { n: 4, a: 1.3, b: 1.65, hip: 1.65, w: .95, bend: 1, stride: 1.05, foot: .14 },
  },
];

// 부품별 원점: torso=허리, arm=어깨, thigh=고관절, shin=무릎, foot=발목. 앞은 -z. 모양은 neo.js
// 글리치: 가까이서는 디테일을 올린 모습(detail.js), 멀리서는 가벼운 옛 모습
const LITE = { falcon: NEO.falcon }; NEO.falcon = FALCON;
function build(cls, t, S = NEO[cls]) {
  const P = neo(t), L = CLASSES.find(c => c.id === cls).legs, out = {};
  for (const k in S) { const b = new Builder(.3); b.hull = true; S[k](b, P, L); out[k] = b.geometry(); if (k === 'drone' || k === 'blade') out[k].scale(SIZE, SIZE, SIZE); }
  return out;
}

const PARTS = ['hips', 'torso', 'armR', 'armL', 'shR', 'shL', 'tool', 'thigh', 'shin', 'foot', 'drone', 'blade'];
const ARM = { falcon: [1.35, .95, -.05], bear: [1.75, 1.15, -.1], heron: [.85, 1.0, -.2], rhino: [1.35, 1.0, -.1], otter: [1.3, 1.0, -.1], turtle: [1.65, .95, -.15], proxy: [1.35, .55, -.7] };
export const TORSO_Y = .32;
// 총구 위치(팔 기준)
export const MUZZLE = { falcon: [.25, -.16, -2.8], bear: [.35, -.2, -3.9], heron: [.2, -.05, -5.1], rhino: [.28, -.1, -2.9], otter: [.26, -.16, -2.75], turtle: [.34, -.15, -3.5], proxy: [.2, -.04, -1.95] };
// 등 뒤 분사구(허리 기준)와 다리 분사구(무릎 기준)
export const NOZZLE = { falcon: [.42, .65, 1.72, .5], bear: [.55, .95, 1.98, .66], heron: [.3, .95, 1.82, .42], rhino: [1.05, .8, 1.5, .6], otter: [.5, .65, 1.72, .52], turtle: [.5, .7, 2.12, .56], proxy: [.5, .5, 2.22, .48] };
export const SUBMUZ = { falcon: [-.3, .7, -1.1], bear: [1.35, 2.6, -.9], heron: [-.95, 1.95, -.6], rhino: [1.3, 2.2, -1.05], otter: [-1.22, 2.1, -.9], turtle: [-1.15, 2.35, -.65], proxy: [1, 1.02, -1.8] };

// 같은 부품끼리 한 번에 그린다. 기체가 32대여도 그리기 횟수가 늘지 않는다
export class MechRenderer {
  constructor(scene, material, fine = {}) {
    this.geo = {}; this.inst = {}; this.fine = fine; this.far = 34;
    this.scene = scene; this.mat = material; this.shine = {};
    for (const c of CLASSES) for (const t of [0, 1]) { this.make(c.id, t, NEO[c.id], fine[c.id] || material); if (LITE[c.id]) this.make(c.id + '~', t, LITE[c.id], material); }
  }
  make(id, t, src, mat, cap) {
    const g = this.geo[id + t] = build(id.replace('~', ''), t, src);
    for (const p of PARTS) {
      if (!g[p]) continue;
      const n = cap || (p === 'thigh' || p === 'shin' || p === 'foot' ? 140 : 40);
      const m = new THREE.InstancedMesh(g[p], mat, n);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.cap = n; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = this.cast ?? true;
      this.scene.add(m); this.inst[id + t + p] = m;
    }
  }
  // 스킨은 고른 기체 것만 그때 만든다. t: 2 황금, 3 블랙&레드
  skin(id, t) { if (t > 1 && !this.geo[id + t]) this.make(id, t, NEO[id], this.matOf(id, t), 8); return t; }
  matOf(id, t) { const m = this.fine[id] || this.mat; if (t < 2) return m; return this.shine[(this.fine[id] ? id : '') + t] ??= Object.assign(m.clone(), t === 2 ? { metalness: 1.1, roughness: .42, envMap: this.goldEnv, envMapIntensity: .8 } : { roughness: .8, envMapIntensity: 1.3 }); }
  begin() { for (const k in this.inst) this.inst[k].count = 0; }
  push(cls, team, part, matrix, k = 1, r = 0) {
    const m = this.inst[cls + team + part]; if (m.count >= m.cap) return;
    const i = m.count++; matrix.toArray(m.instanceMatrix.array, i * 16);
    const a = m.instanceColor.array; a[i * 3] = k + r; a[i * 3 + 1] = k + r * .8; a[i * 3 + 2] = k + r * .7;
  }
  end() { for (const k in this.inst) { const m = this.inst[k]; m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } } }
  shadows(on) { this.cast = on; for (const k in this.inst) this.inst[k].castShadow = on; }
}

const lerp = (a, b, t) => a + (b - a) * t;

// 기체 한 대의 관절
export class Rig {
  constructor(cls) {
    this.cls = cls; const L = this.L = cls.legs, O = () => new THREE.Object3D();
    this.root = O(); this.hips = O(); this.torso = O(); this.armR = O(); this.armL = O(); this.legs = [];
    this.root.add(this.hips, this.torso); this.torso.add(this.armR, this.armL); if (cls.id === 'rhino') this.torso.add(this.shR = O(), this.shL = O()); if (cls.id === 'otter') { this.armL.add(this.tool = O()); this.tool.position.set(-.28, -.15, -1.72); }
    if (cls.nest) { this.torso.add(this.dr = O()); this.dr.position.set(...DOCK); this.fans = FAN.map(f => { const o = O(); o.position.set(...f); this.dr.add(o); return o; }); this.dock = true; }
    const a = ARM[cls.id]; this.armR.position.set(a[0], a[1], a[2]); this.armL.position.set(-a[0], a[1], a[2]);
    for (let i = 0; i < L.n; i++) {
      const hip = O(), th = O(), sh = O(), ft = O(), s = i % 2 ? -1 : 1, f = i < 2 ? 1 : -1;
      hip.add(th); th.add(sh); sh.add(ft); this.root.add(hip); hip.rotation.order = 'YXZ';
      sh.position.y = -L.a; ft.position.y = -L.b; hip.s = s; hip.f = f;
      hip.position.set(s * L.w, L.hip, L.n === 4 ? -f * .75 : 0);
      if (L.n === 4) hip.rotation.y = f > 0 ? -s * .75 : -s * 2.39;
      this.legs.push({ hip, th, sh, ft, ph: L.n === 4 ? (i === 0 || i === 3 ? 0 : .5) : i * .5, s });
    }
    this.phase = 0; this.bob = 0; this.legYaw = 0; this.lean = 0; this.tilt = 0; this.kick = 0; this.step = 0; this.crouch = 0;
  }
  // m: 기체 상태(pos, vel, yaw, pitch, ground, boosting, landT, shield)
  update(m, dt) {
    const L = this.L, sp = Math.hypot(m.vel.x, m.vel.z), k = Math.min(1, dt * 10);
    // 다리는 나아가는 쪽으로 틀고, 상체는 조준 방향을 본다
    const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), fwd = m.vel.x * fx + m.vel.z * fz, side = m.vel.x * -fz + m.vel.z * fx;
    let ly = 0; if (sp > 1) { ly = Math.atan2(-side, Math.abs(fwd) + 1e-3) * (fwd < -1 ? -1 : 1); ly = Math.max(-.9, Math.min(.9, ly)); }
    if (L.n === 4) ly = 0;
    this.legYaw = lerp(this.legYaw, ly, k * .7);
    const dir = fwd < -1 ? -1 : 1, gl = m.boosting || !m.ground;
    const amp = gl ? 0 : Math.min(1, sp / m.cls.speed); this.amp = lerp(this.amp || 0, amp, k);
    const old = this.phase; this.phase += dir * sp * dt / (L.stride * 2.7) * (gl ? 0 : 1);
    this.stepped = Math.floor(old * 2) !== Math.floor(this.phase * 2) && amp > .2;
    this.crouch = lerp(this.crouch, (m.boosting ? .28 : 0) + Math.max(0, m.landT) * 1.6 + (m.ground ? 0 : -.12) + (m.sg || 0) * .72, k);
    const hipY = L.hip - this.crouch - Math.abs(Math.sin(this.phase * 6.283)) * .1 * this.amp;
    if (this.dr) this.dock = m.dock !== false; this.root.position.copy(m.pos); this.root.rotation.y = m.yaw;
    this.hips.position.y = hipY; this.hips.rotation.y = this.legYaw;
    this.lean = lerp(this.lean, m.boosting ? -.24 * Math.sign(fwd || 1) : -.05 * this.amp * dir, k * .6);
    this.tilt = lerp(this.tilt, m.boosting ? -side / (m.cls.dash ? 130 : 90) : 0, k * .6);
    this.torso.position.y = hipY + TORSO_Y;
    m.jolt = (m.jolt || 0) * Math.exp(-dt * 9); this.torso.rotation.set(this.lean + m.pitch * .3 + m.jolt * .24, 0, this.tilt + m.jolt * .07 + Math.sin(this.phase * 6.283) * .03 * this.amp);
    this.kick = Math.max(0, this.kick - dt * 5);
    this.armR.rotation.x = m.pitch * .7 - this.lean; this.armR.position.z = ARM[this.cls.id][2] + this.kick * .4;
    this.armL.rotation.x = m.pitch * .7 - this.lean;
    const rl = m.reT > 0 ? 1 : 0; this.rl = lerp(this.rl || 0, rl, k * .8); this.armR.rotation.x -= this.rl * .3; this.armR.rotation.z = this.rl * -.25; if (this.cls.id === 'turtle') this.armL.position.z = ARM.turtle[2] + (m.alt ? this.kick * .4 : 0);
    if (this.cls.id === 'falcon') { this.armL.position.z = ARM.falcon[2] + this.kick * .4; this.armL.rotation.x -= this.rl * .3; this.armL.rotation.z = this.rl * .25; }
    if (this.cls.id === 'rhino') { // 방패: 모으면 팔을 당겨 그 뒤에 숨긴다
      const g = m.gd ?? 0, h = this.sh = g * g * (3 - 2 * g); this.armR.rotation.y = h * .5; this.armL.rotation.y = -h * .5; this.armR.position.z += h * .85; this.armL.position.z = ARM.rhino[2] + h * .85;
      for (const [o, s] of [[this.shR, 1], [this.shL, -1]]) { const w = Math.sin(h * Math.PI); o.position.set(s * (lerp(2.5, 1.08, h) + w * .25), lerp(.75, .7, h) + this.bob, lerp(-.55, -2.35, h) - w * .3); o.rotation.set(m.pitch * .35 * h - this.lean, s * lerp(-1.2, 0, h), 0); }
    }
    if (this.tool) { // 수리: 왼팔을 들어 상대를 가리키고, 손을 내밀어 돌리며 박자에 맞춰 누른다
      const f = this.fx = lerp(this.fx || 0, m.fixT ? 1 : 0, Math.min(1, dt * 9)); this.ft = (this.ft || 0) + dt * f; this.tool.rotation.z += dt * f * 15; this.tool.position.z = -1.72 - f * (.3 + Math.sin(this.ft * 21) * .06);
      if (m.fixT) { const t = m.fixT, q = this.armL.position; this.torso.updateWorldMatrix(true, false); FV.set(t.pos.x, t.pos.y + t.cls.h * .55, t.pos.z); this.torso.worldToLocal(FV).sub(q); this.fy = Math.max(-1.1, Math.min(1.1, Math.atan2(-FV.x, -FV.z))); this.fp = Math.max(-.9, Math.min(1.1, Math.atan2(FV.y, Math.hypot(FV.x, FV.z)))); }
      this.armL.rotation.order = 'YXZ'; this.armL.rotation.x = lerp(this.armL.rotation.x, this.fp || 0, f); this.armL.rotation.y = (this.fy || 0) * f; const a = ARM.otter; this.torso.rotation.y = (this.fy || 0) * .35 * f; this.torso.rotation.z -= f * .1; this.armL.position.set(-a[0] - f * .55, a[1] + f * .95, a[2] - f * (.45 + Math.sin(this.ft * 10.5) * .16));
    }
    for (const g of this.legs) {
      const p = (this.phase + g.ph) * 6.283; let z = -Math.sin(p) * L.stride * .5 * this.amp, y = Math.max(0, Math.cos(p)) * .6 * this.amp;
      g.hip.position.y = hipY;
      if (L.n === 2) g.hip.rotation.y = this.legYaw;
      let tx = 0, tz, ty = -(hipY - L.foot - y);
      if (L.n === 4) { // 바깥으로 벌린 다리. 걸음은 다리 방향에 맞춰 나눈다
        const c = Math.cos(g.hip.rotation.y); tz = -1.55 - (m.sg || 0) * .75 + z * (c > 0 ? 1 : -1) * .7; if (!m.ground) ty += .3;
      } else { tz = z + (m.boosting ? .35 * g.s * .6 + .2 : 0) + .05; if (!m.ground) { ty += .35; tz += .3 * g.s; } }
      const d = Math.min(L.a + L.b - .02, Math.hypot(tz, ty)), A = Math.acos(clamp1((L.a * L.a + d * d - L.b * L.b) / (2 * L.a * d)));
      const B = Math.PI - Math.acos(clamp1((L.a * L.a + L.b * L.b - d * d) / (2 * L.a * L.b))), base = Math.atan2(-tz, -ty);
      const bend = L.n === 4 ? 1 : L.bend;
      g.th.rotation.x = base + A * bend; g.sh.rotation.x = -B * bend; g.ft.rotation.x = -(g.th.rotation.x + g.sh.rotation.x);
    }
    this.root.updateMatrixWorld(true);
  }
  draw(R, team, k, r, far) {
    const c = far && LITE[this.cls.id] ? this.cls.id + '~' : this.cls.id;
    R.push(c, team, 'hips', this.hips.matrixWorld, k, r); R.push(c, team, 'torso', this.torso.matrixWorld, k, r);
    R.push(c, team, 'armR', this.armR.matrixWorld, k, r); R.push(c, team, 'armL', this.armL.matrixWorld, k, r); if (this.shR) { R.push(c, team, 'shR', this.shR.matrixWorld, k, r); R.push(c, team, 'shL', this.shL.matrixWorld, k, r); } if (this.tool) R.push(c, team, 'tool', this.tool.matrixWorld, k, r); if (this.dr && this.dock) { R.push(c, team, 'drone', this.dr.matrixWorld, k, r); for (const f of this.fans) R.push(c, team, 'blade', f.matrixWorld, k, r); }
    for (const g of this.legs) { R.push(c, team, 'thigh', g.th.matrixWorld, k, r); R.push(c, team, 'shin', g.sh.matrixWorld, k, r); R.push(c, team, 'foot', g.ft.matrixWorld, k, r); }
  }
  parts() { return [['hips', this.hips], ['torso', this.torso], ['armR', this.armR], ['armL', this.armL], ...(this.shR ? [['shR', this.shR], ['shL', this.shL]] : []), ...(this.tool ? [['tool', this.tool]] : []), ...(this.dr && this.dock ? [['drone', this.dr]] : []), ...this.legs.flatMap(g => [['thigh', g.th], ['shin', g.sh], ['foot', g.ft]])]; }
}
const FV = new THREE.Vector3(), clamp1 = x => Math.max(-1, Math.min(1, x));
