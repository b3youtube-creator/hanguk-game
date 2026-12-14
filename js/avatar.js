// 도트 캐릭터 v3: 큰 머리 치비, 부스스한 머리 + 흰 테두리
// 설계 좌표 48x72 안에서 그리고, 테두리 여백을 둬서 56x80 칸에 담음
export const W = 56, H = 80;
const OX = 4, OY = 5;
const FOOT = 75; // 발바닥 아래 줄 (칸 기준)

export const OPTIONS = {
  hair: ['기본 머리', '반깐 머리', '울프컷', '덮은 머리', '가르마', '투블럭', '쉼표 머리', '올백', '곱슬 펌', '장발', '짧은 삐죽'],
  hairColor: ['#2b2433', '#3e2b28', '#5e3b2c', '#8a5d3e', '#b98a5c', '#dcc3a0', '#8b8d9c', '#c9ccd6', '#f1ece8', '#a8343a'],
  face: ['기본', '무표정', '미소', '자신감', '우울', '화남', '놀람', '당황', '눈물', '부끄러움'],
  eyeShape: ['기본 눈', '반쯤 감은 눈', '처진 눈', '날카로운 눈', '동그란 눈', '반짝 눈', '무심한 눈', '웃는 눈'],
  eye: ['#3b2f4d', '#4a3025', '#2c4f8c', '#2f6b52', '#7a2f3d', '#6d6080'],
  mouth: ['기본', '작은 입', '살짝 벌린 입', '웃는 입', '고양이 입', '삐죽', '놀란 입', '이 보이는 웃음'],
  skin: ['#fde9de', '#f8dac7', '#eec3a3', '#d39c76', '#a5704e'],
  top: ['정장', '후드티', '셔츠', '니트', '롱코트', '맨투맨'],
  topColor: ['#24212b', '#f2f2f2', '#2f4a8a', '#7a2a35', '#d9b65f', '#4b7a57', '#bda88e', '#8e97aa', '#e9a3b7'],
  bottom: ['슬랙스', '청바지', '반바지', '트레이닝'],
  bottomColor: ['#24212b', '#3d5a8a', '#5a4838', '#c8c2b4', '#4a4f5a'],
  acc: ['없음', '뿔테 안경', '동그란 안경', '귀걸이', '반창고'],
  fx: ['없음', '반짝이', '땀방울', '화남 표시', '물음표', '하트', '말풍선', '느낌표', '음표', '소용돌이'],
};
export const LABELS = { hair: '머리 모양', hairColor: '머리색', face: '표정', eyeShape: '눈 모양', eye: '눈색', mouth: '입 모양', skin: '피부', top: '상의', topColor: '상의 색', bottom: '하의', bottomColor: '하의 색', acc: '소품', fx: '이펙트' };

export function randomAvatar() {
  const r = k => Math.random() * OPTIONS[k].length | 0;
  const a = Object.fromEntries(Object.keys(OPTIONS).map(k => [k, r(k)]));
  if (Math.random() < .5) a.face = 0;
  if (Math.random() < .5) a.hairColor = Math.random() * 3 | 0;
  if (Math.random() < .6) a.acc = 0;
  if (Math.random() < .6) a.fx = 0;
  if (Math.random() < .5) a.mouth = Math.random() * 2 | 0;
  return a;
}
export function normalize(a) {
  const d = { hair: 0, hairColor: 0, face: 0, eyeShape: 0, eye: 0, mouth: 0, skin: 1, top: 0, topColor: 0, bottom: 0, bottomColor: 0, acc: 0, fx: 0 };
  const out = { ...d, ...(a || {}) };
  for (const k in OPTIONS) out[k] = Math.min(Math.max(0, out[k] | 0), OPTIONS[k].length - 1);
  return out;
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
};
const mix = (a, b, t) => {
  const p = h => [0, 2, 4].map(i => parseInt(h.slice(1 + i, 3 + i), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const INK = '#1e1622', OUT = '#ffffff';
const rnd = seed => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };

// 눈 모양 (왼쪽 눈 기준, 오른쪽은 좌우 반전). K 속눈썹, W 흰자, H 하이라이트, I 눈동자, D 동공, L 밝은 눈동자, s 그림자
const EYES = [
  ['..KKKKKK.', 'KKKKKKKKK', '.WHHDDDI.', '.WHHDDDI.', '..IDDDII.', '..ILLLI..', '...LLL...'],
  ['.........', '.........', '..KKKKKK.', 'KKKKKKKKK', '.WHDDDDI.', '..ILLLI..', '...LLL...'],
  ['...KKKKK.', '.KKKKKKKK', 'KKHHDDDI.', 'K.HHDDDI.', '..IDDDII.', '..ILLLI..', '...LLL...'],
  ['KK.......', '.KKKKKK..', '..KKKKKKK', '..HHDDDI.', '..IDDDI..', '...LLL...', '.........'],
  ['..KKKKK..', '.KKKKKKK.', '.WHHDDDW.', '.WHHDDDW.', '.WIDDDIW.', '..ILLLI..', '...LLL...'],
  ['..KKKKKK.', 'KKKKKKKKK', '.WHHDDDI.', '.WHHDHDI.', '..IDDDII.', '..IHLHI..', '...LLL...'],
  ['.........', 'KKKKKKKKK', '.KKKKKKK.', '.WDDDDDW.', '..IDDDI..', '...LLL...', '.........'],
  ['.........', '.........', '...KKK...', '..K...K..', '.K.....K.', '.........', '.........'],
];
const BLINK = ['.........', '.........', '.........', 'K.......K', '.KKKKKKK.', '.........', '.........'];
const SURPRISE = ['..KKKKK..', '.K.....K.', '.W.WWW.W.', '.W.DDD.W.', '.W.....W.', '..WWWWW..', '.........'];

// 머리 모양 설정: 앞머리 [윗부분 x, 반폭, 끝 y, 끝 기울기]
const HAIR = [
  { ahoge: 1, spikes: 11, spike: 3.2, locks: [[6, 4, 35, -1], [11, 3.5, 31, 0], [16, 3.5, 27, 1], [20, 3, 28, 1], [24, 3, 31, 0], [28, 3, 28, -1], [32, 3.5, 27, -1], [37, 3.5, 31, 0], [42, 4, 35, 1]], side: 41 },
  { ahoge: 1, spikes: 10, spike: 3, locks: [[6, 4, 36, -1], [11, 4, 32, 1], [16, 4, 30, 3], [21, 4, 28, 4], [26, 3.5, 22, 3], [31, 3, 21, 2], [36, 3.5, 23, 1], [41, 4, 33, 1]], side: 41, raise: [24, 38] },
  { ahoge: 1, spikes: 14, spike: 4, locks: [[6, 4, 37, -2], [11, 3, 32, -1], [15, 3, 28, 1], [19, 3, 29, 1], [24, 3, 31, 0], [29, 3, 29, -1], [33, 3, 28, -1], [37, 3, 32, 1], [42, 4, 37, 2]], side: 44, back: 47, narrowBack: 1 },
  { ahoge: 0, spikes: 9, spike: 1.6, locks: [[6, 4, 34, 0], [10, 3, 30, 0], [14, 3, 29, 0], [18, 3, 29, 0], [22, 3, 30, 0], [26, 3, 30, 0], [30, 3, 29, 0], [34, 3, 29, 0], [38, 3, 30, 0], [42, 4, 34, 0]], side: 40 },
  { ahoge: 0, spikes: 10, spike: 2.6, part: 1, locks: [[21, 3, 25, -4], [16, 4, 29, -3], [11, 4, 32, -2], [6, 4, 36, -1], [27, 3, 25, 4], [32, 4, 29, 3], [37, 4, 32, 2], [42, 4, 36, 1]], side: 40 },
  { ahoge: 0, spikes: 12, spike: 3.6, small: 1, locks: [[10, 3.5, 27, 2], [15, 3.5, 27, 3], [20, 3.5, 29, 3], [25, 3.5, 28, 3], [30, 3.5, 26, 2], [35, 3.5, 25, 1]], side: 33 },
  { ahoge: 1, spikes: 10, spike: 2.8, comma: 1, locks: [[7, 4, 33, -1], [12, 3.5, 26, 1], [27, 3.5, 25, -1], [32, 3.5, 25, -1], [37, 3.5, 28, 0], [42, 4, 33, 1]], side: 40 },
  { ahoge: 0, spikes: 8, spike: 2, slick: 1, locks: [[30, 2.5, 27, 2]], side: 34, raise: [8, 40] },
  { ahoge: 0, spikes: 18, spike: 2.2, curly: 1, locks: [], side: 40 },
  { ahoge: 1, spikes: 12, spike: 3, locks: [[6, 4, 37, -1], [11, 3.5, 31, 0], [16, 3.5, 27, 1], [20, 3, 28, 1], [24, 3, 31, 0], [28, 3, 28, -1], [32, 3.5, 27, -1], [37, 3.5, 31, 0], [42, 4, 37, 1]], side: 50, back: 60 },
  { ahoge: 0, spikes: 16, spike: 4.5, small: 1, up: 1, locks: [[9, 3, 24, -1], [14, 3, 23, 0], [19, 3, 25, 1], [24, 3, 24, 0], [29, 3, 25, -1], [34, 3, 23, 0], [39, 3, 24, 1]], side: 32 },
];

export function pixels(av, { frame = 0, pose = 'stand', blink = false } = {}) {
  const a = normalize(av);
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const k = Array.from({ length: H }, () => Array(W).fill('')); // 칸 종류: h 머리, s 피부
  let cur = '';
  const set = (x, y, c) => { x = Math.round(x) + OX; y = Math.round(y) + OY; if (x >= 0 && x < W && y >= 0 && y < H) { g[y][x] = c; k[y][x] = cur; } };
  const get = (x, y) => g[Math.round(y) + OY]?.[Math.round(x) + OX];
  const kind = (x, y) => k[Math.round(y) + OY]?.[Math.round(x) + OX];
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const ell = (cx, cy, rx, ry, c, f = () => true) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && f(x, y)) set(x, y, c);
  };
  const poly = (pts, c) => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) set(x, y, c);
    }
  };
  const line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };

  const skin = OPTIONS.skin[a.skin], skinD = shade(skin, .88), blush = mix(skin, '#ff7a8a', .35);
  const hc = OPTIONS.hairColor[a.hairColor];
  const dark = parseInt(hc.slice(1, 3), 16) < 90;
  const hcD = shade(hc, dark ? .7 : .78), hcDD = shade(hc, dark ? .45 : .58);
  const hcL = dark ? mix(hc, '#9a86c4', .45) : shade(hc, 1.3), hcLL = dark ? mix(hc, '#c9b8ec', .55) : shade(hc, 1.55);
  const tc = OPTIONS.topColor[a.topColor], tcD = shade(tc, .75), tcL = a.topColor === 0 ? '#3f3a4a' : shade(tc, 1.18);
  const bc = OPTIONS.bottomColor[a.bottomColor], bcD = shade(bc, .72), bcL = shade(bc, 1.25);
  const ec = OPTIONS.eye[a.eye];
  const hs = HAIR[a.hair];
  const sit = pose === 'sit', dy = sit ? 6 : 0;
  const R1 = rnd(a.hair + 3);
  const CX = 24, CY = 23 + dy; // 머리 중심
  const RX = hs.small ? 19.5 : 21, RY = hs.small ? 17.5 : 18.5;

  /* --- 뒷머리 --- */
  cur = 'h';
  if (hs.back) {
    const B = hs.back + dy;
    if (hs.narrowBack) poly([[8, CY], [40, CY], [38, B - 4], [35, B], [31, B - 3], [27, B], [21, B], [17, B - 3], [13, B], [10, B - 4]], hcD);
    else poly([[5, CY], [43, CY], [44, B - 6], [40, B], [36, B - 3], [31, B - 1], [24, B - 4], [17, B - 1], [12, B - 3], [8, B], [4, B - 6]], hcD);
  }
  if (!hs.slick) ell(CX, CY + 2, RX - 1, RY, hcD, (x, y) => y > CY + 4);

  /* --- 몸 --- */
  cur = 'b';
  const shoe = '#2a2230', shoeL = '#4a3f52';
  const legC = a.bottom === 2 ? skin : bc;
  if (!sit) {
    const l = frame === 1 ? 1 : 0, r = frame === 1 ? 0 : 1;
    rect(17, 58 - l, 6, 9 + l, legC); rect(25, 58 - r, 6, 9 + r, legC);
    if (legC === bc) { rect(22, 58 - l, 1, 9 + l, bcD); rect(30, 58 - r, 1, 9 + r, bcD); }
    if (a.bottom === 2) { rect(17, 58, 6, 3, bc); rect(25, 58, 6, 3, bc); }
    if (a.bottom === 3) { rect(17, 58 - l, 1, 9 + l, '#f2f2f2'); rect(30, 58 - r, 1, 9 + r, '#f2f2f2'); }
    rect(16, 66 - l, 8, 4, shoe); rect(24, 66 - r, 8, 4, shoe);
    rect(17, 66 - l, 5, 1, shoeL); rect(25, 66 - r, 5, 1, shoeL);
  } else {
    rect(15, 58 + dy, 18, 5, legC); rect(15, 62 + dy, 18, 1, shade(legC, .8));
    rect(12, 60 + dy, 6, 5, shoe); rect(30, 60 + dy, 6, 5, shoe);
  }
  const hipY = 54 + dy;
  rect(16, hipY, 16, 5, bc); rect(16, hipY, 16, 1, bcD); rect(23, hipY + 2, 2, 3, bcD);
  if (a.bottom === 1) { set(18, hipY + 2, bcL); set(29, hipY + 2, bcL); }

  // 상의
  const by = 42 + dy, sw = !sit && frame === 1 ? 1 : 0;
  rect(21, by - 1, 6, 3, skinD); // 목
  poly([[16, by + 2], [19, by], [29, by], [32, by + 2], [32, by + 14], [16, by + 14]], tc);
  rect(29, by + 2, 3, 12, tcD); rect(16, by + 13, 16, 1, tcD);
  rect(12, by + 2 + sw, 4, 10, tc); rect(32, by + 2 - sw, 4, 10, tcD); rect(12, by + 2 + sw, 1, 10, tcD);
  rect(12, by + 12 + sw, 4, 3, skin); rect(32, by + 12 - sw, 4, 3, skinD);
  switch (a.top) {
    case 0: // 정장
      poly([[20, by], [28, by], [24, by + 9]], '#f4f2f6'); rect(23, by + 1, 2, 9, '#1e1a24'); set(23, by + 10, '#1e1a24');
      line(19, by + 1, 23, by + 10, tcL); line(29, by + 1, 25, by + 10, tcL);
      set(24, by + 11, tcL); set(24, by + 13, tcL); break;
    case 1: // 후드티
      rect(17, by - 1, 14, 3, tcD); rect(18, by, 12, 1, tc);
      line(21, by + 1, 21, by + 5, '#eeeeee'); line(27, by + 1, 27, by + 5, '#eeeeee');
      rect(19, by + 8, 10, 5, tcD); rect(20, by + 8, 8, 1, tc); break;
    case 2: // 셔츠
      poly([[19, by], [24, by + 3], [29, by], [29, by + 2], [24, by + 5], [19, by + 2]], shade(tc, 1.25));
      rect(24, by + 3, 1, 10, tcD); break;
    case 3: // 니트
      rect(18, by, 12, 2, tcD);
      for (let x = 17; x < 31; x += 2) for (let y = by + 4; y < by + 13; y += 2) set(x, y, tcL); break;
    case 4: // 롱코트
      poly([[16, by + 12], [32, by + 12], [34, by + 20], [14, by + 20]], tc); rect(29, by + 12, 4, 8, tcD);
      poly([[20, by], [28, by], [24, by + 8]], '#e9e6ee'); line(19, by + 1, 23, by + 12, tcL); line(29, by + 1, 25, by + 12, tcL);
      set(22, by + 14, tcL); set(26, by + 14, tcL); break;
    case 5: // 맨투맨
      rect(20, by, 8, 1, tcD); rect(21, by + 5, 6, 3, tcL); rect(16, by + 12, 16, 2, tcD); break;
  }

  /* --- 얼굴 --- */
  cur = 's';
  ell(CX, CY + 5, 13.5, 11.5, skin, (x, y) => y >= CY - 6);
  rect(10, CY + 2, 2, 5, skin); rect(37, CY + 2, 2, 5, skinD);
  ell(CX, CY + 5, 13.5, 11.5, skinD, (x, y) => ((x - CX) / 13.5) ** 2 + ((y - CY - 5) / 11.5) ** 2 > .8 && x > CX + 4 && y > CY + 4);

  /* --- 앞머리 --- */
  cur = 'h';
  const capB = x => {
    let b = CY - 6 + 0.5 * Math.abs(x - CX) / RX * 6;
    if (hs.raise && x >= hs.raise[0] && x <= hs.raise[1]) b -= hs.slick ? 3 : 2;
    return b;
  };
  ell(CX, CY - 1, RX, RY + 1, hc, (x, y) => y <= capB(x) || Math.abs(x - CX) > 12.5 && y < CY + 6);
  if (hs.curly) for (let i = 0; i < 14; i++) { const t = Math.PI * (0.9 + i * 1.2 / 13); ell(CX + Math.cos(t) * (RX - 1), CY + Math.sin(t) * RY, 3, 3, hc); }
  {
    const n = hs.spikes;
    for (let i = 0; i < n; i++) {
      const deg = 150 + (i + .5) * 240 / n + (R1() - .5) * 8, t = deg * Math.PI / 180;
      const nx = Math.cos(t), ny = Math.sin(t);
      const bx = CX + nx * (RX - .5), byy = CY - 1 + ny * (RY + .5);
      const side = Math.abs(nx) < .25 ? (i % 2 ? 1 : -1) : Math.sign(nx);
      let dx = nx + side * .55, dyy = ny + (hs.up ? -.2 : .8);
      const m = Math.hypot(dx, dyy) || 1; dx /= m; dyy /= m;
      const len = hs.spike * (.9 + R1() * .8) + (hs.up && ny < -.5 ? 2 : 0);
      const w = 2.6 + R1() * 1.4, tx = -ny, ty = nx;
      poly([[bx - tx * w - nx * 2, byy - ty * w - ny * 2], [bx + tx * w - nx * 2, byy + ty * w - ny * 2], [bx + dx * len, byy + dyy * len]], hc);
    }
    if (!hs.slick) for (const s of [-1, 1]) {
      const x0 = CX + s * (RX - 2);
      poly([[x0 - 2, CY + 2], [x0 + 2, CY + 2], [x0 + s * 3, CY + 9 + (hs.small ? -2 : 0)]], hc);
      poly([[x0 - 2, CY + 6], [x0 + 2, CY + 6], [x0 + s * 2.5, CY + 13 + (hs.small ? -3 : 0)]], hc);
    }
  }
  if (!hs.slick) {
    const sideY = hs.side + dy;
    poly([[8, CY - 6], [14, CY - 6], [13, CY + 6], [10.5, sideY]], hc);
    poly([[34, CY - 6], [40, CY - 6], [37.5, sideY], [35, CY + 6]], hc);
  } else {
    rect(10, CY - 2, 3, 6, hc); rect(36, CY - 2, 3, 6, hc);
  }
  const bangTop = CY - 8;
  for (const [x, w, tip, d] of hs.locks) poly([[x - w, bangTop], [x + w, bangTop], [x + d, tip + dy]], hc);
  if (hs.comma) {
    poly([[17, bangTop], [24, bangTop], [22, CY + 6], [19, CY + 9]], hc);
    set(20, CY + 9, hc); set(21, CY + 9, hc); set(22, CY + 8, hc);
  }
  if (hs.curly) for (const x of [12, 17, 22, 27, 32, 37]) { ell(x, CY - 4 + (x % 2), 2.6, 3, hc); set(x, CY - 1 + (x % 2), hcD); set(x - 1, CY - 2 + (x % 2), hcD); }
  if (hs.ahoge) {
    const pts = [[25, CY - 18], [26, CY - 18], [25, CY - 19], [24, CY - 20], [24, CY - 21], [24, CY - 22], [25, CY - 23], [26, CY - 24], [27, CY - 24], [28, CY - 23], [28, CY - 22]];
    pts.forEach(([x, y]) => set(x, y, hc));
  }

  // 머리 결
  if (!hs.curly) {
    const crown = [27, CY - 15];
    const tops = hs.slick ? [10, 15, 20, 26, 31, 36] : hs.locks.map(l => l[0]);
    for (const x of tops) {
      const n = 12;
      for (let i = 4; i <= n; i++) {
        const px = crown[0] + (x - crown[0]) * i / n, py = crown[1] + (bangTop + 2 - crown[1]) * i / n;
        if (kind(px, py) === 'h') set(px, py, hcD);
      }
    }
    for (const [x, , tip, d] of hs.locks) for (let y = bangTop + 3; y < tip + dy - 2; y++) {
      const px = x + d * (y - bangTop) / (tip + dy - bangTop) + .5;
      if (kind(px, y) === 'h') set(px, y, hcD);
    }
  }
  for (const [c0, c1] of [[9, 14], [16, 22], [25, 31], [33, 38]]) for (let x = c0; x <= c1; x++) {
    const t = (x - CX) / 16, y = CY - 12 + t * t * 7 - Math.sin((x - c0) / (c1 - c0) * Math.PI) * 1.5 + (hs.slick ? 1 : 0);
    if (kind(x, y) === 'h') set(x, y, hcL);
    if (x > c0 && x < c1 && kind(x, y + 1) === 'h') set(x, y + 1, (x - c0) % 3 === 1 ? hcLL : hcL);
  }
  if (hs.part) line(24, CY - 17, 24, bangTop + 1, hcDD);
  // 옆머리 결과 아래쪽 그림자
  if (!hs.curly) for (const [x0, x1] of [[8, 5], [11, 9], [37, 39], [40, 43], [14, 13], [34, 35]]) for (let y = CY - 4; y <= CY + 14; y++) {
    const x = x0 + (x1 - x0) * (y - CY + 4) / 18;
    if (kind(x, y) === 'h' && get(x, y) === hc) set(x, y, hcD);
  }
  for (let y = CY + 6; y < CY + 22; y++) for (let x = -2; x < 50; x++) if (kind(x, y) === 'h' && get(x, y) === hc && (x + y) % 2 === 0) set(x, y, hcD);

  // 머리와 얼굴 경계
  const edits = [];
  for (let y = -4; y < 72; y++) for (let x = -4; x < 52; x++) {
    if (kind(x, y) === 'h' && [[0, 1], [1, 0], [-1, 0]].some(([i, j]) => kind(x + i, y + j) === 's')) edits.push([x, y, hcDD, 'h']);
    else if (kind(x, y) === 's' && kind(x, y - 1) === 'h') edits.push([x, y, skinD, 's']);
  }
  for (const [x, y, c, kk] of edits) { cur = kk; set(x, y, c); }

  /* --- 표정 --- */
  cur = 'f';
  const ey = CY + 3, lx = 12, rx = 27;
  const pal = { K: INK, W: '#ffffff', H: '#ffffff', I: ec, D: shade(ec, .42), L: mix(ec, '#a898d4', .38), s: skinD };
  let tpl = EYES[a.eyeShape];
  if (a.face === 6) tpl = SURPRISE;
  if (blink && a.eyeShape !== 7) tpl = BLINK;
  for (const [x0, mir] of [[lx, false], [rx, true]])
    tpl.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') set(x0 + (mir ? 8 - i : i), ey + j, pal[ch]); }));
  const brow = (dl, dr) => { for (const [x0, m] of [[lx, 0], [rx, 1]]) for (let i = 1; i < 8; i++) { const t = m ? (8 - i) / 7 : i / 7; set(x0 + i, ey - 3 + Math.round(dl + (dr - dl) * t), hcDD); } };
  if (a.face === 4) brow(0, -2);
  if (a.face === 5) brow(-2, 0);
  if (a.face === 7) brow(-1, -2);
  const bl = a.face === 9 ? 2 : 1;
  for (const x0 of [lx, rx + 3]) for (let i = 0; i < 4; i++) for (let j = 0; j < bl; j++) set(x0 + i, ey + 7 + j, blush);
  if (a.face === 9) for (const x0 of [lx + 1, rx + 4]) for (const i of [0, 2]) set(x0 + i, ey + 7, shade(blush, .85));
  const my = ey + 10, mc = '#7a3540', mIn = '#c4505e';
  switch (a.face === 6 ? 6 : a.mouth) {
    case 0: set(23, my, mc); set(24, my, mc); break;
    case 1: set(24, my, mc); break;
    case 2: rect(23, my, 3, 2, mc); set(24, my + 1, mIn); break;
    case 3: set(22, my - 1, mc); set(23, my, mc); set(24, my, mc); set(25, my, mc); set(26, my - 1, mc); break;
    case 4: set(21, my - 1, mc); set(22, my, mc); set(23, my - 1, mc); set(24, my, mc); set(25, my - 1, mc); break;
    case 5: set(22, my, mc); set(23, my, mc); set(24, my - 1, mc); set(25, my, mc); break;
    case 6: rect(23, my - 1, 3, 3, mc); set(24, my, mIn); break;
    case 7: rect(21, my - 1, 7, 1, mc); rect(22, my, 5, 2, mIn); rect(22, my, 5, 1, '#ffffff'); break;
  }
  if (a.face === 2 && a.mouth < 2) { set(22, my - 1, mc); set(26, my - 1, mc); }
  if (a.face === 3) set(26, my - 1, mc);
  if (a.face === 8) for (const x0 of [lx + 1, rx + 6]) { set(x0, ey + 7, '#8fd0ff'); set(x0, ey + 8, '#5fb3f0'); set(x0, ey + 9, '#8fd0ff'); }
  if (a.face === 7) { set(38, CY, '#bfe6ff'); set(38, CY + 1, '#8fd0ff'); set(37, CY + 1, '#8fd0ff'); set(38, CY + 2, '#5fb3f0'); }

  // 소품
  if (a.acc === 1 || a.acc === 2) {
    const fc = a.acc === 1 ? '#231c28' : '#b38b3c';
    for (const x0 of [lx - 1, rx - 1]) {
      if (a.acc === 1) { rect(x0, ey - 1, 10, 1, fc); rect(x0, ey + 7, 10, 1, fc); rect(x0, ey - 1, 1, 9, fc); rect(x0 + 9, ey - 1, 1, 9, fc); }
      else { rect(x0 + 2, ey - 1, 6, 1, fc); rect(x0 + 2, ey + 7, 6, 1, fc); rect(x0, ey + 1, 1, 5, fc); rect(x0 + 9, ey + 1, 1, 5, fc); set(x0 + 1, ey, fc); set(x0 + 8, ey, fc); set(x0 + 1, ey + 6, fc); set(x0 + 8, ey + 6, fc); }
    }
    rect(22, ey + 1, 4, 1, fc);
  }
  if (a.acc === 3) { set(10, CY + 7, '#f2d06b'); set(10, CY + 8, '#f2d06b'); set(10, CY + 9, '#c9a640'); }
  if (a.acc === 4) { rect(30, ey + 9, 4, 2, '#f3dcc0'); set(31, ey + 9, '#d9b48f'); set(32, ey + 10, '#d9b48f'); }

  /* --- 테두리: 진한 선 + 흰 선 --- */
  const out = g.map(r => r.slice());
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x]) continue;
    const nb = N4.map(([i, j]) => [x + i, y + j]).filter(([i, j]) => g[j]?.[i]);
    if (nb.length) out[y][x] = nb.some(([i, j]) => k[j][i] === 'h') ? shade(hcDD, .8) : INK;
  }
  const out2 = out.map(r => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (out[y][x]) continue;
    if (N4.some(([i, j]) => out[y + j]?.[x + i])) out2[y][x] = OUT;
  }
  if (a.fx) fxIcon(out2, a.fx, frame);
  return out2;
}

// 이펙트 아이콘 (머리 왼쪽 위)
const FX = {
  1: ['....W....', '....W....', '...WSW...', 'WWSSSSSWW', '...WSW...', '....W....', '....W....'],
  2: ['...B...', '..BLB..', '.BLLLB.', 'BLWLLLB', 'BLLLLLB', '.BLLLB.', '..BBB..'],
  3: ['RR.R.RR', 'R..R..R', '.......', 'RRR.RRR', '.......', 'R..R..R', 'RR.R.RR'],
  4: ['.KKKK.', 'KK..KK', '....KK', '...KK.', '..KK..', '......', '..KK..'],
  5: ['.PP.PP.', 'PWPPPPP', 'PPPPPPP', '.PPPPP.', '..PPP..', '...P...'],
  6: ['.KKKKKKK.', 'KWWWWWWWK', 'KWKWKWKWK', 'KWWWWWWWK', '.KKKKKKK.', '..KK.....', '.K.......'],
  7: ['KK.KK', 'KK.KK', 'KK.KK', 'KK.KK', '.....', 'KK.KK', 'KK.KK'],
  8: ['...KKK', '...K.K', '...K.K', '...K..', '.KKK..', 'KKKK..', '.KK...'],
  9: ['.KKKK.', 'K....K', 'K.KK.K', 'K.K..K', 'K..KK.', '.K....'],
};
function fxIcon(out, id, frame) {
  const pat = FX[id]; if (!pat) return;
  const col = { W: '#ffffff', S: '#ffe9a0', B: '#3d7fd0', L: '#9fd4ff', R: '#e2333f', K: '#231c28', P: '#ff6b8a' };
  const x0 = 1, y0 = 2 + (frame ? 1 : 0);
  pat.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') out[y0 + j][x0 + i] = col[ch]; }));
}

// 그린 결과를 캔버스로 기억해 두고 재사용
const cache = new Map();
function sprite(av, opts) {
  const key = JSON.stringify([normalize(av), opts.frame || 0, opts.pose || 'stand', !!opts.blink]);
  let c = cache.get(key);
  if (!c) {
    const px = pixels(av, opts);
    c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (px[j][i]) { g.fillStyle = px[j][i]; g.fillRect(i, j, 1, 1); }
    if (cache.size > 300) cache.clear();
    cache.set(key, c);
  }
  return c;
}

// 캔버스에 그리기 (x, y는 발 중앙 기준)
export function draw(ctx, av, x, y, scale, opts = {}) {
  const s = sprite(av, opts);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y + (H - FOOT) * scale));
  if (opts.flip) ctx.scale(-1, 1);
  ctx.drawImage(s, -W * scale / 2, -H * scale, W * scale, H * scale);
  ctx.restore();
}

export function canvasFor(av, scale = 2, opts = {}) {
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = H * scale;
  c.className = 'avatar-canvas';
  draw(c.getContext('2d'), av, W * scale / 2, FOOT * scale, scale, opts);
  return c;
}
