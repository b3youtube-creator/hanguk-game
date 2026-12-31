// 학사일정 달력 (지도에서 간판을 잠시 빼서 지금은 여는 곳이 없음. 다시 쓰려면 openSchedule(ctx)를 부르는 버튼을 달면 됨). 일정은 study.js의 schoolEvents
import { SCHEDULE } from './data.js';
import { progress, schoolEvents, dayText, today, GRAD_CREDIT, GRAD_GPA, GRAD_ACH, TUITION } from './study.js';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'], FIRST = '2027-01', LAST = '2027-02'; // 보여 줄 달
const p2 = n => String(n).padStart(2, '0'), move = (m, n) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}`; };
const dot = d => `${+d.slice(5, 7)}.${+d.slice(8)}.`;

// 한 주: 날짜 줄, 그 아래에 하루짜리 일정 이름과 기간 띠 (이름과 띠가 겹치는 주만 띠를 한 줄 내림)
function weekHTML(cells, events, now) {
  const has = cells.filter(Boolean), inside = (e, d) => d && e.from <= d && d <= e.to;
  const one = events.filter(e => e.from === e.to && has.includes(e.from)), long = events.filter(e => e.from !== e.to && has.some(d => inside(e, d)));
  const row = one.some(o => long.some(e => inside(e, o.from))) ? 3 : 2;
  const day = (d, i) => {
    if (!d) return '';
    const off = i === 0 || events.some(e => e.type === 'holiday' && inside(e, d));
    return `<b class="cal-d${off ? ' sun' : i === 6 ? ' sat' : ''}${d === now ? ' cal-today' : ''} ${one.find(e => e.from === d)?.type || ''}" style="grid-column:${i + 1}"${d === now ? ' aria-label="오늘 ' + +d.slice(8) + '일"' : ''}>${+d.slice(8)}</b>`;
  };
  const names = one.map(e => `<span class="cal-n ${e.type}" style="grid-area:2/${cells.indexOf(e.from) + 1}/span ${row === 3 ? 1 : 2}/auto">${e.name}</span>`);
  const bars = long.map((e, k) => {
    const on = cells.map((d, i) => inside(e, d) ? i : -1).filter(i => i >= 0), n = on.length;
    return `<div class="cal-bar ${e.type}" style="grid-area:${row + k}/${on[0] + 1}/auto/span ${n}">${n > 1 ? `${e.name}${n > 3 ? ` (${dot(e.from)} ~ ${dot(e.to)})` : ''}` : ''}</div>`;
  });
  return `<div class="cal-w">${cells.map(day).join('')}${names.join('')}${bars.join('')}</div>`;
}

export function openSchedule(ctx, month) {
  const events = schoolEvents(ctx.settings()), now = today(), pr = progress(ctx.profile());
  // 관리자가 날짜를 3월 뒤로 미루면 그 달까지 넘길 수 있음
  const last = events.reduce((m, e) => e.to.slice(0, 7) > m ? e.to.slice(0, 7) : m, LAST), cur = now.slice(0, 7);
  const m = month || (cur < FIRST ? FIRST : cur > last ? last : cur), count = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), lead = new Date(`${m}-01T00:00:00`).getDay();
  const cells = Array.from({ length: Math.ceil((lead + count) / 7) * 7 }, (_, i) => i < lead || i >= lead + count ? null : `${m}-${p2(i - lead + 1)}`);
  const next = events.find(e => e.from >= now && ['exam', 'review', 'party'].includes(e.type)), left = next && Math.round((Date.parse(next.from) - Date.parse(now)) / 864e5);
  const b = ctx.sheet(`<div class="cal">
    <div class="cal-now">오늘 <b>${dayText(now)} ${WEEK[new Date(`${now}T00:00:00`).getDay()]}요일</b>${next ? `<span>${left ? `${next.name}까지 ${left}일` : `오늘 ${next.name}`}</span>` : ''}</div>
    <div class="cal-paper"><div class="cal-rings" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
      <div class="cal-h"><button data-go="-1" aria-label="이전 달" ${m <= FIRST ? 'disabled' : ''}>‹</button><h2>${+m.slice(5)}월 학사일정표</h2><button data-go="1" aria-label="다음 달" ${m >= last ? 'disabled' : ''}>›</button></div>
      <div class="cal-w cal-wd">${WEEK.map((w, i) => `<span class="${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${w}</span>`).join('')}</div>
      ${Array.from({ length: cells.length / 7 }, (_, i) => weekHTML(cells.slice(i * 7, i * 7 + 7), events, now)).join('')}</div>
    <div class="cal-tip">${pr.graduated ? '' : pr.finished ? '<p><b>졸업 준비 중</b>졸업 조건을 채우고 단과대에서 졸업 심사를 받아요.</p>' : `<p><b>나는 ${pr.year}학년</b>${SCHEDULE[pr.year - 1].todo}</p>`}
      <p><b>학년마다</b>수강 신청 → 강의 → 교재 → 과제 → 시험</p>
      <p><b>졸업 조건</b>${GRAD_CREDIT}학점, 평점 ${GRAD_GPA}, 논문, 발전과제 ${GRAD_ACH}개, 면접, 학자금 ${TUITION.toLocaleString()}코인</p></div>
    <div class="cal-logo"><img src="assets/emblem.png" alt=""><span>한국대학교<small>HANGUK UNIVERSITY</small></span></div></div>`);
  b.querySelectorAll('[data-go]').forEach(el => el.onclick = () => openSchedule(ctx, move(m, +el.dataset.go)));
}
