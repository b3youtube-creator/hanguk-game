// 학업·성장 규칙: 전공, 1~4학년, 시험 날짜, 성적, 행동력, 레벨, 발전과제 (화면 없이 계산만)
import { COURSES as BASE, DAYS, BOOKS, SCHEDULE, GRAD_DAYS, HOLIDAYS } from './data.js';
import { MORE_MAJORS, MORE_CREDITS, MUST_1 } from './courses-more.js';

/* ---------- 전공(단과대)과 강의 ---------- */
export const COLLEGES = [
  { id: 'hum', name: '인문대', icon: '📚', desc: '문학·철학·언어', prof: '서문학 교수' },
  { id: 'eng', name: '공대',   icon: '⚙️', desc: '컴퓨터·전기·기계', prof: '공회로 교수' },
  { id: 'pe',  name: '체대',   icon: '🏅', desc: '스포츠·건강', prof: '강체력 교수' },
  { id: 'art', name: '미대',   icon: '🎨', desc: '회화·디자인', prof: '한채색 교수' },
  { id: 'mus', name: '음대',   icon: '🎼', desc: '작곡·연주', prof: '유선율 교수' },
];
export const collegeOf = p => COLLEGES.find(c => c.id === p?.major);
const MAJOR_NAMES = {
  hum: ['문학의 이해', '철학 입문', '언어와 인간', '한국 현대시', '고전 문학사', '논리와 사고', '서양 철학사', '소설 창작', '음운론', '동양 고전', '비평의 이해', '번역 연습', '현대 소설론', '윤리학', '국어 의미론', '희곡 읽기', '문예 사조', '글과 매체', '시 창작 세미나', '비교 문학', '언어 철학', '인문학 특강', '출판 기획', '인문 졸업 세미나'],
  eng: ['프로그래밍 기초', '공학 수학', '일반 물리', '회로의 기초', '자료 구조', '정역학', '컴퓨터 구조', '전자기학', '재료 공학', '알고리즘', '열역학', '신호와 시스템', '운영 체제', '제어 공학', '구조 설계', '데이터베이스', '로봇 공학', '통신 이론', '인공지능 개론', '반도체 공학', '시스템 설계', '소프트웨어 공학', '산업 안전', '공학 졸업 설계'],
  pe: ['스포츠 입문', '기초 체력', '구기 종목', '육상', '운동 생리학', '수영', '스포츠 심리학', '체조', '트레이닝 방법론', '스포츠 영양학', '무도', '운동 역학', '농구 지도법', '스포츠 의학', '레저 스포츠', '축구 지도법', '체육 교육론', '경기 분석', '코칭 실습', '스포츠 마케팅', '재활 운동', '심판 실습', '대회 운영', '체육 졸업 실기'],
  art: ['기초 드로잉', '색채학', '조형의 이해', '수채화', '서양 미술사', '소조', '유화', '한국 미술사', '판화', '타이포그래피', '인체 드로잉', '사진', '현대 미술론', '일러스트레이션', '도예', '브랜드 디자인', '영상 디자인', '전시 기획', '미디어 아트', '공간 디자인', '작품 연구', '비평과 전시', '포트폴리오', '미술 졸업 작품'],
  mus: ['음악 이론', '시창 청음', '합창', '화성학 기초', '서양 음악사', '피아노 실기', '국악의 이해', '대위법', '합주', '작곡 기초', '음악 분석', '실내악', '관현악법', '지휘법', '대중음악론', '즉흥 연주', '음향학', '오페라 읽기', '작곡 실습', '음악 교육론', '공연 기획', '녹음과 편집', '연주 세미나', '음악 졸업 연주'],
};
const M_COLOR = ['#9db7f5', '#b9a7ee', '#8fd3c8'];
// 게임은 1~4학년 4단계. 수업의 sem(1~8)은 시간표 자리를 정할 때 쓰는 묶음일 뿐이고, 한 학년에서 두 묶음을 모두 들을 수 있음
// 교양: 1~2학년은 묶음마다 첫 과목만 남기고 그중 앞 묶음이 필수 교양,
// 나머지(old)는 새로 신청할 수 없음. 이미 담았거나 들은 친구의 기록에만 나옴
const LIB = BASE.map(c => { const i = BASE.filter(x => x.year === c.year).indexOf(c); return { ...c, sem: (c.year - 1) * 2 + (i < 2 ? 1 : 2), must: c.year <= 2 && i === 0, old: c.year > 2 || i % 2 === 1 }; });
const hit = (a, b) => a.day === b.day && a.start < b.start + b.len && b.start < a.start + a.len;
// 전공: 학기마다 3과목(2학점). 교양과 시간이 겹치지 않게 빈자리에 넣음
const MAJORS = COLLEGES.flatMap(col => MAJOR_NAMES[col.id].map((name, i) => ({ col: col.id, name, i })).reduce((out, { name, i }) => {
  const sem = (i / 3 | 0) + 1, taken = [...LIB.filter(c => c.sem === sem), ...out.filter(c => c.sem === sem)];
  const c = { id: `${col.id}${sem}${'abc'[i % 3]}`, sem, year: Math.ceil(sem / 2), name, credit: 2, len: 2, subject: col.id, major: col.id, color: M_COLOR[i % 3] };
  for (let k = 0; k < 35; k++) { const day = (i * 2 + 1 + k) % 5, start = [10, 13, 15, 9, 12, 16, 11][(i + (k / 5 | 0)) % 7]; const t = { ...c, day, start }; if (!taken.some(x => hit(x, t))) { out.push(t); break; } }
  return out;
}, []));
// 나중에 늘린 수업: 원래 있던 수업의 시간은 그대로 두고 빈자리에 넣음 (한 단과대의 같은 학기 수업끼리는 겹치지 않음)
function place(c, taken, seed) {
  for (let k = 0; k < 45; k++) { const n = (seed * 7 + k * 11) % 45, t = { ...c, day: n % 5, start: 9 + (n / 5 | 0) }; if (t.start + t.len <= 18 && !taken.some(x => hit(x, t))) return t; }
  throw new Error(`시간표에 넣을 자리가 없음: ${c.name}`);
}
const SMALL = MUST_1.reduce((out, [sem, name, subject], i) => [...out, place({ id: `one${sem}${'ab'[i % 2]}`, sem, year: Math.ceil(sem / 2), name, credit: 1, len: 1, subject, must: sem % 2 === 1, color: ['#ffd166', '#8fb3ff'][i % 2] }, [...LIB, ...MAJORS, ...out].filter(c => c.sem === sem), i)], []);
const MORE = COLLEGES.flatMap((col, ci) => MORE_MAJORS[col.id].flatMap((names, s) => names.reduce((out, name, i) => {
  const sem = s + 1, credit = MORE_CREDITS[i], taken = [...LIB, ...SMALL, ...MAJORS.filter(c => c.major === col.id)].filter(c => c.sem === sem);
  return [...out, place({ id: `${col.id}${sem}${'defgh'[i]}`, sem, year: Math.ceil(sem / 2), name, credit, len: credit > 1 ? 2 : 1, subject: col.id, major: col.id, color: M_COLOR[i % 3] }, [...taken, ...out], ci * 3 + s * 5 + i * 2)];
}, [])));
// 그 학년 필수 교양과 시간이 겹치면 아무도 못 듣는 수업이 되므로 빈자리로 옮김
export const ALL_COURSES = [...LIB, ...SMALL, ...MAJORS, ...MORE].reduce((out, c, i, all) => {
  const must = all.filter(x => x.must && x.year === c.year);
  if (c.must || c.old || !must.some(x => hit(x, c))) return [...out, c];
  const near = [...all.slice(i + 1), ...out].filter(x => x.sem === c.sem && !x.old && (!x.major || !c.major || x.major === c.major));
  return [...out, place(c, [...must, ...near], i)];
}, []);
export const courseById = id => ALL_COURSES.find(c => c.id === id);
// 내가 볼 수 있는 수업: 필수 교양 + 우리 단과대 수업 (+ 예전에 담은 수업). year가 없으면 모든 학년
export const coursesFor = (p, year) => ALL_COURSES.filter(c => (!year || c.year === year) && (c.old ? p?.courses?.[c.id] || p?.grades?.[c.id] !== undefined : !c.major || c.major === p?.major));
// 강의 목록에 보이는 정보 (교수·강의실·과목 번호). 과목마다 늘 같은 값
const PROFS = ['김도윤', '이서진', '박하늘', '최은호', '정다온', '한지우', '오세찬', '윤가람', '문이든', '서라온'];
const ROOMS = { hum: '인문대', eng: '공대', pe: '체대', art: '미대', mus: '음대' };
export const COURSE_CAP = 40;
export function courseInfo(c) {
  const h = [...c.id].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) >>> 0, 7), n = ALL_COURSES.filter(x => x.year === c.year && x.major === c.major).indexOf(c) + 1;
  return {
    prof: PROFS[h % PROFS.length], room: `${ROOMS[c.major] || '단과대'}-${1 + h % 5}0${1 + (h >> 4) % 8}`,
    code: `${(c.major || 'lib').toUpperCase()}${c.year}${String(n).padStart(3, '0')}-01`, kind: c.major ? '전공' : c.must ? '교필' : '교선',
    when: `${DAYS[c.day]}${c.start - 8}${c.len > 1 ? `~${c.start - 9 + c.len}` : ''}`,
  };
}
// 그 수업의 책 {title, color}. 같은 학기·같은 과목 수업끼리는 제목이 겹치지 않음
export function bookOf(c) {
  const { title, color, more } = BOOKS[c.subject], all = [title, ...more];
  return { color, title: all[ALL_COURSES.filter(x => x.sem === c.sem && x.subject === c.subject).indexOf(c) % all.length] };
}
export const MAX_CREDIT = 10, MIN_CREDIT = 8, YEARS = 4; // 한 학년에 듣는 학점
export const GRAD_CREDIT = 35; // 졸업에 필요한 이수 학점 (F는 빼고 셈)

/* ---------- 학년별 시험 날짜 ---------- */
// 전에 게임에서 바꿔 둔 날짜(settings.exams)가 있으면 그 날짜, 없으면 data.js의 SCHEDULE
export const examDay = (settings, year) => settings?.exams?.[year] || SCHEDULE[year - 1].day;
export const examOpen = (settings, year, now = Date.now()) => now >= Date.parse(`${examDay(settings, year)}T00:00:00+09:00`); // 한국 시간 0시부터
export const gradDays = settings => ({ ...GRAD_DAYS, ...settings?.grad });
const nextDay = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
// 달력에 나오는 모든 일정 (날짜순). type: exam 시험, class 수업 기간, review 졸업 심사, party 졸업식, holiday 쉬는 날
export function schoolEvents(settings) {
  const g = gradDays(settings), days = SCHEDULE.map((_, i) => examDay(settings, i + 1));
  return [
    ...days.map((d, i) => ({ type: 'exam', year: i + 1, name: `${i + 1}학년 시험`, from: d, to: d })),
    ...days.map((d, i) => ({ type: 'class', year: i + 1, name: `${i + 1}학년 수업`, from: i ? nextDay(days[i - 1], 1) : days[0].slice(0, 8) + '01', to: nextDay(d, -1) })),
    { type: 'review', name: '졸업 심사', from: g.from, to: g.to }, { type: 'party', name: '졸업식', from: g.party, to: g.party },
    ...HOLIDAYS.map(h => ({ type: 'holiday', ...h })),
  ].filter(e => e.from <= e.to).sort((a, b) => a.from < b.from ? -1 : 1);
}
export const dayText = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;

/* ---------- 성적 ---------- */
const GRADES = [[95, 'A+', 4.5], [90, 'A0', 4], [85, 'B+', 3.5], [80, 'B0', 3], [75, 'C+', 2.5], [70, 'C0', 2], [65, 'D+', 1.5], [60, 'D0', 1], [0, 'F', 0]];
export const letter = g => (GRADES.find(x => x[2] === g) || GRADES[8])[1];
// 시험 5문제(문제당 14점) + 과제 10점(내야 시험을 볼 수 있음) + 출석 2번(10점씩) = 100점
export const examPoints = (right, att = 0) => right * 14 + 10 + Math.min(2, att) * 10;
export const gradeOf = pts => GRADES.find(x => pts >= x[0])[2];

/* ---------- 예전 기록을 새 규칙으로 ---------- */
export const COIN_SCALE = 10, START_COINS = 500; // 시작 코인
// 예전 방식(학년별 4과목 이수)으로 하던 친구 → 새 방식. 한 번만 실행되고 예전 값(courses)은 그대로 둠
export function upgradePatch(p) {
  if (!p || p.v2) return null;
  const st = p.courses || {}, grades = {};
  for (const c of LIB) if (st[c.id] === 'passed') grades[c.id] = 4;
  let semDone = 0;
  while (semDone < YEARS * 2 && LIB.filter(c => c.sem === semDone + 1).every(c => grades[c.id] !== undefined)) semDone++;
  return { v2: true, coins: (p.coins || 0) * COIN_SCALE, grades, semDone };
}
const view = p => p?.v2 ? p : { ...p, ...upgradePatch(p || {}) };

/* ---------- 지금 상태 ---------- */
// 저장된 semDone은 마친 학년 × 2 (학기가 있던 때 기록과 이어짐. 한 학기만 마친 친구는 그 학년을 이어서 함)
export function progress(profile) {
  const p = view(profile), g = p.grades || {}, st = p.courses || {}, semDone = p.semDone || 0;
  const graded = ALL_COURSES.filter(c => g[c.id] !== undefined);
  const sum = graded.reduce((s, c) => s + c.credit, 0);
  const gpa = sum ? graded.reduce((s, c) => s + c.credit * g[c.id], 0) / sum : 0;
  const yearDone = Math.floor(semDone / 2), finished = yearDone >= YEARS, year = Math.min(yearDone + 1, YEARS);
  const credits = graded.filter(c => g[c.id] > 0).reduce((s, c) => s + c.credit, 0);
  // extra: 4학년까지 마쳤는데 졸업 학점이 모자람 → 학년에 상관없이 안 들은 수업을 더 들음
  const extra = finished && !p.graduated && credits < GRAD_CREDIT;
  const taking = ALL_COURSES.filter(c => finished ? extra && st[c.id] === 'enrolled' && g[c.id] === undefined : c.year === year && (st[c.id] === 'enrolled' || g[c.id] !== undefined));
  const load = taking.reduce((s, c) => s + c.credit, 0);
  return {
    year, yearDone, finished, graduated: !!p.graduated,
    extra, credits, total: MAX_CREDIT * YEARS, gpa,
    taking, load, canFinish: !finished && load >= MIN_CREDIT && taking.every(c => g[c.id] !== undefined) && !mustLeft(p, year, taking).some(c => load + c.credit <= MAX_CREDIT),
  };
}
// 아직 안 담은 필수 교양. 수업이 바뀌기 전에 시작한 학년(old 과목이 있음)은 그대로 마칠 수 있게 봐 줌
const mustLeft = (p, year, taking) => taking.some(c => c.old) ? [] : coursesFor(p, year).filter(c => c.must && !taking.includes(c));
// 담을 수 없으면 이유, 담을 수 있으면 ''. 필수 교양의 학점과 시간은 남겨 둬야 함
export function creditBlock(p, pr, c) {
  if (pr.extra && pr.credits + pr.load >= GRAD_CREDIT) return '졸업에 필요한 학점을 다 담았어요';
  if (pr.load + c.credit > MAX_CREDIT) return `한 학년에 ${MAX_CREDIT}학점까지 담을 수 있어요`;
  const same = pr.taking.find(x => hit(x, c)), left = c.must || pr.extra ? [] : mustLeft(p, pr.year, pr.taking), need = left.reduce((s, x) => s + x.credit, 0);
  if (same) return `같은 시간에 '${same.name}' 수업이 있어요`;
  if (left.some(x => hit(x, c))) return `필수 교양 '${left.find(x => hit(x, c)).name}'과 시간이 겹쳐요`;
  return need && pr.load + c.credit + need > MAX_CREDIT ? `필수 교양 ${need}학점을 먼저 담아 주세요` : '';
}
export const yearLabel = pr => pr.graduated ? '졸업생' : pr.finished ? '졸업 준비' : `${pr.year}학년`;
export const yearGpa = (p, year) => { const g = p?.grades || {}, cs = ALL_COURSES.filter(c => c.year === year && g[c.id] !== undefined), s = cs.reduce((a, c) => a + c.credit, 0); return s ? cs.reduce((a, c) => a + c.credit * g[c.id], 0) / s : 0; };

/* ---------- 행동력 ---------- */
export const AP_MS = 30 * 60e3; // 30분에 1씩 회복
// 기본 행동력. 숫자를 바꿀 때 AP_SEASON도 새 이름으로 바꾸면 모두 새 최대치로 가득 찬 상태에서 시작함
export const AP_BASE = 10, AP_SEASON = 's1';
export const apMax = p => AP_BASE + Math.min(5, Math.floor((p?.cnt?.gym || 0) / 5)); // 체육관 운동 5번마다 +1 (최대 +5)
// 저장된 행동력. 다른 시즌에 저장된 값은 없는 것으로 봄 (= 가득 참)
const apSaved = p => p?.ap?.s === AP_SEASON ? p.ap : null;
export function apNow(p, now = Date.now()) {
  const max = apMax(p), a = apSaved(p);
  if (!a) return max;
  return a.v >= max ? a.v : Math.min(max, a.v + Math.max(0, Math.floor((now - a.at) / AP_MS)));
}
// 행동력을 n만큼 바꾼 새 값 (회복 중이던 시간은 이어짐)
export function apChange(p, n, now = Date.now()) {
  const max = apMax(p), cur = apNow(p, now), a = apSaved(p);
  const at = !a || cur >= max ? now : a.at + Math.floor((now - a.at) / AP_MS) * AP_MS;
  return { v: Math.max(0, n > 0 ? Math.max(cur, Math.min(max, cur + n)) : cur + n), at, s: AP_SEASON };
}
export const apWait = (p, now = Date.now()) => apNow(p, now) >= apMax(p) ? 0 : AP_MS - ((now - p.ap.at) % AP_MS);

/* ---------- 하루 횟수 ---------- */
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayN = (p, k) => p?.day?.d === today() ? (p.day.k?.[k] || 0) : 0;

/* ---------- 발전과제 (달성하면 트로피를 얻고, 트로피는 박물관에 기증 가능) ---------- */
const n = (p, k) => p.cnt?.[k] || 0;
export const ACHS = [
  { id: 'first',   name: '첫 등교',          how: '캐릭터와 전공 정하기',      icon: '🎒', ok: p => p.major && p.avatar },
  { id: 'sem1',    name: '1학년 완주',        how: '1학년 마치기',              icon: '📗', ok: p => (p.semDone || 0) >= 2 },
  { id: 'sem4',    name: '반환점',            how: '2학년까지 마치기',          icon: '📘', ok: p => (p.semDone || 0) >= 4 },
  { id: 'sem8',    name: '4년 완주',          how: '4학년까지 마치기',          icon: '📙', ok: p => (p.semDone || 0) >= 8 },
  { id: 'aplus',   name: 'A+ 사냥꾼',         how: 'A+ 5개 받기',               icon: '💯', ok: p => Object.values(p.grades || {}).filter(g => g === 4.5).length >= 5 },
  { id: 'schol',   name: '장학생',            how: '장학금 받기',               icon: '🏅', ok: p => Object.keys(p.schol || {}).length > 0 },
  { id: 'work10',  name: '알바 고수',         how: '알바 10번 하기',            icon: '🧹', ok: p => n(p, 'work') >= 10 },
  { id: 'night',   name: '야간 근무',         how: '야간 알바 하기',            icon: '🌃', ok: p => n(p, 'night') >= 1 },
  { id: 'quiz10',  name: '척척박사',          how: '퀴즈 만점 10번',            icon: '🧠', ok: p => n(p, 'perfect') >= 10 },
  { id: 'eclass7', name: '성실한 학생',       how: '이클래스 퀴즈 7일 풀기 (지금은 없어진 과제)', icon: '💻', old: true, ok: () => false },
  { id: 'club',    name: '동아리 사람',       how: '동아리 활동 5번',           icon: '🎸', ok: p => n(p, 'club') >= 5 },
  { id: 'caps',    name: '캡스톤 완성',       how: '캡스톤 5단계 끝내기 (지금은 없어진 과제)', icon: '🤖', old: true, ok: () => false },
  { id: 'gym10',   name: '득근',              how: '운동 10번',                 icon: '💪', ok: p => n(p, 'gym') >= 10 },
  { id: 'net20',   name: '인싸',              how: '인맥 20 만들기',            icon: '🤝', ok: p => (p.stat?.net || 0) >= 20 },
  { id: 'ghost5',  name: '괴담 수집가',       how: '괴담에서 5번 살아남기',     icon: '👁️', ok: p => n(p, 'ghostWin') >= 5 },
  { id: 'fund',    name: '기부 천사',         how: '박물관 모금함에 10,000코인 넣기',  icon: '💝', ok: p => (p.fund || 0) >= 10000 },
  { id: 'arcade',  name: '오락실 단골',       how: '게임 5종류 모두 해 보기',   icon: '🕹️', ok: p => ['g2048', 'gcard', 'gomok', 'gcross', 'gmole'].every(k => n(p, k) > 0) },
  { id: 'egg3',    name: '비밀을 아는 자',    how: '숨은 칭호 2개 찾기',        icon: '🥚', ok: p => ['t_bite', 't_sushi'].every(t => (p.owned || []).includes(t)) },
  { id: 'intern',  name: '인턴 경험',         how: '인턴 3번 하기',             icon: '💼', ok: p => n(p, 'intern') >= 3 },
  { id: 'date',    name: '설레는 첫 만남',    how: '과팅 끝까지 하기',          icon: '💌', ok: p => n(p, 'date') >= 1 },
  { id: 'vote',    name: '소중한 한 표',      how: '총학 선거에서 투표하기 (지금은 없어진 과제)', icon: '🗳️', old: true, ok: p => n(p, 'vote') >= 1 },
  { id: 'stage',   name: '무대 체질',         how: '축제 무대에 서기 (지금은 없어진 과제)', icon: '🎤', old: true, ok: p => n(p, 'stage') >= 1 },
  { id: 'team',    name: '믿음직한 조원',     how: '조별과제 최종본 내기',      icon: '📎', ok: p => n(p, 'team') >= 1 },
  { id: 'mt',      name: 'MT의 추억',         how: 'MT에서 게임 3번 하기',      icon: '🏕️', ok: p => n(p, 'mt') >= 1 },
  { id: 'duel3',   name: '승부사',            how: '친구 대전 3번 이기기',      icon: '⚔️', ok: p => n(p, 'duelWin') >= 3 },
  { id: 'proof',   name: '작품 소장가',       how: '작품 소장 인증 통과 (지금은 없어진 과제)', icon: '📕', old: true, ok: p => !!p.proof },
  { id: 'grad',    name: '빛나는 졸업장',     how: '졸업하기',                  icon: '🎓', ok: p => !!p.graduated },
];
// 없어진 과제(old)는 이미 달성한 사람에게만 보임 (트로피와 개수는 그대로)
export const achShown = (a, p) => !a.old || !!p?.ach?.[a.id];
export const achCount = p => Object.keys(p?.ach || {}).length;
// 레벨: 학년 4점 + 발전과제 1점, 4점마다 1레벨 (모두 채우면 Lv.10)
export const levelOf = p => Math.min(10, 1 + Math.floor(((view(p).semDone || 0) * 2 + achCount(p)) / 4));

/* ---------- 졸업 ---------- */
export const THESIS_LEN = 5000, GRAD_GPA = 3.3, GRAD_ACH = 10, TUITION = 10000;
// 학자금 남은 돈: 은행에서 조금씩 갚음(tuitionPaid). 한 번에 다 냈던 친구(tuition)와 이 요건이 생기기 전에 졸업한 친구는 0
export const tuitionLeft = p => p.tuition || p.graduated ? 0 : Math.max(0, TUITION - (p.tuitionPaid || 0));
export function gradChecks(p) {
  const pr = progress(p);
  return [
    { ok: pr.finished, t: '4학년까지 마치기', now: `${pr.yearDone} / 4학년` },
    { ok: pr.credits >= GRAD_CREDIT, t: `총 ${GRAD_CREDIT}학점 이상 이수`, now: `${pr.credits} / ${GRAD_CREDIT}학점` },
    { ok: pr.gpa >= GRAD_GPA, t: `평점 ${GRAD_GPA} 이상`, now: pr.gpa.toFixed(2) },
    { ok: !!p.thesis, t: `논문 ${THESIS_LEN.toLocaleString()}자 제출`, now: p.thesis ? '제출함' : '미제출' },
    { ok: achCount(p) >= GRAD_ACH, t: `발전과제 ${GRAD_ACH}개 이상`, now: `${achCount(p)}개` },
    { ok: !!p.interview, t: '취업센터(학생회관 2층) 면접 통과', now: p.interview ? '통과' : '아직' },
    { id: 'tuition', ok: !tuitionLeft(p), t: `학자금 ${TUITION.toLocaleString()}코인 갚기`, now: !tuitionLeft(p) ? (p.graduated && !p.tuition ? '졸업해서 안 내도 돼요' : '다 갚았어요') : `${tuitionLeft(p).toLocaleString()}코인 남음` },
  ];
}
