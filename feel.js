// 1인칭 손맛: 반동, 총구 불꽃, 탄피, 재장전 동작, 명중 멈칫, 피격 충격
import * as THREE from 'three';
import { MUZZLE } from './mechs.js';
import { JAG, noise } from './fx.js';
import * as S from './sound.js';

const rand = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// 용수철: push로 때리면 튀었다가 제자리로 돌아온다
class Spring { constructor(k, z = .8) { this.x = this.v = 0; this.k = k; this.c = 2 * Math.sqrt(k) * z; } push(v) { this.v += v; } step(h) { this.v += (-this.k * this.x - this.c * this.v) * h; this.x += this.v * h; } }
const KICK = { // 총마다: 화면 들림, 좌우, 기울기, 총 밀림, 총 들림, 불꽃 크기, 화면 뒤로 밀림
  gun: [.2, .14, .16, 1.6, 2.4, .68, 0], siege: [.1, .13, .2, 1.4, 1.5, .85, 0], cannon: [2.3, .5, 1.1, 8.5, 9, 1.6, 9], rail: [2.7, .4, .8, 9, 7, 1.55, 7], laser: [1.9, .35, .7, 7.5, 6, 1.5, 6], flame: [.025, .06, .05, .12, .1, 0, 0], rocket: [.35, .3, .7, 0, 0, 0, 1.6], missile: [.25, .25, .5, 0, 0, 0, 1.2],
};
const HEAVY = { falcon: .65, bear: 1.45, heron: .7, rhino: 1, otter: .85, turtle: 1.4, proxy: 1.1 };
const RELOAD = { gun: [.16, .5, .82], cannon: [.2, .56, .84], rail: [.18, .55, .86], laser: [.18, .54, .84], flame: [.16, .52, .84] }; // 빼기, 끼우기, 마무리 시점

export class Feel {
  constructor(vm, scene, armR, armL, cockpit, mat, el) {
    Object.assign(this, { armR, armL, cockpit, el, on: true, amount: 1 }); const P = this.sp = { p: new Spring(230), y: new Spring(230), r: new Spring(200, .55), z: new Spring(260, .7), g: new Spring(240, .6), b: new Spring(190, .8), hx: new Spring(150, .4), hy: new Spring(150, .4), l: new Spring(220, .6), d: new Spring(150, .62), n: new Spring(170, .7) }; this.springs = Object.values(P);
    // 총구 불꽃: 앞에서 본 별 모양 하나와 길게 뻗는 불길 둘
    const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true, uniforms: { n: { value: noise() }, sd: { value: 0 }, tm: { value: 0 }, bl: { value: 0 } }, vertexShader: 'varying vec2 w;void main(){w=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D n;uniform float sd,tm,bl;varying vec2 w;void main(){float ht=.72,al=.95;${JAG}
      if(bl>.5)o=o.bgr;gl_FragColor=vec4(o,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*k,1.);}` }), hm = new THREE.MeshBasicMaterial({ map: halo(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), jm = new THREE.MeshBasicMaterial({ map: jet(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.flash = new THREE.Group(); this.star = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fm); const jg = new THREE.PlaneGeometry(.55, 1.7).translate(0, .8, 0).rotateX(-Math.PI / 2); this.jet = [0, Math.PI / 2].map(a => { const m = new THREE.Mesh(jg, jm); m.rotation.z = a; return m; }); this.halo = new THREE.Mesh(this.star.geometry, hm); this.flash.add(this.halo, this.star, ...this.jet); this.flash.visible = false; vm.add(this.flash); this.fT = 0;
    this.light = new THREE.PointLight('#ffb35c', 0, 5, 1.4); vm.add(this.light); this.lT = 0;
    // 탄피와 불똥
    const pool = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.count = 0; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); vm.add(o); o.list = []; o.cap = n; return o; };
    this.brass = pool(new THREE.CylinderGeometry(.011, .012, .062, 7), new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: .85, roughness: .32 }), 36);
    this.spark = pool(new THREE.CylinderGeometry(.0016, .0004, .05, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff9a34', transparent: true, opacity: .85, depthWrite: false, toneMapped: false }), 60);
    // 갈아 끼우는 탄창: 총마다 모양이 다르다
    const M = (g, c, e) => new THREE.Mesh(g, e ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, metalness: .6, roughness: .45 })), G = (...a) => { const g = new THREE.Group(); g.add(...a); g.visible = false; vm.add(g); return g; }, at = (m, x, y, z) => (m.position.set(x, y, z), m);
    this.mags = {
      gun: G(M(new THREE.BoxGeometry(.13, .22, .2), '#3f464c'), at(M(new THREE.BoxGeometry(.134, .03, .204), '#e0a63a'), 0, .06, 0), at(M(new THREE.CylinderGeometry(.012, .012, .1, 7).rotateZ(Math.PI / 2), '#d9a441'), 0, .118, -.05), at(M(new THREE.CylinderGeometry(.012, .012, .1, 7).rotateZ(Math.PI / 2), '#d9a441'), 0, .118, .02)),
      cannon: G(M(new THREE.CylinderGeometry(.062, .066, .34, 14).rotateX(Math.PI / 2), '#c9973c'), at(M(new THREE.ConeGeometry(.06, .17, 14).rotateX(-Math.PI / 2), '#5b646b'), 0, 0, -.255), at(M(new THREE.CylinderGeometry(.069, .069, .03, 14).rotateX(Math.PI / 2), '#b8402a'), 0, 0, -.1)),
      rail: G(M(new THREE.BoxGeometry(.13, .15, .26), '#4a5259'), at(M(new THREE.BoxGeometry(.136, .05, .2), new THREE.Color(.6, 2.6, 4.5), 1), 0, .02, 0)),
      laser: G(M(new THREE.CylinderGeometry(.085, .085, .28, 14).rotateX(Math.PI / 2), '#3f464c'), at(M(new THREE.CylinderGeometry(.089, .089, .1, 14).rotateX(Math.PI / 2), new THREE.Color(.5, 2.2, 5), 1), 0, 0, 0), at(M(new THREE.CylinderGeometry(.045, .045, .06, 10).rotateX(Math.PI / 2), '#d9a441'), 0, 0, -.16)),
      flame: G(M(new THREE.CylinderGeometry(.085, .085, .3, 14).rotateX(Math.PI / 2), '#a5442a'), at(M(new THREE.CylinderGeometry(.088, .088, .04, 14).rotateX(Math.PI / 2), '#e0c23a'), 0, 0, .05), at(M(new THREE.CylinderGeometry(.03, .03, .08, 9).rotateX(Math.PI / 2), '#9aa3aa'), 0, 0, -.18)),
    };
    // 급탄 장치: 아래에서 올라와 새 탄창을 밀어 넣고 내려간다. 표시등은 빨강에서 초록으로 바뀐다
    const dk = '#33383d', st = '#9aa3a9'; this.lamp = M(new THREE.BoxGeometry(.05, .022, .012), new THREE.Color(5, .5, .2), 1);
    this.feeder = G(at(M(new THREE.BoxGeometry(.2, .045, .3), dk), 0, -.16, 0), at(M(new THREE.BoxGeometry(.204, .02, .06), '#c79a3a'), 0, -.16, .12), at(M(new THREE.BoxGeometry(.022, .15, .2), st), -.1, -.09, 0), at(M(new THREE.BoxGeometry(.022, .15, .2), st), .1, -.09, 0), at(M(new THREE.CylinderGeometry(.038, .038, .5, 12), st), 0, -.42, .02), at(M(new THREE.CylinderGeometry(.06, .06, .4, 12), dk), 0, -.6, .02), at(M(new THREE.CylinderGeometry(.013, .013, .5, 7), '#b8402a'), .075, -.42, .05), at(this.lamp, -.05, -.16, .153));
    this.puff = pool(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: star(), color: '#b9c2c6', transparent: true, opacity: .2, depthWrite: false }), 24);
    this.world = {}; for (const k in this.mags) scene.add(this.world[k] = this.mags[k].clone()); scene.add(this.wfeed = this.feeder.clone()); // 뒤 시점에서 기체 팔에 붙는 급탄 장치
    this.arcs = Array.from({ length: 5 }, () => { const d = document.createElement('div'); d.className = 'arc'; d.innerHTML = '<i></i>'; el.arcs.append(d); return { d, t: 0, x: 0, z: 0 }; }); this.arcI = 0;
    this.cracks = Array.from({ length: 3 }, () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-100 -100 200 200'); s.style.opacity = 0; el.cracks.append(s); return { s, t: 0 }; }); this.crI = 0;
    this.clear();
  }
  clear() { this.el.ring.style.opacity = 0; for (const s of this.springs) s.x = s.v = 0; this.stop = 0; this.rt = -1; this.white = this.blood = 0; this.brass.list.length = this.spark.list.length = 0; for (const a of this.arcs) a.t = 0; for (const c of this.cracks) c.t = 0; this.heat = 0; for (const k in this.mags) this.mags[k].visible = false; this.feeder.visible = false; this.hideWorld(); }
  hideWorld() { for (const k in this.world) this.world[k].visible = false; this.wfeed.visible = false; }
  buzz(ms) { const t = performance.now(); if (this.touch && this.amount > 0 && t - (this.bz || 0) > 110) { this.bz = t; navigator.vibrate?.(ms); } }
  // 큰 한 방을 맞히거나 격파하면 아주 잠깐 시간이 늦어진다
  time(dt) { if (this.stop <= 0) return dt; this.stop -= dt; return dt * .12; }

  fire(m, kind) {
    const s = this.sp, id = m.cls.id, K = KICK[m.siege ? 'siege' : kind]; if (!K) return; const a = this.amount * (this.tp ? .65 : 1) * (kind === 'laser' ? .3 + m.pow * .7 : 1), blue = kind === 'rail' || kind === 'laser', side = m.alt || (kind === 'missile' && id === 'falcon') ? -1 : 1; if (this.tp && K[0] > .15) m.jolt = Math.min(.9, (m.jolt || 0) + (K[0] > 1 ? .85 : .09)); this.side = side;
    s.p.push(K[0] * a); s.y.push(rand(-1, 1) * K[1] * a); s.r.push(rand(.4, 1) * (Math.random() < .5 ? -1 : 1) * K[2] * a); s.b.push(K[6] * a * .1);
    if (side > 0) { s.z.push(K[3]); s.g.push(K[4]); } else s.l.push(K[3]); if (id === 'falcon' && kind === 'gun') { side > 0 ? s.l.push(K[3]) : (s.z.push(K[3]), s.g.push(K[4])); this.eject(-side, 1); }
    this.heat = Math.min(1, this.heat + (kind === 'gun' ? .05 : .4)); if (kind !== 'gun') S.shotBody(kind); /* 기관총은 녹음만 쓴다 */ if (K[0] > 1) this.buzz(35); else if (kind !== 'flame') this.buzz(8);
    if (K[5]) { this.fT = this.fM = K[5] > 1.5 ? .085 : .045; this.fS = K[5] * rand(.8, 1.2) * .42; this.flash.rotation.z = rand(0, 6); this.fSide = side; const c = blue ? [1.2, 3, 6] : [3, 1.4, .42]; const u = this.star.material.uniforms; u.sd.value = Math.random(); u.bl.value = blue ? 1 : 0; this.halo.material.color.setRGB(...(blue ? [.07, .2, .46] : [.5, .22, .05])); this.jet[0].material.color.setRGB(...c); this.light.color.set(blue ? '#7fd0ff' : '#ffb35c'); this.lP = K[5] * 5; }
    else if (kind === 'flame') { this.light.color.set('#ff8a3c'); this.lP = rand(3, 6); this.fSide = 1; this.lT = .08; }
    if (kind === 'gun') this.eject(side, id === 'turtle' ? 1.25 : 1); else if (kind === 'cannon') setTimeout(() => { this.eject(1, 3.4); S.mech('clack', .5); }, 170);
  }
  eject(side, size) { const w = this.w || .8; if (this.brass.list.length >= this.brass.cap) this.brass.list.shift(); this.brass.list.push({ p: new THREE.Vector3(side * (w * .46 + .13), -.27, -.72), v: new THREE.Vector3(side * rand(.7, 1.3), rand(1.1, 1.7), rand(.1, .5)).multiplyScalar(size > 2 ? .7 : 1), r: new THREE.Euler(rand(0, 6), 0, rand(0, 6)), w: rand(12, 26), t: 1, s: size }); }
  // 맞혔을 때
  hit(amt, crit, m, big) {
    if (big) this.stop = Math.max(this.stop, .05); this.pop = Math.min(1.8, .75 + amt / 45 + (crit ? .35 : 0)); if (!(m?.drone && m.hp <= 0)) S.hitConfirm(crit, amt);
  }
  kill(m) { this.stop = m.boss ? .5 : .12; this.killT = .55; if (!m.drone) S.killSound(); this.buzz(50); this.sp.p.push(.35 * this.amount); }
  // 들이받기. 내가 박으면 멈칫하며 앞으로 쏠리고, 내가 받히면 화면이 크게 꺾인다
  ram(mine, r) { const s = this.sp, a = this.amount * (this.tp ? .8 : 1); this.stop = Math.max(this.stop, .1); this.buzz(70); s.r.push((mine ? rand(-1, 1) * 1.4 : -r * 6) * a); s.p.push((mine ? -1.8 : 2.6) * a); s.b.push((mine ? -5 : 6) * a); s.hy.push(-3.2 * a); s.d.push(-5 * a); s.z.push(7); s.l.push(7); this.white = Math.max(this.white, mine ? .1 : .3); if (mine) { this.pop = 1.8; this.sp.g.push(4); } }
  // 기체 무게: 걸음마다 조종석이 내려앉고, 착지하면 화면이 눌린다
  step(m) { const w = HEAVY[m.cls.id] * (m.boosting ? .4 : 1), a = this.amount * (this.tp ? .5 : 1); this.foot = -(this.foot || 1); this.sp.d.push(-2.3 * w * a); this.sp.r.push(this.foot * .22 * w * a); this.sp.n.push(.1 * w * a); this.sp.hy.push(-.45 * w * a); this.sp.z.push(.5 * w); this.sp.l.push(.5 * w); S.stomp(w); if (w > 1) this.buzz(8); }
  land(v, m) { const w = HEAVY[m.cls.id], k = clamp(-v / 16, .3, 1.5), a = this.amount * (this.tp ? .6 : 1); this.sp.d.push(-11 * k * Math.sqrt(w) * a); this.sp.n.push(-1.5 * k * a); this.sp.hy.push(-3 * k * a); this.sp.g.push(-3.2 * k); this.sp.l.push(1.5 * k); S.stomp(1.3 + k * w); this.buzz(20 + k * 30); }
  boost(m, r) { const a = this.amount; if (r !== undefined) { this.sp.r.push(-r * 2.4 * a); this.sp.hx.push(-r * 2 * a); this.sp.b.push((1 - Math.abs(r)) * 3 * a); this.buzz(30); } this.sp.b.push(2.6 * a); this.sp.n.push(.5 * a); this.sp.z.push(2.4); this.sp.l.push(2.4); this.sp.hy.push(-.7 * a); }
  // 맞았을 때. r은 오른쪽이 +, f는 앞이 +
  hurt(amt, r, f, by) {
    const k = clamp(amt / 38, .16, 1.25), a = this.amount, s = this.sp; s.p.push((f * 1.5 + rand(-.3, .3)) * k * a); s.y.push(r * 1.3 * k * a); s.r.push(-(r || rand(-1, 1) * .4) * 2.6 * k * a); s.hx.push(-r * 1.5 * k * a); s.hy.push(rand(.4, 1) * -1.3 * k * a); s.z.push(f * 2.5 * k * a); s.l.push(f * 2.5 * k * a);
    this.white = Math.min(.55, Math.max(this.white, k * .38)); this.blood = Math.min(1, this.blood + k * .5); S.impact(k, r); this.buzz(20 + k * 50);
    let A = this.arcs.find(q => q.t > 0 && q.by === by); if (!A) A = this.arcs[this.arcI++ % this.arcs.length]; A.by = by; A.x = by.pos.x; A.z = by.pos.z; A.t = 1.3; A.k = clamp(k * 1.3, .55, 1);
    const n = Math.round(3 + k * 12), w = this.w || .8; for (let i = 0; i < n && this.spark.list.length < this.spark.cap; i++) this.spark.list.push({ p: new THREE.Vector3(r * w * .75 + rand(-.12, .12), rand(-.25, .32), -1 + rand(-.1, .1)), v: new THREE.Vector3(-r * rand(.3, 1.8) + rand(-.8, .8), rand(-.2, 1.5), rand(-.4, .8)), t: rand(.2, .55) });
    if (amt > 26 && !this.tp) { const c = this.cracks[this.crI++ % 3]; c.t = 5; c.s.innerHTML = crack(); c.s.style.left = clamp(50 + (Math.abs(r) > .1 ? Math.sign(r) : Math.random() < .5 ? -1 : 1) * Math.max(24, Math.abs(r) * 38) + rand(-6, 6), 6, 94) + '%'; c.s.style.top = clamp(42 - f * 14 + rand(-24, 20), 10, 80) + '%'; c.s.style.width = 26 + k * 16 + 'vmin'; }
  }

  // 매 화면: 카메라에 더할 값을 돌려준다
  update(dt, m, w, scale) {
    this.w = w; let h = Math.min(dt, .1); while (h > 1e-5) { const q = Math.min(h, 1 / 120); for (const s of this.springs) s.step(q); h -= q; }
    const s = this.sp, id = m.cls.id, G = m.siege ? m.cls.siege : m.cls.main, { armR, armL } = this;
    armR.position.z += clamp(s.z.x, -.12, .3); armR.rotation.x += clamp(s.g.x, -.1, .34); armR.position.y += s.g.x * .06; armL.position.z += clamp(s.l.x, -.12, .3); armL.rotation.x += s.l.x * .5;
    this.cockpit.position.x += s.hx.x * .5; this.cockpit.position.y += s.hy.x * .5; this.cockpit.rotation.z += s.hx.x * .25; armR.position.x += s.hx.x * .8; armL.position.x += s.hx.x * .8; armR.position.y += s.hy.x * .7; armL.position.y += s.hy.x * .7;
    this.reload(m, G, scale, dt);
    // 불꽃
    this.fT -= dt; this.lT -= dt; const on = this.fT > 0; this.flash.visible = on; if (on || this.lT > 0) {
      const arm = this.fSide < 0 ? armL : armR, z = MUZZLE[id]; arm.updateMatrixWorld(); this.flash.position.set(z[0] * this.fSide, z[1], z[2] - .25).applyMatrix4(arm.matrixWorld); this.light.position.copy(this.flash.position); this.light.position.y += .12;
      if (on) { const k = this.fS * (.6 + .4 * this.fT / this.fM); this.star.scale.setScalar(k * 1.3); this.star.material.uniforms.tm.value = 1 - this.fT / this.fM; this.halo.scale.setScalar(k * 3.4); this.star.quaternion.identity(); for (const j of this.jet) j.scale.set(k * .8, k * .8, k); }
    }
    this.light.intensity = on ? this.lP * this.fT / this.fM : this.lT > 0 ? this.lP : 0;
    this.fly(this.brass, dt, 5.5); this.fly(this.spark, dt, 4); this.fly(this.puff, dt, -.4);
    // 화면 표시
    this.white = Math.max(0, this.white - dt * 5); this.blood = Math.max(0, this.blood - dt * 1.7); this.pop = Math.max(0, (this.pop || 0) - dt * 6); this.killT = Math.max(0, (this.killT || 0) - dt);
    const E = this.el; E.white.style.opacity = this.white; E.hitm.style.transform = `scale(${1 + this.pop * .75 + (this.killT > 0 ? .5 : 0)})`; E.hitm.classList.toggle('kill', this.killT > 0); if (this.killT > 0) E.hitm.style.opacity = Math.min(1, this.killT * 3);
    for (const A of this.arcs) { if (A.t <= 0) { if (A.on) { A.on = 0; A.d.style.opacity = 0; } continue; } A.on = 1; A.t -= dt; const x = A.x - m.pos.x, z = A.z - m.pos.z; A.d.style.opacity = Math.min(1, A.t * 1.6) * A.k; A.d.style.transform = `rotate(${Math.atan2(x * Math.cos(m.yaw) - z * Math.sin(m.yaw), -x * Math.sin(m.yaw) - z * Math.cos(m.yaw))}rad)`; }
    for (const c of this.cracks) if (c.t > 0) { c.t -= dt; c.s.style.opacity = clamp(c.t, 0, 1) * .85; } else if (c.t !== -1) { c.t = -1; c.s.style.opacity = 0; }
    return { dip: clamp(s.d.x, -.9, .3), p: s.p.x + s.n.x, y: s.y.x, r: s.r.x, back: s.b.x };
  }
  fly(o, dt, g) {
    o.list = o.list.filter(q => (q.t -= dt) > 0 && q.p.y > -1.2); let n = 0;
    for (const q of o.list) { q.v.y -= g * dt; q.p.addScaledVector(q.v, dt); if (q.grow) { q.s += q.grow * dt; _q.identity(); } else if (q.r) { q.r.x += q.w * dt; q.r.z += q.w * .6 * dt; _q.setFromEuler(q.r); } else _q.setFromUnitVectors(_z, _v.copy(q.v).normalize()); o.setMatrixAt(n++, _m.compose(q.p, _q, _s.setScalar(q.s || 1))); }
    o.count = n; o.visible = n > 0; if (n) o.instanceMatrix.needsUpdate = true;
  }
  reload(m, G, sc, dt) {
    const E = this.el.ring, kind = G.kind, R = RELOAD[kind] || RELOAD.gun, { armR, armL } = this, mag = this.mags[kind]; for (const k in this.mags) if (this.mags[k] !== mag) this.mags[k].visible = false;
    if (m.reT <= 0 || !m.alive) { if (this.rt >= 0) { this.rt = -1; E.style.opacity = 0; mag.visible = this.feeder.visible = false; this.hideWorld(); if (m.alive) { this.sp.z.push(2.6); this.sp.g.push(-1.6); } } return; }
    const t = 1 - m.reT / G.reload, was = this.rt, T = G.reload; this.rt = t; E.style.opacity = 1; E.style.setProperty('--t', t.toFixed(3));
    const step = (k, f) => { if (was < k && t >= k) f(); }, big = id0(m) ? 1.05 : .86, seat = _v.set(this.w * .46 - (id0(m) ? .1 : .085), -.27, -.76);
    const steam = (n, x, y, z) => { for (let i = 0; i < n; i++) this.puff.list.push({ p: new THREE.Vector3(x + rand(-.05, .05), y, z), v: new THREE.Vector3(rand(-.5, .1), rand(.1, .5), rand(-.2, .2)), t: rand(.3, .6), s: .1, grow: .5 }); };
    // 잠금 풀림 → 빈 탄창 사출 → 급탄 장치가 올라와 결합 → 노리쇠 왕복
    step(.03, () => { S.mech('unlock'); this.sp.g.push(1.2); }); step(R[0], () => { S.mech('eject'); this.sp.z.push(-2.2); this.sp.g.push(2.2); this.sp.hy.push(.5 * this.amount); steam(6, seat.x, seat.y, seat.z); });
    step(R[0] + .1, () => S.servo((R[1] - R[0] - .1) * T, 1)); step(R[1], () => { S.mech('lock'); this.sp.g.push(3.6); this.sp.z.push(1.6); this.sp.p.push(.28 * this.amount); this.sp.hy.push(-.9 * this.amount); this.buzz(18); steam(4, seat.x - .06, seat.y - .05, seat.z + .1); for (let i = 0; i < 9; i++) this.spark.list.push({ p: seat.clone(), v: new THREE.Vector3(rand(-1.4, .3), rand(-.2, 1.2), rand(-.2, .8)), t: rand(.15, .35) }); });
    step(R[1] + .08, () => S.servo(.16 * T, -1)); step(R[2] - .07, () => { S.mech('bolt', .8); this.sp.z.push(5.5); this.sp.r.push(.3 * this.amount); }); step(R[2] + .02, () => { S.mech('bolt', .7, 1.25); this.sp.z.push(-4); }); step(.95, () => S.mech('ready', 1));
    const up = sm(0, .12, t) * (1 - sm(.88, 1, t)), hum = t > R[0] + .1 && t < R[1] ? Math.sin(t * T * 95) * .0016 : 0; // 모터가 도는 동안 잔떨림
    armR.position.x += up * this.w * .03; armR.position.y += up * .15 + hum; armR.position.z += up * .05; armR.rotation.z += up * -.2; armR.rotation.x += up * .07 + hum;
    mag.visible = t > R[0] && t < R[1] + .05; mag.scale.setScalar(big); const f = this.feeder, rise = sm(R[0] + .1, R[1] - .08, t), jab = sm(R[1] - .07, R[1], t), down = sm(R[1] + .08, R[1] + .24, t);
    if (t < R[0] + .1) { const q = clamp((t - R[0]) / .1, 0, 1); mag.position.copy(seat); mag.position.x += .1 - q * .24; mag.position.y -= q * .1 + q * q * .9; mag.rotation.set(q * 1.2, 0, q * 2.4); }
    else { mag.position.set(seat.x + jab * .12, seat.y - .5 * (1 - rise), seat.z); mag.rotation.set(0, 0, 0); }
    f.visible = t > R[0] + .1 && down < 1; f.scale.setScalar(big); f.position.set(seat.x + jab * .02, seat.y - .5 * (1 - rise) - down * .6, seat.z); this.lamp.material.color.setRGB(...(t < R[1] ? (Math.sin(t * T * 22) > 0 ? [5, .5, .2] : [1, .1, .05]) : [.4, 5, 1.4]));
    this.hideWorld(); if (this.tp) { // 같은 움직임을 기체 오른팔 옆에서 보여 준다
      const W = this.world[kind], F = this.wfeed, A = m.rig.armR.matrixWorld, put = (o, x, y, rot) => { o.visible = true; o.matrixAutoUpdate = false; _m.compose(_s.set(x, y, -.35), _q.setFromEuler(_e.set(rot, 0, rot * 1.6)), _v.setScalar(2.5 * big)); o.matrix.multiplyMatrices(A, _m); o.matrixWorldNeedsUpdate = true; };
      if (mag.visible) { if (t < R[0] + .1) { const q = clamp((t - R[0]) / .1, 0, 1); put(W, .6 + q * .7, -.35 - q * q * 2.4, q * 1.6); } else put(W, .75 - jab * .45, -.35 - 2.1 * (1 - rise), 0); }
      if (this.feeder.visible) put(F, .75, -.35 - 2.1 * (1 - rise) - down * 2.3, 0); mag.visible = mag.visible && !this.tp;
    }
  }
}
const id0 = m => m.cls.id === 'bear' || m.cls.id === 'turtle';
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);
const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const star = () => cvs(128, 128, x => { const g = (r, a) => { const q = x.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(-64, -64, 128, 128); }; x.translate(64, 64); g(30, 1); g(60, .35); for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * 1.047 + Math.random() * .3); x.scale(1, .12); g(50 + Math.random() * 14, .95); x.restore(); } });
const jet = () => cvs(64, 128, x => { for (let i = 0; i < 9; i++) { const y = 8 + i * 13, r = 22 - Math.abs(i - 6) * 3.4, g = x.createRadialGradient(32, y, 0, 32, y, r); g.addColorStop(0, `rgba(255,255,255,${.2 + i * .05})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, y - r, 64, r * 2); } });
function crack() { // 조종석 유리에 난 금
  let s = ''; const n = 7 + Math.floor(Math.random() * 4), R = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(-.25, .25), l = rand(38, 96); let x = 0, y = 0, d = 'M0 0'; const p = []; for (let j = 1; j < 5; j++) { const q = a + rand(-.16, .16); x = Math.cos(q) * l * j / 4; y = Math.sin(q) * l * j / 4; p.push([x, y]); d += `L${x.toFixed(1)} ${y.toFixed(1)}`; } R.push(p); s += `<path d="${d}"/>`; }
  for (let i = 0; i < n; i++) for (const j of [0, 1]) if (Math.random() < .72) { const p = R[i][j], q = R[(i + 1) % n][j]; s += `<path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}" stroke-opacity=".6"/>`; } return `<g fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2.6" transform="translate(1 1)">${s}</g><g fill="none" stroke="#e8f6ff" stroke-width="1.1">${s}</g><circle r="5" fill="#e8f6ff" fill-opacity=".5"/>`;
}
function halo() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#999'); g.addColorStop(.25, '#444'); g.addColorStop(.6, '#101010'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
