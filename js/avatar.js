// 도트 캐릭터: 16x24 픽셀을 층별로 그려서 만듦
export const W = 16, H = 24;

export const OPTIONS = {
  skin: ['#ffe0c7', '#f6c9a0', '#dca27a', '#a9714b'],
  hair: ['짧은 머리', '단발', '긴 머리', '삐죽 머리', '포니테일', '양갈래 똥머리'],
  hairColor: ['#2b2230', '#5a3a2a', '#9a6233', '#e2b553', '#c9472f', '#e48fb4', '#5d7ad6', '#d9dde6'],
  eye: ['#2b2230', '#6b4226', '#2f6bd8', '#2f9a5d', '#8e4fd1', '#d14f4f'],
  top: ['반팔 티', '후드티', '셔츠', '줄무늬 니트'],
  topColor: ['#f4f4f4', '#2b2f3a', '#e5484d', '#3a6ee8', '#f2c84b', '#57b26a', '#f08fb0', '#8b6cd8'],
  bottom: ['긴 바지', '반바지', '치마'],
  bottomColor: ['#2f3e66', '#3b3b44', '#8a6a4a', '#c9c9d2', '#6c5bb8', '#b8434a'],
};
export const LABELS = { skin: '피부', hair: '머리 모양', hairColor: '머리색', eye: '눈색', top: '상의', topColor: '상의 색', bottom: '하의', bottomColor: '하의 색' };

export function randomAvatar() {
  const r = k => Math.random() * OPTIONS[k].length | 0;
  return Object.fromEntries(Object.keys(OPTIONS).map(k => [k, r(k)]));
}
export function normalize(a) {
  const d = { skin: 0, hair: 0, hairColor: 0, eye: 0, top: 0, topColor: 3, bottom: 0, bottomColor: 0 };
  const out = { ...d, ...(a || {}) };
  for (const k in OPTIONS) out[k] = Math.min(Math.max(0, out[k] | 0), OPTIONS[k].length - 1);
  return out;
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
};

// 픽셀 배열 만들기. frame: 0/1 걷기, pose: stand/sit
export function pixels(av, { frame = 0, pose = 'stand', blink = false } = {}) {
  const a = normalize(av);
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const skin = OPTIONS.skin[a.skin], skinD = shade(skin, .85);
  const hc = OPTIONS.hairColor[a.hairColor], hcD = shade(hc, .75), hcL = shade(hc, 1.25);
  const tc = OPTIONS.topColor[a.topColor], tcD = shade(tc, .8);
  const bc = OPTIONS.bottomColor[a.bottomColor], bcD = shade(bc, .8);
  const sit = pose === 'sit';
  const dy = sit ? 3 : 0; // 앉으면 몸이 내려감

  // 뒷머리 (긴 머리, 포니테일)
  if (a.hair === 2) rect(3, 5 + dy, 10, 9, hcD);
  if (a.hair === 4) { rect(12, 5 + dy, 2, 7, hcD); set(13, 12 + dy, hcD); }

  // 다리·신발
  if (!sit) {
    const l = frame === 1 ? 1 : 0, r = frame === 1 ? 0 : 1;
    const legC = a.bottom === 0 ? bc : skin;
    rect(5, 18 - l, 2, 4 + l, legC); rect(9, 18 - r, 2, 4 + r, legC);
    if (a.bottom === 0) { set(6, 18, bcD); set(10, 18, bcD); }
    rect(5, 22 - l, 3, 1, '#3a2f2a'); rect(8, 22 - r, 3, 1, '#3a2f2a');
  } else {
    rect(4, 19, 8, 2, a.bottom === 0 ? bc : skin);
    rect(3, 21, 3, 1, '#3a2f2a'); rect(10, 21, 3, 1, '#3a2f2a');
  }
  // 하의
  if (a.bottom === 0) rect(5, 16 + dy, 6, 2, bc);
  if (a.bottom === 1) { rect(5, 16 + dy, 6, 3, bc); set(7, 18 + dy, null); set(8, 18 + dy, null); rect(5, 18 + dy, 2, 1, bcD); rect(9, 18 + dy, 2, 1, bcD); }
  if (a.bottom === 2) { rect(4, 16 + dy, 8, 3, bc); rect(4, 18 + dy, 8, 1, bcD); }

  // 몸통·팔
  rect(5, 12 + dy, 6, 4, tc);
  rect(4, 12 + dy, 1, 4, tc); rect(11, 12 + dy, 1, 4, tc);
  const armSwing = !sit && frame === 1 ? 1 : 0;
  if (a.top === 0) { rect(3, 12 + dy, 1, 2, tc); rect(12, 12 + dy, 1, 2, tc); rect(3, 14 + dy - armSwing, 1, 2, skin); rect(12, 14 + dy, 1, 2, skin); }
  else { rect(3, 12 + dy, 1, 4 - armSwing, tc); rect(12, 12 + dy, 1, 4, tc); set(3, 16 + dy - armSwing, skin); set(12, 16 + dy, skin); }
  if (a.top === 1) { rect(6, 12 + dy, 4, 1, tcD); set(7, 13 + dy, '#fff'); set(8, 13 + dy, '#fff'); rect(6, 15 + dy, 4, 1, tcD); }
  if (a.top === 2) { set(6, 12 + dy, '#fff'); set(9, 12 + dy, '#fff'); for (let y = 13; y < 16; y++) set(8, y + dy, tcD); }
  if (a.top === 3) { rect(4, 13 + dy, 8, 1, tcD); rect(4, 15 + dy, 8, 1, tcD); }

  // 머리·얼굴
  rect(4, 4 + dy, 8, 8, skin);
  rect(5, 11 + dy, 6, 1, skin); set(7, 12 + dy, skinD); set(8, 12 + dy, skinD);
  const ec = OPTIONS.eye[a.eye];
  if (blink) { rect(5, 8 + dy, 2, 1, '#2b2230'); rect(9, 8 + dy, 2, 1, '#2b2230'); }
  else { rect(5, 7 + dy, 2, 2, ec); rect(9, 7 + dy, 2, 2, ec); set(5, 7 + dy, '#fff'); set(9, 7 + dy, '#fff'); }
  set(4, 9 + dy, '#f3a3a3'); set(11, 9 + dy, '#f3a3a3');
  set(7, 10 + dy, shade(skin, .7)); set(8, 10 + dy, shade(skin, .7));

  // 앞머리
  rect(4, 2 + dy, 8, 2, hc); rect(3, 3 + dy, 10, 2, hc); rect(5, 1 + dy, 6, 1, hc);
  set(6, 2 + dy, hcL); set(7, 2 + dy, hcL);
  switch (a.hair) {
    case 0: rect(4, 5 + dy, 3, 1, hc); set(11, 5 + dy, hc); break;
    case 1: rect(3, 5 + dy, 1, 6, hc); rect(12, 5 + dy, 1, 6, hc); rect(4, 5 + dy, 8, 1, hc); set(4, 6 + dy, hc); set(11, 6 + dy, hc); break;
    case 2: rect(3, 5 + dy, 1, 8, hc); rect(12, 5 + dy, 1, 8, hc); rect(4, 5 + dy, 3, 1, hc); rect(9, 5 + dy, 3, 1, hc); break;
    case 3: set(4, 1 + dy, hc); set(7, 0 + dy, hc); set(10, 0 + dy, hc); set(12, 2 + dy, hc); set(3, 2 + dy, hc); rect(4, 5 + dy, 2, 1, hc); set(8, 5 + dy, hc); set(11, 5 + dy, hc); break;
    case 4: rect(4, 5 + dy, 8, 1, hc); set(12, 4 + dy, hc); set(3, 5 + dy, hc); break;
    case 5: rect(1, 2 + dy, 2, 3, hc); rect(13, 2 + dy, 2, 3, hc); set(1, 2 + dy, hcL); set(13, 2 + dy, hcL); rect(4, 5 + dy, 3, 1, hc); rect(9, 5 + dy, 3, 1, hc); break;
  }

  // 테두리
  const out = g.map(r => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => g[y + j]?.[x + i])) out[y][x] = '#2b2233';
  }
  return out;
}

// 캔버스에 그리기 (x, y는 발 중앙 기준)
export function draw(ctx, av, x, y, scale, opts = {}) {
  const px = pixels(av, opts);
  const flip = opts.flip;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const c = px[j][i]; if (!c) continue;
    ctx.fillStyle = c;
    const ix = flip ? W - 1 - i : i;
    ctx.fillRect(Math.round(x + (ix - W / 2) * scale), Math.round(y + (j - H) * scale), Math.ceil(scale), Math.ceil(scale));
  }
}

// 작은 캔버스 요소로 만들기
export function canvasFor(av, scale = 4, opts = {}) {
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = H * scale;
  c.className = 'avatar-canvas';
  const ctx = c.getContext('2d');
  draw(ctx, av, W * scale / 2, H * scale, scale, opts);
  return c;
}
