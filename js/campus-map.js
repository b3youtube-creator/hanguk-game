// 홈 지도: 사용자가 준 그림 한 장(assets/campus-day.webp)을 두 화면 너비로 깔고 그 위에 누르는 자리와 이름표를 얹음
// 왼쪽 절반이 캠퍼스, 오른쪽 절반이 단과대. 좌표는 모두 그림의 픽셀 (가로 1236, 세로 1272)
const MAP_W = 1236, MAP_H = 1272;

// 그림 속 건물 자리: x·y는 왼쪽 위, w·h는 크기
const BUILDINGS = {
  main:    { x: 218, y: 105, w: 326, h: 200 },
  library: { x: 68,  y: 300, w: 254, h: 215 },
  aud:     { x: 452, y: 392, w: 188, h: 160 },
  museum:  { x: 40,  y: 538, w: 226, h: 165 },
  store:   { x: 416, y: 608, w: 192, h: 146 },
  union:   { x: 28,  y: 716, w: 208, h: 172 },
  gym:     { x: 434, y: 818, w: 192, h: 132 },
  ground:  { x: 80,  y: 942, w: 460, h: 148 },
  eng:     { x: 830, y: 366, w: 280, h: 150 },
  hum:     { x: 710, y: 580, w: 172, h: 160 },
  pe:      { x: 1030, y: 518, w: 194, h: 160 },
  mus:     { x: 1042, y: 694, w: 194, h: 160 },
  art:     { x: 710, y: 802, w: 208, h: 166 },
};
// 학사일정 간판. x: 가운데, y: 기둥 아래
const SIGN = { x: 985, y: 1066, w: 146, h: 54 };

const pct = (n, of) => `${+(n / of * 100).toFixed(2)}%`;
const box = (x, y, w, h) => `left:${pct(x, MAP_W)};top:${pct(y, MAP_H)};width:${pct(w, MAP_W)};height:${pct(h, MAP_H)}`;
export const spotStyle = id => { const b = BUILDINGS[id]; return box(b.x, b.y, b.w, b.h); };
export const signStyle = box(SIGN.x - SIGN.w / 2 - 6, SIGN.y - SIGN.h - 34, SIGN.w + 12, SIGN.h + 40);

// 그림, 시간대 색, 노을·밤 하늘, 밤 불빛, 간판 순서로 겹침
export function mapArt() {
  const { x, y, w, h } = SIGN;
  return `<img class="map-img" src="assets/campus-day.webp" alt="" draggable="false">
    <svg class="map-img" viewBox="0 0 ${MAP_W} ${MAP_H}" aria-hidden="true"><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="8" fill="#00000028"/><path d="M${x - 50} ${y}v-38M${x + 50} ${y}v-38" stroke="#7a5a42" stroke-width="8"/>
      <rect x="${x - w / 2}" y="${y - 28 - h}" width="${w}" height="${h}" rx="8" fill="#2f5d4a" stroke="#9a7350" stroke-width="6"/><text x="${x}" y="${y - 19 - h / 2}" text-anchor="middle" font-size="27" font-weight="800" fill="#fff">학사일정</text></svg>
    <i class="map-img map-shade"></i><i class="map-img map-sky"></i><img class="map-img map-lit" src="assets/campus-night.webp" alt="" draggable="false">`;
}
