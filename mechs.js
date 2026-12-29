// 기체 6종: 능력치, 모양, 움직임
import * as THREE from 'three';
import { Builder, col, tint } from './geo.js';

export const CLASSES = [
  {
    id: 'falcon', name: '글리치', type: '소형', desc: '빠른 발과 기관포. 측면으로 돌아 뒤를 칩니다.', perk: { name: '가속 사격', text: '부스터를 쓴 뒤 2초 동안 연사 속도 40% 증가' }, power: .6,
    hp: 280, speed: 13, boost: 30, boostMax: 100, jet: true, r: 1.55, h: 4.7, eye: 3.95, turn: 1,
    main: { name: '30mm 기관포', kind: 'gun', dmg: 9, rate: .095, mag: 60, reload: 1.9, spread: .011, range: 150 },
    sub: { name: '유도탄 4연장', kind: 'missile', n: 4, dmg: 26, cd: 7, splash: 3.5 },
    legs: { n: 2, a: 1.25, b: 1.45, hip: 1.95, w: .85, bend: -1, stride: 1.5, foot: .28 },
  },
  {
    id: 'bear', name: '모놀리스', type: '중형', desc: '두꺼운 장갑과 대포. 정면 싸움을 버팁니다.', perk: { name: '버티기', text: '멈춰 서면 받는 피해 30% 감소' }, power: .8,
    hp: 450, speed: 9, boost: 21, boostMax: 70, jet: true, r: 1.85, h: 5.3, eye: 4.35, turn: .8,
    main: { name: '120mm 활강포', kind: 'cannon', dmg: 58, rate: .95, mag: 6, reload: 2.6, spread: .004, speed: 130, splash: 5 },
    sub: { name: '로켓 일제사격', kind: 'rocket', n: 8, dmg: 20, cd: 10, splash: 4 },
    legs: { n: 2, a: 1.2, b: 1.25, hip: 2.05, w: 1.2, bend: 1, stride: 1.3, foot: .35 },
  },
  {
    id: 'heron', name: '제로사이트', type: '저격형', desc: '레일건으로 멀리서 쏩니다. 부스터로 위로 떠올라 옥상까지 오릅니다.', perk: { name: '표적 표시', text: '맞힌 적의 위치를 5초 동안 팀 전체에 표시' }, power: .9,
    hp: 255, speed: 10.5, boost: 0, boostMax: 100, jet: true, lift: true, r: 1.8, h: 4.5, eye: 3.75, turn: .9,
    main: { name: '레일건', kind: 'rail', dmg: 125, rate: 1.35, mag: 5, reload: 2.8, spread: .02, range: 260 },
    sub: { name: '조준경', kind: 'zoom', cd: 0 },
    pod: { name: '유도탄 2연장', kind: 'missile', n: 2, dmg: 26, cd: 10, splash: 3.5 },
    legs: { n: 4, a: 1.35, b: 1.9, hip: 1.95, w: .75, bend: 1, stride: 1.1, foot: .12 },
  },
  {
    id: 'rhino', name: '번아웃', type: '강습형', desc: '보조 버튼을 한 번 누르면 양팔 방패를 모아 정면 피해를 90% 막고, 다시 누르면 풉니다. 불길을 뿜을 때는 잠깐 열립니다. 순간 부스터로 들이받고, 좌우로 피합니다.', perk: { name: '전투 회복', text: '적을 격파하면 내구도 90 회복' }, power: 1,
    hp: 540, speed: 13, boost: 32, boostMax: 102, dash: { v: 48, t: .28, cost: 34 }, jet: true, r: 1.75, h: 4.8, eye: 3.95, turn: 1,
    main: { name: '화염방사기', kind: 'flame', dmg: 234, rate: .05, mag: 120, reload: 2, spread: .012, range: 17 },
    sub: { name: '방패 모드', kind: 'shield', cd: 0 },
    pod: { name: '유도탄 2연장', kind: 'missile', n: 2, dmg: 26, cd: 10, splash: 3.5 },
    legs: { n: 2, a: 1.2, b: 1.3, hip: 1.95, w: 1.05, bend: 1, stride: 1.4, foot: .32 },
  },
  {
    id: 'otter', name: '리부트', type: '정비형', desc: '모았다가 쏘는 푸른 레이저 포를 듭니다. 수리 광선으로 아군을 고치고, 드론 2대가 곁을 지킵니다.', perk: { name: '정비 구역', text: '12m 안의 아군과 자신을 초당 1.5% 수리' }, power: .5,
    hp: 320, speed: 11.5, boost: 25, boostMax: 90, jet: true, r: 1.6, h: 4.7, eye: 3.9, turn: 1,
    main: { name: '레이저 포', kind: 'laser', dmg: 110, low: 14, charge: 1, splash: 3.5, rate: .35, mag: 8, reload: 2, spread: .002, range: 140 },
    sub: { name: '수리 광선', kind: 'repair', cd: 0, heal: 42, range: 26 },
    pod: { name: '유도탄 2연장', kind: 'missile', n: 2, dmg: 26, cd: 10, splash: 3.5 },
    legs: { n: 2, a: 1.15, b: 1.3, hip: 1.9, w: .95, bend: 1, stride: 1.4, foot: .3 },
  },
  {
    id: 'turtle', name: '오버로드', type: '포격형', desc: '보조 버튼으로 시즈 모드에 들어가 쌍열 기관총 500발을 퍼붓습니다. 시즈 중에는 움직일 수 없습니다.', perk: { name: '거물 사냥', text: '시즈 모드 탄환이 보스에게 2배 피해, 정면 피해 30% 감소' }, power: .95,
    hp: 420, speed: 8.5, boost: 19, boostMax: 60, jet: true, r: 1.95, h: 4.7, eye: 3.85, turn: .8,
    main: { name: '20mm 기관총', kind: 'gun', dmg: 8, rate: .11, mag: 80, reload: 2.2, spread: .013, range: 130 },
    siege: { name: '시즈 기관총', kind: 'gun', dmg: 7, rate: .05, mag: 500, reload: 5, spread: .011, range: 170 },
    sub: { name: '시즈 모드', kind: 'siege', cd: 0 },
    pod: { name: '유도탄 2연장', kind: 'missile', n: 2, dmg: 26, cd: 10, splash: 3.5 },
    legs: { n: 4, a: 1.3, b: 1.7, hip: 1.9, w: .95, bend: 1, stride: 1.05, foot: .14 },
  },
];

const TEAM = [ // 몸체는 군용 도색, 팀 색은 표식으로
  { main: col('#7f8a90', 1.3), sub: col('#a9ab9f', 1.3), mark: col('#3f86d8', 1.9) },
  { main: col('#86594a', 1.35), sub: col('#6f6a5c', 1.3), mark: col('#d23a24', 1.9) },
];
const GUN = col('#555c63', 1.2), DARK = col('#2c3035', 1.2), STEEL = col('#a3abb1', 1.3), RUB = col('#303236', 1.2);
const EYE = [col('#7fe9ff', 5), col('#ff7a3c', 5)], HOT = col('#c8501c', 1.1), FIX = col('#5cff9a', 4), BLU = col('#1f74ff', 3.2), WHT = col('#d5d6cc', 1.25), TUBE = col('#54281a'), NOZ = col('#2c1a14');

// 부품별 원점: torso=허리, arm=어깨, thigh=고관절, shin=무릎, foot=발목. 앞은 -z
function build(cls, t) {
  const T = TEAM[t], M = T.main, S = T.sub, K = T.mark, E = EYE[t], out = {};
  const part = (name, fn) => { const b = new Builder(.3); b.hull = true; fn(b); extra(b, cls, name, T); out[name] = b.geometry(); };

  if (cls === 'falcon') {
    part('hips', b => b.box(1.1, .55, .9, GUN, { c: .12 }).box(.6, .4, 1.3, DARK, { y: -.1 }).both(s => b.cyl(.36, .36, .4, STEEL, { x: s * .75, ry: Math.PI / 2 })));
    part('torso', b => {
      b.cyl(.55, .6, .35, DARK, { up: 1, y: .15 });
      b.box(1.7, .7, 1.9, M, { y: .65, z: -.1, c: .16, tx: 1.12 });
      b.box(1.25, .75, 1.6, M, { y: 1.3, z: -.35, c: .2, tx: .62, tz: .6, sz: .22 });          // 머리덮개
      b.box(.95, .34, .5, S, { y: .62, z: -1.35, c: .1, rx: .25 });                               // 부리
      b.box(.5, .22, .9, K, { y: .92, z: -1.18, c: .08, rx: .35 });
      b.box(.86, .13, .12, E, { y: 1.3, z: -1.06, c: .02, rx: -.35 });                           // 눈
      b.box(1.3, 1, .7, GUN, { y: .95, z: .95, c: .12 });
      b.both(s => {
        b.box(.16, 1.5, .85, S, { x: s * .72, y: 1.75, z: 1.05, rx: -.45, rz: -s * .3, c: .05, tz: .45 }); // 날개판
        b.box(.17, .5, .5, K, { x: s * .93, y: 2.25, z: 1.35, rx: -.45, rz: -s * .3, c: .05, tz: .5 });
        b.cyl(.22, .32, .6, DARK, { x: s * .42, y: .65, z: 1.45, cap2: NOZ });
        b.box(.5, .5, .8, S, { x: s * 1.02, y: .95, z: -.05, c: .1 });
        b.box(.12, .3, .5, DARK, { x: s * .87, y: .5, z: -.75 });
      });
      b.cyl(.03, .03, 1.1, STEEL, { up: 1, x: .35, y: 2.2, z: .6, n: 5 });
    });
    part('armR', b => {
      b.box(.55, .6, .7, M, { x: .2, c: .12 }); b.box(.42, .44, 1.2, GUN, { x: .25, y: -.18, z: -.75, c: .07 });
      b.box(.5, .62, .8, DARK, { x: .25, y: -.45, z: -.5, c: .08 });
      for (let i = 0; i < 3; i++) { const a = i * 2.094; b.cyl(.07, .07, 1.5, STEEL, { x: .25 + Math.cos(a) * .12, y: -.16 + Math.sin(a) * .12, z: -1.95, n: 7 }); }
      b.cyl(.23, .23, .14, GUN, { x: .25, y: -.16, z: -1.6 }); b.cyl(.23, .23, .12, S, { x: .25, y: -.16, z: -2.45 });
      b.box(.2, .2, .4, K, { x: .25, y: .1, z: -.95, c: .04 });
    });
    part('armL', b => {
      b.box(.55, .6, .7, M, { x: -.2, c: .12 }); b.box(.8, .72, 1.3, S, { x: -.3, y: -.12, z: -.55, c: .1 });
      for (const x of [-.48, -.12]) for (const y of [.06, -.3]) b.cyl(.13, .13, .14, DARK, { x, y, z: -1.22, n: 8, cap: TUBE });
      b.box(.82, .1, .3, K, { x: -.3, y: .22, z: -.3, c: .02 });
    });
  }

  if (cls === 'bear') {
    part('hips', b => b.box(1.7, .7, 1.3, GUN, { c: .14 }).box(1, .55, 1.6, DARK, { y: -.12 }).both(s => b.cyl(.48, .48, .5, STEEL, { x: s * 1.05, ry: Math.PI / 2 })));
    part('torso', b => {
      b.cyl(.85, .9, .4, DARK, { up: 1, y: .2 });
      b.box(2.7, 1.5, 2.2, M, { y: 1.15, c: .26, tx: .92, tz: .86 });
      b.box(1.9, .8, .5, S, { y: .85, z: -1.12, c: .14, rx: -.15 });
      b.box(1.1, .22, .55, K, { y: 1.45, z: -1.06, c: .05 });
      b.box(1.15, .62, 1, S, { y: 2.12, z: -.35, c: .16, tx: .75, tz: .7 });
      b.box(.75, .14, .12, E, { y: 2.12, z: -.8, c: .02 });
      b.box(1.9, 1.35, .75, GUN, { y: 1.25, z: 1.25, c: .12 });
      b.both(s => {
        b.box(1.05, 1.05, 1.6, M, { x: s * 1.62, y: 1.75, c: .2, rz: -s * .12, tx: .85 });
        b.box(1.0, .16, 1.62, K, { x: s * 1.62, y: 1.4, rz: -s * .12, c: .03 });
        b.cyl(.3, .4, .5, DARK, { x: s * .55, y: .95, z: 1.75, cap2: NOZ });
        b.cyl(.13, .13, 1, STEEL, { up: 1, x: s * .78, y: 2.2, z: 1.15, n: 8 });
      });
      b.box(1.1, .75, 1.5, GUN, { x: 1.35, y: 2.62, z: .15, c: .1 });                              // 로켓통
      for (let i = 0; i < 8; i++) b.cyl(.11, .11, .1, DARK, { x: .99 + (i % 4) * .24, y: 2.45 + (i >> 2) * .3, z: -.62, n: 8, cap: TUBE });
    });
    part('armR', b => {
      b.box(.8, .85, .95, M, { x: .3, c: .16 }); b.box(.8, .85, 1.5, GUN, { x: .35, y: -.2, z: -.95, c: .12 });
      b.box(.86, .3, .9, S, { x: .35, y: .16, z: -.95, c: .08 });
      b.cyl(.2, .26, 2.1, STEEL, { x: .35, y: -.2, z: -2.6 }); b.cyl(.34, .34, .5, GUN, { x: .35, y: -.2, z: -3.55, cap: STEEL }).cyl(.22, .22, .04, DARK, { x: .35, y: -.2, z: -3.8, cap: col('#070809') });
      b.cyl(.36, .36, .1, K, { x: .35, y: -.2, z: -3.3 });
    });
    part('armL', b => {
      b.box(.8, .85, .95, M, { x: -.3, c: .16 }); b.box(.75, .8, 1.3, GUN, { x: -.35, y: -.25, z: -.8, c: .12 });
      b.box(.25, 1.5, 1.7, S, { x: -.85, y: -.2, z: -.6, c: .08, tz: .85 }); b.box(.27, .3, 1.5, K, { x: -.86, y: .25, z: -.6, c: .03 });
      for (const y of [.05, -.25, -.55]) b.box(.22, .2, .6, STEEL, { x: -.35, y, z: -1.6, c: .05 });
    });
  }

  if (cls === 'heron') {
    part('hips', b => {
      b.cyl(1, 1.1, .5, GUN, { up: 1, n: 8 }); b.cyl(.7, .75, .7, DARK, { up: 1, n: 8 });
      for (const x of [1, -1]) for (const z of [1, -1]) b.cyl(.34, .34, .5, STEEL, { x: x * .75, z: z * .75, ry: x * z * Math.PI / 4 + Math.PI / 2, n: 9 });
    });
    part('torso', b => {
      b.cyl(.6, .65, .3, DARK, { up: 1, y: .3 });
      b.box(1.3, .85, 2.3, M, { y: .9, z: .1, c: .2, tx: .85, tz: .9 });
      b.box(.85, .6, 1.2, S, { y: 1.55, z: -.25, c: .18, tx: .65, tz: .65 });
      b.cyl(.2, .24, .5, GUN, { y: 1.6, z: -.95 }); b.cyl(.15, .15, .06, E, { y: 1.6, z: -1.21, cap: E });
      b.cyl(.09, .11, .3, GUN, { x: .32, y: 1.5, z: -.85, n: 8 }); b.cyl(.06, .06, .05, E, { x: .32, y: 1.5, z: -1.01, n: 8, cap: E });
      b.box(.9, .7, .9, GUN, { y: 1.05, z: 1.35, c: .12 });
      b.box(.24, .3, 2.1, K, { y: 1.33, z: .5, c: .05 });
      b.both(s => { b.box(.14, .9, 1.3, S, { x: s * .78, y: 1.0, z: .5, c: .05, rz: s * .15, tz: .6 }); b.cyl(.05, .02, 1.7, STEEL, { up: 1, x: s * .35, y: 2.3, z: 1.4, n: 5 }); });
    });
    part('armR', b => {
      b.box(.5, .55, .8, M, { x: .15, c: .1 }); b.box(.55, .7, 2, GUN, { x: .2, y: -.05, z: -.6, c: .1 });
      b.box(.6, .3, 1.1, S, { x: .2, y: .28, z: -.5, c: .08 });
      b.both(s => b.box(.1, .3, 3.6, STEEL, { x: .2 + s * .16, y: -.05, z: -3.2, c: .03 }));
      for (let i = 0; i < 5; i++) b.box(.48, .44, .16, i % 2 ? DARK : GUN, { x: .2, y: -.05, z: -1.8 - i * .7, c: .04 });
      b.box(.08, .08, 3.2, E, { x: .2, y: -.05, z: -3.1, c: 0 }); b.box(.44, .44, .3, GUN, { x: .2, y: -.05, z: -4.9, c: .06 }).box(.47, .47, .07, K, { x: .2, y: -.05, z: -4.68, c: .03 }).box(.16, .16, .02, DARK, { x: .2, y: -.05, z: -5.06, c: 0 });
    });
    part('armL', b => { b.box(.5, .55, .8, M, { x: -.15, c: .1 }); b.box(.4, .8, 1.1, S, { x: -.3, y: -.25, z: -.2, c: .1 }); b.box(.42, .12, .9, K, { x: -.3, y: .05, z: -.2, c: .02 }); });
  }

  if (cls === 'rhino') {
    part('hips', b => b.box(1.4, .65, 1.1, GUN, { c: .14 }).box(.8, .5, 1.5, DARK, { y: -.12 }).both(s => b.cyl(.42, .42, .5, STEEL, { x: s * .9, ry: Math.PI / 2 })));
    part('torso', b => {
      b.cyl(.7, .75, .35, DARK, { up: 1, y: .18 });
      b.box(2.1, 1.25, 2.1, M, { y: .98, z: .05, c: .24, tx: .85, tz: .8, sz: .15 });
      b.box(1.5, .95, .7, S, { y: .8, z: -1.15, c: .16, rx: -.3, tx: .7 });
      b.box(.34, .4, 1.5, K, { y: 1.35, z: -1.35, c: .1, rx: .62, tz: .5, tx: .4 });               // 뿔
      b.box(.95, .55, .9, M, { y: 1.78, z: -.2, c: .16, tx: .7, tz: .7 });
      b.both(s => {
        b.box(.3, .12, .12, E, { x: s * .26, y: 1.75, z: -.63, c: .02, rz: s * .3 });
        b.cyl(.42, .42, 1.5, GUN, { x: s * .55, y: 1.35, z: 1.25, up: 1 });                          // 연료통
        b.cyl(.44, .44, .16, K, { x: s * .55, y: 1.7, z: 1.25, up: 1 });
        b.cyl(.26, .38, .55, DARK, { x: s * 1.05, y: .8, z: 1.25, cap2: NOZ });
        b.box(.75, .85, 1.2, S, { x: s * 1.28, y: 1.45, c: .16, rz: -s * .2 });
      });
    });
    part('armR', b => {
      b.box(.62, .7, .8, M, { x: .25, c: .12 }); b.box(.6, .62, 1.3, GUN, { x: .28, y: -.2, z: -.8, c: .1 });
      b.cyl(.17, .2, 1.1, STEEL, { x: .28, y: -.1, z: -1.9 }); b.cyl(.3, .2, .45, DARK, { x: .28, y: -.1, z: -2.55, cap: STEEL }).cyl(.21, .21, .04, DARK, { x: .28, y: -.1, z: -2.78, cap: col('#120a08') }).cyl(.04, .04, .3, HOT, { x: .28, y: .14, z: -2.75, n: 6, cap: HOT });
      b.cyl(.2, .2, .9, K, { x: .28, y: -.58, z: -.95, n: 9 }); b.cyl(.05, .05, 1.2, STEEL, { x: .5, y: -.35, z: -1.9, n: 6 });
    });
    part('armL', b => {
      b.box(.62, .7, .8, M, { x: -.25, c: .12 }); b.box(.5, .55, 1.3, GUN, { x: -.28, y: -.2, z: -.75, c: .1 }).box(.42, .46, .5, DARK, { x: -.28, y: -.2, z: -1.55, c: .1 });
    });
    // 양쪽 방패 한 짝씩. 모으면 가운데에서 맞물리고, 쏠 때는 몸 옆으로 벌어진다
    for (const s of [1, -1]) part(s > 0 ? 'shR' : 'shL', b => {
      b.box(1.12, 2.7, .2, M, { x: -s * .52, z: -.26, ry: -s * .12, c: .07, tx: .92 }).box(1.12, 2.35, .18, S, { x: s * .5, y: -.05, z: .05, ry: -s * .52, c: .07, tx: .8 });
      b.box(.98, .85, .17, S, { x: -s * .46, y: 1.62, z: -.1, rx: .5, ry: -s * .12, c: .06, tx: .62 }).box(.95, .8, .16, GUN, { x: -s * .46, y: -1.6, z: -.1, rx: -.5, ry: -s * .12, c: .06 });
      b.box(.16, 3, .34, GUN, { x: -s * 1.02, z: -.34, c: .05 }).box(.2, 2.6, .28, GUN, { x: s * .02, z: -.2, c: .05 });
      b.box(.7, .2, .1, K, { x: -s * .5, y: .82, z: -.42, ry: -s * .12, c: .03 }).box(.46, .07, .08, E, { x: -s * .5, y: 1.14, z: -.41, ry: -s * .12, c: .02 }).box(.6, .16, .1, K, { x: s * .5, y: .7, z: -.1, ry: -s * .52, c: .03 });
      b.box(.4, .5, .5, GUN, { x: 0, y: -.1, z: .2, c: .08 }).cyl(.1, .1, 1, STEEL, { x: s * .1, y: .25, z: .45, n: 8 });
    });
  }

  if (cls === 'otter') { // 등에 크레인과 부품함, 왼팔에 수리 광선
    part('hips', b => b.box(1.3, .6, 1, GUN, { c: .14 }).box(.7, .45, 1.4, DARK, { y: -.12 }).both(s => b.cyl(.4, .4, .45, STEEL, { x: s * .82, ry: Math.PI / 2 })));
    part('torso', b => {
      b.cyl(.65, .7, .35, DARK, { up: 1, y: .16 });
      b.box(2, 1.1, 1.8, M, { y: .92, c: .26, tx: .9, tz: .85 }); b.box(1.5, .75, 1.25, WHT, { y: 1.68, z: -.3, c: .26, tx: .72, tz: .7 });
      b.box(1.1, .3, .16, E, { y: 1.66, z: -.94, c: .05, rx: -.2 }); b.box(1.3, .5, .4, S, { y: .7, z: -1, c: .12, rx: -.2 });
      b.box(.62, .2, .1, FIX, { y: 1.02, z: -1.0, c: .02 }).box(.2, .62, .1, FIX, { y: 1.02, z: -1.0, c: .02 });       // 정비 표식
      b.box(1.9, 1.15, .85, WHT, { y: 1.2, z: 1.15, c: .14 }); b.box(1.94, .2, .88, K, { y: 1.45, z: 1.15, c: .03 }); for (const x of [-.6, 0, .6]) b.box(.45, .36, .08, GUN, { x, y: 1.02, z: 1.6, c: .04 });
      b.box(.34, 1, .34, HOT, { x: .86, y: 1.95, z: 1.15, c: .06 }).cyl(.25, .25, .4, STEEL, { x: .86, y: 2.42, z: 1.15, ry: Math.PI / 2 }).box(.26, .26, 2.1, HOT, { x: .86, y: 2.55, z: .25, rx: -.2, c: .05 }).cyl(.03, .03, .7, STEEL, { x: .86, y: 2.35, z: -.7, up: 1, n: 5 }).box(.22, .26, .22, GUN, { x: .86, y: 1.98, z: -.7, c: .05 });
      b.both(s => { b.box(.7, .8, 1.15, S, { x: s * 1.22, y: 1.35, c: .18, rz: -s * .15 }); b.box(.72, .14, 1.17, K, { x: s * 1.23, y: 1.12, rz: -s * .15, c: .03 }); b.cyl(.24, .34, .5, DARK, { x: s * .5, y: .65, z: 1.5, cap2: NOZ }); });
      b.cyl(.16, .16, .22, FIX, { x: -.6, y: 1.95, z: 1.1, up: 1, n: 10, cap: FIX });
    });
    part('armR', b => {
      b.box(.6, .65, .75, M, { x: .22, c: .12 }); b.box(.52, .56, 1.3, GUN, { x: .26, y: -.18, z: -.8, c: .08 }); b.box(.56, .22, .9, WHT, { x: .26, y: .12, z: -.75, c: .06 });
      b.cyl(.12, .15, 1.15, BLU, { x: .26, y: -.16, z: -1.92, n: 10, cap: BLU });
      for (const z of [-1.55, -1.85, -2.15]) b.cyl(.25, .25, .13, GUN, { x: .26, y: -.16, z, n: 12 }); for (const y of [.13, -.45]) b.box(.2, .13, 1.2, STEEL, { x: .26, y, z: -1.95, c: .03 }).box(.12, .1, .3, GUN, { x: .26, y, z: -2.62, c: .02 });   // 코일과 위아래 레일
      b.cyl(.2, .2, .7, DARK, { x: .26, y: -.56, z: -.85, n: 12 }).cyl(.21, .21, .16, BLU, { x: .26, y: -.56, z: -.85, n: 12 }).box(.58, .08, .3, K, { x: .26, y: .24, z: -.5, c: .02 });
    });
    part('armL', b => {
      b.box(.6, .65, .75, M, { x: -.22, c: .12 }); b.box(.55, .58, 1.2, WHT, { x: -.28, y: -.15, z: -.75, c: .12 }); b.cyl(.34, .3, .4, GUN, { x: -.28, y: -.15, z: -1.5 }).cyl(.2, .2, .12, FIX, { x: -.28, y: -.15, z: -1.72, cap: FIX });
      b.box(.58, .1, .4, K, { x: -.28, y: .17, z: -.6, c: .02 });
    });
    // 수리 손: 고칠 때 앞으로 나오며 돈다
    part('tool', b => { b.cyl(.36, .36, .16, GUN, { z: .05, n: 12 }).cyl(.09, .13, .5, STEEL, { z: -.2, n: 8 }).cyl(.07, .02, .2, FIX, { z: -.52, n: 8, cap: FIX }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; b.box(.15, .15, .78, HOT, { x: Math.cos(a) * .32, y: Math.sin(a) * .32, z: -.3, c: .03 }).box(.12, .12, .3, STEEL, { x: Math.cos(a) * .25, y: Math.sin(a) * .25, z: -.76, c: .03 }); } });
  }

  if (cls === 'turtle') { // 낮고 넓은 몸, 등딱지 장갑, 양팔 회전 기관총
    part('hips', b => { b.cyl(1.25, 1.35, .55, GUN, { up: 1, n: 8 }); b.cyl(.85, .9, .75, DARK, { up: 1, n: 8 }); for (const x of [1, -1]) for (const z of [1, -1]) b.cyl(.42, .42, .55, STEEL, { x: x * .95, z: z * .75, ry: x * z * Math.PI / 4 + Math.PI / 2, n: 10 }); });
    part('torso', b => {
      b.cyl(.85, .9, .35, DARK, { up: 1, y: .22 });
      b.box(2.7, 1.1, 2.5, M, { y: .85, c: .3, tx: .9, tz: .88 }); b.box(2.5, .7, 2.3, S, { y: 1.65, z: .2, c: .3, tx: .62, tz: .62 });      // 등딱지
      for (const [x, z] of [[-.6, -.25], [.6, -.25], [-.6, .7], [.6, .7]]) b.box(.85, .2, .75, M, { x, y: 1.9, z, c: .07, rz: -Math.sign(x) * .28 });
      b.box(1.1, .6, .9, M, { y: 1.1, z: -1.35, c: .2, tx: .75, rx: .1 }); b.box(.8, .16, .12, E, { y: 1.18, z: -1.83, c: .03 }); b.box(.7, .2, .5, K, { y: 1.45, z: -1.35, c: .06 });
      b.box(1.9, .9, .7, GUN, { y: 1.0, z: 1.5, c: .14 });
      b.both(s => {
        b.box(1.15, 1.5, .2, M, { x: s * .98, y: .85, z: -1.42, c: .08, ry: s * .3, rx: -.12 }).box(.9, .2, .22, K, { x: s * .98, y: 1.3, z: -1.5, c: .03, ry: s * .3, rx: -.12 });   // 앞 방탄판
        b.cyl(.62, .62, .8, GUN, { x: s * 1.05, y: 1.05, z: 1.35, ry: Math.PI / 2, n: 14 }).cyl(.64, .64, .16, HOT, { x: s * 1.05, y: 1.05, z: 1.35, ry: Math.PI / 2, n: 14 });                                                         // 탄통
        b.cyl(.24, .34, .45, DARK, { x: s * .5, y: .7, z: 1.9, cap2: NOZ });
      });
    });
    for (const [k, s] of [['armR', 1], ['armL', -1]]) part(k, b => {
      b.box(.75, .8, .95, M, { x: s * .3, c: .16 }); b.box(.7, .75, 1.5, GUN, { x: s * .34, y: -.15, z: -.85, c: .1 }); b.box(.76, .24, 1, S, { x: s * .34, y: .2, z: -.8, c: .06 }).box(.78, .12, .3, K, { x: s * .34, y: .3, z: -.5, c: .03 });
      for (let i = 0; i < 6; i++) { const a = i * 1.047; b.cyl(.065, .065, 1.9, STEEL, { x: s * .34 + Math.cos(a) * .17, y: -.15 + Math.sin(a) * .17, z: -2.45, n: 7 }); }
      b.cyl(.3, .3, .2, GUN, { x: s * .34, y: -.15, z: -1.75, n: 12 }).cyl(.27, .27, .14, DARK, { x: s * .34, y: -.15, z: -2.5, n: 12 }).cyl(.27, .27, .16, GUN, { x: s * .34, y: -.15, z: -3.3, n: 12 });
      b.box(.24, .5, 1.1, HOT, { x: s * .34, y: -.62, z: -.55, c: .05, rx: -.35 });
    });
  }

  const L = CLASSES.find(c => c.id === cls).legs, w = cls === 'bear' ? 1.3 : cls === 'heron' ? .72 : cls === 'turtle' ? 1.05 : 1;
  part('thigh', b => {
    b.box(.42 * w, L.a, .5 * w, GUN, { y: -L.a / 2, c: .08 }); b.box(.56 * w, L.a * .78, .66 * w, M, { y: -L.a * .42, z: -.05, c: .12, tx: 1.1, tz: 1.15 });
    b.cyl(.27 * w, .27 * w, .62 * w, STEEL, { y: -L.a, ry: Math.PI / 2 });
  });
  part('shin', b => {
    b.box(.34 * w, L.b, .4 * w, GUN, { y: -L.b / 2, c: .07 });
    b.box(.6 * w, L.b * .72, .55 * w, S, { y: -L.b * .5, z: -.16 * w, c: .12, tx: 1.05, tz: .8 });
    b.box(.4 * w, .3, .3, K, { y: -L.b * .16, z: -.3 * w, c: .08 });
    b.cyl(.06, .06, L.b * .7, STEEL, { up: 1, y: -L.b * .5, z: .3 * w, n: 6 });
  });
  part('foot', b => L.n === 4
    ? b.cyl(.16, .34 * w / .72, .3, GUN, { up: 1, y: -.02, n: 8 }).cyl(.36 * w / .72, .4 * w / .72, .1, RUB, { up: 1, y: -.12, n: 8 })
    : b.box(.75 * w, .3, 1.35 * w, GUN, { y: -.12, z: -.15, c: .1, tz: .7 }).box(.8 * w, .12, 1.45 * w, RUB, { y: -.28, z: -.15, c: .04 }).box(.6 * w, .22, .5 * w, M, { y: .06, z: -.4 * w, c: .08, rx: .2 }));
  return out;
}

// 기체마다 덧붙이는 장갑, 배관, 손잡이
function extra(b, cls, part, T) {
  const M = T.main, S = T.sub, K = T.mark, w = { falcon: 1, bear: 1.45, heron: 1, rhino: 1.2, otter: 1.1, turtle: 1.3 }[cls];
  if (part === 'hips' && cls !== 'heron' && cls !== 'turtle') b.both(s => b.box(.12, .75, .8 * w, M, { x: s * .98 * w, y: -.28, z: -.02, rz: s * .16, c: .04, tz: 1.15 })).box(.62 * w, .62, .14, S, { y: -.2, z: -.78 * w, rx: .14, c: .05, tx: 1.2 }).box(.3 * w, .12, .16, K, { y: 0, z: -.83 * w, rx: .14, c: .03 });
  if (part === 'torso') {
    const y = cls === 'bear' ? .5 : .42, z = cls === 'bear' ? 1.75 : 1.4;
    b.both(s => { for (let i = 0; i < 3; i++) b.cyl(.035, .035, .8 * w, i ? STEEL : K, { x: s * (.2 + i * .1) * w, y: y - .12 + i * .03, z: -.78 * w, rx: .9, n: 6 }); b.box(.1, .1, .5, STEEL, { x: s * .3 * w, y: y + 1.15 * w, z: z * .62, c: .03 }).cyl(.05, .05, .7, DARK, { x: s * .3 * w, y: y + .1, z, up: 1, n: 6 }); });
    for (let i = 0; i < 4; i++) b.box(.62 * w, .06, .22, DARK, { y: y + .25 + i * .15, z: z * .98, rx: -.4, c: .015 });
    b.cyl(.025, .035, 1.2, STEEL, { x: -.5 * w, y: y + 1.9 * (cls === 'bear' ? 1.25 : 1), z: z * .7, up: 1, n: 5 });
  }
  if (part === 'torso' && PODS[cls]) { // 어깨 위 유도탄 2연장 발사관
    const [x, y, z] = PODS[cls]; b.box(.3, .4, .34, GUN, { x, y: y - .34, z: z + .1, c: .05 }).box(.92, .5, 1.25, S, { x, y, z, c: .09 }).box(.95, .1, .4, K, { x, y: y + .22, z: z + .2, c: .02 }).box(.8, .4, .1, DARK, { x, y, z: z - .62, c: .03 });
    for (const q of [-.21, .21]) b.cyl(.17, .17, .12, STEEL, { x: x + q, y, z: z - .68, n: 10, cap: TUBE }).cyl(.09, .03, .1, HOT, { x: x + q, y, z: z - .74, n: 8, cap: HOT }).cyl(.13, .16, .12, DARK, { x: x + q, y, z: z + .66, n: 10, cap2: TUBE });
  }
  if (part === 'torso') { // 뒤에서 늘 보이는 등: 분사구 테와 날개, 굵은 배관, 옆 장갑
    const N = NOZZLE[cls], r = { falcon: .32, bear: .4, heron: .26, rhino: .38, otter: .34, turtle: .34 }[cls], z0 = N[2] - (cls === 'heron' ? .02 : 0);
    b.both(s => {
      const X = s * N[0]; if (cls === 'heron') b.cyl(r * .8, r, .5, DARK, { x: X, y: N[1], z: z0 - .2, cap2: NOZ });
      b.cyl(r * 1.1, r * 1.16, .1, STEEL, { x: X, y: N[1], z: z0 - .3 }).cyl(r * .5, r * .62, .05, HOT, { x: X, y: N[1], z: z0 + .02, cap2: TUBE });
      for (let i = 0; i < 10; i++) { const a = i * .6283; b.box(r * .46, .05, .34, i % 2 ? GUN : S, { x: X + Math.cos(a) * r * 1.09, y: N[1] + Math.sin(a) * r * 1.09, z: z0 - .08, rz: a - Math.PI / 2, c: .015 }); }
      b.cyl(.06, .06, .75 * w, STEEL, { x: X + s * r * 1.25, y: N[1] + .3 * w, z: z0 - .42, up: 1, rx: -.2, n: 6 }).cyl(.085, .085, .12, K, { x: X + s * r * 1.25, y: N[1] + .42 * w, z: z0 - .44, up: 1, rx: -.2, n: 6 });
    });
    if (N[0] > r * 1.3) b.box((N[0] - r) * 1.5, .5 * w, .16, S, { y: N[1] + .05, z: z0 - .36, c: .04 }).box((N[0] - r) * 1.1, .07, .1, K, { y: N[1] + .2 * w, z: z0 - .27, c: .02 });
  }
  if (part === 'armR' || part === 'armL') { const s = part === 'armR' ? 1 : -1; b.cyl(.2 * w, .2 * w, .3, STEEL, { x: s * .02, ry: Math.PI / 2, n: 12 }).cyl(.045, .045, .75 * w, K, { x: s * .06, y: -.32 * w, z: -.5 * w, rx: -.12, n: 6 }).cyl(.035, .035, .75 * w, DARK, { x: s * .06, y: -.42 * w, z: -.5 * w, rx: -.2, n: 6 }); }
  if (part === 'thigh') b.both(s => b.cyl(.055, .055, .7 * w, STEEL, { x: s * .3 * w, y: -.6, z: .24 * w, up: 1, rx: .12, n: 7 }).cyl(.08, .08, .34 * w, DARK, { x: s * .3 * w, y: -.4, z: .27 * w, up: 1, rx: .12, n: 7 }));
  if (part === 'shin' && (cls === 'heron' || cls === 'turtle')) for (const y of [-.55, -1.05, -1.5]) b.box((cls === 'heron' ? .5 : .74), .1, (cls === 'heron' ? .5 : .72), GUN, { y, z: -.1, c: .03 });
  if (part === 'shin' && cls !== 'heron' && cls !== 'turtle') b.both(s => b.box(.07, .55, .32 * w, M, { x: s * .34 * w, y: -.72, z: -.1, c: .025, tz: .7 })).box(.26 * w, .4, .08, M, { y: -.8, z: -.47 * w, c: .03 });
}

const PODS = { heron: [-.95, 1.95, .35], rhino: [1.3, 2.2, -.1], otter: [-1.22, 2.1, .05], turtle: [-1.15, 2.35, .3] };
const PARTS = ['hips', 'torso', 'armR', 'armL', 'shR', 'shL', 'tool', 'thigh', 'shin', 'foot'];
const ARM = { falcon: [1.35, .95, -.05], bear: [1.75, 1.15, -.1], heron: [.85, 1.0, -.2], rhino: [1.35, 1.0, -.1], otter: [1.3, 1.0, -.1], turtle: [1.65, .95, -.15] };
export const TORSO_Y = .32;
// 총구 위치(팔 기준)
export const MUZZLE = { falcon: [.25, -.16, -2.8], bear: [.35, -.2, -3.9], heron: [.2, -.05, -5.1], rhino: [.28, -.1, -2.9], otter: [.26, -.16, -2.75], turtle: [.34, -.15, -3.5] };
// 등 뒤 분사구(허리 기준)와 다리 분사구(무릎 기준)
export const NOZZLE = { falcon: [.42, .65, 1.72, .5], bear: [.55, .95, 1.98, .66], heron: [.3, .95, 1.82, .42], rhino: [1.05, .8, 1.5, .6], otter: [.5, .65, 1.72, .52], turtle: [.5, .7, 2.12, .56] };
export const SUBMUZ = { falcon: [-1.6, .9, -1.4], bear: [1.35, 2.6, -.9], heron: [-.95, 1.95, -.6], rhino: [1.3, 2.2, -1.05], otter: [-1.22, 2.1, -.9], turtle: [-1.15, 2.35, -.65] };

// 같은 부품끼리 한 번에 그린다. 기체가 32대여도 그리기 횟수가 늘지 않는다
export class MechRenderer {
  constructor(scene, material) {
    this.geo = {}; this.inst = {};
    for (const c of CLASSES) for (const t of [0, 1]) {
      const g = this.geo[c.id + t] = build(c.id, t);
      for (const p of PARTS) {
        if (!g[p]) continue;
        const n = p === 'thigh' || p === 'shin' || p === 'foot' ? 140 : 40;
        const m = new THREE.InstancedMesh(g[p], material, n);
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
        m.count = 0; m.cap = n; m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
        scene.add(m); this.inst[c.id + t + p] = m;
      }
    }
  }
  begin() { for (const k in this.inst) this.inst[k].count = 0; }
  push(cls, team, part, matrix, k = 1, r = 0) {
    const m = this.inst[cls + team + part]; if (m.count >= m.cap) return;
    const i = m.count++; matrix.toArray(m.instanceMatrix.array, i * 16);
    const a = m.instanceColor.array; a[i * 3] = k + r; a[i * 3 + 1] = k + r * .8; a[i * 3 + 2] = k + r * .7;
  }
  end() { for (const k in this.inst) { const m = this.inst[k]; m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } } }
  shadows(on) { for (const k in this.inst) this.inst[k].castShadow = on; }
}

const lerp = (a, b, t) => a + (b - a) * t;

// 기체 한 대의 관절
export class Rig {
  constructor(cls) {
    this.cls = cls; const L = this.L = cls.legs, O = () => new THREE.Object3D();
    this.root = O(); this.hips = O(); this.torso = O(); this.armR = O(); this.armL = O(); this.legs = [];
    this.root.add(this.hips, this.torso); this.torso.add(this.armR, this.armL); if (cls.id === 'rhino') this.torso.add(this.shR = O(), this.shL = O()); if (cls.id === 'otter') { this.armL.add(this.tool = O()); this.tool.position.set(-.28, -.15, -1.72); }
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
    this.root.position.copy(m.pos); this.root.rotation.y = m.yaw;
    this.hips.position.y = hipY; this.hips.rotation.y = this.legYaw;
    this.lean = lerp(this.lean, m.boosting ? -.24 * Math.sign(fwd || 1) : -.05 * this.amp * dir, k * .6);
    this.tilt = lerp(this.tilt, m.boosting ? -side / (m.cls.dash ? 130 : 90) : 0, k * .6);
    this.torso.position.y = hipY + TORSO_Y;
    m.jolt = (m.jolt || 0) * Math.exp(-dt * 9); this.torso.rotation.set(this.lean + m.pitch * .3 + m.jolt * .24, 0, this.tilt + m.jolt * .07 + Math.sin(this.phase * 6.283) * .03 * this.amp);
    this.kick = Math.max(0, this.kick - dt * 5);
    this.armR.rotation.x = m.pitch * .7 - this.lean; this.armR.position.z = ARM[this.cls.id][2] + this.kick * .4;
    this.armL.rotation.x = m.pitch * .7 - this.lean;
    const rl = m.reT > 0 ? 1 : 0; this.rl = lerp(this.rl || 0, rl, k * .8); this.armR.rotation.x -= this.rl * .3; this.armR.rotation.z = this.rl * -.25; if (this.cls.id === 'turtle') this.armL.position.z = ARM.turtle[2] + (m.alt ? this.kick * .4 : 0);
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
  draw(R, team, k, r) {
    const c = this.cls.id;
    R.push(c, team, 'hips', this.hips.matrixWorld, k, r); R.push(c, team, 'torso', this.torso.matrixWorld, k, r);
    R.push(c, team, 'armR', this.armR.matrixWorld, k, r); R.push(c, team, 'armL', this.armL.matrixWorld, k, r); if (this.shR) { R.push(c, team, 'shR', this.shR.matrixWorld, k, r); R.push(c, team, 'shL', this.shL.matrixWorld, k, r); } if (this.tool) R.push(c, team, 'tool', this.tool.matrixWorld, k, r);
    for (const g of this.legs) { R.push(c, team, 'thigh', g.th.matrixWorld, k, r); R.push(c, team, 'shin', g.sh.matrixWorld, k, r); R.push(c, team, 'foot', g.ft.matrixWorld, k, r); }
  }
  parts() { return [['hips', this.hips], ['torso', this.torso], ['armR', this.armR], ['armL', this.armL], ...(this.shR ? [['shR', this.shR], ['shL', this.shL]] : []), ...(this.tool ? [['tool', this.tool]] : []), ...this.legs.flatMap(g => [['thigh', g.th], ['shin', g.sh], ['foot', g.ft]])]; }
}
const FV = new THREE.Vector3(), clamp1 = x => Math.max(-1, Math.min(1, x));
