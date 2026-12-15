// 게임 데이터: 앱 이름, 장소, 퀴즈, 상점, 강의
export const APP_NAME = '한국대학교';
export const COMMUNITY_NAME = '한대타임'; // 커뮤니티 앱 이름 (바꾸려면 여기만 고치면 됨)
export const CURRENCY = '코인';

// 캠퍼스 그림 위 터치 영역 (그림 크기 대비 %)
export const MAP = { w: 941, h: 1672 };
export const PLACES = [
  { id: 'main',    name: '본관',   x: 30.5, y: 21.8, w: 39,   h: 11.4, desc: '강의를 듣고 과제·시험을 보는 곳이에요.', action: 'hall' },
  { id: 'dorm',    name: '기숙사', x: 76.5, y: 23.3, w: 18.5, h: 15,   desc: '4인실 기숙사예요.', action: 'dorm' },
  { id: 'store',   name: '편의점', x: 7,    y: 35.3, w: 25.4, h: 10.2, desc: '게임에 도움 되는 먹을거리를 팔아요.', action: 'shop', shop: 'store' },
  { id: 'cafe',    name: '카페',   x: 71.7, y: 38.9, w: 22.3, h: 13.2, desc: '음료와 칭호를 팔아요.', action: 'cafe', shop: 'cafe' },
  { id: 'library', name: '도서관', x: 6,    y: 50.5, w: 24.8, h: 15.3, desc: '책을 읽고 퀴즈를 풀어요.', action: 'library' },
  { id: 'field',   name: '들판',   x: 63.8, y: 57.4, w: 36.2, h: 14.4, desc: '친구들 캐릭터가 쉬고 있어요. 퍼즐도 할 수 있어요.', action: 'field' },
  { id: 'notice',  name: '공지',   x: 75.5, y: 73,   w: 15,   h: 5.7,  desc: '학교 소식과 공지를 확인하세요.', action: 'notice', thumb: 'assets/notice.svg', pinUp: true },
];

export const ITEMS = [
  { id: 'hint',    shop: 'store', name: '삼각김밥',     icon: '🍙', price: 30,  type: 'consumable', effect: '퀴즈에서 오답 2개를 지워 줘요 (1회)' },
  { id: 'double',  shop: 'store', name: '에너지 드링크', icon: '⚡', price: 60,  type: 'consumable', effect: '다음 게임 보상이 2배 (1회)' },
  { id: 'time',    shop: 'store', name: '컵라면',       icon: '🍜', price: 40,  type: 'consumable', effect: '퀴즈 제한시간 +10초 (1회)' },
  { id: 'w1', shop: 'welfare', name: '벽지: 하늘 줄무늬', icon: '🟦', price: 60, type: 'wall', effect: '내 기숙사 자리 벽지' },
  { id: 'w2', shop: 'welfare', name: '벽지: 민트 체크', icon: '🟩', price: 60, type: 'wall', effect: '내 기숙사 자리 벽지' },
  { id: 'w3', shop: 'welfare', name: '벽지: 핑크 도트', icon: '🩷', price: 80, type: 'wall', effect: '내 기숙사 자리 벽지' },
  { id: 'w4', shop: 'welfare', name: '벽지: 밤하늘', icon: '🌌', price: 120, type: 'wall', effect: '내 기숙사 자리 벽지' },
  { id: 'f1', shop: 'welfare', name: '바닥: 밝은 원목', icon: '🟫', price: 60, type: 'floor', effect: '내 기숙사 자리 바닥' },
  { id: 'f2', shop: 'welfare', name: '바닥: 회색 타일', icon: '⬜', price: 60, type: 'floor', effect: '내 기숙사 자리 바닥' },
  { id: 'f3', shop: 'welfare', name: '바닥: 핑크 체크', icon: '🩷', price: 80, type: 'floor', effect: '내 기숙사 자리 바닥' },
  { id: 'f4', shop: 'welfare', name: '바닥: 민트 카펫', icon: '🟩', price: 100, type: 'floor', effect: '내 기숙사 자리 바닥' },
  { id: 'bed1', shop: 'welfare', name: '하늘색 침대', sp: 'bed1', price: 100, type: 'bed', effect: '내 침대를 바꿔요' },
  { id: 'bed2', shop: 'welfare', name: '노란 침대', sp: 'bed2', price: 100, type: 'bed', effect: '내 침대를 바꿔요' },
  { id: 'bed3', shop: 'welfare', name: '분홍 침대', sp: 'bed3', price: 100, type: 'bed', effect: '내 침대를 바꿔요' },
  { id: 'bed4', shop: 'welfare', name: '원목 큰 침대', sp: 'bed4', price: 250, type: 'bed', effect: '내 침대를 바꿔요' },
  { id: 'desk3', shop: 'welfare', name: '파란 의자 책상', sp: 'chair1', price: 60, type: 'desk', effect: '책상과 의자를 바꿔요' },
  { id: 'desk2', shop: 'welfare', name: '서랍장', sp: 'dresser', price: 120, type: 'desk', effect: '책상 자리에 서랍장을 놓아요' },
  { id: 'desk1', shop: 'welfare', name: '화장대', sp: 'desk1', price: 150, type: 'desk', effect: '책상 자리에 화장대를 놓아요' },
  { id: 'lamp',    shop: 'welfare', name: '스탠드',       sp: 'lamp', slot: 'floor', price: 80,  type: 'decor', effect: '바닥에 세우는 스탠드' },
  { id: 'bear',    shop: 'welfare', name: '곰인형',       sp: 'bear', slot: 'floor', price: 70,  type: 'decor', effect: '바닥에 두는 인형' },
  { id: 'bunny',   shop: 'welfare', name: '토끼인형',     sp: 'bunny', slot: 'floor', price: 70,  type: 'decor', effect: '바닥에 두는 인형' },
  { id: 'globe',   shop: 'welfare', name: '지구본',       sp: 'globe', slot: 'floor', price: 90,  type: 'decor', effect: '바닥에 두는 지구본' },
  { id: 'candle',  shop: 'welfare', name: '촛대',         sp: 'candle', slot: 'floor', price: 70,  type: 'decor', effect: '바닥에 세우는 촛대' },
  { id: 'trunk',   shop: 'welfare', name: '트렁크',       sp: 'trunk', slot: 'floor', price: 120, type: 'decor', effect: '바닥에 두는 여행 가방' },
  { id: 'bike',    shop: 'welfare', name: '자전거',       sp: 'bike', slot: 'floor', price: 160, type: 'decor', effect: '방에 세워 두는 자전거' },
  { id: 'rack',    shop: 'welfare', name: '옷걸이',       sp: 'rack', slot: 'floor', price: 140, type: 'decor', effect: '바닥에 세우는 옷걸이' },
  { id: 'shelf',   shop: 'welfare', name: '책장',         sp: 'shelf', slot: 'floor', price: 180, type: 'decor', effect: '바닥에 세우는 책장' },
  { id: 'rug',     shop: 'welfare', name: '러그',         sp: 'rug', slot: 'rug', price: 150, type: 'decor', effect: '바닥에 까는 러그' },
  { id: 'lights',  shop: 'welfare', name: '전구 줄',      sp: 'lights', slot: 'top', price: 100, type: 'decor', effect: '벽 위쪽에 거는 전구' },
  { id: 'photos',  shop: 'welfare', name: '사진 메모',     sp: 'photos', slot: 'wall', price: 40,  type: 'decor', effect: '벽에 붙이는 사진' },
  { id: 'frame_bf', shop: 'welfare', name: '나비 액자',    sp: 'frame_bf', slot: 'wall', price: 80,  type: 'decor', effect: '벽에 거는 액자' },
  { id: 'frame_lv', shop: 'welfare', name: '라벤더 액자',  sp: 'frame_lv', slot: 'wall', price: 60,  type: 'decor', effect: '벽에 거는 액자' },
  { id: 'room2', shop: 'welfare', name: '2인실 해금', icon: '🛏️', price: 500, type: 'room', effect: '4인실에서 2인실로 이사해요. 방이 넓어지고 소품을 더 놓을 수 있어요' },
  { id: 'room1', shop: 'welfare', name: '1인실 해금', icon: '🏠', price: 1000, type: 'room', needs: 'room2', effect: '혼자 쓰는 가장 넓은 방. 2인실을 먼저 해금해야 해요' },
  { id: 'americano', shop: 'cafe', name: '아메리카노',  icon: '☕', price: 50,  type: 'consumable', effect: '다음 게임 보상이 2배 (1회)', same: 'double' },
  { id: 't_fresh', shop: 'cafe',  name: '칭호: 새내기',  icon: '🌱', price: 20,  type: 'title',      effect: '게시글 이름 옆에 칭호가 붙어요' },
  { id: 't_ace',   shop: 'cafe',  name: '칭호: 과탑',    icon: '🏆', price: 300, type: 'title',      effect: '게시글 이름 옆에 칭호가 붙어요' },
  { id: 't_night', shop: 'cafe',  name: '칭호: 밤샘러',  icon: '🌙', price: 120, type: 'title',      effect: '게시글 이름 옆에 칭호가 붙어요' },
  { id: 'plant',   shop: 'welfare',  name: '화분',         sp: 'plant', slot: 'floor', price: 90,  type: 'decor', effect: '바닥에 두는 화분' },
  { id: 'poster',  shop: 'welfare',  name: '꽃 액자',       sp: 'poster', slot: 'wall', price: 110, type: 'decor', effect: '벽에 거는 액자' },
  { id: 'cat',     shop: 'welfare',  name: '큰 쿠션',       sp: 'cat', slot: 'floor', price: 200, type: 'decor', effect: '바닥에 두는 푹신한 쿠션' },
];

// 강의: 학년별 4과목. 도서관에서 책 읽기 → 본관 과제실에서 과제 제출 → 본관 강의실에서 시험(5문제 중 4개) 통과하면 이수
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
export const YEARS = [1, 2, 3, 4];
// 도서관 책 (과목별)
export const BOOKS = {
  korean: { title: '우리말 바로 쓰기', color: '#e9b949' },
  history: { title: '한눈에 보는 역사', color: '#d0603f' },
  science: { title: '재미있는 과학 이야기', color: '#3f9d8a' },
  general: { title: '세상 모든 상식', color: '#5576c9' },
  campus: { title: '슬기로운 대학 생활', color: '#9b6fd1' },
};
// 기숙사: 4층 × 층마다 4개 방 × 4인실
export const DORM = { floors: 4, roomsPerFloor: 4, beds: 4 };
export const WALLS = [
  { id: 'w0', name: '기본 베이지', a: '#efe2cc', b: '#e6d5b8' },
  { id: 'w1', name: '하늘 줄무늬', a: '#dbeeff', b: '#c4e1fb', price: 60 },
  { id: 'w2', name: '민트 체크',   a: '#dff5ea', b: '#c6ecd8', price: 60 },
  { id: 'w3', name: '핑크 도트',   a: '#ffe4ee', b: '#ffcade', price: 80 },
  { id: 'w4', name: '밤하늘',      a: '#2c3557', b: '#3a4670', price: 120 },
];
export const FLOORS = [
  { id: 'f0', name: '기본 원목',  a: '#9a6a45', b: '#87593a', pat: 'wood' },
  { id: 'f1', name: '밝은 원목',  a: '#d9b48a', b: '#c79f74', pat: 'wood', price: 60 },
  { id: 'f2', name: '회색 타일',  a: '#c9ccd3', b: '#b4b8c1', pat: 'tile', price: 60 },
  { id: 'f3', name: '핑크 체크',  a: '#f7d3dd', b: '#eebccb', pat: 'check', price: 80 },
  { id: 'f4', name: '민트 카펫',  a: '#a9d8c0', b: '#9bcdb4', pat: 'carpet', price: 100 },
];
// 침대·책상: 앞의 것(값 없음)은 기본으로 누구나 씀
export const BEDS = [
  { id: 'bed0', name: '기본 침대', sp: 'bed0' },
  { id: 'bed1', name: '하늘색 침대', sp: 'bed1' }, { id: 'bed2', name: '노란 침대', sp: 'bed2' },
  { id: 'bed3', name: '분홍 침대', sp: 'bed3' }, { id: 'bed4', name: '원목 큰 침대', sp: 'bed4' },
];
export const DESKS = [
  { id: 'desk0', name: '기본 책상', sp: 'desk0', chair: 'chair0' },
  { id: 'desk3', name: '파란 의자 책상', sp: 'desk0', chair: 'chair1', thumb: 'chair1' },
  { id: 'desk2', name: '서랍장', sp: 'dresser' },
  { id: 'desk1', name: '화장대', sp: 'desk1' },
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
export const ALL_SUBJECTS = Object.keys(QUIZ);
export const SUBJECT_NAMES = { korean: '국어', history: '역사', science: '과학', general: '상식', campus: '캠퍼스' };
