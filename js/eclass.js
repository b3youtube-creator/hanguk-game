// e-class: 휴대폰 앱으로 여는 온라인 강의실. 강의 듣기, 과제, 시험, 수강 신청, 졸업요건 (단과대에서 여는 커리큘럼도 여기)
import { courseFacts, DAYS, SCHEDULE } from './data.js';
import { courseById, courseInfo, coursesFor, progress, yearLabel, letter, gradeOf, examPoints, collegeOf, bookOf, creditBlock, yearGpa, examDay, examOpen, dayText, apNow, MAX_CREDIT, MIN_CREDIT, GRAD_CREDIT, YEARS, TUITION, gradChecks } from './study.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LECTURES = 2; // 과목마다 강의 수 (한 번에 출석 10점)

export function yearGate(pr) {
  if (pr.graduated) return '<div class="card-w">🎓 한국대학교를 졸업했어요. 축하해요!</div>';
  if (pr.finished && !pr.extra) return '<div class="card-w">4학년까지 모두 마쳤어요! 우리 단과대의 <b>졸업 심사</b>를 받으세요. 남은 요건은 e-class <b>졸업요건</b>에 있어요.</div>';
  return '';
}
// 졸업 학점이 얼마나 찼는지. 학점이 모자란 채 4학년을 마쳤으면 채우는 방법도 알려 줌
const creditNote = pr => pr.extra
  ? `<div class="card-w">4학년까지 마쳤지만 졸업하려면 <b>${GRAD_CREDIT - pr.credits}학점</b>이 더 필요해요. 안 들은 수업을 학년에 상관없이 더 듣거나, 본관 학사 사무실에서 F 과목을 재수강하세요.</div>`
  : `<p class="ec-note">졸업하려면 4년 동안 모두 ${GRAD_CREDIT}학점이 필요해요. 지금까지 ${pr.credits}학점을 이수했어요.</p>`;
// e-class 화면 틀. tab이 있으면 로고와 메뉴가 있는 첫 화면들, 없으면 제목만 있는 안쪽 화면
const MENU = [['home', '홈'], ['my', '내 강의실'], ['enroll', '수강 신청'], ['grad', '졸업요건']];
const LOGO = '<img src="assets/emblem.png" width="640" height="640" alt="">', CLOSE = '<button class="icon-btn" data-x aria-label="닫기">✕</button>';
function frame(ctx, { tab, title }, back, html) {
  const b = ctx.openFull(), full = document.querySelector('#full'), stay = tab && b.querySelector(`.ec-menu [data-tab=${tab}][aria-selected=true]`), top = full.scrollTop;
  b.innerHTML = `<div class="ec">${tab ? `<header class="ec-hero">${LOGO}<h1><small>한국대학교</small>e-class system</h1></header>
    <div class="ec-menu"><div role="tablist">${MENU.map(([id, t]) => `<button role="tab" aria-selected="${tab === id}" data-tab="${id}">${t}</button>`).join('')}</div>${CLOSE}</div>`
    : `<header class="ec-top">${LOGO}<b>${title}</b>${CLOSE}</header>`}<div class="ec-body">${html}</div></div>`;
  b.querySelector('[data-x]').onclick = back;
  full.scrollTop = stay ? top : 0; // 같은 메뉴에서 신청·빼기를 눌렀을 때는 보던 자리 그대로
  return b;
}

/* ---------- 첫 화면: 홈 · 내 강의실 · 수강 신청 · 졸업요건 ---------- */
export function openEclass(ctx, tab = 'home') {
  const pf = ctx.profile(), pr = progress(pf), gate = yearGate(pr), set = ctx.settings(), full = document.querySelector('#full'), again = () => { if (!full.hidden) openEclass(ctx, tab); }, // 저장하는 사이에 휴대폰 홈으로 나갔으면 다시 열지 않음
     extra = pr.extra ? creditNote(pr) : '';
  const enroll = () => `<h2 class="ec-t">수강 신청 <small>${pr.load} / ${pr.extra ? GRAD_CREDIT - pr.credits : MAX_CREDIT}학점</small></h2>
    ${pr.extra ? '' : `<p class="ec-note">한 학년에 ${MIN_CREDIT}~${MAX_CREDIT}학점을 들어요. 필수 교양은 꼭 담아 주세요.</p>${creditNote(pr)}`}${enrollHTML(pf, pr)}`;
  const b = frame(ctx, { tab }, ctx.closeFull, tab === 'home' ? homeHTML(pf, pr, set, gate, extra) : tab === 'grad' ? gradHTML(pf)
    : gate || extra + (tab === 'my' ? myHTML(pf, pr, set) : enroll()));
  b.querySelectorAll('[data-tab]').forEach(el => el.onclick = () => openEclass(ctx, el.dataset.tab));
  const save = (attr, v, msg) => b.querySelectorAll(`[data-${attr}]`).forEach(el => el.onclick = async () => { el.disabled = true; if (await ctx.act({ set: { [`courses.${el.dataset[attr]}`]: v } })) ctx.toast(msg); again(); });
  save('enroll', 'enrolled', '수강 신청 완료'); save('drop', null, '수강을 취소했어요');
  b.querySelectorAll('[data-lec]').forEach(el => el.onclick = () => lecture(ctx, courseById(el.dataset.lec), again));
  b.querySelectorAll('[data-book]').forEach(el => el.onclick = () => ctx.readBook(courseById(el.dataset.book), again));
  b.querySelectorAll('[data-hw]').forEach(el => el.onclick = () => homework(ctx, courseById(el.dataset.hw), again));
  b.querySelectorAll('[data-exam]').forEach(el => el.onclick = () => takeExam(ctx, courseById(el.dataset.exam), again));
  const fin = b.querySelector('[data-finish]');
  if (fin) fin.onclick = async () => { fin.disabled = true; const gpa = yearGpa(pf, pr.year); if (await ctx.act({ coins: 2000, memo: `${pr.year}학년 마침`, set: { semDone: pr.year * 2 } })) ctx.toast(`${pr.year}학년을 마쳤어요! 평점 ${gpa.toFixed(2)} · +2,000코인`); again(); };
  const pay = b.querySelector('[data-pay]'); if (pay) pay.onclick = () => payTuition(ctx, again);
  // 공지사항: 한대타임 정보게시판의 최근 글
  const box = b.querySelector('[data-notices]');
  if (box) ctx.notices(list => {
    if (!box.isConnected) return;
    box.innerHTML = list.slice(0, 4).map(n => `<button data-nid="${esc(n.id)}"><span>${esc(n.title)}</span><time>${new Date(n.createdAt).toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' })}</time></button>`).join('') || '<p>아직 올라온 공지가 없어요.</p>';
    box.querySelectorAll('[data-nid]').forEach(el => el.onclick = () => ctx.openNotice(el.dataset.nid));
  });
  const more = b.querySelector('[data-more]'); if (more) more.onclick = () => ctx.openNotice();
}
// 과목 하나가 어디까지 왔는지: 강의 2번 + 교재 + 과제 + 시험 = 5칸
function stateOf(pf, c) {
  const g = pf.grades?.[c.id], att = Math.min(LECTURES, pf.att?.[c.id] || 0), read = !!pf.read?.[c.id], hw = !!pf.hw?.[c.id], done = g !== undefined;
  return { g, att, read, hw, done, pct: done ? 100 : (att + read + hw) / (LECTURES + 3) * 100 };
}
function homeHTML(pf, pr, set, gate, extra) {
  const open = examOpen(set, pr.year), left = Math.ceil((Date.parse(`${examDay(set, pr.year)}T00:00:00+09:00`) - Date.now()) / 864e5);
  const pct = pr.taking.length ? Math.round(pr.taking.reduce((s, c) => s + stateOf(pf, c).pct, 0) / pr.taking.length) : 0;
  const todo = pr.taking.flatMap(c => {
    const s = stateOf(pf, c), row = (what, attr, go) => [`<button ${attr}><span><b>${esc(c.name)}</b><small>${what}</small></span><i>${go}</i></button>`];
    return s.done ? [] : s.att < LECTURES ? row(`${s.att + 1}강 강의`, `data-lec="${c.id}"`, '듣기 ⚡1') : !s.read ? row('교재 읽기', `data-book="${c.id}"`, '읽기') : !s.hw ? row('과제', `data-hw="${c.id}"`, '제출') : open ? row('시험', `data-exam="${c.id}"`, '보기 ⚡1') : [];
  });
  return `<section class="ec-me"><div><b>${esc(pf.name || pf.id)}</b> 님<small>${collegeOf(pf)?.name || ''} · ${yearLabel(pr)}</small></div>
      ${gate ? '' : `<dl><div><dt>수강 과목</dt><dd>${pr.taking.length}</dd></div><div><dt>학습 진도</dt><dd>${pct}%</dd></div><div><dt>시험</dt><dd>${open ? '진행 중' : `D-${left}`}</dd></div></dl><div class="bar"><i style="width:${pct}%"></i></div>`}</section>
    ${gate || `${extra}<section class="ec-box"><h2>해야 할 일<button data-tab="my">전체 과목</button></h2><div class="ec-list">${todo.slice(0, 4).join('')
      || (!pr.taking.length ? '<button data-tab="enroll"><span><b>수강 신청</b><small>들을 과목을 먼저 골라요</small></span><i>신청하기</i></button>' : pr.canFinish ? '' : `<p>${pr.taking.every(c => stateOf(pf, c).done) ? '학점이 모자라요. 수강 신청에서 과목을 더 담아 주세요.' : `준비를 다 했어요. ${dayText(examDay(set, pr.year))}부터 시험을 볼 수 있어요.`}</p>`)}</div>${todo.length > 4 ? `<p class="ec-note">이 밖에 ${todo.length - 4}개 더 있어요.</p>` : ''}${finishBtn(pr)}</section>`}
    <section class="ec-box"><h2>학사일정</h2><ol class="ec-cal">${SCHEDULE.map((_, i) => `<li class="${i + 1 <= pr.yearDone ? 'done' : i + 1 === pr.year && !pr.finished ? 'now' : ''}"><time>${dayText(examDay(set, i + 1))}</time><span>${i + 1}학년 시험</span></li>`).join('')}</ol></section>
    <section class="ec-box"><h2>공지사항<button data-more>더 보기</button></h2><div class="ec-list" data-notices><p>불러오는 중…</p></div></section>`;
}
const finishBtn = pr => pr.canFinish ? `<button class="btn primary wide" data-finish>${pr.year}학년 마치기</button>` : '';
const ICON = {
  play: 'M8 5v14l11-7z',
  book: 'M11 6.5C9.2 5.2 6.5 4.5 3 4.5v13.5c3.5 0 6.2.7 8 2zM13 6.5c1.8-1.3 4.5-2 8-2v13.5c-3.5 0-6.2.7-8 2z',
  pen: 'M4 16.5V20h3.5L17.8 9.7l-3.5-3.5zM20.7 6.8a1 1 0 0 0 0-1.4l-2.1-2.1a1 1 0 0 0-1.4 0l-1.7 1.7 3.5 3.5z',
};
// 체크리스트 한 줄: 끝난 일은 빨간 체크와 함께 연하게 줄을 그음
const checkRow = (ok, t, go, note = '') => `<li class="${ok ? 'on' : ''}"><i role="img" aria-label="${ok ? '끝남' : '아직'}"></i><span>${t}</span>${note}${ok ? '' : go}</li>`;
function myHTML(pf, pr, settings) {
  const open = examOpen(settings, pr.year), day = dayText(examDay(settings, pr.year));
  if (!pr.taking.length) return '<div class="ec-empty"><p>지금 신청한 과목이 없어요.</p><button class="btn primary" data-tab="enroll">수강 신청하기</button></div>';
  // 줄 오른쪽 동그란 버튼
  const go = (attr, label, icon, wait) => `<button class="ec-go${wait ? ' wait' : ''}" ${attr} aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg></button>`;
  return `<div class="ec-exam${open ? ' on' : ''}"><b>${pr.extra ? '추가 수강' : `${pr.year}학년`} 시험</b><span>${open ? '지금 볼 수 있어요' : `${day}부터`}</span></div>
    <p class="ec-note">과제까지 내면 시험을 볼 수 있어요. 출석 20 + 과제 10 + 시험 70점</p>
    ${pr.taking.map(c => {
      const { g, att, read, hw, done } = stateOf(pf, c), f = courseInfo(c), id = c.id, name = esc(c.name);
      return `<article class="ec-card" style="--c:${c.color}"><div class="ec-h"><h3>${name}</h3><small>${f.prof} 교수 · ${c.credit}학점</small></div>
        ${done ? `<div class="ec-done">수강 완료 <b>${letter(g)}</b></div>` : `<ul class="ec-check">
          ${checkRow(att >= LECTURES, '강의', go(`data-lec="${id}"`, `${name} ${att + 1}강 듣기 (행동력 1)`, ICON.play), `<small>${att}/${LECTURES}</small>`)}
          ${checkRow(read, '교재', go(`data-book="${id}"`, `${name} 교재 읽으러 가기`, ICON.book))}
          ${checkRow(hw, '과제', go(`data-hw="${id}"`, `${name} 과제 제출하기`, ICON.pen, !read))}</ul>
        ${hw ? `<div class="ec-btns"><button class="btn primary small" ${open ? `data-exam="${id}">시험 보기 ⚡1` : `disabled>시험은 ${day}부터`}</button></div>` : ''}`}</article>`;
    }).join('')}
    ${finishBtn(pr)}`;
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
function lecture(ctx, c, back) {
  if (apNow(ctx.profile()) < 1) return ctx.toast('행동력이 모자라요');
  const no = Math.min(LECTURES, (ctx.profile().att?.[c.id] || 0) + 1), all = courseFacts(c), slides = all.slice((no - 1) * 4, no * 4), f = courseInfo(c);
  let i = 0;
  const show = () => {
    const [q, o, a] = slides[i], last = i === slides.length - 1;
    const b = frame(ctx, { title: esc(c.name) }, back, `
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

/* ---------- 과제: 교재를 읽고 한두 문장 쓰기. 내면 200코인, 시험을 볼 수 있음 ---------- */
function homework(ctx, c, back) {
  if (!ctx.profile().read?.[c.id]) return ctx.toast('교재를 먼저 읽어 주세요');
  const b = frame(ctx, { title: `${esc(c.name)} 과제` }, back, `
    <section class="ec-box"><h2>과제 주제</h2><p class="ec-task"><b>『${esc(bookOf(c).title)}』</b>을 읽고 기억에 남는 내용을 한두 문장으로 써 주세요.</p></section>
    <textarea maxlength="300" aria-label="과제 내용" placeholder="예) 새로 알게 된 내용이 인상 깊었다."></textarea>
    <button class="btn primary wide" data-send>제출하기 · +200코인</button>`);
  const send = b.querySelector('[data-send]');
  send.onclick = async () => {
    if (b.querySelector('textarea').value.trim().length < 10) return ctx.toast('10자 이상 써 주세요');
    send.disabled = true;
    if (!await ctx.act({ coins: 200, memo: `과제 (${c.name})`, set: { [`hw.${c.id}`]: true } })) { send.disabled = false; return; }
    ctx.toast('과제를 냈어요! +200코인'); back();
  };
}

/* ---------- 시험: 행동력 1. 재수강이면 행동력 2, 더 좋은 성적만 남김 ---------- */
export async function takeExam(ctx, c, back, retake = false) {
  if (!await ctx.act({ ap: retake ? -2 : -1 })) return;
  ctx.exam(c, { back, facts: courseFacts(c), onDone: async right => {
    const p = ctx.profile(), old = p.grades?.[c.id], pts = examPoints(right, p.att?.[c.id] || (retake ? 2 : 0)), g = gradeOf(pts), best = retake ? Math.max(old || 0, g) : g;
    const pay = retake ? 0 : Math.round(g * 100);
    const saved = await ctx.act({ coins: pay, memo: `시험 (${c.name})`, set: { [`grades.${c.id}`]: best, [`courses.${c.id}`]: 'passed' } });
    return { saved, big: letter(g), msg: retake ? (g > (old || 0) ? `${letter(old)}에서 ${letter(g)}(으)로 올랐어요!` : `이번엔 ${letter(g)}. 더 좋은 성적 ${letter(best)}이(가) 남아요.`) : `${pts}점 · ${c.credit}학점 ${g ? '이수' : '미이수'}`, pay };
  } });
}

/* ---------- 졸업요건: 단과대 졸업 심사와 같은 목록. 학자금은 여기서 한 번 냄 ---------- */
function gradHTML(pf) {
  const cs = gradChecks(pf), n = cs.filter(c => c.ok).length;
  return `<h2 class="ec-t">졸업요건 <small>${cs.length}가지 중 ${n}가지 완료</small></h2>
    <section class="ec-box"><ul class="ec-check ec-grad">${cs.map(c => checkRow(c.ok, c.t, c.id === 'tuition' ? '<button class="btn primary small" data-pay>내기</button>' : `<small>${c.now}</small>`)).join('')}</ul></section>
    <p class="ec-note">${pf.graduated ? '한국대학교를 졸업했어요. 축하해요!' : n === cs.length ? '모두 채웠어요! 우리 단과대의 <b>졸업 심사</b>에서 졸업하세요.' : '모두 채우면 우리 단과대의 <b>졸업 심사</b>에서 졸업할 수 있어요.'}</p>`;
}
function payTuition(ctx, done) {
  const have = ctx.profile().coins || 0, short = have < TUITION;
  const b = ctx.sheet(`<h2>학자금 내기</h2><p class="muted">학자금은 ${TUITION.toLocaleString()}코인이고 한 번만 내면 돼요.<br>지금 ${have.toLocaleString()}코인이 있어요.</p>
    <button class="btn primary wide" data-ok style="margin-top:14px" ${short ? 'disabled' : ''}>${short ? '코인이 모자라요' : `${TUITION.toLocaleString()}코인 내기`}</button>`);
  const ok = b.querySelector('[data-ok]');
  ok.onclick = async () => {
    ok.disabled = true;
    if (ctx.profile().tuition || !await ctx.act({ coins: -TUITION, memo: '학자금', set: { tuition: true } })) { ok.disabled = false; return; }
    ctx.closeSheet(); ctx.toast('학자금을 냈어요!'); done();
  };
}

/* ---------- 우리학과 커리큘럼: 1~4학년 수업과 들을 수 있는 조건 ---------- */
// 단과대에서 볼 때: e-class 메뉴 없이 커리큘럼만
export function openCurriculum(ctx, back) { const pf = ctx.profile(); frame(ctx, { title: '커리큘럼' }, back, curriculumHTML(pf, progress(pf), ctx.settings())); }
function curriculumHTML(pf, pr, set) {
  const g = pf.grades || {};
  const years = [...Array(YEARS)].map((_, i) => i + 1).map(y => {
    const now = y === pr.year && !pr.finished, past = y <= pr.yearDone;
    const cond = `${past ? '마친 학년' : now ? '지금 들을 수 있어요' : `${y}학년부터`} · 시험 ${dayText(examDay(set, y))}`;
    const cs = coursesFor(pf, y).sort((a, b) => !!b.must - !!a.must || !!a.major - !!b.major);
    const right = c => g[c.id] !== undefined ? `<span class="tag">${letter(g[c.id])}</span>` : now && pf.courses?.[c.id] === 'enrolled' ? '<span class="tag">수강 중</span>' : '';
    return `<details class="ec-sem${now ? ' now' : ''}" ${now ? 'open' : ''}><summary><b>${y}학년</b><span>${cond}</span><small>${cs.length}과목</small></summary>${cs.map(c => line(c, right(c))).join('')}</details>`;
  }).join('');
  return `<h2 class="ec-t">우리학과 커리큘럼 <small>${collegeOf(pf)?.name || ''} · 이수 ${pr.credits}학점</small></h2>
    <ul class="ec-rule"><li>자기 학년에 열리는 수업만 들을 수 있어요.</li><li>한 학년에 ${MIN_CREDIT}~${MAX_CREDIT}학점을 듣고, 시험 날부터 시험을 보면 다음 학년으로 올라가요.</li><li>졸업하려면 모두 ${GRAD_CREDIT}학점이 필요해요. F를 받은 과목은 빼고 세요.</li><li>1~2학년은 필수 교양을 들어야 해요.</li></ul>${years}`;
}
