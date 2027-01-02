// 휴대폰 인터넷 앱: 검색창, 실제 뉴스 제목(누르면 원문이 새 창으로 열림). 가끔 무서운 이야기가 대신 나옴
// 뉴스는 Firestore settings/web 문서에서 읽음. 이야기는 web-pages.js
import { SCARY, META } from './web-pages.js';

const LOGO = 'Hangle', HOST = 'hangle.han'; // 게임 속 검색 사이트
// 무서운 이야기가 나오는 횟수: 뉴스·검색을 SAFE번 하는 동안은 안 나오고, 그다음부터 CHANCE 확률, 늦어도 LATEST번째에 나옴
const SAFE = 2, CHANCE = .25, LATEST = 6;
// 메타 뉴스: 앱을 열 때 META_CHANCE 확률로 한 편이 뉴스 사이에 섞임. 한 번 사라진 글은 META_REST 동안 다시 안 나옴
// 글자 하나에 READ_MS씩 읽을 시간을 준 뒤 사라지고, PEEK_MS 넘게 읽고 나가려 해도 사라짐. ZAP_MS는 화면이 깨지는 시간
const META_CHANCE = 1 / 3, META_REST = 14 * 864e5, READ_MS = 60, PEEK_MS = 4000, ZAP_MS = 300;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const flat = s => s.toLowerCase().replace(/\s+/g, '');
const ICON = { back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' };
const LENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg>';
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;

export function openInternet(ctx, box, name) {
  const key = `hanguk-web-${ctx.me().uid}`;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* 저장된 것이 없으면 처음부터 */ }
  let read = saved.read || 0, told = saved.told || 0;
  const gone = saved.gone || {}; // 사라진 메타 뉴스와 그 시각
  const keep = () => { try { localStorage.setItem(key, JSON.stringify({ read, told, gone })); } catch { /* 저장이 안 돼도 읽을 수는 있음 */ } };
  // 지나온 화면. { k: home | find | meta | odd, v } 와 읽던 자리(top)
  let trail = [{ k: 'home' }], at = 0;

  box.innerHTML = `<form class="wb-top"><label>${LENS}<input name="q" autocomplete="off" enterkeyhint="search" maxlength="30" aria-label="검색어나 주소"></label><button type="button" class="icon-btn" data-x aria-label="인터넷 닫기">✕</button></form>
    <div class="wb-view"></div>
    <nav class="wb-nav"><button data-nav="back" aria-label="뒤로">${svg('back')}</button><button data-nav="fwd" aria-label="앞으로">${svg('fwd')}</button><button data-nav="home" aria-label="첫 화면">${svg('home')}</button></nav>`;
  const view = box.querySelector('.wb-view'), bar = box.querySelector('.wb-top input'), nav = k => box.querySelector(`[data-nav=${k}]`);

  const fill = s => esc(s.replaceAll('{me}', name()).replaceAll('{t}', now()));
  const now = () => { const d = new Date(); return `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const broken = s => `<span class="wb-broken" data-t="${fill(s)}">${fill(s)}</span>`;
  const line = s => s[0] === '!' ? `<p>${broken(s.slice(1))}</p>` : s.startsWith('# ') ? `<h3>${fill(s.slice(2))}</h3>` : `<p>${fill(s)}</p>`;

  /* 실제 뉴스. data: null이면 불러오는 중, 못 받으면 빈 것 */
  let data = null;
  ctx.api.getOne('settings', 'web').catch(() => null).then(d => { data = d || {}; if (!box.hidden && at < trail.length && trail[at].k !== 'odd') draw(); });
  const fresh = META.filter(x => !(Date.now() - gone[x.id] < META_REST));
  let meta = Math.random() < META_CHANCE ? fresh[Math.floor(Math.random() * fresh.length)] : null, opened = 0, timer = 0;
  const place = 1 + Math.floor(Math.random() * 3), born = Date.now();
  const news = () => { const l = (data?.news?.list || []).filter(x => /^https:\/\//.test(x.u)); if (meta && l.length) l.splice(place, 0, { ...meta, d: born }); return l; };
  const when = t => { if (!t) return ''; const d = new Date(t), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return ` · ${n === 0 ? '오늘' : n === 1 ? '어제' : `${d.getMonth() + 1}월 ${d.getDate()}일`}`; };
  const row = x => x.b ? `<button class="wb-row" data-meta><small>${esc(x.s)}${when(x.d)}</small><b>${esc(x.t)}</b></button>` : `<a class="wb-row" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer"><small>${esc(x.s)}${when(x.d)}</small><b>${esc(x.t)}</b></a>`;
  const google = q => `<a class="wb-more" href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener noreferrer">진짜 인터넷에서 찾아보기 ↗</a>`;
  const search = q => { const w = q.split(/\s+/).map(flat).filter(Boolean); return news().filter(x => w.every(k => flat(`${x.t} ${x.s} 뉴스`).includes(k))); };
  const DRAW = {
    home: () => [HOST, `<div class="wb-logo" role="img" aria-label="${LOGO}">${[...LOGO].map(c => `<i>${c}</i>`).join('')}</div>
      <form class="wb-find">${LENS}<input name="q" autocomplete="off" enterkeyhint="search" maxlength="30" aria-label="검색어"></form>
      <h2>뉴스</h2>${news().map(row).join('') || `<p class="wb-none">${data ? '지금은 뉴스를 불러올 수 없어요.' : '불러오는 중…'}</p>`}`],
    find: q => { const l = search(q); return [q, `${l.map(x => row(x).replace('wb-row', 'wb-hit')).join('')}${!l.length ? `<p class="wb-none">${/괴담|귀신|유령|무서운|저주/.test(q) ? '찾지 마세요.<br>그쪽에서 먼저 찾아와요.' : `'${esc(q)}'에 대한 글이 없어요.`}</p>` : ''}${google(q)}`]; },
    meta: () => [`${HOST}/news`, `<article><h2>${esc(meta.t)}</h2><small>${esc(meta.s)}${when(born)}</small>${meta.b.map(line).join('')}</article>`],
    odd: i => [`${HOST}/▓▒░█▒`, `<article><h2>${broken(SCARY[i].t)}</h2><small>출처 없음 · 방금</small>${SCARY[i].b.map(line).join('')}</article>`],
  };
  function draw() {
    clearTimeout(timer);
    const { k, v, top } = trail[at], [url, html] = DRAW[k](v);
    bar.value = url; view.className = `wb-view wb-at-${k}`; view.innerHTML = `<i class="wb-load"></i>${html}`; view.scrollTop = top || 0;
    nav('back').disabled = !at; nav('fwd').disabled = at === trail.length - 1;
  }
  // 메타 뉴스 읽기 → 화면이 잠깐 깨지고, 글이 목록에서도 사라진 채 앞 화면으로 돌아감
  function readMeta() { go('meta'); opened = Date.now(); timer = setTimeout(vanish, meta.b.join('').length * READ_MS); }
  function vanish() {
    clearTimeout(timer); if (!view.isConnected) return;
    box.classList.add('wb-zap'); gone[meta.id] = Date.now(); keep();
    setTimeout(() => { box.classList.remove('wb-zap'); if (!view.isConnected) return; meta = null; at--; trail = trail.slice(0, at + 1); draw(); }, ZAP_MS);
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
    bar.blur(); q = q.trim(); if (!q || box.classList.contains('wb-zap')) return;
    if (flat(q) === flat(LOGO) || q === HOST) go('home'); else if (!odd()) go('find', q);
  }

  box.onsubmit = e => { e.preventDefault(); find(e.target.q.value); };
  bar.onfocus = () => bar.select();
  box.onclick = e => {
    if (box.classList.contains('wb-zap')) return;
    const a = e.target.closest('a.wb-row, a.wb-hit'); if (a) { if (odd()) e.preventDefault(); return; }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('x' in d) ctx.phoneHome();
    else if ('meta' in d) readMeta();
    else if (d.nav && trail[at].k === 'meta' && Date.now() - opened > PEEK_MS) vanish();
    else if (d.nav) d.nav === 'home' ? go('home') : step(d.nav === 'back' ? -1 : 1);
  };
  draw();
}
