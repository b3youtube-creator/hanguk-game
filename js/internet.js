// 휴대폰 인터넷 앱: 검색창, 실제 서울 날씨, 실제 뉴스 제목(누르면 원문이 새 창으로 열림). 가끔 무서운 이야기가 대신 나옴
// 날씨와 뉴스는 Firestore settings/web 문서에서 읽음. 이야기는 web-pages.js
import { SCARY } from './web-pages.js';

const LOGO = 'Hangle', HOST = 'hangle.han'; // 게임 속 검색 사이트
// 무서운 이야기가 나오는 횟수: 뉴스·검색을 SAFE번 하는 동안은 안 나오고, 그다음부터 CHANCE 확률, 늦어도 LATEST번째에 나옴
const SAFE = 2, CHANCE = .25, LATEST = 6;
const SHOWN = 12; // 첫 화면의 뉴스 개수
const DAY = ['일', '월', '화', '수', '목', '금', '토'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const flat = s => s.toLowerCase().replace(/\s+/g, '');
const ICON = { back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' };
const LENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg>';
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;

export function openInternet(ctx, box, name) {
  const key = `hanguk-web-${ctx.me().uid}`;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* 저장된 것이 없으면 처음부터 */ }
  let read = saved.read || 0, told = saved.told || 0;
  const keep = () => { try { localStorage.setItem(key, JSON.stringify({ read, told })); } catch { /* 저장이 안 돼도 읽을 수는 있음 */ } };
  // 지나온 화면. { k: home | sky | find | odd, v } 와 읽던 자리(top)
  let trail = [{ k: 'home' }], at = 0;

  box.innerHTML = `<form class="wb-top"><label>${LENS}<input name="q" autocomplete="off" enterkeyhint="search" maxlength="30" aria-label="검색어나 주소"></label><button type="button" class="icon-btn" data-x aria-label="인터넷 닫기">✕</button></form>
    <div class="wb-view"></div>
    <nav class="wb-nav"><button data-nav="back" aria-label="뒤로">${svg('back')}</button><button data-nav="fwd" aria-label="앞으로">${svg('fwd')}</button><button data-nav="home" aria-label="첫 화면">${svg('home')}</button></nav>`;
  const view = box.querySelector('.wb-view'), bar = box.querySelector('.wb-top input'), nav = k => box.querySelector(`[data-nav=${k}]`);

  const fill = s => esc(s.replaceAll('{me}', name()).replaceAll('{t}', now()));
  const now = () => { const d = new Date(); return `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const broken = s => `<span class="wb-broken" data-t="${fill(s)}">${fill(s)}</span>`;
  const line = s => s[0] === '!' ? `<p>${broken(s.slice(1))}</p>` : s.startsWith('# ') ? `<h3>${fill(s.slice(2))}</h3>` : `<p>${fill(s)}</p>`;

  /* 실제 날씨·뉴스. data: null이면 불러오는 중, 못 받으면 빈 것 */
  let data = null;
  ctx.api.getOne('settings', 'web').catch(() => null).then(d => { data = d || {}; if (!box.hidden && at < trail.length && trail[at].k !== 'odd') draw(); });
  const news = () => (data?.news?.list || []).filter(x => /^https:\/\//.test(x.u));
  const when = t => { if (!t) return ''; const d = new Date(t), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return ` · ${n === 0 ? '오늘' : n === 1 ? '어제' : `${d.getMonth() + 1}월 ${d.getDate()}일`}`; };
  const row = x => `<a class="wb-row" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer"><small>${esc(x.s)}${when(x.d)}</small><b>${esc(x.t)}</b></a>`;
  const SKY = [[0, '☀️', '맑음'], [2, '🌤️', '대체로 맑음'], [3, '☁️', '흐림'], [48, '🌫️', '안개'], [57, '🌦️', '이슬비'], [67, '🌧️', '비'], [77, '🌨️', '눈'], [82, '🌧️', '소나기'], [86, '🌨️', '눈'], [99, '⛈️', '천둥번개']];
  const sky = (w, t) => { const [, i, n] = SKY.find(x => w <= x[0]) || SKY[2], h = t ? new Date(t).getHours() : 12; return [w <= 2 && (h < 6 || h >= 19) ? '🌙' : i, n]; };
  // 지금 시각부터의 시간별 예보. 받은 지 오래돼 지금 시각이 없으면 빈 것
  const hours = () => (data?.weather?.hours || []).filter(x => x.t > Date.now() - 36e5);
  const days = () => (data?.weather?.days || []).filter(x => x.t > Date.now() - 864e5);
  function card(open) {
    if (!data) return '<div class="wb-sky wb-wait">오늘 날씨를 불러오는 중…</div>';
    const h = hours(), d = days()[0]; if (!h.length || !d) return '<div class="wb-sky wb-wait">지금은 날씨를 불러올 수 없어요.</div>';
    const [i, n] = sky(h[0].w, h[0].t);
    return `<${open ? 'div' : 'button data-go="sky"'} class="wb-sky"><span><small>서울 · 지금</small><b>${h[0].c}°</b><small>${n} · 최고 ${d.hi}° 최저 ${d.lo}°</small></span><i>${i}</i></${open ? 'div' : 'button'}>`;
  }
  const google = q => `<a class="wb-more" href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener noreferrer">진짜 인터넷에서 찾아보기 ↗</a>`;
  const search = q => { const w = q.split(/\s+/).map(flat).filter(Boolean); return news().filter(x => w.every(k => flat(`${x.t} ${x.s} 뉴스`).includes(k))); };
  const DRAW = {
    home: () => [HOST, `<div class="wb-logo" role="img" aria-label="${LOGO}">${[...LOGO].map(c => `<i>${c}</i>`).join('')}</div>
      <form class="wb-find">${LENS}<input name="q" autocomplete="off" enterkeyhint="search" maxlength="30" aria-label="검색어"></form>
      ${card()}<h2>뉴스</h2>${news().slice(0, SHOWN).map(row).join('') || `<p class="wb-none">${data ? '지금은 뉴스를 불러올 수 없어요.' : '불러오는 중…'}</p>`}`],
    sky: () => ['서울 날씨', `${card(true)}${hours().length ? `<h2>시간별</h2><div class="wb-hours">${hours().slice(0, 24).map((x, i) => `<div><small>${i ? `${new Date(x.t).getHours()}시` : '지금'}</small><i>${sky(x.w, x.t)[0]}</i><b>${x.c}°</b><small>${x.p}%</small></div>`).join('')}</div>
      <h2>이번 주</h2><ul class="wb-days">${days().map((x, i) => `<li><b>${i ? `${DAY[new Date(x.t).getDay()]}요일` : '오늘'}</b><i>${sky(x.w)[0]}</i><small>비·눈 ${x.p}%</small><span>${x.lo}° / <b>${x.hi}°</b></span></li>`).join('')}</ul><p class="wb-from">날씨 자료: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a></p>` : ''}`],
    find: q => { const l = search(q), w = /날씨|기온|온도/.test(q); return [q, `${w ? card() : ''}${l.map(x => row(x).replace('wb-row', 'wb-hit')).join('')}${!l.length && !w ? `<p class="wb-none">${/괴담|귀신|유령|무서운|저주/.test(q) ? '찾지 마세요.<br>그쪽에서 먼저 찾아와요.' : `'${esc(q)}'에 대한 글이 없어요.`}</p>` : ''}${google(q)}`]; },
    odd: i => [`${HOST}/▓▒░█▒`, `<article><h2>${broken(SCARY[i].t)}</h2><small>출처 없음 · 방금</small>${SCARY[i].b.map(line).join('')}</article>`],
  };
  function draw() {
    const { k, v, top } = trail[at], [url, html] = DRAW[k](v);
    bar.value = url; view.className = `wb-view wb-at-${k}`; view.innerHTML = `<i class="wb-load"></i>${html}`; view.scrollTop = top || 0;
    nav('back').disabled = !at; nav('fwd').disabled = at === trail.length - 1;
  }
  const leave = () => { trail[at].top = view.scrollTop; };
  function go(k, v) { leave(); trail = [...trail.slice(0, at + 1), { k, v }]; at++; draw(); }
  function step(n) { if (!trail[at + n]) return; leave(); at += n; draw(); }
  // 뉴스를 누르거나 검색할 때마다 셈. 차례가 되면 무서운 이야기를 대신 보여 주고 true
  function odd() {
    read++;
    const hit = read > SAFE && (read >= LATEST || Math.random() < CHANCE), n = told % SCARY.length;
    if (hit) { told++; read = 0; } keep(); if (hit) go('odd', n); return hit;
  }
  function find(q) {
    bar.blur(); q = q.trim(); if (!q) return;
    if (flat(q) === flat(LOGO) || q === HOST) go('home'); else if (!odd()) go('find', q);
  }

  box.onsubmit = e => { e.preventDefault(); find(e.target.q.value); };
  bar.onfocus = () => bar.select();
  box.onclick = e => {
    const a = e.target.closest('.wb-row, .wb-hit'); if (a) { if (odd()) e.preventDefault(); return; }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('x' in d) ctx.phoneHome();
    else if (d.nav) d.nav === 'home' ? go('home') : step(d.nav === 'back' ? -1 : 1);
    else if (d.go) go(d.go);
  };
  draw();
}
