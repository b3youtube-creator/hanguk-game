// 게임 데이터: 앱 이름, 장소, 퀴즈, 상점, 강의
export const APP_NAME = '한국대학교';
export const COMMUNITY_NAME = '한대타임'; // 커뮤니티 앱 이름 (바꾸려면 여기만 고치면 됨)
export const CURRENCY = '코인';

// 캠퍼스 그림 위 터치 영역 (원본 그림 852x1284 기준 %). 지도 그림은 위로 EXT_TOP px 늘어나 있음
export const MAP = { w: 852, h: 1284, extTop: 300 };
export const PLACES = [
  { id: 'main',    name: '본관',   x: 25, y: 1,  w: 50, h: 17, desc: '강의를 듣고 시험을 보는 곳이에요.', action: 'timetable' },
  { id: 'dorm',    name: '기숙사', x: 81, y: 4,  w: 19, h: 20, desc: '내 방이에요. 산 물건이 여기 놓여요.', action: 'room' },
  { id: 'store',   name: '편의점', x: 0,  y: 25, w: 30, h: 15, desc: '게임에 도움 되는 물건을 팔아요.', action: 'shop', shop: 'store' },
  { id: 'cafe',    name: '카페',   x: 71, y: 26, w: 29, h: 20, desc: '음료와 꾸미기 아이템을 팔아요.', action: 'shop', shop: 'cafe' },
  { id: 'library', name: '도서관', x: 0,  y: 47, w: 32, h: 27, desc: '퀴즈를 풀고 코인을 벌어요.', action: 'quiz' },
  { id: 'field',   name: '들판',   x: 66, y: 50, w: 34, h: 38, desc: '친구들 캐릭터가 쉬고 있어요. 퍼즐도 할 수 있어요.', action: 'field' },
  { id: 'notice',  name: '공지',   x: 46, y: 46, w: 9,  h: 8,  desc: '학교 소식과 공지를 확인하세요.', action: 'notice', sprite: 'assets/notice.svg' },
];

// 상점 아이템. type: consumable(쓰면 사라짐) / title(칭호) / decor(기숙사 꾸미기)
export const ITEMS = [
  { id: 'hint',    shop: 'store', name: '삼각김밥',     icon: '🍙', price: 30,  type: 'consumable', effect: '퀴즈에서 오답 2개를 지워 줘요 (1회)' },
  { id: 'double',  shop: 'store', name: '에너지 드링크', icon: '⚡', price: 60,  type: 'consumable', effect: '다음 게임 보상이 2배 (1회)' },
  { id: 'time',    shop: 'store', name: '컵라면',       icon: '🍜', price: 40,  type: 'consumable', effect: '퀴즈 제한시간 +10초 (1회)' },
  { id: 'lamp',    shop: 'store', name: '책상 스탠드',   icon: '💡', price: 80,  type: 'decor',      effect: '기숙사에 놓는 스탠드' },
  { id: 'americano', shop: 'cafe', name: '아메리카노',  icon: '☕', price: 50,  type: 'consumable', effect: '다음 게임 보상이 2배 (1회)', same: 'double' },
  { id: 't_fresh', shop: 'cafe',  name: '칭호: 새내기',  icon: '🌱', price: 20,  type: 'title',      effect: '게시글 이름 옆에 칭호가 붙어요' },
  { id: 't_ace',   shop: 'cafe',  name: '칭호: 과탑',    icon: '🏆', price: 300, type: 'title',      effect: '게시글 이름 옆에 칭호가 붙어요' },
  { id: 't_night', shop: 'cafe',  name: '칭호: 밤샘러',  icon: '🌙', price: 120, type: 'title',      effect: '게시글 이름 옆에 칭호가 붙어요' },
  { id: 'plant',   shop: 'cafe',  name: '화분',         icon: '🪴', price: 90,  type: 'decor',      effect: '기숙사에 놓는 화분' },
  { id: 'poster',  shop: 'cafe',  name: '포스터',       icon: '🖼️', price: 110, type: 'decor',      effect: '기숙사 벽에 붙이는 포스터' },
  { id: 'cat',     shop: 'cafe',  name: '고양이 쿠션',   icon: '🐱', price: 200, type: 'decor',      effect: '기숙사 침대 위 쿠션' },
];

// 강의: 수강하고 시험(퀴즈) 통과하면 학점 이수
export const COURSES = [
  { id: 'kor101', name: '대학국어',     credit: 3, day: 0, start: 9,  len: 2, subject: 'korean',  color: '#ffd166' },
  { id: 'his101', name: '한국사의 이해', credit: 3, day: 1, start: 11, len: 2, subject: 'history', color: '#ef8354' },
  { id: 'sci101', name: '생활 속 과학',  credit: 2, day: 2, start: 13, len: 2, subject: 'science', color: '#6cc5b0' },
  { id: 'gen101', name: '세상 상식',     credit: 2, day: 3, start: 10, len: 2, subject: 'general', color: '#8fb3ff' },
  { id: 'cam101', name: '캠퍼스 생활',   credit: 1, day: 4, start: 15, len: 1, subject: 'campus',  color: '#c49bff' },
  { id: 'his201', name: '세계사 산책',   credit: 3, day: 4, start: 9,  len: 2, subject: 'history', color: '#f4978e', need: 'his101' },
  { id: 'sci201', name: '우주와 지구',   credit: 3, day: 0, start: 14, len: 2, subject: 'science', color: '#57cc99', need: 'sci101' },
];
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
  ],
};
export const ALL_SUBJECTS = Object.keys(QUIZ);
export const SUBJECT_NAMES = { korean: '국어', history: '역사', science: '과학', general: '상식', campus: '캠퍼스' };
