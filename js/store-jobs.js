// 편의점 알바 게임 2가지: 물류 채우기(상자를 맞는 자리로 보내기), 매대 정리하기(내려오는 물건을 좌우로 나누고 폭탄은 버리기)
import { stage, say, rr, GOOD, BAD } from './gym.js';

const pick = a => a[Math.random() * a.length | 0];
const STOCK_SEC = 25, GOAL = 20, SORT_SEC = 30, SORT_GOAL = 40; // 이만큼 채우면 알바비 최고액
export const STOCK_HOW = `트럭에서 온 상자를 냉장고, 과자, 간편식 중 맞는 자리로 보내요. ${STOCK_SEC}초 동안 ${GOAL}개가 목표예요.`;
export const SORT_HOW = `줄줄이 내려오는 물건을 왼쪽, 오른쪽 매대로 나눠요. 폭탄은 바로 버리지 않으면 펑! ${SORT_SEC}초 동안 ${SORT_GOAL}개가 목표예요.`;

/* ---------- 물건 그림 ---------- */
const N = 'stroke="#1f3a8a" stroke-width="2" stroke-linejoin="round"';
const GOODS = [ // zone: 0 냉장고, 1 과자, 2 간편식
  { name: '생수', zone: 0, svg: `<path d="M16 4h8v6l4 6v26a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V16l4-6z" fill="#d8efff" ${N}/><path d="M12 22h16v11H12z" fill="#4fa8e8" ${N}/><path d="M15 3h10v5H15z" fill="#2f6fd0" ${N}/>` },
  { name: '콜라', zone: 0, svg: `<path d="M12 8h16l2 5v26l-2 5H12l-2-5V13z" fill="#e5484d" ${N}/><path d="M12 8h16v4H12z" fill="#dfe6f2" ${N}/><path d="M10 30c7-10 13 2 20-9v7c-7 10-13-1-20 9z" fill="#fff"/>` },
  { name: '우유', zone: 0, svg: `<path d="M9 18 14 9h12l5 9v26H9z" fill="#fff" ${N}/><path d="M14 4h12v5H14z" fill="#8fd0a5" ${N}/><path d="M9 18h22v7H9z" fill="#5fc38a" ${N}/><path d="M20 29c4 5 4 10 0 10s-4-5 0-10z" fill="#cfe0ff" ${N}/>` },
  { name: '감자칩', zone: 1, svg: `<path d="M7 6h26l-2 6 2 26-2 6H9l-2-6 2-26z" fill="#ffc93c" ${N}/><ellipse cx="20" cy="28" rx="8" ry="6" fill="#fff3c4" ${N}/><path d="M12 14h16" stroke="#e5484d" stroke-width="5"/>` },
  { name: '초콜릿', zone: 1, svg: `<path d="M9 6h22v20H9z" fill="#8a5a34" ${N}/><path d="M20 6v18M9 15h22" stroke="#5f3a1e" stroke-width="2"/><path d="M7 22l4 3 4-3 5 3 5-3 4 3 4-3v22H7z" fill="#b58be0" ${N}/>` },
  { name: '쿠키', zone: 1, svg: `<path d="M6 12h28v31H6z" fill="#7fb6f5" ${N}/><path d="M6 12l4-7h20l4 7z" fill="#cfe0ff" ${N}/><circle cx="20" cy="28" r="9" fill="#dba25e" ${N}/><path d="M16 25h.1M23 24h.1M20 30h.1M25 30h.1M15 31h.1" stroke="#5f3a1e" stroke-width="3.500" stroke-linecap="round"/>` },
  { name: '컵라면', zone: 2, svg: `<path d="M7 15h26l-4 29H11z" fill="#ff7d5c" ${N}/><path d="M8.500 25h23l-1.300 10H9.800z" fill="#fff" ${N}/><path d="M5 10h30v6H5z" fill="#fff" ${N}/><path d="M13 30c3-3 5 3 8 0s4 2 6 0" fill="none" stroke="#f0a020" stroke-width="2.500"/>` },
  { name: '삼각김밥', zone: 2, svg: `<path d="M20 7c2 0 3 1 4 3l12 26c1 4 0 7-4 7H8c-4 0-5-3-4-7l12-26c1-2 2-3 4-3z" fill="#fff" ${N}/><path d="M13 28h14v15H13z" fill="#2c3a63" ${N}/><path d="M16 17h8" stroke="#ff7d5c" stroke-width="4" stroke-linecap="round"/>` },
].map(x => ({ ...x, src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="96" viewBox="0 0 40 48">${x.svg}</svg>`)}` }));

/* ---------- 물류 채우기 ---------- */
const ZONES = [['냉장고', '#cfe6fb', '#5b8def'], ['과자', '#fff0c2', '#e0a31c'], ['간편식', '#ffdccf', '#e8744f']];
export function playStock(ctx, back, done) {
  const imgs = GOODS.map(x => { const i = new Image(); i.src = x.src; return i; });
  const next = () => { const z = Math.random() * 3 | 0; return pick(GOODS.map((x, i) => i).filter(i => GOODS[i].zone === z)); };
  const st = { t: 0, n: 0, q: Array.from({ length: 5 }, next), slide: 0, stop: 0, fly: [], full: [[], [], []], msg: '', color: GOOD, mt: 0 };
  const S = stage(ctx, { name: '물류 채우기' }, back, {
    done: n => done(n / GOAL), buttons: ZONES.map(z => z[0]), keys: ['1', '2', '3'],
    press: z => {
      if (st.stop > 0) return;
      const i = st.q[0];
      if (GOODS[i].zone !== z) { st.n = Math.max(0, st.n - 1); st.stop = .8; st.msg = `${GOODS[i].name}, 여기가 아니에요`; st.color = BAD; st.mt = .8; return; }
      st.q.shift(); st.q.push(next()); st.slide = 1; st.n++; st.fly.push({ i, z, k: 0 });
    },
    info: () => `${Math.ceil(STOCK_SEC - st.t)}초 · 📦 ${st.n} / ${GOAL}개`,
    step: dt => { st.t = Math.min(STOCK_SEC, st.t + dt); st.stop -= dt; if (st.t >= STOCK_SEC) S.end(st.n); },
    paint: (g, W, H, dt) => {
      st.slide = Math.max(0, st.slide - dt * 7); st.mt -= dt;
      g.fillStyle = '#e4ebf6'; g.fillRect(0, 0, W, H); g.fillStyle = '#5c6f94'; g.fillRect(0, H * .86, W, H * .14);
      const zw = W / 3, item = (i, x, y, h) => { if (imgs[i].complete && imgs[i].naturalWidth) g.drawImage(imgs[i], x - h * 5 / 12, y - h, h * 5 / 6, h); };
      // 매장 자리 3곳: 채운 물건이 9개까지 보이고, 넘치면 새 매대
      ZONES.forEach(([name, bg, line], z) => {
        const x = zw * z + 7, w = zw - 14, y = H * .04, h = H * .44, rh = (h - 28) / 3;
        rr(g, x, y, w, h, 10, line); rr(g, x + 4, y + 25, w - 8, h - 29, 6, bg);
        g.fillStyle = '#fff'; g.font = '800 15px "Pretendard Variable",Pretendard,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x + w / 2, y + 13);
        for (let r = 1; r <= 3; r++) rr(g, x + 4, y + 24 + rh * r - 3, w - 8, 3, 0, line);
        st.full[z].forEach((i, k) => item(i, x + w * (.2 + (k % 3) * .3), y + 21 + rh * (3 - (k / 3 | 0)), rh * .82));
      });
      // 벨트와 상자. 맨 왼쪽 상자가 지금 보낼 차례
      const s = Math.min(W * .27, H * .28), by = H * .84, at = k => W * .2 + (k + st.slide) * s * 1.12;
      rr(g, -10, by, W + 20, 16, 8, '#2c3a63'); g.fillStyle = '#8b97b3'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(W * (k + .5) / 9, by + 8, 5, 0, 7); g.fill(); }
      const crate = (i, x, y, z) => { rr(g, x - z / 2, y - z, z, z, 6, '#a9743f'); rr(g, x - z / 2 + 3, y - z + 3, z - 6, z - 6, 4, '#d9a86c'); rr(g, x - z * .36, y - z * .9, z * .72, z * .8, 5, '#fff7e8'); item(i, x, y - z * .14, z * .72); };
      for (let k = st.q.length - 1; k >= 0; k--) { g.globalAlpha = k ? .55 : 1; crate(st.q[k], at(k) + (k || st.stop <= 0 ? 0 : Math.sin(st.stop * 60) * 4), by, k ? s * .82 : s); }
      g.globalAlpha = 1;
      if (st.slide === 0) { g.lineWidth = 3; g.strokeStyle = '#1f3a8a'; g.beginPath(); g.roundRect(at(0) - s / 2 - 3, by - s - 3, s + 6, s + 5, 8); g.stroke(); }
      st.fly = st.fly.filter(f => {
        f.k += dt * 4.5; if (f.k >= 1) { if (st.full[f.z].length >= 9) st.full[f.z] = []; st.full[f.z].push(f.i); return false; }
        const x0 = W * .2, x1 = zw * (f.z + .5); item(f.i, x0 + (x1 - x0) * f.k, by - s * .2 + (H * .34 - by) * f.k, s * .7); return true;
      });
      if (st.t >= STOCK_SEC) say(g, W / 2, H * .53, '근무 끝!', GOOD, 32); else if (st.mt > 0) say(g, W / 2, H * .53, st.msg, st.color, 21);
    },
  });
}

/* ---------- 매대 정리하기 ---------- */
const BOMB = -1, FUSE = 1.5; // 폭탄이 맨 앞에 온 뒤 이 시간 안에 안 버리면 터짐
export function playSort(ctx, back, done) {
  const imgs = GOODS.map(x => { const i = new Image(); i.src = x.src; return i; });
  const order = GOODS.map((x, i) => [Math.random(), i]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  // 왼쪽·오른쪽 매대에 둘 물건. 2가지씩으로 시작해 10초, 20초에 한 가지씩 늘어남
  const side = [order.slice(0, 4), order.slice(4)], kinds = () => 2 + Math.min(2, st.t / 10 | 0);
  const next = () => {
    if (st.gap > 3 && Math.random() < .2) { st.gap = 0; return BOMB; }
    st.gap++; return pick(pick(side).slice(0, kinds()));
  };
  const st = { t: 0, n: 0, q: [], gap: 0, slide: 0, stop: 0, fuse: FUSE, boom: 0, fly: [], msg: '', color: GOOD, mt: 0 };
  st.q = Array.from({ length: 6 }, next);
  const tell = (msg, color, t = .8) => { st.msg = msg; st.color = color; st.mt = t; };
  const shift = to => { st.fly.push({ i: st.q.shift(), to, k: 0 }); st.q.push(next()); st.slide = 1; st.fuse = FUSE; };
  const explode = () => { st.q.shift(); st.q.push(next()); st.slide = 1; st.fuse = FUSE; st.n = Math.max(0, st.n - 3); st.stop = 1.2; st.boom = 1; tell('펑! 3개를 잃었어요', BAD, 1.2); };
  const S = stage(ctx, { name: '매대 정리하기' }, back, {
    done: n => done(n / SORT_GOAL), buttons: ['왼쪽', '버리기', '오른쪽'], keys: ['ArrowLeft', 'ArrowDown', 'ArrowRight'],
    press: b => {
      if (st.stop > 0) return;
      const i = st.q[0];
      if (i === BOMB) { if (b !== 1) return explode(); shift(1); st.n++; return tell('잘 버렸어요!', GOOD, .5); }
      if (b === 1 || !side[b / 2].includes(i)) { st.n = Math.max(0, st.n - 1); st.stop = .5; return tell(b === 1 ? '버리면 안 돼요' : '반대쪽이에요', BAD, .5); }
      shift(b); st.n++;
    },
    info: () => `${Math.ceil(SORT_SEC - st.t)}초 · 🛒 ${st.n} / ${SORT_GOAL}개`,
    step: dt => {
      st.t = Math.min(SORT_SEC, st.t + dt); st.stop -= dt;
      if (st.t >= SORT_SEC) return S.end(st.n);
      if (st.q[0] === BOMB && st.stop <= 0 && (st.fuse -= dt) <= 0) explode();
    },
    paint: (g, W, H, dt) => {
      st.slide = Math.max(0, st.slide - dt * 9); st.mt -= dt; st.boom = Math.max(0, st.boom - dt * 1.6);
      const cx = W / 2, sh = H * .17, base = H * .9, now = performance.now() / 1000;
      g.save(); if (st.boom > .4) g.translate(Math.sin(now * 90) * 7 * st.boom, Math.cos(now * 70) * 5 * st.boom);
      g.fillStyle = '#e4ebf6'; g.fillRect(-10, -10, W + 20, H + 20);
      const bomb = (x, y, h, lit) => {
        const r = h * .36, by = y - r;
        g.strokeStyle = '#a9743f'; g.lineWidth = h * .07; g.beginPath(); g.moveTo(x, by - r); g.quadraticCurveTo(x + r * .2, by - r * 1.7, x + r * .8, by - r * 1.5); g.stroke();
        g.fillStyle = lit && Math.sin(now * 30) > 0 ? BAD : '#2c3a63'; g.beginPath(); g.arc(x, by, r, 0, 7); g.fill(); g.strokeStyle = '#14213d'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#ffffff88'; g.beginPath(); g.arc(x - r * .35, by - r * .35, r * .2, 0, 7); g.fill();
        g.fillStyle = '#ffc93c'; g.beginPath(); for (let a = 0; a < 10; a++) { const q = h * (a % 2 ? .05 : .13) * (lit ? 1.3 : 1); g.lineTo(x + r * .8 + Math.cos(a * .628) * q, by - r * 1.5 + Math.sin(a * .628) * q); } g.fill();
      };
      const item = (i, x, y, h, lit) => { if (i === BOMB) bomb(x, y, h, lit); else if (imgs[i].complete && imgs[i].naturalWidth) g.drawImage(imgs[i], x - h * 5 / 12, y - h, h * 5 / 6, h); };
      // 양쪽 매대: 여기에 둘 물건을 보여 줌
      const w = W * .29, y0 = H * .05, h0 = H * .85, rh = (h0 - 30) / 4;
      side.forEach((list, s) => {
        const x = s ? W - w - 8 : 8, line = s ? '#e8744f' : '#5b8def';
        rr(g, x, y0, w, h0, 12, line); rr(g, x + 4, y0 + 26, w - 8, h0 - 30, 8, s ? '#ffe9e0' : '#dcebfd');
        g.fillStyle = '#fff'; g.font = '800 15px "Pretendard Variable",Pretendard,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s ? '오른쪽' : '왼쪽', x + w / 2, y0 + 14);
        for (let r = 0; r < 4; r++) { rr(g, x + 4, y0 + 26 + rh * (r + 1) - 3, w - 8, 3, 0, line); if (r < kinds()) item(list[r], x + w / 2, y0 + 23 + rh * (r + 1), rh * .84); }
      });
      // 가운데 줄: 맨 아래가 지금 차례
      rr(g, cx - W * .15, 0, W * .3, base + 8, 0, '#c4d2ea'); rr(g, cx - W * .17, base + 2, W * .34, 10, 5, '#2c3a63');
      for (let k = st.q.length - 1; k >= 0; k--) {
        const big = k ? .78 : 1, y = base - (k ? sh * 1.25 : 0) - Math.max(0, k - 1) * sh - st.slide * sh;
        g.globalAlpha = k ? .8 : 1; item(st.q[k], cx + (!k && st.stop > 0 ? Math.sin(now * 60) * 4 : 0), y, sh * big, !k);
      }
      g.globalAlpha = 1;
      if (st.slide === 0) {
        g.lineWidth = 3; g.strokeStyle = st.q[0] === BOMB ? BAD : '#1f3a8a'; g.beginPath(); g.roundRect(cx - W * .14, base - sh * 1.1, W * .28, sh * 1.14, 10); g.stroke();
        if (st.q[0] === BOMB) { rr(g, cx - W * .12, base - sh * 1.1 - 12, W * .24, 7, 3, '#fff'); rr(g, cx - W * .12, base - sh * 1.1 - 12, W * .24 * Math.max(0, st.fuse / FUSE), 7, 3, BAD); }
      }
      st.fly = st.fly.filter(f => {
        f.k += dt * 5; if (f.k >= 1) return false;
        const row = side[f.to / 2]?.indexOf(f.i), x1 = f.to ? W - w / 2 - 8 : w / 2 + 8, y1 = y0 + 23 + rh * (row + 1);
        g.globalAlpha = 1 - f.k * .5; if (f.to === 1) item(f.i, cx, base + H * .25 * f.k, sh * (1 - f.k * .6)); else item(f.i, cx + (x1 - cx) * f.k, base + (y1 - base) * f.k, sh); g.globalAlpha = 1; return true;
      });
      if (st.boom > 0) for (const [c, r] of [['#e5484d', 1], ['#ffc93c', .7], ['#fff', .38]]) { const R = W * .42 * r * (1.3 - st.boom * .5); g.globalAlpha = Math.min(1, st.boom * 1.6); g.fillStyle = c; g.beginPath(); for (let a = 0; a < 24; a++) { const q = a % 2 ? R * .62 : R; g.lineTo(cx + Math.cos(a * .2618) * q, base - sh * .5 + Math.sin(a * .2618) * q); } g.fill(); g.globalAlpha = 1; }
      g.restore();
      if (st.t >= SORT_SEC) say(g, cx, H * .5, '근무 끝!', GOOD, 32); else if (st.mt > 0) say(g, cx, H * .5, st.msg, st.color, 23);
    },
  });
}
