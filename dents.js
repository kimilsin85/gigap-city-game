// 총알 자국. 벽·바닥 자국은 그 자리에 남고, 기체 자국은 맞은 부품에 붙어 팔다리와 함께 움직인다
import * as THREE from 'three';

const WALL = 600, BODY = 700, PER = 36, PERBOSS = 160;
const V = () => new THREE.Vector3(), o = V(), d = V(), p = V(), n = V(), a = V(), b = V(), c = V(), t1 = V(), t2 = V(), g = V(), w = V(), wd = V(), I = new THREE.Matrix4(), M = new THREE.Matrix4(), Z = V().set(0, 0, 1), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = V();

export class Dents {
  constructor(scene) {
    const mk = (kind, cap) => {
      const { map, normalMap } = hole(kind), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map, normalMap, transparent: true, depthWrite: false, roughness: kind ? .95 : .5, metalness: kind ? 0 : .55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), cap);
      m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m;
    };
    this.wall = mk(1, WALL); this.body = mk(0, BODY); this.i = this.used = 0; this.eye = V();
  }
  clear() { this.i = this.wall.count = this.body.count = 0; }
  // 맵을 바꿀 때: 벽과 바닥의 삼각형을 4m 칸으로 나눠 담는다. 총알마다 그 칸만 살핀다
  setMap(root, W, D) {
    this.clear(); W += 24; D += 24; // 맵 끝 너머로 보이는 건물과 절벽까지
    const L = []; root.traverse(x => { if (x.isMesh && !x.userData.skip && !x.isInstancedMesh && !(x.material.transparent && x.geometry.attributes.position.count < 9)) { x.updateMatrixWorld(true); const t = pack(x.geometry, x.matrixWorld); t.x = x; L.push(t); } });
    const T = this.T = new Float32Array(L.reduce((n, t) => n + t.length, 0)); let k = 0; for (const t of L) { T.set(t, k); t.x.userData.dt = k; k += t.length; } this.W = W; this.D = D; const X = this.X = Math.ceil(W / 2), Y = Math.ceil(D / 2), c = this.C = Array.from({ length: X * Y }, () => []);
    for (let i = 0; i < T.length; i += 12) { const q = (v, l, n) => Math.max(0, Math.min(n - 1, Math.floor((v + l) / 4))), e = z => [T[i + z] + Math.min(0, T[i + z + 3], T[i + z + 6]), T[i + z] + Math.max(0, T[i + z + 3], T[i + z + 6])], [x0, x1] = e(0), [z0, z1] = e(2); if (x1 < -W || x0 > W || z1 < -D || z0 > D) continue; for (let b = q(z0, D, Y); b <= q(z1, D, Y); b++) for (let a = q(x0, W, X); a <= q(x1, W, X); a++) c[a + b * X].push(i); }
  }
  // 부서진 물건의 면은 자국을 받지 않게 하고, 남아 있던 자국도 지운다
  hide(t, on) {
    if (!this.T) return; for (const r of t.parts) { const k = r.mesh.userData.dt; if (k === undefined) continue; const a = k + r.i / 3 * 12, e = a + r.n / 3 * 12; if (on) { r.nn ||= this.T.slice(a, e); for (let i = a; i < e; i += 12) this.T[i + 9] = this.T[i + 10] = this.T[i + 11] = 0; } else if (r.nn) this.T.set(r.nn, a); }
    if (!on) return; const A = this.wall.instanceMatrix.array; let hit = 0; for (let i = 0; i < this.wall.count; i++) { const o = i * 16, x = A[o + 12], y = A[o + 13], z = A[o + 14]; if (y > .12 && x > t.lo.x - .1 && x < t.hi.x + .1 && y < t.hi.y + .1 && z > t.lo.z - .1 && z < t.hi.z + .1) { A.fill(0, o, o + 12); hit = 1; this.wall.instanceMatrix.addUpdateRange(o, 16); } } if (hit) this.wall.instanceMatrix.needsUpdate = true;
  }
  // 벽·바닥: 판정 상자가 아니라 눈에 보이는 면에 붙인다. 오래된 것부터 새 자국으로 바뀐다
  onWall(e, dir, s) {
    if (!this.T) return false; const ids = []; const L = Math.abs(e.x) > this.W - 24.5 || Math.abs(e.z) > this.D - 24.5 ? 36 : 7.5; let last = -1; o.copy(e).addScaledVector(dir, -2.5); d.copy(dir);
    for (let k = 0; k <= L; k += 1.25) { const x = Math.floor((o.x + d.x * k + this.W) / 4), z = Math.floor((o.z + d.z * k + this.D) / 4), c = x + z * this.X; if (c === last || x < 0 || x >= this.X || z < 0 || !this.C[c]) continue; last = c; ids.push(...this.C[c]); }
    const k = tri(this.T, L, ids); if (!k) return false; const h = { p: o.clone().addScaledVector(d, k), n: n.clone() }; s = this.fit(this.T, h, s, ids);
    const m = this.wall, i = this.i++ % WALL; m.setMatrixAt(i, M.compose(p.copy(h.p).addScaledVector(h.n, .02 + Math.random() * .01), Q, S.set(s, s, 1))); m.count = Math.min(WALL, this.i); m.instanceMatrix.addUpdateRange(i * 16, 16); m.instanceMatrix.needsUpdate = true; return true;
  }
  // 네 귀퉁이가 허공에 뜨면 줄인다. 방향은 Q에 담는다
  fit(T, h, s, ids) {
    s *= .85 + Math.random() * .35; Q.setFromUnitVectors(Z, h.n).multiply(Q2.setFromAxisAngle(Z, Math.random() * 6.283)); const N = near(T, h.p, s * .5, ids);
    for (let k = 0; k < 3; k++) {
      t1.set(s * .3, 0, 0).applyQuaternion(Q); t2.set(0, s * .3, 0).applyQuaternion(Q); let ok = 0;
      for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { o.copy(h.p).addScaledVector(t1, i).addScaledVector(t2, j).addScaledVector(h.n, .1); d.copy(h.n).negate(); if (tri(N, .22)) ok++; }
      if (ok > 3) break; s *= .68;
    } return s;
  }
  // 기체: 총알 길을 실제 장갑 모양과 견주어 맞은 면을 찾는다. from에서 dir로, at은 맞은 것으로 판정된 자리
  onBody(t, from, dir, at, s, geo) {
    if (t.drone || !t.alive || t.safe > 0 || this.used > 3 || at.distanceToSquared(this.eye) > 8100) return; this.used++; // 멀리 있는 것과 한 화면에 몰린 것은 건너뛴다
    const L = t.boss ? t.dentParts() : t.rig.parts().map(([k, x]) => [x, geo[t.cls.id + t.team][k]]), back = t.boss ? 9 : 4;
    w.copy(at).addScaledVector(dir, -Math.min(back, at.distanceTo(from))); wd.copy(dir); let h = this.cast(L, w, wd);
    if (!h && !t.boss) { wd.copy(t.pos); wd.y = Math.max(t.pos.y + t.cls.h * .35, Math.min(t.pos.y + t.cls.h * .75, at.y)); wd.sub(w).normalize(); h = this.cast(L, w, wd); } // 판정은 원통이라 틈으로 지나간 총알은 몸통 쪽으로 당긴다
    if (!h) return; const [x, G] = h; s = this.fit(G.tris, h, s);
    const D = t.dents ||= []; if (t.boss ? D.length >= PERBOSS : D.length >= PER) D.shift(); D.push({ x, m: new THREE.Matrix4().compose(p.copy(h.p).addScaledVector(h.n, .012), Q, S.set(s, s, 1)) });
  }
  cast(L, from, dir) {
    let best = 60, r = null; for (const q of L) {
      const [x, G] = q; if (!G.boundingSphere) G.computeBoundingSphere(); I.copy(x.matrixWorld).invert(); o.copy(from).applyMatrix4(I); d.copy(dir).transformDirection(I); const B = G.boundingSphere; a.subVectors(B.center, o); const l = a.dot(d); if (a.lengthSq() - l * l > B.radius * B.radius) continue;
      const k = tri(G.tris ||= pack(G), best); if (k) { best = k; r = [x, G]; r.p = o.clone().addScaledVector(d, k); r.n = n.clone(); }
    } return r;
  }
  begin(eye) { this.body.count = this.used = 0; if (eye) this.eye.copy(eye); }
  push(D) { const B = this.body; if (D) for (const q of D) { if (B.count >= BODY) return; B.setMatrixAt(B.count++, M.multiplyMatrices(q.x.matrixWorld, q.m)); } }
  end() { const B = this.body; if (B.count) { B.instanceMatrix.clearUpdateRanges(); B.instanceMatrix.addUpdateRange(0, B.count * 16); B.instanceMatrix.needsUpdate = true; } }
}

// 부품 모양을 삼각형마다 꼭짓점 하나, 변 둘, 면 방향으로 풀어 둔다. 처음 맞을 때 한 번만 만든다
function pack(G, mat) {
  const P = mat ? G.attributes.position.clone().applyMatrix4(mat).array : G.attributes.position.array, X = G.index?.array, N = (X ? X.length : P.length / 3) / 3, T = new Float32Array(N * 12);
  for (let i = 0; i < N; i++) {
    const u = (X ? X[i * 3] : i * 3) * 3, v = (X ? X[i * 3 + 1] : i * 3 + 1) * 3, q = (X ? X[i * 3 + 2] : i * 3 + 2) * 3, ax = P[u], ay = P[u + 1], az = P[u + 2], ex = P[v] - ax, ey = P[v + 1] - ay, ez = P[v + 2] - az, fx = P[q] - ax, fy = P[q + 1] - ay, fz = P[q + 2] - az;
    T.set([ax, ay, az, ex, ey, ez, fx, fy, fz, ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx], i * 12);
  } return T;
}
// 부품 좌표의 o에서 d로 쏘아 앞을 보는 가장 가까운 삼각형까지의 거리. 면 방향은 n에 담는다
function tri(T, max, ids) {
  let best = 0; const dx = d.x, dy = d.y, dz = d.z, ox = o.x, oy = o.y, oz = o.z, L = ids ? ids.length : T.length / 12;
  for (let k = 0; k < L; k++) { const i = ids ? ids[k] : k * 12;
    const D = -(dx * T[i + 9] + dy * T[i + 10] + dz * T[i + 11]); if (D < 1e-9) continue;
    const sx = ox - T[i], sy = oy - T[i + 1], sz = oz - T[i + 2], t = (sx * T[i + 9] + sy * T[i + 10] + sz * T[i + 11]) / D; if (t <= 0 || t >= max) continue;
    const cx = sy * dz - sz * dy, cy = sz * dx - sx * dz, cz = sx * dy - sy * dx, U = T[i + 6] * cx + T[i + 7] * cy + T[i + 8] * cz; if (U < 0 || U > D) continue; const W = -(T[i + 3] * cx + T[i + 4] * cy + T[i + 5] * cz); if (W < 0 || U + W > D) continue;
    max = best = t; n.set(T[i + 9], T[i + 10], T[i + 11]);
  } if (best) n.normalize(); return best;
}
// q 둘레 r 안에 걸치는 삼각형만 고른다
function near(T, q, r, ids) {
  const L = [], C = ids ? ids.length : T.length / 12; for (let j = 0; j < C; j++) { const i = ids ? ids[j] : j * 12; let ok = 1; for (let k = 0; k < 3 && ok; k++) { const v = T[i + k], e = T[i + 3 + k], f = T[i + 6 + k], x = q.getComponent(k); if (v + Math.max(0, e, f) < x - r || v + Math.min(0, e, f) > x + r) ok = 0; } if (ok) for (let k = 0; k < 12; k++) L.push(T[i + k]); } return L;
}

// 자국 그림. kind 0은 뚫린 철판(벗겨진 쇠 테두리), 1은 깨진 벽(튄 조각과 금)
function hole(kind) {
  const N = 128, C = new Uint8Array(N * N * 4), H = new Float32Array(N * N), K = new Uint8Array(N * N * 4), ph = Array.from({ length: 6 }, () => Math.random() * 6.283), cr = Array.from({ length: kind ? 7 : 11 }, (_, i, A) => [(i + Math.random() * .7) / (kind ? 7 : 11) * 6.283, .45 + Math.random() * .4]), sm = (x, l, h) => { x = Math.max(0, Math.min(1, (x - l) / (h - l))); return x * x * (3 - 2 * x); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5) / N * 2 - 1, y = (j + .5) / N * 2 - 1, r = Math.hypot(x, y), A = Math.atan2(y, x), k = j * N + i, wob = Math.sin(A * 3 + ph[0]) * .1 + Math.sin(A * 7 + ph[1]) * .09 + Math.sin(A * 13 + ph[2]) * .06, q = r / (1 + wob * (kind ? .9 : .8)), gr = Math.random() * .16 - .08;
    let line = 0; for (const [z, l] of cr) { const da = Math.abs(Math.atan2(Math.sin(A - z - Math.sin(r * 9 + z * 5) * .07), Math.cos(A - z))) * r; if (r < l) line = Math.max(line, (1 - sm(da, .006, kind ? .026 : .032)) * (1 - sm(r, l * .6, l))); }
    const core = 1 - sm(q, kind ? .17 : .2, kind ? .27 : .25), ring = 1 - sm(q, kind ? .36 : .34, kind ? .46 : .4), soot = Math.pow(Math.max(0, 1 - r / .98), 1.5) * (kind ? .5 : .8);
    let rgb = [22, 17, 15], al = soot; const mix = (e, s) => { rgb = rgb.map((v, z) => v * (1 - s) + e[z] * s); al = al * (1 - s) + s; };
    if (kind) { mix([24, 21, 19], line * .5); mix([158, 149, 135].map(v => v * (1 + gr)), ring * .85); mix([40, 35, 31], line * ring * .3); mix([26, 22, 19], core * .96); } else { mix([190, 194, 198], line * .7); mix([205, 208, 210].map(v => v * (1 + gr)), ring * .95); mix([9, 7, 6], core); }
    for (let z = 0; z < 3; z++) C[k * 4 + z] = Math.max(0, Math.min(255, rgb[z])); C[k * 4 + 3] = al * 255 * (1 - sm(r, .86, .98));
    H[k] = (kind ? -sm(.5 - q, 0, .34) * 9 + gr * 8 * ring : -sm(.26 - q, 0, .1) * 8 + Math.exp(-Math.pow((q - .3) / .06, 2)) * 5) - line * 1.6;
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = (x, y) => H[Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x))], x = (h(i - 1, j) - h(i + 1, j)) * .5, y = (h(i, j - 1) - h(i, j + 1)) * .5, l = Math.hypot(x, y, 1), k = (j * N + i) * 4; K[k] = (x / l * .5 + .5) * 255; K[k + 1] = (y / l * .5 + .5) * 255; K[k + 2] = (1 / l * .5 + .5) * 255; K[k + 3] = 255; }
  const T = (D, s) => { const t = new THREE.DataTexture(D, N, N); if (s) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return { map: T(C, 1), normalMap: T(K) };
}
