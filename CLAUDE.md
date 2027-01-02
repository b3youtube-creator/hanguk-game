# 한국대학교 게임: 작업 안내
지인 20~30명이 휴대폰으로 하는 정적 웹 게임. 빌드 없음(ES 모듈 그대로), 저장은 Firestore. 사용자는 비개발자라 말은 한국어로 쉽게.

## 어디를 고치나
| 바꿀 것 | 파일 |
|---|---|
| 지도에 나오는 건물 목록, 상점 물건, 교양 과목, 퀴즈 | `js/data.js` (`PAGES`, `PLACES`, `ITEMS`, `COURSES`, `QUIZ`) |
| 학사일정(한대타임 홈의 첫 번째 아이콘으로 엶, 지도 간판은 사용자가 뺌): 처음 날짜 / 일정 모음 / 달력 창. 전에 게임에서 바꿔 저장한 날짜(`settings.exams`)가 있으면 그게 먼저라 다른 화면에서도 `schoolEvents(settings)`를 씀 | `js/data.js`의 `SCHEDULE`·`GRAD_DAYS`·`HOLIDAYS` / `js/study.js`의 `schoolEvents` / `js/schedule.js` |
| 홈 지도: 그림 한 장(`assets/campus-day.webp`, 하늘·밤 불빛은 `campus-sky`·`campus-night`)의 왼쪽 절반이 캠퍼스, 오른쪽 절반이 단과대. 건물 누르는 자리 | `js/campus-map.js` (그림 픽셀 좌표) |
| 건물 안: 단과대, 학생회관, 대강당, 체육관 입구, 편의점, 운동장, 박물관, 알바, 괴담, 낮잠 | `js/campus.js` |
| 단과대 '수업 듣기' 게임: 몰래 과자 먹기, 받아쓰기 타자 (보상, 통과 기준, 문장) | `js/class-games.js` |
| 편의점 알바 게임: 물류 채우기, 매대 정리하기 (알바비는 `js/campus.js`의 `JOBS`) | `js/store-jobs.js` |
| e-class(휴대폰 앱): 강의 듣기, 과제, 시험, 수강 신청, 졸업요건 / 단과대에서 여는 우리학과 커리큘럼. 졸업 요건 목록은 `js/study.js`의 `gradChecks` | `js/eclass.js` |
| 건물 안: 본관, 도서관, 기숙사·복지동·방 꾸미기 | `js/places.js` (`scene()`이 모든 건물 화면의 틀) |
| 도서관 교양 책(갈래별) / 수업 책 제목 | `js/books.js` / `js/data.js`의 `BOOKS` |
| 체육관 미니게임 / 오락실 / 퀴즈·퍼즐 | `js/gym.js` / `js/arcade.js` / `js/games.js` |
| 과팅, 조별과제·MT, 친구 대전 | `js/social.js` |
| 휴대폰 탭: 배경화면(`WALLS`), 설정 앱, 앱 아이콘, 앱 여닫기 (아이콘 자리는 `index.html`의 `#phHome`) | `js/phone.js` |
| 휴대폰 은행 앱(통장 내역, 적금 이자·기간 `PLANS`, 학자금 갚기). 코인을 주거나 쓰는 곳은 `ctx.act({ coins, memo })`처럼 `memo`에 내역 이름을 적음 | `js/bank.js` |
| 휴대폰 인터넷 앱: 가끔 나오는 무서운 이야기(`SCARY`), 뉴스 사이에 섞이는 메타 뉴스(`META`, 사용자가 검사한 글만) / 화면(실제 뉴스는 Firestore `settings/web`에서 읽음), 이야기가 나오는 횟수 | `js/web-pages.js` / `js/internet.js` |
| 인터넷 앱의 뉴스(개수 `COUNT`)를 받아 저장하는 작업. GitHub 예약이 제때 안 돌아서 Claude의 예약 작업이 하루 한 번 실행 | `tools/fetch-web.mjs`, `.github/workflows/web.yml` |
| 한대타임(시간표, 게시판, 강의평, 채팅) | `js/hantime.js` |
| 학점, 행동력, 레벨, 발전과제 조건 / 발전과제 창 | `js/study.js` / `js/advance.js` |
| 단과대별 수업, 전공 퀴즈 | `js/courses-more.js`, `js/quiz-major.js` |
| 로그인, 홈, 상점 창, 기숙사 탭, 내 정보 탭 | `js/app.js` |
| 화면이 겹치며 바뀌는 효과(디졸브, 길이도 여기): 건물 드나들기, 층 이동, 아래 탭 / 지도의 두 자리(캠퍼스·단과대)와 넘어가는 속도 | `js/dissolve.js` / `css/style.css`의 `.map-art` |
| 색(맨 위 변수)·버튼·카드 모양 / 색 있는 아이콘 | `css/style.css` / `js/icons.js` |
| 저장 | `js/api-firebase.js`(실제)와 `js/api-local.js`(체험 모드). 둘은 함수가 같아야 하고, 새 문서를 만들면 `firestore.rules`도 고침 |

건물을 더하려면 `PLACES`·`PAGES`(data.js), `BUILDINGS`(campus-map.js), `openPlace`(app.js) 세 곳.
`js/catalog.js`와 `SPR`(furniture.js), `PART`(avatar.js)는 아주 긴 한 줄 데이터라 통째로 읽지 말 것.

## 점검
`node tools/check.mjs`: 체험 모드로 모든 건물·버튼·탭을 눌러 보고 오류를 알려 줌 (약 15초, 서버 데이터는 안 건드림).

## 지킬 것
- 게임 안에 관리자 기능은 없음 (2027-01-01 사용자가 모두 지우게 함). 모두의 코인을 바꾸는 일은 Actions 워크플로로 함.
- main에 올라가면 바로 실제 게임에 배포됨.
- 그림을 바꾸면 파일 이름도 바꿈 (휴대폰에 예전 그림이 남음).
- 기능을 없앨 때는 그 기능만 쓰던 함수·CSS·그림도 같이 지움. 친구들 기록(칭호, 코인 등)이 가리키는 `ITEMS` 항목은 남김.
