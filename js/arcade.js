// 오락실: 2048, 카드 외우기, 오목, 길건너 친구들, 두더지 잡기
import { ico } from './icons.js';
import { draw as drawAvatar, normalize } from './avatar.js';
import { puzzleMenu } from './games.js';
import { dayN } from './study.js';
import { openDuels } from './social.js';

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PAID = 5; // 게임마다 하루에 코인을 받는 판 수
export const GAMES = [
  { id: 'g2048', icon: '🔢', name: '2048', desc: '같은 숫자를 밀어 합치기', play: play2048 },
  { id: 'gcard', icon: '🃏', name: '카드 외우기', desc: '같은 그림 두 장 찾기', play: playCards },
  { id: 'gomok', icon: '⚫', name: '오목', desc: '컴퓨터와 한 판', play: playGomok },
  { id: 'gcross', icon: '🚗', name: '길건너 친구들', desc: '차를 피해 멀리 가기', play: playCross },
  { id: 'gmole', icon: '🐹', name: '두더지 잡기', desc: '30초 동안 톡톡', play: playMole },
];
export function arcadeMenu(ctx, back = ctx.closeFull) {
  const p = ctx.profile(), b = ctx.openFull();
  b.innerHTML = `<div class="ghead"><span class="gtitle">${ico('pad')}오락실</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <p class="muted-w">행동력 없이 즐겨요. 게임마다 하루 ${PAID}판까지 코인을 받고, 그 뒤로도 계속 할 수 있어요.</p>
    <div class="arcade">${GAMES.map(g => `<button data-g="${g.id}"><span class="ga">${ico(g.id)}</span><b>${g.name}</b><small>${g.desc}</small><em>최고 ${(p.best?.[g.id] || 0).toLocaleString()} · 오늘 ${Math.min(PAID, dayN(p, g.id))}/${PAID}</em><i>플레이하기</i></button>`).join('')}
      <button data-duel><span class="ga">${ico('duel')}</span><b>친구 대전</b><small>친구와 겨루기</small><em>오목·점수 대결</em><i>플레이하기</i></button>
      <button data-g="puzzle"><span class="ga">${ico('puzzle')}</span><b>캠퍼스 퍼즐</b><small>그림 조각 맞추기</small><em>300~800코인</em><i>플레이하기</i></button></div>`;
  b.querySelector('[data-x]').onclick = back;
  b.querySelector('[data-duel]').onclick = () => openDuels(ctx, () => arcadeMenu(ctx, back));
  b.querySelectorAll('[data-g]').forEach(el => el.onclick = () => { const g = GAMES.find(x => x.id === el.dataset.g); g ? g.play(ctx, back) : puzzleMenu(ctx, back); });
}
// 게임 화면 틀. quit: 나갈 때 멈출 것
function frame(ctx, title, info, back, quit = () => {}) {
  const b = ctx.openFull();
  b.innerHTML = `<div class="ghead"><span class="gtitle">${title}</span><button class="icon-btn" data-x aria-label="그만하기">✕</button></div><div class="qnum" data-info>${info}</div><div data-play class="play"></div>`;
  b.querySelector('[data-x]').onclick = () => { quit(); ctx.duel ? ctx.duel(0) : arcadeMenu(ctx, back); };
  return { b, box: b.querySelector('[data-play]'), info: t => { const el = b.querySelector('[data-info]'); if (el) el.textContent = t; } };
}
async function finish(ctx, id, back, big, text, score, coins) {
  if (ctx.duel) return ctx.duel(score); // 친구 대전 중이면 점수만 넘김
  const p = ctx.profile(), g = GAMES.find(x => x.id === id), pay = dayN(p, id) < PAID ? Math.round(coins / 10) * 10 : 0;
  await ctx.act({ coins: pay, memo: `오락실 ${g.name}`, inc: { [`cnt.${id}`]: 1 }, set: score > (p.best?.[id] || 0) ? { [`best.${id}`]: score } : {}, day: [id, 'game'] });
  const b = ctx.openFull();
  b.innerHTML = `<div class="result"><div class="qnum">${g.name}</div><div class="big">${big}</div><p>${text}</p><p><b>${pay ? `+${pay.toLocaleString()} 코인` : '오늘 받을 코인은 다 받았어요'}</b></p>
    <div class="row" style="justify-content:center"><button class="btn gold" data-again>한 판 더</button><button class="btn" data-x>오락실로</button></div></div>`;
  b.querySelector('[data-again]').onclick = () => g.play(ctx, back);
  b.querySelector('[data-x]').onclick = () => arcadeMenu(ctx, back);
}
// 손가락으로 밀기 → 0왼 1위 2오 3아래. 톡 누르면 tap
function swipe(el, fn, tap) {
  let s = null; el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => { s = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', e => { if (!s) return; const dx = e.clientX - s[0], dy = e.clientY - s[1]; s = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return tap && tap(); fn(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3)); });
}
const KEYS = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 };
function keys(fn) { const h = e => { if (e.key in KEYS) { e.preventDefault(); fn(KEYS[e.key]); } }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }

/* ---------- 2048 ---------- */
export function slide(cells, dir) { // 순수 계산: 4x4 배열을 dir 쪽으로 밀기
  const out = Array(16).fill(0); let gain = 0;
  for (let i = 0; i < 4; i++) {
    const idx = [0, 1, 2, 3].map(j => dir === 0 ? i * 4 + j : dir === 2 ? i * 4 + 3 - j : dir === 1 ? j * 4 + i : (3 - j) * 4 + i);
    const line = idx.map(k => cells[k]).filter(Boolean), res = [];
    for (let k = 0; k < line.length; k++) if (line[k] === line[k + 1]) { res.push(line[k] * 2); gain += line[k] * 2; k++; } else res.push(line[k]);
    res.forEach((v, k) => { out[idx[k]] = v; });
  }
  return { cells: out, gain, moved: out.some((v, k) => v !== cells[k]) };
}
function play2048(ctx, back) {
  let c = Array(16).fill(0), score = 0, over = false;
  const add = () => { const e = c.map((v, i) => v ? -1 : i).filter(i => i >= 0); c[e[Math.random() * e.length | 0]] = Math.random() < .9 ? 2 : 4; };
  add(); add();
  const stop = keys(d => go(d));
  const f = frame(ctx, '2048', '점수 0', back, stop);
  f.box.innerHTML = '<div class="b2048"></div><p class="muted-w" style="text-align:center">손가락으로 밀어서 움직여요</p><button class="btn small" data-end>여기서 끝내기</button>';
  const bd = f.box.querySelector('.b2048');
  const paint = () => { bd.innerHTML = c.map(v => `<i data-v="${v}" style="--l:${v ? Math.log2(v) : 0}">${v || ''}</i>`).join(''); f.info(`점수 ${score.toLocaleString()}`); };
  const end = () => { if (over) return; over = true; stop(); finish(ctx, 'g2048', back, score.toLocaleString(), `가장 큰 수 ${Math.max(...c)}`, score, Math.min(1000, score / 5)); };
  const go = d => { if (over) return; const r = slide(c, d); if (!r.moved) return; c = r.cells; score += r.gain; add(); paint(); if ([0, 1, 2, 3].every(x => !slide(c, x).moved)) setTimeout(end, 500); };
  swipe(f.box, go); f.box.querySelector('[data-end]').onclick = end; paint();
}

/* ---------- 카드 외우기 ---------- */
function playCards(ctx, back) {
  const deck = shuffle([...'🍙☕📚🎓🎸🏀🌿🐹'].flatMap(x => [x, x]));
  let open = [], done = 0, tries = 0, lock = true;
  const f = frame(ctx, '카드 외우기', '3초 동안 외우세요', back);
  f.box.innerHTML = `<div class="cards">${deck.map((x, i) => `<button data-i="${i}" class="up"><span>${x}</span></button>`).join('')}</div>`;
  const els = [...f.box.querySelectorAll('button')];
  setTimeout(() => { els.forEach(e => e.classList.remove('up')); lock = false; f.info('뒤집은 횟수 0'); }, 3000);
  els.forEach((el, i) => el.onclick = () => {
    if (lock || el.classList.contains('up')) return;
    el.classList.add('up'); open.push(i); if (open.length < 2) return;
    tries++; f.info(`뒤집은 횟수 ${tries}`); const [a, z] = open; open = [];
    if (deck[a] === deck[z]) { if (++done === 8) setTimeout(() => el.isConnected && finish(ctx, 'gcard', back, `${tries}번`, tries <= 11 ? '기억력이 대단해요!' : '모두 찾았어요!', Math.max(1, 100 - tries), Math.max(200, 1000 - (tries - 8) * 60)), 500); return; }
    lock = true; setTimeout(() => { els[a].classList.remove('up'); els[z].classList.remove('up'); lock = false; }, 700);
  });
}

/* ---------- 오목 (컴퓨터) ---------- */
export const GN = 13;
export function paintBoard(g, bd, last, sel) { // 780x780 오목판
  const S = 60;
  g.fillStyle = '#e3b878'; g.fillRect(0, 0, 780, 780); g.strokeStyle = '#7a5430'; g.lineWidth = 2;
  for (let i = 0; i < GN; i++) { g.beginPath(); g.moveTo(30, 30 + i * S); g.lineTo(750, 30 + i * S); g.moveTo(30 + i * S, 30); g.lineTo(30 + i * S, 750); g.stroke(); }
  bd.forEach((v, i) => { if (!v) return; const x = 30 + i % GN * S, y = 30 + (i / GN | 0) * S; g.fillStyle = v === 1 ? '#1d1d22' : '#fafafa'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); if (last === i) { g.fillStyle = '#e5484d'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } });
  if (sel != null) { g.strokeStyle = '#1f3a8a'; g.lineWidth = 5; g.beginPath(); g.arc(30 + sel % GN * S, 30 + (sel / GN | 0) * S, 24, 0, 7); g.stroke(); }
}
// 누른 자리의 칸 번호 (판 밖이면 -1)
export const cellAt = (cv, e) => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * GN), y = Math.floor((e.clientY - r.top) / r.height * GN); return x < 0 || y < 0 || x >= GN || y >= GN ? -1 : y * GN + x; };
const DIR = [[1, 0], [0, 1], [1, 1], [1, -1]];
const at = (bd, x, y) => x < 0 || y < 0 || x >= GN || y >= GN ? -1 : bd[y * GN + x];
function run(bd, x, y, dx, dy, who) { // (x,y)에 who가 놓였다고 볼 때 이어진 수와 열린 끝
  let n = 1, open = 0;
  for (const s of [1, -1]) { let i = 1; while (at(bd, x + dx * i * s, y + dy * i * s) === who) { n++; i++; } if (at(bd, x + dx * i * s, y + dy * i * s) === 0) open++; }
  return [n, open];
}
export const wins = (bd, x, y, who) => DIR.some(([dx, dy]) => run(bd, x, y, dx, dy, who)[0] >= 5);
const worth = (bd, x, y, who) => DIR.reduce((s, [dx, dy]) => { const [n, o] = run(bd, x, y, dx, dy, who); return s + (n >= 5 ? 1e6 : n === 4 ? (o === 2 ? 5e4 : o ? 6e3 : 0) : n === 3 ? (o === 2 ? 4e3 : o ? 300 : 0) : n === 2 ? (o === 2 ? 200 : 20) : 2); }, 0);
export function think(bd) {
  let best = -1, mv = [GN >> 1, GN >> 1];
  for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) {
    if (at(bd, x, y)) continue;
    const v = worth(bd, x, y, 2) * 1.1 + worth(bd, x, y, 1) + 6 - Math.hypot(x - 6, y - 6) * .5 + Math.random() * 8;
    if (v > best) { best = v; mv = [x, y]; }
  }
  return mv;
}
function playGomok(ctx, back) {
  const bd = Array(GN * GN).fill(0); let turn = 1, last = null, sel = null, over = false, n = 0;
  const f = frame(ctx, '오목', '내 차례예요 (검은 돌)', back, () => { over = true; });
  f.box.innerHTML = '<canvas class="gomok" width="780" height="780"></canvas><button class="btn primary wide" data-put disabled>여기에 두기</button><p class="muted-w" style="text-align:center">자리를 누른 다음 버튼을 누르면 놓여요</p>';
  const cv = f.box.querySelector('canvas'), g = cv.getContext('2d'), put = f.box.querySelector('[data-put]');
  const draw = () => paintBoard(g, bd, last, sel);
  const place = (i, who) => { bd[i] = who; last = i; n++; sel = null; put.disabled = true; draw(); if (wins(bd, i % GN, i / GN | 0, who)) { over = true; setTimeout(() => cv.isConnected && end(who), 900); return true; } if (n === GN * GN) { over = true; end(0); return true; } return false; };
  const end = who => finish(ctx, 'gomok', back, who === 1 ? '승리' : who ? '패배' : '무승부', who === 1 ? '컴퓨터를 이겼어요!' : who ? '아깝다! 다시 겨뤄 봐요.' : '막상막하였어요.', (ctx.profile().best?.gomok || 0) + (who === 1 ? 1 : 0), who === 1 ? 1000 : who ? 150 : 400);
  cv.onclick = e => { if (over || turn !== 1) return; const i = cellAt(cv, e); if (i < 0 || bd[i]) return; sel = i; put.disabled = false; draw(); };
  put.onclick = () => { if (over || turn !== 1 || sel == null) return; if (place(sel, 1)) return; turn = 2; f.info('컴퓨터가 생각 중…'); setTimeout(() => { if (over) return; const [x, y] = think(bd); if (place(y * GN + x, 2)) return; turn = 1; f.info('내 차례예요 (검은 돌)'); }, 450); };
  draw();
}

/* ---------- 길건너 친구들 ---------- */
function playCross(ctx, back) {
  const COL = 9, av = normalize(ctx.profile().avatar); let x = 4, y = 0, best = 0, over = false, raf, last = performance.now(), camY = 0;
  const lanes = new Map();
  const lane = i => { if (!lanes.has(i)) { const road = i > 1 && Math.random() < Math.min(.8, .5 + i * .01); lanes.set(i, road ? { road, dir: Math.random() < .5 ? 1 : -1, v: 1.1 + Math.random() * 1.3 + i * .025, cars: shuffle([0, 3.6, 7.2]).slice(0, 2 + (Math.random() < Math.min(.6, i * .012) ? 1 : 0)).map(c => c + Math.random()), icon: Math.random() * 5 | 0 } : { trees: i > 1 ? [...Array(COL).keys()].filter(c => c !== 4 && Math.random() < .2) : [] }); } return lanes.get(i); };
  const stop = keys(d => go(d));
  const quit = () => { over = true; cancelAnimationFrame(raf); stop(); };
  const f = frame(ctx, '길건너 친구들', '0칸', back, quit);
  f.box.innerHTML = '<canvas class="cross"></canvas><p class="muted-w" style="text-align:center;margin:8px 0 0">톡 누르면 앞으로, 밀면 그쪽으로 가요</p>';
  const cv = f.box.querySelector('canvas'), g = cv.getContext('2d');
  const W = Math.min(420, f.box.clientWidth || 340), T = W / COL, H = Math.min(T * 13, innerHeight - 210), d = Math.min(2, devicePixelRatio || 1);
  cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.scale(d, d);
  const CARS = ['🚗', '🚕', '🚙', '🚌', '🚚'];
  const go = dir => { if (over) return; const nx = x + (dir === 0 ? -1 : dir === 2 ? 1 : 0), ny = y + (dir === 1 ? 1 : dir === 3 ? -1 : 0); if (nx < 0 || nx >= COL || ny < 0 || ny < best - 4 || lane(ny).trees?.includes(nx)) return; x = nx; y = ny; if (y > best) { best = y; f.info(`${best}칸`); } };
  swipe(cv, go, () => go(1));
  const dead = () => { quit(); setTimeout(() => cv.isConnected && finish(ctx, 'gcross', back, `${best}칸`, best >= 30 ? '횡단보도의 전설!' : '좌우를 잘 살펴요!', best, Math.min(1000, best * 25)), 600); };
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; camY += (y - camY) * Math.min(1, dt * 8);
    const sy = i => H - T * (i - camY + 3.2);
    for (let i = Math.max(0, Math.floor(camY) - 3); i < camY + 14; i++) {
      const L = lane(i), py = sy(i); g.fillStyle = L.road ? '#4b5160' : i % 2 ? '#86c365' : '#7cba5b'; g.fillRect(0, py, W, T + 1);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${T * .82}px sans-serif`;
      if (L.road) { g.fillStyle = '#ffffff55'; for (let k = 0; k < 5; k++) g.fillRect(k * W / 4.5, py, W / 11, 2); g.fillStyle = '#000';
        for (let c = 0; c < L.cars.length; c++) { L.cars[c] = (L.cars[c] + L.dir * L.v * dt + 11) % 11; const cx = L.cars[c] - .5; g.save(); g.translate(cx * T, py + T / 2); if (L.dir > 0) g.scale(-1, 1); g.fillText(CARS[L.icon], 0, 0); g.restore(); if (i === y && Math.abs(cx - x - .5) < .68) { cv._hit = true; } } }
      else { g.fillStyle = '#000'; L.trees.forEach(c => g.fillText('🌳', (c + .5) * T, py + T / 2)); }
    }
    drawAvatar(g, av, (x + .5) * T, sy(y) + T * .95, T / 62, { frame: 0 });
    if (cv._hit) { g.font = `${T * 1.6}px sans-serif`; g.fillText('💥', (x + .5) * T, sy(y) + T * .4); dead(); return; }
    if (!over && cv.isConnected) raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}

/* ---------- 두더지 잡기 ---------- */
function playMole(ctx, back) {
  let hit = 0, left = 30, up = -1, over = false, t1, t2;
  const quit = () => { over = true; clearTimeout(t1); clearInterval(t2); };
  const f = frame(ctx, '두더지 잡기', '30초 · 0마리', back, quit);
  f.box.innerHTML = `<div class="moles">${[...Array(9)].map((_, i) => `<button data-i="${i}" aria-label="구멍 ${i + 1}"><span>🐹</span></button>`).join('')}</div>`;
  const els = [...f.box.querySelectorAll('button')], info = () => f.info(`${left}초 · ${hit}마리`);
  const pop = () => { if (over) return; els.forEach(e => e.classList.remove('up', 'hit')); let n; do { n = Math.random() * 9 | 0; } while (n === up); up = n; els[n].classList.add('up'); t1 = setTimeout(pop, Math.max(480, 1000 - hit * 14)); };
  els.forEach((el, i) => el.onpointerdown = () => { if (over || i !== up || !el.classList.contains('up') || el.classList.contains('hit')) return; hit++; el.classList.add('hit'); info(); clearTimeout(t1); t1 = setTimeout(pop, 160); });
  t2 = setInterval(() => { if (!f.box.isConnected) return quit(); left--; info(); if (left <= 0) { quit(); finish(ctx, 'gmole', back, `${hit}마리`, hit >= 35 ? '손이 안 보여요!' : '두더지가 한숨 돌렸어요.', hit, Math.min(1000, hit * 25)); } }, 1000);
  pop();
}
