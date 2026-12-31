// 한대타임: 홈 · 시간표 · 게시판 · 채팅 · 이클래스 (휴대폰 안의 커뮤니티 앱)
import { COMMUNITY_NAME, APP_NAME, DAYS, QUIZ } from './data.js';
import { ALL_COURSES, courseById, coursesFor, courseInfo, collegeOf, COLLEGES, progress, yearLabel, letter, yearGpa, today, dayN, MAX_CREDIT, YEARS, COURSE_CAP, creditBlock } from './study.js';
import { baitPosts, isBait } from './bait.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const svg = d => `<svg class="ico" viewBox="0 0 24 24">${d}</svg>`;
const ICON = {
  heart: svg('<path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2.3l-1.1 6a2 2 0 0 1-2 1.7H7"/>'),
  chat: svg('<path d="M12 4.5a7.5 7.5 0 1 1-3.9 13.9L4 19.5l1.1-3.8A7.5 7.5 0 0 1 12 4.5z"/>'),
  star: svg('<path d="m12 4 2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z"/>'),
  back: svg('<path d="m15 5-7 7 7 7"/>'), next: svg('<path d="m9 5 7 7-7 7"/>'), down: svg('<path d="m5 9 7 7 7-7"/>'),
  send: svg('<path d="M4 5l16 7-16 7 3-7zM7 12h6"/>'), plus: svg('<path d="M12 4v16M4 12h16"/>'), x: svg('<path d="m5 5 14 14M19 5 5 19"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'), pen: svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>'), pin: svg('<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>'),
  fire: svg('<path d="M12 3c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 1.5 2C11 9 10.5 6 12 3z"/>'), lock: svg('<path d="M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3"/>'), info: svg('<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8v.1"/>'),
};
const PALETTE = ['#f08676', '#ecc268', '#a5ca6f', '#7dd1c0', '#7aa5e8', '#fcaa67', '#a08be0', '#78c58d', '#d592d8', '#8fa0b8'];
const BOARDS = [
  { id: 'free', name: '자유게시판', icon: 'chat', desc: '아무 이야기나 편하게' },
  { id: 'secret', name: '비밀게시판', icon: 'lock', desc: '언제나 익명으로 올라가요' },
  { id: 'info', name: '정보게시판', icon: 'info', desc: '관리자가 올리는 공지와 소식', adminOnly: true },
];
const HOT = 3; // 공감이 이만큼 모이면 HOT 게시판에 올라감
const isOld = p => String(p.id).startsWith('notice:'); // 예전 공지판에 올렸던 글 (읽기만)
const boardOf = p => BOARDS.find(b => b.id === p.board) || BOARDS[0];
const hm = t => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const md = t => { const d = new Date(t); return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`; };
const starBar = v => `<span class="st5" style="--w:${v / 5 * 100}%" role="img" aria-label="${v ? `별점 ${v.toFixed(1)}` : '별점 없음'}"></span>`;

export function createHantime(ctx, { esc, ago, dn, titleOf, goHome, onLeave, goPlace }) {
  const api = () => ctx.api, uid = () => ctx.me().uid, pf = () => ctx.profile(), admin = () => pf().role === 'admin';
  const toast = m => ctx.toast(m);
  let tab = 'home', posts = [], raw = [], old = [], board = { v: 'menu' }, reviews = [], chats = [], live = false;

  /* ---------- 틀 ---------- */
  $('#commName').textContent = $('#phAppName').textContent = COMMUNITY_NAME;
  const head = (small, title, acts = '', { back = '', drop = false } = {}) => {
    $('#commHead').innerHTML = `${back ? `<button class="hd-ic" data-hback aria-label="뒤로">${ICON.back}</button>` : ''}
      <div class="hd-t"><small>${esc(small)}</small>${drop ? `<button data-hdrop>${esc(title)}${ICON.down}</button>` : `<h2>${esc(title)}</h2>`}</div>
      ${acts}<button class="hd-ic" id="commClose" aria-label="${COMMUNITY_NAME} 닫기">${ICON.x}</button>`;
    $('#commClose').onclick = goHome;
    if (back) $('[data-hback]').onclick = back;
  };
  const act = (id, icon, label) => `<button class="hd-ic" id="${id}" aria-label="${label}">${ICON[icon]}</button>`;
  // 휴대폰 화면을 꽉 채우는 안쪽 페이지
  let pageOff = null, pageBack = null;
  function page(html, back = closePage) { if (pageOff) { pageOff(); pageOff = null; } const p = $('#commPage'); p.innerHTML = html; p.hidden = false; p.scrollTop = 0; pageBack = back; p.querySelector('[data-pback]')?.addEventListener('click', () => pageBack()); return p; }
  function closePage() { if (pageOff) { pageOff(); pageOff = null; } $('#commPage').hidden = true; $('#commPage').innerHTML = ''; }
  const pageHead = (title, right = '', small = '') => `<header class="pg-head"><button class="hd-ic" data-pback aria-label="뒤로">${ICON.back}</button><div class="hd-t">${small ? `<small>${esc(small)}</small>` : ''}<h2>${esc(title)}</h2></div>${right}</header>`;

  function start() { // 로그인할 때마다: 채팅 알림은 앱을 열지 않아도 보이게
    chats = []; posts = []; raw = []; old = []; reviews = []; live = false; onInfo = null; tab = 'home'; board = { v: 'menu' }; ttYear = 0; closePage();
    onLeave(api().onChats(c => { chats = c.sort((a, b) => b.at - a.at); badges(); if (isOpen() && tab === 'chat') renderChat(); }));
  }
  const isOpen = () => !$('#community').hidden;
  // 글·공지·강의평 받아 오기 (한대타임이나 e-class를 처음 열 때 한 번)
  let onInfo = null;
  const infoPosts = () => posts.filter(p => p.board === 'info');
  function goLive() {
    if (live) return;
    live = true;
    const merge = () => { posts = [...raw, ...old, ...baitPosts()].sort((a, b) => b.createdAt - a.createdAt); if (onInfo) onInfo(infoPosts()); if (tab === 'home') renderHome(); if (tab === 'board' && board.v !== 'write') renderBoard(); };
    onLeave(api().onPosts(p => { raw = p; merge(); }));
    onLeave(api().onNotices(n => { old = n.map(x => ({ id: 'notice:' + x.id, board: 'info', title: x.title, body: x.body, author: '관리자', anon: false, likes: [], commentCount: 0, createdAt: x.createdAt })); merge(); }));
    onLeave(api().onReviews(r => { reviews = r; if (tab === 'reviews' && !document.activeElement?.closest?.('#revForm')) renderReviews(); if (tab === 'home') renderHome(); }));
  }
  function open(t) {
    const c = $('#community');
    if (c.hidden) {
      c.hidden = false;
      const sp = $('#commSplash'); sp.hidden = false; sp.classList.remove('out');
      clearTimeout(sp._t1); clearTimeout(sp._t2);
      const skip = () => { sp.classList.add('out'); clearTimeout(sp._t2); sp._t2 = setTimeout(() => { sp.hidden = true; }, 380); };
      sp.onclick = skip; sp._t1 = setTimeout(skip, 2000);
    }
    goLive();
    setTab(t || tab);
  }
  function close() { $('#community').hidden = true; closePage(); }
  function setTab(t) {
    tab = t; closePage();
    $$('.comm-nav button').forEach(b => b.classList.toggle('on', b.dataset.ctab === t));
    $$('.ctab').forEach(el => el.classList.toggle('show', el.id === 'ctab-' + t));
    $('#writeBtn').hidden = true; if (t !== 'board') { $('#cboxSlot').innerHTML = ''; stopComments(); }
    render();
  }
  function render() { ({ home: renderHome, timetable: renderTimetable, board: renderBoard, chat: renderChat, eclass: renderEclass, reviews: renderReviews })[tab](); badges(); }
  // 내 정보가 바뀌었을 때 (글이나 댓글을 쓰는 중에는 건드리지 않음)
  function refresh() { badges(); if (isOpen() && ['home', 'timetable', 'eclass'].includes(tab)) render(); }
  $$('.comm-nav button').forEach(b => b.onclick = () => { if (b.dataset.ctab === 'board') board = { v: 'menu' }; setTab(b.dataset.ctab); });
  const unread = c => c.lastBy !== uid() && c.at > (c.read?.[uid()] || 0);
  function badges() {
    const n = chats.filter(unread).length, e = !!pf().major && !dayN(pf(), 'eclass');
    for (const id of ['#chatBadge', '#tabBadge', '#appBadge']) { $(id).hidden = !n; $(id).textContent = n; }
    $('#eclassBadge').hidden = !e;
  }

  /* ---------- 홈 ---------- */
  function renderHome() {
    head(COMMUNITY_NAME, APP_NAME, act('hSearch', 'search', '글 검색'));
    $('#hSearch').onclick = () => { board = { v: 'search', q: '' }; setTab('board'); };
    const pr = progress(pf()), d = new Date().getDay() - 1;
    const now = [...pr.taking, ...customs(pf()).map(x => ({ ...x, room: x.place }))].filter(c => c.day === d).sort((a, b) => a.start - b.start);
    const hot = posts.filter(p => !isBait(p) && Date.now() - p.createdAt < 14 * 864e5 && (p.likes || []).length).sort((a, b) => b.likes.length - a.likes.length || b.commentCount - a.commentCount).slice(0, 2);
    const box = $('#ctab-home');
    box.innerHTML = `<div class="sc-row">${[['notice', '📢', '공지'], ['mission', '🎯', '미션'], ['eclass', '💻', '이클래스'], ['reviews', '⭐', '강의평'], ['calc', '🧮', '학점계산기'], ['library', '📚', '도서관']].map(([k, i, n]) => `<button data-sc="${k}"><span>${i}</span>${n}</button>`).join('')}</div>
      <section class="hbox"><div class="hbox-h"><h3>오늘의 시간표</h3><button data-go="timetable">더 보기 ${ICON.next}</button></div>
        ${now.map(c => `<div class="today"><b>${c.start}:00</b><span>${esc(c.name)}</span><small>${esc(c.room ?? courseInfo(c).room)}</small></div>`).join('') || `<p class="muted">${d < 0 || d > 4 ? '주말이라 수업이 없어요.' : pr.taking.length ? '오늘은 수업이 없어요.' : '아직 담은 강의가 없어요. 시간표에서 담아 보세요.'}</p>`}</section>
      <section class="hbox"><div class="hbox-h"><h3>즐겨찾는 게시판</h3><button data-go="board">더 보기 ${ICON.next}</button></div>
        ${BOARDS.map(b => { const p = posts.find(p => boardOf(p) === b); return `<button class="fav" data-b="${b.id}"><b>${b.name}</b><span>${p ? esc(p.title) : b.adminOnly ? '아직 올라온 공지가 없어요' : '첫 글을 써 보세요'}</span>${p && Date.now() - p.createdAt < 864e5 ? '<i>N</i>' : ''}</button>`; }).join('')}</section>
      ${hot.length ? `<section class="hbox"><div class="hbox-h"><h3>실시간 인기 글</h3></div>${hot.map(p => postHTML(p, true)).join('')}</section>` : ''}
      <section class="hbox"><div class="hbox-h"><h3>최근 강의평</h3><button data-go="reviews">더 보기 ${ICON.next}</button></div>
        ${reviews.slice(0, 3).map(r => `<button class="rv-mini" data-go="reviews">${starBar(r.star)}<b>${esc(courseById(r.course)?.name || '없어진 강의')}</b><span>${esc(r.text)}</span></button>`).join('') || '<p class="muted">들은 강의가 어땠는지 남겨 주세요.</p>'}</section>`;
    box.querySelectorAll('[data-go]').forEach(el => el.onclick = () => { if (el.dataset.go === 'board') board = { v: 'menu' }; if (el.dataset.go === 'reviews') revCourse = null; setTab(el.dataset.go); });
    box.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { board = { v: 'list', b: el.dataset.b }; setTab('board'); });
    box.querySelectorAll('[data-pid]').forEach(el => el.onclick = () => { board = { v: 'detail', pid: el.dataset.pid, from: 'home' }; setTab('board'); });
    box.querySelectorAll('[data-sc]').forEach(el => el.onclick = () => ({ notice: () => { board = { v: 'list', b: 'info' }; setTab('board'); }, mission: () => ctx.missions(), calc: openCalc, library: () => goPlace('library') }[el.dataset.sc] || (() => { revCourse = null; setTab(el.dataset.sc); }))());
  }

  /* ---------- 시간표 ---------- */
  const ROW = 46;
  const customs = p => (p.tt || []).map(x => ({ ...x, custom: true }));
  // 한 학년에 들은(듣는) 강의
  function yearCourses(p, year) {
    const pr = progress(p), g = p.grades || {};
    return year === pr.year && !pr.finished ? pr.taking : ALL_COURSES.filter(c => c.year === year && g[c.id] !== undefined);
  }
  // 요일·시간 격자. ghost: 담기 전에 미리 보여 줄 강의
  function gridHTML(list, ghost = null) {
    const all = ghost ? [...list, ghost] : list, from = Math.min(9, ...all.map(c => c.start)), to = Math.max(18, ...all.map(c => c.start + c.len)), hours = Array.from({ length: to - from }, (_, i) => from + i);
    const block = (c, i, gh) => `<${c.custom ? 'button' : 'div'} ${c.custom ? `data-cus="${esc(c.id)}"` : ''} class="blk ${gh ? 'gh' : ''}" style="top:${(c.start - from) * ROW}px;height:${c.len * ROW - (c.custom || c.len < 2 ? 1 : ROW / 4)}px;--c:${PALETTE[i % PALETTE.length]}"><b>${esc(c.name)}</b>${c.len < 2 && !c.custom ? '' : `<span>${c.start}:00</span>`}<span>${esc(c.custom ? c.place : courseInfo(c).room)}</span></${c.custom ? 'button' : 'div'}>`;
    return `<div class="tg" style="--row:${ROW}px"><div class="tg-h"><span></span>${DAYS.map(d => `<span>${d}</span>`).join('')}</div>
      <div class="tg-b" style="height:${hours.length * ROW}px"><div class="tg-t">${hours.map(h => `<span>${h > 12 ? h - 12 : h}</span>`).join('')}</div>
      ${DAYS.map((_, d) => `<div class="tg-d">${list.map((c, i) => c.day === d ? block(c, i) : '').join('')}${ghost?.day === d ? block(ghost, list.length, true) : ''}</div>`).join('')}</div></div>`;
  }
  let ttYear = 0; // 0: 지금 학년
  function renderTimetable() {
    const p = pf(), pr = progress(p), cur = !ttYear || ttYear === pr.year, year = ttYear || pr.year;
    const list = [...yearCourses(p, year), ...(cur ? customs(p) : [])], can = cur && !pr.finished;
    head(`${year}학년`, '시간표', cur ? act('ttAdd', 'plus', '강의 추가') : '', { drop: true });
    $('[data-hdrop]').onclick = pickYear; if ($('#ttAdd')) $('#ttAdd').onclick = openAdd;
    const box = $('#ctab-timetable');
    box.innerHTML = `${gridHTML(list)}
      ${can && !pr.taking.length ? '<button class="btn primary wide tt-add" data-add>강의 담으러 가기</button>' : ''}
      ${pr.finished && cur ? '<p class="muted tt-msg">4학년까지 모두 마쳤어요. 위에서 지난 학년을 골라 볼 수 있어요. 졸업 학점이 모자라면 e-class에서 더 들을 수 있어요.</p>' : ''}
      <button class="calc" data-calc><span class="calc-h"><b>학점계산기</b>${ICON.pen}</span><span class="calc-n"><span>평균 학점 <em>${pr.gpa.toFixed(2)}</em> / 4.5</span><span>취득 학점 <em>${pr.credits}</em> / ${pr.total}</span></span></button>
      <p class="muted tt-msg">${cur ? `이번 학년 ${pr.load} / ${MAX_CREDIT}학점 · 강의와 시험은 캠퍼스 <b>${collegeOf(p)?.name || '우리 단과대'}</b>에서 해요.` : `이 학년 평균 ${yearGpa(p, year).toFixed(2)}`}</p>
      <div class="fr-bar"><i></i><button data-fr>${ICON.search}<span>이름으로 친구를 검색하세요</span></button></div>`;
    box.querySelector('[data-calc]').onclick = openCalc; box.querySelector('[data-fr]').onclick = () => openFriends('timetable');
    const a = box.querySelector('[data-add]'); if (a) a.onclick = openAdd;
    box.querySelectorAll('[data-cus]').forEach(el => el.onclick = () => askRemove(el.dataset.cus));
  }
  function pickYear() {
    const cur = progress(pf()).year;
    const b = ctx.sheet(`<h2>학년 고르기</h2><div class="act-opts">${Array.from({ length: cur }, (_, i) => cur - i).map(s => `<button class="btn ghost" data-s="${s}">${s}학년${s === cur ? ' (지금)' : ''}</button>`).join('')}</div>`);
    b.querySelectorAll('[data-s]').forEach(el => el.onclick = () => { ttYear = +el.dataset.s === cur ? 0 : +el.dataset.s; ctx.closeSheet(); renderTimetable(); });
  }
  function askRemove(id) {
    const x = customs(pf()).find(x => x.id === id); if (!x) return;
    const b = ctx.sheet(`<h2>${esc(x.name)}</h2><p class="act-text">${DAYS[x.day]}요일 ${x.start}:00~${x.start + x.len}:00 ${esc(x.place)}</p><button class="btn ghost wide" data-del>시간표에서 지우기</button>`);
    b.querySelector('[data-del]').onclick = async () => { ctx.closeSheet(); if (await ctx.act({ set: { tt: (pf().tt || []).filter(t => t.id !== id) } })) { toast('지웠어요'); if (!$('#commPage').hidden && add) paintGrid(); } };
  }

  /* 학점계산기 */
  function openCalc() {
    const p = pf(), pr = progress(p), g = p.grades || {}, years = Array.from({ length: YEARS }, (_, i) => i + 1).filter(s => ALL_COURSES.some(c => c.year === s && g[c.id] !== undefined));
    const X = s => 40 + (s - 1) * 85, Y = v => 108 - v / 4.5 * 90, pts = years.map(s => [X(s), Y(yearGpa(p, s)), s]);
    page(`${pageHead('학점계산기')}<div class="pg-body"><div class="calc-n big"><span>평균 학점 <em>${pr.gpa.toFixed(2)}</em> / 4.5</span><span>취득 학점 <em>${pr.credits}</em> / ${pr.total}</span></div>
      <svg class="gp" viewBox="0 0 330 130" role="img" aria-label="학년별 평균 학점">${[1, 2, 3, 4].map(v => `<path d="M20 ${Y(v)}H320" class="gl"/><text x="4" y="${Y(v) + 3}">${v}.0</text>`).join('')}${Array.from({ length: YEARS }, (_, i) => `<text x="${X(i + 1)}" y="126" text-anchor="middle">${i + 1}학년</text>`).join('')}
      <polyline points="${pts.map(q => q.slice(0, 2).join()).join(' ')}"/>${pts.map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="3.5"/><text class="gv" x="${x}" y="${y - 8}" text-anchor="middle">${yearGpa(p, s).toFixed(2)}</text>`).join('')}</svg>
      ${years.reverse().map(s => `<section class="gt"><h3>${s}학년 <small>평점 ${yearGpa(p, s).toFixed(2)}</small></h3><div class="gt-h"><span>과목명</span><span>학점</span><span>성적</span></div>${ALL_COURSES.filter(c => c.year === s && g[c.id] !== undefined).map(c => `<div><span>${esc(c.name)}</span><span>${c.credit}</span><b>${letter(g[c.id])}</b></div>`).join('')}</section>`).join('') || '<div class="empty">아직 받은 성적이 없어요.<br>단과대 e-class에서 시험을 보면 여기에 나와요.</div>'}</div>`);
  }

  /* 친구 찾기 → 친구 시간표 / 채팅 */
  function openFriends(mode) {
    const list = ctx.users().filter(u => u.uid !== uid());
    const p = page(`${pageHead(mode === 'chat' ? '새 채팅' : '친구 시간표')}<div class="pg-body"><label class="srch">${ICON.search}<input id="frQ" placeholder="이름으로 친구를 검색하세요" autocomplete="off"></label><div id="frL"></div></div>`);
    const draw = () => {
      const q = p.querySelector('#frQ').value.trim().toLowerCase(), l = list.filter(u => dn(u).toLowerCase().includes(q));
      p.querySelector('#frL').innerHTML = l.map(u => `<button class="fr" data-u="${esc(u.uid)}"><span class="mini"></span><b>${esc(dn(u))}</b><small>${collegeOf(u)?.name || '전공 미정'} ${yearLabel(progress(u))}</small></button>`).join('') || `<div class="empty">${list.length ? '찾는 친구가 없어요.' : '아직 가입한 친구가 없어요.'}</div>`;
      p.querySelectorAll('[data-u]').forEach(el => el.onclick = () => mode === 'chat' ? openRoom(el.dataset.u) : friendTable(el.dataset.u));
    };
    p.querySelector('#frQ').oninput = draw; draw();
  }
  function friendTable(id) {
    const u = ctx.users().find(u => u.uid === id); if (!u) return;
    const pr = progress(u), list = [...(pr.finished ? [] : pr.taking), ...customs(u)];
    const p = page(`${pageHead(`${dn(u)}의 시간표`, `<button class="hd-ic" data-dm aria-label="채팅하기">${ICON.chat}</button>`, `${collegeOf(u)?.name || ''} ${yearLabel(pr)}`)}<div class="pg-body">${gridHTML(list)}${list.length ? '' : '<p class="muted tt-msg">이번 학년에 담은 강의가 없어요.</p>'}</div>`, () => openFriends('timetable'));
    p.querySelector('[data-dm]').onclick = () => openRoom(id);
  }

  /* ---------- 강의 담기 ---------- */
  let add = null;
  const FILTERS = {
    area: ['전공/영역', [['', '전체'], ['lib', '교양'], ['major', '우리 단과대 전공']]],
    q: ['검색어'],
    sort: ['정렬', [['', '기본'], ['name', '이름순'], ['star', '별점순'], ['cnt', '담은 인원순']]],
    day: ['시간', [['', '전체'], ...DAYS.map((d, i) => [String(i), `${d}요일`])]],
    year: ['학년', [['now', '이번 학년'], ['', '전체'], ...[1, 2, 3, 4].map(y => [String(y), `${y}학년`])]],
  };
  function openAdd() {
    add = { area: '', q: '', sort: '', day: '', year: 'now', sel: null };
    const p = page(`<header class="add-head"><button class="hd-ic" data-pback aria-label="닫기">${ICON.x}</button><button class="o-pill" data-wiz>마법사</button><button class="o-pill" data-cust>직접 추가</button></header>
      <div class="add-grid" id="addG"></div><div class="f-row" id="addF"></div><div id="addL" class="add-list"></div>`, () => { add = null; closePage(); renderTimetable(); });
    p.querySelector('[data-wiz]').onclick = wizard; p.querySelector('[data-cust]').onclick = customForm;
    paintGrid(); paintFilters(); paintList();
  }
  const mineNow = () => progress(pf()).taking;
  function paintGrid() {
    const g = $('#addG'), y = g.scrollTop, sel = add.sel && courseById(add.sel), mine = mineNow();
    g.innerHTML = gridHTML([...mine, ...customs(pf())], sel && !mine.includes(sel) ? sel : null);
    g.scrollTop = sel ? Math.max(0, (sel.start - 9) * ROW - 20) : y;
    g.querySelectorAll('[data-cus]').forEach(el => el.onclick = () => askRemove(el.dataset.cus));
  }
  function paintFilters() {
    const f = $('#addF');
    f.innerHTML = Object.entries(FILTERS).map(([k, [n, o]]) => `<button data-f="${k}" class="${add[k] && add[k] !== 'now' ? 'on' : ''}">${n}: <b>${esc(o ? o.find(x => x[0] === add[k])[1] : add.q || '없음')}</b></button>`).join('');
    f.querySelectorAll('[data-f]').forEach(el => el.onclick = () => {
      const k = el.dataset.f, [n, o] = FILTERS[k], done = v => { add[k] = v; add.sel = null; if (k === 'q' && v && add.year === 'now') add.year = ''; ctx.closeSheet(); paintGrid(); paintFilters(); paintList(); };
      const b = ctx.sheet(`<h2>${n}</h2>${o ? `<div class="act-opts">${o.map(([v, t]) => `<button class="btn ${v === add[k] ? 'primary' : 'ghost'}" data-v="${v}">${t}</button>`).join('')}</div>` : `<form class="form"><input class="input" maxlength="20" placeholder="과목명이나 교수명" value="${esc(add.q)}"><button class="btn primary">찾기</button></form>`}`);
      b.querySelectorAll('[data-v]').forEach(x => x.onclick = () => done(x.dataset.v));
      const fm = b.querySelector('form'); if (fm) { fm.querySelector('input').focus(); fm.onsubmit = e => { e.preventDefault(); done(fm.querySelector('input').value.trim()); }; }
    });
  }
  const starOf = id => { const r = reviews.filter(r => r.course === id); return r.length ? r.reduce((s, x) => s + x.star, 0) / r.length : 0; };
  const cntOf = id => ctx.users().filter(u => u.courses?.[id] === 'enrolled' || u.grades?.[id] !== undefined).length;
  // 지금 담을 수 없으면 이유, 있으면 ''
  // more: 마법사가 함께 담으려고 골라 둔 강의
  function whyNot(c, more = [], load) {
    const p = pf(), pr = progress(p); if (more.length) { pr.taking = [...pr.taking, ...more]; pr.load = load; }
    if (p.grades?.[c.id] !== undefined) return `이미 들은 강의예요 (${letter(p.grades[c.id])})`;
    if (c.major && c.major !== p.major) return `${COLLEGES.find(x => x.id === c.major).name} 전공 학생만 들을 수 있어요`;
    if (pr.extra) return '모자란 졸업 학점은 단과대 e-class에서 신청해요';
    if (c.year !== pr.year || pr.finished) return `${c.year}학년에 듣는 강의예요`;
    const cb = creditBlock(p, pr, c); if (cb) return cb;
    const x = customs(p).find(x => x.day === c.day && x.start < c.start + c.len && c.start < x.start + x.len);
    return x ? `같은 시간에 '${x.name}' 일정이 있어요` : '';
  }
  function paintList() {
    const p = pf(), pr = progress(p), mine = new Set(mineNow().map(c => c.id)), q = add.q.toLowerCase();
    let l = add.year === 'now' ? coursesFor(p, pr.year) : coursesFor(p).filter(c => !add.year || c.year === +add.year);
    l = l.filter(c => (!add.area || (add.area === 'lib' ? !c.major : c.major)) && (!add.day || c.day === +add.day) && (!q || c.name.toLowerCase().includes(q) || courseInfo(c).prof.includes(q)));
    const stars = new Map(l.map(c => [c.id, starOf(c.id)])), cnts = new Map(l.map(c => [c.id, cntOf(c.id)]));
    l = [...l].sort({ '': (a, b) => a.sem - b.sem, name: (a, b) => a.name.localeCompare(b.name, 'ko'), star: (a, b) => stars.get(b.id) - stars.get(a.id), cnt: (a, b) => cnts.get(b.id) - cnts.get(a.id) }[add.sort]);
    const box = $('#addL');
    box.innerHTML = l.map(c => {
      const f = courseInfo(c), on = mine.has(c.id), sel = add.sel === c.id, why = sel && !on ? whyNot(c) : '', begun = p.att?.[c.id] || p.grades?.[c.id] !== undefined;
      return `<article class="lec ${sel ? 'sel' : ''}"><button data-c="${c.id}" aria-expanded="${sel}"><span class="lec-l"><b>${esc(c.name)}${on ? '<i>담음</i>' : ''}</b><span class="pf">${f.prof}</span><span>${f.when} / ${f.room}</span><span class="kd">${[`${c.year}학년`, f.kind, `${c.credit}학점`, f.code].map(t => `<span>${t}</span>`).join('')}</span></span>
        <span class="lec-r">${starBar(stars.get(c.id))}<span>담은 <b>${cnts.get(c.id)}</b></span><span>정원 <b>${COURSE_CAP}</b></span><i class="dot"></i></span></button>
        ${sel ? `<div class="lec-a">${on ? (begun ? '<span class="muted">수업을 시작해서 뺄 수 없어요</span>' : `<button class="o-pill" data-drop="${c.id}">시간표에서 빼기</button>`) : why ? `<span class="muted">${esc(why)}</span>` : `<button class="o-pill red" data-enroll="${c.id}">시간표에 추가</button>`}<button class="o-pill" data-rv="${c.id}">강의평</button></div>` : ''}</article>`;
    }).join('') || '<div class="empty">조건에 맞는 강의가 없어요.</div>';
    box.querySelectorAll('[data-c]').forEach(el => el.onclick = () => { add.sel = add.sel === el.dataset.c ? null : el.dataset.c; paintGrid(); paintList(); });
    box.querySelectorAll('[data-rv]').forEach(el => el.onclick = () => { revCourse = el.dataset.rv; add = null; setTab('reviews'); });
    const go = (k, v, msg) => box.querySelectorAll(`[data-${k}]`).forEach(el => el.onclick = async () => { el.disabled = true; if (await ctx.act({ set: { [`courses.${el.dataset[k]}`]: v } })) { toast(msg); await settle(); if (add) { add.sel = null; paintGrid(); paintList(); } } else el.disabled = false; });
    go('enroll', 'enrolled', '시간표에 추가했어요'); go('drop', null, '시간표에서 뺐어요');
  }
  const settle = () => new Promise(r => setTimeout(r, 30)); // 저장한 값이 내 정보에 들어온 다음 다시 그림
  // 마법사: 필수 교양부터 채우고, 남는 학점만큼 전공을 담음
  function wizard() {
    const pr = progress(pf());
    if (pr.finished) return toast('지금은 담을 강의가 없어요');
    const mine = new Set(pr.taking.map(c => c.id)), pick = []; let load = pr.load;
    for (const c of coursesFor(pf(), pr.year).sort((a, b) => !!b.must - !!a.must)) if (!mine.has(c.id) && load + c.credit <= MAX_CREDIT && !whyNot(c, pick, load)) { pick.push(c); load += c.credit; }
    if (!pick.length) return toast(pr.load ? '이미 시간표가 꽉 찼어요' : '직접 추가한 일정과 겹쳐서 담을 강의가 없어요');
    const b = ctx.sheet(`<h2>마법사</h2><p class="act-text">필수 교양부터 ${load}학점까지 채웠어요.</p>${pick.map(c => `<div class="wz"><b>${esc(c.name)}</b><small>${courseInfo(c).kind} · ${courseInfo(c).when} · ${c.credit}학점</small></div>`).join('')}<button class="btn primary wide" data-ok style="margin-top:14px">이대로 담기</button>`);
    b.querySelector('[data-ok]').onclick = async e => { e.target.disabled = true; if (await ctx.act({ set: Object.fromEntries(pick.map(c => [`courses.${c.id}`, 'enrolled'])) })) { ctx.closeSheet(); toast(`${pick.length}과목을 담았어요`); await settle(); if (add) { add.sel = null; paintGrid(); paintList(); } } };
  }
  function customForm() {
    if (customs(pf()).length >= 10) return toast('직접 추가는 10개까지 할 수 있어요');
    const hours = Array.from({ length: 14 }, (_, i) => i + 9), opt = (a, f) => a.map(v => `<option value="${v}">${f(v)}</option>`).join('');
    const b = ctx.sheet(`<h2>직접 추가</h2><p class="muted">약속이나 모임도 넣을 수 있어요. 친구가 내 시간표를 볼 때 같이 보여요.</p><form class="form" style="margin-top:12px"><input class="input" name="n" maxlength="20" placeholder="이름" required><input class="input" name="p" maxlength="20" placeholder="장소 (안 적어도 돼요)">
      <div class="cf"><select class="input" name="d" aria-label="요일">${opt([0, 1, 2, 3, 4], d => `${DAYS[d]}요일`)}</select><select class="input" name="s" aria-label="시작">${opt(hours.slice(0, 13), h => `${h}:00`)}</select><select class="input" name="e" aria-label="끝">${opt(hours.slice(1), h => `${h}:00`)}</select></div><button class="btn primary">추가</button></form>`);
    const f = b.querySelector('form');
    f.onsubmit = async e => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f)), x = { id: 't' + Date.now().toString(36), name: v.n.trim(), place: v.p.trim(), day: +v.d, start: +v.s, len: v.e - v.s };
      if (!x.name) return toast('이름을 적어 주세요'); if (x.len < 1) return toast('끝나는 시간이 시작보다 늦어야 해요');
      const hit = [...mineNow(), ...customs(pf())].find(c => c.day === x.day && c.start < x.start + x.len && x.start < c.start + c.len);
      if (hit) return toast(`같은 시간에 '${hit.name}'이(가) 있어요`);
      if (await ctx.act({ set: { tt: [...(pf().tt || []), x] } })) { ctx.closeSheet(); toast('시간표에 추가했어요'); await settle(); if (add) paintGrid(); }
    };
  }

  /* ---------- 게시판 ---------- */
  // 익명은 aid(예전 글은 uid)로 같은 사람을 묶어 익명1·익명2… 로 보여 줌
  const anonKey = x => x.aid || x.uid;
  let reveal = { pid: null, map: new Map() }, mine = { pid: null, aid: null }, myPosts = null, commentsUnsub = null;
  const stopComments = () => { if (commentsUnsub) { commentsUnsub(); commentsUnsub = null; } };
  function realName(x) { // 관리자에게만: 익명 글의 실제 작성자
    if (!admin() || !x.anon) return '';
    if (x.aid) return reveal.map.get(x.aid)?.name || '';
    const u = ctx.users().find(u => u.uid === x.uid); return u ? dn(u) : '';
  }
  function authorLabel(x, opKey, anonMap) {
    if (!x.anon) return { name: x.author, sub: x.authorTitle ? titleOf({ title: x.authorTitle }) : '' };
    const real = realName(x), tag = real ? ` (${real})` : '';
    if (anonKey(x) === opKey) return { name: '익명(글쓴이)' + tag, op: true };
    if (!anonMap.has(anonKey(x))) anonMap.set(anonKey(x), anonMap.size + 1);
    return { name: `익명${anonMap.get(anonKey(x))}` + tag };
  }
  const postHTML = (p, showBoard) => `<button class="post" data-pid="${esc(p.id)}"><h4>${esc(p.title)}</h4><p>${esc(p.body)}</p>
    <div class="meta">${(p.likes || []).length ? `<span class="lk">${ICON.heart}${p.likes.length}</span>` : ''}${p.commentCount ? `<span class="cm">${ICON.chat}${p.commentCount}</span>` : ''}<span>${ago(p.createdAt)}</span><span class="bar1">${esc(p.anon ? '익명' : p.author)}</span>${showBoard ? `<span class="by">${boardOf(p).name}</span>` : ''}</div></button>`;
  const canWrite = b => !b.adminOnly || admin();
  const LISTS = { mine: '내가 쓴 글', scrap: '스크랩', hot: 'HOT 게시판' };
  function renderBoard() {
    const root = $('#postList'), v = board.v;
    $('#writeBtn').hidden = !(v === 'list' && !LISTS[board.b] && canWrite(BOARDS.find(b => b.id === board.b)));
    if (v !== 'detail') { $('#cboxSlot').innerHTML = ''; stopComments(); }
    ({ menu: boardMenu, list: boardList, search: boardSearch, write: boardWrite, detail: boardDetail })[v](root);
  }
  const toMenu = () => { board = { v: 'menu' }; renderBoard(); };
  const bindPosts = root => root.querySelectorAll('[data-pid]').forEach(el => el.onclick = () => { board = { v: 'detail', pid: el.dataset.pid, from: board }; renderBoard(); });
  const goSearch = () => { board = { v: 'search', q: '' }; renderBoard(); };
  function boardMenu(root) {
    head(COMMUNITY_NAME, '게시판', act('hSearch', 'search', '글 검색')); $('#hSearch').onclick = goSearch;
    const row = (id, icon, name, desc = '', isNew = false) => `<button class="bd" data-b="${id}">${icon}<b>${name}</b>${isNew ? '<i>N</i>' : ''}<small>${desc}</small></button>`;
    root.innerHTML = `<section class="hbox">${row('mine', ICON.pen, '내가 쓴 글')}${row('scrap', ICON.star, '스크랩')}${row('hot', ICON.fire, 'HOT 게시판', `공감 ${HOT}개를 받은 글`)}</section>
      <section class="hbox">${BOARDS.map(b => row(b.id, ICON[b.icon], b.name, b.desc, posts.some(p => boardOf(p) === b && Date.now() - p.createdAt < 864e5))).join('')}</section>
      <section class="hbox">${row('reviews', ICON.star, '강의평', '들은 강의를 별점으로')}</section>`;
    root.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { if (el.dataset.b === 'reviews') { revCourse = null; return setTab('reviews'); } myPosts = null; board = { v: 'list', b: el.dataset.b }; renderBoard(); });
  }
  function boardList(root) {
    const id = board.b, b = BOARDS.find(x => x.id === id);
    head(APP_NAME, LISTS[id] || b.name, act('hSearch', 'search', '글 검색'), { back: toMenu }); $('#hSearch').onclick = goSearch;
    let l;
    if (id === 'hot') l = posts.filter(p => (p.likes || []).length >= HOT);
    else if (id === 'scrap') l = posts.filter(p => (pf().scrap || []).includes(p.id));
    else if (id === 'mine') {
      if (!myPosts) { // 익명 글은 내 익명 번호와 맞춰 봐야 내 글인지 알 수 있음
        root.innerHTML = '<div class="empty">불러오는 중…</div>'; const at = board;
        Promise.all(posts.filter(p => p.aid && !isBait(p)).map(async p => await api().myAid(p.id) === p.aid ? p.id : null)).then(ids => { myPosts = new Set(ids); if (board === at && tab === 'board') renderBoard(); });
        return;
      }
      l = posts.filter(p => p.uid === uid() || myPosts.has(p.id));
    } else l = posts.filter(p => boardOf(p).id === id);
    root.innerHTML = l.map(p => postHTML(p, !!LISTS[id])).join('') || `<div class="empty">${{ hot: `공감 ${HOT}개를 받은 글이 여기에 모여요.`, scrap: '스크랩한 글이 없어요.', mine: '아직 쓴 글이 없어요.', info: '아직 올라온 공지가 없어요.' }[id] || '아직 글이 없어요. 첫 글을 써 보세요!'}</div>`;
    bindPosts(root);
  }
  function boardSearch(root) {
    head(APP_NAME, '글 검색', '', { back: toMenu });
    if (!$('#pq')) { root.innerHTML = `<label class="srch">${ICON.search}<input id="pq" placeholder="제목이나 내용" autocomplete="off"></label><div id="pqL"></div>`; $('#pq').value = board.q; $('#pq').oninput = e => { board.q = e.target.value; draw(); }; $('#pq').focus(); }
    const draw = () => { const q = board.q.trim().toLowerCase(), l = q ? posts.filter(p => (p.title + ' ' + p.body).toLowerCase().includes(q)) : []; $('#pqL').innerHTML = l.map(p => postHTML(p, true)).join('') || `<div class="empty">${q ? '찾는 글이 없어요.' : '최근 글 100개 안에서 찾아요.'}</div>`; bindPosts($('#pqL')); };
    draw();
  }
  function boardWrite(root) {
    const b = BOARDS.find(x => x.id === board.b), back = () => { board = { v: 'list', b: b.id }; renderBoard(); };
    head(b.name, '글 쓰기', '', { back });
    root.innerHTML = `<form class="form" id="postForm"><input class="input" id="ptitle" maxlength="60" placeholder="제목" required><textarea id="pbody" maxlength="2000" placeholder="내용을 입력하세요" required></textarea>
      <div class="write-head">${b.adminOnly ? '<small class="muted">내 이름으로 올라가요</small>' : `<label class="anon"><input type="checkbox" id="panon" checked ${b.id === 'secret' ? 'disabled' : ''}> 익명</label>`}<button class="btn primary small" type="submit">완료</button></div></form>`;
    $('#postForm').onsubmit = async e => {
      e.preventDefault(); const title = $('#ptitle').value.trim(), body = $('#pbody').value.trim(), btn = e.target.querySelector('[type=submit]');
      if (!title || !body) return; btn.disabled = true;
      try { await api().addPost({ title, body, board: b.id, anon: !!$('#panon')?.checked, author: dn(pf()), authorTitle: pf().title || '' }); back(); toast('글을 올렸어요'); }
      catch (x) { toast(x.message); btn.disabled = false; }
    };
  }
  function boardDetail(root) {
    const bindDel = remove => {
      const del = root.querySelector('[data-del]'); if (!del) return;
      del.onclick = () => {
        if (del.dataset.sure) remove().then(() => { if (board.pid === p.id) back(); toast('삭제했어요'); }).catch(e => toast(e.message));
        else { del.dataset.sure = 1; del.textContent = '한 번 더 누르면 삭제'; del.classList.add('danger'); }
      };
    };
    const from = board.from, back = () => { if (from === 'home') { board = { v: 'menu' }; setTab('home'); } else { board = from || { v: 'menu' }; renderBoard(); } };
    const p = posts.find(x => x.id === board.pid);
    if (!p) return back();
    const past = isOld(p), bait = isBait(p) || past, liked = (p.likes || []).includes(uid()), scraps = pf().scrap || [], saved = scraps.includes(p.id);
    const a = authorLabel(p, anonKey(p), new Map());
    head(APP_NAME, boardOf(p).name, '', { back });
    if (!bait && reveal.pid !== p.id) { reveal = { pid: p.id, map: new Map() }; if (admin()) api().anonAuthors(p.id).then(m => { if (reveal.pid === p.id) { reveal.map = m; if (board.pid === p.id) renderBoard(); } }).catch(e => console.warn(e)); }
    if (!bait && mine.pid !== p.id) { mine = { pid: p.id, aid: null }; if (p.aid) api().myAid(p.id).then(aid => { if (mine.pid === p.id && aid) { mine.aid = aid; if (board.pid === p.id) renderBoard(); } }); }
    const isMine = p.uid === uid() || (p.aid && mine.aid === p.aid), keepDraft = $('#cinput')?.value || '', keepAnon = $('#canon')?.checked ?? true, focus = document.activeElement?.id === 'cinput';
    root.innerHTML = `<article class="detail"><div class="who"><span class="mini"></span><div>${esc(p.anon ? '익명' + (realName(p) ? ` (${realName(p)})` : '') : a.name)} ${a.sub ? `<span class="title-chip">${esc(a.sub)}</span>` : ''}<br><small>${md(p.createdAt)} ${hm(p.createdAt)}</small></div></div>
      <h2>${esc(p.title)}</h2><div class="body">${esc(p.body)}</div>
      <div class="meta"><span class="lk">${ICON.heart}${(p.likes || []).length}</span><span class="cm">${ICON.chat}${p.commentCount || 0}</span></div>
      ${past && admin() ? '<div class="acts"><button class="pill" data-del style="margin-left:auto">삭제</button></div>' : ''}${bait ? '' : `<div class="acts"><button class="pill ${liked ? 'on' : ''}" data-like>${ICON.heart}공감</button><button class="pill ${saved ? 'on' : ''}" data-scrap>${ICON.star}스크랩</button>${isMine || admin() ? '<button class="pill" data-del style="margin-left:auto">삭제</button>' : ''}</div>`}</article>
      ${past ? '' : bait ? '<p class="muted" style="padding:14px 0">글쓴이가 댓글을 닫아 둔 글이에요.</p>' : '<div id="comments"></div>'}`;
    if (bait) $('#cboxSlot').innerHTML = '';
    bindDel(past ? () => api().deleteNotice(p.id.slice(7)) : () => api().deletePost(p.id));
    if (bait) return stopComments();
    const secret = p.board === 'secret';
    $('#cboxSlot').innerHTML = `<form class="cbox" id="cform"><div class="field"><label class="anon"><input type="checkbox" id="canon" ${keepAnon || secret ? 'checked' : ''} ${secret ? 'disabled' : ''}> 익명</label><input type="text" id="cinput" maxlength="500" placeholder="댓글을 입력하세요" autocomplete="off"><button class="send" aria-label="등록">${ICON.send}</button></div></form>`;
    $('#cinput').value = keepDraft; if (focus) $('#cinput').focus();
    root.querySelector('[data-like]').onclick = () => api().toggleLike(p.id, liked).catch(e => toast(e.message));
    root.querySelector('[data-scrap]').onclick = async () => { if (await ctx.act({ set: { scrap: saved ? scraps.filter(x => x !== p.id) : [...scraps, p.id].slice(-100) } })) { toast(saved ? '스크랩을 취소했어요' : '스크랩했어요'); await settle(); if (board.pid === p.id && board.v === 'detail') renderBoard(); } };
    $('#cform').onsubmit = async e => {
      e.preventDefault(); const body = $('#cinput').value.trim(); if (!body) return;
      const anon = $('#canon').checked; $('#cinput').value = '';
      try { await api().addComment(p.id, { body, anon, author: dn(pf()), authorTitle: pf().title || '' }); } catch (x) { toast(x.message); $('#cinput').value = body; }
    };
    stopComments();
    const off = api().onComments(p.id, cs => {
      const box = $('#comments'); if (!box || board.pid !== p.id) return;
      const map = new Map();
      box.innerHTML = cs.map(c => { const l = authorLabel(c, anonKey(p), map); return `<div class="comment"><div class="who"><span class="mini"></span><div><span class="${l.op ? 'op' : ''}">${esc(l.name)}</span> ${l.sub ? `<span class="title-chip">${esc(l.sub)}</span>` : ''}</div></div><div class="txt">${esc(c.body)}</div><small>${md(c.createdAt)} ${hm(c.createdAt)}</small></div>`; }).join('');
    });
    commentsUnsub = () => off && off();
  }
  $('#writeBtn').onclick = () => { board = { v: 'write', b: board.b }; renderBoard(); };

  /* ---------- 채팅 (1:1) ---------- */
  function renderChat() {
    head(COMMUNITY_NAME, '채팅', act('chNew', 'plus', '새 채팅')); $('#chNew').onclick = () => openFriends('chat');
    const box = $('#ctab-chat');
    box.innerHTML = chats.map(c => { const o = c.members.find(m => m !== uid()), u = ctx.users().find(u => u.uid === o); return `<button class="ch ${unread(c) ? 'new' : ''}" data-u="${esc(o)}"><span class="mini"></span><span class="ch-m"><b>${esc(u ? dn(u) : '알 수 없는 친구')}</b><span>${esc(c.last)}</span></span><span class="ch-r"><small>${ago(c.at)}</small>${unread(c) ? '<i>N</i>' : ''}</span></button>`; }).join('') || '<div class="empty">아직 채팅이 없어요.<br>오른쪽 위 +를 눌러 친구에게 말을 걸어 보세요.</div>';
    box.querySelectorAll('[data-u]').forEach(el => el.onclick = () => openRoom(el.dataset.u));
  }
  function openRoom(other) {
    if (tab !== 'chat') setTab('chat');
    const u = ctx.users().find(u => u.uid === other), cid = [uid(), other].sort().join('_');
    const p = page(`${pageHead(u ? dn(u) : '알 수 없는 친구', '', '채팅')}<div class="msgs" id="msgs"></div><form class="cbox dm" id="mform"><div class="field"><input type="text" id="minput" maxlength="500" placeholder="메시지를 입력하세요" autocomplete="off"><button class="send" aria-label="보내기">${ICON.send}</button></div></form>`);
    p.querySelector('#mform').onsubmit = async e => {
      e.preventDefault(); const i = $('#minput'), text = i.value.trim(); if (!text) return; i.value = '';
      try { await api().sendMessage(other, text); } catch (x) { toast(x.message); i.value = text; }
    };
    const off = api().onMessages(cid, ms => {
      const box = $('#msgs'); if (!box) return; let day = '';
      box.innerHTML = ms.map(m => { const d = md(m.at), h = d !== day ? `<p class="mday">${d}</p>` : ''; day = d; return `${h}<div class="msg ${m.uid === uid() ? 'me' : ''}"><span>${esc(m.text)}</span><small>${hm(m.at)}</small></div>`; }).join('') || '<div class="empty">첫 메시지를 보내 보세요.</div>';
      box.scrollTop = box.scrollHeight;
      const c = chats.find(c => c.id === cid); if (c && unread(c)) api().readChat(cid).catch(e => console.warn(e));
    });
    pageOff = () => { off && off(); const c = chats.find(c => c.id === cid); if (c && unread(c)) api().readChat(cid).catch(e => console.warn(e)); };
  }

  /* ---------- 강의평 ---------- */
  let revCourse = null, revQ = '';
  function renderReviews() {
    const box = $('#ctab-reviews'), c = revCourse && courseById(revCourse), avg = c ? starOf(c.id) : 0, done = id => reviews.some(r => r.id === `${id}_${uid()}`);
    head(c ? courseInfo(c).prof : COMMUNITY_NAME, c ? c.name : '강의평', '', { back: () => { if (revCourse) { revCourse = null; renderReviews(); } else setTab('home'); } });
    const todo = ALL_COURSES.filter(x => pf().grades?.[x.id] !== undefined && !done(x.id) && (!c || x === c));
    let star = 5;
    box.innerHTML = `${c ? `<div class="rv-top"><b>${avg ? avg.toFixed(1) : '-'}</b>${starBar(avg)}<small>강의평 ${reviews.filter(r => r.course === c.id).length}개</small></div>` : `<label class="srch">${ICON.search}<input id="rvQ" placeholder="과목명이나 교수명으로 검색" autocomplete="off"></label>`}
      ${todo.length ? `<form class="form rev-form" id="revForm">${c ? '' : `<select class="input" id="revC" aria-label="과목">${todo.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>`}
        <div class="stars">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-st="${i}" class="on" aria-label="별점 ${i}">★</button>`).join('')}</div><input class="input" id="revT" maxlength="100" placeholder="한 줄 강의평"><button class="btn primary">남기기</button></form>` : c ? '' : '<p class="muted" style="margin:12px 0">시험까지 본 과목이 있으면 강의평을 남길 수 있어요.</p>'}<div id="rvL"></div>`;
    const draw = () => {
      const q = c ? '' : revQ.trim().toLowerCase(), l = reviews.filter(r => { const x = courseById(r.course); return c ? r.course === c.id : !q || (x && (x.name.toLowerCase().includes(q) || courseInfo(x).prof.includes(q))); });
      $('#rvL').innerHTML = l.map(r => { const x = courseById(r.course); return `<article class="comment rv">${starBar(r.star)}${c ? '' : `<button data-c="${esc(r.course)}">${esc(x ? `${x.name} : ${courseInfo(x).prof}` : '없어진 강의')}</button>`}<div class="txt">${esc(r.text)}</div><small>${esc(r.author)} · ${ago(r.createdAt)}</small>${r.uid === uid() || admin() ? `<button class="rdel" data-rdel="${esc(r.id)}">삭제</button>` : ''}</article>`; }).join('') || `<div class="empty">${q ? '찾는 강의평이 없어요.' : '아직 강의평이 없어요.'}</div>`;
      $$('#rvL [data-c]').forEach(el => el.onclick = () => { if (courseById(el.dataset.c)) { revCourse = el.dataset.c; renderReviews(); } });
      $$('#rvL [data-rdel]').forEach(el => el.onclick = () => api().deleteReview(el.dataset.rdel).catch(e => toast(e.message)));
    };
    draw();
    if ($('#rvQ')) { $('#rvQ').value = revQ; $('#rvQ').oninput = e => { revQ = e.target.value; draw(); }; }
    box.querySelectorAll('[data-st]').forEach(el => el.onclick = () => { star = +el.dataset.st; box.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', +x.dataset.st <= star)); });
    const f = $('#revForm');
    if (f) f.onsubmit = async e => {
      e.preventDefault(); const text = $('#revT').value.trim(); if (text.length < 2) return toast('한 줄만 적어 주세요');
      document.activeElement?.blur();
      try { await api().addReview({ course: c ? c.id : $('#revC').value, star, text, author: dn(pf()) }); toast('강의평을 남겼어요'); renderReviews(); } catch (x) { toast(x.message); }
    };
  }

  /* ---------- 이클래스: 하루 한 문제 ---------- */
  let eclassDone = '';
  function renderEclass() {
    head(COMMUNITY_NAME, '이클래스');
    const box = $('#ctab-eclass'), did = dayN(pf(), 'eclass'), pool = Object.values(QUIZ).flat();
    let h = 0; for (const c of today()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const [q, opts, a] = pool[h % pool.length];
    box.innerHTML = `<div class="eclass"><small>${today()} · 오늘의 퀴즈</small><h3>Q. ${esc(q)}</h3>${opts.map((o, i) => `<button class="btn ghost wide ${did && i === a ? 'ans' : ''}" data-i="${i}" ${did ? 'disabled' : ''}>${i + 1}. ${esc(o)}</button>`).join('')}
      <p class="muted">${did ? `${eclassDone || '오늘 문제를 풀었어요.'} 내일 새 문제가 와요. 지금까지 ${pf().cnt?.eclass || 0}일 참여했어요.` : '맞히면 300코인과 지식 +1, 틀려도 100코인을 받아요.'}</p></div>`;
    if (!did) box.querySelectorAll('[data-i]').forEach(el => el.onclick = async () => {
      box.querySelectorAll('[data-i]').forEach(x => x.disabled = true);
      const ok = +el.dataset.i === a; eclassDone = ok ? '정답이에요!' : '아쉽지만 틀렸어요.';
      if (await ctx.act({ coins: ok ? 300 : 100, inc: { 'cnt.eclass': 1, ...(ok ? { 'stat.know': 1 } : {}) }, day: 'eclass' })) toast(ok ? '정답! +300코인' : '오답… +100코인');
      if (tab === 'eclass') renderEclass();
    });
  }
  return { start, open, close, refresh, chat: id => { setTab('chat'); openRoom(id); },
    notices: cb => { onInfo = cb; const had = live; goLive(); if (had) cb(infoPosts()); },
    info: pid => { board = pid ? { v: 'detail', pid, from: 'home' } : { v: 'list', b: 'info' }; setTab('board'); } };
}
