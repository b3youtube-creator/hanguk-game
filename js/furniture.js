// 기숙사 가구 그림 (assets/furniture.png 한 장에 모아 둠)
// [x, y, w, h, 배율]  배율: 그림마다 점 크기가 달라서 맞춰 줌
export const SPR = {"rug": [0, 0, 95, 135, 1], "candle": [97, 0, 27, 108, 1], "shelf": [126, 0, 76, 102, 1], "rack": [204, 0, 71, 83, 1], "lamp": [277, 0, 36, 79, 1], "bed0": [315, 0, 34, 73, 1.7], "bed3": [351, 0, 34, 73, 1.7], "bed1": [387, 0, 35, 72, 1.7], "bed2": [424, 0, 34, 72, 1.7], "dresser": [0, 137, 74, 71, 1], "desk0": [76, 137, 75, 65, 1], "chair0": [153, 137, 37, 63, 1], "cat": [192, 137, 62, 63, 1], "chair1": [256, 137, 33, 61, 1], "plant": [291, 137, 30, 61, 1], "bed4": [323, 137, 47, 60, 1.7], "trunk": [372, 137, 77, 52, 1], "chair2": [451, 137, 23, 46, 1.7], "photos": [476, 137, 31, 39, 1], "desk1": [0, 210, 29, 33, 1.7], "bunny": [31, 210, 13, 31, 1.7], "chest": [46, 210, 19, 30, 1.7], "bike": [67, 210, 36, 28, 1.7], "frame_bf": [105, 210, 36, 25, 1.7], "globe": [143, 210, 19, 24, 1.7], "poster": [164, 210, 19, 23, 1.7], "bear": [185, 210, 15, 23, 1.7], "frame_lv": [202, 210, 15, 19, 1.7], "lights": [219, 210, 101, 17, 1]};
export const ATLAS = { src: new URL('../assets/furniture.png', import.meta.url).href + '?v=1', w: 512, h: 243 };
const img = new Image();
img.src = ATLAS.src;
export const ready = () => img.complete && img.naturalWidth > 0;
export const size = (key, k = 1) => { const s = SPR[key]; return s ? [s[2] * s[4] * k, s[3] * s[4] * k] : [0, 0]; };
// (cx, bottom) 기준으로 그림. 그려진 상자를 돌려줌
export function drawSpr(g, key, cx, bottom, k = 1) {
  const s = SPR[key]; if (!s || !ready()) return null;
  const [w, h] = size(key, k), x = Math.round(cx - w / 2), y = Math.round(bottom - h);
  g.drawImage(img, s[0], s[1], s[2], s[3], x, y, Math.round(w), Math.round(h));
  return { x, y, w, h };
}
// 상점·꾸미기 화면용 작은 그림 (HTML)
export function sprHTML(key, box = 44) {
  const s = SPR[key]; if (!s) return '';
  const z = box / Math.max(s[2], s[3]);
  return `<span class="spr" style="width:${s[2] * z}px;height:${s[3] * z}px;background-image:url(${ATLAS.src});background-size:${ATLAS.w * z}px ${ATLAS.h * z}px;background-position:${-s[0] * z}px ${-s[1] * z}px"></span>`;
}
