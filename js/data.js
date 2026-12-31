// 게임 데이터: 앱 이름, 장소, 퀴즈, 상점, 강의
import { CATALOG } from './catalog.js';
import { MAJOR_QUIZ } from './quiz-major.js';
export const APP_NAME = '한국대학교';
export const COMMUNITY_NAME = '한대타임'; // 커뮤니티 앱 이름 (바꾸려면 여기만 고치면 됨)

// 새벽 4~7시와 저녁 5~7시는 노을, 저녁 7시~새벽 4시는 밤, 나머지는 낮 (홈 지도 색에 씀)
export const skyAt = h => h >= 19 || h < 4 ? 'night' : h < 7 || h >= 17 ? 'dusk' : 'day';
// 홈 지도: 좌우로 넘기는 페이지. 건물 모양과 자리는 campus-map.js
// 기숙사는 아래 탭, 잔디밭은 운동장 안에서 감
export const PAGES = [
  { name: '캠퍼스', places: ['main', 'library', 'union', 'aud', 'museum', 'ground', 'gym', 'store'] },
  { name: '단과대', places: ['hum', 'eng', 'pe', 'art', 'mus'], sign: true }, // sign: 학사일정 간판이 있는 페이지
];
// 학사일정: 처음 날짜. 관리자가 본관 학사 사무실에서 바꾸면 그 날짜가 먼저 (study.js의 examDay, gradDays)
// day: 그 학년 시험이 열리는 날, title: 한 줄 소개(e-class), todo: 그 학년에 할 일(달력)
export const SCHEDULE = [
  { day: '2027-01-03', title: '대학 생활 시작', todo: '필수 교양과 우리 단과대 수업을 들어요.' },
  { day: '2027-01-10', title: '필수 교양 끝내기', todo: '남은 필수 교양을 듣고 전공을 늘려요.' },
  { day: '2027-01-17', title: '전공에 집중', todo: '전공 수업을 듣고 발전과제도 모아요.' },
  { day: '2027-01-24', title: '마지막 시험과 졸업', todo: '마지막 시험을 보고 졸업 심사를 받아요.' },
];
// 졸업 심사 기간과 졸업식. 달력에 보여 주기만 하고 졸업을 막지는 않음
export const GRAD_DAYS = { from: '2027-01-25', to: '2027-01-31', party: '2027-02-05' };
export const HOLIDAYS = [{ name: '신정', from: '2027-01-01', to: '2027-01-01' }, { name: '설 연휴', from: '2027-02-06', to: '2027-02-09' }];
export const PLACES = [
  // 단과대 (id는 study.js의 COLLEGES와 같음)
  { id: 'hum',     name: '인문대',   icon: '📚', desc: '수업 듣기, 커리큘럼, 교수 면담, 논문, 졸업 심사' },
  { id: 'eng',     name: '공대',     icon: '⚙️', desc: '수업 듣기, 커리큘럼, 교수 면담, 논문, 졸업 심사' },
  { id: 'pe',      name: '체대',     icon: '🏅', desc: '수업 듣기, 커리큘럼, 교수 면담, 논문, 졸업 심사' },
  { id: 'art',     name: '미대',     icon: '🎨', desc: '수업 듣기, 커리큘럼, 교수 면담, 논문, 졸업 심사' },
  { id: 'mus',     name: '음대',     icon: '🎼', desc: '수업 듣기, 커리큘럼, 교수 면담, 논문, 졸업 심사' },
  { id: 'main',    name: '본관',     icon: '🏛️', desc: '학사 사무실, 장학금' },
  { id: 'union',   name: '학생회관', icon: '🎪', desc: '1층 동아리방·오락실, 2층 취업센터' },
  { id: 'aud',     name: '대강당',   icon: '🎤', desc: '캠퍼스 이야기(조별과제, MT)' },
  { id: 'museum',  name: '박물관',   icon: '🏺', desc: '모금으로 여는 곳. 유물과 트로피를 기증해요' },
  { id: 'ground',  name: '운동장',   icon: '⚽', desc: '게임, 운동장 돌기, 공연' },
  { id: 'store',   name: '편의점',   icon: '🏪', desc: '음식 구매, 알바와 야간 알바', shop: 'store' },
  { id: 'library', name: '도서관',   icon: '📖', desc: '책 대여, 스터디, 퀴즈, 교내 근로' },
  { id: 'gym',     name: '체육관',   icon: '🏋️', desc: '운동으로 최대 행동력을 늘려요' },
];

export const ITEMS = [
  { id: 'hint',    shop: 'store', name: '삼각김밥',     icon: '🍙', price: 300,  type: 'consumable', ap: 2, effect: '먹으면 행동력 +2 · 퀴즈에서 쓰면 오답 2개 지우기' },
  { id: 'double',  shop: 'store', name: '에너지 드링크', icon: '⚡', price: 600,  type: 'consumable', ap: 3, effect: '마시면 행동력 +3 · 퀴즈에서 쓰면 보상 2배' },
  { id: 'time',    shop: 'store', name: '컵라면',       icon: '🍜', price: 400,  type: 'consumable', ap: 2, effect: '먹으면 행동력 +2 · 퀴즈에서 쓰면 시간 +10초' },
  { id: 'lunch',   shop: 'store', name: '도시락',       icon: '🍱', price: 800, type: 'consumable', ap: 5, effect: '먹으면 행동력 +5' },
  { id: 'room2', shop: 'welfare', name: '2인실 해금', icon: '🛏️', price: 5000, type: 'room', effect: '4인실에서 2인실로 이사해요. 방이 넓어지고 소품을 더 놓을 수 있어요' },
  { id: 'room1', shop: 'welfare', name: '1인실 해금', icon: '🏠', price: 10000, type: 'room', needs: 'room2', effect: '혼자 쓰는 가장 넓은 방. 2인실을 먼저 해금해야 해요' },
  // 예전 카페에서 팔던 칭호 (이미 산 사람이 계속 쓰게 남겨 둠. 지금은 팔지 않음)
  { id: 't_fresh', name: '칭호: 새내기', icon: '🌱', type: 'title' },
  { id: 't_ace',   name: '칭호: 과탑',   icon: '🏆', type: 'title' },
  { id: 't_night', name: '칭호: 밤샘러', icon: '🌙', type: 'title' },
  // 이스터에그로만 얻는 숨은 칭호 (팔지 않음)
  { id: 't_grass', name: '칭호: 환경파괴왕', icon: '🌱', type: 'title' },
  { id: 't_bite',  name: '칭호: 소식가', icon: '🍙', type: 'title' },
  { id: 't_sushi', name: '칭호: 회전초밥 아닙니다', icon: '🍣', type: 'title' },
  // 복지동 가구 카탈로그
  ...CATALOG.filter(c => c.price).map(c => ({ id: c.id, shop: 'welfare', name: c.name, sp: c.id, slot: c.slot || undefined, price: c.price * 10, type: c.kind, cat: catOf(c), alt: c.alt,
    effect: { wall: '내 방 벽지', floor: '내 방 바닥', bed: '내 침대를 바꿔요', desk: '내 책상을 바꿔요' }[c.kind] || { wall: '벽에 걸어요', floor: '바닥에 놓아요', rug: '바닥에 깔아요', top: '벽 위쪽에 걸어요' }[c.slot] })),
];

// 강의: 학년별 4과목. e-class에서 강의 듣기 → 도서관에서 책 읽기 → e-class에서 시험
export const COURSES = [
  { id: 'kor101', year: 1, name: '대학국어',      credit: 3, day: 0, start: 9,  len: 2, subject: 'korean',  color: '#ffd166' },
  { id: 'his101', year: 1, name: '한국사의 이해',  credit: 3, day: 1, start: 11, len: 2, subject: 'history', color: '#ef8354' },
  { id: 'sci101', year: 1, name: '생활 속 과학',   credit: 3, day: 2, start: 13, len: 2, subject: 'science', color: '#6cc5b0' },
  { id: 'cam101', year: 1, name: '캠퍼스 생활',    credit: 3, day: 4, start: 15, len: 2, subject: 'campus',  color: '#c49bff' },
  { id: 'kor201', year: 2, name: '글쓰기와 표현',  credit: 3, day: 0, start: 10, len: 2, subject: 'korean',  color: '#ffd166' },
  { id: 'his201', year: 2, name: '세계사 산책',    credit: 3, day: 4, start: 9,  len: 2, subject: 'history', color: '#f4978e' },
  { id: 'sci201', year: 2, name: '우주와 지구',    credit: 3, day: 2, start: 14, len: 2, subject: 'science', color: '#57cc99' },
  { id: 'gen201', year: 2, name: '세상 상식',      credit: 3, day: 3, start: 10, len: 2, subject: 'general', color: '#8fb3ff' },
  { id: 'kor301', year: 3, name: '고전 읽기',      credit: 3, day: 1, start: 9,  len: 2, subject: 'korean',  color: '#f6bd60' },
  { id: 'his301', year: 3, name: '근현대사',       credit: 3, day: 3, start: 13, len: 2, subject: 'history', color: '#e76f51' },
  { id: 'sci301', year: 3, name: '인체의 신비',    credit: 3, day: 0, start: 14, len: 2, subject: 'science', color: '#2a9d8f' },
  { id: 'gen301', year: 3, name: '시사 상식',      credit: 3, day: 2, start: 10, len: 2, subject: 'general', color: '#7aa2ff' },
  { id: 'kor401', year: 4, name: '졸업 논문',      credit: 3, day: 0, start: 10, len: 2, subject: 'korean',  color: '#e9c46a' },
  { id: 'his401', year: 4, name: '역사 세미나',    credit: 3, day: 1, start: 14, len: 2, subject: 'history', color: '#f4a261' },
  { id: 'sci401', year: 4, name: '과학 세미나',    credit: 3, day: 3, start: 9,  len: 2, subject: 'science', color: '#43aa8b' },
  { id: 'cam401', year: 4, name: '취업 준비',      credit: 3, day: 4, start: 13, len: 2, subject: 'campus',  color: '#b388eb' },
];
// 도서관 수업 책 (과목별). more는 같은 과목 수업을 여러 개 들을 때 서로 다른 책이 나오게 하는 제목들 (교양 책은 books.js)
export const BOOKS = {
  korean: { title: '우리말 바로 쓰기', color: '#e9b949', more: ['헷갈리는 맞춤법 100', '문장이 술술 써지는 책', '말의 품격 수업'] },
  history: { title: '한눈에 보는 역사', color: '#d0603f', more: ['지도로 읽는 세계사', '조선 사람들의 하루', '사건으로 보는 근현대사'] },
  science: { title: '재미있는 과학 이야기', color: '#3f9d8a', more: ['우주에서 온 편지', '우리 몸 탐험기', '실험실의 하루'] },
  general: { title: '세상 모든 상식', color: '#5576c9', more: ['하루 한 장 상식', '뉴스가 쉬워지는 책', '알아 두면 쓸 만한 이야기'] },
  campus: { title: '슬기로운 대학 생활', color: '#9b6fd1', more: ['새내기 생존 가이드', '학점과 낭만 사이', '첫 이력서 쓰는 법'] },
  hum: { title: '문학과 철학의 숲', color: '#7a6bb0', more: ['처음 만나는 철학자들', '시를 읽는 시간', '언어라는 신비', '고전 명작 산책', '생각하는 글쓰기', '신화 속 사람들', '소설가의 작업실'] },
  eng: { title: '공대생의 비밀 노트', color: '#4a6f8f', more: ['코드로 생각하기', '회로가 보이는 책', '기계는 어떻게 움직이나', '수학으로 짓는 다리', '로봇과 함께 사는 법', '에너지의 모든 것', '실패에서 배우는 공학'] },
  pe: { title: '몸으로 배우는 스포츠', color: '#c9703f', more: ['근육의 언어', '경기장의 심리학', '잘 먹고 잘 뛰기', '부상 없이 운동하기', '명감독의 전술 노트', '기록을 깨는 사람들', '올림픽의 순간들'] },
  art: { title: '그림이 들리는 미술관', color: '#c25f86', more: ['색을 쓰는 법', '선 하나로 시작하는 드로잉', '디자이너의 눈', '조각가의 손', '서양 미술 한 바퀴', '우리 그림 깊이 보기', '전시장을 걷는 법'] },
  mus: { title: '악보 너머의 음악', color: '#4f9a78', more: ['화음이 들리는 책', '작곡가들의 편지', '오케스트라의 자리', '리듬의 발견', '우리 소리 우리 장단', '무대 뒤의 음악가', '귀가 열리는 감상 수업'] },
};
// 기숙사: 4층 × 층마다 4개 방 × 4인실
// 상점 칸 나누기: 의자(1인용) / 소파(2인용 이상) / 수납장 / 창문 / 카펫 / 벽 장식 / 탁자·기타
function catOf(c) {
  if (/^chair/.test(c.id)) return 'chair';
  if (/^sofa/.test(c.id)) return 'sofa';
  if (/^shelf/.test(c.id) || ['prop48', 'prop49', 'prop50'].includes(c.id)) return 'storage';
  if (/^window/.test(c.id) || ['prop33', 'prop34'].includes(c.id)) return 'window';
  if (c.slot === 'rug') return 'rug';
  if (c.slot === 'wall' || c.slot === 'top') return 'wallprop';
  return c.cat;
}
export const DORM = { floors: 4, roomsPerFloor: 4, beds: 4 };
// 벽지·바닥·침대·책상: 카탈로그에서 (첫 번째는 기본)
const pick = kind => CATALOG.filter(c => c.kind === kind).sort((a, b) => (a.price ? 1 : 0) - (b.price ? 1 : 0)).map(c => ({ id: c.id, name: c.name, sp: c.id, price: c.price }));
export const WALLS = pick('wall'), FLOORS = pick('floor'), BEDS = pick('bed'), DESKS = pick('desk');
export const DAYS = ['월', '화', '수', '목', '금'];

// 퀴즈 문제: [문제, [보기...], 정답 번호]
export const QUIZ = {
  korean: [
    ['"며칠"과 "몇일" 중 맞는 표기는?', ['며칠', '몇일', '둘 다 맞음', '둘 다 틀림'], 0],
    ['"안 돼"와 "안 되" 중 문장 끝에 맞는 것은?', ['안 되', '안 돼', '않 돼', '않 되'], 1],
    ['훈민정음을 만든 왕은?', ['태조', '세종', '정조', '영조'], 1],
    ['"금세"의 뜻과 같은 것은?', ['지금 바로', '금으로 된 세상', '금요일 세 시', '한참 뒤에'], 0],
    ['한글날은 몇 월 며칠?', ['10월 3일', '10월 9일', '8월 15일', '3월 1일'], 1],
    ['"어떻게"와 "어떡해" 중 "어떻게 해"의 줄임말은?', ['어떻게', '어떡해', '어떡게', '어떻해'], 1],
    ['한글 기본 자음은 모두 몇 개?', ['10개', '14개', '19개', '24개'], 1],
    ['"웬일"과 "왠일" 중 맞는 것은?', ['웬일', '왠일', '둘 다 맞음', '웬닐'], 0],
    ['"설레임"과 "설렘" 중 맞는 명사는?', ['설레임', '설렘', '설래임', '설램'], 1],
    ['"금새"와 "금세" 중 "지금 바로"의 뜻은?', ['금새', '금세', '둘 다', '없음'], 1],
  ],
  history: [
    ['고조선을 세운 사람은?', ['주몽', '단군왕검', '온조', '박혁거세'], 1],
    ['임진왜란 때 거북선으로 유명한 장군은?', ['강감찬', '을지문덕', '이순신', '김유신'], 2],
    ['3·1 운동이 일어난 해는?', ['1910년', '1919년', '1945년', '1950년'], 1],
    ['삼국을 통일한 나라는?', ['고구려', '백제', '신라', '가야'], 2],
    ['광복절은 몇 월 며칠?', ['8월 15일', '6월 25일', '3월 1일', '10월 3일'], 0],
    ['조선을 세운 왕은?', ['이성계', '왕건', '세종', '광개토대왕'], 0],
    ['피라미드로 유명한 고대 문명은?', ['메소포타미아', '이집트', '인더스', '황하'], 1],
    ['프랑스 혁명이 시작된 해는?', ['1689년', '1789년', '1889년', '1919년'], 1],
    ['고려를 세운 사람은?', ['왕건', '견훤', '궁예', '이성계'], 0],
    ['6·25 전쟁이 시작된 해는?', ['1945년', '1948년', '1950년', '1953년'], 2],
  ],
  science: [
    ['물의 화학식은?', ['CO2', 'H2O', 'O2', 'NaCl'], 1],
    ['태양계에서 가장 큰 행성은?', ['지구', '토성', '목성', '해왕성'], 2],
    ['빛의 3원색이 아닌 것은?', ['빨강', '초록', '파랑', '노랑'], 3],
    ['사람 몸에서 가장 큰 장기는?', ['간', '피부', '폐', '심장'], 1],
    ['물이 끓는 온도(1기압)는?', ['50℃', '80℃', '100℃', '120℃'], 2],
    ['식물이 빛으로 양분을 만드는 과정은?', ['호흡', '광합성', '증산', '발효'], 1],
    ['지구에서 달까지 빛이 가는 데 걸리는 시간은 약?', ['1초', '1분', '1시간', '1일'], 0],
    ['소금의 주성분은?', ['염화나트륨', '탄산칼슘', '설탕', '질소'], 0],
    ['사람의 뼈는 성인 기준 약 몇 개?', ['106개', '206개', '306개', '406개'], 1],
    ['지구가 태양을 한 바퀴 도는 데 걸리는 시간은?', ['하루', '한 달', '1년', '10년'], 2],
  ],
  general: [
    ['대한민국의 수도는?', ['부산', '서울', '세종', '인천'], 1],
    ['올림픽 오륜기의 고리는 몇 개?', ['4개', '5개', '6개', '7개'], 1],
    ['1년은 몇 주에 가까울까?', ['48주', '50주', '52주', '54주'], 2],
    ['축구 한 팀의 선수는 몇 명?', ['9명', '10명', '11명', '12명'], 2],
    ['무지개는 보통 몇 가지 색?', ['5가지', '6가지', '7가지', '8가지'], 2],
    ['피아노 건반은 보통 몇 개?', ['66개', '76개', '88개', '96개'], 2],
    ['세계에서 가장 넓은 바다는?', ['대서양', '인도양', '태평양', '북극해'], 2],
    ['한국 화폐 1만 원권 인물은?', ['세종대왕', '이순신', '신사임당', '율곡 이이'], 0],
  ],
  campus: [
    ['학점은 보통 무엇을 기준으로 줄까?', ['수업 시간', '키', '나이', '학번'], 0],
    ['수강 신청을 놓치면 흔히 하는 것은?', ['정정 기간 노리기', '바로 졸업', '휴강 선언', '학점 구매'], 0],
    ['도서관에서 지켜야 할 것은?', ['큰 소리 통화', '조용히 하기', '음식 파티', '자리 맡고 하루 종일 비우기'], 1],
    ['F 학점의 뜻은?', ['최고 점수', '보통', '낙제', '출석 인정'], 2],
    ['"공강"의 뜻은?', ['수업 없는 시간', '체육 수업', '공부 강요', '공동 강의'], 0],
    ['"과탑"의 뜻은?', ['과에서 1등', '과 건물 꼭대기', '과 대표', '과 축제'], 0],
    ['"MT"는 보통 무엇을 말할까?', ['학과 단합 여행', '중간 시험', '모의 토익', '수강 취소'], 0],
    ['졸업하려면 꼭 채워야 하는 것은?', ['졸업 학점', '동아리 수', '친구 수', '식권'], 0],
  ],
};
export const ALL_SUBJECTS = Object.keys(QUIZ); // 도서관 퀴즈에서 고르는 과목
Object.assign(QUIZ, MAJOR_QUIZ);
export const SUBJECT_NAMES = { korean: '국어', history: '역사', science: '과학', general: '상식', campus: '캠퍼스', hum: '인문', eng: '공학', pe: '체육', art: '미술', mus: '음악' };
// 책에 나오는 문제 = 그 과목 시험에 나오는 문제 (강의마다 8개씩 다르게)
export function courseFacts(c) {
  const seed = [...c.id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7);
  return QUIZ[c.subject].map((q, i) => ({ q, k: (seed * (i + 3)) % 97 })).sort((a, b) => a.k - b.k).map(x => x.q).slice(0, 8);
}
