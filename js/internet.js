// 휴대폰 인터넷 앱: 진짜 인터넷이 아니라 게임 안의 가상 사이트. 글을 읽다 보면 가끔 무서운 이야기가 대신 나옴
// 글과 이야기는 web-pages.js. 서버에는 아무것도 저장하지 않고, 나온 이야기 순서만 이 기기에 남김
import { PORTAL, SITES, TRENDS, PAGES, SCARY } from './web-pages.js';

// 무서운 이야기가 나오는 횟수: 글을 SAFE개 읽는 동안은 안 나오고, 그다음부터 CHANCE 확률, 늦어도 LATEST번째 글에서 나옴
const SAFE = 2, CHANCE = .25, LATEST = 7;
const DAY = 864e5;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const flat = s => s.toLowerCase().replace(/\s+/g, '');
const ICON = { back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;

export function openInternet(ctx, box, name) {
  const key = `hanguk-web-${ctx.me().uid}`;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* 저장된 것이 없으면 처음부터 */ }
  let read = saved.read || 0, told = saved.told || 0;
  const keep = () => { try { localStorage.setItem(key, JSON.stringify({ read, told })); } catch { /* 저장이 안 돼도 읽을 수는 있음 */ } };
  // 지나온 화면. { k: home | site | page | find | odd, v } 와 읽던 자리(top)
  let trail = [{ k: 'home' }], at = 0;

  box.innerHTML = `<form class="wb-top"><label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg><input name="q" autocomplete="off" enterkeyhint="search" maxlength="30" aria-label="검색어나 주소"></label><button type="button" class="icon-btn" data-x aria-label="인터넷 닫기">✕</button></form>
    <div class="wb-view"></div>
    <nav class="wb-nav"><button data-nav="back" aria-label="뒤로">${svg('back')}</button><button data-nav="fwd" aria-label="앞으로">${svg('fwd')}</button><button data-nav="home" aria-label="첫 화면">${svg('home')}</button></nav>`;
  const view = box.querySelector('.wb-view'), bar = box.querySelector('.wb-top input'), nav = k => box.querySelector(`[data-nav=${k}]`);

  const fill = s => esc(s.replaceAll('{me}', name()).replaceAll('{t}', now()));
  const now = () => { const d = new Date(); return `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const date = d => { const x = new Date(Date.now() - d * DAY); return `${x.getFullYear()}. ${x.getMonth() + 1}. ${x.getDate()}.`; };
  const broken = s => `<span class="wb-broken" data-t="${fill(s)}">${fill(s)}</span>`;
  const mark = s => `<i class="wb-mark" style="background:${SITES[s][2]}">${SITES[s][0][0]}</i>`;
  const row = p => `<button class="wb-row" data-page="${PAGES.indexOf(p)}">${mark(p.s)}<span><b>${esc(p.t)}</b><small>${SITES[p.s][0]} · ${date(p.d)}</small></span></button>`;
  const line = s => s[0] === '!' ? `<p>${broken(s.slice(1))}</p>` : s.startsWith('# ') ? `<h3>${fill(s.slice(2))}</h3>` : `<p>${fill(s)}</p>`;

  // 첫 화면의 글은 날마다 다른 자리부터 보여 줌
  const daily = () => { const n = Math.floor(Date.now() / DAY) * 5; return Array.from({ length: 7 }, (_, i) => PAGES[(n + i * 5) % PAGES.length]); };
  const search = q => { const w = q.split(/\s+/).map(flat).filter(Boolean); return PAGES.filter(p => { const all = flat([p.t, SITES[p.s][0], ...p.b].join(' ')); return w.every(x => all.includes(x)); }); };
  const DRAW = {
    home: () => [PORTAL[1], `<div class="wb-logo">${PORTAL[0]}</div>
      <form class="wb-find"><input name="q" autocomplete="off" enterkeyhint="search" maxlength="30" placeholder="무엇을 찾고 있나요?" aria-label="검색어"><button>검색</button></form>
      <div class="wb-sites">${Object.entries(SITES).map(([id, s]) => `<button data-site="${id}">${mark(id)}${s[0]}</button>`).join('')}</div>
      <h2>실시간 검색어</h2><ol class="wb-hot">${TRENDS.map((t, i) => `<li><button data-q="${esc(t)}"><em>${i + 1}</em>${esc(t)}</button></li>`).join('')}</ol>
      <h2>오늘의 글</h2>${daily().map(row).join('')}`],
    site: id => [SITES[id][1], `<header class="wb-site" style="background:${SITES[id][2]}"><b>${SITES[id][0]}</b><span>${SITES[id][3]}</span></header>${PAGES.filter(p => p.s === id).sort((a, b) => a.d - b.d).map(row).join('')}`],
    find: q => { const l = search(q); return [q, `<h2>'${esc(q)}' 검색 결과 ${l.length}개</h2>${l.map(row).join('') || `<p class="wb-none">${/괴담|귀신|유령|무서운|저주/.test(q) ? '찾지 마세요.<br>그쪽에서 먼저 찾아와요.' : '두리번거려 봤지만 아무것도 없어요.<br>다른 말로 찾아보세요.'}</p>`}`]; },
    page: i => article(PAGES[i], `${SITES[PAGES[i].s][1]}/${100 + +i}`),
    odd: i => article(SCARY[i], `${(SITES[SCARY[i].s] || PORTAL)[1]}/▓▒░█▒`, true),
  };
  function article(p, url, odd) {
    const says = p.c ? `<h3 class="wb-says">${p.s === 'qna' ? '답변' : '댓글'} ${p.c.length}</h3><ul>${p.c.map(([w, m]) => `<li><b>${esc(w)}</b>${line(m)}</li>`).join('')}</ul>` : '';
    return [url, `${SITES[p.s] ? `<button class="wb-site" data-site="${p.s}" style="background:${SITES[p.s][2]}"><b>${SITES[p.s][0]}</b></button>` : ''}
      <article><h2>${odd ? broken(p.t) : esc(p.t)}</h2><small>${esc(p.w)} · ${date(p.d)}</small>${p.b.map(line).join('')}${says}</article>`];
  }
  function draw() {
    const { k, v, top } = trail[at], [url, html] = DRAW[k](v);
    bar.value = url; view.className = `wb-view wb-at-${k}`; view.innerHTML = `<i class="wb-load"></i>${html}`; view.scrollTop = top || 0;
    nav('back').disabled = !at; nav('fwd').disabled = at === trail.length - 1;
  }
  const leave = () => { trail[at].top = view.scrollTop; };
  function go(k, v) { leave(); trail = [...trail.slice(0, at + 1), { k, v }]; at++; draw(); }
  function step(n) { if (!trail[at + n]) return; leave(); at += n; draw(); }
  // 글 열기. 가끔은 누른 글 대신 무서운 이야기가 차례대로 나옴
  function open(i) {
    read++;
    const odd = read > SAFE && (read >= LATEST || Math.random() < CHANCE);
    if (!odd) { keep(); return go('page', i); }
    const n = told % SCARY.length; told++; read = 0; keep(); go('odd', n);
  }
  function find(q) {
    bar.blur(); q = q.trim(); if (!q) return;
    const site = Object.keys(SITES).find(id => q === SITES[id][0] || q.startsWith(SITES[id][1]));
    if (site) go('site', site); else if (q === PORTAL[0] || q === PORTAL[1]) go('home'); else go('find', q);
  }

  box.onsubmit = e => { e.preventDefault(); find(e.target.q.value); };
  bar.onfocus = () => bar.select();
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('x' in d) ctx.phoneHome();
    else if (d.nav) d.nav === 'home' ? go('home') : step(d.nav === 'back' ? -1 : 1);
    else if (d.site) go('site', d.site);
    else if (d.page) open(d.page);
    else if (d.q) go('find', d.q);
  };
  draw();
}
