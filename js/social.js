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

/* ---------- 총학생회장 표시 (선거는 없앰, 전에 뽑힌 사람의 👑는 남김) ---------- */
const phaseOf = (e, t = Date.now()) => !e ? 'none' : t < e.reg ? 'reg' : t < e.end ? 'vote' : 'done';
export function president(ctx) {
  const s = ctx.settings(), id = phaseOf(s.election) === 'done' ? s.election.id : s.lastElection;
  return id ? ctx.users().find(u => u.pres === id) || null : null;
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

/* ---------- 할 일 알림 (캠퍼스 화면 위) ---------- */
export function start(ctx, onLeave) {
  const me = ctx.me().uid, S = { blind: [], groups: [], duels: [] }, chip = $('#todoChip');
  const home = () => ctx.closeFull();
  const items = () => {
    const t = Date.now(), out = [];
    for (const d of S.blind) if (d.members.length === 2 && !got(ctx, d.id) && (!d.ans?.[me] || Object.keys(d.ans).length === 2)) out.push(['💌', d.ans?.[me] ? '과팅 결과가 나왔어요' : '과팅 짝이 생겼어요', () => openDates(ctx, home)]);
    for (const g of S.groups) { if (got(ctx, g.id)) continue; const s = startOf(g, t); if (!s) continue; if (g.kind === 'team' ? teamDone(g, t) || !g.part?.[me] : t < s + MT_H * HOUR) out.push([g.kind === 'mt' ? '🏕️' : '📎', g.kind === 'mt' ? `MT 중: ${g.title}` : teamDone(g, t) ? `최종본이 나왔어요: ${g.title}` : `조별과제 내 차례: ${g.title}`, () => enter(ctx, g.id, home)]); }
    for (const d of S.duels) if (turnMine(d, me) || (d.win && !got(ctx, d.id))) out.push(['⚔️', `${dn(userOf(ctx, d.members.find(m => m !== me)))}님과 ${gameOf(d.game).name} · ${d.win ? '끝났어요' : '내 차례'}`, () => duel(ctx, d.id, home)]);
    return out;
  };
  const draw = () => { const n = items().length; chip.hidden = !n; chip.textContent = `할 일 ${n}개`; };
  chip.onclick = () => { const l = items(), b = ctx.sheet(`<h2>할 일</h2><div class="act-opts">${l.map((x, i) => `<button class="btn ghost wide" data-i="${i}">${x[0]} ${esc(x[1])}</button>`).join('')}</div>`); b.querySelectorAll('[data-i]').forEach(el => el.onclick = () => { ctx.closeSheet(); l[+el.dataset.i][2](); }); };
  chip.hidden = true;
  for (const k of ['blind', 'groups', 'duels']) onLeave(ctx.api.onCol(k, { mine: true }, l => { S[k] = l; draw(); }));
  const iv = setInterval(draw, 3000);
  onLeave(() => { clearInterval(iv); clean(); chip.hidden = true; });
}
