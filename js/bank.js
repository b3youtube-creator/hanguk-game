// 휴대폰 은행 앱: 통장(코인 내역), 적금, 학자금 갚기. 내역은 한 사람의 한 달 치가 문서 하나 (bank/{uid}_{2027-01})
import { ico } from './icons.js';
import { today, TUITION, tuitionLeft } from './study.js';
export const monthOf = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
// 내역 한 줄: t 시각, n 들어오면 +, 나가면 -, w 어디에, b 남은 돈, own n 중에서 적금에 넣거나 뺀 내 원금 (번 돈도 쓴 돈도 아님)
export const bankLine = (n, w, b, own = 0) => ({ t: Date.now(), n, w, b, ...(own ? { own } : {}) });

/* ---------- 적금 규칙: 하루 한 번 넣고, 만기에 원금과 이자를 받음. 매일 넣으면 full 이자, 하루라도 빠지면 rate 이자 ---------- */
const PLANS = [{ n: 3, name: '3일 적금', rate: 5, full: 10 }, { n: 7, name: '7일 적금', rate: 10, full: 20 }];
const SAVE_MIN = 10, SAVE_MAX = 500; // 하루에 넣는 코인
// 내 정보의 save: { d 시작한 날, n 며칠짜리, days: { 0: 첫날 넣은 돈, 2: 셋째 날 넣은 돈 } }
export const savedSum = s => Object.values(s?.days || {}).reduce((a, b) => a + b, 0);
function saving(s) {
  if (!s) return null;
  const plan = PLANS.find(p => p.n === s.n), day = Math.max(0, Math.round((Date.parse(today()) - Date.parse(s.d)) / 864e5)), sum = savedSum(s), cnt = Object.keys(s.days).length;
  const rate = cnt >= s.n ? plan.full : plan.rate;
  return { ...s, plan, day, sum, cnt, rate, interest: Math.round(sum * rate / 100), done: day >= s.n, can: day < s.n && !s.days[day], perfect: cnt + Math.max(0, s.n - day - (s.days[day] ? 1 : 0)) >= s.n };
}

const START = '2027-01'; // 은행 앱이 생긴 달. 그 전 내역은 저장된 적이 없음
const DAY = ['일', '월', '화', '수', '목', '금', '토'];
const net = x => x.n - (x.own || 0);
const FILTERS = [['all', '전체', () => true], ['in', '모은 돈', x => net(x) > 0], ['out', '쓴 돈', x => net(x) < 0]];
const won = n => Math.abs(n).toLocaleString();
const sum = l => l.reduce((s, x) => s + (x.w === '코인 리셋' ? 0 : net(x)), 0); // 모두의 코인을 맞춘 날은 쓴 돈으로 안 침
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const move = (m, k) => { const [y, n] = m.split('-').map(Number); return monthOf(new Date(y, n - 1 + k, 1)); };

// 얼마를 넣을지 고르는 창 (적금, 학자금). pay가 true를 주면 창을 닫고 done
function amountSheet(ctx, { title, text, min, max, quick, label, pay, done }) {
  const b = ctx.sheet(`<div class="bk-pay"><h2>${title}</h2><p>${text}</p>
    <input class="input" type="number" inputmode="numeric" min="${min}" max="${max}" placeholder="얼마를 ${label}까요?" aria-label="코인">
    <div class="bk-quick">${quick.filter(n => n <= max).map(n => `<button data-n="${n}">${won(n)}</button>`).join('')}<button data-n="${max}" ${max < min ? 'disabled' : ''}>최대</button></div>
    <button class="btn primary wide" data-ok disabled>${max < min ? '코인이 모자라요' : '금액을 정해 주세요'}</button></div>`);
  const input = b.querySelector('input'), ok = b.querySelector('[data-ok]'), val = () => Number(input.value);
  const good = () => Number.isInteger(val()) && val() >= min && val() <= max;
  const paint = () => { if (max < min) return; ok.disabled = !good(); ok.textContent = good() ? `${won(val())}코인 ${label}기` : !input.value ? '금액을 정해 주세요' : val() > max ? `${won(max)}코인까지 ${label}을 수 있어요` : `${won(min)}코인부터 돼요`; };
  input.oninput = paint;
  b.querySelectorAll('[data-n]').forEach(el => el.onclick = () => { input.value = el.dataset.n; paint(); });
  ok.onclick = async () => { if (!good()) return; ok.disabled = true; if (await pay(val())) { ctx.closeSheet(); done(); } else paint(); };
}
// 학자금 갚기: 기한도 이자도 없이 원하는 만큼. 은행 앱과 e-class 졸업요건에서 같이 씀
export function payLoan(ctx, done) {
  const p = ctx.profile(), left = tuitionLeft(p), have = p.coins || 0; if (!left) return;
  amountSheet(ctx, { title: '학자금 갚기', text: `남은 학자금 <b>${won(left)}코인</b><br>지금 ${won(have)}코인이 있어요.`, min: 1, max: Math.min(left, have), quick: [100, 500, 1000], label: '갚', done,
    pay: async n => {
      const rest = tuitionLeft(ctx.profile()) - n; if (rest < 0) { ctx.toast('남은 학자금보다 많아요'); return false; }
      if (!await ctx.act({ coins: -n, memo: '학자금 갚기', inc: { tuitionPaid: n }, set: rest ? {} : { tuition: true } })) return false;
      ctx.toast(rest ? `학자금이 ${won(rest)}코인 남았어요` : '학자금을 모두 갚았어요! 축하해요'); return true;
    } });
}

export function openBank(ctx, box) {
  let tab = 'book';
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
  const act = async (el, o, msg) => { el.disabled = true; if (await ctx.act(o)) { ctx.toast(msg); load(); } else el.disabled = false; };
  // 넣기: 첫날이면 적금을 새로 만들고, 아니면 오늘 칸을 채움
  function putIn(plan) {
    const have = ctx.profile().coins || 0;
    amountSheet(ctx, { title: plan.name, text: `하루 한 번, ${SAVE_MIN}~${SAVE_MAX}코인을 넣어요.<br>지금 ${won(have)}코인이 있어요.`, min: SAVE_MIN, max: Math.min(SAVE_MAX, have), quick: [50, 100, 300], label: '넣', done: load,
      pay: async n => {
        const s = saving(ctx.profile().save); if (s && !s.can) { ctx.toast('오늘은 이미 넣었어요'); return false; }
        if (!await ctx.act({ coins: -n, own: -n, memo: plan.name, set: s ? { [`save.days.${s.day}`]: n } : { save: { d: today(), n: plan.n, days: { 0: n } } } })) return false;
        ctx.toast(`적금에 ${won(n)}코인을 넣었어요`); return true;
      } });
  }
  function saveHTML() {
    const s = saving(ctx.profile().save);
    if (!s) return `<p class="bk-tip">하루에 한 번 ${SAVE_MIN}~${SAVE_MAX}코인씩 넣고, 만기에 이자와 함께 받아요. 적금은 한 번에 하나만 들 수 있어요.</p>
      ${PLANS.map((p, i) => `<section class="bk-box"><div class="bk-row"><h3>${p.name}</h3><b class="plus">이자 최대 ${p.full}%</b></div><p>${p.n}일 내내 넣으면 이자 ${p.full}%<br>하루라도 빠지면 이자 ${p.rate}%</p><button class="btn primary wide" data-plan="${i}">가입하고 첫날 넣기</button></section>`).join('')}`;
    return `<section class="bk-card"><span>${s.plan.name} · ${s.done ? '만기가 됐어요' : `${s.day + 1}일째 · 만기까지 ${s.n - s.day}일`}</span><b>${ico('coin')}${won(s.sum)}<small>코인</small></b></section>
      <section class="bk-box"><ol class="bk-stamps">${[...Array(s.n)].map((_, i) => `<li class="${s.days[i] ? 'on' : i < s.day ? 'miss' : i === s.day ? 'now' : ''}"><i>${s.days[i] ? '✓' : i + 1}</i><small>${s.days[i] ? won(s.days[i]) : i < s.day ? '빠짐' : i === s.day ? '오늘' : ''}</small></li>`).join('')}</ol>
      <p>${s.done ? `이자 ${s.rate}%가 붙어서 <b>${won(s.sum + s.interest)}코인</b>을 받아요.` : s.perfect ? `끝까지 매일 넣으면 이자 ${s.plan.full}%를 받아요.` : `빠진 날이 있어서 만기에 이자 ${s.plan.rate}%를 받아요.`}</p>
      ${s.done ? '<button class="btn primary wide" data-take>만기 적금 받기</button>' : `<button class="btn primary wide" data-in ${s.can ? '' : 'disabled'}>${s.can ? '오늘 넣기' : '오늘은 넣었어요'}</button><button class="bk-quit" data-quit>중간에 해지하기</button>`}</section>`;
  }
  function loanHTML() {
    const p = ctx.profile(), left = tuitionLeft(p), paid = TUITION - left;
    return `<section class="bk-card"><span>${left ? '남은 학자금' : '학자금'}</span><b>${left ? `${ico('coin')}${won(left)}<small>코인</small>` : p.graduated && !p.tuition ? '안 내도 돼요' : '모두 갚았어요!'}</b></section>
      <section class="bk-box"><div class="bar"><i style="width:${paid / TUITION * 100}%"></i></div><div class="bk-row"><span>갚은 돈 ${won(paid)}</span><span>전체 ${won(TUITION)}</span></div>
      <p>${left ? '기한도 이자도 없어요. 생각날 때 원하는 만큼만 갚아요. 다 갚으면 졸업요건 하나가 채워져요.' : '졸업요건의 학자금이 채워졌어요.'}</p>${left ? '<button class="btn primary wide" data-loan>갚기</button>' : ''}</section>`;
  }
  function bindMoney() {
    const on = (q, f) => box.querySelectorAll(q).forEach(el => el.onclick = () => f(el)), s = saving(ctx.profile().save);
    on('[data-plan]', el => putIn(PLANS[el.dataset.plan])); on('[data-in]', () => putIn(s.plan)); on('[data-loan]', () => payLoan(ctx, load));
    on('[data-take]', el => act(el, { coins: s.sum + s.interest, own: s.sum, memo: `적금 만기 (이자 ${won(s.interest)})`, set: { save: null } }, `적금을 받았어요! 이자 +${won(s.interest)}코인`));
    on('[data-quit]', el => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = '이자 없이 넣은 돈만 돌려받아요. 한 번 더 누르면 해지'; return; } act(el, { coins: s.sum, own: s.sum, memo: '적금 해지', set: { save: null } }, `${won(s.sum)}코인을 돌려받았어요`); });
  }
  function draw() {
    const [y, m] = month.split('-').map(Number), tot = f => log ? won(sum(log.filter(f))) : '…';
    box.innerHTML = `<header><h2>한국대 은행</h2><button class="icon-btn" data-x aria-label="은행 닫기">✕</button></header>
      <div class="bk-nav" role="tablist">${[['book', '통장'], ['save', '적금'], ['loan', '학자금']].map(([id, name]) => `<button role="tab" data-v="${id}" aria-selected="${id === tab}">${name}</button>`).join('')}</div>
      ${tab === 'save' ? saveHTML() : tab === 'loan' ? loanHTML() : `      <section class="bk-card"><span>내 통장</span><b>${ico('coin')}${(ctx.profile().coins || 0).toLocaleString()}<small>코인</small></b></section>
      <div class="bk-month"><button data-go="-1" aria-label="이전 달" ${month <= first ? 'disabled' : ''}>‹</button><b>${y}년 ${m}월</b><button data-go="1" aria-label="다음 달" ${month >= now ? 'disabled' : ''}>›</button></div>
      <div class="bk-sum"><div><span>모은 돈</span><b class="plus">+${tot(x => net(x) > 0)}</b></div><div><span>쓴 돈</span><b>-${tot(x => net(x) < 0)}</b></div></div>
      <div class="bk-tabs">${FILTERS.map(([id, name]) => `<button data-f="${id}" aria-pressed="${id === filter}">${name}</button>`).join('')}</div>
      ${list()}${month === first ? '<p class="bk-old">은행 앱이 생기기 전 내역은 남아 있지 않아요.</p>' : ''}`}`;
    box.querySelectorAll('[data-v]').forEach(el => el.onclick = () => { tab = el.dataset.v; draw(); });
    bindMoney();
    box.querySelector('[data-x]').onclick = () => ctx.phoneHome();
    box.querySelectorAll('[data-go]').forEach(el => el.onclick = () => { month = move(month, +el.dataset.go); load(); });
    box.querySelectorAll('[data-f]').forEach(el => el.onclick = () => { filter = el.dataset.f; draw(); });
    const r = box.querySelector('[data-retry]'); if (r) r.onclick = load;
  }
  load();
}
