// 보스 '아수라': 여섯 팔의 인간형 최종 AI. 두 발로 길을 걷고, 팔은 하나씩 부술 수 있다
import * as THREE from 'three';
import { Builder, col } from './geo.js';
import { Boss, routeAt, routeOff, TOTAL, SEG, BR, CH, SW } from './boss.js';
import { sees, ray, groundAt } from './world.js';
import { bulletOf } from './fx.js';
import * as S from './sound.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V(), c = V(), d = V(), e = V(), u = V(), v = V(), n = V(), h = V(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), ONE = V(1, 1, 1);
const rand = (x, y) => x + Math.random() * (y - x), clamp = (x, l, k) => Math.max(l, Math.min(k, x)), wrap = x => Math.atan2(Math.sin(x), Math.cos(x)), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const TH = 5.7, SH = 6.1, HIPY = 12, WY = 13, HALO = V(0, 20 - WY, 2.6), BL = 13; // 허벅지, 정강이, 골반 높이, 허리 높이
// 팔 여섯: 위(칼) 가운데(광선포) 아래(손). 어깨 자리, 두 마디 길이, 쉬는 손 자리와 방향, 팔꿈치가 빠지는 쪽
const ARM = [0, 1, 2, 3, 4, 5].map(i => { const s = i % 2 ? -1 : 1, k = i >> 1; return [
  { S: V(s * 4.6, 6.6, 0), l1: 4.7, l2: 5.7, H: V(s * 8.4, 7.4, -3.4), D: V(s * .34, .86, -.4), P: V(s * .7, -.6, .5), n: '칼 팔', tl: 9.6 },
  { S: V(s * 3.9, 4.6, .3), l1: 4.7, l2: 5.6, H: V(s * 9, 1.8, -4.6), D: V(s * .05, -.08, -1), P: V(s * .7, -.5, .6), n: '광선포 팔', tl: 4.2 },
  { S: V(s * 3, 2.6, .2), l1: 4.3, l2: 4.8, H: V(s * 5, -1.4, -4.6), D: V(s * -.25, .35, -.9), P: V(s * .7, -.7, .4), n: '손 팔', tl: 3.4 }][k]; }).map((o, i) => (o.D.normalize(), { ...o, i }));

let GEO = null; // 한 번 만들어 계속 쓴다
function parts() {
  if (GEO) return GEO; const out = {}, A = col('#aeb6c2', 1.3), D = col('#5d6570', 1.25), BK = col('#23262b', 1.2), GM = col('#4a4f57', 1.2), R = col('#ff1c0c', 3), both = f => { f(1); f(-1); };
  const part = (k, f, t = 4.4) => { const q = new Builder(.3); q.hull = true; q.tile = t; f(q); out[k] = q.geometry(); };
  // y축을 따라 길이 L로 뻗은 팔다리 한 마디. dn이면 아래로
  const limb = (q, L, w, m, t = .84, dn = 0) => { const y = k => dn ? L * (k - 1) : L * k; q.box(w * .62, L, w * .62, BK, { y: y(.5), c: .15 }).box(w * 1.12, L * .8, w, m, { y: y(.54), z: -w * .08, c: w * .2, tx: t, tz: t }).box(w * .5, L * .62, w * .3, D, { y: y(.5), z: w * .5, c: .1, tx: .6 }).cyl(w * .5, w * .5, w * 1.1, GM, { y: y(dn ? 1 : 0), ry: 1.571, n: 12 }).box(w * .1, L * .42, .08, R, { y: y(.52), z: -w * .52, c: 0 }); both(s => q.box(w * .22, L * .5, w * .7, D, { x: s * w * .62, y: y(.6), c: .1, tz: .5 })); };
  part('thigh', q => { limb(q, TH, 2.3, A, 1.25, 1); q.box(1.5, 2, .7, D, { y: -TH + .2, z: -1.15, c: .3, tx: .4, rx: -.15 }); }); part('shin', q => { limb(q, SH, 1.9, A, 1.4, 1); q.box(.4, 3.4, 1.2, A, { y: -2.2, z: 1.4, c: .1, rx: .22, tz: .2 }); });
  part('foot', q => { q.box(2.1, 1, 4.4, A, { y: .55, z: -.8, c: .35, tx: .7, tz: .6 }); both(s => q.box(.7, .7, 1.8, BK, { x: s * .6, y: .4, z: -3.2, c: .15 })); });
  part('hip', q => { q.box(3.4, 1.8, 2.4, BK, { y: .3, c: .4 }).box(2.2, 2.6, .8, A, { y: -.2, z: -1.4, c: .3, tx: 1.5 }); for (let i = 0; i < 3; i++) q.cyl(1.25 + i * .12, 1.2 + i * .12, .5, i % 2 ? GM : BK, { y: 1.4 + i * .5, up: 1, n: 12 }); both(s => q.box(.5, 3.6, 2.6, D, { x: s * 3, y: -.2, z: .1, c: .14, rz: s * .2, tz: .7 })); });
  part('chest', q => {
    q.cyl(1.6, 1.4, 1.4, GM, { y: 1.8, up: 1, n: 12 }).box(4.6, 4.6, 3.4, BK, { y: 4.4, c: .6, tx: 1.4, tz: 1.1 }).cyl(1.25, 1.35, .8, GM, { y: 4.3, z: -2.35, n: 18 }).cyl(.7, .85, 1.5, BK, { y: 7.8, up: 1, n: 12 }).box(1.4, 1.2, 1.6, BK, { y: 5.6, z: 2, c: .2 });
    both(s => q.box(2.9, 3.4, 1.2, A, { x: s * 1.75, y: 5.2, z: -1.8, c: .45, ry: s * -.28, tx: 1.15 }).box(1.5, 2.2, 1, D, { x: s * 1.2, y: 2.6, z: -1.5, c: .3, ry: s * -.2, tx: 1.3 }).box(2.6, 1.5, 3.4, A, { x: s * 3, y: 7.2, c: .5, rz: s * -.3 }).cyl(1.35, 1.35, 1.8, GM, { x: s * 4.1, y: 6.4, ry: 1.571, n: 16 }).box(2.6, 1.2, 3, A, { x: s * 4.9, y: 7.6, c: .45, rz: s * -.35, tx: .7 }).box(.4, 2.6, 1.6, D, { x: s * 5.9, y: 8.6, c: .12, rz: s * -.5, tz: .2 }));
    for (const g of [.5, 2.64, -.9, -2.24]) q.box(.4, 5, .4, BK, { x: Math.cos(g) * 3.8, y: 7 + Math.sin(g) * 3.8, z: 2.5, rz: g - 1.571, c: .08 });
  });
  part('core', q => { const K = col('#ff2410', 1); q.cyl(.8, .8, .36, K, { z: -2.75 + 2.6, n: 18, cap: K }); for (let i = 0; i < 6; i++) { const g = i * 1.047; q.box(.13, .9, .08, K, { x: Math.cos(g) * 1.75, y: Math.sin(g) * 1.75, z: .1, rz: g - 1.571, c: 0 }); } });
  part('head', q => { for (const g of [0, 1.25, -1.25]) { const k = g ? 1.05 : 1.35, t = new Builder(.3); t.hull = true; t.tile = 1.6; t.box(1.7, 2.6, 1.5, A, { y: .2, z: -.75, c: .5, tx: .82, tz: .7 }).box(1.1, 1.3, .8, D, { y: -1.1, z: -1.05, c: .25, tx: 1.4 }).box(.24, 2.5, .5, D, { y: 1.1, z: -1.2, c: .08, rx: .2 }); both(s => t.box(.62, .15, .1, R, { x: s * .42, y: .12, z: -1.53, rz: s * .32, c: 0 }).box(.24, 1.9, .5, A, { x: s * .95, y: 1.4, z: -.4, c: .08, rz: s * -.28, tx: .3 })); t.box(.1, .85, .1, R, { y: -.75, z: -1.5, c: 0 }); M.makeRotationY(g).scale(v.setScalar(k)); for (let i = 0; i < t.p.length; i += 3) { v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(M); q.p.push(v.x, v.y, v.z + (g ? .2 : 0)); v.set(t.n[i], t.n[i + 1], t.n[i + 2]).transformDirection(M); q.n.push(v.x, v.y, v.z); } for (const x of t.u) q.u.push(x); for (const x of t.c) q.c.push(x); } });
  part('halo', q => { for (let i = 0; i < 28; i++) { const g = i / 28 * 6.283; q.box(.62, 1.5, .5, i % 2 ? GM : D, { x: Math.cos(g) * 6.4, y: Math.sin(g) * 6.4, rz: g, c: .1 }); } });
  part('blade', q => q.box(.8, 3.6, .3, A, { c: .08, tx: .12 }).box(.1, 1.8, .34, R, { y: -.7, c: 0 }), 3);
  [[1.8, 1.75], [1.6, 1.9], [1.45, 1.5]].forEach(([p, w], k) => { part('up' + k, q => limb(q, ARM[k * 2].l1, p, k ? D : A)); part('fo' + k, q => limb(q, ARM[k * 2].l2, w, A)); });
  part('to0', q => q.box(1.2, 1.3, 1, BK, { y: .3, c: .2 }).box(2.6, .5, .8, GM, { y: 1.1, c: .15 }).box(1.7, 8, .42, A, { y: 5.4, c: .1, tx: .3 }).box(.2, 6.6, .48, R, { y: 4.8, c: 0, tx: .3 }));
  part('to1', q => { q.cyl(.85, .95, 1.6, GM, { y: .6, up: 1, n: 14 }).cyl(.34, .34, 2.6, R, { y: 2.4, up: 1, n: 8, cap: R }); for (let i = 0; i < 3; i++) { const g = i * 2.094 + .5; q.box(.42, 3.4, .42, A, { x: Math.cos(g) * .72, y: 2.8, z: Math.sin(g) * .72, c: .1 }); } });
  part('to2', q => { q.box(1.5, 1.4, 1, BK, { y: .5, c: .25 }).cyl(.3, .3, .3, R, { y: 1, z: -.5, n: 8, cap: R }); for (const x of [-.55, 0, .55]) q.box(.34, 1.5, .4, A, { x, y: 1.8, c: .08 }).box(.26, 1.4, .3, D, { x: x * 1.25, y: 3, z: -.25, c: .06, tx: .2, tz: .3, rx: -.3 }); q.box(.34, 1.4, .4, A, { x: .95, y: 1.1, z: -.5, rz: -.6, c: .08, tx: .4 }); });
  return GEO = out;
}

export class Asura extends Boss {
  build(m) {
    this.name = '아수라'; this.G = {}; Object.assign(this.cls, { r: 5, h: 25, eye: 17 }); const G = parts(), O = (k, t = m) => { const o = new THREE.Mesh(G[k], t); o.castShadow = o.receiveShadow = t === m; o.frustumCulled = false; return o; };
    this.hull = O('hip'); this.torso = O('chest'); this.torso.position.y = WY - HIPY; this.torso.rotation.order = 'YXZ'; this.coreM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }); this.core = O('core', this.coreM); this.core.position.set(0, 4.3, -2.6); this.head = O('head'); this.head.position.set(0, 10, -.2); this.halo = O('halo'); this.halo.position.copy(HALO); this.torso.add(this.core, this.head, this.halo); this.hull.add(this.torso); this.root.add(this.hull);
    this.blades = new THREE.InstancedMesh(G.blade, m, BL); this.blades.frustumCulled = false; this.blades.castShadow = true; this.root.add(this.blades); this.bl = Array.from({ length: BL }, (_, i) => ({ i, st: 0, t: 0, p: V(), d: V(), at: V() })); // 칼날: 0 고리, 1 떠오름, 2 비행, 3 박힘
    this.legs = [1, -1].map((s, i) => { const l = { th: O('thigh'), sh: O('shin'), ft: O('foot'), s, p: V(), from: V(), to: V(), t: 1, knee: V(), hip: V(), g: i }; l.th.matrixAutoUpdate = l.sh.matrixAutoUpdate = false; this.root.add(l.th, l.sh, l.ft); return l; }); this.legs.forEach((l, i) => this.rest(i, l.p));
    this.hp = this.cls.hp = Math.round(this.hp * 1.75); const hp = this.hp * .045; this.arms = ARM.map(o => { const k = o.i >> 1, g = { o, up: O('up' + k), fo: O('fo' + k), to: O('to' + k), H: o.H.clone(), D: o.D.clone(), E: V(), hp, max: hp, on: true, tip: V() }; for (const x of [g.up, g.fo, g.to]) { x.matrixAutoUpdate = false; this.torso.add(x); } return g; });
    this.drop = []; this.bow = 0; this.spin = 0; this.tw = 0; this.tH = 0;
  }
  dispose() { super.dispose(); this.strip2?.removeFromParent(); this.strip2?.geometry.dispose(); this.strip2?.material.dispose(); this.coreM.dispose(); this.blades.dispose(); }
  rest(i, o) { const x = i ? -2.9 : 2.9; return o.set(this.pos.x + x * Math.cos(this.yaw), 0, this.pos.z - x * Math.sin(this.yaw)); }
  launch() { } // 드론은 태산만 부른다
  live(k) { return this.arms.filter(g => g.on && (k === undefined || g.o.i >> 1 === k)); }
  // 팔에 맞은 피해를 따로 센다. 다 닳으면 팔이 떨어진다
  partHit(part, amt, by) {
    if (!part?.startsWith('arm')) return; const g = this.arms[+part[3]]; if (!g.on) return; g.hp -= amt; if (g.hp > 0) return; g.on = false; const B = this.B; g.to.updateWorldMatrix(true, false); a.setFromMatrixPosition(g.fo.matrixWorld);
    B.fx.boom(a.x, a.y, a.z, 1.7); S.play('g-boombig', a, .9, 1.1); for (const x of [g.up, g.fo, g.to]) { const m = x.matrixWorld.clone(); x.removeFromParent(); x.matrixAutoUpdate = true; m.decompose(x.position, x.quaternion, x.scale); this.root.add(x); this.drop.push({ x, t: 9, v: V(rand(-5, 5), rand(3, 9), rand(-5, 5)), w: rand(-2, 2) }); }
    if (this.dents) this.dents = this.dents.filter(q => q.x !== g.up && q.x !== g.fo && q.x !== g.to); if (B.me) B.me.shake = Math.max(B.me.shake, .5); B.on.arm?.(this, this.live().length, g.o.n, by);
  }
  /* ---------- 평소 사격 ---------- */
  fire(dt) {
    const B = this.B; if (this.pat) this.tC = Math.max(this.tC, 1.5); dt *= 1 + this.rage * .5; this.tC -= dt; this.tG -= dt; if (this.stall > 0) return;
    if ((this.look = (this.look || 0) - dt) <= 0) { this.look = .4; c.copy(this.body).setY(this.pos.y + 18); this.tgt = this.target(120, c); c.y = 12; this.tgtG = this.target(48, c); }
    const T = this.tgt?.alive ? this.tgt : null; if (T && this.tC <= 0 && !this.pat) { this.tC = 4.4; for (const g of this.live(1)) { B.center(T, a); b.copy(g.tip); const w = Math.max(1.6, 5 - B.level * 1.4); d.set(a.x + T.vel.x * .5 + rand(-w, w), a.y - 1.6, a.z + T.vel.z * .5 + rand(-w, w)).sub(b).normalize(); B.shot('shell', b, d, 95, 42, 6.5, this, 3); B.fx.muzzle(b, d, 3.4); g.kick = 1; } if (this.live(1).length) { B.fx.flash(b.x, b.y, b.z, 260, .16); S.play('g-boombig', this.pos, 1, .9); } }
    const Gt = this.tgtG?.alive ? this.tgtG : null, L = this.live(2); if (Gt && L.length && this.tG < 1.6 && (this.mg = (this.mg || 0) - dt) <= 0) { this.mg = L.length > 1 ? .1 : .2; if (this.tG <= 0) this.tG = 4; const g = L[this.mgi = ((this.mgi || 0) + 1) % L.length]; b.copy(g.tip); B.center(Gt, a); d.set(a.x + rand(-1.7, 1.7), a.y + rand(-1.5, 1.5), a.z + rand(-1.7, 1.7)).sub(b); const l = d.length(); d.divideScalar(l); const t = B.hitMech(b, d, ray(b, d, l + 6), this.team, this), k = B.hitT; B.fx.tracer(b, d, k, bulletOf(this, B), .12); B.fx.muzzle(b, d, 1.1); S.play('g-enemy', this.pos, .8, .6, .05); if (t) { e.copy(b).addScaledVector(d, k); B.fx.spark(e.x, e.y, e.z, UP, 4, 1); B.dent(t, b, d, e, .5); B.hurt(t, 8, this, e, 'hit'); } }
  }
  /* ---------- 큰 패턴 ---------- */
  next(E) { const L = []; if (this.live().length) L.push('slam'); if (this.live(1).length) L.push('cross'); L.push('blades'); const k = L[this.np++ % L.length]; k === 'slam' ? this.startSlam(E) : k === 'cross' ? this.startCross(E) : this.startBlades(E); }
  run(P, dt) { if (P.k === 'slam') this.slam(P, dt); else if (P.k === 'cross') this.cross(P, dt); else this.bladeRun(P); }
  // 내려치기: 붉은 원이 뜬 자리를 남은 팔로 하나씩 내려친다. 멀면 땅이 갈라지며 솟는다
  startSlam(E) {
    const A = this.live().sort(() => Math.random() - .5), L = A.map((g, i) => { const m = i === 0 && E.includes(this.B.me) ? this.B.me : E[i % E.length], r = i < E.length ? 1.5 : 9, x = m.pos.x + rand(-r, r) + m.vel.x * .4, z = m.pos.z + rand(-r, r) + m.vel.z * .4; return { g, x, z, y: groundAt(x, z, m.pos.y + 1), t: 2 + i * .55 }; });
    this.pat = { k: 'slam', t: 0, L }; S.siren(); this.B.on.pattern?.(this, 'slam');
  }
  slam(P) {
    const B = this.B, fx = B.fx; let i = 0, left = 0;
    for (const o of P.L) {
      const r = o.t - P.t; if (o.done) { if (r > -.5) left++; continue; } left++; M.makeScale(BR, 1, BR).setPosition(o.x, o.y + .14, o.z); this.ring.setMatrixAt(i, M); const q = BR * clamp(P.t / o.t, .01, 1); M.makeScale(q, 1, q).setPosition(o.x, o.y + .12, o.z); this.disc.setMatrixAt(i++, M);
      if (r < .55 && !o.s) { o.s = 1; S.incoming(o); }
      if (r <= 0) { o.done = 1; if (o.g.on) { a.copy(o.g.tip); const l = Math.hypot(o.x - a.x, o.z - a.z), k = Math.min(9, Math.ceil(l / 5)); fx.dust(a.x, 0, a.z, 3); for (let j = 1; j <= k; j++) { const x = a.x + (o.x - a.x) * j / k, z = a.z + (o.z - a.z) * j / k; fx.dust(x, 0, z, 1.8); if (j % 2) fx.mark(x, .02, z, UP, 3); } this.burst(o); } }
    }
    this.ring.count = this.disc.count = i; if (i) this.ring.instanceMatrix.needsUpdate = this.disc.instanceMatrix.needsUpdate = true; this.ringM.opacity = .6 + .35 * Math.sin(P.t * 16); if (!left) this.pat = null;
  }
  // 교차 광선: 두 광선포가 서로 엇갈리는 길을 쓸고 간다. 한 팔이 없으면 한 줄만 나온다
  startCross(E) {
    const t = E.reduce((p, m) => (m.pos.distanceTo(this.pos) < p.pos.distanceTo(this.pos) ? m : p)), f = (t.pos.x - this.pos.x) * -Math.sin(this.yaw) + (t.pos.z - this.pos.z) * -Math.cos(this.yaw) >= 0 ? 1 : -1; if (!this.strip2) this.strip2 = this.band(this.strip.material.clone(), this.B.scene);
    const R = this.live(1).map((g, j) => { const L = []; for (let i = 0; i <= SEG; i++) { const s = this.s + f * (15 + i / SEG * 68); routeOff(s, Math.cos(i / SEG * 9.4) * 7.5 * (j ? -1 : 1), a); if (s < 0) a.x += s; if (s > TOTAL) a.x += s - TOTAL; L.push([a.x, a.z]); } this.lay(j ? this.strip2 : this.strip, L); return { g, k: 'laser', t: 0, L, f }; });
    this.pat = { k: 'cross', t: 0, L: R[0].L, R, f }; S.charge(this.pos, CH); S.siren(); this.B.on.pattern?.(this, 'cross');
  }
  cross(P, dt) { let on = 0; P.R.forEach((q, j) => { q.t = P.t; if (!q.g.on) return; on++; h.copy(q.g.tip); const pat = this.pat; this.laser(q, dt, j ? this.strip2 : this.strip, h); if (this.pat !== pat) { this.pat = pat; P.end = 1; } }); if (P.end || !on) this.pat = null; }
  // 칼날 고리: 등 뒤의 칼날이 떠올라 한 장씩 꽂힌다. 날아오기 직전 붉은 선이 길을 알려 준다
  startBlades(E) { this.pat = { k: 'blades', t: 0, E }; this.bl.forEach((o, i) => { o.st = 1; o.t = 1.7 + i * .2; o.lk = 0; }); S.siren(); S.play('g-rail', this.pos, .8, .5); this.B.on.pattern?.(this, 'blades'); }
  bladeRun(P) { if (this.bl.every(o => o.st === 0 || o.st === 3)) this.pat = null; }
  bladeStep(dt) {
    const B = this.B, fx = B.fx, P = this.pat; this.blades.updateMatrixWorld(); if (!this.alive || B.over || (this.stall > 0 && !P)) for (const o of this.bl) if (o.st === 1) o.st = 0; I.copy(this.torso.matrixWorld);
    for (const o of this.bl) {
      const g = this.spin + o.i / BL * 6.283;
      if (o.st === 0 || o.st === 1) { const k = o.st ? sm((P?.k === 'blades' ? P.t : 0) / 1.3) : 0, R = 8.2 + k * 3.4; a.set(Math.cos(g) * R, HALO.y + Math.sin(g) * R + k * 4, HALO.z + k * 1); M.makeRotationZ(g - 1.571).setPosition(a); M.premultiply(I); if (o.grow > 0) { o.grow -= dt; M.scale(v.setScalar(clamp(1 - o.grow, .01, 1))); }
        if (o.st === 1) { o.t -= dt; const E = this.foes().filter(m => m.pos.distanceTo(this.pos) < 110); if (!o.lk && o.t < .55) { if (!E.length) { o.st = 0; continue; } const m = o.i % 3 === 0 && B.me?.alive && E.includes(B.me) ? B.me : E[o.i % E.length]; o.lk = 1; o.at.set(m.pos.x + m.vel.x * .45 + rand(-1, 1), m.pos.y + .4, m.pos.z + m.vel.z * .45 + rand(-1, 1)); }
          o.p.setFromMatrixPosition(M); if (o.lk) { d.subVectors(o.at, o.p).normalize(); Q.setFromUnitVectors(UP, d); M.compose(o.p, Q, ONE); const l = Math.min(ray(o.p, d, 140), 140); fx.beam(o.p, d, l, LINE, .05, .05); e.copy(o.p).addScaledVector(d, l); fx.add(e.x, e.y + .1, e.z, 0, 0, 0, .05, 1.4, 1.4, 5, .4, .2, .8, 1, 1); } if (o.t <= 0) { o.st = 2; o.d.copy(d); o.t = 3; S.play('g-rocket', o.p, .7, 1.5); } } }
      else if (o.st === 2) { const l = 78 * dt; o.t -= dt; const w = ray(o.p, o.d, l + 1.6), m = B.hitMech(o.p, o.d, w, this.team, this), k = B.hitT; if (Math.random() < .6) fx.add(o.p.x, o.p.y, o.p.z, 0, 0, 0, .25, .5, .1, 5, .8, .3, .7, 1, 1); if (m || w < l + 1.5 || o.t <= 0) { o.p.addScaledVector(o.d, k); fx.boom(o.p.x, o.p.y, o.p.z, .8); fx.mark(o.p.x, .02, o.p.z, UP, 4); S.play('g-boom', o.p, .8, 1.1, .05); for (const q of B.mechs) if (q.alive && q.team !== this.team) { B.center(q, a); const r = a.distanceTo(o.p) - q.cls.r; if (q === m || r < 3.6) B.hurt(q, 46 * (q === m ? 1 : 1 - Math.max(0, r) / 5), this, o.p, q === m ? 'hit' : 'splash'); } if (B.me?.alive) { const r = B.me.pos.distanceTo(o.p); if (r < 25) B.me.shake = Math.max(B.me.shake, .6 * (1 - r / 25)); } o.st = 3; o.t = m ? .05 : 2.4; } else o.p.addScaledVector(o.d, l); Q.setFromUnitVectors(UP, o.d); M.compose(o.p, Q, ONE); }
      else { o.t -= dt; Q.setFromUnitVectors(UP, o.d); M.compose(o.p, Q, ONE); if (o.t <= 0 && !(P?.k === 'blades')) { o.st = 0; o.grow = 1; } else if (o.t <= 0) M.scale(v.setScalar(.001)); }
      this.blades.setMatrixAt(o.i, M);
    }
    this.blades.instanceMatrix.needsUpdate = true;
  }
  danger(m) {
    const P = this.pat; if (!P || m.team === this.team) return null; if (P.k === 'slam') { for (const o of P.L) { if (o.done) continue; const x = m.pos.x - o.x, z = m.pos.z - o.z, r = Math.hypot(x, z); if (r < BR + 1.6 && Math.abs(m.pos.y - o.y) < 5) return [x / (r || 1), z / (r || 1)]; } return null; }
    if (P.k === 'blades') { for (const o of this.bl) if ((o.st === 1 && o.lk) || o.st === 2) { const x = m.pos.x - o.at.x, z = m.pos.z - o.at.z, r = Math.hypot(x, z); if (r < 5) return [x / (r || 1), z / (r || 1)]; } return null; }
    return super.danger(m);
  }
  update(dt) {
    super.update(dt); const fx = this.B.fx; this.bladeStep(dt);
    this.drop = this.drop.filter(o => { o.t -= dt; const p = o.x.position; if (p.y > .9) { o.v.y -= 22 * dt; p.addScaledVector(o.v, dt); o.x.rotation.x += o.w * dt; o.x.rotation.z += o.w * .7 * dt; if (p.y <= .9) { p.y = .9; fx.dust(p.x, 0, p.z, 3); S.land(p); } } if (o.t <= 0) o.x.removeFromParent(); else if (Math.random() < dt * 4) fx.add(p.x, p.y + 1, p.z, 0, 3, 0, 1.6, .7, 2.4, .08, .07, .07, .4, 0, 0, 1); return o.t > 0; });
    for (const g of this.arms) if (!g.on && this.alive && Math.random() < dt * 9) { a.copy(g.o.S).applyMatrix4(this.torso.matrixWorld); fx.spark(a.x, a.y, a.z, UP, 3, 1); }
    if (this.alive) this.coreM.color.setScalar(this.hurt > 0 ? 1.6 : .85 + .15 * Math.sin(this.sway * 4));
  }
  pose(dt) {
    const f = this.fall, k = this.alive ? 0 : sm((f - .5) / 2), hop = Math.max(...this.legs.map(l => l.p.y)), P = this.pat, kd = Math.min(1, dt * 2.5); this.squat = (this.squat || 0) + ((this.stall > 0 ? 3.4 : 0) - (this.squat || 0)) * kd; this.sway += dt; this.spin += dt * (P?.k === 'blades' ? 1.6 : .18); for (const g of this.arms) g.kick = Math.max(0, (g.kick || 0) - dt * 2.5);
    this.hull.position.set(this.pos.x, HIPY - .35 - hop * .1 - this.squat - k * 7.4, this.pos.z); this.hull.rotation.set(k * .3, this.yaw, clamp((this.legs[0].p.y - this.legs[1].p.y) * .018, -.06, .06), 'YXZ');
    // 상체: 노리는 쪽으로 돌고, 내려칠 때 숙인다
    let aim = null, S1 = null; if (this.alive) { if (P?.k === 'slam') { S1 = P.L.find(o => o.t - P.t > -.3 && o.g.on); if (S1) aim = a.set(S1.x, 0, S1.z); } else if (P?.k === 'cross') { const q = P.R.find(r => r.g.on); if (q) { const j = clamp((P.t - CH) / SW, 0, 1) * SEG | 0; aim = a.set(q.L[j][0], 0, 0); } } else if (this.tgt?.alive) aim = a.copy(this.tgt.pos); }
    const ty = aim ? clamp(wrap(Math.atan2(-(aim.x - this.pos.x), -(aim.z - this.pos.z)) - this.yaw), -2.4, 2.4) : 0; this.turn += clamp(wrap(ty - this.turn), -(P ? 2 : .9) * dt, (P ? 2 : .9) * dt); const hit = S1 ? S1.t - P.t : 9, bow = this.stall > 0 ? .42 : hit < .22 ? .5 : hit < 1 ? -.14 : 0; this.bow += (bow - this.bow) * Math.min(1, dt * (hit < .3 ? 14 : 4));
    this.torso.rotation.set(-this.bow - k * .7, this.turn, Math.sin(this.sway * .8) * .012); this.torso.position.y = WY - HIPY; this.head.rotation.x = this.bow * .7; this.halo.rotation.z = this.spin; this.core.visible = this.alive; this.mat.color.setScalar(this.alive ? (this.hurt > 0 ? 1.3 : 1) : 1 - k * .65); this.hull.updateMatrixWorld(true); I.copy(this.torso.matrixWorld).invert();
    for (const g of this.arms) if (g.on) this.reach(g, dt, P);
    this.body.set(this.pos.x, this.hull.position.y + 2.6, this.pos.z);
    n.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); for (const l of this.legs) {
      l.hip.set(l.s * 1.7, 0, 0).applyMatrix4(this.hull.matrixWorld); a.copy(l.p); a.y += 1.2; u.subVectors(a, l.hip); const D = clamp(u.length(), 2, TH + SH - .05); u.normalize(); b.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); v.copy(b).addScaledVector(u, -b.dot(u)).normalize(); const x = (TH * TH - SH * SH + D * D) / (2 * D), y = Math.sqrt(Math.max(0, TH * TH - x * x)); l.knee.copy(l.hip).addScaledVector(u, x).addScaledVector(v, y);
      const set = (o, p, q) => { const Y = b.subVectors(p, q).normalize(), X = e.copy(n).addScaledVector(Y, -n.dot(Y)).normalize(), Z = c.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(p); o.matrix.copy(M); }; set(l.th, l.hip, l.knee); set(l.sh, l.knee, a); l.ft.position.copy(l.p); l.ft.rotation.set(-l.p.y * .08, this.yaw, 0, 'YXZ');
    }
    this.root.updateMatrixWorld(true); this.inv = (this.inv || new THREE.Matrix4()).copy(this.torso.matrixWorld).invert(); this.eye.copy(this.body); for (const g of this.arms) if (g.on) g.tip.set(0, g.o.tl, 0).applyMatrix4(g.to.matrixWorld);
  }
  // 팔 하나를 손 자리(H)와 손끝 방향(D)에 맞춰 굽힌다. 모두 상체 기준. I는 상체의 역행렬
  reach(g, dt, P) {
    const o = g.o, s = o.i % 2 ? -1 : 1, kind = o.i >> 1; h.copy(o.H); d.copy(o.D); let sp = 5; h.y += Math.sin(this.sway * 1.3 + o.i) * .25;
    if (!this.alive) { h.set(s * (4 + kind), -4, -3); d.set(0, -1, -.2); sp = 2; } else if (this.stall > 0) { h.set(s * (5.5 - kind * .4), -1.2 - kind, -3.4); d.set(s * .1, -.9, -.4); }
    else {
      if (kind === 1) { const t = P?.k === 'cross' ? P.R.find(q => q.g === g) : null; if (t) { const j = clamp((P.t - CH) / SW, 0, 1) * SEG | 0; a.set(t.L[j][0], .1, t.L[j][1]); } else if (this.tgt?.alive) this.B.center(this.tgt, a); else a.setScalar(NaN); if (a.x === a.x) { a.applyMatrix4(I).sub(h).normalize(); if (a.z < .3) d.copy(a); h.addScaledVector(d, -g.kick * 1.6); sp = 8; } }
      else if (kind === 2 && this.tgtG?.alive && this.tG < 1.6) { this.B.center(this.tgtG, a); a.applyMatrix4(I).sub(h).normalize(); if (a.z < .3) d.copy(a); sp = 8; }
      if (P?.k === 'slam') { const q = P.L.find(x => x.g === g), r = q ? q.t - P.t : 9; if (r < 1.1 && r > -.45) { a.set(q.x, 2, q.z).applyMatrix4(I); const L = Math.hypot(a.x, a.z) || 1; if (r > .2) { h.copy(o.S).add(v.set(s * 1.5, (o.l1 + o.l2) * .86, 1.5)); d.set(s * .1, .8, .6); sp = 6; } else { h.copy(o.S).add(v.set(a.x / L * .6, -.75, Math.min(-.5, a.z / L)).normalize().multiplyScalar((o.l1 + o.l2) * .96)); d.copy(v).normalize(); d.y -= .35; sp = 22; } } }
      else if (P?.k === 'blades' && kind === 0) { h.set(s * 7.5, 13.5, -1); d.set(s * .35, 1, 0); }
    }
    d.normalize(); const q = Math.min(1, dt * sp); g.H.lerp(h, q); g.D.lerp(d, q).normalize();
    u.subVectors(g.H, o.S); const D = clamp(u.length(), 1.5, o.l1 + o.l2 - .05); u.normalize(); v.copy(o.P).addScaledVector(u, -o.P.dot(u)).normalize(); const x = (o.l1 * o.l1 - o.l2 * o.l2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, o.l1 * o.l1 - x * x)); g.E.copy(o.S).addScaledVector(u, x).addScaledVector(v, y); a.copy(o.S).addScaledVector(u, D);
    const set = (m, p, Y) => { const Z = c.set(0, .3, 1).addScaledVector(Y, -c.dot(Y)).normalize(), X = e.crossVectors(Y, Z); m.matrix.makeBasis(X, Y, Z).setPosition(p); m.matrixWorldNeedsUpdate = true; }; set(g.up, o.S, b.subVectors(g.E, o.S).normalize()); set(g.fo, g.E, b.subVectors(a, g.E).normalize()); set(g.to, a, g.D);
  }
  dentParts() { return [this.hull, this.torso, this.head, ...this.legs.flatMap(l => [l.th, l.sh, l.ft]), ...this.arms.filter(g => g.on).flatMap(g => [g.up, g.fo, g.to])].map(o => [o, o.geometry]); }
  // 광선 판정: 가슴 동력로, 머리와 몸통, 팔, 다리 가운데 가장 가까운 곳
  ray(o, dir, max) {
    let t = max, part = null; const sph = (p, r, name) => { a.subVectors(o, p); const B = a.dot(dir), q = B * B - a.lengthSq() + r * r; if (q < 0) return; const k = Math.max(0, -B - Math.sqrt(q)); if (k < t && -B + Math.sqrt(q) > 0) { t = k; part = name; } };
    b.subVectors(this.body, o); const l = b.dot(dir); if (b.lengthSq() - l * l > 680) return null;
    c.copy(o).applyMatrix4(this.inv); d.copy(dir).transformDirection(this.inv); let t0 = 0, t1 = t; for (const [p, q, lo, hi] of [[c.x, d.x, -3.6, 3.6], [c.y, d.y, 1.6, 7.9], [c.z, d.z, -2.3, 2.2]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) t1 = -1; continue; } const x = (lo - p) / q, y = (hi - p) / q; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); } if (t1 > t0) { t = t0; part = 'body'; }
    const W = this.torso.matrixWorld; sph(v.set(0, 10, -.4).applyMatrix4(W), 1.8, 'body'); sph(v.copy(this.hull.position), 2, 'body'); sph(v.set(0, 4.3, -1.75).applyMatrix4(W), 1.45, 'core');
    for (const g of this.legs) for (let i = 0; i < 4; i++) { u.lerpVectors(g.hip, g.knee, i / 3.2); sph(u, 1.3, 'leg'); u.lerpVectors(g.knee, g.p, (i + .5) / 4); sph(u, 1.15, 'leg'); }
    for (const g of this.arms) if (g.on) { const m = 'arm' + g.o.i; u.setFromMatrixPosition(g.up.matrixWorld); v.setFromMatrixPosition(g.fo.matrixWorld); h.setFromMatrixPosition(g.to.matrixWorld); for (let i = 1; i < 5; i++) { sph(e.lerpVectors(u, v, i / 4), 1.15, m); sph(e.lerpVectors(v, h, i / 4), 1.15, m); } for (let i = 1; i < 5; i++) sph(e.lerpVectors(h, g.tip, i / 4), .8, m); }
    this.hitT = t; this.part = part; return part;
  }
  dist(p) { a.copy(p).applyMatrix4(this.inv); let r = Math.hypot(Math.max(0, Math.abs(a.x) - 3.6), Math.max(0, Math.abs(a.y - 4.2) - 4.4), Math.max(0, Math.abs(a.z) - 2.3)); for (const l of this.legs) for (const [x, y] of [[l.hip, l.knee], [l.knee, l.p]]) { u.subVectors(y, x); const k = clamp(b.subVectors(p, x).dot(u) / u.lengthSq(), 0, 1); r = Math.min(r, b.copy(x).addScaledVector(u, k).distanceTo(p) - 1.2); } return Math.max(0, r); }
}
const LINE = new THREE.Color(2.4, .2, .1);
