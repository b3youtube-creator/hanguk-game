import { firebaseConfig, EMAIL_DOMAIN } from './config.js';
import { createLocalApi } from './api-local.js';
import { PLACES, MAP, ITEMS, COURSES, DAYS, COMMUNITY_NAME, SUBJECT_NAMES } from './data.js';
import { quizMenu, puzzleMenu, playQuiz } from './games.js';
import { OPTIONS, LABELS, PICK, normalize, randomAvatar, canvasFor, draw as drawAvatar, W as AW, H as AH } from './avatar.js';
import { openFieldScene } from './field.js';
import { openMainHall, openLibrary, openCafe, openDorm, openClassroom, openHomework, openOffice, openShelf, openNotebook, pickRoom, capOf, progress, yearLabel } from './places.js';
import { sprHTML } from './furniture.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const itemById = id => ITEMS.find(i => i.id === id);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ago = t => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return '방금';
  if (s < 3600) return `${s / 60 | 0}분 전`;
  if (s < 86400) return `${s / 3600 | 0}시간 전`;
  const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`;
};

let api, me = null, profile = null, unsubs = [];
const dn = u => (u && (u.name || u.id)) || '?'; // 화면에 보이는 닉네임
const titleOf = p => { const t = itemById(p?.title); return t ? t.name.replace('칭호: ', '') : ''; };

/* ---------- 공용 UI ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2000);
}
function openSheet(html) { $('#sheetBody').innerHTML = html; $('#sheet').classList.toggle('over', !$('#full').hidden); $('#sheet').hidden = false; return $('#sheetBody'); }
function closeSheet() { $('#sheet').hidden = true; $('#sheetBody').innerHTML = ''; if (noticeUnsub) { noticeUnsub(); noticeUnsub = null; } }
function openFull() { closeSheet(); $('#full').hidden = false; return $('#fullBody'); }
function closeFull() { $('#full').hidden = true; $('#fullBody').innerHTML = ''; }
$('#sheetX').onclick = closeSheet;
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };

async function earn(n) {
  try { await api.addCoins(me.uid, n); const c = $('.coin-chip'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  catch (e) { toast(e.message); }
}
const ctx = {
  get api() { return api; }, me: () => me, profile: () => profile || {},
  openFull, closeFull, toast, earn,
  passCourse: c => api.updateProfile(me.uid, { [`courses.${c.id}`]: 'passed' }),
  settings: () => settings, users: () => users,
  openClassroom: () => openClassroom(ctx), openHomework: () => openHomework(ctx), openOffice: () => openOffice(ctx),
  openShelf: () => openShelf(ctx), quiz: () => quizMenu(ctx), openNotebook: () => openNotebook(ctx),
  exam: c => playQuiz(ctx, { subject: c.subject, exam: c }),
  shop: (id, tab) => { if (tab) shopTab[id] = tab; shopMode[id] = tab === 'room' ? 'upgrade' : 'catalog'; renderShop(id); },
};
let settings = { maxYear: 1 }, users = [];

/* ---------- 시작 ---------- */
async function boot() {
  const t0 = Date.now();
  if (firebaseConfig) {
    try {
      const { createFirebaseApi } = await import('./api-firebase.js');
      api = await createFirebaseApi(firebaseConfig, EMAIL_DOMAIN);
    } catch (e) {
      console.error(e);
      $('#splash').insertAdjacentHTML('beforeend', '<p class="err">서버에 연결하지 못했어요. 인터넷을 확인하고 새로고침해 주세요.</p>');
      return;
    }
  } else {
    api = createLocalApi();
    $('#demoNote').hidden = false;
  }
  let first = true;
  api.onAuth(async u => {
    if (first) { first = false; const wait = 1400 - (Date.now() - t0); if (wait > 0) await new Promise(r => setTimeout(r, wait)); }
    unsubs.forEach(f => f && f()); unsubs = [];
    me = u;
    if (u) enterApp(); else showScreen('login');
  });
}
function showScreen(id) { $$('.screen').forEach(s => s.classList.toggle('show', s.id === id)); }

/* ---------- 01 로그인 ---------- */
let signup = false;
$('#toggleMode').onclick = () => {
  signup = !signup;
  $('#loginTitle').textContent = signup ? '처음 오셨네요! 밴드 닉네임으로 가입해요' : '로그인';
  $('#loginBtn').textContent = signup ? '가입하고 시작하기' : '로그인';
  $('#toggleMode').textContent = signup ? '이미 가입했어요' : '처음이에요? 가입하기';
  $('#lpw').autocomplete = signup ? 'new-password' : 'current-password';
  $('#loginErr').textContent = '';
};
$('#loginForm').onsubmit = async e => {
  e.preventDefault();
  const id = $('#lid').value.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(), pw = $('#lpw').value;
  const err = $('#loginErr');
  if (!id) { err.textContent = '밴드 닉네임을 적어 주세요.'; return; }
  if ([...id].length > 12 || new TextEncoder().encode(id).length > 36) { err.textContent = '닉네임이 너무 길어요. 12자(한글) 안으로 적어 주세요.'; return; }
  if (pw.length < 6) { err.textContent = '비밀번호는 6자 이상이어야 해요.'; return; }
  err.textContent = ''; $('#loginBtn').disabled = true;
  try { signup ? await api.register(id, pw) : await api.login(id, pw); $('#lpw').value = ''; }
  catch (x) { err.textContent = x.message; }
  finally { $('#loginBtn').disabled = false; }
};

/* ---------- 02 메인 ---------- */
function enterApp() {
  showScreen('app');
  setTab('home');
  renderCampus();
  let askedAvatar = false;
  unsubs.push(api.onSettings(v => { settings = { maxYear: 1, ...v }; if ($('#view-me').classList.contains('show')) renderMe(); }));
  unsubs.push(api.onUsers(v => { users = v; }));
  unsubs.push(api.onProfile(me.uid, p => {
    profile = p;
    if (!p.avatar && !askedAvatar) { askedAvatar = true; setTimeout(() => openEditor(true), 300); }
    $('#hudName').textContent = dn(p);
    $('#hudTitle').textContent = titleOf(p);
    $('#hudCoins').textContent = (p.coins || 0).toLocaleString();
    if ($('#view-me').classList.contains('show')) renderMe();
    if (!$('#community').hidden && curCtab === 'timetable') renderTimetable();
    if (!$('#community').hidden && curCtab === 'games') renderGames();
    if (openShop) renderShop(openShop);
  }));
}

// 원본 그림 기준 % → 위로 늘린 지도 기준 %
const mapY = y => y, mapH = h => h;
function renderCampus() {
  const c = $('#campus');
  c.querySelectorAll('.spot,.sprite').forEach(s => s.remove());
  c.insertAdjacentHTML('beforeend', PLACES.map(p => {
    const pos = `left:${p.x}%;top:${mapY(p.y)}%;width:${p.w}%;height:${mapH(p.h)}%`;
    return (p.sprite ? `<img class="sprite" src="${p.sprite}" alt="" style="${pos}">` : '') +
      `<button class="spot${p.sprite || p.pinUp ? ' has-sprite' : ''}" data-place="${p.id}" style="${pos}" aria-label="${p.name}"><span class="pin">${p.name}</span></button>`;
  }).join(''));
  c.querySelectorAll('.spot').forEach(el => el.onclick = e => { if (dragMoved) { e.preventDefault(); return; } openPlace(PLACES.find(p => p.id === el.dataset.place)); });
  // 처음엔 캠퍼스 가운데가 보이게
  requestAnimationFrame(() => {
    const s = $('#campusScroll');
    s.scrollTop = (s.scrollHeight - s.clientHeight) / 2;
    s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2;
  });
}
addEventListener('resize', () => { const s = $('#campusScroll'); s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2; });
// 마우스로 끌어서 지도 움직이기 (휴대폰은 손가락으로 그냥 스크롤)
let dragMoved = false;
{
  const s = $('#campusScroll');
  let st = null;
  s.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; st = { x: e.clientX, y: e.clientY, l: s.scrollLeft, t: s.scrollTop }; dragMoved = false; });
  addEventListener('pointermove', e => {
    if (!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) { dragMoved = true; s.classList.add('drag'); }
    s.scrollTop = st.t - dy;
  });
  addEventListener('pointerup', () => { st = null; s.classList.remove('drag'); setTimeout(() => dragMoved = false, 0); });
}

function placeThumb(p) {
  if (p.thumb) return `<div class="place-thumb" style="background-image:url(${p.thumb});background-size:80%;background-position:center"></div>`;
  // 캠퍼스 그림에서 해당 건물 부분을 잘라 보여 줌
  const bs = `${100 / p.w * 100}% ${100 / p.h * 100}%`;
  const bp = `${p.x / (100 - p.w || 1) * 100}% ${p.y / (100 - p.h || 1) * 100}%`;
  return `<div class="place-thumb" style="--bs:${bs};--bp:${bp}"></div>`;
}

function openPlace(p) {
  if (p.action === 'shop') return renderShop(p.shop, p);
  if (p.action === 'notice') return renderNotices();
  if (p.action === 'hall') return openMainHall(ctx);
  if (p.action === 'library') return openLibrary(ctx);
  if (p.action === 'cafe') return openCafe(ctx);
  if (p.action === 'dorm') return openDorm(ctx);
  if (p.action === 'field') return openFieldScene(ctx, { onPuzzle: () => puzzleMenu(ctx), onEdit: openEditor });
  const btn = { timetable: '시간표 보기', room: '내 방 들어가기', quiz: '퀴즈 풀기', puzzle: '퍼즐 하기' }[p.action];
  const b = openSheet(`
    <div class="place-head">${placeThumb(p)}<div><h2>${p.name}</h2><div class="muted">${p.desc}</div></div></div>
    <button class="btn primary wide" data-go>${btn}</button>`);
  b.querySelector('[data-go]').onclick = () => {
    if (p.action === 'quiz') quizMenu(ctx);
    else if (p.action === 'puzzle') puzzleMenu(ctx);
    else if (p.action === 'timetable') { closeSheet(); openCommunity('timetable'); }
  };
}

/* 기숙사 층별 호실 현황 (빈 자리는 연하게) */
function dormDirectory() {
  let h = '<h3 class="dir-h">기숙사 호실 현황</h3>';
  for (let f = 1; f <= 4; f++) {
    const cap = capOf(f);
    h += `<div class="dir-floor"><b>${f}층 · ${cap}인실</b>`;
    for (let r = 1; r <= 4; r++) {
      const p = users.filter(u => u.dorm && u.dorm.floor === f && u.dorm.room === r).sort((a, b) => a.dorm.bed - b.dorm.bed);
      h += `<div class="dir-room ${p.length ? '' : 'dr-empty'} ${p.length >= cap ? 'dr-full' : ''}"><span>${f}0${r}호</span><em>${p.length}/${cap}</em><small>${p.length ? esc(p.map(dn).join(', ')) : '빈 방'}</small></div>`;
    }
    h += '</div>';
  }
  return h;
}
/* 상점 (편의점, 카페) */
let openShop = null;
const SHOP_TABS = [['room', '방 업그레이드', i => i.type === 'room'], ['food', '음식', i => i.type === 'consumable'],
  ['chair', '의자', i => i.cat === 'chair'], ['sofa', '소파', i => i.cat === 'sofa'], ['storage', '수납장', i => i.cat === 'storage'], ['window', '창문', i => i.cat === 'window'], ['rug', '카펫', i => i.cat === 'rug'], ['wallprop', '벽 장식', i => i.cat === 'wallprop'], ['furn', '탁자·기타', i => i.cat === 'furn'],
  ['bed', '침대', i => i.type === 'bed'], ['desk', '책상', i => i.type === 'desk'], ['prop', '소품', i => i.cat === 'prop'], ['wall', '벽지', i => i.type === 'wall'], ['floor', '바닥', i => i.type === 'floor'],
  ['title', '칭호', i => i.type === 'title']];
const shopTab = {}, shopMode = {};
const WELFARE = { name: '복지동', desc: '기숙사 지하 1층. 가구 카탈로그와 방 업그레이드가 있어요.', thumb: 'assets/welfare.svg' };
function renderShop(shop, place = shop === 'welfare' ? WELFARE : PLACES.find(p => p.shop === shop)) {
  openShop = shop;
  const owned = new Set(profile?.owned || []);
  const inv = profile?.inventory || {};
  const all = ITEMS.filter(i => i.shop === shop);
  // 복지동: '방 업그레이드'는 방 해금 + 층별 호실 현황만, '가구 카탈로그'는 가구만
  const upgrade = shop === 'welfare' && shopMode[shop] === 'upgrade';
  const tabs = SHOP_TABS.filter(([, , f]) => all.some(i => f(i))).filter(([id]) => shop !== 'welfare' || (upgrade ? id === 'room' : id !== 'room'));
  if (!tabs.some(t => t[0] === shopTab[shop])) shopTab[shop] = tabs[0][0];
  const f = tabs.find(t => t[0] === shopTab[shop])[2];
  const b = openSheet(`
    <div class="place-head">${placeThumb(place)}<div><h2>${upgrade ? '방 업그레이드' : shop === 'welfare' ? '가구 카탈로그' : place.name}</h2><div class="muted">${upgrade ? '2인실(3층)·1인실(4층)을 해금하고 빈 방을 골라 들어가요.' : place.desc}</div></div></div>
    <div class="row" style="margin-bottom:10px"><span class="muted">내 코인</span><span class="price"><span class="coin-dot"></span>${(profile?.coins || 0).toLocaleString()}</span></div>
    ${tabs.length > 1 ? `<div class="shop-tabs">${tabs.map(([id, label]) => `<button data-stab="${id}" class="${id === shopTab[shop] ? 'on' : ''}">${label}</button>`).join('')}</div>` : ''}
    <div class="shop-grid">${all.filter(i => f(i)).map(i => {
      const have = i.type === 'consumable' ? (inv[i.same || i.id] || 0) : owned.has(i.id);
      return `<div class="item"><div class="ic">${i.sp ? sprHTML(i.sp, 40) : i.icon}</div><b>${esc(i.name)}</b><small>${esc(i.effect)}</small>
        <div class="row"><span class="price"><span class="coin-dot"></span>${i.price}</span>
        ${i.type !== 'consumable' && have ? `<span class="tag">${i.type === 'room' ? '해금됨' : '보유'}</span>` : i.needs && !owned.has(i.needs) ? '<span class="tag">잠김</span>' : `<button class="btn primary small" data-buy="${i.id}">${i.type === 'room' ? '해금' : '사기'}</button>`}</div>
        ${i.type === 'consumable' && have ? `<small>가진 개수 ${have}</small>` : ''}</div>`;
    }).join('')}</div>${upgrade ? dormDirectory() : ''}`);
  b.querySelectorAll('[data-stab]').forEach(el => el.onclick = () => { shopTab[shop] = el.dataset.stab; renderShop(shop, place); });
  b.querySelectorAll('[data-buy]').forEach(el => el.onclick = async () => {
    const it = itemById(el.dataset.buy);
    el.disabled = true;
    try {
      await api.buyItem(me.uid, it);
      toast(`${it.name} 샀어요!`);
      if (it.type === 'title' && !profile.title) await api.updateProfile(me.uid, { title: it.id });
      if (it.type === 'room') { closeSheet(); toast(`${it.name} 완료! 들어갈 방을 골라 주세요`); pickRoom(ctx, it.id === 'room1' ? 4 : 3, () => openDorm(ctx)); return; }
    } catch (e) { toast(e.message); el.disabled = false; }
  });
  const obs = new MutationObserver(() => { if ($('#sheet').hidden) { openShop = null; obs.disconnect(); } });
  obs.observe($('#sheet'), { attributes: true });
}

/* 공지 게시판 */
let noticeUnsub = null;
function renderNotices() {
  const place = PLACES.find(p => p.id === 'notice');
  const admin = profile?.role === 'admin';
  const b = openSheet(`
    <div class="place-head">${placeThumb(place)}<div><h2>공지 게시판</h2><div class="muted">${place.desc}</div></div></div>
    ${admin ? `<form class="form notice-form" id="nForm"><input class="input" id="nTitle" maxlength="60" placeholder="공지 제목" required>
      <textarea id="nBody" maxlength="2000" placeholder="공지 내용" style="min-height:100px" required></textarea>
      <button class="btn primary">공지 올리기</button></form>` : ''}
    <div id="nList" class="notices"><p class="muted">불러오는 중…</p></div>`);
  if (admin) $('#nForm').onsubmit = async e => {
    e.preventDefault();
    const title = $('#nTitle').value.trim(), body = $('#nBody').value.trim(); if (!title || !body) return;
    try { await api.addNotice({ title, body }); $('#nTitle').value = ''; $('#nBody').value = ''; toast('공지를 올렸어요'); } catch (x) { toast(x.message); }
  };
  noticeUnsub && noticeUnsub();
  noticeUnsub = api.onNotices(ns => {
    const box = $('#nList'); if (!box) return;
    box.innerHTML = ns.length ? ns.map(n => `<article class="notice"><div class="row"><b>${esc(n.title)}</b><small class="muted">${ago(n.createdAt)}</small></div>
      <p>${esc(n.body)}</p>${admin ? `<button class="btn ghost small" data-ndel="${esc(n.id)}">삭제</button>` : ''}</article>`).join('')
      : '<p class="muted">아직 공지가 없어요.</p>';
    box.querySelectorAll('[data-ndel]').forEach(el => el.onclick = () => api.deleteNotice(el.dataset.ndel).catch(e => toast(e.message)));
  });
}

/* ---------- 캐릭터 꾸미기 ---------- */
function openEditor(first = false) {
  let av = normalize(profile?.avatar || randomAvatar());
  const b = openFull();
  b.innerHTML = `
    <div class="ghead"><span class="gtitle">${first ? '내 캐릭터 만들기' : '캐릭터 꾸미기'}</span><button class="icon-btn" data-x aria-label="닫기">✕</button></div>
    ${first ? '<p style="margin:0 0 8px;opacity:.85">들판에서 친구들이 볼 내 캐릭터예요. 언제든 개인 탭에서 바꿀 수 있어요.</p>' : ''}
    <div class="ed-stage"><canvas id="edCv" width="${AW * 6}" height="${(AH + 10) * 6}"></canvas></div>
    <div id="edOpts" class="ed-opts"></div>
    <div class="row ed-actions"><button class="btn small" data-rand>랜덤</button><button class="btn primary" data-save>저장하기</button></div>`;
  const cv = b.querySelector('#edCv'), g = cv.getContext('2d');
  let fr = 0, t = 0, raf;
  const loop = now => {
    if (now - t > 260) { t = now; fr ^= 1; g.clearRect(0, 0, cv.width, cv.height); drawAvatar(g, av, cv.width / 2, cv.height - 6, 6, { frame: fr }); }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const redraw = () => { t = 0; };
  function opts() {
    b.querySelector('#edOpts').innerHTML = Object.keys(OPTIONS).map(k => {
      const isColor = OPTIONS[k].some(v => v.startsWith('#'));
      if (PICK[k]) return `<div class="ed-row"><span>${LABELS[k]}</span><div class="ed-choices ed-chars">${OPTIONS[k].map((v, i) => `<button class="char-pick ${av[k] === i ? 'on' : ''}" data-k="${k}" data-i="${i}" data-thumb="${i}" aria-label="${v}"><small>${v}</small></button>`).join('')}</div></div>`;
      return `<div class="ed-row"><span>${LABELS[k]}</span><div class="ed-choices">${OPTIONS[k].map((v, i) => isColor
        ? `<button class="sw ${av[k] === i ? 'on' : ''} ${v.startsWith('#') ? '' : 'sw-orig'}" data-k="${k}" data-i="${i}" style="background:${v.startsWith('#') ? v : 'transparent'}" aria-label="${LABELS[k]} ${v.startsWith('#') ? i + 1 : v}">${v.startsWith('#') ? '' : v}</button>`
        : `<button class="opt-chip ${av[k] === i ? 'on' : ''}" data-k="${k}" data-i="${i}">${v}</button>`).join('')}</div></div>`;
    }).join('');
    b.querySelectorAll('[data-thumb]').forEach(el => { const k = el.dataset.k; el.prepend(canvasFor({ ...av, fx: 0, [k]: +el.dataset.thumb }, PICK[k] === 'face' ? .9 : 1, { crop: PICK[k] === 'face' ? 'face' : '' })); });
    b.querySelectorAll('[data-k]').forEach(el => el.onclick = () => { av = { ...av, [el.dataset.k]: +el.dataset.i }; opts(); redraw(); });
  }
  opts();
  const close = () => { cancelAnimationFrame(raf); closeFull(); };
  b.querySelector('[data-x]').onclick = close;
  b.querySelector('[data-rand]').onclick = () => { av = randomAvatar(); opts(); redraw(); };
  b.querySelector('[data-save]').onclick = async () => {
    try { await api.updateProfile(me.uid, { avatar: av }); toast('캐릭터를 저장했어요'); close(); } catch (e) { toast(e.message); }
  };
}

/* ---------- 탭 ---------- */
function setTab(t) {
  $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  if (t === 'community') { openCommunity(); return; }
  closeCommunity();
  $('#view-home').classList.toggle('show', t === 'home');
  $('#view-me').classList.toggle('show', t === 'me');
  if (t === 'me') renderMe();
}
$$('.tabbar button').forEach(b => b.onclick = () => setTab(b.dataset.tab));

/* ---------- 개인 탭 ---------- */
let rankUnsub = null, ranking = [];
function renderMe() {
  if (!profile) return;
  if (!rankUnsub) {
    rankUnsub = () => {};
    const off = api.onRanking(r => { ranking = r; if ($('#view-me').classList.contains('show')) renderMe(); });
    rankUnsub = off;
    unsubs.push(() => { off && off(); rankUnsub = null; });
  }
  const courses = profile.courses || {};
  const passed = COURSES.filter(c => courses[c.id] === 'passed');
  const enrolled = COURSES.filter(c => courses[c.id] === 'enrolled');
  const pr = progress(profile, settings.maxYear);
  const credits = pr.credits, maxCredits = pr.total;
  const titles = (profile.owned || []).filter(id => itemById(id)?.type === 'title');
  const inv = Object.entries(profile.inventory || {}).filter(([, n]) => n > 0);
  const checked = profile.lastCheckin === today();
  $('#meBody').innerHTML = `
    <div class="card profile"><div class="avatar" id="meAv"></div>
      <div><b>${esc(dn(profile))}</b> ${titleOf(profile) ? `<span class="title-chip">${esc(titleOf(profile))}</span>` : ''}<div class="muted">한국대학교 ${pr.graduated ? '졸업생' : `${pr.year}학년`}</div></div></div>
    <div class="card stats">
      <div class="stat"><b>${credits}</b><span>이수 학점</span></div>
      <div class="stat"><b>${(profile.coins || 0).toLocaleString()}</b><span>코인</span></div>
      <div class="stat"><b>${enrolled.length}</b><span>수강 중</span></div>
    </div>
    <div class="card"><div class="row"><h3 style="margin:0">내 캐릭터</h3><button class="btn primary small" id="editAv">꾸미기</button></div></div>
    <div class="card"><h3>닉네임</h3>
      ${(profile.nameChanges || 0) < 2 ? `<form class="row" id="nameForm" style="flex-wrap:nowrap"><input class="input" id="nameIn" maxlength="10" placeholder="${esc(dn(profile))}" style="flex:1"><button class="btn primary small">변경</button></form>
      <p class="muted" style="margin:8px 0 0">2~10자, 한 번 바꾸면 되돌릴 수 없어요. 남은 변경 횟수 ${2 - (profile.nameChanges || 0)}번 · 로그인 아이디(${esc(profile.id)})는 그대로예요.</p>`
      : `<p class="muted" style="margin:0">${esc(dn(profile))} · 변경 횟수를 다 썼어요.</p>`}
    </div>
    <div class="card">
      <div class="row"><h3 style="margin:0">오늘 출석</h3><button class="btn ${checked ? '' : 'gold'} small" id="checkin" ${checked ? 'disabled' : ''}>${checked ? '출석 완료' : '출석하고 20코인'}</button></div>
    </div>
    <div class="card">
      <h3>학점 (${credits} / ${maxCredits})</h3>
      <div class="bar"><i style="width:${credits / maxCredits * 100}%"></i></div>
      <ul class="list" style="margin-top:12px">${passed.length ? passed.map(c => `<li><span>${esc(c.name)}</span><span class="tag">${c.credit}학점 이수</span></li>`).join('') : '<li class="muted">아직 이수한 과목이 없어요. 본관 강의실에서 수강 신청하고 시험을 보세요.</li>'}</ul>
    </div>
    <div class="card"><h3>칭호</h3>
      ${titles.length ? `<div class="chips">${['', ...titles].map(id => `<button class="chip ${profile.title === id ? 'on' : ''}" data-title="${id}">${id ? esc(itemById(id).name.replace('칭호: ', '')) : '없음'}</button>`).join('')}</div>` : '<p class="muted" style="margin:0">카페에서 칭호를 살 수 있어요.</p>'}
    </div>
    <div class="card"><h3>가방</h3>
      ${inv.length ? `<ul class="list">${inv.map(([k, n]) => { const it = itemById(k); return `<li><span>${it.icon} ${esc(it.name)}</span><span class="muted">${n}개</span></li>`; }).join('')}</ul>` : '<p class="muted" style="margin:0">비어 있어요. 편의점에 가 보세요.</p>'}
    </div>
    <div class="card"><h3>코인 랭킹</h3>
      <ol class="list rank">${ranking.map(r => `<li class="${r.uid === me.uid ? 'me-row' : ''}"><span style="flex:1">${esc(dn(r))}${r.title ? ` <span class="title-chip">${esc(titleOf(r))}</span>` : ''}</span><span class="price"><span class="coin-dot"></span>${(r.coins || 0).toLocaleString()}</span></li>`).join('')}</ol>
    </div>
    <button class="btn ghost wide" id="logout">로그아웃</button>
    ${api.mode === 'demo' ? '<p class="demo-note">체험 모드: 아직 서버 연결 전이라 이 기기에만 저장돼요.</p>' : ''}`;
  $('#meAv').append(canvasFor(profile.avatar || {}, 2));
  $('#editAv').onclick = () => openEditor();
  const nf = $('#nameForm');
  if (nf) nf.onsubmit = async e => {
    e.preventDefault();
    const name = $('#nameIn').value.trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 10) return toast('닉네임은 2~10자로 해 주세요');
    if (name === dn(profile)) return;
    const btn = nf.querySelector('button'); btn.disabled = true;
    try {
      if (await api.nameTaken(name, me.uid)) { toast('이미 쓰는 닉네임이에요'); btn.disabled = false; return; }
      await api.updateProfile(me.uid, { name, nameChanges: (profile.nameChanges || 0) + 1 });
      toast('닉네임을 바꿨어요');
    } catch (x) { toast(x.message); btn.disabled = false; }
  };
  $('#checkin').onclick = async () => {
    $('#checkin').disabled = true;
    await api.updateProfile(me.uid, { lastCheckin: today() }); await earn(20); toast('출석 완료! +20코인');
  };
  $$('[data-title]').forEach(el => el.onclick = () => api.updateProfile(me.uid, { title: el.dataset.title }));
  $('#logout').onclick = () => { closeCommunity(); api.logout(); };
}

/* ---------- 커뮤니티 앱 ---------- */
let curCtab = 'board', postsUnsub = null, posts = [], boardView = { v: 'list' };
$('#commName').textContent = COMMUNITY_NAME;
$('#commTitle').innerHTML = $('#commSplash svg').outerHTML + '<b></b>';
$('#commTitle b').textContent = COMMUNITY_NAME;
const ICON = {
  heart: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  chat: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 18V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9z"/></svg>',
  back: '<svg class="ico" viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  send: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
  trash: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
};
$('#commClose').onclick = () => setTab('home');

function openCommunity(tab) {
  const c = $('#community');
  $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === 'community'));
  if (c.hidden) {
    c.hidden = false;
    // 입장 로고 2초 뒤 사라짐 (애니메이션이 꺼진 기기에서도 확실히 숨김)
    const sp = $('#commSplash'); sp.hidden = false; sp.classList.remove('out');
    clearTimeout(sp._t1); clearTimeout(sp._t2);
    const skip = () => { sp.classList.add('out'); clearTimeout(sp._t2); sp._t2 = setTimeout(() => { sp.hidden = true; }, 380); };
    sp.onclick = skip; sp._t1 = setTimeout(skip, 2000);
  }
  if (!postsUnsub) {
    postsUnsub = api.onPosts(p => { posts = p; if (curCtab === 'board') renderBoard(); });
    unsubs.push(() => { postsUnsub && postsUnsub(); postsUnsub = null; });
  }
  setCtab(tab || curCtab);
}
function closeCommunity() { $('#community').hidden = true; }
function setCtab(t) {
  curCtab = t;
  $$('.comm-tabs button').forEach(b => b.classList.toggle('on', b.dataset.ctab === t));
  $$('.ctab').forEach(el => el.classList.toggle('show', el.id === 'ctab-' + t));
  $('#writeBtn').hidden = t !== 'board' || boardView.v !== 'list';
  if (t !== 'board') $('#cboxSlot').innerHTML = '';
  if (t === 'board') renderBoard();
  if (t === 'games') renderGames();
  if (t === 'timetable') renderTimetable();
}
$$('.comm-tabs button').forEach(b => b.onclick = () => setCtab(b.dataset.ctab));

/* 자유게시판 */
// 익명은 aid(예전 글은 uid)로 같은 사람을 묶어 익명1·익명2… 로 보여 줌
const anonKey = x => x.aid || x.uid;
let reveal = { pid: null, map: new Map() }, mine = { pid: null, aid: null };
function realName(x) { // 관리자에게만: 익명 글의 실제 작성자
  if (profile?.role !== 'admin' || !x.anon) return '';
  if (x.aid) return reveal.map.get(x.aid)?.name || '';
  const u = users.find(u => u.uid === x.uid); return u ? dn(u) : '';
}
function authorLabel(x, opKey, anonMap) {
  if (!x.anon) return { name: x.author, sub: x.authorTitle ? titleOf({ title: x.authorTitle }) : '' };
  const real = realName(x), tag = real ? ` (${real})` : '';
  if (anonKey(x) === opKey) return { name: '익명(글쓴이)' + tag, op: true };
  if (!anonMap.has(anonKey(x))) anonMap.set(anonKey(x), anonMap.size + 1);
  return { name: `익명${anonMap.get(anonKey(x))}` + tag };
}
let commentsUnsub = null;
function renderBoard() {
  const root = $('#postList');
  $('#writeBtn').hidden = boardView.v !== 'list' || curCtab !== 'board';
  if (boardView.v !== 'detail') $('#cboxSlot').innerHTML = '';
  if (boardView.v === 'list') {
    if (commentsUnsub) { commentsUnsub(); commentsUnsub = null; }
    root.innerHTML = posts.length ? posts.map(p => `
      <button class="post" data-pid="${esc(p.id)}">
        <h4>${esc(p.title)}</h4><p>${esc(p.body)}</p>
        <div class="meta"><span class="lk">${ICON.heart}${(p.likes || []).length}</span><span class="cm">${ICON.chat}${p.commentCount || 0}</span><span>${ago(p.createdAt)}</span><span class="by">${esc(p.anon ? '익명' : p.author)}</span></div>
      </button>`).join('') : '<div class="empty">아직 글이 없어요. 첫 글을 써 보세요!</div>';
    root.querySelectorAll('[data-pid]').forEach(el => el.onclick = () => { boardView = { v: 'detail', pid: el.dataset.pid }; renderBoard(); });
    return;
  }
  if (boardView.v === 'write') {
    root.innerHTML = `
      <form class="form" id="postForm">
        <div class="write-head"><button type="button" class="back" data-back>${ICON.back}취소</button>
        <div class="row" style="gap:12px"><label class="anon"><input type="checkbox" id="panon" checked> 익명</label><button class="btn primary small" type="submit">올리기</button></div></div>
        <input class="input" id="ptitle" maxlength="60" placeholder="제목" required>
        <textarea id="pbody" maxlength="2000" placeholder="내용을 입력하세요" required></textarea>
      </form>`;
    root.querySelector('[data-back]').onclick = () => { boardView = { v: 'list' }; renderBoard(); };
    $('#postForm').onsubmit = async e => {
      e.preventDefault();
      const title = $('#ptitle').value.trim(), body = $('#pbody').value.trim();
      if (!title || !body) return;
      e.submitter && (e.submitter.disabled = true);
      try {
        await api.addPost({ title, body, anon: $('#panon').checked, author: dn(profile), authorTitle: profile.title || '' });
        boardView = { v: 'list' }; renderBoard(); toast('글을 올렸어요');
      } catch (x) { toast(x.message); e.submitter && (e.submitter.disabled = false); }
    };
    return;
  }
  // 글 상세
  const p = posts.find(x => x.id === boardView.pid);
  if (!p) { boardView = { v: 'list' }; return renderBoard(); }
  const liked = (p.likes || []).includes(me.uid);
  const a = authorLabel(p, anonKey(p), new Map());
  if (reveal.pid !== p.id) { reveal = { pid: p.id, map: new Map() }; if (profile?.role === 'admin') api.anonAuthors(p.id).then(m => { if (reveal.pid === p.id) { reveal.map = m; if (boardView.pid === p.id) renderBoard(); } }).catch(e => console.warn(e)); }
  if (mine.pid !== p.id) { mine = { pid: p.id, aid: null }; if (p.aid) api.myAid(p.id).then(aid => { if (mine.pid === p.id && aid) { mine.aid = aid; if (boardView.pid === p.id) renderBoard(); } }); }
  const isMine = p.uid === me.uid || (p.aid && mine.aid === p.aid);
  const keepDraft = $('#cinput')?.value || '';
  const keepAnon = $('#canon')?.checked ?? true;
  root.innerHTML = `
    <button class="back" data-back>${ICON.back}목록</button>
    <article class="detail">
      <div class="who" style="margin-top:6px"><span class="mini"></span><div>${esc(p.anon ? '익명' + (realName(p) ? ` (${realName(p)})` : '') : a.name)} ${a.sub ? `<span class="title-chip">${esc(a.sub)}</span>` : ''}<br><small>${ago(p.createdAt)}</small></div></div>
      <h2>${esc(p.title)}</h2><div class="body">${esc(p.body)}</div>
      <div class="acts"><button class="pill ${liked ? 'on' : ''}" data-like>${ICON.heart}공감 ${(p.likes || []).length}</button>
      <span class="pill" style="border-color:transparent">${ICON.chat}댓글 ${p.commentCount || 0}</span>
      ${isMine || profile?.role === 'admin' ? `<button class="pill" data-del style="margin-left:auto">${ICON.trash}삭제</button>` : ''}</div>
    </article>
    <div id="comments"></div>`;
  $('#cboxSlot').innerHTML = `
    <form class="cbox" id="cform"><label class="anon"><input type="checkbox" id="canon" ${keepAnon ? 'checked' : ''}> 익명</label>
      <div class="field"><input type="text" id="cinput" maxlength="500" placeholder="댓글을 입력하세요" autocomplete="off"><button class="send" aria-label="등록">${ICON.send}</button></div></form>`;
  $('#cinput').value = keepDraft;
  root.querySelector('[data-back]').onclick = () => { boardView = { v: 'list' }; renderBoard(); };
  root.querySelector('[data-like]').onclick = () => api.toggleLike(p.id, liked).catch(e => toast(e.message));
  const del = root.querySelector('[data-del]');
  if (del) del.onclick = () => {
    if (del.dataset.sure) { api.deletePost(p.id).then(() => { boardView = { v: 'list' }; renderBoard(); toast('삭제했어요'); }).catch(e => toast(e.message)); }
    else { del.dataset.sure = 1; del.textContent = '한 번 더 누르면 삭제'; del.classList.add('danger'); }
  };
  $('#cform').onsubmit = async e => {
    e.preventDefault();
    const body = $('#cinput').value.trim(); if (!body) return;
    $('#cinput').value = '';
    try { await api.addComment(p.id, { body, anon: $('#canon').checked, author: dn(profile), authorTitle: profile.title || '' }); }
    catch (x) { toast(x.message); $('#cinput').value = body; }
  };
  {
    if (commentsUnsub) commentsUnsub();
    const off = api.onComments(p.id, cs => {
      const box = $('#comments'); if (!box) return;
      const map = new Map();
      box.innerHTML = cs.map(c => {
        const l = authorLabel(c, anonKey(p), map);
        return `<div class="comment"><div class="who"><span class="mini"></span><div><span class="${l.op ? 'op' : ''}">${esc(l.name)}</span> ${l.sub ? `<span class="title-chip">${esc(l.sub)}</span>` : ''} <small>${ago(c.createdAt)}</small></div></div><div class="txt">${esc(c.body)}</div></div>`;
      }).join('');
    });
    commentsUnsub = () => off && off();
  }
}
$('#writeBtn').onclick = () => { boardView = { v: 'write' }; renderBoard(); };

/* 미니게임 탭 */
function renderGames() {
  const box = $('#ctab-games');
  box.innerHTML = `
    <div class="game-cards">
      <button class="gcard q" data-g="quiz"><span class="gi">Q</span><div><b>퀴즈</b><span>5문제 · 맞힐 때마다 10코인</span></div></button>
      <button class="gcard p" data-g="puzzle"><span class="gi"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/></svg></span><div><b>캠퍼스 퍼즐</b><span>그림 맞추기 · 30~80코인</span></div></button>
    </div>
    <p class="muted" style="margin-top:14px">번 코인은 편의점·카페에서 아이템을 사는 데 써요. 도서관과 들판에서도 할 수 있어요.</p>`;
  box.querySelector('[data-g=quiz]').onclick = () => quizMenu(ctx);
  box.querySelector('[data-g=puzzle]').onclick = () => puzzleMenu(ctx);
}

/* 시간표 탭 */
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
function renderTimetable() {
  const box = $('#ctab-timetable');
  const st = profile?.courses || {};
  const mine = COURSES.filter(c => st[c.id] === 'enrolled' || st[c.id] === 'passed');
  const cellHtml = [];
  cellHtml.push('<div class="h"></div>', ...DAYS.map(d => `<div class="h">${d}</div>`));
  for (const h of HOURS) {
    cellHtml.push(`<div class="t">${h}</div>`);
    DAYS.forEach((d, di) => {
      const c = mine.find(c => c.day === di && c.start === h);
      cellHtml.push(`<div class="c">${c ? `<div class="cls ${st[c.id] === 'passed' ? 'done' : ''}" style="background:${c.color};height:calc(${c.len * 100}% + ${c.len - 1}px)">${esc(c.name)}</div>` : ''}</div>`);
    });
  }
  const conflict = c => mine.some(m => m.id !== c.id && m.day === c.day && m.start < c.start + c.len && c.start < m.start + m.len);
  const pr = progress(profile, settings.maxYear);
  const list = COURSES.filter(c => c.year === pr.year);
  box.innerHTML = `
    <div class="tt">${cellHtml.join('')}</div>
    <h3 style="font-size:15px;margin:16px 0 8px">${yearLabel(pr)} 강의 목록</h3>
    <p class="muted" style="margin:0 0 10px">여기서는 수강 신청만 해요. 과제와 시험은 캠퍼스 <b>본관</b>에서 봐요.</p>
    <div class="list" style="display:grid;gap:8px">${pr.graduated ? '<p class="muted">졸업했어요! 🎓</p>' : pr.locked ? '<p class="muted">다음 학년은 관리자가 열면 시작돼요.</p>' : list.map(c => {
      const s = st[c.id];
      let btn;
      if (s === 'passed') btn = '<span class="tag">이수</span>';
      else if (s === 'enrolled') btn = `<span class="tag">수강 중</span><button class="btn ghost small" data-drop="${c.id}">취소</button>`;
      else if (conflict(c)) btn = '<span class="muted" style="font-size:12px">시간 겹침</span>';
      else btn = `<button class="btn ghost small" data-enroll="${c.id}">수강 신청</button>`;
      return `<div class="course"><span class="sw" style="background:${c.color}"></span><div class="ci"><b>${esc(c.name)}</b><span>${DAYS[c.day]} ${c.start}:00~${c.start + c.len}:00 · ${c.credit}학점 · ${SUBJECT_NAMES[c.subject]}</span></div><div class="row" style="gap:6px">${btn}</div></div>`;
    }).join('')}</div>`;
  box.querySelectorAll('[data-enroll]').forEach(el => el.onclick = () => api.updateProfile(me.uid, { [`courses.${el.dataset.enroll}`]: 'enrolled' }).then(() => toast('수강 신청 완료')).catch(e => toast(e.message)));
  box.querySelectorAll('[data-drop]').forEach(el => el.onclick = () => api.updateProfile(me.uid, { [`courses.${el.dataset.drop}`]: null }).catch(e => toast(e.message)));
}

boot();
