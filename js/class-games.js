// 단과대 '수업 듣기' 게임 2가지: 몰래 과자 먹기(교수님이 책을 볼 때만), 받아쓰기(타자 빨리 치기)
import { canvasFor, draw as drawAvatar, normalize } from './avatar.js';
import { collegeOf, dayN, progress } from './study.js';
import { stage, say, rr, shadow, clamp, GOOD, BAD } from './gym.js';

const PAID = 3, PAY = 300; // 하루에 보상을 받는 횟수(두 게임 합쳐서)와 코인. 그 뒤로는 행동력도 보상도 없는 연습
const SNACK_SEC = 30, TYPE_SEC = 60, LINES = 3;
const GAMES = [
  { id: 'snack', icon: '🍪', name: '몰래 과자 먹기', unit: '개', pass: 30, how: `버튼을 누르고 있으면 과자를 먹어요. 교수님이 책을 내리면 바로 손을 떼세요! ${SNACK_SEC}초 동안 3번 들키면 끝나요.`, goal: '30개 이상 먹으면 성공', play: playSnack },
  { id: 'type', icon: '⌨️', name: '받아쓰기', unit: '타', pass: 200, how: `교수님 말씀을 빠르고 정확하게 받아 적어요. ${LINES}문장을 ${TYPE_SEC}초 안에 써야 해요.`, goal: '1분에 200타를 넘으면 성공', play: playType },
];
const PROF = { // 단과대 교수님 모습 (캐릭터 꾸미기의 번호)
  hum: { skin: 0, hair: 1, hairColor: 3, eyes: 1, brow: 1, top: 1, topColor: 5, bottom: 0, bottomColor: 1 },
  eng: { skin: 1, hair: 0, hairColor: 1, eyes: 0, brow: 2, top: 0, topColor: 4, bottom: 0, bottomColor: 2 },
  pe:  { skin: 2, hair: 2, hairColor: 0, eyes: 2, brow: 1, top: 2, topColor: 9, bottom: 1, bottomColor: 1 },
  art: { skin: 0, hair: 3, hairColor: 2, eyes: 1, brow: 0, top: 1, topColor: 8, bottom: 1, bottomColor: 5 },
  mus: { skin: 1, hair: 4, hairColor: 4, eyes: 2, brow: 0, top: 0, topColor: 1, bottom: 0, bottomColor: 1 },
};
// 받아쓰기 문장. 휴대폰에서 치기 쉽게 한글과 띄어쓰기만 씀
const TEXT = {
  all: ['이 부분은 시험에 꼭 나오니까 별표 치세요', '오늘 수업은 여기까지 하고 질문 받겠습니다', '과제는 다음 주 수업 전까지 내면 됩니다', '뒤에 앉은 학생들은 앞으로 와서 앉으세요', '출석은 불렀는데 대답이 없는 학생이 있네요'],
  hum: ['좋은 글은 여러 번 고쳐 쓴 글입니다', '작가가 왜 이 낱말을 골랐는지 생각해 보세요', '철학은 당연한 것을 다시 묻는 일입니다', '시는 소리 내어 읽을 때 더 잘 보입니다'],
  eng: ['코드가 안 돌아가면 오류 글부터 읽어 보세요', '단위를 빼먹으면 답이 맞아도 점수가 없습니다', '회로를 만지기 전에는 전원부터 꺼야 합니다', '설계는 간단할수록 고장이 적습니다'],
  pe:  ['운동 전에는 꼭 준비 운동을 해야 합니다', '숨을 참지 말고 천천히 내쉬면서 드세요', '무릎이 아프면 바로 멈추고 쉬어야 합니다', '좋은 기록은 꾸준한 연습에서 나옵니다'],
  art: ['그리기 전에 먼저 오래 관찰해 보세요', '빛이 어디에서 오는지 먼저 정해야 합니다', '빈 곳도 그림의 한 부분이라고 생각하세요', '색을 섞을 때는 밝은 색부터 시작하세요'],
  mus: ['박자를 놓쳐도 멈추지 말고 계속 연주하세요', '쉼표도 음악의 한 부분이라는 걸 기억하세요', '옆 사람 소리를 들으면서 함께 맞춰 보세요', '느리게 정확히 치는 연습부터 시작합시다'],
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const bestOf = (p, s) => p.best?.[`cls_${s.id}`] || 0;
const paidLeft = p => Math.max(0, PAID - dayN(p, 'cls'));
const costTag = p => paidLeft(p) ? '<span class="ap-cost">⚡1</span>' : '<small>연습</small>';

/* ---------- 고르고 시작하고 끝내기 ---------- */
// back: 단과대로 돌아가기, leave: 게임을 열기 전에 단과대 화면 정리하기
export function classMenu(ctx, back, leave) {
  const p = ctx.profile(), n = paidLeft(p);
  const b = ctx.sheet(`<div class="act-head"><span class="act-ic">🧑‍🏫</span><div><h2>수업 듣기</h2><div class="muted">${n ? `성공하면 +${PAY}코인, 지식 +1 · 오늘 ${n}번 남음` : '오늘 보상은 다 받았어요. 연습은 계속할 수 있어요'}</div></div></div>
    ${GAMES.map((s, i) => `<section class="cls-pick"><h3>${s.icon} ${s.name} <small>최고 ${bestOf(p, s)}${s.unit}</small></h3><p>${s.how}<br><b>${s.goal}</b></p><button class="btn primary wide" data-g="${i}">시작하기 ${costTag(p)}</button></section>`).join('')}`);
  b.querySelectorAll('[data-g]').forEach(el => el.onclick = async () => { el.disabled = true; if (!await start(ctx, GAMES[el.dataset.g], back, leave)) el.disabled = false; });
}
async function start(ctx, s, back, leave = () => {}) {
  const paid = paidLeft(ctx.profile()) > 0;
  if (paid && !await ctx.act({ ap: -1 })) return false;
  leave(); s.play(ctx, s, back, score => finish(ctx, s, back, score, paid)); return true;
}
async function finish(ctx, s, back, score, paid) {
  const p = ctx.profile(), ok = score >= s.pass, rec = score > bestOf(p, s), win = ok && paid;
  const saved = !(win || rec) || await ctx.act({ coins: win ? PAY : 0, memo: `수업 듣기 (${s.name})`, inc: win ? { 'stat.know': 1 } : {}, set: rec ? { [`best.cls_${s.id}`]: score } : {}, day: win ? 'cls' : null });
  const b = ctx.openFull(), now = ctx.profile();
  b.innerHTML = `<div class="result"><div class="qnum">${s.name}</div><div class="big">${score}${s.unit}</div>
    <p><b>${ok ? '무사히 수업을 마쳤어요!' : '아쉬워요, 조금 모자랐어요'}</b></p>
    <p>${!saved ? '저장하지 못했어요.' : win ? `+${PAY}코인 · 지식 +1` : ok ? '연습이라 보상은 없어요.' : s.goal}</p>${rec && saved ? '<p>🎉 최고 기록이에요!</p>' : ''}
    <div class="row" style="justify-content:center"><button class="btn gold" data-again>한 번 더 ${costTag(now)}</button><button class="btn" data-x>단과대로</button></div></div>`;
  const again = b.querySelector('[data-again]');
  again.onclick = async () => { again.disabled = true; if (!await start(ctx, s, back)) again.disabled = false; };
  b.querySelector('[data-x]').onclick = back;
}
const profOf = p => normalize(PROF[p.major] || PROF.hum);
const lessonOf = p => { const l = progress(p).taking; return l.length ? l[Math.random() * l.length | 0].name : `${collegeOf(p)?.name || ''} 전공 수업`; };

/* ---------- 몰래 과자 먹기 ---------- */
function playSnack(ctx, s, back, done) {
  const p = ctx.profile(), av = normalize(p.avatar), prof = profOf(p), lesson = lessonOf(p);
  // 옆자리 친구들: 같은 단과대가 먼저
  const pals = shuffle(ctx.users().filter(u => u.avatar && u.uid !== ctx.me().uid)).sort((a, b) => (b.major === p.major) - (a.major === p.major)).slice(0, 2).map(u => normalize(u.avatar));
  // mode: read 책 보는 중, warn 책이 들썩, look 학생들을 봄, caught 들킴. book: 1이면 책이 얼굴을 가림
  const st = { mode: 'read', left: 2, fake: false, book: 1, t: 0, n: 0, bite: 0, held: false, eating: false, miss: 0 };
  const go = (mode, left) => { st.mode = mode; st.left = left; };
  const S = stage(ctx, s, back, {
    done, buttons: ['누르고 있으면 냠냠'], keys: [' '], anywhere: true,
    press: () => { st.held = true; }, release: () => { st.held = false; },
    info: () => `${Math.ceil(SNACK_SEC - st.t)}초 · 🍪 ${st.n}개 · ${'❤️'.repeat(3 - st.miss) || '들켰어요'}`,
    step: dt => {
      st.t = Math.min(SNACK_SEC, st.t + dt); st.left -= dt;
      if (st.left <= 0) {
        const hard = st.t / SNACK_SEC; // 뒤로 갈수록 자주 봄
        if (st.mode === 'read') { st.fake = Math.random() < .25; go('warn', .6 - hard * .15); }
        else if (st.mode === 'warn' && !st.fake) go('look', .9 + Math.random() * .9);
        else go('read', (st.fake && st.mode === 'warn' ? .5 : 1.3) + Math.random() * (2 - hard * .8));
      }
      st.book = clamp(st.book + (st.mode === 'look' || st.mode === 'caught' ? -dt : dt) * 7, 0, 1);
      st.eating = st.held && st.mode !== 'caught';
      if (st.eating && st.mode === 'look' && st.book === 0) { // 책이 다 내려간 뒤에도 먹고 있으면 들킴
        st.eating = st.held = false; st.bite = 0; go('caught', 1.3); if (++st.miss >= 3) return S.end(st.n);
      }
      if (st.eating && (st.bite += dt * 2.4) >= 1) { st.bite -= 1; st.n++; }
      if (st.t >= SNACK_SEC) S.end(st.n);
    },
    paint: (g, W, H, dt) => {
      const now = performance.now() / 1000, danger = st.mode === 'look' || st.mode === 'caught';
      // 교실: 벽, 칠판, 바닥
      g.fillStyle = danger ? '#f8dcd9' : '#e9eff9'; g.fillRect(0, 0, W, H);
      rr(g, W * .05, H * .04, W * .9, H * .34, 8, '#a9794f'); rr(g, W * .05 + 6, H * .04 + 6, W * .9 - 12, H * .34 - 12, 4, '#2f5d4a');
      g.fillStyle = '#ffffffd0'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '700 15px "Pretendard Variable",Pretendard,sans-serif'; g.fillText(lesson, W * .05 + 18, H * .04 + 26, W * .3);
      g.strokeStyle = '#ffffff66'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(W * .09, H * (.17 + i * .05)); g.lineTo(W * (.27 - i * .04), H * (.17 + i * .05)); g.moveTo(W * .72, H * (.1 + i * .05)); g.lineTo(W * (.9 - i * .03), H * (.1 + i * .05)); } g.stroke();
      g.fillStyle = '#d9bd98'; g.fillRect(0, H * .5, W, H * .5); g.fillStyle = '#c9a97f'; g.fillRect(0, H * .5, W, 4);
      // 교수님과 책
      const px = W / 2, py = H * .56, ps = H * .46 / 91, shake = st.mode === 'warn' ? Math.sin(now * 55) * 3 : 0;
      shadow(g, px, py, ps * 24); drawAvatar(g, prof, px, py, ps);
      const bw = 50 * ps, bh = 32 * ps, by = py - 68 * ps + (1 - st.book) * 41 * ps + shake;
      rr(g, px - bw / 2 - 2, by - 2, bw + 4, bh + 4, 5, '#14213d'); rr(g, px - bw / 2, by, bw / 2, bh, 4, '#3a5bb0'); rr(g, px, by, bw / 2, bh, 4, '#2b4a9b'); rr(g, px - 2, by, 4, bh, 1, '#14213d');
      for (const q of [-1, 1]) rr(g, px + q * bw * .26 - bw * .13, by + bh * .3, bw * .26, 5, 2, '#f5d06f');
      if (st.mode === 'warn') say(g, px + bw * .75, by - 6, '?', '#e08a00', 34);
      if (danger) say(g, px + bw * .75, py - 86 * ps, '!', BAD, 40);
      // 옆자리 친구와 나
      const seat = (a, x, y, sc) => { if (a) { drawAvatar(g, a, x, y, sc); } rr(g, x - 33 * sc, y - 24 * sc, 66 * sc, 7 * sc, 3, '#c98f5a'); rr(g, x - 30 * sc, y - 17 * sc, 60 * sc, 26 * sc, 2, '#b57c49'); };
      const ms = H * .43 / 91, my = H * 1.02;
      seat(pals[0], W * .15, H * .97, ms * .8); seat(pals[1], W * .85, H * .97, ms * .8);
      seat(av, W / 2, my + (st.eating ? Math.sin(now * 22) * 2 : 0), ms);
      // 과자 봉지와 입으로 날아가는 과자
      const bx = W / 2 + 21 * ms, bag = my - 24 * ms;
      rr(g, bx - 10 * ms, bag - 18 * ms, 20 * ms, 18 * ms, 4, '#f0803c'); rr(g, bx - 10 * ms, bag - 18 * ms, 20 * ms, 4 * ms, 2, '#ffd06b');
      const cookie = (x, y, r) => { g.fillStyle = '#d79a52'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#6b4226'; for (const [a, c] of [[-.35, -.3], [.35, -.1], [-.05, .4]]) { g.beginPath(); g.arc(x + a * r, y + c * r, r * .18, 0, 7); g.fill(); } };
      cookie(bx, bag - 8 * ms, 5 * ms);
      if (st.eating) { const k = st.bite, mx = W / 2, mouth = my - 44 * ms; cookie(bx + (mx - bx) * k, bag - 18 * ms + (mouth - bag + 18 * ms) * k - Math.sin(k * Math.PI) * 10 * ms, 5 * ms * (1 - k * .4)); }
      if (st.mode === 'caught') say(g, W / 2, H * .62, '거기 학생! 뭐 먹어요?', BAD, 25);
      else if (st.t >= SNACK_SEC) say(g, W / 2, H * .62, '수업 끝!', GOOD, 32);
    },
  });
}

/* ---------- 받아쓰기: 타수 = 바르게 친 자음·모음과 띄어쓰기 수 ÷ 걸린 시간(분) ---------- */
const TWO_V = [9, 10, 11, 14, 15, 16, 19], TWO_C = [3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18]; // 두 번 눌러 쓰는 모음(ㅘ)과 받침(ㄳ)
const strokes = s => [...s].reduce((n, ch) => {
  const c = ch.charCodeAt(0) - 0xac00; if (c < 0 || c > 11171) return n + 1;
  const v = (c / 28 | 0) % 21, t = c % 28;
  return n + 1 + (TWO_V.includes(v) ? 2 : 1) + (t ? (TWO_C.includes(t) ? 2 : 1) : 0);
}, 0);
function playType(ctx, s, back, done) {
  const p = ctx.profile(), lines = shuffle([...shuffle(TEXT[p.major] || TEXT.hum).slice(0, 2), shuffle(TEXT.all)[0]]).slice(0, LINES), b = ctx.openFull();
  b.innerHTML = `<div class="ghead"><span class="gtitle">${s.name}</span><button class="icon-btn" data-x aria-label="그만하기">✕</button></div>
    <div class="cls-type"><div class="cls-say"><span data-prof></span><p data-line></p></div><div data-box></div>
    <div class="cls-meter"><i data-bar></i><em style="left:${s.pass / 4}%">${s.pass}타</em></div><div class="cls-info"><b data-spd>0타</b><span data-info></span></div></div>`;
  const $ = q => b.querySelector(q), box = $('[data-box]');
  $('[data-prof]').append(canvasFor(profOf(p), 2, { crop: 'face' }));
  // used: 끝낸 문장에 쓴 시간, t0: 지금 문장의 첫 글자를 친 때 (읽는 동안에는 시간이 안 감)
  let i = 0, used = 0, t0 = 0, total = 0, right = 0, over = false;
  const secs = () => Math.min(TYPE_SEC, used + (t0 ? (performance.now() - t0) / 1000 : 0));
  const speed = () => { const t = secs(); return t < .5 ? 0 : Math.round((total + right) / t * 60); };
  const quit = () => { over = true; clearInterval(timer); };
  const end = () => { if (over) return; const v = speed(); quit(); done(v); };
  const show = () => { const v = speed(); $('[data-spd]').textContent = `${v}타`; $('[data-bar]').style.width = Math.min(100, v / 4) + '%'; $('[data-bar]').classList.toggle('on', v >= s.pass); $('[data-info]').textContent = `${i + 1} / ${LINES}문장 · ${Math.ceil(TYPE_SEC - secs())}초`; };
  // 문장마다 새 입력 칸으로 옮겨 감. 한글은 조합 중에 칸을 비우면 앞 글자가 따라올 수 있음
  const ask = () => {
    const text = lines[i], el = document.createElement('input'), old = box.firstChild; let last = '';
    Object.assign(el, { type: 'text', className: 'cls-in', autocomplete: 'off', spellcheck: false, placeholder: i ? '이어서 받아 적기' : '여기를 눌러 받아 적기' });
    el.setAttribute('autocorrect', 'off'); el.setAttribute('autocapitalize', 'off'); el.setAttribute('aria-label', '받아 적기');
    const mark = v => {
      let k = 0; while (k < v.length && v[k] === text[k]) k++;
      right = strokes(text.slice(0, k));
      // 마지막 글자는 아직 쓰는 중일 수 있어서 틀렸다고 하지 않음
      $('[data-line]').innerHTML = [...text].map((c, j) => `<span class="${j < k ? 'ok' : j < v.length - 1 ? 'no' : ''}">${esc(c)}</span>`).join('');
    };
    el.onpaste = el.ondrop = e => e.preventDefault();
    el.oninput = () => {
      if (over || lines[i] !== text) return;
      if (el.value.length - last.length > 8) { el.value = last; return ctx.toast('직접 써 주세요'); }
      last = el.value; if (!t0 && last) t0 = performance.now();
      mark(last);
      if (last.trimEnd() === text) {
        used = secs(); t0 = 0; total += strokes(text); right = 0;
        if (++i >= LINES) return end();
        ask();
      }
      show();
    };
    mark(''); box.append(el); el.focus(); if (old) old.remove();
  };
  const timer = setInterval(() => { if (!box.isConnected) return quit(); show(); if (secs() >= TYPE_SEC) end(); }, 200);
  $('[data-x]').onclick = () => { quit(); back(); };
  ask(); show();
}
