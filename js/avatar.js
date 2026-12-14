// 캐릭터 (기본 세팅): 사용자가 준 시트의 전신 캐릭터 7명을 그대로 잘라 씀 (assets/chars.png)
// 위 줄: 캐릭터 7명 (칸 60x86, 발이 칸 아래 끝), 아래 줄: 이펙트 10개 (칸 60x30)
export const W = 60, H = 86;
const FX_H = 30;

export const OPTIONS = {
  hair: ['캐릭터 1', '캐릭터 2', '캐릭터 3', '캐릭터 4', '캐릭터 5', '캐릭터 6', '캐릭터 7'],
  fx: ['없음', '반짝이', '땀방울', '화남 표시', '물음표', '하트', '당황', '말풍선', '느낌표', '음표', '소용돌이'],
};
export const LABELS = { hair: '캐릭터', fx: '이펙트' };

export function randomAvatar() {
  return { hair: Math.random() * OPTIONS.hair.length | 0, fx: Math.random() < .6 ? 0 : 1 + (Math.random() * 10 | 0) };
}
export function normalize(a) {
  const out = { hair: 0, fx: 0, ...(a || {}) };
  for (const k in OPTIONS) out[k] = Math.min(Math.max(0, out[k] | 0), OPTIONS[k].length - 1);
  return out;
}

const img = new Image();
let ready = false;
const waiting = new Set();
img.onload = () => { ready = true; for (const f of waiting) f(); waiting.clear(); };
img.src = new URL('../assets/chars.png', import.meta.url).href + '?v=7';
export const whenReady = f => { if (ready) f(); else waiting.add(f); };

// 캔버스에 그리기 (x, y는 발 중앙 기준). opts: frame(걷기), pose 'sit'(다리 가림), flip
export function draw(ctx, av, x, y, scale, opts = {}) {
  if (!ready) return;
  const a = normalize(av);
  const sit = opts.pose === 'sit';
  const srcH = sit ? H - 16 : H;
  const bob = opts.frame === 1 ? -1 : 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y + bob * scale));
  if (opts.flip) ctx.scale(-1, 1);
  ctx.drawImage(img, a.hair * W, 0, W, srcH, -W * scale / 2, -srcH * scale, W * scale, srcH * scale);
  if (opts.flip) ctx.scale(-1, 1);
  if (a.fx) ctx.drawImage(img, (a.fx - 1) * W, H, W, FX_H, -W * scale * .62, -(H + 4 - (sit ? 16 : 0)) * scale, W * scale * .6, FX_H * scale * .6);
  ctx.restore();
}

export function canvasFor(av, scale = 2, opts = {}) {
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = (H + 6) * scale;
  c.className = 'avatar-canvas';
  whenReady(() => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, av, W * scale / 2, c.height, scale, opts); });
  return c;
}
