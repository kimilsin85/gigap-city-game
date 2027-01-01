// 생존 괴물 '바이퍼'의 모습: 단면을 이어 붙인 매끈한 살, 비늘 살결, 뼈로 된 낫 팔. 몸의 물결과 숙임은 그래픽 카드가 휘어 그린다
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const HIP = .36, SH = [.5, 1.74, -.1]; // 허리 축의 높이, 어깨 자리(허리 축 기준)
const BACK = C('#15121a', 1.2), SIDE = C('#4a0f18', 1.25), BELLY = C('#57463f', 1), BONE = C('#8f8068', 1.05), HORN = C('#17110f', 1.2), GUM = C('#5e0d12', 1.2), GLOW = C('#4fb400', 2.3), EYE = C('#ff1400', 3.4), mix = (a, b, t) => a.clone().lerp(b, t);

class Flesh {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; }
  put(p, n, u, v, c, w) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c.r, c.g, c.b); this.w.push(w[0], w[1]); }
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
  horn(a, m, b, r, c0, c1, w, n = 5, g = 3) { const q = new THREE.QuadraticBezierCurve3(a, m, b), P = []; for (let i = 0; i <= g; i++) { const s = i / g, o = q.getPoint(s), T = q.getTangent(s), S = (Math.abs(T.x) < .8 ? V(1, 0, 0) : V(0, 1, 0)).cross(T).normalize(), B = S.clone().cross(T); P.push([...Array(n + 1)].map((_, j) => { const t = j / n * 6.28318; return o.clone().addScaledVector(S, Math.cos(t) * r * (1 - s * .96)).addScaledVector(B, -Math.sin(t) * r * (1 - s * .96)); })); } this.grid(P, s => mix(c0, c1, s), () => [.02, .02], () => w); }
  ball(x, y, z, r, c, w) { const P = []; for (let i = 0; i <= 5; i++) P.push([...Array(7)].map((_, j) => { const f = i / 5 * Math.PI, t = -j / 6 * 6.28318; return V(x + Math.cos(t) * Math.sin(f) * r, y + Math.cos(f) * r, z + Math.sin(t) * Math.sin(f) * r); })); this.grid(P, () => c, () => [.02, .02], () => w); }
  geometry() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); f('aW', this.w, 2); return g; }
}
const BODY = [[0, .07, 3.5, .02, .02], [0, .1, 3, .09, .08], [0, .15, 2.4, .17, .14], [0, .21, 1.8, .25, .2], [0, .28, 1.2, .34, .27], [0, .38, .62, .42, .35], [0, .66, .2, .45, .4], [0, 1.08, .16, .41, .38], [0, 1.5, .2, .39, .36], [0, 1.88, .1, .5, .44], [0, 2.18, -.04, .52, .41], [0, 2.44, -.24, .33, .32], [0, 2.62, -.46, .27, .28], [0, 2.72, -.7, .27, .25]];
export function body(low) { // low: 멀리 있는 것을 그릴 가벼운 몸. 이빨과 등 가시를 뺀다
  const q = new Flesh(), wt = p => [ss(.45, 1.15, p.y), Math.max(0, p.z - .45) / 3.05 * (1 - ss(.45, .9, p.y))], HW = () => [1, 0], m = Math.PI;
  const skin = (s, t) => { const b = Math.sin(t), c = b > 0 ? mix(SIDE, BACK, ss(0, .6, b)) : mix(SIDE, BELLY, ss(.25, .6, -b)); if (b < -.5) c.multiplyScalar(.78 + .32 * ((s * 24) % 1)); if (Math.abs(b - .2) < .32 && (s * 15) % 1 < .11 && s > .12 && s < .9) return GLOW; return c; };
  const C0 = q.loft(BODY, low ? 22 : 50, low ? 7 : 12, skin, wt, (s, t) => { const b = Math.sin(t), e = Math.abs(Math.cos(t)); return 1 + (b < -.45 ? .07 * ((s * 24) % 1) : 0) + .035 * Math.sin(s * 62) * ss(.1, .7, b + .3) + ss(.66, .76, s) * (1 - ss(.78, .86, s)) * (.13 * ss(.3, .9, e) + (b < 0 ? .1 * Math.abs(Math.cos(t * 1)) : 0)); });
  // 등 가시: 꼬리 끝에서 목까지
  if (!low) for (let i = 0; i < 13; i++) { const s = .1 + i * .062, o = C0.getPoint(s), T = C0.getTangent(s), B = V(1, 0, 0).cross(T), r = BODY[Math.round(s * 13)][4], h = .16 + .24 * Math.sin(Math.min(1, s * 1.15) * m), a = o.clone().addScaledVector(B, r * .86); q.horn(a, a.clone().addScaledVector(B, h * .6), a.clone().addScaledVector(B, h).addScaledVector(T, -h * .9), .06 + .035 * s, BACK, BONE, wt(a), 4); }
  // 머리: 위턱, 아래턱, 이빨, 눈
  const skull = (s, t) => { const b = Math.sin(t); return b < -.55 ? GUM : mix(b > .2 ? BACK : SIDE, BONE, ss(.62, 1, s) * .55); };
  q.loft([[0, 2.68, -.52, .27, .26], [0, 2.84, -.72, .35, .28], [0, 2.89, -.98, .36, .24], [0, 2.82, -1.26, .28, .17], [0, 2.7, -1.54, .19, .12], [0, 2.58, -1.76, .1, .08], [0, 2.53, -1.84, .02, .02]], low ? 7 : 15, low ? 7 : 12, skull, HW, (s, t) => { const b = Math.sin(t), e = Math.abs(Math.cos(t)); return 1 + .2 * ss(.3, .45, s) * (1 - ss(.5, .68, s)) * ss(.35, .6, b) * ss(.3, .6, e) - .1 * ss(.5, .8, s) * (b > .85 ? 1 : 0); });
  q.loft([[0, 2.56, -.6, .2, .12], [0, 2.44, -.86, .25, .1], [0, 2.3, -1.14, .2, .075], [0, 2.22, -1.4, .12, .055], [0, 2.22, -1.55, .02, .02]], low ? 3 : 7, low ? 5 : 8, (s, t) => Math.sin(t) > .35 ? GUM : mix(SIDE, BELLY, .5), HW);
  for (const s of [-1, 1]) {
    if (!low) for (let i = 0; i < 6; i++) { const z = -1.1 - i * .125, x = s * (.27 - i * .038), y = 2.68 - i * .035, h = [.12, .2, .13, .16, .24, .14][i]; q.horn(V(x, y + .05, z), V(x * 1.04, y - h * .5, z - .02), V(x * .9, y - h, z + .05), .034, BONE, BONE, [1, 0], 4, 2); if (i < 4) { const u = s * (.17 - i * .028), v = 2.41 - i * .045, k = -1.02 - i * .12; q.horn(V(u, v, k), V(u, v + .08, k - .01), V(u * .92, v + .14, k + .03), .026, BONE, BONE, [1, 0], 4, 2); } }
    q.horn(V(s * .25, 2.56, -.78), V(s * .58, 2.34, -1.12), V(s * .2, 2.2, -1.72), .085, HORN, BONE, [1, 0], low ? 3 : 7); // 바깥으로 휜 큰 엄니
    if (!low) q.ball(s * .25, 2.845, -1.25, .04, EYE, [1, 0]); q.ball(s * .285, 2.93, -1.07, .062, EYE, [1, 0]);
    q.horn(V(s * .2, 3.04, -.84), V(s * .3, 3.3, -.68), V(s * .26, 3.42, -.34), .07, HORN, BONE, [1, 0], low ? 3 : 6); // 눈 위 뿔
    // 목깃: 갈비 같은 살대 사이를 얇은 막이 잇는다
    const ray = a => { const x = Math.sin(a) * s, y = Math.cos(a), r = .92 + .12 * Math.sin(a * 2.2); return [V(x * .24, 2.56 + y * .18, -.42), V(x * .62 * r, 2.6 + y * .56 * r, -.28), V(x * 1.02 * r, 2.56 + y * .9 * r, .06)]; }, A = [.34, .78, 1.22, 1.66, 2.06];
    if (!low) for (const a of A) q.horn(...ray(a), .042, BACK, BONE, [1, 0], 5); const web = [], M = low ? 8 : 12, Y = low ? 1 : 3; for (let i = 0; i <= Y; i++) { const k = i / Y; web.push([...Array(M + 1)].map((_, j) => { const u = j / M * 4, e = Math.min(3, Math.floor(u)), f = u - e, R = ray(A[e] + (A[e + 1] - A[e]) * f), dip = 1 - .26 * Math.sin(f * m) * k, kk = k * .93 * dip; return new THREE.QuadraticBezierCurve3(...R).getPoint(kk); })); }
    if (s < 0) web.forEach(r => r.reverse()); q.grid(web, (k, t) => mix(mix(SIDE, GUM, .5), C('#7a1018', 1.3), k * .8).multiplyScalar(.72 + .28 * Math.abs(Math.sin(t * 2))), (a, b) => [b * .12, a * .18], HW, false);
  }
  return q.geometry();
}
// 낫 팔. 원점은 어깨, 아래로 늘어뜨린 자세. 살에서 뼈 낫으로 매끈하게 이어진다
export function arm(s) {
  const q = new Flesh(), w = () => [0, 0]; q.loft([[-s * .1, .14, .02, .06, .08], [s * .02, .06, 0, .22, .24], [s * .12, -.3, .14, .17, .2], [s * .14, -.6, .22, .11, .12], [s * .13, -.84, .04, .13, .16], [s * .1, -1.06, -.2, .1, .13], [s * .09, -1.32, -.44, .055, .17], [s * .08, -1.68, -.66, .042, .17], [s * .07, -2.06, -.76, .03, .12], [s * .06, -2.44, -.7, .006, .012]], 20, 8, (k, t) => { const b = Math.sin(t), f = mix(SIDE, BACK, ss(-.2, .7, b)); return k < .5 ? f : mix(mix(f, HORN, ss(.5, .58, k)), BONE, ss(.58, .78, k)); }, w, (k, t) => 1 + (k < .5 ? .06 * Math.sin(t * 3) : 0));
  for (const [y, z] of [[-.5, .32], [-.66, .3]]) q.horn(V(s * .14, y, z), V(s * .18, y - .02, z + .18), V(s * .18, y + .14, z + .34), .06, BACK, BONE, [0, 0]); return q.geometry();
}
// 비늘 살결: 이어 붙일 수 있는 세포 무늬로 요철과 얼룩을 만든다
let TEX; function tex() {
  if (TEX) return TEX; const N = 256, G = 13, R = (i, j, k) => { const s = Math.sin(((i + G) % G) * 127.1 + ((j + G) % G) * 311.7 + k * 74.7) * 43758.5; return s - Math.floor(s); }, H = new Float32Array(N * N), I = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * G, v = y / N * G, a = Math.floor(u), b = Math.floor(v); let f = 9, g = 9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = Math.hypot(a + i + .15 + R(a + i, b + j, 1) * .7 - u, b + j + .15 + R(a + i, b + j, 2) * .7 - v); if (d < f) { g = f; f = d; id = R(a + i, b + j, 3); } else if (d < g) g = d; } H[y * N + x] = Math.min(1, (g - f) * 2.6) * (1 - f * .35); I[y * N + x] = id; }
  const nm = new Uint8Array(N * N * 4), cm = new Uint8Array(N * N * 4), h = (x, y) => H[(y + N) % N * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (h(x - 1, y) - h(x + 1, y)) * 2.2, dy = (h(x, y - 1) - h(x, y + 1)) * 2.2, l = Math.hypot(dx, dy, 1); nm.set([(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], i * 4); const k = (.5 + .5 * ss(0, .4, H[i])) * (.8 + .2 * I[i]) * 255; cm.set([k, k, k, 255], i * 4); }
  return TEX = [nm, cm].map(d => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
}
// aA: 물결 위상, 기는 세기, 꺾임. aB: 숙임, 비틂, 기울기
const HEAD = `attribute vec2 aW; attribute vec3 aA; attribute vec3 aB;
mat3 vRot(){ vec3 r = aB * aW.x, s = sin(r), c = cos(r); return mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y) * mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x) * mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.); }
`, BEND = `transformed = vRot() * (transformed - vec3(0., ${HIP}, 0.)) + vec3(0., ${HIP}, 0.); { float t = aW.y, k = aA.y; transformed.x += sin(aA.x - t * 6.2) * (.12 + .42 * k) * min(1., t * 2.2) + aA.z * t * t * 2.2 + sin(aA.x) * .07 * k; transformed.y += .03 * k * max(0., sin(aA.x * 2. - t * 9.)) * t; }`;
const bend = (m, nor) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BEND); if (nor) { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = vRot() * objectNormal;'); glow(s); } }; m.customProgramCacheKey = () => 'viper' + nor; return m; };
const glow = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vColor.rgb - 1.5, 0.) * .5 + vec3(.07, .004, .006) * pow(1. - abs(dot(normalize(vViewPosition), normal)), 4.);'); };
export function skins() {
  const [n, c] = tex(), o = { vertexColors: true, map: c, normalMap: n, normalScale: new THREE.Vector2(.9, .9), roughness: .46, envMapIntensity: .35, metalness: 0, side: THREE.DoubleSide }, b = bend(new THREE.MeshStandardMaterial(o), true), a = new THREE.MeshStandardMaterial(o); a.onBeforeCompile = glow; a.customProgramCacheKey = () => 'viperarm';
  return { body: b, arm: a, depth: bend(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false) };
}
