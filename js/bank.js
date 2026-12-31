// 휴대폰 은행 앱: 코인이 언제 얼마나 들어오고 나갔는지. 내역은 한 사람의 한 달 치가 문서 하나 (bank/{uid}_{2027-01})
import { ico } from './icons.js';
export const monthOf = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
// 내역 한 줄: t 시각, n 들어오면 +, 나가면 -, w 어디에, b 남은 돈
export const bankLine = (n, w, b) => ({ t: Date.now(), n, w, b });

const START = '2027-01'; // 은행 앱이 생긴 달. 그 전 내역은 저장된 적이 없음
const DAY = ['일', '월', '화', '수', '목', '금', '토'];
const FILTERS = [['all', '전체', () => true], ['in', '모은 돈', x => x.n > 0], ['out', '쓴 돈', x => x.n < 0]];
const won = n => Math.abs(n).toLocaleString();
const sum = l => l.reduce((s, x) => s + (x.w === '코인 리셋' ? 0 : x.n), 0); // 모두의 코인을 맞춘 날은 쓴 돈으로 안 침
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const move = (m, k) => { const [y, n] = m.split('-').map(Number); return monthOf(new Date(y, n - 1 + k, 1)); };

export function openBank(ctx, box) {
  const now = monthOf(), first = START < now ? START : now;
  let month = now, filter = 'all', log = null, failed = false;
  async function load() {
    const m = month; log = null; failed = false; draw();
    let got = null; try { got = await ctx.api.getBank(ctx.me().uid, m); } catch { /* 아래에서 다시 시도 버튼을 보여 줌 */ }
    if (m !== month || box.hidden) return; // 그사이 다른 달로 넘겼거나 앱을 닫음
    log = got?.sort((a, b) => b.t - a.t); failed = !got; draw();
  }
  function list() {
    if (failed) return '<div class="bk-none">내역을 불러오지 못했어요.<button class="btn primary small" data-retry>다시 시도</button></div>';
    if (!log) return '<div class="bk-none">불러오는 중…</div>';
    const l = log.filter(FILTERS.find(f => f[0] === filter)[2]);
    if (!l.length) return `<div class="bk-none">${filter === 'out' ? '이 달에 쓴 돈이 없어요.' : filter === 'in' ? '이 달에 모은 돈이 없어요.' : '이 달에는 아직 내역이 없어요.'}</div>`;
    const days = new Map(); l.forEach(x => { const k = new Date(x.t).getDate(); days.set(k, [...(days.get(k) || []), x]); });
    return [...days.values()].map(d => { const a = new Date(d[0].t); return `<section class="bk-day"><h3>${a.getMonth() + 1}월 ${a.getDate()}일 ${DAY[a.getDay()]}요일</h3><ul>${d.map(x => { const t = new Date(x.t); return `<li><div><b>${esc(x.w)}</b><small>${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}</small></div><div class="bk-n"><b class="${x.n > 0 ? 'plus' : ''}">${x.n > 0 ? '+' : '-'}${won(x.n)}</b><small>잔액 ${x.b.toLocaleString()}</small></div></li>`; }).join('')}</ul></section>`; }).join('');
  }
  function draw() {
    const [y, m] = month.split('-').map(Number), tot = f => log ? won(sum(log.filter(f))) : '…';
    box.innerHTML = `<header><h2>한국대 은행</h2><button class="icon-btn" data-x aria-label="은행 닫기">✕</button></header>
      <section class="bk-card"><span>내 통장</span><b>${ico('coin')}${(ctx.profile().coins || 0).toLocaleString()}<small>코인</small></b></section>
      <div class="bk-month"><button data-go="-1" aria-label="이전 달" ${month <= first ? 'disabled' : ''}>‹</button><b>${y}년 ${m}월</b><button data-go="1" aria-label="다음 달" ${month >= now ? 'disabled' : ''}>›</button></div>
      <div class="bk-sum"><div><span>모은 돈</span><b class="plus">+${tot(x => x.n > 0)}</b></div><div><span>쓴 돈</span><b>-${tot(x => x.n < 0)}</b></div></div>
      <div class="bk-tabs">${FILTERS.map(([id, name]) => `<button data-f="${id}" aria-pressed="${id === filter}">${name}</button>`).join('')}</div>
      ${list()}${month === first ? '<p class="bk-old">은행 앱이 생기기 전 내역은 남아 있지 않아요.</p>' : ''}`;
    box.querySelector('[data-x]').onclick = () => ctx.phoneHome();
    box.querySelectorAll('[data-go]').forEach(el => el.onclick = () => { month = move(month, +el.dataset.go); load(); });
    box.querySelectorAll('[data-f]').forEach(el => el.onclick = () => { filter = el.dataset.f; draw(); });
    const r = box.querySelector('[data-retry]'); if (r) r.onclick = load;
  }
  load();
}
