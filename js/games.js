// 미니게임: 퀴즈, 슬라이드 퍼즐
import { QUIZ, ALL_SUBJECTS, SUBJECT_NAMES } from './data.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 퀴즈 고르기 화면
export function quizMenu(ctx, back = ctx.closeFull) {
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">도서관 퀴즈</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <p>과목을 고르세요. 5문제, 한 문제 맞힐 때마다 <b>100코인</b>, 다 맞히면 <b>+200 보너스</b>. 한 판에 행동력 ⚡1이 들어요.</p>
    <div class="pick">
      <button data-s="all">전체 랜덤<small>모든 과목 섞어서</small></button>
      ${ALL_SUBJECTS.map(s => `<button data-s="${s}">${SUBJECT_NAMES[s]}<small>${QUIZ[s].length}문제 중 5개</small></button>`).join('')}
    </div>`;
  b.querySelector('[data-x]').onclick = back;
  b.querySelectorAll('[data-s]').forEach(el => el.onclick = () => startQuiz(ctx, { subject: el.dataset.s, back }));
}

// 행동력 1을 쓰고 퀴즈 시작
export async function startQuiz(ctx, o) { if (await ctx.act({ ap: -1 })) playQuiz(ctx, o); }
// 퀴즈 진행. exam: 강의 시험 (facts 안에서 문제를 내고, onDone(맞힌 수)이 성적을 정함)
export function playQuiz(ctx, { subject, exam = null, title: name = '', back = ctx.closeFull, facts = null, onDone = null }) {
  const pool = facts || subject === 'all' ? ALL_SUBJECTS.flatMap(s => QUIZ[s]) : QUIZ[subject];
  const qs = shuffle(pool).slice(0, 5).map(([q, opts, a]) => {
    const order = shuffle(opts.map((t, i) => i));
    return { q, opts: order.map(i => opts[i]), a: order.indexOf(a) };
  });
  const b = ctx.openFull();
  let i = 0, score = 0, timer = null, left = 0, total = 15, doubled = false, locked = false;
  const inv = () => (ctx.profile().inventory || {});
  const title = name || exam ? (name || `${exam.name} 시험`) : `퀴즈 · ${subject === 'all' ? '전체' : SUBJECT_NAMES[subject]}`;

  function stop() { clearInterval(timer); timer = null; }
  function show() {
    const Q = qs[i]; locked = false;
    total = 15 + (exam ? Math.min(10, Math.floor((ctx.profile().stat?.know || 0) / 5)) : 0); left = total; // 지식이 높으면 시험 시간이 늘어남
    b.innerHTML = `
      <div class="ghead"><span class="gtitle">${esc(title)}</span>${exam ? '' : '<button class="icon-btn" data-x aria-label="그만하기">✕</button>'}</div>
      <div class="qnum">${i + 1} / ${qs.length} · 맞힌 개수 ${score}${doubled ? ' · 보상 2배' : ''}</div>
      <div class="timer"><i style="width:100%"></i></div>
      <div class="qtext">${esc(Q.q)}</div>
      <div class="opts">${Q.opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
      <div class="gtools">
        <button class="btn small" data-use="hint" ${inv().hint ? '' : 'disabled'}>🍙 오답 2개 지우기 (${inv().hint || 0})</button>
        <button class="btn small" data-use="time" ${inv().time ? '' : 'disabled'}>🍜 +10초 (${inv().time || 0})</button>
        ${!exam && i === 0 && !doubled ? `<button class="btn small" data-use="double" ${inv().double ? '' : 'disabled'}>⚡ 보상 2배 (${inv().double || 0})</button>` : ''}
      </div>`;
    if (!exam) b.querySelector('[data-x]').onclick = () => { stop(); back(); };
    b.querySelectorAll('.opt').forEach(el => el.onclick = () => answer(+el.dataset.k));
    b.querySelectorAll('[data-use]').forEach(el => el.onclick = () => useItem(el.dataset.use, el));
    const bar = b.querySelector('.timer i');
    stop();
    timer = setInterval(() => {
      left -= .25;
      bar.style.width = Math.max(0, left / total * 100) + '%';
      if (left <= 0) answer(-1);
    }, 250);
  }
  async function useItem(k, el) {
    if (!inv()[k] || locked) return;
    el.disabled = true;
    await ctx.api.useItem(ctx.me().uid, k).catch(() => {});
    const Q = qs[i];
    if (k === 'hint') {
      shuffle([0, 1, 2, 3].filter(x => x !== Q.a)).slice(0, 2).forEach(x => b.querySelector(`.opt[data-k="${x}"]`).classList.add('gone'));
    } else if (k === 'time') { left += 10; total += 10; }
    else if (k === 'double') { doubled = true; el.remove(); b.querySelector('.qnum').textContent += ' · 보상 2배'; }
    ctx.toast('아이템을 썼어요');
  }
  function answer(k) {
    if (locked) return; locked = true; stop();
    const Q = qs[i];
    b.querySelectorAll('.opt').forEach(el => {
      const n = +el.dataset.k;
      if (n === Q.a) el.classList.add('right'); else if (n === k) el.classList.add('wrong');
      el.disabled = true;
    });
    if (k === Q.a) score++;
    setTimeout(() => { i++; i < qs.length ? show() : finish(); }, 900);
  }
  async function finish() {
    let reward, msg, big = `${score} / ${qs.length}`;
    if (exam) {
      const r = await onDone(score);
      big = r.big; msg = `${score}문제 맞힘 · ${r.msg}`; reward = r.pay;
      if (!r.saved) msg = '성적을 저장하지 못했어요. 인터넷을 확인하고 다시 시험을 봐 주세요.';
    } else {
      reward = score * 100 + (score === qs.length ? 200 : 0);
      if (doubled) reward *= 2;
      msg = score === qs.length ? '만점이에요!' : '수고했어요.';
      await ctx.act({ coins: reward, inc: score === qs.length ? { 'cnt.perfect': 1 } : {}, day: 'quiz' });
    }
    b.innerHTML = `
      <div class="result">
        <div class="qnum">${esc(title)}</div>
        <div class="big">${big}</div>
        <p>${esc(msg)}</p>
        ${reward ? `<p><b>+${reward.toLocaleString()} 코인</b></p>` : ''}
        <div class="row" style="justify-content:center">
          ${exam ? '' : '<button class="btn gold" data-again>한 번 더 ⚡1</button>'}
          <button class="btn" data-x>${exam ? '확인' : '닫기'}</button>
        </div>
      </div>`;
    b.querySelector('[data-x]').onclick = back;
    if (!exam) b.querySelector('[data-again]').onclick = () => startQuiz(ctx, { subject, title: name, back });
  }
  show();
}

// 슬라이드 퍼즐 (잔디밭 그림)
export function puzzleMenu(ctx, back = ctx.closeFull) {
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">캠퍼스 퍼즐</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    <p>잔디밭 그림 조각을 밀어서 맞추세요. 빈칸 옆 조각을 누르면 움직여요.</p>
    <div class="pick">
      <button data-n="3">쉬움 3×3<small>완성하면 300코인</small></button>
      <button data-n="4">어려움 4×4<small>완성하면 800코인</small></button>
    </div>`;
  b.querySelector('[data-x]').onclick = back;
  b.querySelectorAll('[data-n]').forEach(el => el.onclick = () => playPuzzle(ctx, +el.dataset.n, back));
}

function playPuzzle(ctx, n, back) {
  const N = n * n;
  let tiles = [...Array(N).keys()]; // tiles[pos] = 조각 번호, N-1 = 빈칸
  // 풀 수 있는 배치만 나오도록 빈칸을 무작위로 많이 움직여 섞음
  let blank = N - 1, prev = -1;
  for (let k = 0; k < n * n * 25; k++) {
    const nb = neighbors(blank, n).filter(p => p !== prev);
    const p = nb[Math.random() * nb.length | 0];
    [tiles[blank], tiles[p]] = [tiles[p], tiles[blank]]; prev = blank; blank = p;
  }
  let moves = 0, t0 = Date.now(), done = false;
  const b = ctx.openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">퍼즐 ${n}×${n}</span><button class="icon-btn" data-x aria-label="그만하기">✕</button></div>
    <div class="row"><div class="qnum" id="pzInfo">움직인 횟수 0</div><div class="ref" title="완성 그림"></div></div>
    <div class="board" style="grid-template-columns:repeat(${n},1fr)"></div>
    <div class="gtools"><button class="btn small" data-new>다시 섞기</button></div>`;
  const board = b.querySelector('.board');
  b.querySelector('[data-x]').onclick = back;
  b.querySelector('[data-new]').onclick = () => playPuzzle(ctx, n, back);

  // 그림이 세로로 길어서 가운데 정사각형 부분을 사용
  function draw() {
    board.innerHTML = tiles.map((t, pos) => {
      if (t === N - 1 && !done) return `<div class="tile blank"></div>`;
      const r = t / n | 0, c = t % n;
      const H = n * 1448 / 1086; // 잔디밭 그림(field.jpg) 높이 (조각 크기 단위)
      const y = ((H - n) / 2 + r) / (H - 1) * 100;
      const can = !done && neighbors(pos, n).some(p => tiles[p] === N - 1);
      return `<button class="tile ${can ? 'can' : ''}" data-p="${pos}" aria-label="조각 ${t + 1}"
        style="background-size:${n * 100}% ${H * 100}%;background-position:${c / (n - 1) * 100}% ${y}%"></button>`;
    }).join('');
    board.querySelectorAll('.tile.can').forEach(el => el.onclick = () => move(+el.dataset.p));
    b.querySelector('#pzInfo').textContent = `움직인 횟수 ${moves}`;
  }
  async function move(pos) {
    if (done) return;
    const bl = tiles.indexOf(N - 1);
    if (!neighbors(pos, n).includes(bl)) return;
    [tiles[bl], tiles[pos]] = [tiles[pos], tiles[bl]]; moves++;
    if (tiles.every((t, k) => t === k)) {
      done = true; draw();
      const reward = n === 3 ? 300 : 800;
      await ctx.act({ coins: reward, day: 'game' });
      const sec = Math.round((Date.now() - t0) / 1000);
      setTimeout(() => {
        b.querySelector('.gtools').innerHTML = `<p style="margin:0">완성! ${moves}번 움직여 ${sec}초 걸렸어요. <b>+${reward} 코인</b></p>
          <button class="btn gold small" data-new>한 번 더</button><button class="btn small" data-x2>닫기</button>`;
        b.querySelector('[data-new]').onclick = () => playPuzzle(ctx, n, back);
        b.querySelector('[data-x2]').onclick = back;
      }, 300);
      return;
    }
    draw();
  }
  draw();
}

function neighbors(p, n) {
  const r = p / n | 0, c = p % n, out = [];
  if (r > 0) out.push(p - n); if (r < n - 1) out.push(p + n);
  if (c > 0) out.push(p - 1); if (c < n - 1) out.push(p + 1);
  return out;
}
