# 한국대학교 게임

지인끼리 휴대폰으로 즐기는 캠퍼스 웹 게임. 아이디·비밀번호로 로그인하고, 퀴즈·퍼즐로 코인을 벌어 아이템을 사고, 커뮤니티 앱(한대타임)에서 글을 나눕니다.

## 구성
- `index.html`, `css/`, `js/`: 빌드 없이 바로 올리는 정적 사이트 (GitHub Pages)
- `js/config.js`: Firebase 설정. 비어 있으면 체험 모드(이 기기에만 저장)
- `js/data.js`: 퀴즈 문제, 상점 아이템, 교양 강의, 캠퍼스 건물 위치
- `js/study.js`: 전공·1~4학년·성적·행동력·레벨·발전과제·졸업 규칙
- `js/advance.js`: 발전과제 창(쉬움·보통·어려움 탭). 과제를 새로 만들면 `LEVELS` 표에 난이도를 적기
- `js/campus.js`: 건물 안 활동 (알바, 괴담, 박물관, 취업센터 등), `js/arcade.js`: 오락실 게임
- `js/bait.js`: 자유게시판에 사흘마다 올라오는 소문 글
- `tools/check.mjs`: 모든 버튼을 눌러 보는 자동 점검. 코드 안내는 `CLAUDE.md`
- `firestore.rules`: Firebase 콘솔 → Firestore → 규칙에 붙여 넣을 보안 규칙

## 내용 고치기
- 퀴즈 문제 추가: `js/data.js`의 `QUIZ`
- 아이템·가격: `js/data.js`의 `ITEMS`
- 단과대별 수업·1학점 필수 교양: `js/courses-more.js`
- 커뮤니티 앱 이름: `js/data.js`의 `COMMUNITY_NAME`
