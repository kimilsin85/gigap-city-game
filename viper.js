// 생존 괴물 '흑지네'의 모습: 마디마다 겹친 등딱지, 많은 다리, 독니 집게와 더듬이, 뼈로 된 낫 팔. 몸의 물결과 숙임은 그래픽 카드가 휘어 그린다
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const HIP = .36, SH = [.5, 1.42, -.16]; // 허리 축의 높이, 어깨 자리(허리 축 기준)
const BACK = C('#15121a', 1.2), SIDE = C('#4a0f18', 1.25), BELLY = C('#57463f', 1), BONE = C('#8f8068', 1.05), HORN = C('#17110f', 1.2), GUM = C('#5e0d12', 1.2), GLOW = C('#4fb400', 2.3), EYE = C('#ff1400', 3.4), mix = (a, b, t) => a.clone().lerp(b, t);

class Flesh {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; }
  put(p, n, u, v, c, w) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c.r, c.g, c.b); this.w.push(w[0], w[1], w[2] || 0); }
  // 격자를 매끈한 면으로. wrap이면 둘레가 이어진다
  grid(P, col, uv, wt, wrap = true) {
    const R = P.length, N = P[0].length, at = (i, j) => P[Math.max(0, Math.min(R - 1, i))][wrap ? (j + N - 1) % (N - 1) : Math.max(0, Math.min(N - 1, j))], nor = P.map((r, i) => r.map((q, j) => { const a = at(i + 1, j).clone().sub(at(i - 1, j)), b = at(i, j + 1).clone().sub(at(i, j - 1)); return a.cross(b).normalize(); }));
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < N - 1; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) this.put(P[a][b], nor[a][b], ...uv(a, b), col(a / (R - 1), b / (N - 1) * Math.PI * 2, P[a][b]), wt(P[a][b], a / (R - 1)));
  }
  // 중심선 K: [x, y, z, 옆 반지름, 앞뒤 반지름]을 부드럽게 이어 단면을 두른다. f(s, t)는 단면을 부풀리는 비율
  loft(K, rings, sides, col, wt, f = () => 1) {
    const c = new THREE.CatmullRomCurve3(K.map(k => V(k[0], k[1], k[2])), false, 'centripetal'), P = [], X = V(1, 0, 0), n = K.length - 1, rad = (t, i) => { const a = Math.min(n - 1, Math.floor(t * n)), u = t * n - a, g = q => K[Math.max(0, Math.min(n, q))][i], [p0, p1, p2, p3] = [g(a - 1), g(a), g(a + 1), g(a + 2)]; return Math.max(.004, .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u)); };
    for (let i = 0; i <= rings; i++) { const s = i / rings, o = c.getPoint(s), T = c.getTangent(s), S = X.clone().addScaledVector(T, -X.dot(T)).normalize(), B = S.clone().cross(T); P.push([...Array(sides + 1)].map((_, j) => { const t = j / sides * Math.PI * 2, k = f(s, t); return o.clone().addScaledVector(S, Math.cos(t) * rad(s, 3) * k).addScaledVector(B, Math.sin(t) * rad(s, 4) * k); })); }
    const L = c.getLength(); this.grid(P, col, (a, b) => [b / sides * 3, a / rings * L * 1.1], wt); return c;
  }
  // 휜 가시·이빨
  horn(a, m, b, r, c0, c1, w, n = 5, g = 3, leg, tip = .04) { /* leg(s): 걸음에 따라 흔들리는 정도. 부호는 내딛는 순서 */ const q = new THREE.QuadraticBezierCurve3(a, m, b), P = []; for (let i = 0; i <= g; i++) { const s = i / g, o = q.getPoint(s), T = q.getTangent(s), S = (Math.abs(T.x) < .8 ? V(1, 0, 0) : V(0, 1, 0)).cross(T).normalize(), B = S.clone().cross(T); P.push([...Array(n + 1)].map((_, j) => { const t = j / n * 6.28318; return o.clone().addScaledVector(S, Math.cos(t) * r * (1 - s * (1 - tip))).addScaledVector(B, -Math.sin(t) * r * (1 - s * (1 - tip))); })); } this.grid(P, s => mix(c0, c1, s), () => [.02, .02], leg ? (p, s) => [w[0], w[1], leg(s)] : () => w); }
  ball(x, y, z, r, c, w) { const P = []; for (let i = 0; i <= 5; i++) P.push([...Array(7)].map((_, j) => { const f = i / 5 * Math.PI, t = -j / 6 * 6.28318; return V(x + Math.cos(t) * Math.sin(f) * r, y + Math.cos(f) * r, z + Math.sin(t) * Math.sin(f) * r); })); this.grid(P, () => c, () => [.02, .02], () => w); }
  geometry() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); f('aW', this.w, 3); return g; }
}
const BODY = [[0, .13, 3.95, .1, .05], [0, .24, 3.45, .27, .12], [0, .31, 2.85, .4, .17], [0, .35, 2.2, .48, .2], [0, .38, 1.55, .54, .22], [0, .44, .95, .57, .24], [0, .68, .42, .58, .26], [0, 1.06, .16, .56, .26], [0, 1.46, .06, .57, .27], [0, 1.82, -.04, .55, .27], [0, 2.08, -.24, .44, .24], [0, 2.2, -.5, .34, .2]], SEG = 15;
export function body(low) { // low: 멀리 있는 것을 그릴 가벼운 몸. 등딱지와 작은 눈을 뺀다
  const q = new Flesh(), wt = p => [ss(.45, 1.15, p.y), Math.max(0, p.z - .45) / 3.5 * (1 - ss(.45, .9, p.y))], HW = () => [1, 0], m = Math.PI;
  const skin = (s, t) => { const b = Math.sin(t), f = (s * SEG) % 1, c = b > 0 ? mix(SIDE, BACK, ss(0, .4, b)).multiplyScalar(f > .3 && f < .8 ? 1.25 : .6) : mix(SIDE, BELLY, ss(.15, .6, -b)); if (b < -.3) { c.multiplyScalar(.5 + .6 * ss(0, .3, f)); if (f > .42 && f < .6 && Math.abs(Math.cos(t)) > .45 && Math.abs(Math.cos(t)) < .75 && s > .35 && (!low || s * SEG % 2 < 1)) return GLOW; } return c; };
  const C0 = q.loft(BODY, low ? 30 : 60, low ? 8 : 12, skin, wt, (s, t) => .76 + .24 * Math.sin(((s * SEG) % 1) * m)), rad = (s, i) => { const u = s * 11, a = Math.min(10, Math.floor(u)); return BODY[a][i] + (BODY[a + 1][i] - BODY[a][i]) * (u - a); };
  for (let i = 1; i < SEG; i++) {
    const s = (i + .5) / SEG, o = C0.getPoint(s), T = C0.getTangent(s), N = V(1, 0, 0).cross(T).normalize(), w = rad(s, 3), h = rad(s, 4), L = C0.getLength() / SEG, up = ss(.5, .62, s);
    // 등딱지: 마디마다 한 장씩 겹친다. 뒤쪽 가장자리가 들리고 양 끝이 뒤로 뾰족하다
    if (!low) { const P = []; for (let a = 0; a <= 3; a++) { const k = a / 3; P.push([...Array(9)].map((_, j) => { const x = j / 4 - 1, e = Math.abs(x); return o.clone().addScaledVector(T, L * (.62 - k * 1.32 - k * .5 * e ** 4)).add(V(x * w * (1.08 + .24 * k), 0, 0)).addScaledVector(N, h * (1.1 * Math.sqrt(1 - .8 * x * x) + .2) + .17 * k * k - .03); })); } q.grid(P, (k, t) => { const e = Math.abs(t / m - 1); return mix(mix(BACK, SIDE, ss(.55, 1, e) * .9), BONE, ss(.72, 1, k) * .75).multiplyScalar(.55 + .6 * ss(.1, .5, k)); }, (a, b) => [b * .12, a * .1], wt, false); }
    // 다리: 누운 마디는 땅을 짚고, 세운 마디는 앞으로 갈고리처럼 모은다
    if (low && i % 2) continue; for (const e of [-1, 1]) {
      const A = o.clone().add(V(e * w * .9, 0, 0)), W0 = wt(o), n = low ? 3 : 5;
      if (up < .5) { const r = .8 + .6 * Math.sin(s * 4.2), K = V(e * (w + r * .55), .42 + r * .28, o.z + .12), F = V(e * (w + r), .02, o.z + .34), l = i % 2 ? e : -e; q.horn(A, V(e * (w + r * .2), K.y + .1, o.z), K, .11, SIDE, HORN, W0, n, 2, k => l * .45 * k, .55); q.horn(K, V(F.x, K.y * .8, K.z + .1), F, .078, HORN, BONE, W0, n, 3, k => l * (.45 + .55 * k)); }
      else if (i < 13) { const r = .5 - .06 * (i - 8), K = A.clone().add(V(e * r * .62, .1, -.12)); q.horn(A, A.clone().add(V(e * r * .4, .14, 0)), K, .07, SIDE, HORN, W0, n, 2, null, .6); q.horn(K, K.clone().add(V(e * r * .3, -.06, -.28)), K.clone().add(V(-e * r * .1, -.26, -.62)), .05, HORN, BONE, W0, n, 3); }
    }
  }
  // 머리: 납작한 방패꼴 딱지
  q.loft([[0, 2.14, -.36, .3, .18], [0, 2.26, -.56, .46, .21], [0, 2.27, -.86, .5, .2], [0, 2.2, -1.16, .4, .15], [0, 2.1, -1.4, .24, .09], [0, 2.05, -1.5, .03, .02]], low ? 7 : 14, low ? 8 : 14, (s, t) => { const b = Math.sin(t); return b < -.35 ? GUM : mix(BACK, SIDE, ss(.35, 0, b) * .8 + ss(.8, 1, s) * .3); }, HW, (s, t) => 1 + .07 * ss(.8, 1, Math.abs(Math.cos(t))) - .1 * ss(.9, 1, Math.sin(t)) * ss(.2, .5, s));
  for (const e of [-1, 1]) {
    // 독니 집게: 머리 옆에서 나와 입 앞에서 맞물린다
    q.horn(V(e * .36, 2.1, -.72), V(e * .78, 2.04, -1.02), V(e * .6, 1.96, -1.44), .15, SIDE, HORN, [1, 0], low ? 4 : 8, 4, null, .35); q.horn(V(e * .6, 1.96, -1.44), V(e * .44, 1.92, -1.78), V(e * .05, 1.92, -1.82), .1, HORN, BONE, [1, 0], low ? 4 : 8, 4);
    // 더듬이와 꼬리 수염
    q.horn(V(e * .2, 2.3, -1.2), V(e * .75, 3.15, -1.95), V(e * 1.5, 2.75, -1.55), .045, SIDE, HORN, [1, 0], low ? 3 : 5, low ? 4 : 9); q.horn(V(e * .06, .16, 3.85), V(e * .3, .5, 4.4), V(e * .62, .14, 5), .06, SIDE, BONE, [0, .98], low ? 3 : 5, low ? 3 : 6);
    if (!low) for (const [x, y, z, r] of [[.34, 2.37, -1.02, .035], [.23, 2.36, -1.2, .034]]) q.ball(e * x, y, z, r, EYE, [1, 0]); q.ball(e * .31, 2.33, -1.16, .055, EYE, [1, 0]);
    if (!low) for (let i = 0; i < 2; i++) q.horn(V(e * (.07 + i * .13), 2.0, -1.36 + i * .07), V(e * (.07 + i * .12), 1.9, -1.42), V(e * (.03 + i * .09), 1.8, -1.37), .03, HORN, BONE, [1, 0], 4, 2);
  }
  return q.geometry();
}
// 낫 팔. 원점은 어깨, 아래로 늘어뜨린 자세. 마디진 딱지 팔 끝에 톱니가 난 뼈 낫이 달렸다
export function arm(s) {
  const q = new Flesh(), w = () => [0, 0]; q.loft([[-s * .1, .14, .02, .06, .08], [s * .04, .06, 0, .18, .2], [s * .16, -.3, .16, .13, .18], [s * .2, -.62, .26, .08, .1], [s * .17, -.86, .06, .12, .17], [s * .13, -1.08, -.2, .08, .14], [s * .1, -1.34, -.44, .05, .18], [s * .08, -1.68, -.66, .038, .17], [s * .07, -2.06, -.76, .03, .12], [s * .06, -2.44, -.7, .006, .012]], 20, 8, (k, t) => { const b = Math.sin(t), f = mix(SIDE, BACK, ss(-.5, .3, b)); return k < .5 ? f : mix(mix(f, HORN, ss(.5, .58, k)), BONE, ss(.6, .85, k)); }, w, (k, t) => 1 + (k < .5 ? .1 * Math.cos(t * 2) : 0));
  for (const [y, z] of [[-.3, .3], [-.5, .36], [-.7, .32]]) q.horn(V(s * .18, y, z), V(s * .22, y - .02, z + .14), V(s * .22, y + .12, z + .28), .05, BACK, BONE, [0, 0], 4); for (let i = 0; i < 6; i++) { const k = i / 5, y = -1.2 - k * .95, z = -.52 - .36 * Math.sin(k * 1.5); q.horn(V(s * .09, y, z), V(s * .09, y - .06, z - .09), V(s * .08, y - .17, z - .13), .035, HORN, BONE, [0, 0], 4, 2); } return q.geometry();
}
// 비늘 살결: 이어 붙일 수 있는 세포 무늬로 요철과 얼룩을 만든다
let TEX; function tex() {
  if (TEX) return TEX; const N = 256, G = 13, R = (i, j, k) => { const s = Math.sin(((i + G) % G) * 127.1 + ((j + G) % G) * 311.7 + k * 74.7) * 43758.5; return s - Math.floor(s); }, H = new Float32Array(N * N), I = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * G, v = y / N * G, a = Math.floor(u), b = Math.floor(v); let f = 9, g = 9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = Math.hypot(a + i + .15 + R(a + i, b + j, 1) * .7 - u, b + j + .15 + R(a + i, b + j, 2) * .7 - v); if (d < f) { g = f; f = d; id = R(a + i, b + j, 3); } else if (d < g) g = d; } H[y * N + x] = Math.min(1, (g - f) * 2.6) * (1 - f * .35); I[y * N + x] = id; }
  const nm = new Uint8Array(N * N * 4), cm = new Uint8Array(N * N * 4), h = (x, y) => H[(y + N) % N * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (h(x - 1, y) - h(x + 1, y)) * 2.2, dy = (h(x, y - 1) - h(x, y + 1)) * 2.2, l = Math.hypot(dx, dy, 1); nm.set([(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], i * 4); const k = (.5 + .5 * ss(0, .4, H[i])) * (.8 + .2 * I[i]) * 255; cm.set([k, k, k, 255], i * 4); }
  return TEX = [nm, cm].map(d => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
}
// aA: 물결 위상, 기는 세기, 꺾임. aB: 숙임, 비틂, 기울기
const HEAD = `attribute vec3 aW; attribute vec3 aA; attribute vec3 aB;
mat3 vRot(){ vec3 r = aB * aW.x, s = sin(r), c = cos(r); return mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y) * mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x) * mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.); }
`, BEND = `transformed = vRot() * (transformed - vec3(0., ${HIP}, 0.)) + vec3(0., ${HIP}, 0.); { float t = aW.y, k = aA.y; transformed.x += sin(aA.x - t * 6.2) * (.08 + .24 * k) * min(1., t * 2.2) + aA.z * t * t * 2.2 + sin(aA.x) * .07 * k; float l = abs(aW.z); if (l > 0.) { float h = aA.x * 2.2 - t * 17. + (aW.z < 0. ? 3.1416 : 0.); transformed.z += sin(h) * .3 * l * k; transformed.y += max(0., cos(h)) * .24 * l * k; } }`;
const bend = (m, nor) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BEND); if (nor) { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = vRot() * objectNormal;'); glow(s); } }; m.customProgramCacheKey = () => 'viper' + nor; return m; };
const glow = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vColor.rgb - 1.5, 0.) * .5 + vec3(.07, .004, .006) * pow(1. - abs(dot(normalize(vViewPosition), normal)), 4.);'); };
export function skins() {
  const [n, c] = tex(), o = { vertexColors: true, map: c, normalMap: n, normalScale: new THREE.Vector2(.45, .45), roughness: .36, envMapIntensity: .35, metalness: 0, side: THREE.DoubleSide }, b = bend(new THREE.MeshStandardMaterial(o), true), a = new THREE.MeshStandardMaterial(o); a.onBeforeCompile = glow; a.customProgramCacheKey = () => 'viperarm';
  return { body: b, arm: a, depth: bend(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false) };
}
