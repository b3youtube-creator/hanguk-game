// 캐릭터 v4: 사용자가 준 캐릭터 시트 그림(assets/chars.png)을 그대로 씀
// 위 줄: 머리 모양별 캐릭터 10명 (칸 56x82, 발이 칸 아래 끝), 아래 줄: 이펙트 10개 (칸 56x26)
export const W = 56, H = 82;
const FX_H = 26;

export const OPTIONS = {
  hair: ['기본 머리', '반깐 머리', '울프컷', '펌', '덮은 머리', '투블럭', '가르마', '쉼표 머리', '댄디 머리', '장발'],
  fx: ['없음', '반짝이', '땀방울', '화남 표시', '물음표', '하트', '당황', '말풍선', '느낌표', '음표', '소용돌이'],
};
export const LABELS = { hair: '머리 모양', fx: '이펙트' };

export function randomAvatar() {
  return { hair: Math.random() * OPTIONS.hair.length | 0, fx: Math.random() < .6 ? 0 : 1 + (Math.random() * 10 | 0) };
}
export function normalize(a) {
  const out = { hair: 0, fx: 0, ...(a || {}) };
  for (const k in OPTIONS) out[k] = Math.min(Math.max(0, out[k] | 0), OPTIONS[k].length - 1);
  return out;
}

// 그림 불러오기 (다 불러오면 기다리던 그림을 다시 그림)
const img = new Image();
let ready = false;
const waiting = new Set();
img.onload = () => { ready = true; for (const f of waiting) f(); waiting.clear(); };
img.src = new URL('../assets/chars.png', import.meta.url).href;
export const whenReady = f => { if (ready) f(); else waiting.add(f); };

// 캔버스에 그리기 (x, y는 발 중앙 기준)
// opts: frame(걷기 1이면 살짝 들썩), pose 'sit'(다리 가리고 앉은 모습), flip
export function draw(ctx, av, x, y, scale, opts = {}) {
  if (!ready) return;
  const a = normalize(av);
  const sit = opts.pose === 'sit';
  const srcH = sit ? H - 14 : H; // 앉으면 다리 부분을 그리지 않음
  const bob = opts.frame === 1 ? -1 : 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y + bob * scale));
  if (opts.flip) ctx.scale(-1, 1);
  ctx.drawImage(img, a.hair * W, 0, W, srcH, -W * scale / 2, -srcH * scale, W * scale, srcH * scale);
  if (opts.flip) ctx.scale(-1, 1);
  if (a.fx) ctx.drawImage(img, (a.fx - 1) * W, H, W, FX_H, -W * scale * .62, -(H + 6) * scale + (sit ? 14 * scale : 0), W * scale * .6, FX_H * scale * .6);
  ctx.restore();
}

export function canvasFor(av, scale = 2, opts = {}) {
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = (H + 8) * scale;
  c.className = 'avatar-canvas';
  const paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, av, W * scale / 2, c.height, scale, opts); };
  whenReady(paint);
  return c;
}
