// 체육관 운동 3가지: 스쿼트(누르고 있다가 떼기), 러닝머신(왼발·오른발 번갈아), 줄넘기(박자 맞춰 뛰기)
import { draw as drawAvatar, normalize } from './avatar.js';

const GYM_MAX = 25; // 여기까지 5번마다 최대 행동력 +1 (study.js의 apMax와 같은 기준)
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SQUATS = 8, RUN_SEC = 15, ROPE_MAX = 30;
const KMH = 2.4; // 1초에 한 걸음 = 시속 2.4km
const runText = v => `${Math.floor(v / 1000)}초 · 시속 ${(v % 1000 / 10).toFixed(1)}km`; // 러닝머신 점수 = 버틴 초 × 1000 + 평균 시속 × 10
import { icoOr } from './icons.js';
// key: 최고 기록을 저장하는 이름. 규칙이 바뀌어 예전 기록과 견줄 수 없으면 새 이름을 씀 (예전 기록 gym_squat·gym_run은 그대로 남아 있음)
export const SPORTS = [
  { id: 'squat', key: 'gym_squat2', icon: '🏋️', name: '스쿼트', unit: '번', pass: 4, how: `버튼을 누르고 있으면 내려가요. 초록 칸에서 손을 떼면 성공! 모두 ${SQUATS}번 하는데, 갈수록 초록 칸이 줄어들고 움직여요.`, goal: '4번 이상 성공하면 운동 완료', play: playSquat },
  { id: 'run', key: 'gym_run2', icon: '🏃', name: '러닝머신', unit: '초', show: runText, pass: 8000, how: `왼발과 오른발을 번갈아 눌러 달려요. 빨리 누를수록 시속이 올라가요. 점점 빨라지는 벨트에서 ${RUN_SEC}초를 버텨 보세요.`, goal: '8초 이상 버티면 운동 완료', play: playRun },
  { id: 'rope', key: 'gym_rope', icon: '🤸', name: '줄넘기', unit: '개', pass: 10, how: '줄이 발밑에 올 때 화면을 눌러 뛰어요. 3번 걸리면 끝나요.', goal: '10개 이상 넘으면 운동 완료', play: playRope },
];
const bestOf = (p, s) => p.best?.[s.key] || 0;
const scoreText = (s, v) => v && s.show ? s.show(v) : v + s.unit;

/* ---------- 고르고 시작하고 끝내기 ---------- */
// back: 체육관으로 돌아가기, leave: 게임을 열기 전에 체육관 화면 정리하기
export function sportIntro(ctx, id, back, leave = () => {}) {
  const s = SPORTS.find(x => x.id === id), p = ctx.profile(), n = p.cnt?.gym || 0;
  const b = ctx.sheet(`<div class="act-head"><span class="act-ic">${icoOr(s.id, s.icon)}</span><div><h2>${s.name}</h2><div class="muted">내 최고 기록 ${scoreText(s, bestOf(p, s))}</div></div></div>
    <p class="act-text">${s.how}</p><p class="muted">${s.goal} · 지금까지 운동 ${n}번<br>${n >= GYM_MAX ? '더 늘어날 행동력이 없을 만큼 튼튼해요.' : `${5 - n % 5}번 더 하면 최대 행동력이 1 늘어요.`}</p>
    <button class="btn primary wide" data-go>시작하기 <span class="ap-cost">⚡1</span></button>`);
  const go = b.querySelector('[data-go]');
  go.onclick = async () => { go.disabled = true; if (!await start(ctx, s, back, leave)) go.disabled = false; };
}
async function start(ctx, s, back, leave = () => {}) {
  if (!await ctx.act({ ap: -1 })) return false;
  leave(); s.play(ctx, s, back); return true;
}
async function finish(ctx, s, back, score) {
  const p = ctx.profile(), n = p.cnt?.gym || 0, ok = score >= s.pass, rec = score > bestOf(p, s);
  if (ok || rec) await ctx.act({ inc: ok ? { 'cnt.gym': 1 } : {}, set: rec ? { [`best.${s.key}`]: score } : {}, day: ok ? 'gym' : null });
  const up = ok && n < GYM_MAX && (n + 1) % 5 === 0, b = ctx.openFull();
  b.innerHTML = `<div class="result"><div class="qnum">${s.name}</div><div class="big">${s.show ? Math.floor(score / 1000) : score}${s.unit}</div>${s.show ? `<p>평균 <b>시속 ${(score % 1000 / 10).toFixed(1)}km</b></p>` : ''}
    <p><b>${ok ? '운동 완료! 💪' : '아쉬워요, 운동 완료까지 조금 모자랐어요'}</b></p>
    <p>${up ? '최대 행동력이 1 늘었어요!' : ok ? (n + 1 < GYM_MAX ? `${5 - (n + 1) % 5}번 더 하면 최대 행동력이 1 늘어요.` : '더할 나위 없이 튼튼해요.') : s.goal}</p>${rec ? '<p>🎉 최고 기록이에요!</p>' : ''}
    <div class="row" style="justify-content:center"><button class="btn gold" data-again>한 번 더 <span class="ap-cost">⚡1</span></button><button class="btn" data-x>체육관으로</button></div></div>`;
  const again = b.querySelector('[data-again]');
  again.onclick = async () => { again.disabled = true; if (!await start(ctx, s, back)) again.disabled = false; };
  b.querySelector('[data-x]').onclick = back;
}

/* ---------- 기록표: 운동마다 한 판 최고 기록 3위까지 ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 기록이 같으면 같은 등수에 이름을 함께 적음 (스쿼트는 만점이 있어서 동점이 많음. 러닝머신은 버틴 시간이 같으면 평균 시속으로 가름)
export function topThree(users, s) {
  const by = new Map();
  users.forEach(u => { const v = bestOf(u, s); if (v > 0) by.set(v, [...(by.get(v) || []), u]); });
  return [...by].sort((a, b) => b[0] - a[0]).slice(0, 3);
}
export function openRecords(ctx) {
  const me = ctx.me().uid, name = u => `<span class="${u.uid === me ? 'rec-me' : ''}">${esc(u.name || u.id || '?')}</span>`;
  ctx.sheet(`<div class="act-head"><span class="act-ic">${icoOr('trophy')}</span><div><h2>기록표</h2><div class="muted">운동별 최고 기록 1~3위</div></div></div>
    ${SPORTS.map(s => { const top = topThree(ctx.users(), s); return `<h3 class="sheet-h">${icoOr(s.id, s.icon)} ${s.name}</h3>
      <ol class="gym-rec">${[0, 1, 2].map(i => `<li><i>${'🥇🥈🥉'.match(/./gu)[i]}</i><b>${top[i] ? top[i][1].map(name).join(', ') : '<small>아직 없어요</small>'}</b><em>${top[i] ? scoreText(s, top[i][0]) : ''}</em></li>`).join('')}</ol>`; }).join('')}`);
}

/* ---------- 게임 화면 틀 ---------- */
// buttons: 아래 버튼 글자들. press(i)·release(i): 버튼(또는 화면)을 눌렀을 때와 뗐을 때. step(dt): 한 장면 계산, paint(g, W, H): 그리기
// hit(x, y): 버튼을 그림 안에 그리는 게임에서 누른 자리(0~1)를 번호로 바꿈. 그림이 화면을 더 길게 씀
// done(score): 끝났을 때 할 일 (없으면 체육관 결과 화면)
export function stage(ctx, s, back, { done = score => finish(ctx, s, back, score), buttons, keys, anywhere, hit, press, release = () => {}, step, paint, info }) {
  const b = ctx.openFull(); let over = false, raf = 0, last = performance.now(), wait = 1.6;
  b.innerHTML = `<div class="ghead"><span class="gtitle">${s.name}</span><button class="icon-btn" data-x aria-label="그만하기">✕</button></div><div class="qnum" data-info></div>
    <div class="play gym-play"><canvas></canvas>${hit ? '' : `<div class="gym-btns">${buttons.map((t, i) => `<button class="btn primary" data-b="${i}">${t}</button>`).join('')}</div>`}</div>`;
  const cv = b.querySelector('canvas'), g = cv.getContext('2d'), box = b.querySelector('.gym-play'), label = b.querySelector('[data-info]');
  const W = Math.min(420, box.clientWidth || 340), H = hit ? clamp(innerHeight - 140, 380, W * 1.75) : clamp(innerHeight - 250, 260, W * 1.2), d = Math.min(2, devicePixelRatio || 1);
  cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.scale(d, d);
  const down = i => { if (!over && wait <= 0) press(i); }, up = i => { if (!over) release(i); };
  const bind = (el, i) => {
    el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} down(i); };
    el.onpointerup = el.onpointercancel = () => up(i); el.oncontextmenu = e => e.preventDefault();
  };
  b.querySelectorAll('[data-b]').forEach((el, i) => bind(el, i));
  if (anywhere) bind(cv, 0);
  if (hit) cv.onpointerdown = e => { e.preventDefault(); const r = cv.getBoundingClientRect(); down(hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); };
  const kd = e => { const i = keys.indexOf(e.key); if (i >= 0) { e.preventDefault(); if (!e.repeat) down(i); } }, ku = e => { const i = keys.indexOf(e.key); if (i >= 0) { e.preventDefault(); up(i); } };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const quit = () => { over = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); };
  b.querySelector('[data-x]').onclick = () => { quit(); back(); };
  const loop = now => {
    if (!cv.isConnected) return quit();
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (wait > 0) wait -= dt; else if (!over) step(dt);
    g.clearRect(0, 0, W, H); paint(g, W, H, dt);
    const t = info(); if (label.textContent !== t) label.textContent = t;
    if (wait > 0) say(g, W / 2, H * .2, wait > .6 ? '준비' : '시작!', '#3a6ee8', 40);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  // 마지막 장면을 잠깐 보여 준 뒤 결과로
  return { end: score => { if (over) return; over = true; setTimeout(() => { if (!cv.isConnected) return quit(); quit(); done(score); }, 900); } };
}
export function say(g, x, y, text, color, size = 26) {
  g.font = `800 ${size}px "Pretendard Variable",Pretendard,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y);
}
export const rr = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
function backdrop(g, W, H, fy) {
  g.fillStyle = '#e4ebf6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#d3def0'; g.fillRect(0, fy * .62, W, fy * .38);
  for (const x of [.08, .56]) { rr(g, W * x, H * .06, W * .36, H * .24, 8, '#fff'); rr(g, W * x + 5, H * .06 + 5, W * .36 - 10, H * .24 - 10, 5, '#b9dcf5'); g.fillStyle = '#fff'; g.fillRect(W * (x + .18) - 2, H * .06, 4, H * .24); }
  g.fillStyle = '#5c6f94'; g.fillRect(0, fy, W, H - fy); g.fillStyle = '#6d81a8'; g.fillRect(0, fy, W, 5);
}
export const shadow = (g, x, y, r) => { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y, r, r * .24, 0, 0, 7); g.fill(); };
export const GOOD = '#1f9d61', BAD = '#e5484d';

/* ---------- 스쿼트 ---------- */
function playSquat(ctx, s, back) {
  const av = normalize(ctx.profile().avatar);
  const st = { d: 0, mode: 'ready', held: false, rep: 0, hit: 0, mid: .6, base: .6, w: .11, ph: 0, msg: '', color: GOOD, t: 0 };
  // 갈수록 초록 칸이 좁아지고(절반까지), 3번째부터는 위아래로 점점 크고 빠르게 움직임
  const zone = () => { st.w = .11 - st.rep * .0085; st.base = .48 + Math.random() * .24; st.ph = Math.random() * 7; move(0); };
  const move = dt => { const lv = Math.max(0, st.rep - 1); st.ph += dt * (1.6 + lv * .22); st.mid = st.base + Math.sin(st.ph) * lv * .022; };
  const judge = why => {
    const good = !why && Math.abs(st.d - st.mid) <= st.w;
    if (good) st.hit++;
    st.msg = good ? '좋아요!' : why || (st.d < st.mid ? '조금 더 내려가요' : '너무 깊어요'); st.color = good ? GOOD : BAD; st.t = 1; st.mode = 'up';
    if (++st.rep >= SQUATS) S.end(st.hit);
  };
  zone();
  const S = stage(ctx, s, back, {
    buttons: ['누르고 있기'], keys: [' '], anywhere: true,
    press: () => { st.held = true; if (st.mode === 'ready') st.mode = 'down'; },
    release: () => { st.held = false; if (st.mode === 'down') judge(); },
    info: () => `${Math.min(SQUATS, st.rep + (st.mode === 'up' ? 0 : 1))} / ${SQUATS} · 성공 ${st.hit}번`,
    step: dt => {
      if (st.mode !== 'up') move(dt);
      if (st.mode === 'down') { st.d += dt * (.62 + st.rep * .07); if (st.d >= 1) { st.d = 1; judge('너무 깊어요'); } }
      else if (st.mode === 'up') { st.d -= dt * 1.7; if (st.d <= 0) { st.d = 0; st.mode = 'ready'; zone(); } }
    },
    paint: (g, W, H, dt) => {
      const fy = H * .8, x = W * .44, sc = H * .56 / 91, k = 1 - st.d * .3, y = fy + H * .07;
      backdrop(g, W, H, fy);
      shadow(g, x, y, sc * 26);
      // 바벨은 어깨 뒤에 걸침
      const by = y - 91 * sc * .4 * k, half = W * .36;
      rr(g, x - half, by - 3, half * 2, 6, 3, '#9aa3b5');
      for (const q of [-1, 1]) { rr(g, x + q * half * .84 - 7, by - H * .1, 14, H * .2, 5, '#e5484d'); rr(g, x + q * half * .95 - 5, by - H * .07, 10, H * .14, 4, '#2f3d66'); }
      g.save(); g.translate(x, y); g.scale(1 + st.d * .07, k); drawAvatar(g, av, 0, 0, sc); g.restore();
      // 깊이 눈금
      const mx = W - 38, my = H * .1, mh = H * .8; rr(g, mx - 4, my - 4, 30, mh + 8, 12, '#fff'); rr(g, mx, my, 22, mh, 9, '#d9e0ec');
      if (st.mode !== 'up') rr(g, mx, my + (st.mid - st.w) * mh, 22, st.w * 2 * mh, 5, '#4cc38a');
      rr(g, mx - 9, my + st.d * mh - 4, 40, 8, 4, '#14192b');
      if (st.t > 0) { st.t -= dt; say(g, x, H * .2, st.msg, st.color); }
    },
  });
}

/* ---------- 러닝머신 ---------- */
function playRun(ctx, s, back) {
  const av = normalize(ctx.profile().avatar);
  const st = { x: .5, t: 0, foot: -1, steps: 0, belt: 0, trip: 0, fell: false, taps: [], kmh: 0 };
  const STEP = .06, need = () => 4.5 + st.t * .27; // 한 걸음에 나아가는 거리, 벨트를 따라가는 데 필요한 1초 걸음 수 (4.5 → 8.5)
  const speed = () => need() * STEP; // 벨트가 뒤로 미는 빠르기 (1초에 화면 비율)
  // 최근 1.2초 동안 번갈아 누른 빠르기를 시속으로
  const pace = () => { const a = st.taps = st.taps.filter(x => st.t - x < 1.2); return a.length < 2 ? 0 : (a.length - 1) / Math.max(.1, Math.max(a[a.length - 1], st.t - .25) - a[0]) * KMH; };
  const score = () => Math.floor(st.t) * 1000 + Math.min(999, Math.round(st.steps / Math.max(1, st.t) * KMH * 10));
  const S = stage(ctx, s, back, {
    buttons: ['왼발', '오른발'], keys: ['ArrowLeft', 'ArrowRight'],
    press: i => { if (i === st.foot) { st.x -= .035; st.trip = .5; return; } st.foot = i; st.steps++; st.taps.push(st.t); st.x = Math.min(1, st.x + STEP); },
    info: () => `${Math.floor(st.t)}초 / ${RUN_SEC}초`,
    step: dt => {
      st.t += dt; st.belt += dt * speed() * 3; st.x -= speed() * dt; st.kmh += (pace() - st.kmh) * Math.min(1, dt * 8);
      if (st.x <= 0) { st.x = 0; st.fell = true; S.end(score()); } else if (st.t >= RUN_SEC) { st.t = RUN_SEC; S.end(score()); }
    },
    paint: (g, W, H, dt) => {
      const fy = H * .8, sc = H * .48 / 91, l = W * .08, r = W * .92, y = H * .76;
      backdrop(g, W, H, fy);
      // 손잡이와 화면
      rr(g, r - 12, H * .42, 9, y - H * .42, 4, '#7b879e'); rr(g, r - 34, H * .38, 44, 24, 7, '#2f3d66'); rr(g, r - 28, H * .38 + 5, 32, 14, 3, '#8ff0c0');
      // 벨트
      rr(g, l - 12, y - 2, r - l + 24, 26, 13, '#2b3244'); rr(g, l, y + 3, r - l, 9, 4, '#4a546d');
      g.save(); g.beginPath(); g.rect(l, y + 3, r - l, 9); g.clip(); g.fillStyle = '#8b97b3'; for (let i = 0; i < 9; i++) g.fillRect(l + ((i - st.belt * 2) % 9 + 9) % 9 / 9 * (r - l), y + 3, 6, 9); g.restore();
      rr(g, l, y + 14, (r - l) * .2, 5, 2, BAD);
      const x = l + W * .05 + st.x * (r - l - W * .24), bob = st.fell ? 0 : (st.steps % 2) * 5;
      shadow(g, x, y + 4, sc * 20);
      g.save(); g.translate(x, y + 6 - bob); g.rotate(st.fell ? -.5 : (st.steps % 2 ? .05 : -.05)); drawAvatar(g, av, 0, 0, sc); g.restore();
      // 속도계: 내 시속과 벨트 시속. 벨트보다 느리면 빨간색
      rr(g, W * .5 - 118, 12, 236, 54, 14, '#fff');
      const word = (tx, px, py, size, color, al) => { g.font = `800 ${size}px "Pretendard Variable",Pretendard,sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(tx, px, py); };
      word('시속', W * .5 - 104, 40, 14, '#5b6782', 'left'); word(`${st.kmh.toFixed(1)}km`, W * .5 + 14, 39, 26, st.kmh >= need() * KMH ? GOOD : BAD, 'right');
      word('벨트', W * .5 + 104, 28, 12, '#5b6782', 'right'); word(`${(need() * KMH).toFixed(1)}km`, W * .5 + 104, 48, 15, '#2f3d66', 'right');
      if (st.trip > 0) { st.trip -= dt; say(g, W / 2, H * .27, '발을 번갈아서!', BAD); }
      else if (st.fell) say(g, W / 2, H * .27, '미끄덩!', BAD);
      else if (st.t >= RUN_SEC) say(g, W / 2, H * .27, '완주!', GOOD);
      else if (st.x < .22) say(g, W / 2, H * .27, '더 빨리!', BAD);
    },
  });
}

/* ---------- 줄넘기 ---------- */
function playRope(ctx, s, back) {
  const av = normalize(ctx.profile().avatar), AIR = .42, REST = .16;
  const st = { ph: .08, n: 0, miss: 0, jump: -1, rest: 0, stop: 0, msg: '', color: GOOD, t: 0 }; // ph: 0이면 줄이 발밑, .5면 머리 위
  const lift = () => st.jump < 0 ? 0 : Math.sin(Math.PI * st.jump / AIR);
  const S = stage(ctx, s, back, {
    buttons: ['뛰기'], keys: [' '], anywhere: true,
    press: () => { if (st.jump < 0 && st.rest <= 0 && st.stop <= 0) st.jump = 0; },
    info: () => `${st.n}개 · 남은 기회 ${'❤️'.repeat(3 - st.miss)}`,
    step: dt => {
      if (st.jump >= 0) { st.jump += dt; if (st.jump >= AIR) { st.jump = -1; st.rest = REST; } } else st.rest -= dt;
      if (st.stop > 0) { st.stop -= dt; if (st.stop <= 0) st.ph = .08; return; }
      st.ph += dt / Math.max(.72, 1.35 - st.n * .024);
      if (st.ph < 1) return;
      st.ph -= 1; st.t = .6;
      if (lift() > .5) { st.n++; st.msg = `${st.n}`; st.color = GOOD; if (st.n >= ROPE_MAX) S.end(st.n); }
      else { st.miss++; st.stop = .9; st.ph = 0; st.msg = '걸렸어요!'; st.color = BAD; if (st.miss >= 3) S.end(st.n); }
    },
    paint: (g, W, H, dt) => {
      const fy = H * .8, x = W / 2, sc = H * .5 / 91, y0 = H * .86, up = lift() * H * .1, y = y0 - up;
      backdrop(g, W, H, fy); shadow(g, x, y0, sc * (24 - lift() * 7));
      const hy = y - 91 * sc * .27, hx = sc * 19, a = st.ph * Math.PI * 2, c = Math.cos(a); // c 1 바닥, -1 머리 위
      const end = c > 0 ? hy + (y0 + 3 - hy) * c : hy + (hy - H * .16) * c, cy = hy + (end - hy) * 4 / 3;
      const rope = () => { g.strokeStyle = '#f08a24'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - hx, hy); g.bezierCurveTo(x - hx * 2.6, cy, x + hx * 2.6, cy, x + hx, hy); g.stroke(); };
      const front = st.ph >= .5 || st.stop > 0;
      if (!front) rope();
      drawAvatar(g, av, x, y, sc);
      if (front) rope();
      for (const q of [-1, 1]) rr(g, x + q * hx - 4, hy - 9, 8, 18, 4, '#3a6ee8');
      if (st.t > 0) { st.t -= dt; say(g, W / 2, H * .1, st.msg, st.color, 34); }
    },
  });
}
