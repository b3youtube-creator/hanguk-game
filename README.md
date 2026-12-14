# 한국대학교 게임

지인끼리 휴대폰으로 즐기는 캠퍼스 웹 게임. 아이디·비밀번호로 로그인하고, 퀴즈·퍼즐로 코인을 벌어 아이템을 사고, 커뮤니티 앱(한대타임)에서 글을 나눕니다.

## 구성
- `index.html`, `css/`, `js/`: 빌드 없이 바로 올리는 정적 사이트 (GitHub Pages)
- `js/config.js`: Firebase 설정. 비어 있으면 체험 모드(이 기기에만 저장)
- `js/data.js`: 퀴즈 문제, 상점 아이템, 강의, 캠퍼스 건물 위치
- `firestore.rules`: Firebase 콘솔 → Firestore → 규칙에 붙여 넣을 보안 규칙

## 내용 고치기
- 퀴즈 문제 추가: `js/data.js`의 `QUIZ`
- 아이템·가격: `js/data.js`의 `ITEMS`
- 커뮤니티 앱 이름: `js/data.js`의 `COMMUNITY_NAME`
