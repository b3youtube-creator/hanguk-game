// 휴대폰 인터넷 앱: 검색창과 속보. 진짜 인터넷이 아니라 게임 안의 지어낸 소식이고, 읽다 보면 가끔 무서운 속보가 대신 나옴
// 속보와 이야기는 web-pages.js. 서버에는 아무것도 저장하지 않고, 나온 이야기 순서만 이 기기에 남김
import { NEWS, SCARY } from './web-pages.js';

const LOGO = '두리번', HOST = 'duribun.han'; // 게임 속 검색 사이트
// 무서운 이야기가 나오는 횟수: 속보를 SAFE개 읽는 동안은 안 나오고, 그다음부터 CHANCE 확률, 늦어도 LATEST번째에 나옴
const SAFE = 2, CHANCE = .25, LATEST = 7;
// 새 속보가 올라오는 간격과 첫 화면에 보이는 개수. 시계로 정해서 모두에게 같은 속보가 보이고, 끝까지 돌면 처음부터 다시 나옴
const GAP = 25 * 6e4, SHOWN = 10;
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
  // 지나온 화면. { k: home | page | find | odd, v } 와 읽던 자리(top)
  let trail = [{ k: 'home' }], at = 0;

  box.innerHTML = `<form class="wb-top"><label>${LENS}<input name="q" autocomplete="off" enterkeyhint="search" maxlength="30" aria-label="검색어나 주소"></label><button type="button" class="icon-btn" data-x aria-label="인터넷 닫기">✕</button></form>
    <div class="wb-view"></div>
    <nav class="wb-nav"><button data-nav="back" aria-label="뒤로">${svg('back')}</button><button data-nav="fwd" aria-label="앞으로">${svg('fwd')}</button><button data-nav="home" aria-label="첫 화면">${svg('home')}</button></nav>`;
  const view = box.querySelector('.wb-view'), bar = box.querySelector('.wb-top input'), nav = k => box.querySelector(`[data-nav=${k}]`);

  const fill = s => esc(s.replaceAll('{me}', name()).replaceAll('{t}', now()));
  const now = () => { const d = new Date(); return `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
  // i번째 속보가 가장 최근에 올라온 시각
  const since = i => { const n = Math.floor(Date.now() / GAP), len = NEWS.length; return (n - (((n - i) % len) + len) % len) * GAP; };
  const ago = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : `${Math.floor(m / 60)}시간 전`; };
  const broken = s => `<span class="wb-broken" data-t="${fill(s)}">${fill(s)}</span>`;
  const row = i => `<button class="wb-row" data-page="${i}"><small><em>속보</em>${ago(since(i))}</small><b>${esc(NEWS[i].t)}</b></button>`;
  const line = s => s[0] === '!' ? `<p>${broken(s.slice(1))}</p>` : s.startsWith('# ') ? `<h3>${fill(s.slice(2))}</h3>` : `<p>${fill(s)}</p>`;
  const latest = () => NEWS.map((_, i) => i).sort((a, b) => since(b) - since(a));
  const search = q => { const w = q.split(/\s+/).map(flat).filter(Boolean); return latest().filter(i => { const all = flat(['속보', NEWS[i].t, ...NEWS[i].b].join(' ')); return w.every(x => all.includes(x)); }); };
  const DRAW = {
    home: () => [HOST, `<div class="wb-logo" aria-label="${LOGO}">${[...LOGO].map(c => `<i>${c}</i>`).join('')}</div>
      <form class="wb-find">${LENS}<input name="q" autocomplete="off" enterkeyhint="search" maxlength="30" aria-label="검색어"></form>
      <h2>실시간 속보</h2>${latest().slice(0, SHOWN).map(i => row(i)).join('')}`],
    find: q => { const l = search(q); return [q, l.map(i => `<button class="wb-hit" data-page="${i}"><small>${HOST} · ${ago(since(i))}</small><b>${esc(NEWS[i].t)}</b><span>${esc(NEWS[i].b[0])}</span></button>`).join('') || `<p class="wb-none">${/괴담|귀신|유령|무서운|저주/.test(q) ? '찾지 마세요.<br>그쪽에서 먼저 찾아와요.' : `'${esc(q)}'에 대한 속보가 없어요.<br>다른 말로 찾아보세요.`}</p>`]; },
    page: i => article(NEWS[i], `${HOST}/${100 + +i}`, ago(since(i))),
    odd: i => article(SCARY[i], `${HOST}/▓▒░█▒`, '방금', true),
  };
  function article(p, url, when, odd) {
    const says = p.c ? `<h3 class="wb-says">댓글 ${p.c.length}</h3><ul>${p.c.map(([w, m]) => `<li><b>${esc(w)}</b>${line(m)}</li>`).join('')}</ul>` : '';
    return [url, `<article><em>속보</em><h2>${odd ? broken(p.t) : esc(p.t)}</h2><small>${p.w ? `${esc(p.w)}${/팀|부$/.test(p.w) ? '' : ' 기자'} · ` : ''}${when}</small>${p.b.map(line).join('')}${says}</article>`];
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
    if (q === LOGO || q === HOST) go('home'); else go('find', q);
  }

  box.onsubmit = e => { e.preventDefault(); find(e.target.q.value); };
  bar.onfocus = () => bar.select();
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('x' in d) ctx.phoneHome();
    else if (d.nav) d.nav === 'home' ? go('home') : step(d.nav === 'back' ? -1 : 1);
    else if (d.page) open(d.page);
  };
  draw();
}
