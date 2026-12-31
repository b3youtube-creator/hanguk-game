// 홈 지도: 사용자가 준 그림 한 장(assets/campus-day.webp)을 두 화면 너비로 깔고 그 위에 누르는 자리와 이름표를 얹음
// 왼쪽 절반이 캠퍼스, 오른쪽 절반이 단과대. 좌표는 모두 그림의 픽셀 (가로 1236, 세로 1272)
const MAP_W = 1236, MAP_H = 1272;

// 그림 속 건물 자리: x·y는 왼쪽 위, w·h는 크기
const BUILDINGS = {
  main:    { x: 218, y: 105, w: 326, h: 200 },
  museum:  { x: 68,  y: 300, w: 254, h: 215 },
  aud:     { x: 452, y: 392, w: 188, h: 160 },
  library: { x: 40,  y: 538, w: 226, h: 165 },
  store:   { x: 416, y: 608, w: 192, h: 146 },
  union:   { x: 28,  y: 716, w: 208, h: 172 },
  gym:     { x: 434, y: 818, w: 192, h: 132 },
  ground:  { x: 80,  y: 942, w: 460, h: 148, pin: 4 }, // pin: 이름표 높이(%). 아래 버튼에 안 가리게 트랙 위쪽에 둠
  eng:     { x: 830, y: 366, w: 280, h: 150 },
  hum:     { x: 710, y: 580, w: 172, h: 160 },
  pe:      { x: 1030, y: 518, w: 194, h: 160 },
  mus:     { x: 1042, y: 694, w: 194, h: 160 },
  art:     { x: 710, y: 802, w: 208, h: 166, pin: 90 },
};

const pct = (n, of) => `${+(n / of * 100).toFixed(2)}%`;
const box = (x, y, w, h) => `left:${pct(x, MAP_W)};top:${pct(y, MAP_H)};width:${pct(w, MAP_W)};height:${pct(h, MAP_H)}`;
export const spotStyle = id => { const b = BUILDINGS[id]; return box(b.x, b.y, b.w, b.h) + (b.pin ? `;--pin:${b.pin}%` : ''); };

// 그림, 시간대 색, 노을·밤 하늘, 밤 불빛 순서로 겹침
export const mapArt = () => `<img class="map-img" src="assets/campus-day.webp" alt="" draggable="false">
  <i class="map-img map-shade"></i><i class="map-img map-sky"></i><img class="map-img map-lit" src="assets/campus-night.webp" alt="" draggable="false">`;
