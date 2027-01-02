// 연기, 불꽃, 예광탄, 탄흔. 모두 미리 만들어 둔 묶음으로 그려서 전투 중에 새로 만드는 것이 없다
import * as THREE from 'three';

// 총알 색. 여기만 고치면 전체가 바뀐다. [가운데, 바깥 번짐]
const AMBER = [new THREE.Color(1, .86, .4), new THREE.Color(1, .5, .05)];
export const BULLET = { me: AMBER, ally: AMBER, foe: AMBER };
export const bulletOf = (by, B) => by === B.me ? BULLET.me : by.team === 0 ? BULLET.ally : BULLET.foe;
// 총구 불꽃 무늬. 조종석 시점(feel.js)도 같은 것을 쓴다. w -1~1 자리, n 잡음, sd 갈래, tm 지난 시간, ht 뜨거움, al 진하기 → o 색, k 진하기
export const JAG = `float r=length(w),g=atan(w.y,w.x),e=sd*6.283,n1=texture2D(n,w*.35+sd*vec2(3.1,7.7)).r,n2=texture2D(n,w*1.1+sd*vec2(5.3,1.9)).r;
        float j=.34+.5*pow(abs(cos(g*1.5+e)),7.)*(.55+n2)+.42*pow(abs(cos(g*2.-e*2.3)),9.)*(.4+n1),s=1.-r/j+(n1-.5)*.9+(n2-.5)*.5-tm*.3,h=clamp(s*.8+exp(-r*r*16.)*.75,0.,1.)*ht,k=smoothstep(0.,.35,s)*smoothstep(1.,.75,r)*al;if(k<.01)discard;
        vec3 o=mix(vec3(1.1,.13,.01),vec3(3.2,.85,.07),smoothstep(.08,.35,h));o=mix(o,vec3(5.5,2.7,.5),smoothstep(.35,.65,h));o=mix(o,vec3(9.,7.,4.),smoothstep(.65,1.,h));`;
const MEND = [new THREE.Color(.08, 1.3, .42), new THREE.Color(.3, 2, .8)];
const MAX = 2600, TR = 160, DEC = 260, ST = 720, JET = 700;
export class FX {
  constructor(scene) {
    this.bn = []; this.n = 0; const F = k => new Float32Array(MAX * k);
    this.p = F(3); this.v = F(3); this.d = F(4); this.c = F(4); this.life = F(1); this.max = F(1); this.s0 = F(1); this.s1 = F(1); this.al = F(1); this.spin = F(1); this.drag = F(1); this.grav = F(1);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = (a, k) => new THREE.InstancedBufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iP', this.aP = A(this.p, 3)); g.setAttribute('iD', this.aD = A(this.d, 4)); g.setAttribute('iC', this.aC = A(this.c, 4)); g.instanceCount = 0; this.g = g;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: atlas() }, n: { value: noise() } },
      vertexShader: `attribute vec3 iP;attribute vec4 iD,iC;varying vec2 u,w;varying vec4 c;varying float a,fi;
      void main(){vec4 q=modelViewMatrix*vec4(iP,1.);fi=iD.z>3.5?iD.z-3.:0.;w=position.xy;if(fi>3.5){float L=length(q.xyz),z=iD.w>1.5?.12:max(.2,1.-iD.x*.8/L);q.xyz*=z;q.w=1.;float R=iD.x*z;w=position.xy;q.xy+=w*R;c=iC;a=1.;u=vec2(0.);gl_Position=projectionMatrix*q;return;}
      bool up=fi>1.5&&fi<2.5;float ro=up?sin(iD.y)*.22:iD.y,s=sin(ro),k=cos(ro);vec2 p=position.xy;if(up)p=vec2(p.x*.62,p.y*1.15+.75);q.xy+=vec2(p.x*k-p.y*s,p.x*s+p.y*k)*iD.x;
      float f=iD.z;u=(position.xy*.49+.5+vec2(mod(f,2.),floor(f/2.)))*.5;c=iC;a=iD.w;c.a*=smoothstep(.6,2.2,-q.z);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform sampler2D t,n;varying vec2 u,w;varying vec4 c;varying float a,fi;
      void main(){
      if(fi>3.5){float r=length(w),k=(exp(-r*r*5.)*.6+exp(-r*r*40.)*.4)*smoothstep(1.,.7,r)*c.a;if(k<.003)discard;gl_FragColor=vec4(c.rgb,1.); // 번진 빛: 카메라 쪽으로 당겨 놓아 바닥이나 벽에 잘린 선이 생기지 않는다
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*k,0.);return;}
      if(fi>2.5){ // 총구 불꽃: 한 발마다 갈래가 다르게 찢어지고, 가운데만 희게 뜨겁다
        float sd=c.g,tm=c.r,ht=c.b,al=c.a;${JAG}gl_FragColor=vec4(o,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*k,k*.75);return;}
      if(fi>.5){ // 불길: 흐르는 무늬로 가장자리를 뜯어내고, 뜨거운 곳은 노랗게 식은 곳은 붉게, 끝에는 그을음으로 바꾼다
        float g=c.r,x=w.x,y=w.y;vec2 q=w*.2+vec2(c.g,c.g*3.7);float n1=texture2D(n,q+vec2(0.,-g*(fi>1.5?.55:.22))).r,n2=texture2D(n,q*2.6+vec2(g*.2,-g*(fi>1.5?1.3:.5))).r,s;
        if(fi>1.5){x+=(n1-.5)*(y+1.)*.9;s=1.-length(vec2(x*(1.05+.65*(y+.6)),(y+.35)*(y>-.35?.78:1.6)));}else s=1.-length(w);
        s+=(n1-.5)*1.15+(n2-.5)*.55-g*g*.95-.06;float k=smoothstep(0.,.26,s)*smoothstep(1.,.72,max(abs(w.x),abs(w.y)))*c.a,h=clamp(s*1.35,0.,1.)*c.b*(1.-g*.72);if(k<.01)discard;
        vec3 o=mix(vec3(.32,.025,.002),vec3(2.3,.42,.03),smoothstep(.04,.3,h));o=mix(o,vec3(4.6,1.75,.22),smoothstep(.28,.58,h));o=mix(o,vec3(8.,5.6,2.4),smoothstep(.6,1.,h));o=mix(o,vec3(.035,.028,.026),smoothstep(.62,1.,g)*smoothstep(.3,.05,h));
        gl_FragColor=vec4(o,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*k,k*mix(.92,.45,smoothstep(.25,.8,h)));return;}
      float k=texture2D(t,u).r*c.a;if(k<.004)discard;gl_FragColor=vec4(c.rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*k,k*(1.-a));}`,
    });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 10; scene.add(o);

    // 예광탄
    const tg = new THREE.BoxGeometry(1, 1, 1); tg.translate(0, 0, -.5);
    this.tr = new THREE.InstancedMesh(tg, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), TR);
    this.tr.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TR * 3), 3); this.tr.count = 0; this.tr.frustumCulled = false; this.tr.renderOrder = 9; scene.add(this.tr); this.trl = [];
    // 총알 줄기와 불티: 늘 화면을 보는 얇은 띠. 앞머리는 뜨겁고 꼬리로 갈수록 붉게 식으며 사라진다
    const sg = this.sg = new THREE.InstancedBufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); this.sA = new Float32Array(ST * 4); this.sB = new Float32Array(ST * 4); this.sC = new Float32Array(ST * 3);
    sg.setAttribute('iA', this.aA = A(this.sA, 4)); sg.setAttribute('iB', this.aB = A(this.sB, 4)); sg.setAttribute('iC', this.aS = A(this.sC, 3)); sg.instanceCount = 0;
    const sm = new THREE.Mesh(sg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iA,iB;attribute vec3 iC;varying vec2 u;varying vec3 c;varying float a,bl;
      void main(){vec3 p=(modelViewMatrix*vec4(iA.xyz,1.)).xyz,q=(modelViewMatrix*vec4(iB.xyz,1.)).xyz;float w0=iA.w;
      if(p.z>-.3&&q.z<-.3)p=mix(q,p,(-.3-q.z)/(p.z-q.z));if(q.z>-.3&&p.z<-.3)q=mix(p,q,(-.3-p.z)/(q.z-p.z));
      vec3 m=mix(p,q,position.x),s=cross(q-p,m);float l=length(s);s=l>1e-5?s/l:vec3(1.,0.,0.);vec3 f=normalize(cross(m,s));if(dot(f,q-p)<0.)f=-f;
      float B=step(2.,iB.w),w=max(w0,-m.z*mix(.0026,.0062,B));bl=B;u=vec2(position.x,position.y);c=iC;a=mix(iB.w*w0/w,iB.w-2.,B)*smoothstep(1.2,7.,-m.z);
      m+=s*position.y*w+f*(position.x*2.-1.)*w;gl_Position=projectionMatrix*vec4(m,1.);}`,
      fragmentShader: `varying vec2 u;varying vec3 c;varying float a,bl;
      void main(){float t=u.x,v=abs(u.y),h=smoothstep(1.,.93,t),b=pow(t,1.25)*h,g=exp(-v*v*5.)*(1.-v),k=exp(-v*v*42.);
      float e=clamp((g*.62+k)*b*a*1.5,0.,1.);if(e<.004)discard;vec3 o=mix(c*vec3(1.2,.5,.3),c*vec3(1.5,1.25,1.1),smoothstep(.1,.75,t));o=mix(o,c.g>c.r?vec3(.15,1.7,.55):vec3(2.6,1.45,.36),k*smoothstep(.6,.97,t)*.75);
      if(bl>.5){float q=smoothstep(.62,.2,v),z=smoothstep(.34,.0,v)*smoothstep(.45,.95,t);e=clamp((1.-smoothstep(.55,1.,v))*pow(t,.8)*h*a,0.,1.);if(e<.004)discard;o=mix(vec3(.12,.02,.0),mix(vec3(1.1,.2,.0),vec3(1.8,.6,.02),t),q);o=mix(o,vec3(3.4,1.9,.3),z);}
      gl_FragColor=vec4(o,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*e,e*.85);}`,
    })); sm.frustumCulled = false; sm.renderOrder = 9; scene.add(sm); this.em = []; this.st = [];
    // 레이저 포 광선: 총알처럼 밝은 하늘 앞에서도 푸른색이 남도록 그대로 칠한다
    const lg = new THREE.CylinderGeometry(.5, .5, 1, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.5); this.ln = [['#e9f7ff', 1], ['#3d9dff', .6], ['#1560ff', .28]].map(([c, op], i) => { const m = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, toneMapped: false, fog: false }), 24); m.count = 0; m.frustumCulled = false; m.renderOrder = 11 - i; scene.add(m); return m; }); this.lnl = [];
    // 부스터 불꽃: 뒤로 뻗는 원뿔. 바깥은 주황, 안쪽은 흰빛
    const jg = new THREE.CylinderGeometry(.05, .5, 1, 18, 7, true).translate(0, .5, 0).rotateX(Math.PI / 2), jc = new Float32Array(jg.attributes.position.count * 3); for (let i = 0; i < jc.length / 3; i++) { const k = Math.pow(1 - jg.attributes.position.getZ(i), 1.5); jc.set([k, k * (.35 + .65 * k), k * k * .8], i * 3); } jg.setAttribute('color', new THREE.BufferAttribute(jc, 3));
    this.jt = new THREE.InstancedMesh(jg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), JET); this.jt.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(JET * 3), 3); this.jt.count = 0; this.jt.frustumCulled = false; this.jt.renderOrder = 8; scene.add(this.jt);
    // 탄흔과 그을음, 기체 밑 그늘
    const mk = (tex, n, op) => { const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: op }), n); q.count = 0; q.frustumCulled = false; q.renderOrder = 2; scene.add(q); return q; };
    this.dec = mk(blot(), DEC, .85); this.di = 0; this.blob = mk(soft(), 40, .62);
    this.light = new THREE.PointLight('#ffb066', 0, 45, 1.6); scene.add(this.light); this.lt = 0;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._z = new THREE.Vector3(0, 0, 1); this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._col = new THREE.Color();
  }
  // o: 크기 a→b, 수명 l, 색, 투명도, 그림(0연기 1불빛 2불꽃 3고리), add 1이면 빛처럼 더한다
  add(x, y, z, vx, vy, vz, l, a, b, r, g, bl, al, tile = 0, add = 0, drag = 1, grav = 0) {
    if (this.n >= MAX) return; const i = this.n++; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.life[i] = this.max[i] = l; this.s0[i] = a; this.s1[i] = b; this.al[i] = al; this.drag[i] = drag; this.grav[i] = grav; this.spin[i] = (Math.random() - .5) * 1.6;
    this.d.set([a, Math.random() * 6.28, tile, add], i * 4); this.c.set([r, g, bl, al], i * 4);
  }
  kill(i) { const j = --this.n; if (i === j) return; for (const [a, k] of [[this.p, 3], [this.v, 3], [this.d, 4], [this.c, 4], [this.life, 1], [this.max, 1], [this.s0, 1], [this.s1, 1], [this.al, 1], [this.spin, 1], [this.drag, 1], [this.grav, 1]]) for (let q = 0; q < k; q++) a[i * k + q] = a[j * k + q]; }
  update(dt) {
    const { p, v, d, c } = this; this.burning(dt);
    for (let i = this.n - 1; i >= 0; i--) {
      const L = this.life[i] -= dt; if (L <= 0) { this.kill(i); continue; }
      const gr = this.grav[i] * (this.gm || 1), t = 1 - L / this.max[i], k = Math.exp(-this.drag[i] * dt), a = i * 3; v[a] *= k; v[a + 1] = v[a + 1] * k - gr * dt; v[a + 2] *= k;
      p[a] += v[a] * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt; if (this.grav[i] && p[a + 1] < .05) { p[a + 1] = .05; v[a + 1] *= -.4; }
      d[i * 4] = this.s0[i] + (this.s1[i] - this.s0[i]) * (1 - (1 - t) * (1 - t)); if (d[i * 4 + 2] > 3 && d[i * 4 + 2] < 7) { c[i * 4] = t; if (d[i * 4 + 2] < 5) d[i * 4 + 1] += this.spin[i] * dt; c[i * 4 + 3] = this.al[i] * Math.min(1, t * 12) * Math.min(1, (1 - t) * 3.5); continue; } d[i * 4 + 1] += this.spin[i] * dt; c[i * 4 + 3] = this.al[i] * (d[i * 4 + 3] ? 1 - t : Math.min(1, t * 8) * (1 - t));
    }
    this.g.instanceCount = this.n; for (const [a, k] of [[this.aP, 3], [this.aD, 4], [this.aC, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; }
    this.lnl = this.lnl.filter(t => (t.t += dt) < t.l); this.ln.forEach((m, i) => { this.lnl.forEach((t, j) => { const w = t.w * [.8, 2, 4][i] * Math.pow(1 - t.t / t.l, .7); this._q.setFromUnitVectors(this._a.set(0, 0, -1), t.d); this._m.compose(t.o, this._q, this._b.set(w, w, t.len)); m.setMatrixAt(j, this._m); }); m.count = this.lnl.length; if (m.count) m.instanceMatrix.needsUpdate = true; });
    let n = 0; this.sn = 0; this.trl = this.trl.filter(t => (t.t += dt) < t.l);
    for (const t of this.trl) {
      const L = t.len; if (t.flow) { this.streak(t.o, this._b.copy(t.d).multiplyScalar(L).add(t.o), t.w, t.c[0], 1); continue; } if (!t.beam) { const e = t.t / t.l * L, h = Math.max(0, e - t.n); if (t.g) this.streak(this._a.copy(t.d).multiplyScalar(Math.max(0, e - t.n * 2.6)).add(t.o), this._b.copy(t.d).multiplyScalar(e).add(t.o), t.w * 1.5, t.c[1], .3); this.streak(this._a.copy(t.d).multiplyScalar(h).add(t.o), this._b.copy(t.d).multiplyScalar(e).add(t.o), t.w * 2.3, t.c[1], t.g ? t.k + 2 : t.k); continue; }
      if (n >= TR) break; const h = 0, e = L, w = t.w * (1 - t.t / t.l);
      this._b.copy(t.d).multiplyScalar(h).add(t.o); this._q.setFromUnitVectors(this._a.set(0, 0, -1), t.d);
      this._m.compose(this._b, this._q, this._a.set(w, w, Math.max(.1, e - h))); this.tr.setMatrixAt(n, this._m); this.tr.setColorAt(n, this._col.copy(t.c).multiplyScalar(t.beam ? 1 - t.t / t.l : 1)); n++;
    }
    for (const t of this.st) this.streak(t.a, t.b, t.w, t.c, 3);
    this.em = this.em.filter(t => { if ((t.t += dt) >= t.l) return false; const k = Math.exp(-1.5 * dt); t.v.multiplyScalar(k); t.v.y -= 22 * (this.gm || 1) * dt; t.p.addScaledVector(t.v, dt); if (t.p.y < .04) { t.p.y = .04; t.v.y *= -.35; } this.streak(this._a.copy(t.p).addScaledVector(t.v, -.026), t.p, t.w, EMBER, Math.min(1, (1 - t.t / t.l) * 1.8)); return true; });
    this.sg.instanceCount = this.sn; for (const [a, k] of [[this.aA, 4], [this.aB, 4], [this.aS, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.sn * k); a.needsUpdate = true; }
    this.tr.count = n; this.tr.instanceMatrix.needsUpdate = this.tr.instanceColor.needsUpdate = true;
    this.lt = Math.max(0, this.lt - dt); this.light.intensity = this.lt > 0 ? this.lp * (this.lt / this.lm) : 0;
  }
  // 불길 한 덩이. up이면 위로 솟는 불꽃 혀, 아니면 구르는 불덩이
  fire(x, y, z, vx, vy, vz, l, a, b, heat = 1, al = .9, up = 0, drag = 1.6, grav = -4) { this.add(x, y, z, vx, vy, vz, l, a, b, 0, Math.random(), heat, al, up ? 5 : 4, 0, drag, grav); }
  // 불이 옮겨붙은 자리: 잠깐 타다가 꺼진다. 가까운 곳이면 새로 만들지 않고 이어 태운다
  burn(p, t = 1.6) { const o = this.bn.find(q => q.p.distanceToSquared(p) < 1.7); if (o) { o.t = Math.max(o.t, t); return; } if (this.bn.length > 23) this.bn.shift(); this.bn.push({ p: p.clone(), t }); }
  burning(dt) { this.bn = this.bn.filter(o => { if (Math.random() < dt * 13) { const s = Math.min(1, o.t) * (.55 + Math.random() * .75); this.fire(o.p.x + R() * .7, o.p.y + .05, o.p.z + R() * .7, R() * .3, 1 + Math.random(), R() * .3, .35 + Math.random() * .35, s * .7, s, .95, .9, 1, .5, -1.5); } return (o.t -= dt) > 0; }); }
  flames() { this.jt.count = 0; }
  flame(o, d, len, w, r, g, b) { const n = this.jt.count; if (n >= JET) return; this._q.setFromUnitVectors(this._z, d); this._m.compose(o, this._q, this._a.set(w, w, len)); this.jt.setMatrixAt(n, this._m); this.jt.instanceColor.setXYZ(n, r, g, b); this.jt.count = n + 1; this.jt.instanceMatrix.needsUpdate = this.jt.instanceColor.needsUpdate = true; }
  lance(o, d, len, w, l) { if (this.lnl.length < 24) this.lnl.push({ o: o.clone(), d: d.clone(), len, w, l, t: 0 }); }
  glow(p, s, l = .08) { this.add(p.x, p.y, p.z, 0, 0, 0, l, s * 2.2, s * 1.8, .02, .22, 1.3, .6, 1, 0); this.add(p.x, p.y, p.z, 0, 0, 0, l, s * 1.5, s * 1.2, .02, .35, 3, .8, 1, 1); this.add(p.x, p.y, p.z, 0, 0, 0, l, s * .6, s * .5, .8, 2.4, 6, 1, 1, 1); }
  burst(p, s) { const R = () => Math.random() * 2 - 1; this.glow(p, 2.2 * s, .16); this.add(p.x, p.y, p.z, 0, 0, 0, .28, s, 4.2 * s, .25, .9, 3.2, .7, 3, 1); this.flash(p.x, p.y, p.z, 200 * s, .22, '#4aa8ff'); for (let i = 0; i < 16 * s; i++) this.add(p.x, p.y, p.z, R() * 15, R() * 12 + 3, R() * 15, .25 + Math.random() * .3, .2, .04, .5, 1.8, 6, 1, 1, 1, 1.4, 16); }
  flash(x, y, z, pow, t, c = '#ffb066') { if (this.light.intensity > pow) return; this.light.color.set(c); this.light.position.set(x, y, z); this.lp = pow; this.lt = this.lm = t; }
  tracer(o, d, len, c, w = .07) { this.trl.push({ o: o.clone(), d: d.clone(), len, t: 0, l: Math.max(.055, Math.min(len, 150) / 190 + Math.max(0, len - 150) / 500), c, w, n: 8 + Math.random() * 5, k: .85 + Math.random() * .15, g: 1 }); } // 길이와 밝기를 한 발마다 다르게
  streak(a, b, w, c, k) { const i = this.sn; if (i >= ST) return; this.sn++; this.sA.set([a.x, a.y, a.z, w], i * 4); this.sB.set([b.x, b.y, b.z, k], i * 4); this.sC.set([c.r, c.g, c.b], i * 3); }
  ember(x, y, z, vx, vy, vz, l, w = .05) { if (this.em.length < 420) this.em.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), t: 0, l, w }); }
  beam(o, d, len, c, w = .35, l = .4) { this.trl.push({ o: o.clone(), d: d.clone(), len, t: 0, l, c, w, beam: 1 }); }
  // 수리: 손에서 상대로 흐르는 초록 줄기, 닿은 자리의 용접 불똥과 옅은 연기
  weld(o, p, d, l, n) {
    const r = Math.random; this.trl.push({ o: o.clone(), d: d.clone(), len: l, t: 0, l: .07, c: MEND, w: .24, flow: 1 }); this.trl.push({ o: o.clone(), d: d.clone(), len: l, t: 0, l: Math.max(.05, l / 48), c: MEND, w: .17, n: 3, k: 1 });
    this.add(o.x, o.y, o.z, 0, 0, 0, .07, .5, .3, .15, 1.9, .7, .7, 1, 1); this.add(p.x, p.y, p.z, 0, 0, 0, .06, .5 + r() * .8, .3, 2.2, 4.2, 2.6, 1, 2, 1); this.add(p.x, p.y, p.z, 0, 0, 0, .1, 1.5, 1.1, .1, 1.1, .4, .55, 1, 1);
    for (let i = 0; i < 3; i++) this.ember(p.x, p.y, p.z, n.x * 4 + R() * 6, 2 + r() * 6, n.z * 4 + R() * 6, .25 + r() * .4, .045);
    if (r() < .35) this.add(p.x, p.y, p.z, n.x + R() * .5, 1.6, n.z + R() * .5, .9, .3, 1.3, .5, .54, .52, .3, 0, 0, 1.5); if (r() < .5) this.add(p.x + R() * 1.4, p.y - 1 + r() * 2, p.z + R() * 1.4, 0, 2.2, 0, .7, .26, .06, .4, 3.4, 1.4, 1, 1, 1); this.flash(p.x + n.x, p.y + .5, p.z + n.z, 12 + r() * 26, .06, '#8dffc0');
  }
  mended(p, c) { this.add(p.x, p.y + c.h * .5, p.z, 0, 0, 0, .5, c.r, c.r * 3.4, .3, 2.6, 1, .8, 3, 1); for (let i = 0; i < 26; i++) { const a = i * .24, r = c.r * 1.1; this.add(p.x + Math.cos(a) * r, p.y + .3 + Math.random() * c.h * .5, p.z + Math.sin(a) * r, 0, 3 + Math.random() * 3, 0, .7 + Math.random() * .4, .3, .05, .4, 3.6, 1.5, 1, 1, 1); } }
  // 들이받은 순간: 번쩍임, 퍼지는 고리, 앞으로 쏟아지는 불똥과 먼지
  crash(p, x, z) {
    this.flash(p.x, p.y, p.z, 60, .14, '#ffd9a0'); this.add(p.x, p.y, p.z, 0, 0, 0, .09, 1.5, .7, 3.6, 2.2, .9, .9, 2, 1); this.add(p.x, p.y, p.z, 0, 0, 0, .3, .8, 6.5, 1.7, 1.1, .55, .6, 3, 1);
    for (let i = 0; i < 46; i++) { const k = 6 + Math.random() * 20, s = R() * 17; this.ember(p.x, p.y + R() * .8, p.z, x * k - z * s, R() * 10 + 8, z * k + x * s, .25 + Math.random() * .5, .06); }
    for (let i = 0; i < 9; i++) this.add(p.x + R() * .8, p.y + R(), p.z + R() * .8, x * 7 + R() * 5, 1 + Math.random() * 2, z * 7 + R() * 5, .8 + Math.random() * .4, .6, 2.6, .5, .45, .4, .42, 0, 0, 2.5);
    this.dust(p.x, p.y - 3.2, p.z, 2.4);
  }
  mark(x, y, z, n, s) { this._q.setFromUnitVectors(this._z, n); this._m.compose(this._a.set(x, y, z).addScaledVector(n, .03), this._q, this._b.set(s, s, s)); this.dec.setMatrixAt(this.di % DEC, this._m); this.di++; this.dec.count = Math.min(DEC, this.di); this.dec.instanceMatrix.needsUpdate = true; }
  shade(i, x, y, z, s) { this._m.makeRotationX(-Math.PI / 2).scale(this._a.set(s, s, s)).setPosition(x, y + .06, z); this.blob.setMatrixAt(i, this._m); this.blob.count = i + 1; this.blob.instanceMatrix.needsUpdate = true; }

  spark(x, y, z, n, k = 5, metal = 0) {
    for (let i = 0; i < k; i++) this.ember(x, y, z, (n.x + R()) * 9, (n.y + R() + .3) * 9, (n.z + R()) * 9, .15 + Math.random() * .3);
    this.add(x, y, z, 0, 0, 0, .07, metal ? .6 : .4, .15, 3.2, 1.5, .5, .9, 2, 1);
    if (!metal) this.add(x + n.x * .3, y + n.y * .3, z + n.z * .3, n.x * 2 + R(), n.y * 2 + .6, n.z * 2 + R(), .7, .3, 1.2, .5, .43, .37, .5, 0, 0, 2);
  }
  halo(x, y, z, s, l, al, r = 1.5, g = .62, b = .16, add = 1) { this.add(x, y, z, 0, 0, 0, l, s, s * .8, r, g, b, al, 7, add); }
  seen(x, y, z) { const c = this.cam; if (!c) return true; const d = this._b.set(x, y, z).sub(c.position), l = d.length(); return this.wall(c.position, d.divideScalar(l || 1), l) > l - 3; } // 큰 번진 빛은 벽 뒤에서 새어 나오지 않게 한다
  jag(x, y, z, d, v, l, a, b, h = 1) { this.add(x, y, z, d.x * v, d.y * v, d.z * v, l, a, b, 0, Math.random(), h, 1, 6, 0, 1); }
  muzzle(p, d, s) { // 불꽃은 한 발마다 크기와 갈래가 다르고, 앞으로 갈수록 작고 붉다. 연발총은 가끔 옅은 연기를 남긴다
    const z = s * (.7 + Math.random() * .6); this.jag(p.x, p.y, p.z, d, 2, .05, z * .95, z * .7, 1); this.halo(p.x + d.x * z * .4, p.y + d.y * z * .4, p.z + d.z * z * .4, z * 3.4, .06, .42);
    for (let i = 1; i < 4; i++) this.fire(p.x + d.x * z * .4 * i, p.y + d.y * z * .4 * i, p.z + d.z * z * .4 * i, d.x * 8, d.y * 8, d.z * 8, .05 + Math.random() * .035, z * (.62 - i * .12), z * .24, 1.15 - i * .12, 1, 0, 1, 0);
    if (Math.random() < .4) this.ember(p.x, p.y, p.z, d.x * 22 + R() * 5, d.y * 22 + R() * 4, d.z * 22 + R() * 5, .12 + Math.random() * .12, .03);
    if (s <= 1 && Math.random() < .3) this.add(p.x, p.y, p.z, d.x * 5 + R(), d.y * 5 + .8, d.z * 5 + R(), .5, .18, .8, .5, .47, .43, .22, 0, 0, 3);
    if (s > 1) for (let i = 0; i < 5; i++) this.add(p.x, p.y, p.z, d.x * (4 + i * 4) + R() * 2, d.y * 8 + R() * 2, d.z * (4 + i * 4) + R() * 2, .8, .5, 1.8, .62, .56, .5, .4, 0, 0, 3); }
  boom(x, y, z, s) { // 번쩍임 → 구르는 불덩이 → 그을음 순서. 번진 빛은 화면 전체를 다시 그리지 않고 큰 빛 두 장으로 낸다
    const r = Math.random, K = Math.round(5 + 4 * s), low = y < 3 * s + 1; this.flash(x, y + 1, z, 420 * s, .42, '#ff9a48');
    if (low) for (let i = 0; i < 8; i++) { const a = i * .785 + r() * .5, q = (11 + r() * 5) * s; this.add(x, Math.max(.3, y - s), z, Math.cos(a) * q, .8, Math.sin(a) * q, .6 + r() * .3, .5 * s, 2 * s, .46, .39, .32, .34, 0, 0, 3.5); }
    for (let i = 0; i < K; i++) { const a = R() * 6 * s, b = r() * 7 * s, c = R() * 6 * s; this.add(x + a * .08, y, z + c * .08, a, b + 1.5, c, 1.3 + r() * 1.2, .6 * s, 3 * s, .12, .105, .1, .66, 0, 0, 2.6, -1.6); }
    for (let i = 0; i < K + 3; i++) { const a = R() * 13 * s, b = (r() * 1.5 - .3) * 9 * s, c = R() * 13 * s; this.fire(x, y + .2, z, a, b, c, .5 + r() * .45, .9 * s, (2.1 + r() * .9) * s, 1.15, 1, 0, 5, -3); }
    this.jag(x, y, z, this._a.set(0, 0, 0), 0, .09, 3.4 * s, 4.4 * s, 1.25); if (this.seen(x, y + 1, z)) { this.halo(x, y + .4, z, 10 * s, .13, .6, 1.9, 1, .45, 2); this.halo(x, y + .6 * s, z, 8 * s, .55, .5, 1.5, .5, .09, 2); } this.add(x, y, z, 0, 0, 0, .2, s, 6 * s, 2, 1.2, .7, .4, 3, 1);
    for (let i = 0; i < 10 + 8 * s; i++) this.ember(x, y, z, R() * 28 * s, r() * 22 * s, R() * 28 * s, .4 + r() * .6, .04 + r() * .05);
  }
  // 미사일 꼬리: 흐릿하고 어두운 연기가 지나온 길을 따라 이어진다. s에 남은 거리를 기억해 빠르기와 상관없이 고르게 놓는다
  trail(s, d, l) {
    for (s.gap = (s.gap || 0) + l; s.gap > 1.2; s.gap -= 1.2) { const x = s.p.x - d.x * s.gap, y = s.p.y - d.y * s.gap, z = s.p.z - d.z * s.gap; this.add(x, y, z, R() * .35, .35 + Math.random() * .3, R() * .35, 1.5 + Math.random() * .4, .55, 2.1, .17, .165, .18, .44, 1, 0, .6); }
    this.add(s.p.x, s.p.y, s.p.z, 0, 0, 0, .05, .6, .4, 5, 2.4, .8, 1, 1, 1);
  }
  dust(x, y, z, s) { for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; this.add(x, y + .2, z, Math.cos(a) * 4 * s, .6, Math.sin(a) * 4 * s, .7, .4 * s, 1.5 * s, .55, .45, .37, .28, 0, 0, 3); } }
}
const EMBER = new THREE.Color(1, .46, .1);
const R = () => (Math.random() - .5) * 2;

function cv(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); return c; }
function atlas() { // 128px 그림 4장: 0연기 1불빛 2불꽃 3고리 (캔버스는 위아래가 뒤집혀 올라간다)
  const c = cv(256, x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'lighter';
    const cell = (f, fn) => { x.save(); x.beginPath(); x.rect((f % 2) * 128, 128 - Math.floor(f / 2) * 128, 128, 128); x.clip(); x.translate((f % 2) * 128 + 64, 192 - Math.floor(f / 2) * 128); fn(); x.restore(); };
    const rg = (a, b, r, k) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
    cell(0, () => { for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, r = Math.random() * 34; rg(Math.cos(a) * r, Math.sin(a) * r, 12 + Math.random() * 16, .2); } });
    cell(1, () => { rg(0, 0, 62, .55); rg(0, 0, 26, 1); });
    cell(2, () => { rg(0, 0, 40, .7); for (let i = 0; i < 7; i++) { x.save(); x.rotate(i * .9 + Math.random() * .5); x.scale(1, .13); rg(18, 0, 42, .9); x.restore(); } });
    cell(3, () => { const g = x.createRadialGradient(0, 0, 30, 0, 0, 62); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.75, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); });
  });
  return new THREE.CanvasTexture(c);
}
// 이어 붙여도 티가 나지 않는 잡음 무늬. 불길의 모양을 뜯는 데 쓴다
export function noise() {
  const N = 128, o = new Uint8Array(N * N * 4), G = [4, 8, 16, 32].map(k => Float32Array.from({ length: k * k }, Math.random)); const sm = t => t * t * (3 - 2 * t);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0, w = .5; G.forEach((g, q) => { const k = 4 << q, x = i / N * k, y = j / N * k, a = x | 0, b = y | 0, u = sm(x - a), t = sm(y - b), A = (m, n) => g[(m % k) + (n % k) * k]; v += w * ((A(a, b) * (1 - u) + A(a + 1, b) * u) * (1 - t) + (A(a, b + 1) * (1 - u) + A(a + 1, b + 1) * u) * t); w *= .55; }); const e = Math.max(0, Math.min(255, ((v / 1.02 - .5) * 1.7 + .5) * 255)); o.set([e, e, e, 255], (i + j * N) * 4); }
  const t = new THREE.DataTexture(o, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const soft = () => new THREE.CanvasTexture(cv(64, x => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(10,8,12,1)'); g.addColorStop(1, 'rgba(10,8,12,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
const blot = () => new THREE.CanvasTexture(cv(64, x => { for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = Math.random() * 17, q = 3 + Math.random() * 10, g = x.createRadialGradient(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 0, 32 + Math.cos(a) * r, 32 + Math.sin(a) * r, q); g.addColorStop(0, 'rgba(14,11,10,.35)'); g.addColorStop(1, 'rgba(14,11,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } }));
