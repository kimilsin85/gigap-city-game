// 부서지는 맵: 나무와 가로등은 쓰러지고, 차는 찌그러지거나 터지고, 엄폐물은 조각난다.
// 맵 모양은 한 덩어리로 그리므로, 부서질 때 그 물건의 꼭짓점만 그 자리에서 움직인다. 그리기 횟수는 늘지 않는다
import * as THREE from 'three';
import { things, boxes, renav, forest, CUBE } from './world.js';
import * as S from './sound.js';

// hp 내구도, how 부서지는 모습, by 기체가 닿았을 때(1 걸어도, 2 부스터로), fx 터짐, cut 조각 크기(m)
const KIND = {
  tree: { hp: 45, how: 'fall', by: 1, leaf: 1 }, lamp: { hp: 30, how: 'fall', by: 1 }, forest: { hp: 150, how: 'fall', by: 2, leaf: 1 }, car: { hp: 70, how: 'car', by: 1 },
  barrier: { hp: 260, how: 'cut', by: 0, cut: 1.1 }, slab: { hp: 320, how: 'cut', by: 0, cut: 1.3 }, wall: { hp: 200, how: 'cut', by: 0, cut: 1.2 }, vend: { hp: 70, how: 'cut', by: 2, cut: .8 }, crate: { hp: 140, how: 'cut', by: 0, cut: 1.1 },
  bus: { hp: 420, how: 'cut', by: 0, cut: 1.7, fx: 1.3 }, rover: { hp: 380, how: 'cut', by: 0, cut: 1.4, fx: 1.2 }, drum: { hp: 20, how: 'cut', by: 1, cut: .6, fx: .7 }, box: { hp: 25, how: 'cut', by: 1, cut: .6 }, stall: { hp: 35, how: 'cut', by: 1, cut: .9 },
};
const rand = (x, y) => x + Math.random() * (y - x), V = () => new THREE.Vector3(), a = V(), b = V(), d = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);

export class Smash {
  constructor(B) { this.B = B; this.run = []; this.hitT = 0; this.dirty = false; this.n = 0; }
  // 판을 새로 시작할 때 모두 제자리로
  reset() {
    this.run.length = 0; this.n = 0; for (const t of things) {
      t.hp = KIND[t.kind].hp; if (!t.dead) continue; t.dead = false;
      if (t.tree) { t.tree.m.copy(t.m0); if (forest) forest.dirty = true; } else for (const r of t.rub ? [...t.parts, t.rub] : t.parts) if (r.p0) { r.pos.array.set(r.p0, r.i * 3); r.col.array.set(r.c0, r.i * 3); this.push(r); }
      for (const q of t.boxes) boxes.push(q); if (t.boxes.length) renav(t); this.B.dents.hide(t, false);
    } this.dirty = true;
  }
  push(r, color = true) { r.pos.addUpdateRange(r.i * 3, r.n * 3); r.pos.needsUpdate = true; if (color) { r.col.addUpdateRange(r.i * 3, r.n * 3); r.col.needsUpdate = true; } }
  // 총알 길에 걸린 것에 피해를 준다
  ray(o, dir, len, dmg) {
    for (const t of things) {
      if (t.dead) continue; let t0 = 0, t1 = len + .5; for (const k of ['x', 'y', 'z']) { const q = dir[k], lo = t.lo[k] - .15, hi = t.hi[k] + .15, p = o[k]; if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) { t1 = -1; break; } continue; } const u = (lo - p) / q, v = (hi - p) / q; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 > t1) break; }
      if (t0 > t1) continue; this.hurt(t, dmg, dir.x, dir.z); if (KIND[t.kind].leaf && Math.random() < .3) this.leaves(t, a.copy(o).addScaledVector(dir, (t0 + t1) / 2), 2);
    }
  }
  blast(p, r, dmg) { for (const t of things) { if (t.dead) continue; const x = Math.max(t.lo.x - p.x, 0, p.x - t.hi.x), y = Math.max(t.lo.y - p.y, 0, p.y - t.hi.y), z = Math.max(t.lo.z - p.z, 0, p.z - t.hi.z), q = Math.hypot(x, y, z); if (q < r) this.hurt(t, dmg * 2.4 * (1 - q / r * .5), t.c.x - p.x, t.c.z - p.z, 1.5); } }
  hurt(t, n, x, z, f = 1) { if ((t.hp -= n) <= 0) this.kill(t, x, z, f); }
  // 걷거나 부스터로 달려 부딪힌 것. 보스는 발밑의 모든 것을 짓밟는다
  touch(pos, r, vx, vz, boost, all) {
    const v = Math.hypot(vx, vz); if (v < 2.5 && !all) return; for (const t of things) { if (t.dead) continue; const k = KIND[t.kind].by; if (!all && (!k || (k === 2 && !(boost && v > 14)))) continue;
      const cx = Math.max(t.foot.x0, Math.min(pos.x, t.foot.x1)) - pos.x, cz = Math.max(t.foot.z0, Math.min(pos.z, t.foot.z1)) - pos.z, R = r + (k === 2 ? .5 : 0); if (cx * cx + cz * cz > R * R || pos.y > t.hi.y || pos.y < t.lo.y - 2) continue;
      this.kill(t, vx || cx, vz || cz, all ? 1.3 : .8, 1); }
  }
  kill(t, x, z, f, crush) {
    const K = KIND[t.kind], B = this.B, l0 = Math.hypot(x, z), l = l0 > .01 ? l0 : 1, y0 = t.lo.y; if (l0 > .01) { x /= l; z /= l; } else { x = Math.sin(t.c.x * 9); z = Math.cos(t.c.x * 9); } t.dead = true; this.n++; if (t.boxes.length) { for (const q of t.boxes) { const i = boxes.indexOf(q); if (i >= 0) boxes.splice(i, 1); } renav(t); } B.dents.hide(t, true);
    const near = B.me ? t.c.distanceTo(B.me.pos) : 99; if (near < 95) { const big = Math.max(t.hi.x - t.lo.x, t.hi.z - t.lo.z); if (!crush && (K.fx || K.how === 'car')) { B.fx.boom(t.c.x, t.lo.y + 1, t.c.z, K.fx || .9); S.play('g-boom', t.c, .8, .9, .05); } else if (K.how === 'fall') S.play('hit-h', t.c, .5, t.tree ? .5 : .7, .06); else if (K.how === 'car') S.crash(t.c, .5); else { S.play('g-boom', t.c, .55, 1.25, .05); S.play('hit-h', t.c, .5, .8, .05); } for (let i = 0; i < (K.how === 'cut' ? 2 : 1); i++) B.fx.dust(t.c.x + rand(-1, 1) * big * .3, y0, t.c.z + rand(-1, 1) * big * .3, K.how === 'cut' ? 1.6 : 1); }
    if (K.leaf) this.leaves(t, a.set(t.c.x, t.lo.y + (t.hi.y - t.lo.y) * .75, t.c.z), 12);
    const e = { t, how: K.how === 'car' && crush ? 'crush' : K.how, age: 0, x, z, w: .25 * f + .15, th: 0, h: Math.max(2, t.hi.y - t.lo.y) };
    if (!t.tree) for (const r of t.parts) { if (!r.p0) { r.p0 = r.pos.array.slice(r.i * 3, (r.i + r.n) * 3); r.c0 = r.col.array.slice(r.i * 3, (r.i + r.n) * 3); } }
    if (e.how === 'car') { e.v = 6.5 * f; e.y = 0; e.r = rand(-2.2, 2.2); this.burn(t.parts, .38); } else if (e.how === 'crush') e.s = 1;
    if (e.how === 'cut') { // 원래 모습은 감추고 미리 넣어 둔 조각을 그 자리에서 흩뿌린다
      for (const r of t.parts) { for (let i = r.i; i < r.i + r.n; i++) r.pos.array.set([t.c.x, -60, t.c.z], i * 3); this.push(r, false); }
      const R = t.rub, W = t.hi.x - t.lo.x, H = t.hi.y - t.lo.y, D = t.hi.z - t.lo.z; if (!R.p0) { R.p0 = R.pos.array.slice(R.i * 3, (R.i + R.n) * 3); R.c0 = R.col.array.slice(R.i * 3, (R.i + R.n) * 3); } e.C = [];
      for (let k = 0; k < R.n / 36; k++) { const u = rand(-.5, .5), w = rand(-.5, .5), h = Math.random(), s = K.cut * rand(.5, 1) * .5; e.C.push({ p: V().set(t.c.x + u * W * .8, y0 + .2 + h * H * .85, t.c.z + w * D * .8), s: V().set(s, s * rand(.25, .7), s * rand(.5, 1)), v: V().set(x * rand(.5, 3.6) * f + u * W * 1.2 + rand(-1.5, 1.5), rand(1, 6) * f + (K.fx ? 3 : 0), z * rand(.5, 3.6) * f + w * D * 1.2 + rand(-1.5, 1.5)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-1, 1), rand(0, 6), rand(-1, 1))), ax: V().set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), w: rand(3, 9), yaw: rand(0, 6), tilt: rand(-.16, .16), sk: [rand(.6, 1), rand(.6, 1), rand(.6, 1)] }); }
      if (K.fx && !crush) this.burn([R], .4);
    }
    this.run.push(e);
  }
  burn(L, k) { for (const r of L) { const A = r.col.array; for (let i = r.i * 3; i < (r.i + r.n) * 3; i++) A[i] *= k; r.col.addUpdateRange(r.i * 3, r.n * 3); r.col.needsUpdate = true; } }
  leaves(t, p, n) { const q = t.leaf || LEAF; for (let i = 0; i < n; i++) this.B.fx.add(p.x + rand(-1.6, 1.6), p.y + rand(-1.2, 1.2), p.z + rand(-1.6, 1.6), rand(-3, 3), rand(0, 3), rand(-3, 3), rand(.8, 1.7), .16, .1, q.r, q.g, q.b, 1, 0, 0, 3); }
  update(dt) {
    const B = this.B; if (!things.length) return; if (B.over === false) { for (const m of B.mechs) if (m.alive) this.touch(m.pos, m.cls.r * .85, m.vel.x, m.vel.z, m.boosting || m.dT > 0); const X = B.boss; if (X?.alive && (this.hitT -= dt) <= 0) { this.hitT = .15; const o = this.bp ||= X.pos.clone(); this.touch(X.pos, 5.5, X.pos.x - o.x, X.pos.z - o.z, 1, 1); o.copy(X.pos); } }
    if (!this.run.length) return; this.dirty = true; const g = 22 * (B.fx.gm || 1); this.run = this.run.filter(e => { e.age += dt; return this[e.how](e, dt, g); });
  }
  fall(e, dt, g) {
    const t = e.t, end = 1.47; e.w += g * .95 / e.h * Math.sin(Math.max(.12, e.th)) * dt; e.th += e.w * dt; let go = true; if (e.th > end) { e.th = end; if (e.w > .7 && !e.b) { e.w *= -.16; e.b = 1; } else if (e.w > 0) go = false; if (e.b && !e.s) { e.s = 1; const x = t.c.x + e.x * e.h * .6, z = t.c.z + e.z * e.h * .6; this.B.fx.dust(x, t.lo.y, z, 1.5); if (t.leaf || t.tree) this.leaves(t, b.set(x, t.lo.y + 1, z), 10); S.play('st-l', t.c, .5, .8, .05); } }
    Q.setFromAxisAngle(a.set(e.z, 0, -e.x), e.th); const px = (t.foot.x0 + t.foot.x1) / 2, pz = (t.foot.z0 + t.foot.z1) / 2;
    if (t.tree) { M.makeRotationFromQuaternion(Q).setPosition(px, t.lo.y + .1, pz); t.tree.m.copy(t.m0); t.tree.m.elements[12] -= px; t.tree.m.elements[13] -= t.lo.y; t.tree.m.elements[14] -= pz; t.tree.m.premultiply(M); if (forest) forest.dirty = true; return go; }
    this.move(t, (p, i) => { p.x -= px; p.y -= t.lo.y; p.z -= pz; p.applyQuaternion(Q); p.x += px; p.y = Math.max(t.lo.y + .03 + (i % 5) * .01, p.y + t.lo.y + .12 * Math.sin(e.th)); p.z += pz; }); return go;
  }
  crush(e, dt) { const t = e.t, k = Math.min(1, e.age / .13), y = 1 - .66 * k, w = 1 + .13 * k; this.move(t, (p, i) => { p.y = t.lo.y + (p.y - t.lo.y) * (y + ((i / 3 | 0) % 7) * .012 * k); p.x = t.c.x + (p.x - t.c.x) * w; p.z = t.c.z + (p.z - t.c.z) * w; }); return k < 1; }
  car(e, dt, g) { const t = e.t; e.v -= g * dt; e.y += e.v * dt; let go = true; if (e.y < 0) { e.y = 0; go = false; } else e.th += e.r * dt; if (go && Math.random() < dt * 20) this.B.fx.fire(t.c.x, t.lo.y + e.y + 1, t.c.z, 0, 1, 0, .5, .8, 1.4, .9, .85, 1, .7, -2); Q.setFromAxisAngle(a.set(e.z, 0, -e.x), go ? e.th : 0); const s = go ? 1 : .72; this.move(t, p => { p.sub(b.copy(t.c)); p.y *= s; p.applyQuaternion(Q); p.add(b); p.y += e.y - (1 - s) * (t.c.y - t.lo.y); }); return go; }
  cut(e, dt, g) {
    let on = 0, k = 0; const t = e.t, R = t.rub, A = R.pos.array, N = R.nor.array, y0 = t.lo.y; for (const c of e.C) {
      const o = (R.i + k++ * 36) * 3; if (c.rest) continue; on++; c.v.y -= g * dt; c.p.addScaledVector(c.v, dt); c.q.premultiply(Q2.setFromAxisAngle(c.ax, c.w * dt)); const f = y0 + c.s.y * .9;
      if (c.p.y < f && c.v.y < 0) { c.p.y = f; if (c.v.y < -5 && !c.b) { c.b = 1; c.v.y *= -.25; c.v.x *= .5; c.v.z *= .5; c.w *= .5; } else { c.rest = true; c.q.setFromEuler(new THREE.Euler(c.tilt, c.yaw, c.tilt * .7)); } }
      for (let i = 0; i < 36; i++) { const j = i * 3, x = CUBE.p[j], y = CUBE.p[j + 1], z = CUBE.p[j + 2], m = y > 0 ? 1 : 0; a.set(x * c.s.x * (m && x > 0 ? c.sk[0] : 1), y * c.s.y * (x * z > 0 ? c.sk[1] : 1), z * c.s.z * (m && z < 0 ? c.sk[2] : 1)).applyQuaternion(c.q).add(c.p); A[o + j] = a.x; A[o + j + 1] = Math.max(y0 + .02, a.y); A[o + j + 2] = a.z; a.set(CUBE.n[j], CUBE.n[j + 1], CUBE.n[j + 2]).applyQuaternion(c.q); N[o + j] = a.x; N[o + j + 1] = a.y; N[o + j + 2] = a.z; }
    } this.push(R, false); R.nor.addUpdateRange(R.i * 3, R.n * 3); R.nor.needsUpdate = true; return on > 0;
  }
  move(t, f) { for (const r of t.parts) { const A = r.pos.array, P = r.p0; for (let i = 0; i < r.n; i++) { const o = i * 3, w = (r.i + i) * 3; d.set(P[o], P[o + 1], P[o + 2]); f(d, i); A[w] = d.x; A[w + 1] = d.y; A[w + 2] = d.z; } this.push(r, false); } }
}
const LEAF = new THREE.Color('#8f9a4a');
