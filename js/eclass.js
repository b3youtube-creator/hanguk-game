// e-class: 우리 단과대에서 여는 온라인 강의실. 강의 듣기, 시험, 수강 신청, 우리학과 커리큘럼
import { courseFacts, DAYS } from './data.js';
import { courseById, courseInfo, coursesFor, progress, yearLabel, letter, gradeOf, examPoints, collegeOf, creditBlock, yearGpa, examDay, examOpen, dayText, apNow, MAX_CREDIT, MIN_CREDIT, GRAD_CREDIT, YEARS } from './study.js';
import { openCollege } from './campus.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LECTURES = 2; // 과목마다 강의 수 (한 번에 출석 10점)

export function yearGate(pr) {
  if (pr.graduated) return '<div class="card-w">🎓 한국대학교를 졸업했어요. 축하해요!</div>';
  if (pr.finished && !pr.extra) return '<div class="card-w">4학년까지 모두 마쳤어요! 우리 단과대의 <b>졸업 심사</b>에서 남은 요건을 확인해 보세요.</div>';
  return '';
}
// 졸업 학점이 얼마나 찼는지. 학점이 모자란 채 4학년을 마쳤으면 채우는 방법도 알려 줌
const creditNote = pr => pr.extra
  ? `<div class="card-w">4학년까지 마쳤지만 졸업하려면 <b>${GRAD_CREDIT - pr.credits}학점</b>이 더 필요해요. 안 들은 수업을 학년에 상관없이 더 듣거나, 본관 학사 사무실에서 F 과목을 재수강하세요.</div>`
  : `<p class="ec-note">졸업하려면 4년 동안 모두 ${GRAD_CREDIT}학점이 필요해요. 지금까지 ${pr.credits}학점을 이수했어요.</p>`;
// e-class 화면 틀: 위쪽 파란 줄 + 흰 본문
function frame(ctx, title, right, back, html) {
  const b = ctx.openFull();
  b.innerHTML = `<div class="ec"><header class="ec-top"><b>${title}</b>${right}<button class="icon-btn" data-x aria-label="닫기">✕</button></header><div class="ec-body">${html}</div></div>`;
  b.querySelector('[data-x]').onclick = back;
  document.querySelector('#full').scrollTop = 0;
  return b;
}

/* ---------- 내 강의실 · 수강 신청 ---------- */
export function openEclass(ctx, tab = 'my') {
  const pf = ctx.profile(), pr = progress(pf), gate = yearGate(pr), again = () => openEclass(ctx, tab);
  const b = frame(ctx, '한국대 e-class', '<button class="ec-cur" data-cur>우리학과 커리큘럼</button>', () => openCollege(ctx, pf.major), `
    <div class="ec-me"><b>${esc(pf.name || pf.id)}</b> ${collegeOf(pf)?.name || ''} · ${yearLabel(pr)}</div>
    ${gate || `<div class="ec-tabs" role="tablist">${[['my', `내 강의실 ${pr.taking.length}`], ['enroll', `수강 신청 ${pr.load}/${pr.extra ? GRAD_CREDIT - pr.credits : MAX_CREDIT}학점`]].map(([id, t]) => `<button role="tab" aria-selected="${tab === id}" data-tab="${id}">${t}</button>`).join('')}</div>
    ${pr.extra ? creditNote(pr) : ''}
    ${tab === 'my' ? myHTML(pf, pr, ctx.settings()) : `${pr.extra ? '' : `<p class="ec-note">한 학년에 ${MIN_CREDIT}~${MAX_CREDIT}학점을 들어요. 필수 교양은 꼭 담아 주세요.</p>${creditNote(pr)}`}${enrollHTML(pf, pr)}`}`}`);
  b.querySelector('[data-cur]').onclick = () => openCurriculum(ctx, again);
  b.querySelectorAll('[data-tab]').forEach(el => el.onclick = () => openEclass(ctx, el.dataset.tab));
  const save = (attr, v, msg) => b.querySelectorAll(`[data-${attr}]`).forEach(el => el.onclick = async () => { el.disabled = true; if (await ctx.act({ set: { [`courses.${el.dataset[attr]}`]: v } })) ctx.toast(msg); again(); });
  save('enroll', 'enrolled', '수강 신청 완료'); save('drop', null, '수강을 취소했어요');
  b.querySelectorAll('[data-lec]').forEach(el => el.onclick = () => lecture(ctx, courseById(el.dataset.lec)));
  b.querySelectorAll('[data-book]').forEach(el => el.onclick = () => ctx.openShelf());
  b.querySelectorAll('[data-exam]').forEach(el => el.onclick = () => takeExam(ctx, courseById(el.dataset.exam), again));
  const fin = b.querySelector('[data-finish]');
  if (fin) fin.onclick = async () => { fin.disabled = true; const gpa = yearGpa(pf, pr.year); if (await ctx.act({ coins: 2000, set: { semDone: pr.year * 2 } })) ctx.toast(`${pr.year}학년을 마쳤어요! 평점 ${gpa.toFixed(2)} · +2,000코인`); again(); };
}
function myHTML(pf, pr, settings) {
  const open = examOpen(settings, pr.year), day = dayText(examDay(settings, pr.year));
  if (!pr.taking.length) return '<div class="ec-empty"><p>지금 신청한 과목이 없어요.</p><button class="btn primary" data-tab="enroll">수강 신청하기</button></div>';
  const step = (ok, t) => `<span class="${ok ? 'on' : ''}">${ok ? '✓ ' : ''}${t}</span>`;
  return `<div class="ec-exam${open ? ' on' : ''}"><b>${pr.extra ? '추가 수강' : `${pr.year}학년`} 시험</b><span>${open ? '지금 볼 수 있어요' : `${day}부터`}</span></div>
    <p class="ec-note">출석 20점, 교재 10점, 시험 70점이에요. 교재를 읽어 두면 시험 날부터 시험을 볼 수 있어요.</p>
    ${pr.taking.map(c => {
      const g = pf.grades?.[c.id], att = Math.min(LECTURES, pf.att?.[c.id] || 0), read = !!pf.read?.[c.id], f = courseInfo(c), done = g !== undefined;
      return `<article class="ec-card" style="--c:${c.color}"><div class="ec-h"><small>${f.code} · ${f.kind} · ${c.credit}학점</small><h3>${esc(c.name)}</h3><small>${f.prof} 교수 · ${DAYS[c.day]} ${c.start}:00 · ${f.room}</small></div>
        ${done ? `<div class="ec-done">수강 완료 <b>${letter(g)}</b></div>` : `<div class="ec-steps">${step(att >= LECTURES, `강의 ${att}/${LECTURES}`)}${step(read, '교재')}${step(false, '시험')}</div>
        <div class="ec-btns">${att < LECTURES ? `<button class="btn ghost small" data-lec="${c.id}">▶ ${att + 1}강 듣기 ⚡1</button>` : ''}${read ? `<button class="btn primary small" ${open ? `data-exam="${c.id}">시험 보기 ⚡1` : `disabled>시험은 ${day}부터`}</button>` : '<button class="btn ghost small" data-book>교재 읽으러 가기</button>'}</div>`}</article>`;
    }).join('')}
    ${pr.canFinish ? `<button class="btn primary wide" data-finish>${pr.year}학년 마치기</button>` : ''}`;
}
function enrollHTML(pf, pr) {
  const st = pf.courses || {}, g = pf.grades || {};
  const row = c => {
    let why;
    const done = g[c.id] !== undefined, on = st[c.id] === 'enrolled';
    return line(c, done ? `<span class="tag">${letter(g[c.id])}</span>` : on ? (pf.att?.[c.id] ? '<span class="tag">수강 중</span>' : `<button class="btn ghost small" data-drop="${c.id}">빼기</button>`)
      : (why = creditBlock(pf, pr, c)) ? `<span class="muted">${why.startsWith('졸업') ? '다 담음' : pr.load + c.credit > MAX_CREDIT ? '학점 초과' : why.startsWith('필수') ? '필수 먼저' : '시간 겹침'}</span>` : `<button class="btn primary small" data-enroll="${c.id}">신청</button>`);
  };
  const all = pr.extra ? coursesFor(pf).filter(c => g[c.id] === undefined) : coursesFor(pf, pr.year), part = (t, l) => l.length ? `<h4>${t} <small>${l.length}과목</small></h4>${l.map(row).join('')}` : '';
  return part('교양', all.filter(c => !c.major)) + part(`${collegeOf(pf)?.name || ''} 전공`, all.filter(c => c.major));
}
const line = (c, right) => `<div class="ec-line"><i style="background:${c.color}"></i><div><b>${esc(c.name)}</b><small>${c.major ? '전공' : c.must ? '<em>필수 교양</em>' : '교양'} · ${c.credit}학점 · ${DAYS[c.day]} ${c.start}:00~${c.start + c.len}:00</small></div>${right}</div>`;

/* ---------- 강의 듣기: 강의마다 핵심 네 가지를 한 장씩 넘겨 봄. 끝까지 들어야 출석 ---------- */
function lecture(ctx, c) {
  if (apNow(ctx.profile()) < 1) return ctx.toast('행동력이 모자라요');
  const no = Math.min(LECTURES, (ctx.profile().att?.[c.id] || 0) + 1), all = courseFacts(c), slides = all.slice((no - 1) * 4, no * 4), f = courseInfo(c), back = () => openEclass(ctx);
  let i = 0;
  const show = () => {
    const [q, o, a] = slides[i], last = i === slides.length - 1;
    const b = frame(ctx, esc(c.name), '', back, `
      <div class="ec-video" style="--c:${c.color}"><small>${no}강 · ${f.prof} 교수</small><p>${esc(q)}</p><strong>${esc(o[a])}</strong><div class="ec-play"><span>▶</span><div class="bar"><i style="width:${(i + 1) / slides.length * 100}%"></i></div><span>${i + 1} / ${slides.length}</span></div></div>
      <p class="ec-note">끝까지 들으면 출석 +10점, 지식 +1. 강의 내용은 시험에도 나와요.</p>
      <button class="btn primary wide" data-next>${last ? '강의 마치기 ⚡1' : '다음'}</button>`);
    const next = b.querySelector('[data-next]');
    next.onclick = async () => {
      if (!last) { i++; return show(); }
      next.disabled = true;
      if (await ctx.act({ ap: -1, inc: { [`att.${c.id}`]: 1, 'stat.know': 1 }, day: 'lec' })) ctx.toast('강의를 들었어요. 출석 +10점, 지식 +1');
      back();
    };
  };
  show();
}

/* ---------- 시험: 행동력 1. 재수강이면 행동력 2, 더 좋은 성적만 남김 ---------- */
export async function takeExam(ctx, c, back, retake = false) {
  if (!await ctx.act({ ap: retake ? -2 : -1 })) return;
  ctx.exam(c, { back, facts: courseFacts(c), onDone: async right => {
    const p = ctx.profile(), old = p.grades?.[c.id], pts = examPoints(right, p.att?.[c.id] || (retake ? 2 : 0)), g = gradeOf(pts), best = retake ? Math.max(old || 0, g) : g;
    const pay = retake ? 0 : Math.round(g * 100);
    const saved = await ctx.act({ coins: pay, set: { [`grades.${c.id}`]: best, [`courses.${c.id}`]: 'passed' } });
    return { saved, big: letter(g), msg: retake ? (g > (old || 0) ? `${letter(old)}에서 ${letter(g)}(으)로 올랐어요!` : `이번엔 ${letter(g)}. 더 좋은 성적 ${letter(best)}이(가) 남아요.`) : `${pts}점 · ${c.credit}학점 ${g ? '이수' : '미이수'}`, pay };
  } });
}

/* ---------- 우리학과 커리큘럼: 1~4학년 수업과 들을 수 있는 조건 ---------- */
export function openCurriculum(ctx, back) {
  const pf = ctx.profile(), pr = progress(pf), g = pf.grades || {};
  const years = [...Array(YEARS)].map((_, i) => i + 1).map(y => {
    const now = y === pr.year && !pr.finished, past = y <= pr.yearDone;
    const cond = `${past ? '마친 학년' : now ? '지금 들을 수 있어요' : `${y}학년부터`} · 시험 ${dayText(examDay(ctx.settings(), y))}`;
    const cs = coursesFor(pf, y).sort((a, b) => !!b.must - !!a.must || !!a.major - !!b.major);
    const right = c => g[c.id] !== undefined ? `<span class="tag">${letter(g[c.id])}</span>` : now && pf.courses?.[c.id] === 'enrolled' ? '<span class="tag">수강 중</span>' : '';
    return `<details class="ec-sem${now ? ' now' : ''}" ${now ? 'open' : ''}><summary><b>${y}학년</b><span>${cond}</span><small>${cs.length}과목</small></summary>${cs.map(c => line(c, right(c))).join('')}</details>`;
  }).join('');
  frame(ctx, '우리학과 커리큘럼', '', back, `
    <div class="ec-me"><b>${collegeOf(pf)?.name || ''}</b> ${yearLabel(pr)} · 이수 ${pr.credits}학점</div>
    <ul class="ec-rule"><li>자기 학년에 열리는 수업만 들을 수 있어요.</li><li>한 학년에 ${MIN_CREDIT}~${MAX_CREDIT}학점을 듣고, 시험 날부터 시험을 보면 다음 학년으로 올라가요.</li><li>졸업하려면 모두 ${GRAD_CREDIT}학점이 필요해요. F를 받은 과목은 빼고 세요.</li><li>1~2학년은 필수 교양을 들어야 해요.</li></ul>${years}`);
}
