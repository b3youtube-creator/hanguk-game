// 캐릭터 v5: 사용자가 준 부위별 시트(얼굴·머리·눈·상의·하의)를 조립하고 색을 입힘
// 부위 그림: assets/avatar-parts.png, 위치: avatar-parts.js
import { PARTS } from './avatar-parts.js';

export const W = 64, H = 96;
const FEET = 95; // 발바닥 아래 줄

const HAIR_COLORS = ['#2b2433', '#3e2b28', '#6b4630', '#a8743f', '#d9b36a', '#c9ccd6', '#f4f1ee', '#7b8494', '#2f4a8a', '#5f9be0', '#a8343a', '#c06b9a', '#6d4bb0'];
const CLOTH = ['원래', '#f2f2f2', '#24212b', '#2f4a8a', '#6fa2e0', '#7a2a35', '#d9b65f', '#4b7a57', '#bda88e', '#8e97aa', '#e9a3b7', '#8a5cc2', '#e07a3a'];
const SKINS = ['원래', '#f6d6c2', '#e3b18e', '#c58b62'];

export const OPTIONS = {
  hair: ['댄디 컷', '넘긴 머리', '사이드 펌', '가르마', '쉼표 머리', '부스스 머리', '바보털 머리'],
  hairColor: HAIR_COLORS,
  head: ['얼굴 1', '얼굴 2'],
  eye: ['회색 눈', '갈색 눈', '초록 눈', '흑갈색 눈', '분홍 눈', '반짝 눈', '진회색 눈', '파란 눈', '보라 눈'],
  mouth: ['없음', '기본', '미소', '놀람'],
  skin: SKINS,
  top: ['셔츠·넥타이', '셔츠·회색 넥타이', '니트 조끼', '가디건', '후드티', '반팔 티', '야구 점퍼'],
  topColor: CLOTH,
  bottom: ['슬랙스', '정장 바지', '반바지'],
  bottomColor: CLOTH.slice(0, 10),
  fx: ['없음', '반짝이', '땀방울', '화남 표시', '물음표', '하트', '당황', '말풍선', '느낌표', '음표', '소용돌이'],
};
export const LABELS = { hair: '머리 모양', hairColor: '머리색', head: '얼굴형', eye: '눈', mouth: '입', skin: '피부', top: '상의', topColor: '상의 색', bottom: '하의', bottomColor: '하의 색', fx: '이펙트' };

const HAIR_DY = [-15, -8, -8, -13, -10, -15, -15];
// 옷마다 색을 입힐 부분: dark = 어두운 천, light = 밝은 천
const TOP_MODE = ['light', 'light', 'dark', 'dark', 'light', 'dark', 'dark'];
const BOT_MODE = ['dark', 'dark', 'light'];

export function randomAvatar() {
  const r = k => Math.random() * OPTIONS[k].length | 0;
  const a = Object.fromEntries(Object.keys(OPTIONS).map(k => [k, r(k)]));
  if (Math.random() < .4) a.hairColor = 0;
  if (Math.random() < .4) a.topColor = 0;
  if (Math.random() < .5) a.bottomColor = 0;
  if (Math.random() < .6) a.fx = 0;
  if (Math.random() < .6) a.skin = 0;
  return a;
}
export function normalize(a) {
  const d = { hair: 0, hairColor: 0, head: 0, eye: 0, mouth: 1, skin: 0, top: 0, topColor: 0, bottom: 0, bottomColor: 0, fx: 0 };
  const out = { ...d, ...(a || {}) };
  for (const k in OPTIONS) out[k] = Math.min(Math.max(0, out[k] | 0), OPTIONS[k].length - 1);
  return out;
}

/* ---------- 그림 불러오기 ---------- */
const atlas = new Image();
let ready = false;
const waiting = new Set();
atlas.onload = () => { ready = true; for (const f of waiting) f(); waiting.clear(); };
atlas.src = new URL('../assets/avatar-parts.png', import.meta.url).href;
export const whenReady = f => { if (ready) f(); else waiting.add(f); };

/* ---------- 색 입히기 ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shade = (c, f) => c.map(v => v * f);
const tint = (c, f) => c.map(v => v + (255 - v) * f);
const partCache = new Map();
function part(name, recolor) {
  const key = name + '|' + (recolor ? JSON.stringify(recolor) : '');
  let c = partCache.get(key);
  if (c) return c;
  const [x, y, w, h] = PARTS[name].r;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.drawImage(atlas, x, y, w, h, 0, 0, w, h);
  if (recolor) {
    const d = g.getImageData(0, 0, w, h), p = d.data;
    const { lo, hi } = PARTS[name];
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const L = .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2];
      let out = null;
      if (recolor.skin) {
        if (p[i] > 130 && p[i] >= p[i + 1] && p[i] > p[i + 2] + 5) { const s = recolor.skin, base = [250, 228, 218]; out = [p[i] * s[0] / base[0], p[i + 1] * s[1] / base[1], p[i + 2] * s[2] / base[2]]; }
      } else {
        const c0 = recolor.color, mode = recolor.mode;
        if (mode === 'all') {
          const t = Math.max(0, Math.min(1, (L - lo) / (hi - lo)));
          out = t < .5 ? lerp(shade(c0, .3), c0, t * 2) : lerp(c0, tint(c0, .55), (t - .5) * 2);
        } else if (mode === 'dark' && L < 150) {
          const t = Math.max(0, Math.min(1, (L - lo) / (150 - lo)));
          out = t < .5 ? lerp(shade(c0, .35), c0, t * 2) : lerp(c0, tint(c0, .35), (t - .5) * 2);
        } else if (mode === 'light' && L > 110) {
          const t = Math.max(0, Math.min(1, (L - 110) / (hi - 110)));
          out = t < .6 ? lerp(shade(c0, .55), c0, t / .6) : lerp(c0, tint(c0, .45), (t - .6) / .4);
        }
      }
      if (out) { p[i] = out[0]; p[i + 1] = out[1]; p[i + 2] = out[2]; }
    }
    g.putImageData(d, 0, 0);
  }
  if (partCache.size > 400) partCache.clear();
  partCache.set(key, c);
  return c;
}

/* ---------- 조립 ---------- */
const spriteCache = new Map();
function sprite(av) {
  const a = normalize(av);
  const key = JSON.stringify(a);
  let c = spriteCache.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const cx = W / 2, feet = FEET - 2;
  const skin = a.skin ? hex(SKINS[a.skin]) : null;
  const cloth = (idx, list, mode) => idx ? { color: hex(list[idx]), mode } : null;
  const bot = part(`bot${a.bottom}`, cloth(a.bottomColor, OPTIONS.bottomColor, BOT_MODE[a.bottom]));
  const top = part(`top${a.top}`, cloth(a.topColor, CLOTH, TOP_MODE[a.top]));
  const head = part(`head${a.head}`, skin ? { skin } : null);
  const eye = part(`eye${a.eye}`);
  const hair = part(`hair${a.hair}`, a.hairColor ? { color: hex(HAIR_COLORS[a.hairColor]), mode: 'all' } : null);
  const by = feet - bot.height;
  const ty = by - top.height + (a.bottom === 2 ? 5 : 6);
  const hy = ty - head.height + 5;
  // 신발
  g.fillStyle = '#2a2230'; g.fillRect(cx - 8, feet - 1, 7, 3); g.fillRect(cx + 1, feet - 1, 7, 3);
  g.fillStyle = '#4a3f52'; g.fillRect(cx - 7, feet - 1, 5, 1); g.fillRect(cx + 2, feet - 1, 5, 1);
  g.drawImage(bot, Math.round(cx - bot.width / 2), by);
  g.drawImage(head, Math.round(cx - head.width / 2), hy);
  // 손
  const sk = skin ? `rgb(${skin.join(',')})` : '#fae2d6';
  for (const sx of [Math.round(cx - top.width / 2) + 1, Math.round(cx + top.width / 2) - 4]) {
    g.fillStyle = '#46323c'; g.fillRect(sx - 1, ty + top.height - 7, 5, 5);
    g.fillStyle = sk; g.fillRect(sx, ty + top.height - 6, 3, 3);
  }
  g.drawImage(top, Math.round(cx - top.width / 2), ty);
  g.drawImage(eye, Math.round(cx - eye.width / 2), hy + 23);
  // 입
  const mc = '#a8505c';
  g.fillStyle = mc;
  if (a.mouth === 1) g.fillRect(cx - 1, hy + 34, 2, 1);
  if (a.mouth === 2) { g.fillRect(cx - 2, hy + 33, 1, 1); g.fillRect(cx - 1, hy + 34, 2, 1); g.fillRect(cx + 1, hy + 33, 1, 1); }
  if (a.mouth === 3) { g.fillRect(cx - 1, hy + 33, 2, 2); }
  g.drawImage(hair, Math.round(cx - hair.width / 2), hy + HAIR_DY[a.hair]);
  if (a.fx) { const fx = part(`fx${a.fx}`); g.drawImage(fx, Math.max(0, cx - 30 - fx.width / 2 + 8), Math.max(0, hy - 14)); }
  if (spriteCache.size > 200) spriteCache.clear();
  spriteCache.set(key, c);
  return c;
}

// 캔버스에 그리기 (x, y는 발 중앙 기준)
// opts: frame(걷기 1이면 살짝 들썩), pose 'sit'(다리를 가리고 앉은 모습), flip
export function draw(ctx, av, x, y, scale, opts = {}) {
  if (!ready) return;
  const s = sprite(av);
  const sit = opts.pose === 'sit';
  const srcH = sit ? H - 20 : H;
  const bob = opts.frame === 1 ? -1 : 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y + ((sit ? 0 : H - FEET) + bob) * scale));
  if (opts.flip) ctx.scale(-1, 1);
  ctx.drawImage(s, 0, 0, W, srcH, -W * scale / 2, -srcH * scale, W * scale, srcH * scale);
  ctx.restore();
}

export function canvasFor(av, scale = 2, opts = {}) {
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = H * scale;
  c.className = 'avatar-canvas';
  whenReady(() => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, av, W * scale / 2, FEET * scale, scale, opts); });
  return c;
}
