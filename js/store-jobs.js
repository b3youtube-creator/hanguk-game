// 편의점 알바 게임 2가지: 물류 채우기(상자를 맞는 자리로 보내기), 빈 매대 채우기(이름표에 맞는 물건 꽂기)
import { stage, say, rr, GOOD, BAD } from './gym.js';

const pick = a => a[Math.random() * a.length | 0];
const STOCK_SEC = 25, SHELF_SEC = 30, GOAL = 20; // 이만큼 채우면 알바비 최고액
export const STOCK_HOW = `트럭에서 온 상자를 냉장고, 과자, 간편식 중 맞는 자리로 보내요. ${STOCK_SEC}초 동안 ${GOAL}개가 목표예요.`;
export const SHELF_HOW = `아래에서 물건을 고르고, 이름표가 같은 빈칸을 눌러 채워요. ${SHELF_SEC}초 동안 ${GOAL}개가 목표예요.`;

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

/* ---------- 빈 매대 채우기 ---------- */
export function playShelf(ctx, back, done) {
  const b = ctx.openFull(), order = GOODS.map((x, i) => [Math.random(), i]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const img = i => `<img src="${GOODS[i].src}" alt="" draggable="false">`;
  // 한 줄에 물건 2가지, 2칸씩. 16칸 중 7칸이 빈 채로 시작하고 손님이 계속 사 감
  b.innerHTML = `<div class="ghead"><span class="gtitle">빈 매대 채우기</span><button class="icon-btn" data-x aria-label="그만하기">✕</button></div><div class="qnum" data-info></div>
    <div class="shj"><div class="shj-rack">${order.map(i => `<div class="shj-bay"><div>${[0, 1].map(() => `<button data-c="${i}" aria-label="${GOODS[i].name} 칸">${img(i)}</button>`).join('')}</div><span>${GOODS[i].name}</span></div>`).join('')}</div>
    <p class="shj-tip">물건을 고르고 빈칸을 누르세요</p><div class="shj-box">${GOODS.map((x, i) => `<button data-p="${i}" aria-label="${x.name} 고르기" aria-pressed="false">${img(i)}</button>`).join('')}</div></div>`;
  const cells = [...b.querySelectorAll('[data-c]')], picks = [...b.querySelectorAll('[data-p]')], label = b.querySelector('[data-info]'), tip = b.querySelector('.shj-tip');
  let hold = -1, n = 0, over = false, take = 1.4, last = performance.now(), left = SHELF_SEC;
  const empty = () => cells.filter(c => c.classList.contains('empty'));
  const sell = () => { const c = pick(cells.filter(x => !x.classList.contains('empty'))); if (c) c.classList.add('empty'); };
  const show = () => { label.textContent = `${Math.ceil(left)}초 · 🛒 ${n} / ${GOAL}개`; };
  for (let k = 0; k < 7; k++) sell();
  picks.forEach((el, i) => el.onpointerdown = el.onclick = () => { if (over) return; hold = i; picks.forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-pressed', k === i); }); tip.textContent = `${GOODS[i].name}: 이름표가 같은 빈칸을 누르세요`; });
  cells.forEach(c => c.onclick = () => {
    if (over || !c.classList.contains('empty')) return;
    if (hold < 0) { tip.textContent = '먼저 아래에서 물건을 고르세요'; return; }
    if (+c.dataset.c !== hold) { n = Math.max(0, n - 1); c.classList.remove('bad'); void c.offsetWidth; c.classList.add('bad'); tip.textContent = `여기는 ${GOODS[c.dataset.c].name} 자리예요`; return show(); }
    c.classList.remove('empty', 'bad'); n++; show();
  });
  const quit = () => { over = true; clearInterval(timer); };
  const timer = setInterval(() => {
    if (!label.isConnected) return quit();
    const now = performance.now(), dt = Math.min(.5, (now - last) / 1000); last = now; left = Math.max(0, left - dt); take -= dt;
    if (take <= 0) { if (empty().length < 9) sell(); take = .7 + Math.random() * .5; }
    if (empty().length < 3) sell(); // 손이 빨라도 채울 칸이 남게
    show();
    if (left <= 0) { quit(); tip.textContent = '근무 끝!'; setTimeout(() => { if (label.isConnected) done(n / GOAL); }, 900); }
  }, 100);
  b.querySelector('[data-x]').onclick = () => { quit(); back(); };
  show();
}
