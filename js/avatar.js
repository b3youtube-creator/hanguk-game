// 도트 캐릭터 v2: 32x44 픽셀, 큰 머리 2등신 비율. 층별로 그림
export const W = 32, H = 47;
const OY = 3; // 머리 위 여백

export const OPTIONS = {
  skin: ['#ffe3cf', '#f7cfae', '#e7b18c', '#c98d64', '#9a6644'],
  face: ['훈남', '냉미남', '강아지상', '고양이상', '장난꾸러기', '졸린 눈'],
  hair: ['댄디컷', '투블럭', '가르마펌', '쉼표머리', '올백', '울프컷', '크롭컷', '버즈컷', '덮은 머리', '삐죽 머리', '반묶음', '단발', '긴 머리'],
  hairColor: ['#1f1a24', '#3b2a22', '#6b4630', '#a8743f', '#d9b36a', '#7b8494', '#d9dde6', '#a33a33', '#3b5bb5', '#6d4bb0'],
  eye: ['#2a1f1a', '#5a3825', '#2f6bd8', '#2f8f5d', '#8a5a2b', '#7a3fc0'],
  acc: ['없음', '뿔테 안경', '동그란 안경', '귀걸이', '반창고'],
  top: ['티셔츠', '후드티', '셔츠·넥타이', '니트', '자켓', '맨투맨'],
  topColor: ['#f4f4f4', '#24272f', '#2f4a8a', '#8c2f39', '#e9c46a', '#4f8a5b', '#c7b299', '#9aa3b5', '#f2a3b5'],
  bottom: ['슬랙스', '청바지', '반바지', '트레이닝', '치마'],
  bottomColor: ['#2a2e3a', '#3d5a8a', '#5c4a3a', '#c8c2b4', '#4a4f5a', '#7a2f3a'],
};
export const LABELS = { skin: '피부', face: '인상', hair: '머리 모양', hairColor: '머리색', eye: '눈색', acc: '소품', top: '상의', topColor: '상의 색', bottom: '하의', bottomColor: '하의 색' };

export function randomAvatar() {
  const r = k => Math.random() * OPTIONS[k].length | 0;
  const a = Object.fromEntries(Object.keys(OPTIONS).map(k => [k, r(k)]));
  if (Math.random() < .85) a.hair = Math.random() * 11 | 0; // 남자 머리 위주
  if (a.bottom === 4 && Math.random() < .8) a.bottom = 0;
  if (Math.random() < .6) a.acc = 0;
  return a;
}
export function normalize(a) {
  const d = { skin: 1, face: 0, hair: 0, hairColor: 1, eye: 0, acc: 0, top: 0, topColor: 2, bottom: 0, bottomColor: 0 };
  const out = { ...d, ...(a || {}) };
  for (const k in OPTIONS) out[k] = Math.min(Math.max(0, out[k] | 0), OPTIONS[k].length - 1);
  return out;
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
};
const INK = '#2a1f1a';

export function pixels(av, { frame = 0, pose = 'stand', blink = false } = {}) {
  const a = normalize(av);
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y) + OY; if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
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

  const skin = OPTIONS.skin[a.skin], skinD = shade(skin, .87), skinDD = shade(skin, .72);
  const hc = OPTIONS.hairColor[a.hairColor], hcD = shade(hc, .7), hcL = shade(hc, 1.35);
  const tc = OPTIONS.topColor[a.topColor], tcD = shade(tc, .78), tcL = shade(tc, 1.15);
  const bc = OPTIONS.bottomColor[a.bottomColor], bcD = shade(bc, .75), bcL = shade(bc, 1.25);
  const ec = OPTIONS.eye[a.eye];
  const sit = pose === 'sit', dy = sit ? 4 : 0;
  const HX = 16, HY = 13 + dy; // 머리 중심

  const longF = a.hair === 12, bob = a.hair === 11, wolf = a.hair === 5, halfup = a.hair === 10;
  // 뒷머리 (얼굴 뒤 큰 볼륨)
  if (longF) rect(5, HY - 2, 23, 18, hcD);
  if (bob) poly([[5, HY - 2], [28, HY - 2], [28, HY + 9], [26, HY + 10], [7, HY + 10], [5, HY + 9]], hcD);
  if (wolf || halfup) poly([[6, HY], [27, HY], [26, HY + 11], [23, HY + 13], [10, HY + 13], [7, HY + 11]], hcD);
  // 다리·신발
  const shoe = '#2a2326', shoeL = '#4a3f44';
  const legC = a.bottom === 2 || a.bottom === 4 ? skin : bc;
  if (!sit) {
    const l = frame === 1 ? 1 : 0, r = frame === 1 ? 0 : 1;
    rect(11, 35 - l, 4, 6 + l, legC); rect(17, 35 - r, 4, 6 + r, legC);
    if (legC === bc) { rect(14, 35 - l, 1, 6 + l, bcD); rect(20, 35 - r, 1, 6 + r, bcD); }
    if (a.bottom === 3) { rect(11, 35 - l, 1, 6 + l, '#fff'); rect(20, 35 - r, 1, 6 + r, '#fff'); }
    rect(10, 41 - l, 6, 2, shoe); rect(16, 41 - r, 6, 2, shoe); rect(10, 41 - l, 6, 1, shoeL); rect(16, 41 - r, 6, 1, shoeL);
  } else {
    rect(9, 37, 14, 3, legC); rect(9, 39, 14, 1, shade(legC, .8));
    rect(6, 39, 5, 3, shoe); rect(21, 39, 5, 3, shoe);
  }
  // 하의
  const hipY = 31 + dy;
  if (a.bottom === 0 || a.bottom === 1 || a.bottom === 3) { rect(10, hipY, 12, 4, bc); rect(15, hipY + 1, 2, 3, bcD); rect(10, hipY, 12, 1, bcD); }
  if (a.bottom === 1) { set(12, hipY + 2, bcL); set(19, hipY + 2, bcL); set(13, hipY + 3, bcL); }
  if (a.bottom === 2) { rect(10, hipY, 12, 5, bc); rect(10, hipY, 12, 1, bcD); rect(15, hipY + 2, 2, 3, bcD); }
  if (a.bottom === 4) { poly([[10, hipY], [22, hipY], [24, hipY + 6], [8, hipY + 6]], bc); rect(8, hipY + 5, 17, 1, bcD); }

  // 몸통·팔
  const bodyY = 24 + dy, swing = !sit && frame === 1 ? 1 : 0;
  rect(10, bodyY, 12, 8, tc); rect(9, bodyY + 1, 1, 6, tc); rect(22, bodyY + 1, 1, 6, tc);
  rect(10, bodyY + 7, 12, 1, tcD); rect(20, bodyY + 1, 2, 6, tcD);
  const sleeveLong = a.top !== 0;
  rect(7, bodyY + 1 + swing, 3, sleeveLong ? 6 : 3, tc); rect(22, bodyY + 2 - swing, 3, sleeveLong ? 6 : 3, tcD);
  if (!sleeveLong) { rect(7, bodyY + 4 + swing, 3, 3, skin); rect(22, bodyY + 5 - swing, 3, 3, skinD); }
  rect(7, bodyY + 7 + swing, 3, 2, skin); rect(22, bodyY + 8 - swing, 3, 2, skinD);
  rect(14, bodyY - 1, 4, 2, skinD); // 목
  switch (a.top) {
    case 0: rect(13, bodyY, 6, 1, skinD); break;
    case 1: rect(11, bodyY - 1, 10, 2, tcD); set(14, bodyY + 2, '#eee'); set(17, bodyY + 2, '#eee'); set(14, bodyY + 3, '#eee'); set(17, bodyY + 3, '#eee'); rect(12, bodyY + 4, 8, 3, tcD); rect(13, bodyY + 4, 6, 1, tc); break;
    case 2: poly([[13, bodyY], [16, bodyY + 2], [19, bodyY], [19, bodyY + 1], [16, bodyY + 3], [13, bodyY + 1]], '#fff'); rect(15, bodyY + 2, 2, 5, '#b8323a'); set(15, bodyY + 7, '#8a2229'); set(16, bodyY + 7, '#8a2229'); break;
    case 3: rect(10, bodyY, 12, 2, tcD); for (let x = 10; x < 22; x += 2) for (let y = bodyY + 3; y < bodyY + 7; y += 2) set(x, y, tcL); break;
    case 4: rect(14, bodyY, 4, 8, '#f4f4f4'); rect(13, bodyY, 1, 8, tcD); rect(18, bodyY, 1, 8, tcD); set(12, bodyY + 5, tcD); set(19, bodyY + 5, tcD); break;
    case 5: rect(13, bodyY, 6, 1, tcD); rect(14, bodyY + 3, 4, 2, tcL); break;
  }

  // 머리 볼륨 (얼굴보다 크게, 버즈컷 제외)
  const buzz = a.hair === 7, slick = a.hair === 4;
  if (!buzz) {
    ell(HX, HY - 2, slick ? 10.5 : 11.8, slick ? 10 : 11, hc, (x, y) => y <= HY + 2);
    ell(HX, HY - 2, slick ? 10.5 : 11.8, slick ? 10 : 11, hcD, (x, y) => y > HY - 1 && y <= HY + 2);
  }
  // 얼굴
  poly([[7, HY - 6], [25, HY - 6], [25.5, HY + 3], [23, HY + 7], [19, HY + 9], [13, HY + 9], [9, HY + 7], [6.5, HY + 3]], skin);
  poly([[22, HY - 2], [25.5, HY - 2], [25.5, HY + 3], [23, HY + 7], [19, HY + 9], [18, HY + 9], [22, HY + 5]], skinD);
  rect(6, HY, 1, 3, skin); rect(26, HY, 1, 3, skinD);

  // 인상: 큰 눈 (3x5), 눈썹, 입
  const ey = HY + 1, lx = 10, rx = 19;
  const eyeBase = (x, { lid = 0, droop = 0, tilt = 0, narrow = false } = {}) => {
    const top = narrow ? 2 : 0;
    // 속눈썹(윗선)
    for (let i = -1; i < 4; i++) set(x + i, ey + top - 1 + (i < 1 ? tilt : 0) + (i > 1 ? -tilt : 0) + (i === -1 || i === 3 ? droop : 0), INK);
    // 눈동자
    for (let j = top; j < 4; j++) for (let i = 0; i < 3; i++) set(x + i, ey + j, j >= 2 ? shade(ec, .7) : ec);
    set(x, ey + top, '#ffffff'); if (!narrow) set(x + 2, ey + 2, '#ffffff');
    for (let i = 0; i < 3; i++) set(x + i, ey + 4, lid ? INK : skinD);
  };
  let brows = [], mouth = [], eyeOpt = {};
  switch (a.face) {
    case 0: eyeOpt = {}; brows = [['', 0], ['', 0]]; mouth = [[15, ey + 7], [16, ey + 7, 1]]; break; // 훈남
    case 1: eyeOpt = { narrow: true, tilt: 1 }; brows = [['in', 1], ['in', 1]]; mouth = [[15, ey + 7], [16, ey + 7]]; break; // 냉미남
    case 2: eyeOpt = { droop: 1 }; brows = [['sad', 0], ['sad', 0]]; mouth = [[14, ey + 6], [15, ey + 7], [16, ey + 7], [17, ey + 6], [15, ey + 8, '#e98a8a'], [16, ey + 8, '#e98a8a']]; break; // 강아지상
    case 3: eyeOpt = { tilt: 1, droop: -1 }; brows = [['up', 0], ['up', 0]]; mouth = [[14, ey + 7], [15, ey + 6], [16, ey + 6], [17, ey + 7]]; break; // 고양이상
    case 4: eyeOpt = {}; brows = [['', 0], ['', -1]]; mouth = [[14, ey + 6], [15, ey + 7], [16, ey + 7], [17, ey + 6], [16, ey + 8, '#e98a8a']]; break; // 장난꾸러기
    default: eyeOpt = { narrow: true }; brows = [['', 1], ['', 1]]; mouth = [[15, ey + 7], [16, ey + 7]]; break; // 졸린 눈
  }
  for (const x0 of [lx, rx]) {
    if (blink || (a.face === 4 && x0 === rx)) { set(x0 - 1, ey + 2, INK); set(x0, ey + 3, INK); set(x0 + 1, ey + 3, INK); set(x0 + 2, ey + 3, INK); set(x0 + 3, ey + 2, INK); }
    else eyeBase(x0, eyeOpt);
  }
  brows.forEach(([k, o], idx) => {
    const x0 = idx ? rx : lx, y0 = ey - 3 + o;
    for (let i = -1; i < 4; i++) {
      let d = 0;
      if (k === 'in') d = idx ? (i < 1 ? 1 : 0) : (i > 1 ? 1 : 0);
      if (k === 'sad') d = idx ? (i > 1 ? 1 : 0) : (i < 1 ? 1 : 0);
      if (k === 'up') d = idx ? (i > 2 ? -1 : 0) : (i < 0 ? -1 : 0);
      set(x0 + i, y0 + d, hcD);
    }
  });
  for (const [x, y, c] of mouth) set(x, y, typeof c === 'string' ? c : (c ? skinDD : '#8a4a44'));
  set(9, ey + 5, '#f4b2a8'); set(10, ey + 5, '#f4b2a8'); set(22, ey + 5, '#f4b2a8'); set(23, ey + 5, '#f4b2a8');
  set(16, ey + 5, skinDD);

  // 앞머리: 열마다 앞머리 끝 높이(bt)를 정해서 채움
  const bangs = (fn, x0 = 6, x1 = 26) => { for (let x = x0; x <= x1; x++) { const bt = fn(x); if (bt == null) continue; for (let y = HY - 9; y <= bt; y++) if (!(y < HY - 6 && Math.abs(x - HX) > 11)) set(x, y, hc); set(x, bt, hcD); } };
  const side = (len, x0 = 5, x1 = 26) => { rect(x0, HY - 3, 2, len, hc); rect(x1, HY - 3, 2, len, hcD); };
  const shine = () => { for (const [x, y] of [[10, -7], [11, -8], [12, -8], [13, -8], [14, -9], [19, -8], [20, -8]]) set(x, HY + y, hcL); };
  const jag = (x, base, step = 3) => base + ((x % step) === 0 ? -1 : 0);
  switch (a.hair) {
    case 0: bangs(x => jag(x, ey - 1 - Math.round((x - 6) / 8))); side(6); shine(); break; // 댄디컷
    case 1: ell(HX, HY - 7, 11, 6, hc); bangs(x => jag(x, ey - 3)); rect(5, HY - 3, 2, 4, hcD); rect(26, HY - 3, 2, 4, hcD); shine(); break; // 투블럭
    case 2: bangs(x => x < 12 ? ey - 1 - Math.round((12 - x) / 3) + 1 : x <= 14 ? ey - 5 : ey - 1 - Math.round((26 - x) / 5)); set(13, ey - 6, skin); side(7); shine(); break; // 가르마펌
    case 3: bangs(x => x >= 9 && x <= 12 ? ey + (x === 11 ? 0 : -1) : ey - 5); set(12, ey, hc); set(13, ey - 1, hcD); side(5); shine(); break; // 쉼표머리
    case 4: bangs(x => ey - 6 + (x % 4 === 0 ? 1 : 0)); for (let x = 9; x < 24; x += 3) set(x, HY - 9, hcD); rect(6, HY - 4, 2, 4, hc); rect(25, HY - 4, 2, 4, hcD); shine(); break; // 올백
    case 5: bangs(x => jag(x, ey - 1, 2)); side(10); shine(); break; // 울프컷
    case 6: bangs(x => ey - 3); for (let x = 7; x < 26; x += 2) set(x, ey - 2, hc); side(4); shine(); break; // 크롭컷
    case 7: ell(HX, HY - 3, 10.5, 9, hcD, (x, y) => y <= HY - 4); for (let x = 9; x < 24; x += 2) set(x, HY - 10, hc); break; // 버즈컷
    case 8: bangs(x => ey); side(7); shine(); break; // 덮은 머리
    case 9: for (const [x, h] of [[7, 3], [10, 4], [14, 4], [18, 4], [22, 4], [25, 3]]) poly([[x - 2, HY - 8], [x + 2, HY - 8], [x + 1, HY - 9 - h]], hc); bangs(x => jag(x, ey - 2, 2)); side(5); shine(); break; // 삐죽 머리
    case 10: bangs(x => jag(x, ey - 1)); side(8); ell(HX, HY - 12, 3, 2.2, hc); set(HX, HY - 12, hcL); shine(); break; // 반묶음
    case 11: bangs(x => ey - 1); side(12); shine(); break; // 단발
    case 12: bangs(x => x > 14 && x < 18 ? ey - 4 : ey - 1); side(16); shine(); break; // 긴 머리
  }

  // 소품
  if (a.acc === 1) { // 뿔테 안경
    const fc = '#2a2326';
    for (const x0 of [lx, rx]) { rect(x0 - 2, ey - 1, 7, 1, fc); rect(x0 - 2, ey + 5, 7, 1, fc); rect(x0 - 2, ey - 1, 1, 7, fc); rect(x0 + 4, ey - 1, 1, 7, fc); }
    set(15, ey + 1, fc); set(16, ey + 1, fc); set(17, ey + 1, fc);
  }
  if (a.acc === 2) { // 동그란 안경
    const fc = '#b08a3e';
    for (const x0 of [lx, rx]) { rect(x0 - 1, ey - 1, 5, 1, fc); rect(x0 - 1, ey + 5, 5, 1, fc); rect(x0 - 2, ey, 1, 5, fc); rect(x0 + 4, ey, 1, 5, fc); }
    set(15, ey + 2, fc); set(16, ey + 2, fc); set(17, ey + 2, fc);
  }
  if (a.acc === 3) { set(6, HY + 3, '#f2d06b'); set(6, HY + 4, '#f2d06b'); set(5, HY + 4, '#f2d06b'); }
  if (a.acc === 4) { rect(20, ey + 6, 3, 2, '#f1d3b0'); set(21, ey + 6, '#d9b48f'); }

  // 테두리
  const out = g.map(r => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => g[y + j]?.[x + i])) out[y][x] = '#231b24';
  }
  return out;
}

// 캔버스에 그리기 (x, y는 발 중앙 기준)
export function draw(ctx, av, x, y, scale, opts = {}) {
  const px = pixels(av, opts);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const c = px[j][i]; if (!c) continue;
    ctx.fillStyle = c;
    const ix = opts.flip ? W - 1 - i : i;
    ctx.fillRect(Math.round(x + (ix - W / 2) * scale), Math.round(y + (j - H) * scale), Math.ceil(scale), Math.ceil(scale));
  }
}

export function canvasFor(av, scale = 2, opts = {}) {
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = H * scale;
  c.className = 'avatar-canvas';
  draw(c.getContext('2d'), av, W * scale / 2, H * scale, scale, opts);
  return c;
}
