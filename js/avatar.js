// 캐릭터: 사용자가 그린 파츠(피부·눈·눈썹·머리·상의·바지)를 같은 캔버스(212x321) 위치 그대로 겹쳐 그림
// assets/avatar-parts-v9.png 한 장에 모아 둠. 색은 원래 그림의 명암을 살려서 바꿈
// 이펙트는 예전 시트(assets/chars.png) 아래 줄을 씀
const SRC_W = 212, SRC_H = 321;
export const W = 60, H = Math.round(SRC_H * W / SRC_W); // 그리기 단위 (발이 아래 끝)
const PART = {"skin0": [0, 0, 139, 271, 35, 44], "skin1": [141, 0, 139, 273, 35, 43], "skin2": [282, 0, 139, 273, 35, 43], "eyes0": [423, 0, 101, 30, 53, 135], "eyes1": [526, 0, 101, 25, 53, 138], "eyes2": [629, 0, 101, 29, 53, 135], "brow0": [732, 0, 93, 5, 58, 132], "brow1": [827, 0, 98, 8, 55, 128], "brow2": [0, 275, 100, 10, 53, 129], "hair0": [102, 275, 161, 138, 24, 25], "hair1": [265, 275, 166, 138, 22, 25], "hair2": [433, 275, 186, 143, 10, 16], "hair3": [621, 275, 173, 131, 18, 24], "hair4": [796, 275, 178, 140, 13, 24], "top0": [0, 420, 110, 72, 50, 182], "top1": [112, 420, 114, 73, 49, 183], "top2": [228, 420, 96, 69, 57, 187], "bottom0": [326, 420, 85, 67, 62, 248], "bottom1": [413, 420, 88, 72, 62, 245]};

const HAIR_C = ['#1f1f1f', '#5a5a5a', '#574f46', '#a5a09b', '#ebddcd'];
const CLOTH_C = ['원래 색', '#3a3a44', '#ececf2', '#9a9ca8', '#2f3d66', '#cdb592', '#6f7651', '#8fb8e0', '#e7a5b8', '#b8473f'];
const EYE_C = ['원래 색', '#2a2a30', '#6b4a35', '#a0764f', '#8a8f99', '#4a6fb0', '#4f8a5f', '#a8444a'];
const PANTS_C = ['원래 색', '#3a3a44', '#9a9ca8', '#2f3d66', '#4d6fa0', '#cdb592', '#6f7651'];
export const OPTIONS = {
  skin: ['피부 1', '피부 2', '피부 3'],
  hair: ['머리 1', '머리 2', '머리 3', '머리 4', '머리 5'],
  hairColor: HAIR_C,
  eyes: ['눈 1', '눈 2', '눈 3'],
  eyeColor: EYE_C,
  brow: ['눈썹 1', '눈썹 2', '눈썹 3'],
  top: ['상의 1', '상의 2', '상의 3'],
  topColor: CLOTH_C,
  bottom: ['바지 1', '바지 2'],
  bottomColor: PANTS_C,
  fx: ['없음', '반짝이', '땀방울', '화남 표시', '물음표', '하트', '당황', '말풍선', '느낌표', '음표', '소용돌이'],
};
export const LABELS = { skin: '피부', hair: '머리', hairColor: '머리 색', eyes: '눈', eyeColor: '눈 색', brow: '눈썹', top: '상의', topColor: '상의 색', bottom: '바지', bottomColor: '바지 색', fx: '이펙트' };
// 꾸미기 화면에서 그림으로 고르는 항목과, 얼굴만 크게 보여 줄 항목
export const PICK = { skin: 'body', hair: 'face', eyes: 'face', brow: 'face', top: 'body', bottom: 'body' };

const rnd = n => Math.random() * n | 0;
export function randomAvatar() {
  const a = {};
  for (const k in OPTIONS) a[k] = rnd(OPTIONS[k].length);
  a.fx = Math.random() < .6 ? 0 : a.fx;
  return a;
}
export function normalize(a) {
  const out = { skin: 0, hair: 0, hairColor: 0, eyes: 0, eyeColor: 0, brow: 0, top: 0, topColor: 0, bottom: 0, bottomColor: 0, fx: 0, ...(a || {}) };
  for (const k in OPTIONS) out[k] = Math.min(Math.max(0, out[k] | 0), OPTIONS[k].length - 1);
  return out;
}

const sheet = new Image(), fxImg = new Image();
let left = 2;
const waiting = new Set();
const done = () => { if (--left === 0) { for (const f of waiting) f(); waiting.clear(); } };
sheet.onload = done; fxImg.onload = done;
sheet.src = new URL('../assets/avatar-parts-v9.png', import.meta.url).href;
fxImg.src = new URL('../assets/chars.png', import.meta.url).href + '?v=7';
const isReady = () => left === 0;
export const whenReady = f => { if (isReady()) f(); else waiting.add(f); };

// 파츠 한 개 (색 바꾸기 포함) → 캔버스, 기억해 둠
const partCache = new Map();
function part(key, color, iris = false) {
  const id = key + color + iris;
  if (partCache.has(id)) return partCache.get(id);
  const [x, y, w, h] = PART[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(sheet, x, y, w, h, 0, 0, w, h);
  if (color && color.startsWith('#')) {
    const T = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    const d = g.getImageData(0, 0, w, h), p = d.data;
    const ls = [];
    // iris: 눈동자(보랏빛, 너무 어둡거나 하얗지 않은 곳)만 바꿈. 속눈썹·하이라이트·분홍 눈꺼풀은 그대로
    const pick = i => !iris || (p[i + 2] > p[i] + 6 && (p[i] + p[i + 1] + p[i + 2]) / 3 >= 45 && (p[i] + p[i + 1] + p[i + 2]) / 3 < 215);
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200 && pick(i)) ls.push((p[i] + p[i + 1] + p[i + 2]) / 3);
    ls.sort((a, b) => a - b);
    const m = Math.max(20, ls[ls.length >> 1] || 128); // 원래 그림의 가운데 밝기 = 새 색
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3] || !pick(i)) continue;
      const l = (p[i] + p[i + 1] + p[i + 2]) / 3;
      for (let j = 0; j < 3; j++) p[i + j] = l <= m ? T[j] * l / m : T[j] + (255 - T[j]) * (l - m) / (255 - m);
    }
    g.putImageData(d, 0, 0);
  }
  partCache.set(id, c);
  return c;
}
// 캐릭터 한 명 (원본 크기 212x321) → 캔버스, 기억해 둠
const bodyCache = new Map();
function body(av) {
  const a = normalize(av);
  const id = [a.skin, a.hair, a.hairColor, a.eyes, a.eyeColor, a.brow, a.top, a.topColor, a.bottom, a.bottomColor].join('.');
  if (bodyCache.has(id)) return bodyCache.get(id);
  const c = document.createElement('canvas'); c.width = SRC_W; c.height = SRC_H;
  const g = c.getContext('2d');
  const put = (key, color, iris) => { const p = PART[key], src = part(key, color, iris); g.drawImage(src, p[4], p[5]); };
  put('skin' + a.skin); put('bottom' + a.bottom, PANTS_C[a.bottomColor]); put('top' + a.top, CLOTH_C[a.topColor]);
  put('eyes' + a.eyes, EYE_C[a.eyeColor], true); put('hair' + a.hair, HAIR_C[a.hairColor]); put('brow' + a.brow);
  if (bodyCache.size > 80) bodyCache.clear();
  bodyCache.set(id, c);
  return c;
}

// 캔버스에 그리기 (x, y는 발 중앙 기준). opts: frame(걷기), pose 'sit'(다리 가림), flip, crop 'face'(얼굴만)
const SIT = 16, FX_W = 60, FX_H = 30, OLD_H = 86;
export function draw(ctx, av, x, y, scale, opts = {}) {
  if (!isReady()) return;
  const a = normalize(av), src = body(a), k = SRC_W / W;
  const sit = opts.pose === 'sit';
  const h = sit ? H - SIT : H;
  const bob = opts.frame === 1 ? -1 : 0;
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.translate(Math.round(x), Math.round(y + bob * scale));
  if (opts.flip) ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0, SRC_W, h * k, -W * scale / 2, -h * scale, W * scale, h * scale);
  if (opts.flip) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  if (a.fx) ctx.drawImage(fxImg, (a.fx - 1) * FX_W, OLD_H, FX_W, FX_H, -W * scale * .62, -(h + 2) * scale, W * scale * .6, FX_H * scale * .6);
  ctx.restore();
}

export function canvasFor(av, scale = 2, opts = {}) {
  const c = document.createElement('canvas');
  c.className = 'avatar-canvas';
  if (opts.crop === 'face') { // 얼굴만 크게
    c.width = W * scale; c.height = W * scale;
    whenReady(() => { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(body(av), 6, 4, 200, 200, 0, 0, c.width, c.height); });
    return c;
  }
  c.width = W * scale; c.height = (H + 6) * scale;
  whenReady(() => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, av, W * scale / 2, c.height, scale, opts); });
  return c;
}
