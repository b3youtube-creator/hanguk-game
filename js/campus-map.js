// 홈 지도 그림: 페이지마다 입체 건물·길·나무·사람을 SVG로 그림. 좌표는 가로 390, 세로 44~690 (그 위 하늘은 잘라 냄)
const MAP_W = 390, MAP_Y = 44, MAP_H = 690 - MAP_Y;

// x: 건물 가운데, y: 맨 아래 앞 모서리, hw: 가로 반폭, h: 벽 높이, wall: [왼벽, 오른벽], win: [층, 한 면의 창문 수], top: 지붕 위 장식
const BUILDINGS = {
  hum:     { x: 195, y: 300, hw: 78, h: 50, wall: ['#fbf3e4', '#e4d9c3'], roof: '#8f4f3f', win: [3, 5], top: 'tier' },
  eng:     { x: 80,  y: 440, hw: 66, h: 52, wall: ['#dfe8f2', '#bccbdc'], roof: '#4a6f94', win: [3, 4], top: 'solar' },
  pe:      { x: 310, y: 440, hw: 66, h: 36, wall: ['#f8e0cd', '#e2bfa4'], roof: '#d2694a', win: [1, 4], top: 'arch' },
  art:     { x: 80,  y: 592, hw: 66, h: 44, wall: ['#fdf0f3', '#e8ccd5'], roof: '#d98aa2', win: [2, 4], top: 'paint' },
  mus:     { x: 310, y: 592, hw: 66, h: 40, wall: ['#ece4f7', '#cfc0e6'], roof: '#6d5699', win: [2, 4], top: 'dome' },
  main:    { x: 195, y: 296, hw: 74, h: 50, wall: ['#fbf3e4', '#e4d9c3'], roof: '#43598f', win: [3, 5], top: 'clock' },
  museum:  { x: 57,  y: 276, hw: 46, h: 32, wall: ['#f1ead9', '#d8cfba'], roof: '#7d8390', win: [0, 4], top: 'tier', columns: true },
  gym:     { x: 333, y: 276, hw: 46, h: 30, wall: ['#e6ecf7', '#c3cfe6'], roof: '#3f7fa8', win: [1, 3], top: 'arch' },
  library: { x: 80,  y: 418, hw: 62, h: 40, wall: ['#e8cbab', '#cfae8c'], roof: '#92503f', win: [2, 4], top: 'skylight' },
  aud:     { x: 310, y: 418, hw: 62, h: 34, wall: ['#e8dcf2', '#cdbde0'], roof: '#6f5596', win: [1, 4], top: 'dome' },
  union:   { x: 80,  y: 548, hw: 62, h: 40, wall: ['#fbe7ae', '#e5c983'], roof: '#cb7a51', win: [2, 4], top: 'flag' },
  store:   { x: 310, y: 548, hw: 56, h: 28, wall: ['#f6faf9', '#d9e5e2'], roof: '#4f9b78', win: [0, 3], top: 'sign', shop: true },
  ground:  { x: 195, y: 650, hw: 112, h: 0 },
};
const LABEL_GAP = 14; // 건물 아래 모서리에서 이름표 가운데까지

const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(p => p.map(n => +n.toFixed(1)).join()).join(' ')}" fill="${fill}" ${extra}/>`;
const diamond = (x, y, hw, fill, extra) => poly([[x, y - hw / 2], [x + hw, y], [x, y + hw / 2], [x - hw, y]], fill, extra); // y는 가운데

// 지붕 위 장식. (x, y)는 지붕 한가운데
const TOPS = {
  clock: (x, y) => `${poly([[x - 13, y - 34], [x, y - 28], [x, y + 9], [x - 13, y + 3]], '#fffaf0')}${poly([[x + 13, y - 34], [x, y - 28], [x, y + 9], [x + 13, y + 3]], '#e9dfca')}
    ${poly([[x, y - 56], [x + 16, y - 34], [x, y - 26], [x - 16, y - 34]], '#36497a')}<circle cx="${x}" cy="${y - 16}" r="8" fill="#fff" stroke="#c9bfa8" stroke-width="1.5"/><path d="M${x} ${y - 21}v5h4" fill="none" stroke="#1d2440" stroke-width="1.8"/>`,
  tier: (x, y, b) => { // 한 층 더 올린 작은 옥탑
    const w = b.hw * .52, h = b.hw * .2, y0 = y + w / 2;
    return poly([[x - w, y], [x, y0], [x, y0 - h], [x - w, y - h]], b.wall[0]) + poly([[x + w, y], [x, y0], [x, y0 - h], [x + w, y - h]], b.wall[1])
      + poly([[x - w - 3, y - h], [x, y0 - h + 1.5], [x, y - h - w * .75]], b.roof) + poly([[x + w + 3, y - h], [x, y0 - h + 1.5], [x, y - h - w * .75]], b.roof) + poly([[x + w + 3, y - h], [x, y0 - h + 1.5], [x, y - h - w * .75]], '#00000026') + poly([[x - w - 3, y - h], [x, y - h - w * .75], [x, y0 - h + 1.5]], '#ffffff1c'); },
  solar: (x, y) => [[-24, 0], [0, -12], [0, 12], [24, 0]].map(([dx, dy]) => diamond(x + dx, y + dy, 17, '#27466b', 'stroke="#8fb4d8" stroke-width="1.2"')).join('') + `<path d="M${x} ${y - 24}v-20m-6 6 6-6 6 6" fill="none" stroke="#6b7a8c" stroke-width="2"/>`,
  arch: (x, y, b) => { const w = b.hw * .62; return `<path d="M${x - w} ${y}Q${x} ${y - w * 1.1} ${x + w} ${y}L${x} ${y + w / 2}Z" fill="#ffffff30"/><path d="M${x - w} ${y}Q${x} ${y - w * 1.1} ${x + w} ${y}" fill="none" stroke="#ffffffaa" stroke-width="2"/>`; },
  dome: (x, y, b) => { const r = b.hw * .4; return `<ellipse cx="${x}" cy="${y + 2}" rx="${r}" ry="${r / 2}" fill="#00000026"/><path d="M${x - r} ${y}A${r} ${r * .95} 0 0 1 ${x + r} ${y}A${r} ${r / 2} 0 0 1 ${x - r} ${y}Z" fill="#9b84c4"/><path d="M${x - r * .6} ${y - r * .2}Q${x - r * .5} ${y - r * .75} ${x - r * .05} ${y - r * .8}" fill="none" stroke="#ffffff88" stroke-width="2.5" stroke-linecap="round"/>`; },
  paint: (x, y) => ['#f2c84b', '#5aa9e6', '#7cc47f', '#e8604c'].map((c, i) => { const [dx, dy] = [[0, -13], [26, 0], [0, 13], [-26, 0]][i]; return diamond(x + dx, y + dy, 18, c); }).join(''),
  skylight: (x, y) => diamond(x, y, 32, '#7a4133') + diamond(x, y - 3, 26, '#bfe0f5', 'stroke="#fff" stroke-width="1.5"') + `<path d="M${x - 13} ${y - 9.5}l26 13M${x + 13} ${y - 9.5}l-26 13" stroke="#fff" stroke-width="1.2"/>`,
  flag: (x, y) => `${diamond(x, y, 30, '#b56843')}<path d="M${x} ${y}v-26" stroke="#6b5a4a" stroke-width="2"/><path d="M${x + 1} ${y - 26}q8-4 14 0t14 0v12q-7 4-14 0t-14 0z" fill="#3a6ee8"/>`,
  sign: (x, y) => `${poly([[x - 24, y - 24], [x + 24, y - 24], [x + 24, y - 6], [x - 24, y - 6]], '#fff', 'stroke="#2f7a58" stroke-width="2"')}<path d="M${x - 14} ${y - 6}v10M${x + 14} ${y - 6}v10" stroke="#57635e" stroke-width="2"/><text x="${x}" y="${y - 10.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#2f7a58">24시</text>`,
};

// 벽 위의 네모 하나. side: -1 왼벽, 1 오른벽. u: 앞 모서리에서 옆으로(0~1), v: 바닥에서 위로(px)
const onWall = (b, side, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [b.x + side * b.hw * u, b.y - b.hw / 2 * u - v]);

function building(b) {
  const { x, y, hw, h, wall, roof } = b, ry = y - h - hw / 2, sides = [-1, 1];
  const wins = [], [rows, cols] = b.win;
  for (const s of sides) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r === 0 && c === 0) continue; // 문 자리
    const step = h / rows, u = .08 + c * (.88 / cols);
    wins.push([s, onWall(b, s, u, u + .56 / cols, r * step + step * .24, r * step + step * .8)]);
  }
  let body = `<ellipse cx="${x + hw * .18}" cy="${y - hw * .34}" rx="${hw * 1.12}" ry="${hw * .52}" fill="#00000018"/>`
    + sides.map((s, i) => poly(onWall(b, s, 0, 1, 0, h), wall[i]) + poly(onWall(b, s, 0, 1, 0, 4), '#00000014')).join('')
    + wins.map(([s, p]) => poly(p, s < 0 ? '#a9d2ef' : '#8bb4dc')).join('');
  if (b.columns) body += sides.map(s => [0, 1, 2, 3, 4].map(i => poly(onWall(b, s, .05 + i * .2, .13 + i * .2, 2, h - 5), s < 0 ? '#fffdf6' : '#ece4d2')).join('') + poly(onWall(b, s, .05, .95, 0, 3), '#b9b09a')).join('');
  if (b.shop) body += sides.map((s, i) => poly(onWall(b, s, .08, .92, 5, h - 11), i ? '#8bc4dc' : '#a9dcef') + [0, 1, 2, 3, 4, 5].map(k => poly(onWall(b, s, k / 6, (k + 1) / 6, h - 10, h - 1), k % 2 ? '#fff' : '#4f9b78')).join('')).join('');
  else if (!b.columns) body += sides.map(s => poly(onWall(b, s, .02, .15, 0, Math.min(15, h * .42)), s < 0 ? '#7a5a42' : '#64482f')).join('');
  body += diamond(x, ry, hw + 3, roof) + poly([[x - hw - 3, ry], [x, ry + (hw + 3) / 2], [x + hw + 3, ry], [x + hw + 3, ry + 3], [x, ry + (hw + 3) / 2 + 3], [x - hw - 3, ry + 3]], '#0000002e') + (TOPS[b.top]?.(x, ry, b) || '');
  const lit = b.shop ? sides.map(s => poly(onWall(b, s, .08, .92, 5, h - 11), '#ffe9a0')).join('') : wins.filter((_, i) => (i * 7 + x) % 5 > 1).map(([, p]) => poly(p, '#ffdf85')).join('');
  return [body, lit];
}
const field = b => `<ellipse cx="${b.x}" cy="${b.y - 38}" rx="${b.hw}" ry="36" fill="#d3785a"/><ellipse cx="${b.x}" cy="${b.y - 38}" rx="${b.hw - 7}" ry="32" fill="none" stroke="#ffffff99" stroke-width="1.2"/>
  <ellipse cx="${b.x}" cy="${b.y - 38}" rx="${b.hw - 15}" ry="27" fill="#7fbf62"/><ellipse cx="${b.x}" cy="${b.y - 38}" rx="18" ry="9" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M${b.x} ${b.y - 65}v54" stroke="#fff" stroke-width="1.5"/>
  ${[-1, 1].map(s => `<path d="M${b.x + s * 78} ${b.y - 32}v-16h${s * 8}v16" fill="none" stroke="#fff" stroke-width="2.5"/>`).join('')}`;

const tree = ([x, y, s = 1]) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="3" cy="1" rx="13" ry="4" fill="#00000018"/><path d="M-2.5-12h5V1h-5z" fill="#8a6a4c"/><circle cy="-20" r="13" fill="#6aa565"/><circle cx="-4" cy="-24" r="8" fill="#8fc37b"/></g>`;
const bush = (x, y, c) => `<g fill="${c}"><circle cx="${x}" cy="${y}" r="4"/><circle cx="${x + 8}" cy="${y + 1}" r="4"/><circle cx="${x + 16}" cy="${y}" r="4"/></g>`;
const lamp = ([x, y]) => `<path d="M${x} ${y}v-24" stroke="#5a6070" stroke-width="2.5"/><circle cx="${x}" cy="${y - 26}" r="4.5" fill="#fff6d6"/>`;
const fountain = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="31" ry="17" fill="#cfc6b4"/><ellipse cx="${x}" cy="${y - 2}" rx="25" ry="13" fill="#86c3e8"/><path class="water" d="M${x} ${y - 4}v-18M${x} ${y - 20}q-11 0-13 14M${x} ${y - 20}q11 0 13 14" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
// 걸어 다니는 사람. dx·dy만큼 갔다가 돌아옴
const person = ([x, y, c, dx, dy, t], i) => `<g class="walker" style="--dx:${dx}px;--dy:${dy}px;animation-duration:${t}s;animation-delay:-${i * 5}s"><ellipse cx="${x}" cy="${y}" rx="6" ry="2.2" fill="#00000022"/><path d="M${x - 2} ${y - 7}v6.5M${x + 2} ${y - 7}v6.5" stroke="#2a2f3d" stroke-width="2.6"/><rect x="${x - 5}" y="${y - 18}" width="10" height="12" rx="3.5" fill="${c}"/><circle cx="${x}" cy="${y - 23}" r="5.2" fill="#efc9a4"/><path d="M${x - 5.2} ${y - 23}a5.2 5.2 0 0 1 10.4 0q-5-3-10.4 0z" fill="#4a352a"/></g>`;

// 학사일정 간판 (단과대 페이지 가운데 길). x: 가운데, y: 기둥 아래
const SIGN = { x: 195, y: 396, w: 92, h: 34 };
const signboard = ({ x, y, w, h }) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="5" fill="#00000020"/><path d="M${x - 32} ${y}v-24M${x + 32} ${y}v-24" stroke="#7a5a42" stroke-width="5"/>
  <rect x="${x - w / 2}" y="${y - 18 - h}" width="${w}" height="${h}" rx="5" fill="#2f5d4a" stroke="#9a7350" stroke-width="4"/><text x="${x}" y="${y - 12 - h / 2}" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">학사일정</text>`;
export const signStyle = `left:${(SIGN.x - SIGN.w / 2 - 4) / MAP_W * 100}%;width:${(SIGN.w + 8) / MAP_W * 100}%;top:${(SIGN.y - SIGN.h - 24 - MAP_Y) / MAP_H * 100}%;height:${(SIGN.h + 28) / MAP_H * 100}%`;

const PATH = '#efe6d6';
// 세로로 긴 화면에서만 보이는 아래쪽 나무
const BELOW = [[40, 724], [100, 740], [290, 740], [350, 724], [66, 782, 1.1], [324, 782, 1.1]];
// data.js의 PAGES와 같은 순서
const SCENES = [
  { // 캠퍼스
    paths: `<path d="M160 286h70v310h-70z" fill="${PATH}"/><path d="M0 306h390v22H0z" fill="${PATH}"/><path d="M60 428h270v18H60zM60 558h270v18H60z" fill="${PATH}"/>`,
    fountain: [195, 446], trees: [[116, 268, .9], [274, 268, .9], [12, 350], [378, 350], [148, 384], [242, 384], [12, 474], [378, 474], [148, 520], [242, 520], [24, 632, 1.1], [58, 652], [28, 680], [366, 632, 1.1], [332, 652], [362, 680], ...BELOW],
    lamps: [[154, 356], [236, 356], [154, 494], [236, 494]], bushes: [[128, 338, '#e58fb0'], [246, 338, '#e58fb0']],
    people: [[178, 360, '#3a6ee8', 0, 44, 15], [212, 540, '#d9634c', 0, -46, 16], [60, 322, '#7a58b8', 90, 0, 18], [330, 322, '#e6a840', -80, 0, 17], [150, 622, '#3f9a72', 90, 0, 12]],
  },
  { // 단과대
    paths: `<path d="M160 290h70v1200h-70z" fill="${PATH}"/><path d="M0 318h390v24H0z" fill="${PATH}"/><path d="M60 456h270v20H60zM60 608h270v20H60z" fill="${PATH}"/>`,
    sign: SIGN, fountain: [195, 470], trees: [[24, 300], [66, 288, .9], [104, 306], [288, 306], [326, 288, .9], [368, 300], [148, 398], [242, 398], [12, 492], [378, 492], [148, 548], [242, 548], [20, 664, 1.1], [66, 676], [112, 666, .9], [280, 666, .9], [326, 676], [372, 664, 1.1], ...BELOW],
    lamps: [[154, 372], [236, 372], [154, 520], [236, 520], [154, 660], [236, 660]], bushes: [[126, 352, '#e58fb0'], [248, 352, '#e58fb0']],
    people: [[178, 510, '#3a6ee8', 0, 50, 16], [212, 640, '#d9634c', 0, -90, 20], [70, 334, '#7a58b8', 90, 0, 18], [320, 334, '#3f9a72', -70, 0, 17], [184, 560, '#e6a840', 0, 80, 19]],
  },
];

// 한 페이지 그림 전체
export function mapSVG(page, ids) {
  const s = SCENES[page], list = ids.map(id => BUILDINGS[id]).sort((a, b) => a.y - b.y), made = list.map(b => b.h ? building(b) : [field(b), '']);
  // 뒤에 있는 것부터 그려야 앞의 것이 가림
  const things = [...list.map((b, i) => [b.h ? b.y - b.hw / 4 : b.y - 80, made[i][0]]), ...s.trees.map(t => [t[1], tree(t)]), ...s.lamps.map(l => [l[1], lamp(l)]), [s.fountain[1] + 10, fountain(...s.fountain)], ...(s.sign ? [[s.sign.y, signboard(s.sign)]] : [])].sort((a, b) => a[0] - b[0]);
  return `<svg class="map-svg" viewBox="0 ${MAP_Y} ${MAP_W} ${MAP_H}" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
    <g class="clouds" fill="#fff" opacity=".75" transform="translate(0 46)"><path d="M40 92a11 11 0 0 1 20-7 14 14 0 0 1 26 4 9 9 0 0 1 2 18H44a8 8 0 0 1-4-15z"/><path d="M296 128a9 9 0 0 1 17-5 11 11 0 0 1 21 4 7 7 0 0 1 1 14h-36a7 7 0 0 1-3-13z"/></g>
    <path d="M0 210Q60 128 140 180T290 160T390 196V260H0z" fill="#8fbf9a"/><path d="M0 226Q90 176 200 214T390 206V270H0z" fill="#a5cf97"/>
    <rect y="222" width="390" height="1300" fill="#bfdd9f"/>
    ${s.paths}${s.bushes.map(b => bush(...b)).join('')}${things.map(t => t[1]).join('')}${s.people.map(person).join('')}
    <rect class="shade" y="-400" width="390" height="1500"/><g class="lit">${made.map(m => m[1]).join('')}${s.lamps.map(([x, y]) => `<circle cx="${x}" cy="${y - 26}" r="13" fill="#ffe9a044"/><circle cx="${x}" cy="${y - 26}" r="4.5" fill="#fff3c0"/>`).join('')}</g></svg>`;
}
// 누르는 영역과 이름표 위치 (%)
export function spotStyle(id) {
  const b = BUILDINGS[id], top = b.h ? b.y - b.h - b.hw : b.y - 74, bottom = b.y + LABEL_GAP * 2;
  return { box: `left:${(b.x - b.hw) / MAP_W * 100}%;width:${b.hw * 2 / MAP_W * 100}%;top:${(top - MAP_Y) / MAP_H * 100}%;height:${(bottom - top) / MAP_H * 100}%`, pin: `top:${(b.y + LABEL_GAP - top) / (bottom - top) * 100}%` };
}
