// 학사일정 창 (단과대 지도의 간판): 1~4학년 흐름과 학년별 시험 날짜
import { SCHEDULE } from './data.js';
import { progress, examDay, dayText, GRAD_CREDIT, GRAD_GPA, GRAD_ACH, THESIS_LEN } from './study.js';

export function openSchedule(ctx) {
  const pr = progress(ctx.profile());
  ctx.sheet(`<h2>학사일정</h2>
    <p class="sch-how"><b>학년마다 이렇게 해요</b>수강 신청 → 강의 → 교재 → 시험</p>
    <ol class="sch">${SCHEDULE.map((s, i) => {
      const y = i + 1, done = y <= pr.yearDone, now = !done && y === pr.year;
      return `<li class="${done ? 'done' : now ? 'now' : ''}"><span class="no">${done ? '✓' : y}</span><h3>${dayText(examDay(ctx.settings(), y))} ${y}학년 시험${now ? '<em>지금 나</em>' : ''}</h3>
        <p><strong>${s.title}</strong></p><p>${s.todo}</p>${y === 4 ? `<p><b>졸업 조건</b> 총 ${GRAD_CREDIT}학점 이상, 평점 ${GRAD_GPA} 이상, 논문 ${THESIS_LEN.toLocaleString()}자, 발전과제 ${GRAD_ACH}개, 면접 통과</p>` : ''}</li>`;
    }).join('')}</ol>`);
}
