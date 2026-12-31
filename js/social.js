// 여럿이 함께 하는 것들: 과팅, 총학 선거, 축제 공연, 조별과제·MT, 친구 대전, 작품 소장 인증
import { scene } from './places.js';
import { normalize } from './avatar.js';
import { COLLEGES, dayN } from './study.js';
import { GAMES, GN, paintBoard, cellAt, wins } from './arcade.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dn = u => (u && (u.name || u.id)) || '?';
const won = n => (Number(n) || 0).toLocaleString();
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// 이름표(id)로 섞기: 모두에게 같은 순서로 보임
const seeded = (list, key) => list.map((x, i) => [hash(key + i), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const HOUR = 36e5, DAY = 24 * HOUR;
const left = ms => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m >= 2880 ? `${Math.floor(m / 1440)}일` : m >= 60 ? `${m / 60 | 0}시간 ${m % 60}분` : `${m}분`; };
const userOf = (ctx, id) => ctx.users().find(u => u.uid === id);
const nameOf = (ctx, id) => esc(dn(userOf(ctx, id)));
const got = (ctx, id) => !!ctx.profile().claim?.[id];
const admin = ctx => ctx.profile().role === 'admin';

/* ---------- 화면 틀 ---------- */
let offs = [], timer = 0;
const clean = () => { offs.forEach(f => f && f()); offs = []; clearInterval(timer); };
function page(ctx, title, back) {
  clean(); const b = ctx.openFull();
  b.innerHTML = `<div class="ghead"><span class="gtitle">${esc(title)}</span><button class="icon-btn" data-x aria-label="뒤로">✕</button></div><div class="soc"></div>`;
  b.querySelector('[data-x]').onclick = () => { clean(); back(); };
  return b.querySelector('.soc');
}
// 실시간으로 받아 그리기. 화면을 떠나면 끊음
function live(root, sub, cb) { const off = sub(d => { if (!root.isConnected) return off && off(); cb(d); }); offs.push(off); }
const typing = root => root.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
const click = (root, sel, fn) => root.querySelectorAll(sel).forEach(el => el.onclick = async () => { el.disabled = true; try { await fn(el); } catch (e) { ctxToast(e.message); } if (el.isConnected) el.disabled = false; });
let ctxToast = () => {};
const card = (html, cls = '') => `<section class="card-w ${cls}">${html}</section>`;
const btn = (attr, text, cls = 'primary') => `<button class="btn ${cls} wide" ${attr}>${text}</button>`;
// 보상은 한 번만: 받은 표시(claim)를 내 정보에 같이 저장
async function claim(ctx, id, { coins = 0, memo, inc = {}, set = {}, day = null }, msg) {
  if (got(ctx, id)) return false;
  if (!await ctx.act({ coins, memo, inc, set: { ...set, [`claim.${id}`]: 1 }, day })) return false;
  ctx.toast(msg); return true;
}

/* ---------- 과팅 ---------- */
const PICKS = [['산', '바다'], ['아침형', '저녁형'], ['민초 좋아', '민초 싫어'], ['부먹', '찍먹'], ['영화관', '집에서 보기'], ['계획 여행', '즉흥 여행'], ['강아지', '고양이'], ['전화', '문자'], ['비 오는 날', '눈 오는 날'], ['떡볶이', '치킨'], ['과묵한 사람', '말 많은 사람'], ['벼락치기', '미리미리'], ['놀이공원', '전시회'], ['여름', '겨울'], ['단짠', '맵단'], ['맨 앞자리', '맨 뒷자리'], ['콜라', '사이다'], ['노래방', '보드게임'], ['걸어서', '택시 타고'], ['커플템 좋아', '커플템 부담']];
const pairQ = id => seeded(PICKS, id).slice(0, 5);
function openDates(ctx, back) {
  ctxToast = ctx.toast; const me = ctx.me().uid, root = page(ctx, '과팅', back); let view = null, list = [];
  const paint = () => {
    if (typing(root)) return;
    const cur = view ? list.find(d => d.id === view) : list.find(d => !got(ctx, d.id));
    if (!cur) return intro();
    const other = cur.members.find(m => m !== me), full = cur.members.length === 2;
    if (!full) { root.innerHTML = card(`<h3>💌 짝을 기다리는 중</h3><p>누가 과팅에 나오면 바로 이어져요. 게임을 꺼도 괜찮아요.</p><p class="muted">내 한마디: “${esc(cur.who[me].msg)}”</p>${btn('data-no', '그만 기다리기', 'ghost')}`); click(root, '[data-no]', () => ctx.api.delOne('blind', cur.id)); return; }
    const w = cur.who[other], mine = cur.ans?.[me], theirs = cur.ans?.[other], qs = pairQ(cur.id);
    if (!mine) {
      const a = [];
      root.innerHTML = card(`<h3>💌 짝이 생겼어요!</h3><p><b>${esc(collegeName(w.major))}</b>의 누군가 · “${esc(w.msg)}”</p><p class="muted">다섯 가지를 고르면 얼마나 잘 맞는지 나와요. 둘 다 고르면 이름이 공개돼요.</p>`) + card(qs.map((q, i) => `<div class="vs" data-q="${i}"><button data-v="0">${q[0]}</button><i>VS</i><button data-v="1">${q[1]}</button></div>`).join('') + btn('data-ok disabled', '다 골랐어요'));
      root.querySelectorAll('.vs button').forEach(el => el.onclick = () => { const q = el.parentElement; a[+q.dataset.q] = +el.dataset.v; q.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); root.querySelector('[data-ok]').disabled = a.filter(v => v !== undefined).length < 5; });
      click(root, '[data-ok]', () => ctx.api.editOne('blind', cur.id, () => ({ [`ans.${me}`]: a }))); return;
    }
    if (!theirs) { root.innerHTML = card(`<h3>⏳ 상대가 고르는 중</h3><p><b>${esc(collegeName(w.major))}</b>의 누군가가 답을 고르면 결과가 나와요. 나중에 다시 들러도 돼요.</p>`); return; }
    const same = mine.filter((v, i) => v === theirs[i]).length, pay = 500 + same * 200;
    root.innerHTML = card(`<div class="heart">${same >= 4 ? '💘' : same >= 2 ? '💗' : '🤝'}</div><h3 class="mid">${esc(w.name)}님과 ${same * 20}%</h3><p class="mid">${['반대가 끌린다잖아요!', '알아 갈 게 많은 사이예요.', '은근히 통하는 데가 있어요.', '꽤 잘 맞는데요?', '거의 소울메이트예요!', '혹시 같은 사람이에요?'][same]}</p>`)
      + card(qs.map((q, i) => `<div class="cmp"><span class="${mine[i] === theirs[i] ? 'ok' : ''}">나 <b>${q[mine[i]]}</b></span><span>${esc(w.name)} <b>${q[theirs[i]]}</b></span></div>`).join(''))
      + (got(ctx, cur.id) ? btn('data-back', '과팅 첫 화면으로', 'ghost') : btn('data-get', `보상 받기 +${won(pay)}코인 · 인맥 +${1 + (same >> 1)}`)) + btn('data-dm', `${esc(w.name)}님에게 채팅하기`, 'ghost');
    click(root, '[data-get]', async () => { view = cur.id; if (await claim(ctx, cur.id, { coins: pay, memo: '과팅', inc: { 'stat.net': 1 + (same >> 1), 'cnt.date': 1 } }, `과팅 완료! +${won(pay)}코인`)) paint(); });
    click(root, '[data-back]', () => { view = null; paint(); });
    click(root, '[data-dm]', () => { clean(); ctx.chatWith(other); });
  };
  const intro = () => {
    const past = list.filter(d => got(ctx, d.id)), did = dayN(ctx.profile(), 'date') >= 3;
    root.innerHTML = card(`<h3>💌 오늘의 과팅</h3><p>한마디를 적고 나가면 다른 과 친구와 짝을 지어 드려요. 다른 과가 없으면 같은 과 친구와 만나요.</p><form class="form"><input class="input" maxlength="40" placeholder="나를 소개하는 한마디" aria-label="한마디"><button class="btn primary" ${did ? 'disabled' : ''}>${did ? '오늘은 세 번 다 나갔어요' : '과팅 나가기 ⚡1'}</button></form>`)
      + (past.length ? card(`<h3>지난 과팅</h3>${past.map(d => `<button class="lk" data-d="${d.id}">${esc(d.who[d.members.find(m => m !== me)].name)}님 <small>${d.ans[me].filter((v, i) => v === d.ans[d.members.find(m => m !== me)][i]).length * 20}%</small></button>`).join('')}`) : '');
    root.querySelectorAll('[data-d]').forEach(el => el.onclick = () => { view = el.dataset.d; paint(); });
    root.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const msg = root.querySelector('input').value.trim(), p = ctx.profile(), b = root.querySelector('form .btn'); if (msg.length < 2) return ctx.toast('한마디를 적어 주세요');
      b.disabled = true; document.activeElement?.blur(); view = null;
      if (!await ctx.act({ ap: -1, day: 'date' })) { b.disabled = false; return; }
      try { await match({ name: dn(p), major: p.major || '', msg }); } catch (x) { ctx.toast(x.message); b.disabled = false; }
    };
  };
  // 기다리는 사람이 있으면 들어가고, 없으면 내가 기다림
  async function match(who) {
    const open = await new Promise(r => { let off, done = false; off = ctx.api.onCol('blind', { eq: { open: true } }, l => { if (done) return; done = true; r(l); setTimeout(() => off && off(), 0); }); });
    const met = new Set(list.flatMap(d => d.members)), rank = d => { const o = d.who[d.members[0]]; return (o.major === who.major ? 2 : 0) + (met.has(d.members[0]) ? 1 : 0); };
    for (const d of open.filter(d => d.members[0] !== me).sort((a, b) => rank(a) - rank(b) || a.at - b.at))
      if (await ctx.api.editOne('blind', d.id, x => x.members.length === 1 ? { members: [x.members[0], me], open: false, [`who.${me}`]: who } : null)) return;
    await ctx.api.addOne('blind', { members: [me], open: true, who: { [me]: who }, ans: {}, at: Date.now() });
  }
  root.innerHTML = '<p class="muted-w">불러오는 중…</p>';
  live(root, cb => ctx.api.onCol('blind', { mine: true }, cb), l => { list = l; paint(); });
}
const collegeName = id => COLLEGES.find(c => c.id === id)?.name || '전공 미정 학과';

/* ---------- 총학 선거 ---------- */
export const phaseOf = (e, t = Date.now()) => !e ? 'none' : t < e.reg ? 'reg' : t < e.end ? 'vote' : 'done';
export function president(ctx) {
  const s = ctx.settings(), id = phaseOf(s.election) === 'done' ? s.election.id : s.lastElection;
  return id ? ctx.users().find(u => u.pres === id) || null : null;
}
export function openElection(ctx, back) {
  ctxToast = ctx.toast; const me = ctx.me().uid, root = page(ctx, '총학생회 선거', back); let cands = [], votes = null, my = null, shown = '', subbed = '';
  const paint = () => {
    if (typing(root)) return;
    const e = ctx.settings().election, ph = phaseOf(e), pres = president(ctx); shown = ph + e?.id;
    if (e && subbed !== e.id) { subbed = e.id; cands = []; votes = null; my = null; live(root, cb => ctx.api.onCol('cands', { eq: { eid: e.id } }, cb), l => { cands = l.sort((a, b) => a.at - b.at); paint(); }); ctx.api.getOne('votes', `${e.id}_${me}`).then(v => { my = v; if (root.isConnected) paint(); }).catch(() => {}); }
    if (ph === 'done' && !votes) { votes = []; live(root, cb => ctx.api.onCol('votes', { eq: { eid: e.id } }, cb), l => { votes = l; paint(); }); }
    const mine = cands.find(c => c.uid === me), row = (c, extra = '') => `<div class="cand"><b>${esc(c.name)}</b><p>“${esc(c.text)}”</p>${extra}</div>`;
    let h = pres ? card(`<h3>👑 지금 총학생회장</h3><p><b>${esc(dn(pres))}</b>님이에요.</p>`) : '';
    if (ph === 'none') h += card('<h3>🗳️ 아직 선거철이 아니에요</h3><p>관리자가 선거를 열면 후보로 나가거나 투표할 수 있어요.</p>');
    if (ph === 'reg') h += card(`<h3>📣 후보 등록 중</h3><p class="muted">${left(e.reg - Date.now())} 뒤에 투표가 시작돼요.</p><form class="form"><input class="input" maxlength="100" placeholder="공약 한 줄" aria-label="공약" value="${esc(mine?.text || '')}"><button class="btn primary">${mine ? '공약 고치기' : '후보로 나가기'}</button></form>${mine ? btn('data-quit', '후보에서 내려오기', 'ghost') : ''}`) + card(`<h3>후보 ${cands.length}명</h3>${cands.map(c => row(c)).join('') || '<p class="muted">첫 후보가 되어 보세요!</p>'}`);
    if (ph === 'vote') h += card(`<h3>🗳️ 투표 중</h3><p class="muted">${left(e.end - Date.now())} 뒤에 끝나요. 표는 고칠 수 없고, 끝날 때까지 아무도 결과를 못 봐요.</p>${cands.map(c => row(c, my ? (my.to === c.uid ? '<em>내가 뽑은 후보</em>' : '') : `<button class="btn primary small" data-v="${esc(c.uid)}">뽑기</button>`)).join('') || '<p>나온 후보가 없어요.</p>'}`);
    if (ph === 'done') {
      const n = id => votes.filter(v => v.to === id).length, rank = [...cands].sort((a, b) => n(b.uid) - n(a.uid) || a.at - b.at), win = votes.length ? rank[0] : null;
      h += card(`<h3>${win ? `🎉 ${esc(win.name)}님 당선!` : '선거가 끝났어요'}</h3>${rank.map(c => `<div class="tally"><span>${esc(c.name)}</span><i><u style="width:${votes.length ? n(c.uid) / votes.length * 100 : 0}%"></u></i><b>${n(c.uid)}표</b></div>`).join('') || '<p>나온 후보가 없었어요.</p>'}<p class="muted">모두 ${votes.length}명이 투표했어요. 표가 같으면 먼저 등록한 후보가 이겨요.</p>${win?.uid === me && !got(ctx, 'e' + e.id) ? btn('data-win', '총학생회장 되기 👑 +5,000코인') : ''}`);
    }
    if (admin(ctx)) h += card(`<h3>관리자</h3>${ph === 'none' || ph === 'done' ? `<p class="muted">후보 등록과 투표가 같은 기간씩 이어져요.</p><div class="row3">${[1, 2, 3].map(d => `<button class="btn ghost small" data-open="${d}">${d}일+${d}일</button>`).join('')}</div>` : btn('data-next', ph === 'reg' ? '등록 마감하고 투표 시작' : '투표 지금 마감', 'ghost')}`);
    root.innerHTML = h;
    const f = root.querySelector('form');
    if (f) f.onsubmit = async ev => { ev.preventDefault(); const text = f.querySelector('input').value.trim(); if (text.length < 2) return ctx.toast('공약을 적어 주세요'); document.activeElement?.blur(); try { await ctx.api.addOne('cands', { eid: e.id, uid: me, name: dn(ctx.profile()), text, at: mine?.at || Date.now() }, `${e.id}_${me}`); ctx.toast('후보로 등록했어요'); } catch (x) { ctx.toast(x.message); } };
    click(root, '[data-quit]', () => ctx.api.delOne('cands', `${e.id}_${me}`));
    click(root, '[data-v]', async el => {
      if (!el.dataset.sure) { root.querySelectorAll('[data-sure]').forEach(x => { delete x.dataset.sure; x.textContent = '뽑기'; }); el.dataset.sure = 1; el.textContent = '한 번 더 누르면 투표'; return; }
      const v = { eid: e.id, uid: me, to: el.dataset.v, at: Date.now() }; await ctx.api.addOne('votes', v, `${e.id}_${me}`); my = v;
      await claim(ctx, 'v' + e.id, { coins: 500, memo: '총학 선거 투표', inc: { 'cnt.vote': 1 } }, '투표했어요! +500코인'); paint();
    });
    click(root, '[data-win]', async () => { if (await claim(ctx, 'e' + e.id, { coins: 5000, memo: '총학생회장 당선', set: { pres: e.id } }, '총학생회장이 됐어요! 이름 앞에 👑가 붙어요')) paint(); });
    click(root, '[data-open]', async el => { const t = Date.now(), d = +el.dataset.open * DAY; await ctx.api.setSettings({ ...(ph === 'done' ? { lastElection: e.id } : {}), election: { id: t.toString(36), reg: t + d, end: t + 2 * d } }); ctx.toast('선거를 열었어요'); });
    click(root, '[data-next]', async el => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = '한 번 더 누르면 바뀌어요'; return; } const t = Date.now(); await ctx.api.setSettings({ election: ph === 'reg' ? { id: e.id, reg: t, end: t + e.end - e.reg } : { id: e.id, reg: e.reg, end: t } }); });
  };
  paint(); live(root, cb => ctx.api.onSettings(cb), () => setTimeout(() => root.isConnected && paint(), 0));
  timer = setInterval(() => { if (!root.isConnected) return clearInterval(timer); const e = ctx.settings().election; if (phaseOf(e) + e?.id !== shown) paint(); }, 5000);
}

/* ---------- 축제 공연 ---------- */
const SONGS = [['청춘의 캠퍼스', 112], ['시험 끝난 날', 126], ['한대 응원가', 138]];
export function openStage(ctx, back) {
  ctxToast = ctx.toast; const me = ctx.me().uid, root = page(ctx, '축제 무대', back); let shows = [], subbed = '';
  const total = s => s.score + s.cheers.length * 50;
  const paint = () => {
    const f = ctx.settings().festival, on = f && Date.now() < f.end;
    if (f && subbed !== f.id) { subbed = f.id; live(root, cb => ctx.api.onCol('shows', { eq: { fid: f.id } }, cb), l => { shows = l; paint(); }); }
    const mine = shows.find(s => s.uid === me), rank = [...shows].sort((a, b) => total(b) - total(a) || a.at - b.at), top = rank[0];
    root.innerHTML = (on ? card(`<h3>🎪 축제 중!</h3><p class="muted">${left(f.end - Date.now())} 남았어요. 박자에 맞춰 누르면 무대 점수가 올라가요. 응원 하나에 50점이 더해져요.</p>${mine ? `<p>내 최고 무대 <b>${won(mine.score)}점</b> · 응원 ${mine.cheers.length}개</p>` : ''}<div class="row3">${SONGS.map((s, i) => `<button class="btn ghost small" data-s="${i}">${s[0]}</button>`).join('')}</div><p class="muted">노래를 고르면 바로 시작해요 · 행동력 1</p>`)
      : card(`<h3>🎪 ${f ? '축제가 끝났어요' : '아직 축제가 아니에요'}</h3><p>${f ? (top ? `1등 무대는 <b>${esc(top.name)}</b>님이에요!` : '무대에 선 사람이 없었어요.') : '관리자가 축제를 열면 무대에 설 수 있어요.'}</p>${f && top?.uid === me && !got(ctx, 'f' + f.id) ? btn('data-win', '1등 상금 받기 +5,000코인') : ''}`))
      + (shows.length ? card(`<h3>무대 순위</h3>${rank.map((s, i) => `<button class="lk" data-w="${esc(s.uid)}"><b>${i + 1}</b> ${esc(s.name)} <small>${esc(s.song)}</small><em>${won(total(s))}점</em></button>`).join('')}<p class="muted">이름을 누르면 무대를 보고 응원할 수 있어요.</p>`) : '')
      + (admin(ctx) ? card(`<h3>관리자</h3>${on ? btn('data-end', '축제 지금 끝내기', 'ghost') : `<div class="row3">${[1, 3, 7].map(d => `<button class="btn ghost small" data-open="${d}">${d}일 열기</button>`).join('')}</div>`}`) : '');
    click(root, '[data-s]', async el => { if (await ctx.act({ ap: -1 })) rhythm(ctx, SONGS[+el.dataset.s], back, f); });
    click(root, '[data-w]', el => { const s = shows.find(x => x.uid === el.dataset.w); clean(); watch(ctx, s, on, () => openStage(ctx, back)); });
    click(root, '[data-win]', async () => { if (await claim(ctx, 'f' + f.id, { coins: 5000, memo: '축제 1등' }, '축제 1등! +5,000코인')) paint(); });
    click(root, '[data-open]', async el => { const t = Date.now(); await ctx.api.setSettings({ festival: { id: t.toString(36), end: t + el.dataset.open * DAY } }); ctx.toast('축제를 열었어요'); });
    click(root, '[data-end]', async el => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = '한 번 더 누르면 끝나요'; return; } await ctx.api.setSettings({ festival: { id: f.id, end: Date.now() } }); });
  };
  paint(); live(root, cb => ctx.api.onSettings(cb), () => setTimeout(() => root.isConnected && paint(), 0));
}
// 내려오는 표시를 박자에 맞춰 누르기 (24초)
function rhythm(ctx, [song, bpm], back, fest) {
  const root = page(ctx, song, () => { over = true; cancelAnimationFrame(raf); openStage(ctx, back); }), beat = 60 / bpm, FALL = 1.5, LEN = 24;
  root.innerHTML = '<div class="qnum" id="rhI">준비…</div><canvas class="rh"></canvas><div class="rh-b"><button data-l="0" aria-label="왼쪽"></button><button data-l="1" aria-label="가운데"></button><button data-l="2" aria-label="오른쪽"></button></div>';
  const notes = []; let last = -1;
  for (let t = 2; t < LEN - 1; t += Math.random() < .28 ? beat / 2 : beat) { let l; do { l = Math.random() * 3 | 0; } while (l === last && Math.random() < .7); last = l; notes.push({ t, l, s: -1 }); }
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1);
  cv.width = W * d; cv.height = H * d; g.scale(d, d);
  let over = false, raf = 0, combo = 0, pts = 0, say = '', sayT = 0; const t0 = performance.now(), COL = ['#ff7aa8', '#ffd166', '#7ab8ff'], now = () => (performance.now() - t0) / 1000;
  let ac = null; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
  const beep = (f, v = .08) => { if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; a.gain.setValueAtTime(v, ac.currentTime); a.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .18); o.connect(a).connect(ac.destination); o.start(); o.stop(ac.currentTime + .2); };
  const hit = l => { if (over) return; const t = now(), n = notes.find(n => n.l === l && n.s < 0 && Math.abs(n.t - t) < .24); if (!n) { combo = 0; return; } const e = Math.abs(n.t - t); n.s = e < .09 ? 1 : .6; pts += n.s; combo++; say = e < .09 ? 'PERFECT' : 'GOOD'; sayT = t; beep([392, 494, 587][l]); };
  root.querySelectorAll('[data-l]').forEach(el => el.onpointerdown = () => { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 90); hit(+el.dataset.l); });
  const loop = () => {
    if (over || !cv.isConnected) { over = true; ac?.close?.(); return; }
    const t = now(), line = H - 26; g.fillStyle = '#1b1530'; g.fillRect(0, 0, W, H);
    for (let l = 0; l < 3; l++) { g.fillStyle = l % 2 ? '#241c40' : '#211a3a'; g.fillRect(l * W / 3, 0, W / 3, H); }
    g.fillStyle = '#ffffff55'; g.fillRect(0, line - 2, W, 4);
    for (const n of notes) { if (n.s >= 0) continue; if (t - n.t > .24) { n.s = 0; combo = 0; say = 'MISS'; sayT = t; continue; } const y = (1 - (n.t - t) / FALL) * line; if (y < -20) continue; g.fillStyle = COL[n.l]; g.beginPath(); g.roundRect(n.l * W / 3 + 8, y - 11, W / 3 - 16, 22, 11); g.fill(); }
    g.textAlign = 'center'; g.fillStyle = '#fff';
    if (t < 2) { g.font = '800 40px Pretendard Variable, sans-serif'; g.fillText(t < 1 ? '준비' : '시작!', W / 2, H / 2); }
    else if (t - sayT < .4) { g.font = '800 22px Pretendard Variable, sans-serif'; g.fillText(say, W / 2, H * .42); if (combo > 2) g.fillText(`${combo} 콤보`, W / 2, H * .42 + 28); }
    $('#rhI').textContent = `${Math.round(pts / notes.length * 1000)}점 · ${Math.max(0, Math.ceil(LEN - t))}초`;
    if (t >= LEN) { over = true; ac?.close?.(); done(); return; }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  async function done() {
    const score = Math.round(pts / notes.length * 1000), id = `${fest.id}_${ctx.me().uid}`, pay = dayN(ctx.profile(), 'stage') < 3 ? Math.round(score / 10) * 10 : 0; let best = true;
    try {
      const old = await ctx.api.getOne('shows', id);
      if (!old) await ctx.api.addOne('shows', { fid: fest.id, uid: ctx.me().uid, name: dn(ctx.profile()), song, score, cheers: [], at: Date.now() }, id);
      else if (score > old.score) await ctx.api.editOne('shows', id, () => ({ score, song })); else best = false;
    } catch (e) { ctx.toast(e.message); }
    await ctx.act({ coins: pay, memo: '축제 공연', inc: { 'cnt.stage': 1 }, day: 'stage' });
    const b = page(ctx, '무대가 끝났어요', () => openStage(ctx, back));
    b.innerHTML = `<div class="result"><div class="big">${won(score)}점</div><p>${score >= 850 ? '앙코르가 쏟아져요!' : score >= 550 ? '관객들이 같이 뛰었어요!' : '떨렸지만 끝까지 해냈어요.'}</p><p><b>${pay ? `+${won(pay)}코인` : '오늘 받을 코인은 다 받았어요'}</b>${best ? '' : ' · 순위에는 예전 최고 점수가 남아요'}</p><button class="btn gold" data-ok>무대 순위 보기</button></div>`;
    b.querySelector('[data-ok]').onclick = () => openStage(ctx, back);
  }
}
function watch(ctx, s, on, back) {
  const u = userOf(ctx, s.uid), me = ctx.me().uid; let t = 0;
  const star = { av: normalize(u?.avatar), x: 50, y: 62, label: s.name, sc: 1.9, frame: 0 };
  const crowd = [12, 30, 50, 70, 88].map((x, i) => ({ av: normalize(ctx.users()[i % Math.max(1, ctx.users().length)]?.avatar), x, y: 92 + i % 2 * 3, sc: 1, frame: 0 }));
  scene(ctx, {
    title: s.name, sub: `${s.song} · ${won(s.score)}점`, back,
    paint(g, W, H, time) {
      g.fillStyle = '#1b1530'; g.fillRect(0, 0, W, H);
      ['#ff7aa8', '#ffd166', '#7ab8ff'].forEach((c, i) => { const x = W * (.2 + i * .3), a = Math.sin(time * 2 + i * 2) * W * .18; g.globalAlpha = .28; g.fillStyle = c; g.beginPath(); g.moveTo(x, H * .12); g.lineTo(W / 2 + a - 60, H * .64); g.lineTo(W / 2 + a + 60, H * .64); g.fill(); });
      g.globalAlpha = 1; g.fillStyle = '#5b3f8c'; g.fillRect(W * .08, H * .6, W * .84, H * .1); g.fillStyle = '#7a58b5'; g.fillRect(W * .08, H * .6, W * .84, 6);
      g.fillStyle = '#120e22'; g.fillRect(0, H * .74, W, H);
    },
    tick(dt) { t += dt; const k = t * 7 | 0; star.frame = k % 2; star.x = 50 + Math.sin(t * 1.6) * 16; star.y = 62 - Math.abs(Math.sin(t * 7)) * 1.4; star.flip = Math.cos(t * 1.6) < 0; crowd.forEach((c, i) => { c.y = 92 + i % 2 * 3 - Math.abs(Math.sin(t * 5 + i)) * 1.2; }); },
    actors: [star, ...crowd],
    spots: on && s.uid !== me && !s.cheers.includes(me) ? [{ label: '응원하기 📣', x: 25, y: 74, w: 50, h: 10, keep: true, go: async () => { const el = $('.scene-spot'); el.remove(); try { await ctx.api.editOne('shows', s.id, d => d.cheers.includes(me) ? null : { cheers: [...d.cheers, me] }); ctx.toast('응원했어요! +50점'); } catch (e) { ctx.toast(e.message); } } }] : [],
  });
}

/* ---------- 캠퍼스 이야기: 조별과제·MT ---------- */
// 단과대마다 정해 둔 과제 이름과 선택지 [상황, [[고르는 말, 점수 0~3] …]]
const TEAM = {
  pe: { name: '대회', titles: ['단과대 연합 체육대회 우승하기', '새벽 6시 마라톤 완주하기', '피구 결승전 작전 짜기'], ev: [['연습 날 비가 와요.', [['체육관을 빌린다', 3], ['비 맞으며 연습한다', 1], ['오늘은 쉰다', 0]]], ['에이스가 발목을 삐었어요.', [['역할을 다시 나눈다', 3], ['참고 뛰라고 한다', 0], ['내가 두 명 몫을 한다', 2]]], ['마지막 1분, 한 점 뒤지고 있어요.', [['준비한 작전을 쓴다', 3], ['무조건 앞으로 달린다', 1], ['응원단을 바라본다', 1]]]] },
  art: { name: '작품', titles: ['버려진 물건으로 만든 캠퍼스', '우리 과 사람들의 초상화 벽', '밤에만 보이는 그림'], ev: [['재료비가 모자라요.', [['재활용품을 모은다', 3], ['다 같이 조금씩 낸다', 2], ['크기를 반으로 줄인다', 1]]], ['색을 두고 의견이 갈려요.', [['작은 시안을 둘 다 만들어 본다', 3], ['가위바위보로 정한다', 1], ['목소리 큰 사람을 따른다', 0]]], ['전시 전날 작품이 쓰러졌어요.', [['금 간 자국도 작품으로 살린다', 3], ['밤새 다시 만든다', 2], ['조용히 천으로 덮는다', 0]]]] },
  eng: { name: '캡스톤 디자인', titles: ['자동으로 줄 서 주는 학식 로봇', '졸음을 깨워 주는 의자', '잃어버린 우산 찾기 앱'], ev: [['시제품에서 연기가 나요.', [['전원부터 뽑고 원인을 찾는다', 3], ['부채질한다', 0], ['교수님을 부른다', 2]]], ['코드가 내 컴퓨터에서만 돌아가요.', [['환경을 똑같이 맞춘다', 3], ['내 컴퓨터를 들고 간다', 1], ['화면을 녹화해 둔다', 2]]], ['발표 10분 전 기능 하나가 안 돼요.', [['되는 기능을 중심으로 보여 준다', 3], ['지금 고쳐 본다', 1], ['원래 없던 기능인 척한다', 0]]]] },
  hum: { name: '조별과제', titles: ['우리 학교 괴담은 어디서 왔을까', '요즘 말투 사전 만들기', '한국대 사람들의 하루 인터뷰'], ev: [['한 명이 답장을 안 해요.', [['할 일을 작게 나눠 부탁한다', 3], ['이름을 뺀다고 한다', 1], ['내가 대신 한다', 1]]], ['자료가 서로 달라요.', [['원래 자료를 찾아 확인한다', 3], ['많이 나온 쪽을 고른다', 1], ['둘 다 뺀다', 0]]], ['발표 시간이 5분 줄었어요.', [['핵심 하나만 남긴다', 3], ['두 배로 빨리 말한다', 0], ['뒷부분은 자료로 나눠 준다', 2]]]] },
  mus: { name: '공연', titles: ['도서관 앞 게릴라 콘서트', '한 곡을 다섯 장르로', '캠퍼스 소리로 만든 노래'], ev: [['합주 박자가 자꾸 어긋나요.', [['느리게 처음부터 맞춘다', 3], ['드럼 소리를 키운다', 1], ['느낌대로 간다', 0]]], ['마이크 하나가 고장 났어요.', [['자리를 바꿔 둘이 같이 쓴다', 3], ['크게 부른다', 1], ['연주곡으로 바꾼다', 2]]], ['앙코르가 나왔는데 준비한 곡이 없어요.', [['첫 곡을 다르게 편곡해 부른다', 3], ['인사하고 내려온다', 1], ['관객과 함께 교가를 부른다', 2]]]] },
};
const TEAM_H = 24, MT_H = 24;
const startOf = (g, t = Date.now()) => g.start || (g.members.length > 1 && t >= g.until ? g.until : 0);
const dead = (g, t = Date.now()) => !startOf(g, t) && t >= g.until; // 사람이 안 모여 없어진 모임
const teamDone = (g, t = Date.now()) => { const s = startOf(g, t), n = g.members.filter(m => g.part?.[m]).length; return !!s && (n === g.members.length || t > s + TEAM_H * HOUR); };
const gradeOf = g => { const p = Object.values(g.part || {}); if (!p.length) return ['F', 0]; const r = p.reduce((s, x) => s + x.score, 0) / p.length / 9; return r >= .85 ? ['A+', 3000] : r >= .7 ? ['A0', 2500] : r >= .55 ? ['B+', 2000] : r >= .4 ? ['B0', 1500] : ['C+', 1000]; };
export function openStories(ctx, back) {
  ctxToast = ctx.toast; const me = ctx.me().uid, root = page(ctx, '캠퍼스 이야기', back); let all = [], mine = [];
  const again = () => openStories(ctx, back);
  const busy = kind => mine.some(g => g.kind === kind && !dead(g) && !got(ctx, g.id) && (kind === 'team' || !startOf(g) || Date.now() < startOf(g) + MT_H * HOUR));
  const label = g => g.kind === 'mt' ? '🏕️ MT' : `📎 ${TEAM[g.major].name}`;
  const paint = () => {
    if (typing(root)) return; const t = Date.now();
    const act = mine.filter(g => !dead(g) && !(g.kind === 'mt' && startOf(g) && t > startOf(g) + MT_H * HOUR) && !(g.kind === 'team' && got(ctx, g.id)));
    const open = all.filter(g => !startOf(g) && !dead(g) && !g.members.includes(me) && g.members.length < g.max), past = mine.filter(g => g.kind === 'team' && got(ctx, g.id));
    root.innerHTML = (act.length ? card(`<h3>내 모임</h3>${act.map(g => `<button class="lk" data-in="${g.id}">${label(g)} ${esc(g.title)}<em>${startOf(g) ? (g.kind === 'mt' ? '들어가기' : teamDone(g) ? '최종본 보기' : g.part?.[me] ? '조원 기다리는 중' : '내 차례') : `${g.members.length}/${g.max}명 모집 중`}</em></button>`).join('')}`) : '')
      + card(`<h3>모집 중인 모임</h3>${open.map(g => `<div class="cand"><b>${label(g)}</b><p>${esc(g.title)}</p><small>${nameOf(ctx, g.host)} · ${g.members.length}/${g.max}명 · ${left(g.until - t)} 남음</small><button class="btn primary small" data-join="${g.id}">들어가기</button></div>`).join('') || '<p class="muted">지금은 모집 중인 모임이 없어요. 직접 만들어 보세요.</p>'}`)
      + card(`<h3>모임 만들기</h3><div class="row3 two"><button class="btn ghost" data-new="team">📎 조별과제</button><button class="btn ghost" data-new="mt">🏕️ MT</button></div><p class="muted">조별과제는 2~5명이 선택지를 고르고 최종본을 만들어요. MT는 2~10명만 들어가는 광장에서 놀아요.</p>`)
      + (past.length ? card(`<h3>지난 최종본</h3>${past.map(g => `<button class="lk" data-in="${g.id}">${esc(g.title)}<em>${gradeOf(g)[0]}</em></button>`).join('')}`) : '');
    click(root, '[data-in]', el => enter(ctx, el.dataset.in, again));
    click(root, '[data-new]', el => busy(el.dataset.new) ? ctx.toast('지금 하는 모임을 먼저 끝내 주세요') : create(ctx, el.dataset.new, again));
    click(root, '[data-join]', async el => {
      const g = all.find(g => g.id === el.dataset.join); if (busy(g.kind)) return ctx.toast('지금 하는 모임을 먼저 끝내 주세요');
      const ok = await ctx.api.editOne('groups', g.id, x => startOf(x) || dead(x) || x.members.length >= x.max || x.members.includes(me) ? null : { members: [...x.members, me] });
      if (ok) enter(ctx, g.id, again); else ctx.toast('방금 마감됐어요');
    });
  };
  live(root, cb => ctx.api.onCol('groups', { mine: true }, cb), l => { mine = l; paint(); });
  live(root, cb => ctx.api.onCol('groups', {}, cb), l => { all = l; paint(); });
}
function create(ctx, kind, back) {
  const root = page(ctx, kind === 'mt' ? 'MT 만들기' : '조별과제 만들기', back), me = ctx.me().uid; let major = ctx.profile().major || 'hum';
  const paint = () => {
    const opt = (l, sel) => l.map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('');
    root.innerHTML = card(`<form class="form">${kind === 'mt' ? '<label>이름<input class="input" name="title" maxlength="24" placeholder="예: 가평 1박 2일" required></label>' : `<label>종류<select class="input" name="major">${opt(COLLEGES.map(c => [c.id, `${c.name} ${TEAM[c.id].name}`]), major)}</select></label><label>제목<select class="input" name="title">${opt(TEAM[major].titles.map(t => [t, t]))}</select></label>`}
      <label>최대 인원<select class="input" name="max">${opt((kind === 'mt' ? [4, 6, 8, 10] : [2, 3, 4, 5]).map(n => [n, `${n}명`]))}</select></label><label>모집 시간<select class="input" name="h">${opt([[1, '1시간'], [6, '6시간'], [24, '하루']])}</select></label>
      <p class="muted">두 명 이상 모이면 시간이 끝날 때 저절로 시작해요. 만든 사람은 먼저 시작할 수도 있어요.</p><button class="btn primary">모집 시작</button></form>`);
    const f = root.querySelector('form'); if (f.major) f.major.onchange = () => { major = f.major.value; paint(); };
    f.onsubmit = async e => { e.preventDefault(); const title = f.title.value.trim(), b = f.querySelector('.btn'); if (!title) return; b.disabled = true; document.activeElement?.blur(); try { const t = Date.now(), id = await ctx.api.addOne('groups', { kind, major: kind === 'mt' ? '' : major, title, max: +f.max.value, host: me, members: [me], until: t + f.h.value * HOUR, start: 0, part: {}, played: {}, round: null, at: t }); enter(ctx, id, back); } catch (x) { ctx.toast(x.message); b.disabled = false; } };
  };
  paint();
}
function enter(ctx, id, back) {
  const me = ctx.me().uid, root = page(ctx, '모임', back); let g = null, step = 0, score = 0, playing = false;
  const paint = () => {
    if (!g) { root.innerHTML = card('<p>없어진 모임이에요.</p>'); return; }
    if (typing(root)) return; const s = startOf(g), names = g.members.map(m => nameOf(ctx, m)).join(', ');
    root.parentElement.querySelector('.gtitle').textContent = g.title;
    if (!s) {
      root.innerHTML = card(`<h3>${dead(g) ? '사람이 모이지 않았어요' : `모집 중 ${g.members.length}/${g.max}명`}</h3><p>${names}</p>${dead(g) ? '' : `<p class="muted">${left(g.until - Date.now())} 남았어요.</p>`}${g.host === me && !dead(g) ? btn(`data-go ${g.members.length < 2 ? 'disabled' : ''}`, g.members.length < 2 ? '두 명부터 시작할 수 있어요' : '지금 시작하기') + btn('data-del', '모집 취소', 'ghost') : dead(g) ? '' : '<p class="muted">만든 사람이 시작하거나 모집 시간이 끝나면 시작해요.</p>'}`);
      click(root, '[data-go]', () => ctx.api.editOne('groups', id, x => x.start ? null : { start: Date.now() }));
      click(root, '[data-del]', async () => { await ctx.api.delOne('groups', id); clean(); back(); }); return;
    }
    if (g.kind === 'mt') { clean(); return plaza(ctx, g, back); }
    if (teamDone(g)) return final(); if (g.part?.[me]) { root.innerHTML = card(`<h3>⏳ 조원을 기다리는 중</h3>${g.members.map(m => `<div class="cmp"><span>${nameOf(ctx, m)}</span><b>${g.part[m] ? '냈어요' : '아직'}</b></div>`).join('')}<p class="muted">시작하고 하루가 지나면 안 낸 사람은 빼고 최종본이 나와요.</p>`); return; }
    if (!playing) { playing = true; event(); }
  };
  // 선택지 세 번 → 한 줄 쓰기
  const event = () => {
    const [q, opts] = TEAM[g.major].ev[step], o = seeded(opts, g.id + me + step);
    root.innerHTML = card(`<small class="muted">${TEAM[g.major].name} · ${step + 1}/3</small><h3>${q}</h3><p>어떻게 할까요?</p>${o.map((x, i) => btn(`data-o="${i}"`, x[0], 'ghost')).join('')}`);
    click(root, '[data-o]', el => { score += o[+el.dataset.o][1]; ctx.toast(['음… 조용해졌어요', '그럭저럭 넘어갔어요', '꽤 괜찮았어요!', '다들 박수를 쳤어요!'][o[+el.dataset.o][1]]); step++; step < 3 ? event() : write(); });
  };
  const write = () => {
    root.innerHTML = card(`<h3>최종본에 넣을 내 몫</h3><p>“${esc(g.title)}”에서 내가 맡은 부분을 한두 줄로 적어 주세요. 조원들의 글과 합쳐서 최종본이 돼요.</p><form class="form"><textarea maxlength="150" aria-label="내 몫" placeholder="10자 넘게 적어 주세요"></textarea><button class="btn primary">내기</button></form>`);
    root.querySelector('form').onsubmit = async e => { e.preventDefault(); const text = root.querySelector('textarea').value.trim(); if (text.length < 10) return ctx.toast('10자 넘게 적어 주세요'); document.activeElement?.blur(); try { await ctx.api.editOne('groups', id, () => ({ [`part.${me}`]: { score, text } })); } catch (x) { ctx.toast(x.message); } };
  };
  const final = () => {
    const [gr, pay] = gradeOf(g), did = g.part?.[me];
    root.innerHTML = card(`<div class="paper"><small>${TEAM[g.major].name} 최종본</small><h3>${esc(g.title)}</h3>${g.members.filter(m => g.part?.[m]).map(m => `<p>${esc(g.part[m].text)}<small>${nameOf(ctx, m)}</small></p>`).join('') || '<p>아무도 내지 않았어요…</p>'}<b class="stamp">${gr}</b></div>${g.members.some(m => !g.part?.[m]) ? `<p class="muted">안 낸 사람: ${g.members.filter(m => !g.part?.[m]).map(m => nameOf(ctx, m)).join(', ')}</p>` : ''}`)
      + (got(ctx, g.id) ? '' : did ? btn('data-get', `보상 받기 +${won(pay)}코인 · 인맥 +2 · 지식 +1`) : btn('data-skip', '다음에는 꼭 낼게요', 'ghost'));
    click(root, '[data-get]', async () => { if (await claim(ctx, g.id, { coins: pay, memo: '조별과제', inc: { 'stat.net': 2, 'stat.know': 1, 'cnt.team': 1 } }, `${gr}! +${won(pay)}코인`)) final(); });
    click(root, '[data-skip]', async () => { await claim(ctx, g.id, {}, '이번 모임을 정리했어요'); clean(); back(); });
  };
  root.innerHTML = '<p class="muted-w">불러오는 중…</p>';
  live(root, cb => ctx.api.onCol('groups', { mine: true }, cb), l => { g = l.find(x => x.id === id) || null; if (!playing || !g || teamDone(g) || g.part?.[me]) paint(); });
}
// MT 광장: 모인 사람만 들어옴. 채팅 + 같이 하는 게임
const BAL = [['평생 여름', '평생 겨울'], ['과제 3개', '시험 1개'], ['투명 인간', '순간 이동'], ['라면만 먹기', '밥만 먹기'], ['10년 전으로', '10년 뒤로'], ['룸메가 코골이', '룸메가 잠꼬대'], ['1교시 매일', '야간 수업 매일'], ['폰 없이 일주일', '친구 없이 일주일']];
const IMG = ['무인도에서 끝까지 살아남을 것 같은 사람은?', '몰래 간식을 숨겨 뒀을 것 같은 사람은?', '10년 뒤 가장 유명해질 것 같은 사람은?', '새벽 3시에 전화해도 받아 줄 것 같은 사람은?', '귀신을 보고도 인사할 것 같은 사람은?', '첫인상과 가장 다른 사람은?', '길을 가장 잘 잃을 것 같은 사람은?', '비밀을 가장 잘 지킬 것 같은 사람은?'];
const TALK = ['최근에 가장 크게 웃은 일은?', '이 중에서 가장 먼저 친해진 사람은?', '다시 태어나면 되고 싶은 것은?', '요즘 가장 자주 듣는 노래는?', '아무도 모르는 내 작은 습관은?', '가장 기억에 남는 여행은?', '하루만 자유라면 하고 싶은 일은?', '여기 있는 사람에게 고마웠던 일은?'];
function plaza(ctx, g0, back) {
  const me = ctx.me().uid, path = `groups/${g0.id}/msgs`; let g = g0, msgs = [], t = 0, myOffs = [], gone = false;
  const spots = seeded([[18, 60], [82, 60], [30, 72], [70, 72], [50, 80], [12, 76], [88, 76], [36, 56], [64, 56], [50, 54]], g0.id);
  const actors = g.members.map((m, i) => ({ uid: m, av: normalize(userOf(ctx, m)?.avatar), x: spots[i][0], y: spots[i][1], label: dn(userOf(ctx, m)), me: m === me, sc: 1.15, flip: spots[i][0] > 50 }));
  const sc = scene(ctx, {
    title: g.title, sub: `${g.members.length}명의 MT · ${left(startOf(g) + MT_H * HOUR - Date.now())} 남음`, back: () => { leave(); back(); },
    paint(p, W, H, time) {
      const sky = p.createLinearGradient(0, 0, 0, H * .5); sky.addColorStop(0, '#141a3a'); sky.addColorStop(1, '#3b3a6b'); p.fillStyle = sky; p.fillRect(0, 0, W, H);
      p.fillStyle = '#ffffffcc'; for (let i = 0; i < 40; i++) { const h = hash(g0.id + i); p.globalAlpha = .4 + .5 * Math.abs(Math.sin(time + i)); p.fillRect(h % W, (h >> 8) % (H * .36), 2, 2); } p.globalAlpha = 1;
      p.fillStyle = '#1d2b2a'; for (let i = 0; i < 9; i++) { const x = i * W / 8; p.beginPath(); p.moveTo(x - 34, H * .46); p.lineTo(x, H * (.26 + i % 3 * .03)); p.lineTo(x + 34, H * .46); p.fill(); }
      p.fillStyle = '#2f4a34'; p.fillRect(0, H * .44, W, H);
      const cx = W / 2, cy = H * .68, r = 130 + Math.sin(time * 9) * 6, gl = p.createRadialGradient(cx, cy, 6, cx, cy, r); gl.addColorStop(0, '#ffb34799'); gl.addColorStop(1, '#ffb34700'); p.fillStyle = gl; p.fillRect(cx - r, cy - r, r * 2, r * 2);
      p.font = '46px sans-serif'; p.textAlign = 'center'; p.fillText('🔥', cx, cy + 8 + Math.sin(time * 9) * 2); p.font = '40px sans-serif'; p.fillText('⛺', W * .16, H * .5); p.fillText('⛺', W * .84, H * .5);
    },
    tick(dt) { t += dt; actors.forEach((a, i) => { a.frame = (t * 2 + i | 0) % 5 === 0 ? 1 : 0; }); }, actors, spots: [],
  });
  const b = $('#fullBody'), ui = document.createElement('div'); ui.className = 'mt-ui';
  ui.innerHTML = `<div class="mt-r" id="mtR"></div><div class="fchat-log" id="mtL"></div><form class="fchat-form"><input maxlength="100" placeholder="채팅하기" autocomplete="off" enterkeyhint="send" aria-label="채팅"><button class="btn primary small">보내기</button></form><div class="field-bar">${[['bal', '밸런스 게임'], ['img', '이미지 게임'], ['talk', '질문 카드']].map(([k, n]) => `<button class="btn small" data-k="${k}">${n}</button>`).join('')}</div>`;
  b.append(ui);
  const leave = () => { gone = true; myOffs.forEach(f => f && f()); myOffs = []; ui.remove(); sc.close(); };
  const sub = (s, cb) => { const off = s(d => { if (gone || !ui.isConnected) return off && off(); cb(d); }); myOffs.push(off); offs.push(off); };
  const played = () => g.played?.[me] || 0;
  const drawRound = () => {
    const r = g.round, box = ui.querySelector('#mtR'); if (!r) { box.innerHTML = '<p>아래에서 게임을 골라 시작해 보세요. 세 번 하면 보상이 있어요.</p>'; return; }
    const v = r.v || {}, mine = v[me], n = Object.keys(v).length, all = n >= g.members.length, q = r.kind === 'bal' ? '둘 중 하나만 고른다면?' : r.kind === 'img' ? IMG[r.q] : TALK[r.q];
    const opts = r.kind === 'bal' ? BAL[r.q].map((x, i) => [String(i), x]) : r.kind === 'img' ? g.members.map(m => [m, nameOf(ctx, m)]) : [];
    const cnt = k => Object.values(v).filter(x => x === k).length;
    box.innerHTML = `<b>${q}</b>${r.kind === 'talk' ? (mine === undefined ? '<button class="btn primary small" data-a="ok">채팅으로 대답했어요</button>' : '<small>다른 사람의 대답도 들어 봐요</small>') : mine === undefined ? `<div class="mt-o">${opts.map(([k, x]) => `<button data-a="${esc(k)}">${x}</button>`).join('')}</div>` : opts.map(([k, x]) => `<div class="tally"><span>${x}</span><i><u style="width:${n ? cnt(k) / n * 100 : 0}%"></u></i><b>${cnt(k)}</b></div>`).join('')}<small>${n}/${g.members.length}명${all ? ' · 다 했어요!' : ''}</small>${played() >= 3 && !got(ctx, g.id) ? '<button class="btn gold small" data-get>MT 보상 +1,500코인 · 인맥 +3</button>' : ''}`;
    click(box, '[data-a]', async el => { if (r.kind === 'talk' && !msgs.some(m => m.uid === me && m.at > r.at)) return ctx.toast('먼저 채팅으로 대답해 주세요'); await ctx.api.editOne('groups', g.id, x => x.round?.at !== r.at || x.round.v?.[me] !== undefined ? null : { [`round.v.${me}`]: el.dataset.a, [`played.${me}`]: (x.played?.[me] || 0) + 1 }); });
    click(box, '[data-get]', async () => { if (await claim(ctx, g.id, { coins: 1500, memo: 'MT', inc: { 'stat.net': 3, 'cnt.mt': 1 } }, 'MT 보상 +1,500코인')) drawRound(); });
  };
  click(ui, '[data-k]', async el => {
    const k = el.dataset.k, r = g.round; if (r && Object.keys(r.v || {}).length < g.members.length && Date.now() - r.at < 60e3 && Object.keys(r.v || {}).length < 2) return ctx.toast('지금 하는 게임을 먼저 해 봐요 (1분 뒤 바꿀 수 있어요)');
    const L = { bal: BAL, img: IMG, talk: TALK }[k]; let q; do { q = Math.random() * L.length | 0; } while (r?.kind === k && r.q === q);
    await ctx.api.editOne('groups', g.id, () => ({ round: { kind: k, q, at: Date.now(), v: {} } }));
  });
  ui.querySelector('form').onsubmit = async e => { e.preventDefault(); const i = ui.querySelector('input'), text = i.value.trim(); if (!text) return; i.value = ''; try { await ctx.api.addOne(path, { uid: me, text, at: Date.now() }); } catch (x) { ctx.toast(x.message); i.value = text; } };
  sub(cb => ctx.api.onCol('groups', { mine: true }, cb), l => { const x = l.find(x => x.id === g.id); if (x) { g = x; drawRound(); } });
  sub(cb => ctx.api.onCol(path, {}, cb), l => { msgs = l; ui.querySelector('#mtL').innerHTML = l.slice(0, 5).reverse().map(m => `<div><b>${nameOf(ctx, m.uid)}</b> ${esc(m.text)}</div>`).join(''); });
}

/* ---------- 친구 대전 ---------- */
const STALE = 3 * DAY, gameOf = id => GAMES.find(g => g.id === id);
const turnMine = (d, me) => !d.win && (d.game === 'gomok' ? d.turn === me : d.score[me] === undefined);
const resultOf = (d, me) => d.win === 'draw' ? '무승부' : d.win === me ? '승리' : '패배';
export function openDuels(ctx, back) {
  ctxToast = ctx.toast; const me = ctx.me().uid, root = page(ctx, '친구 대전', back); let list = [];
  const again = () => openDuels(ctx, back), other = d => d.members.find(m => m !== me);
  const paint = () => {
    if (typing(root)) return; const on = list.filter(d => !d.win || !got(ctx, d.id)), past = list.filter(d => d.win && got(ctx, d.id)).slice(0, 10), w = list.filter(d => d.win === me).length, l = list.filter(d => d.win && d.win !== 'draw' && d.win !== me).length;
    const row = d => `<button class="lk" data-d="${d.id}">${gameOf(d.game).icon} ${nameOf(ctx, other(d))} <small>${gameOf(d.game).name}</small><em>${d.win ? resultOf(d, me) : turnMine(d, me) ? '내 차례' : '상대 차례'}</em></button>`;
    root.innerHTML = card(`<h3>⚔️ 새 대전</h3><form class="form"><select class="input" name="u" aria-label="친구">${ctx.users().filter(u => u.uid !== me).map(u => `<option value="${esc(u.uid)}">${esc(dn(u))}</option>`).join('')}</select><select class="input" name="g" aria-label="게임">${GAMES.map(g => `<option value="${g.id}">${g.icon} ${g.name}${g.id === 'gomok' ? ' (번갈아 두기)' : ' (점수 대결)'}</option>`).join('')}</select><button class="btn primary">대전 신청</button></form><p class="muted">동시에 접속하지 않아도 돼요. 이기면 1,000코인, 비기면 400코인, 져도 200코인이고 하루 5판까지 받아요.</p>`)
      + card(`<h3>진행 중</h3>${on.map(row).join('') || '<p class="muted">진행 중인 대전이 없어요.</p>'}`) + (past.length ? card(`<h3>지난 대전 · ${w}승 ${l}패</h3>${past.map(row).join('')}`) : '');
    click(root, '[data-d]', el => { const d = list.find(x => x.id === el.dataset.d); duel(ctx, d.id, again); });
    root.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const f = e.target, u = f.u.value, game = f.g.value; if (!u) return ctx.toast('아직 가입한 친구가 없어요'); document.activeElement?.blur();
      if (list.some(d => !d.win && d.game === game && other(d) === u)) return ctx.toast('이 친구와 이미 같은 게임을 하고 있어요');
      const t = Date.now(); try { duel(ctx, await ctx.api.addOne('duels', { game, members: [me, u], score: {}, bd: game === 'gomok' ? '0'.repeat(GN * GN) : '', turn: me, last: -1, win: '', at: t, upd: t }), again); } catch (x) { ctx.toast(x.message); }
    };
  };
  live(root, cb => ctx.api.onCol('duels', { mine: true }, cb), l => { list = l; paint(); });
}
function duel(ctx, id, back) {
  const me = ctx.me().uid, root = page(ctx, '친구 대전', back); let d = null, sel = null, sending = false;
  const paint = () => {
    if (!d) return; const o = d.members.find(m => m !== me), on = nameOf(ctx, o), G = gameOf(d.game), mineT = turnMine(d, me), late = !d.win && !mineT && Date.now() > d.upd + STALE;
    root.parentElement.querySelector('.gtitle').textContent = `${G.name} 대전`;
    const pay = d.win === me ? 1000 : d.win === 'draw' ? 400 : 200, paid = dayN(ctx.profile(), 'duel') < 5;
    root.innerHTML = `<div class="qnum">${d.win ? `${on}님과의 대전: ${resultOf(d, me)}` : mineT ? '내 차례예요' : `${on}님 차례예요`}</div>`
      + (d.game === 'gomok' ? `<canvas class="gomok" width="780" height="780"></canvas><p class="muted-w mid">나는 ${d.members[0] === me ? '검은 돌' : '흰 돌'}이에요</p>${mineT ? btn('data-put disabled', '여기에 두기') + btn('data-quit', '항복하기', 'ghost') : ''}`
        : card(`<div class="cmp"><span>나</span><b>${d.score[me] === undefined ? '아직' : won(d.score[me]) + '점'}</b></div><div class="cmp"><span>${on}</span><b>${d.score[o] === undefined ? '아직' : d.win ? won(d.score[o]) + '점' : '했어요 (끝나면 공개)'}</b></div>${mineT ? `<p class="muted">한 번만 할 수 있어요. 중간에 그만두면 0점이에요.</p>${btn('data-play', `${G.icon} 시작하기`)}` : ''}`))
      + (late ? btn('data-late', '3일 넘게 기다렸어요. 이긴 걸로 끝내기', 'ghost') : '') + (d.win && !got(ctx, id) ? btn('data-get', paid ? `보상 받기 +${won(pay)}코인` : '확인 (오늘 받을 코인은 다 받았어요)') : '');
    const cv = root.querySelector('canvas');
    if (cv) {
      const bd = [...d.bd].map(Number), g = cv.getContext('2d'), put = root.querySelector('[data-put]'); if (sel != null && bd[sel]) sel = null; paintBoard(g, bd, d.last, sel); if (put) put.disabled = sel == null;
      cv.onclick = e => { if (!mineT || sending) return; const i = cellAt(cv, e); if (i < 0 || bd[i]) return; sel = i; put.disabled = false; paintBoard(g, bd, d.last, sel); };
      click(root, '[data-put]', async () => {
        const i = sel, who = d.members[0] === me ? 1 : 2; if (i == null || sending) return; sending = true;
        try { await ctx.api.editOne('duels', id, x => { const b = [...x.bd].map(Number); if (x.win || x.turn !== me || b[i]) return null; b[i] = who; const w = wins(b, i % GN, i / GN | 0, who) ? me : b.every(Boolean) ? 'draw' : ''; return { bd: b.join(''), last: i, turn: o, win: w, upd: Date.now() }; }); sel = null; } finally { sending = false; }
      });
    }
    click(root, '[data-quit]', async el => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = '한 번 더 누르면 항복'; return; } await ctx.api.editOne('duels', id, x => x.win || x.turn !== me ? null : { win: o, upd: Date.now() }); });
    click(root, '[data-late]', () => ctx.api.editOne('duels', id, x => x.win || Date.now() <= x.upd + STALE ? null : { win: me, upd: Date.now() }));
    click(root, '[data-get]', async () => { if (await claim(ctx, id, { coins: paid ? pay : 0, memo: '친구 대전', inc: { 'cnt.duel': 1, ...(d.win === me ? { 'cnt.duelWin': 1 } : {}) }, day: 'duel' }, paid ? `+${won(pay)}코인` : '확인했어요')) paint(); });
    click(root, '[data-play]', () => {
      clean(); let sent = false;
      const c = Object.create(ctx, { duel: { value: async s => {
        if (sent) return; sent = true;
        try { await ctx.api.editOne('duels', id, x => { if (x.win || x.score[me] !== undefined) return null; const os = x.score[o]; return { [`score.${me}`]: s, win: os === undefined ? '' : s > os ? me : s < os ? o : 'draw', upd: Date.now() }; }); } catch (e) { ctx.toast(e.message); }
        ctx.toast(`${won(s)}점으로 냈어요`); duel(ctx, id, back);
      } } });
      G.play(c, back);
    });
  };
  live(root, cb => ctx.api.onCol('duels', { mine: true }, cb), l => { const x = l.find(x => x.id === id); if (x) { d = x; paint(); } });
}

/* ---------- 작품 소장 인증 ---------- */
const WORKS = ['웹툰', '웹소설', '1차 BL', '19금 작품', '그 밖의 작품'];
// 사진을 작게 줄여서 글자(data URL)로 바꿈
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    for (let max = 1000; max >= 400; max -= 200) { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const s = c.toDataURL('image/jpeg', .65); if (s.length <= 300000) return s; }
    throw new Error('사진이 너무 커요. 다른 사진으로 해 주세요');
  } finally { URL.revokeObjectURL(url); }
}
export function openProof(ctx) {
  ctxToast = ctx.toast; const me = ctx.me().uid, root = page(ctx, '작품 소장 인증', ctx.closeFull); let mine = [], wait = [], img = '';
  root.innerHTML = '<div data-m></div><div data-w></div>';
  const A = root.querySelector('[data-m]'), B = root.querySelector('[data-w]');
  const paint = () => {
    if (typing(A)) return; const p = mine[0], done = ctx.profile().proof;
    if (p?.state === 'ok' && !(done && done.at === p.at)) { claim(ctx, 'p' + p.at, { coins: 1000, memo: '소장 인증', set: { proof: { work: p.work, char: p.char, at: p.at } } }, '인증 통과! +1,000코인').then(ok => ok && paint()); }
    if (p?.state === 'wait') { A.innerHTML = card(`<h3>⏳ 확인을 기다리는 중</h3><p><b>${esc(p.work)}</b> · ${esc(p.char)}</p><p class="muted">관리자가 사진을 보고 통과시켜 줘요. 확인이 끝나면 사진은 지워져요.</p>${btn('data-undo', '취소하고 다시 내기', 'ghost')}`); click(A, '[data-undo]', () => ctx.api.delOne('proofs', me)); return; }
    A.innerHTML = (done ? card(`<h3>📕 인증 완료</h3><p><b>${esc(done.work)}</b> · ${esc(done.char)}</p>`) : '') + (p?.state === 'no' ? card(`<h3>다시 내 주세요</h3><p>${esc(p.reason || '사진으로 확인하기 어려웠어요.')}</p>`) : '')
      + card(`<h3>${done ? '다른 작품 인증하기' : '📎 과제: 작품을 가지고 있는지 보여 주세요'}</h3><p>웹툰, 웹소설, 1차 BL, 19금 작품의 캐릭터를 쓴다면 그 작품을 소장한 화면이나 책 사진을 내요.</p><form class="form"><input class="input" name="work" maxlength="40" placeholder="작품 이름" aria-label="작품 이름" required><input class="input" name="char" maxlength="30" placeholder="캐릭터 이름" aria-label="캐릭터 이름" required><select class="input" name="kind" aria-label="종류">${WORKS.map(w => `<option>${w}</option>`).join('')}</select><label class="btn ghost file">${img ? '사진 다시 고르기' : '사진 고르기'}<input type="file" accept="image/*"></label>${img ? `<img class="pf-img" src="${img}" alt="고른 사진">` : ''}<p class="muted">소장 목록만 보이게 찍어 주세요. 실명, 신분증, 결제 정보, 작품 속 장면은 가려 주세요. 사진은 나와 관리자만 볼 수 있어요.</p><button class="btn primary">과제 내기</button></form>`);
    const f = A.querySelector('form');
    f.querySelector('[type=file]').onchange = async e => { const file = e.target.files[0]; if (!file) return; const v = [f.work.value, f.char.value, f.kind.value]; try { img = await shrink(file); } catch (x) { return ctx.toast(x.message || '사진을 열 수 없어요'); } document.activeElement?.blur(); paint(); const n = A.querySelector('form'); [n.work.value, n.char.value, n.kind.value] = v; };
    f.onsubmit = async e => { e.preventDefault(); if (!img) return ctx.toast('사진을 골라 주세요'); document.activeElement?.blur(); const b = f.querySelector('.primary'); b.disabled = true; try { await ctx.api.addOne('proofs', { uid: me, name: dn(ctx.profile()), work: f.work.value.trim(), char: f.char.value.trim(), kind: f.kind.value, img, state: 'wait', reason: '', at: Date.now() }, me); img = ''; ctx.toast('과제를 냈어요'); } catch (x) { ctx.toast(x.message); b.disabled = false; } };
  };
  const review = () => {
    if (typing(B)) return;
    B.innerHTML = card(`<h3>관리자 · 확인할 과제 ${wait.length}개</h3>${wait.map(p => `<div class="cand" data-p="${esc(p.id)}"><b>${esc(p.name)}</b><p>${esc(p.kind)} · ${esc(p.work)} · ${esc(p.char)}</p><img class="pf-img" src="${/^data:image\/jpeg;base64,[A-Za-z0-9+/=]*$/.test(p.img) ? p.img : ''}" alt="소장 인증 사진"><input class="input" maxlength="60" placeholder="돌려보낼 때 이유" aria-label="이유"><div class="row3 two"><button class="btn primary small" data-ok>통과</button><button class="btn ghost small" data-no>돌려보내기</button></div></div>`).join('') || '<p class="muted">기다리는 과제가 없어요.</p>'}`);
    const set = state => async el => { const c = el.closest('[data-p]'), at = wait.find(p => p.id === c.dataset.p)?.at, reason = state === 'no' ? c.querySelector('input').value.trim() : ''; document.activeElement?.blur(); if (!await ctx.api.editOne('proofs', c.dataset.p, x => x.at !== at ? null : { state, reason, img: '' })) ctx.toast('그사이 내용이 바뀌었어요'); };
    click(B, '[data-ok]', set('ok')); click(B, '[data-no]', set('no'));
  };
  const readMine = l => { mine = l; paint(); };
  live(root, cb => ctx.api.onCol('proofs', { eq: { uid: me } }, cb), readMine);
  if (admin(ctx)) live(root, cb => ctx.api.onCol('proofs', { eq: { state: 'wait' } }, cb), l => { wait = l; review(); });
}

/* ---------- 할 일 알림 (캠퍼스 화면 위) ---------- */
export function start(ctx, onLeave) {
  const me = ctx.me().uid, S = { blind: [], groups: [], duels: [], proofs: [] }, chip = $('#todoChip'); let adminOn = false;
  const home = () => ctx.closeFull();
  const items = () => {
    const t = Date.now(), out = [];
    for (const d of S.blind) if (d.members.length === 2 && !got(ctx, d.id) && (!d.ans?.[me] || Object.keys(d.ans).length === 2)) out.push(['💌', d.ans?.[me] ? '과팅 결과가 나왔어요' : '과팅 짝이 생겼어요', () => openDates(ctx, home)]);
    for (const g of S.groups) { if (got(ctx, g.id)) continue; const s = startOf(g, t); if (!s) continue; if (g.kind === 'team' ? teamDone(g, t) || !g.part?.[me] : t < s + MT_H * HOUR) out.push([g.kind === 'mt' ? '🏕️' : '📎', g.kind === 'mt' ? `MT 중: ${g.title}` : teamDone(g, t) ? `최종본이 나왔어요: ${g.title}` : `조별과제 내 차례: ${g.title}`, () => enter(ctx, g.id, home)]); }
    for (const d of S.duels) if (turnMine(d, me) || (d.win && !got(ctx, d.id))) out.push(['⚔️', `${dn(userOf(ctx, d.members.find(m => m !== me)))}님과 ${gameOf(d.game).name} · ${d.win ? '끝났어요' : '내 차례'}`, () => duel(ctx, d.id, home)]);
    if (S.proofs.length) out.push(['📕', `확인할 소장 인증 ${S.proofs.length}개`, () => openProof(ctx)]);
    return out;
  };
  const draw = () => { const n = items().length; chip.hidden = !n; chip.textContent = `할 일 ${n}개`; };
  chip.onclick = () => { const l = items(), b = ctx.sheet(`<h2>할 일</h2><div class="act-opts">${l.map((x, i) => `<button class="btn ghost wide" data-i="${i}">${x[0]} ${esc(x[1])}</button>`).join('')}</div>`); b.querySelectorAll('[data-i]').forEach(el => el.onclick = () => { ctx.closeSheet(); l[+el.dataset.i][2](); }); };
  chip.hidden = true;
  for (const k of ['blind', 'groups', 'duels']) onLeave(ctx.api.onCol(k, { mine: true }, l => { S[k] = l; draw(); }));
  const iv = setInterval(() => { if (!adminOn && admin(ctx)) { adminOn = true; onLeave(ctx.api.onCol('proofs', { eq: { state: 'wait' } }, l => { S.proofs = l; draw(); })); } draw(); }, 3000);
  onLeave(() => { clearInterval(iv); clean(); chip.hidden = true; });
}
