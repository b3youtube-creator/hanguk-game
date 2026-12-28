import { firebaseConfig, EMAIL_DOMAIN } from './config.js';
import { createLocalApi } from './api-local.js';
import { PLACES, ITEMS, DAYS, COMMUNITY_NAME } from './data.js';
import { quizMenu, puzzleMenu, playQuiz, startQuiz } from './games.js';
import { COLLEGES, collegeOf, ALL_COURSES, courseById, progress, yearLabel, upgradePatch, COIN_SCALE, apNow, apMax, apChange, apWait, today, dayN, ACHS, achCount, levelOf } from './study.js';
import * as campus from './campus.js';
import { baitPosts, isBait } from './bait.js';
import { QUIZ } from './data.js';
import { OPTIONS, LABELS, PICK, normalize, randomAvatar, canvasFor, draw as drawAvatar, W as AW, H as AH } from './avatar.js';
import { openFieldScene } from './field.js';
import { openMainHall, openLibrary, openCafe, openDorm, openClassroom, openHomework, openOffice, openShelf, openNotebook, pickRoom, capOf, enrollHTML, bindEnroll, decorate, openRoom, myRoomCanvas } from './places.js';
import { sprHTML } from './furniture.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const itemById = id => ITEMS.find(i => i.id === id);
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
let afterSheet = null; // 창을 닫은 뒤 이어서 할 일
function closeSheet() { $('#sheet').hidden = true; $('#sheetBody').innerHTML = ''; const f = afterSheet; afterSheet = null; if (f) setTimeout(f, 0); if (noticeUnsub) { noticeUnsub(); noticeUnsub = null; } }
function openFull() { closeSheet(); $('#full').hidden = false; return $('#fullBody'); }
function closeFull() { $('#full').hidden = true; $('#fullBody').innerHTML = ''; }
$('#sheetX').onclick = closeSheet;
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };

// 행동 한 번: 행동력(ap)·코인·횟수를 한꺼번에 저장. 행동력이나 코인이 모자라면 false
async function act({ ap = 0, coins = 0, set = {}, inc = {}, day = null }) {
  const p = profile, s = { ...set }, i = { ...inc };
  if (ap < 0 && apNow(p) + ap < 0) { toast(`행동력이 모자라요 (필요 ⚡${-ap}). 쉬거나 음식을 먹어요`); return false; }
  if (coins < 0 && (p.coins || 0) + coins < 0) { toast('코인이 모자라요'); return false; }
  if (ap) s.ap = apChange(p, ap);
  if (coins) i.coins = coins;
  const keys = [].concat(day || []);
  if (keys.length) { if (p.day?.d === today()) keys.forEach(k => { i[`day.k.${k}`] = 1; }); else s.day = { d: today(), k: Object.fromEntries(keys.map(k => [k, 1])) }; }
  try { await api.act(me.uid, { set: s, inc: i }); } catch (e) { toast(e.message); return false; }
  if (coins > 0) { const c = $('.coin-chip'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  return true;
}
// 숨은 칭호 주기 (이미 있으면 false)
async function giveTitle(id) {
  if ((profile.owned || []).includes(id)) return false;
  if (!await act({ set: { owned: [...(profile.owned || []), id], ...(profile.title ? {} : { title: id }) } })) return false;
  const it = itemById(id);
  const b = openSheet(`<div class="act-result"><span class="act-big">${it.icon}</span><h2>숨은 칭호 발견!</h2><p><b>「${esc(it.name.replace('칭호: ', ''))}」</b><br>내 정보에서 칭호를 바꿀 수 있어요.</p><button class="btn primary" data-ok>좋아요</button></div>`);
  b.querySelector('[data-ok]').onclick = closeSheet;
  return true;
}
const ctx = {
  get api() { return api; }, me: () => me, profile: () => profile || {},
  openFull, closeFull, toast, act, giveTitle, sheet: openSheet, closeSheet, onSheetClose: f => { afterSheet = f; },
  settings: () => settings, users: () => users,
  openClassroom: () => openClassroom(ctx), openHomework: () => openHomework(ctx), openOffice: () => openOffice(ctx),
  openShelf: () => openShelf(ctx), quiz: () => quizMenu(ctx, () => openLibrary(ctx)), openNotebook: () => openNotebook(ctx),
  quiz2: o => startQuiz(ctx, o), field: () => openField(),
  notices: tab => { closeSheet(); renderNotices(tab); },
  exam: (c, o) => playQuiz(ctx, { subject: c.subject, exam: c, ...o }),
  shop: (id, tab) => { if (tab) shopTab[id] = tab; shopMode[id] = tab === 'room' ? 'upgrade' : 'catalog'; renderShop(id); },
};
const openField = () => openFieldScene(ctx, { onPuzzle: () => puzzleMenu(ctx), onEdit: () => openEditor() });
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
  $('#toggleMode').textContent = signup ? '로그인으로' : '회원가입';
  $('#lpw').autocomplete = signup ? 'new-password' : 'current-password';
  $('#loginErr').textContent = '';
};
$('#findId').onclick = () => { const b = openSheet(`<h2>아이디 찾기</h2><p class="act-text">아이디는 가입할 때 적은 <b>밴드 닉네임</b>이에요. 게임 안에서 닉네임을 바꿨더라도 로그인할 때는 처음 적은 닉네임을 써요.</p><p class="muted">그래도 안 되거나 비밀번호를 잊었다면 관리자에게 알려 주세요.</p><button class="btn primary wide" data-ok>알겠어요</button>`); b.querySelector('[data-ok]').onclick = closeSheet; };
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
  let asked = false, upgrading = false, granting = false;
  unsubs.push(api.onSettings(v => { settings = { maxYear: 1, ...v }; if ($('#view-me').classList.contains('show')) renderMe(); }));
  unsubs.push(api.onUsers(v => { users = v; if ($('#view-dorm').classList.contains('show')) renderNeighbors(); }));
  unsubs.push(api.onProfile(me.uid, async p => {
    if (!p.v2) { // 예전 기록 → 새 규칙으로 한 번만 옮김
      if (upgrading) return; upgrading = true;
      try { if (await api.change(me.uid, upgradePatch)) toast(`새 학기 업데이트! 코인 단위가 바뀌어 ${COIN_SCALE}배가 됐어요`); } catch (e) { toast(e.message); }
      upgrading = false; return;
    }
    profile = p;
    if (!p.major && !asked) { asked = true; setTimeout(openMajor, 300); }
    else if (!p.avatar && !asked) { asked = true; setTimeout(() => openEditor(true), 300); }
    renderHud(); markGhost();
    if ($('#view-me').classList.contains('show')) renderMe();
    if ($('#view-dorm').classList.contains('show')) renderDormInfo();
    if (!$('#community').hidden && ['home', 'timetable', 'eclass'].includes(curCtab)) setCtab(curCtab);
    if (openShop) renderShop(openShop);
    const got = ACHS.filter(a => !p.ach?.[a.id] && a.ok(p));
    if (got.length && !granting) {
      granting = true;
      if (await act({ coins: got.length * 500, set: Object.fromEntries(got.map(a => [`ach.${a.id}`, Date.now()])) })) toast(`발전과제 달성! ${got.map(a => `${a.icon} ${a.name}`).join(', ')} +${got.length * 500}코인`);
      granting = false;
    }
  }));
  const tick = setInterval(() => { if (profile) { renderHud(); markGhost(); } }, 20000);
  unsubs.push(() => clearInterval(tick));
}
function renderHud() {
  const p = profile;
  $('#hudName').textContent = (campus.topGiver(users) === me.uid ? '🏛️ ' : '') + dn(p);
  $('#hudTitle').textContent = titleOf(p) || `Lv.${levelOf(p)}`;
  $('#hudCoins').textContent = (p.coins || 0).toLocaleString();
  $('#hudAp').textContent = `${apNow(p)}/${apMax(p)}`;
}
// 괴담이 나타난 건물에 표시
function markGhost() {
  const g = profile?.major ? campus.ghostNow(me.uid, profile) : null;
  $$('#campus .spot').forEach(el => el.classList.toggle('haunted', el.dataset.place === g?.place));
  $('#allPlaces').classList.toggle('haunted', !!g && !PLACES.find(p => p.id === g.place)?.w);
}

/* 전공 고르기 (처음 한 번) */
function openMajor() {
  const b = openFull();
  b.innerHTML = `<div class="ghead"><span class="gtitle">전공 고르기</span></div><p class="muted-w">전공에 맞는 강의가 학기마다 나와요. 한 번 정하면 바꿀 수 없어요.</p>
    <div class="majors">${COLLEGES.map(c => `<button data-m="${c.id}"><span>${c.icon}</span><b>${c.name}</b><small>${c.desc}</small></button>`).join('')}</div>
    <div class="row ed-actions"><button class="btn primary wide" data-ok disabled>전공을 골라 주세요</button></div>`;
  let sel = null; const ok = b.querySelector('[data-ok]');
  b.querySelectorAll('[data-m]').forEach(el => el.onclick = () => { sel = el.dataset.m; b.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === el)); ok.disabled = false; ok.textContent = `${COLLEGES.find(c => c.id === sel).name}로 정하기`; });
  ok.onclick = async () => { ok.disabled = true; if (!await act({ set: { major: sel } })) { ok.disabled = false; return; } if (!profile.avatar) openEditor(true); else { closeFull(); toast(`${collegeOf(profile)?.name || '전공'}에 온 걸 환영해요!`); } };
}

// 원본 그림 기준 % → 위로 늘린 지도 기준 %
const mapY = y => y, mapH = h => h;
function renderCampus() {
  const c = $('#campus');
  c.querySelectorAll('.spot,.sprite').forEach(s => s.remove());
  c.insertAdjacentHTML('beforeend', PLACES.filter(p => p.w).map(p => {
    const pos = `left:${p.x}%;top:${mapY(p.y)}%;width:${p.w}%;height:${mapH(p.h)}%`;
    return (p.sprite ? `<img class="sprite" src="${p.sprite}" alt="" style="${pos}">` : '') +
      `<button class="spot${p.sprite || p.pinUp ? ' has-sprite' : ''}${p.y < 24 && p.id !== 'main' ? ' far' : ''}${p.low ? ' low' : ''}" data-place="${p.id}" style="${pos}" aria-label="${p.name}"><span class="pin">${p.name}</span></button>`;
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

function openPlace(p, skipGhost = false) {
  const gh = !skipGhost && profile?.major && campus.ghostNow(me.uid, profile);
  if (gh && gh.place === p.id) return campus.ghostSheet(ctx, gh, () => openPlace(p, true));
  ({ main: openMainHall, library: openLibrary, cafe: openCafe, store: campus.openStore, dorm: openDorm, eng: campus.openEng, union: campus.openUnion, aud: campus.openAud,
    gym: campus.openGym, clinic: campus.openClinic, career: campus.openCareer, ground: campus.openGround, museum: campus.openMuseum, field: openField, notice: () => renderNotices() })[p.id](ctx);
}
// 건물 전체 보기 (캠퍼스 그림에 없는 건물도 여기서 들어감)
$('#allPlaces').onclick = () => {
  const gh = profile?.major && campus.ghostNow(me.uid, profile);
  const b = openSheet(`<h2>건물 전체 보기</h2><div class="place-list">${PLACES.map(p => `<button data-p="${p.id}"><span>${p.icon}</span><div><b>${p.name}${gh && gh.place === p.id ? ' 👁️' : ''}</b><small>${esc(p.desc)}</small></div></button>`).join('')}</div>`);
  b.querySelectorAll('[data-p]').forEach(el => el.onclick = () => { closeSheet(); openPlace(PLACES.find(p => p.id === el.dataset.p)); });
};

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
        <div class="row"><span class="price"><span class="coin-dot"></span>${i.price.toLocaleString()}</span>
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
function renderNotices(tab = 'mission') {
  const place = PLACES.find(p => p.id === 'notice');
  const admin = profile?.role === 'admin';
  const b = openSheet(`
    <div class="place-head">${placeThumb(place)}<div><h2>공지</h2><div class="muted">${place.desc}</div></div></div>
    <div class="shop-tabs">${[['mission', '오늘의 미션'], ['board', '게시판'], ['fund', '모금함']].map(([k, t]) => `<button data-nt="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>
    ${tab === 'mission' ? campus.missionHTML(profile) : tab === 'fund' ? campus.fundHTML(ctx) : `${admin ? `<form class="form notice-form" id="nForm"><input class="input" id="nTitle" maxlength="60" placeholder="공지 제목" required>
      <textarea id="nBody" maxlength="2000" placeholder="공지 내용" style="min-height:100px" required></textarea>
      <button class="btn primary">공지 올리기</button></form>` : ''}
    <div id="nList" class="notices"><p class="muted">불러오는 중…</p></div>`}`);
  b.querySelectorAll('[data-nt]').forEach(el => el.onclick = () => renderNotices(el.dataset.nt));
  campus.bindFund(ctx, b, () => { if (!$('#sheet').hidden && b.querySelector('[data-nt]')) renderNotices(tab); });
  if (noticeUnsub) { noticeUnsub(); noticeUnsub = null; }
  if (tab !== 'board') return;
  if (admin) $('#nForm').onsubmit = async e => {
    e.preventDefault();
    const title = $('#nTitle').value.trim(), body = $('#nBody').value.trim(); if (!title || !body) return;
    try { await api.addNotice({ title, body }); $('#nTitle').value = ''; $('#nBody').value = ''; toast('공지를 올렸어요'); } catch (x) { toast(x.message); }
  };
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
    ${first ? '<p style="margin:0 0 8px;opacity:.85">잔디밭에서 친구들이 볼 내 캐릭터예요. 언제든 내 정보에서 바꿀 수 있어요.</p>' : ''}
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
  $('#view-dorm').classList.toggle('show', t === 'dorm');
  $('.hud').classList.toggle('plain', t !== 'home');
  if (t === 'me') renderMe();
  if (t === 'dorm') renderDorm(); else stopRoom();
}
$$('.tabbar button').forEach(b => b.onclick = () => setTab(b.dataset.tab));

/* ---------- 기숙사 탭: 내 방 + 놀러 가기 ---------- */
let roomStop = null;
function stopRoom() { if (roomStop) { roomStop(); roomStop = null; } }
const homeDorm = () => { closeFull(); setTab('dorm'); };
function renderDorm() {
  stopRoom();
  $('#view-dorm').innerHTML = `<div class="dorm-head"><h2>내 기숙사</h2><small id="dormInfo"></small></div><canvas id="myRoom"></canvas><div class="dorm-acts" id="dormActs"></div><div class="nb-row" id="neighbors"></div>`;
  roomStop = myRoomCanvas($('#myRoom'), () => profile || {});
  renderDormInfo(); renderNeighbors();
}
function renderDormInfo() {
  if (!$('#dormInfo')) return;
  const d = profile.dorm;
  $('#dormInfo').textContent = d ? `${d.floor}0${d.room}호 · ${capOf(d.floor)}인실` : '방 배정 전 · 미리 꾸밀 수 있어요';
  $('#dormActs').innerHTML = `<button data-a="deco">🪑 꾸미기</button><button data-a="rest">${profile.rest ? '🌞 일어나기' : '🛏️ 눕기'}</button><button data-a="nap">😴 낮잠</button><button data-a="wash">🧺 빨래방</button><button data-a="hall">🚪 복도</button>`;
  const go = { deco: () => decorate(ctx, homeDorm), rest: () => act({ set: { rest: !profile.rest } }), nap: () => campus.nap(ctx), wash: () => campus.laundry(ctx), hall: () => openDorm(ctx) };
  $$('#dormActs [data-a]').forEach(el => el.onclick = go[el.dataset.a]);
}
function renderNeighbors() {
  const box = $('#neighbors'); if (!box) return;
  const list = users.filter(u => u.uid !== me.uid && u.dorm), top = campus.topGiver(users);
  box.innerHTML = list.length ? list.map(u => `<div><b>${u.uid === top ? '🏛️ ' : ''}${esc(dn(u))}</b><small>기숙사 ${u.dorm.floor}0${u.dorm.room}호</small><button class="btn small" data-v="${esc(u.uid)}">놀러가기</button></div>`).join('') : '<p class="muted">방을 배정받은 친구가 생기면 여기서 놀러 갈 수 있어요.</p>';
  box.querySelectorAll('[data-v]').forEach(el => el.onclick = () => { const u = users.find(x => x.uid === el.dataset.v); if (u?.dorm) openRoom(ctx, u.dorm.floor, u.dorm.room, homeDorm); });
}

/* ---------- 내 정보 탭 ---------- */
const RANKS = [['coins', '돈', u => (u.coins || 0) * (u.v2 ? 1 : COIN_SCALE), v => v.toLocaleString()], ['gpa', '학점', u => progress(u, 4).gpa, v => v.toFixed(2)], ['ach', '발전과제', achCount, v => `${v}개`], ['give', '기증', campus.giveCount, v => `${v}점`]];
let rankTab = 'coins';
function renderMe() {
  if (!profile) return;
  if ($('#nameIn') && $('#nameIn') === document.activeElement) return; // 닉네임을 쓰는 중엔 다시 그리지 않음
  const pr = progress(profile, settings.maxYear), n = achCount(profile), wait = apWait(profile), st = profile.stat || {};
  const titles = (profile.owned || []).filter(id => itemById(id)?.type === 'title');
  const checked = profile.lastCheckin === today(), top = campus.topGiver(users);
  const R = RANKS.find(r => r[0] === rankTab), all = users.map(u => u.uid === me.uid ? { ...u, ...profile } : u);
  const ranking = all.map(u => ({ u, v: R[2](u) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 10);
  $('#meBody').innerHTML = `
    <div class="card profile"><div class="avatar" id="meAv"></div>
      <div style="flex:1"><b>${top === me.uid ? '🏛️ ' : ''}${esc(dn(profile))}</b> ${titleOf(profile) ? `<span class="title-chip">${esc(titleOf(profile))}</span>` : ''}<div class="muted">${collegeOf(profile)?.name || '전공 미정'} ${yearLabel(pr)} · <b class="lv">Lv.${levelOf(profile)}</b></div></div><button class="btn ghost small" id="editAv">꾸미기</button></div>
    <div class="stats boxes">
      <div class="stat"><span>⚡ 행동력</span><b>${apNow(profile)}<small>/${apMax(profile)}</small></b><em>${wait ? `${Math.ceil(wait / 60e3)}분 뒤 +1` : '가득 찼어요'}</em></div>
      <div class="stat"><span>💵 지갑</span><b>${(profile.coins || 0).toLocaleString()}</b><em>코인</em></div>
      <div class="stat"><span>🏆 발전과제</span><b>${n}<small>/${ACHS.length}</small></b><em>달성</em></div>
    </div>
    <div class="card"><div class="row"><h3 style="margin:0">내 학점</h3><span><b class="gpa">${pr.gpa.toFixed(2)}</b> <span class="muted">/ 4.5</span></span></div>
      <div class="bar" style="margin:10px 0 6px"><i style="width:${pr.gpa / 4.5 * 100}%"></i></div><small class="muted">${pr.credits}학점 이수 · ${pr.semDone}/8학기 완료</small>
      <div class="chips stat-row"><span>📖 지식 ${st.know || 0}</span><span>🤝 인맥 ${st.net || 0}</span><span>🍀 운 ${st.luck || 0}</span></div></div>
    <div class="card"><h3>발전과제</h3><div class="achs">${ACHS.map(a => `<div class="${profile.ach?.[a.id] ? 'on' : ''}"><span>${profile.ach?.[a.id] ? a.icon : '🔒'}</span><div><b>${a.name}</b><small>${a.how}</small></div></div>`).join('')}</div></div>
    <div class="card"><div class="row"><h3 style="margin:0">오늘 출석</h3><button class="btn ${checked ? '' : 'gold'} small" id="checkin" ${checked ? 'disabled' : ''}>${checked ? '출석 완료' : '출석하고 200코인'}</button></div></div>
    <div class="card"><div class="row"><h3 style="margin:0">가방·창고</h3><button class="btn ghost small" id="bag">열어 보기</button></div></div>
    <div class="card"><h3>랭킹</h3><div class="shop-tabs">${RANKS.map(r => `<button data-rk="${r[0]}" class="${r[0] === rankTab ? 'on' : ''}">${r[1]}</button>`).join('')}</div>
      <ol class="list rank">${ranking.map(({ u, v }) => `<li class="${u.uid === me.uid ? 'me-row' : ''}"><span style="flex:1">${u.uid === top ? '🏛️ ' : ''}${esc(dn(u))}${u.title ? ` <span class="title-chip">${esc(titleOf(u))}</span>` : ''}</span><b>${R[3](v)}</b></li>`).join('') || '<p class="muted" style="margin:0">아직 순위가 없어요.</p>'}</ol></div>
    <div class="card"><h3>칭호</h3>
      ${titles.length ? `<div class="chips">${['', ...titles].map(id => `<button class="chip ${(profile.title || '') === id ? 'on' : ''}" data-title="${id}">${id ? esc(itemById(id).name.replace('칭호: ', '')) : '없음'}</button>`).join('')}</div>` : '<p class="muted" style="margin:0">카페에서 사거나, 캠퍼스 곳곳에 숨은 칭호를 찾아보세요.</p>'}
    </div>
    <div class="card"><h3>닉네임</h3>
      ${(profile.nameChanges || 0) < 2 ? `<form class="row" id="nameForm" style="flex-wrap:nowrap"><input class="input" id="nameIn" maxlength="10" placeholder="${esc(dn(profile))}" style="flex:1"><button class="btn primary small">변경</button></form>
      <p class="muted" style="margin:8px 0 0">2~10자, 한 번 바꾸면 되돌릴 수 없어요. 남은 변경 횟수 ${2 - (profile.nameChanges || 0)}번 · 로그인 아이디(${esc(profile.id)})는 그대로예요.</p>`
      : `<p class="muted" style="margin:0">${esc(dn(profile))} · 변경 횟수를 다 썼어요.</p>`}
    </div>
    <button class="btn ghost wide" id="logout">로그아웃</button>
    ${api.mode === 'demo' ? '<p class="demo-note">체험 모드: 아직 서버 연결 전이라 이 기기에만 저장돼요.</p>' : ''}`;
  $$('[data-rk]').forEach(el => el.onclick = () => { rankTab = el.dataset.rk; renderMe(); });
  $('#bag').onclick = () => campus.storage(ctx);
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
      $('#nameIn').blur();
      await api.updateProfile(me.uid, { name, nameChanges: (profile.nameChanges || 0) + 1 });
      toast('닉네임을 바꿨어요');
    } catch (x) { toast(x.message); btn.disabled = false; }
  };
  $('#checkin').onclick = async () => {
    $('#checkin').disabled = true;
    if (await act({ coins: 200, set: { lastCheckin: today() } })) toast('출석 완료! +200코인');
  };
  $$('[data-title]').forEach(el => el.onclick = () => api.updateProfile(me.uid, { title: el.dataset.title }));
  $('#logout').onclick = () => { closeCommunity(); api.logout(); };
}

/* ---------- 커뮤니티 앱 ---------- */
let curCtab = 'home', postsUnsub = null, posts = [], boardView = { v: 'list' };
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
    postsUnsub = api.onPosts(p => { posts = [...p, ...baitPosts()].sort((a, b) => b.createdAt - a.createdAt); if (curCtab === 'home') renderCommHome(); if (curCtab === 'board') renderBoard(); });
    unsubs.push(() => { postsUnsub && postsUnsub(); postsUnsub = null; });
  }
  if (tab) boardView = { v: 'list' };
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
  if (t === 'home') renderCommHome();
  if (t === 'reviews') renderReviews();
  if (t === 'eclass') renderEclass();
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
  if (isBait(p)) { renderBait(root, p); return; }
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
// 자동으로 올라오는 소문 글 (이스터에그 힌트). 댓글·공감은 닫혀 있음
function renderBait(root, p) {
  $('#cboxSlot').innerHTML = '';
  root.innerHTML = `<button class="back" data-back>${ICON.back}목록</button><article class="detail"><div class="who" style="margin-top:6px"><span class="mini"></span><div>익명<br><small>${ago(p.createdAt)}</small></div></div><h2>${esc(p.title)}</h2><div class="body">${esc(p.body)}</div></article><p class="muted" style="padding:14px 0">글쓴이가 댓글을 닫아 둔 글이에요.</p>`;
  root.querySelector('[data-back]').onclick = () => { boardView = { v: 'list' }; renderBoard(); };
}
$('#writeBtn').onclick = () => { boardView = { v: 'write' }; renderBoard(); };

/* 한대타임 첫 화면 */
function renderCommHome() {
  const pr = progress(profile, settings.maxYear), box = $('#ctab-home'), did = dayN(profile, 'eclass');
  box.innerHTML = `<div class="ch-grid">
    <button data-go="timetable"><b>시간표</b><small>${collegeOf(profile)?.name || ''} ${yearLabel(pr)}</small><em>${pr.load}학점 수강 중</em></button>
    <button data-go="board"><b>자유게시판</b>${posts.slice(0, 3).map(p => `<small class="one">${esc(p.title)}</small>`).join('') || '<small>첫 글을 써 보세요</small>'}</button>
    <button data-go="reviews" class="wide"><b>강의평</b>${reviews.slice(0, 2).map(r => `<small class="one">${'★'.repeat(r.star)} ${esc(courseById(r.course)?.name || '')} · ${esc(r.text)}</small>`).join('') || '<small>들은 강의가 어땠는지 남겨 주세요</small>'}</button>
    <button data-go="eclass" class="wide"><b>이클래스 ${did ? '' : '<i>NEW</i>'}</b><small>${did ? '오늘의 퀴즈를 풀었어요' : '오늘의 퀴즈가 도착했어요 · 300코인'}</small></button></div>`;
  box.querySelectorAll('[data-go]').forEach(el => el.onclick = () => setCtab(el.dataset.go));
  listenReviews();
}

/* 강의평 */
let reviews = [], reviewsOn = false;
function listenReviews() {
  if (reviewsOn) return; reviewsOn = true;
  const off = api.onReviews(r => { reviews = r; if (curCtab === 'reviews' && !document.activeElement?.closest?.('#revForm')) renderReviews(); if (curCtab === 'home' && !$('#community').hidden) renderCommHome(); });
  unsubs.push(() => { off && off(); reviewsOn = false; reviews = []; });
}
function renderReviews() {
  listenReviews();
  const box = $('#ctab-reviews'), mine = ALL_COURSES.filter(c => profile.grades?.[c.id] !== undefined && !reviews.some(r => r.id === `${c.id}_${me.uid}`));
  let star = 5;
  box.innerHTML = `${mine.length ? `<form class="form rev-form" id="revForm"><select class="input" id="revC">${mine.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
      <div class="stars">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-st="${i}" class="on" aria-label="별점 ${i}">★</button>`).join('')}</div>
      <input class="input" id="revT" maxlength="100" placeholder="한 줄 강의평"><button class="btn primary">남기기</button></form>` : '<p class="muted" style="margin:12px 0">시험까지 본 과목이 있으면 강의평을 남길 수 있어요.</p>'}
    ${reviews.map(r => `<article class="comment"><div class="who"><div><span class="rv-star">${'★'.repeat(r.star)}${'☆'.repeat(5 - r.star)}</span> ${esc(courseById(r.course)?.name || '없어진 강의')} <small>${esc(r.author)} · ${ago(r.createdAt)}</small></div></div><div class="txt" style="margin-left:0">${esc(r.text)}</div>${r.uid === me.uid || profile.role === 'admin' ? `<button class="pill" data-rdel="${esc(r.id)}">${ICON.trash}삭제</button>` : ''}</article>`).join('') || '<div class="empty">아직 강의평이 없어요.</div>'}`;
  box.querySelectorAll('[data-st]').forEach(el => el.onclick = () => { star = +el.dataset.st; box.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', +x.dataset.st <= star)); });
  box.querySelectorAll('[data-rdel]').forEach(el => el.onclick = () => api.deleteReview(el.dataset.rdel).catch(e => toast(e.message)));
  const f = $('#revForm');
  if (f) f.onsubmit = async e => {
    e.preventDefault(); const text = $('#revT').value.trim(); if (text.length < 2) return toast('한 줄만 적어 주세요');
    document.activeElement?.blur();
    try { await api.addReview({ course: $('#revC').value, star, text, author: dn(profile) }); toast('강의평을 남겼어요'); renderReviews(); } catch (x) { toast(x.message); }
  };
}

/* 이클래스: 하루 한 문제 */
let eclassDone = '';
function renderEclass() {
  const box = $('#ctab-eclass'), did = dayN(profile, 'eclass'), pool = Object.keys(QUIZ).filter(k => k !== 'code').flatMap(k => QUIZ[k]);
  let h = 0; for (const c of today()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [q, opts, a] = pool[h % pool.length];
  box.innerHTML = `<div class="eclass"><small>${today()} · 오늘의 퀴즈</small><h3>Q. ${esc(q)}</h3>${opts.map((o, i) => `<button class="btn ghost wide ${did && i === a ? 'ans' : ''}" data-i="${i}" ${did ? 'disabled' : ''}>${i + 1}. ${esc(o)}</button>`).join('')}
    <p class="muted">${did ? `${eclassDone || '오늘 문제를 풀었어요.'} 내일 새 문제가 와요. 지금까지 ${profile.cnt?.eclass || 0}일 참여했어요.` : '맞히면 300코인과 지식 +1, 틀려도 100코인을 받아요.'}</p></div>`;
  if (!did) box.querySelectorAll('[data-i]').forEach(el => el.onclick = async () => {
    box.querySelectorAll('[data-i]').forEach(x => x.disabled = true);
    const ok = +el.dataset.i === a; eclassDone = ok ? '정답이에요!' : '아쉽지만 틀렸어요.';
    await act({ coins: ok ? 300 : 100, inc: { 'cnt.eclass': 1, ...(ok ? { 'stat.know': 1 } : {}) }, day: 'eclass' }); toast(ok ? '정답! +300코인' : '오답… +100코인'); renderEclass();
  });
}

/* 시간표 탭 */
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
function renderTimetable() {
  const box = $('#ctab-timetable'), pr = progress(profile, settings.maxYear), g = profile.grades || {}, mine = pr.locked ? [] : pr.taking;
  const cellHtml = ['<div class="h"></div>', ...DAYS.map(d => `<div class="h">${d}</div>`)];
  for (const h of HOURS) {
    cellHtml.push(`<div class="t">${h}</div>`);
    DAYS.forEach((d, di) => {
      const c = mine.find(c => c.day === di && c.start === h);
      cellHtml.push(`<div class="c">${c ? `<div class="cls ${g[c.id] !== undefined ? 'done' : ''}" style="background:${c.color};height:calc(${c.len * 100}% + ${c.len - 1}px)">${esc(c.name)}</div>` : ''}</div>`);
    });
  }
  box.innerHTML = `
    <div class="tt">${cellHtml.join('')}</div>
    <h3 style="font-size:15px;margin:16px 0 8px">${collegeOf(profile)?.name || ''} ${yearLabel(pr)} 수강 신청 · ${pr.load}/10학점</h3>
    <p class="muted" style="margin:0 0 10px">강의 듣기와 과제, 시험은 캠퍼스 <b>본관</b>에서 해요.</p>
    <div class="list">${pr.finished ? '<p class="muted">8학기를 모두 마쳤어요!</p>' : pr.locked ? '<p class="muted">다음 학년은 관리자가 열면 시작돼요.</p>' : enrollHTML(ctx)}</div>`;
  bindEnroll(ctx, box, renderTimetable);
}

boot();
