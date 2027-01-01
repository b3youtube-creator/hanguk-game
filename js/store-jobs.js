// 편의점 알바 게임 2가지: 물류 채우기(상자를 맞는 자리로 보내기), 매대 정리하기(내려오는 물건을 좌우로 나누고 폭탄은 버리기)
import { draw as drawAvatar, normalize } from './avatar.js';
import { stage, say, rr, GOOD, BAD } from './gym.js';

const pick = a => a[Math.random() * a.length | 0];
const STOCK_SEC = 25, GOAL = 20, SORT_SEC = 30, SORT_GOAL = 40; // 이만큼 채우면 알바비 최고액
export const STOCK_HOW = `트럭에서 온 상자를 냉장고, 과자, 간편식 중 맞는 자리로 보내요. ${STOCK_SEC}초 동안 ${GOAL}개가 목표예요.`;
export const SORT_HOW = `줄줄이 내려오는 물건을 화살표로 나눠요. 폭탄은 눌러서 버리지 않으면 펑! ${SORT_SEC}초 동안 ${SORT_GOAL}개가 목표예요.`;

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

/* ---------- 매대 정리하기: 줄지어 나오는 물건을 좌우로 나누기 ---------- */
const BOMB = -1, FUSE = 1.5; // 폭탄이 맨 앞에 온 뒤 이 시간 안에 안 버리면 터짐
const load = src => { const i = new Image(); i.src = src; return i; };
// 물건끼리 구별되게 두르는 흰 테두리 (물건 그림 사방으로 4씩 넓음)
const halo = x => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="112" viewBox="-4 -4 48 56"><g stroke="#fff" stroke-width="8" stroke-linejoin="round">${x.svg.replaceAll(N, '')}</g></svg>`)}`;
export function playSort(ctx, back, done) {
  const imgs = GOODS.map(x => load(x.src)), halos = GOODS.map(x => load(halo(x))), av = normalize(ctx.profile().avatar);
  const order = GOODS.map((x, i) => [Math.random(), i]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  // 왼쪽·오른쪽에 둘 물건. 한 가지씩으로 시작해 8초, 18초에 한 가지씩 늘어남
  const side = [order.slice(0, 3), order.slice(3, 6)], kinds = () => st.t < 8 ? 1 : st.t < 18 ? 2 : 3;
  const next = () => {
    if (st.gap > 4 && Math.random() < .2) { st.gap = 0; return BOMB; }
    st.gap++; return pick(pick(side).slice(0, kinds()));
  };
  const st = { t: 0, n: 0, q: [], gap: 0, slide: 0, stop: 0, fuse: FUSE, boom: 0, tap: [0, 0, 0], fly: [], msg: '', color: GOOD, mt: 0 };
  st.q = Array.from({ length: 9 }, next);
  const tell = (msg, color, t = .8) => { st.msg = msg; st.color = color; st.mt = t; };
  const pop = () => { const i = st.q.shift(); st.q.push(next()); st.slide = 1; st.fuse = FUSE; return i; };
  const explode = () => { pop(); st.n = Math.max(0, st.n - 3); st.stop = 1.2; st.boom = 1; tell('펑! 3개를 잃었어요', BAD, 1.2); };
  const S = stage(ctx, { name: '매대 정리하기' }, back, {
    done: n => done(n / SORT_GOAL), buttons: [], keys: ['ArrowLeft', 'ArrowDown', 'ArrowRight'],
    hit: (x, y) => x < .34 ? 0 : x > .66 ? 2 : 1, // 가운데는 폭탄 버리기
    press: b => {
      const i = st.q[0]; if (st.stop > 0 || (b === 1 && i !== BOMB)) return;
      st.tap[b] = .12;
      if (i === BOMB) { if (b !== 1) return explode(); st.fly.push({ i: pop(), to: 1, k: 0 }); st.n++; return tell('잘 버렸어요!', GOOD, .5); }
      if (!side[b / 2].includes(i)) { st.n = Math.max(0, st.n - 1); st.stop = .5; return tell('반대쪽이에요', BAD, .5); }
      st.fly.push({ i: pop(), to: b, k: 0 }); st.n++;
    },
    info: () => `${SORT_SEC}초 동안 ${SORT_GOAL}개를 정리해 보세요`,
    step: dt => {
      st.t = Math.min(SORT_SEC, st.t + dt); st.stop -= dt;
      if (st.t >= SORT_SEC) return S.end(st.n);
      if (st.q[0] === BOMB && st.stop <= 0 && (st.fuse -= dt) <= 0) explode();
    },
    paint: (g, W, H, dt) => {
      st.slide = Math.max(0, st.slide - dt * 9); st.mt -= dt; st.boom = Math.max(0, st.boom - dt * 1.6); st.tap = st.tap.map(v => v - dt);
      const cx = W / 2, hy = H * .33, now = performance.now() / 1000, text = (s, x, y, size, c, align = 'center') => { g.fillStyle = c; g.font = `800 ${size}px "Pretendard Variable",Pretendard,sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
      const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
      g.save(); if (st.boom > .4) g.translate(Math.sin(now * 90) * 7 * st.boom, Math.cos(now * 70) * 5 * st.boom);
      // 매장: 벽, 간판 띠, 음료 냉장고, 바닥
      g.fillStyle = '#d6e6fb'; g.fillRect(-10, -10, W + 20, hy + 20);
      g.fillStyle = '#1f3a8a'; g.fillRect(-10, H * .04, W + 20, H * .045); g.fillStyle = '#7cc4f2'; g.fillRect(-10, H * .085, W + 20, H * .01); text('편의점', cx, H * .064, Math.min(18, H * .03), '#fff');
      for (let d = 0; d < 6; d++) {
        const x = W * d / 6 + 3, w = W / 6 - 6, y = H * .125, h = hy - y; rr(g, x, y, w, h, 3, '#8b9dc2'); rr(g, x + 3, y + 3, w - 6, h - 6, 2, '#f0f8ff');
        for (let r = 0; r < 4; r++) { const sy = y + h * (r + 1) / 4 - 5; for (let c = 0; c < 4; c++) rr(g, x + 6 + c * (w - 12) / 4, sy - h * .15, (w - 12) / 4 - 2, h * .15, 2, ['#8fd0a5', '#f2b6a4', '#9cc4f5', '#f7d98a'][(d + r + (c >> 1)) % 4]); g.fillStyle = '#b9c8e2'; g.fillRect(x + 3, sy, w - 6, 2); }
      }
      g.fillStyle = '#f4f7fd'; g.fillRect(-10, hy, W + 20, H); g.strokeStyle = '#dbe4f4'; g.lineWidth = 2; g.beginPath();
      for (const y of [.4, .5, .64, .83]) { g.moveTo(-10, H * y); g.lineTo(W + 10, H * y); } for (let k = -6; k <= 6; k++) { g.moveTo(cx + k * W * .1, hy); g.lineTo(cx + k * W * .34, H); } g.stroke();
      // 물건이 나오는 길: 앞쪽에서 좌우로 갈라짐
      poly('#b9c6de', [cx - W * .07, hy], [cx + W * .07, hy], [cx + W * .15, H * .75], [W + 10, H * .9], [W + 10, H + 10], [cx, H * .93], [-10, H + 10], [-10, H * .9], [cx - W * .15, H * .75]);
      poly('#c9d4e8', [cx - W * .055, hy], [cx + W * .055, hy], [cx + W * .125, H * .8], [cx - W * .125, H * .8]);

      const bomb = (x, y, h, lit) => {
        const r = h * .38, by = y - r; if (lit) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, by, r + 6, 0, 7); g.fill(); }
        g.strokeStyle = '#a9743f'; g.lineWidth = h * .07; g.beginPath(); g.moveTo(x, by - r); g.quadraticCurveTo(x + r * .2, by - r * 1.6, x + r * .8, by - r * 1.4); g.stroke();
        g.fillStyle = lit && Math.sin(now * 30) > 0 ? BAD : '#2c3a63'; g.beginPath(); g.arc(x, by, r, 0, 7); g.fill(); g.strokeStyle = '#14213d'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#ffffff88'; g.beginPath(); g.arc(x - r * .35, by - r * .35, r * .2, 0, 7); g.fill();
        g.fillStyle = '#ffc93c'; g.beginPath(); for (let a = 0; a < 10; a++) { const q = h * (a % 2 ? .06 : .15) * (lit ? 1.3 : 1); g.lineTo(x + r * .8 + Math.cos(a * .628) * q, by - r * 1.4 + Math.sin(a * .628) * q); } g.fill();
      };
      const item = (i, x, y, h, lit) => {
        if (i === BOMB) return bomb(x, y, h, lit);
        const put = (im, e) => { if (im.complete && im.naturalWidth) g.drawImage(im, x - h * (5 / 12 + e), y - h * (1 + e), h * (5 / 6 + e * 2), h * (1 + e * 2)); };
        put(halos[i], 1 / 12); put(imgs[i], 0);
      };
      // 줄: 멀수록 작고, 앞 물건이 뒤 물건을 조금 가림. 안쪽은 길 끝에서 솟아 나옴
      const spot = [{ y: H * .855, s: H * .19 }]; for (let k = 1, y = H * .7, s = H * .145; k <= 10; k++) { spot.push({ y, s }); y -= s * .43; s *= .9; }
      const at = k => { const a = spot[k], b = spot[k + 1], e = st.slide; return { y: a.y + (b.y - a.y) * e, s: a.s + (b.s - a.s) * e }; };
      g.save(); g.beginPath(); g.rect(-10, hy - H * .035, W + 20, H); g.clip();
      for (let k = st.q.length - 1; k >= 0; k--) { const p = at(k); item(st.q[k], cx + (!k && st.stop > 0 ? Math.sin(now * 60) * 4 : 0), p.y, p.s, !k); }
      g.restore();
      // 상자 입구와 그 위에 선 나, 정리한 개수 말풍선
      drawAvatar(g, av, cx, hy - H * .03, H * .2 / 91);
      rr(g, cx - W * .13, hy - H * .045, W * .26, H * .04, 7, '#a9743f'); rr(g, cx - W * .13 + 3, hy - H * .045 + 3, W * .26 - 6, H * .04 - 6, 4, '#d9a86c');
      const bx = W * .81, by = H * .15; g.fillStyle = '#14213d'; g.beginPath(); g.ellipse(bx, by, W * .165, H * .06, 0, 0, 7); g.fill(); poly('#14213d', [bx - W * .15, by - 4], [cx + W * .1, by + H * .035], [bx - W * .1, by + H * .04]);
      text('정리한 개수', bx, by - H * .024, Math.min(13, H * .024), '#ffd86b'); text(st.n, bx, by + H * .017, Math.min(27, H * .044), '#fff');
      rr(g, 10, H * .125, W * .25, H * .05, H * .025, '#14213d'); text(`⏱ ${Math.ceil(SORT_SEC - st.t)}초`, 10 + W * .125, H * .151, 17, st.t > SORT_SEC - 6 ? '#ff9a9a' : '#fff');
      // 양쪽에 보낼 물건
      const n = kinds(), h = H * [0, .17, .145, .11][n], top = H * .385, span = H * .34;
      side.forEach((list, s) => list.slice(0, n).forEach((i, r) => { const y = top + span * (r + .5) / n + h / 2, x = W * (s ? .83 : .17); g.fillStyle = 'rgba(20,33,61,.13)'; g.beginPath(); g.ellipse(x, y, h * .36, h * .07, 0, 0, 7); g.fill(); item(i, x, y, h); }));
      // 날아가는 물건
      st.fly = st.fly.filter(f => {
        f.k += dt * 4.5; if (f.k >= 1) return false; const e = f.k, r = Math.max(0, side[f.to / 2]?.indexOf(f.i));
        g.globalAlpha = 1 - e * .6; if (f.to === 1) item(f.i, cx, H * (.855 + .2 * e), H * .19 * (1 - e * .5));
        else item(f.i, cx + (f.to ? 1 : -1) * W * .33 * e, H * .855 + (top + span * (r + .5) / n + h / 2 - H * .855) * e, H * .19 + (h - H * .19) * e);
        g.globalAlpha = 1; return true;
      });
      // 화살표 버튼
      for (const s of [0, 1]) {
        const x = W * (s ? .83 : .17), y = H * .81, r = Math.min(W * .125, H * .075), d = st.tap[s * 2] > 0 ? 5 : 0, q = s ? 1 : -1, a = r * .55;
        g.fillStyle = '#14213d'; g.beginPath(); g.arc(x, y + 6, r, 0, 7); g.fill(); g.beginPath(); g.arc(x, y + d, r, 0, 7); g.fill(); g.fillStyle = d ? '#dce6fc' : '#fff'; g.beginPath(); g.arc(x, y + d, r - 4, 0, 7); g.fill();
        poly('#2b4a9b', [x + q * a, y + d], [x, y + d - a], [x, y + d - a * .45], [x - q * a, y + d - a * .45], [x - q * a, y + d + a * .45], [x, y + d + a * .45], [x, y + d + a]);
      }
      if (st.q[0] === BOMB && st.slide === 0 && st.t < SORT_SEC) {
        const w = W * .28; rr(g, cx - w / 2, H * .855 - 8, w, H * .055, H * .028, '#fff'); rr(g, cx - w / 2 + 3, H * .855 - 5, w - 6, H * .055 - 6, H * .025, BAD); text('눌러서 버리기', cx, H * .882 - 8, 14, '#fff');
        rr(g, cx - w / 2, H * .62, w, 10, 5, '#14213d'); rr(g, cx - w / 2 + 2, H * .62 + 2, (w - 4) * Math.max(0, st.fuse / FUSE), 6, 3, '#ffc93c');
      }
      // 목표까지 진행 막대
      const px = W * .04, pw = W * .78, py = H * .945, ph = H * .028, fill = Math.min(1, st.n / SORT_GOAL);
      rr(g, px, py, pw, ph, ph / 2, '#14213d'); g.save(); g.beginPath(); g.roundRect(px + 2, py + 2, Math.max(ph - 4, (pw - 4) * fill), ph - 4, ph / 2); g.clip(); g.fillStyle = '#ffc93c'; g.fillRect(px, py, pw, ph);
      for (let x = px - ph; x < px + pw; x += ph * 1.6) poly('#f0913c', [x, py + ph], [x + ph * .8, py + ph], [x + ph * 1.8, py], [x + ph, py]); g.restore();
      rr(g, px + pw - 4, py - 5, W * .18, ph + 10, 5, fill >= 1 ? GOOD : BAD); text(fill >= 1 ? '달성!' : `${SORT_GOAL}개`, px + pw - 4 + W * .09, py + ph / 2, 15, '#fff');
      if (st.boom > 0) for (const [c, r] of [['#e5484d', 1], ['#ffc93c', .7], ['#fff', .38]]) { const R = W * .42 * r * (1.3 - st.boom * .5); g.globalAlpha = Math.min(1, st.boom * 1.6); g.fillStyle = c; g.beginPath(); for (let a = 0; a < 24; a++) { const q = a % 2 ? R * .62 : R; g.lineTo(cx + Math.cos(a * .2618) * q, H * .78 + Math.sin(a * .2618) * q); } g.fill(); g.globalAlpha = 1; }
      g.restore();
      if (st.t >= SORT_SEC) say(g, cx, H * .5, '근무 끝!', GOOD, 32); else if (st.mt > 0) say(g, cx, H * .5, st.msg, st.color, 24);
    },
  });
}
