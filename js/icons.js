// 색이 있는 작은 아이콘 (남색 테두리로 통일). ico('이름') → svg 글자
const N = '#1f3a8a', Y = '#ffc93c', B = '#5b8def', L = '#cfdefb', W = '#fff', R = '#ff7d7d', G = '#5fc38a', O = '#c98a4b';
const p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`, c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, r = (x, y, w, h, q, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
const ICONS = {
  bolt: p('M18 3 7 18h8l-2 11 12-16h-8z', Y),
  coin: c(16, 16, 12, Y) + `<circle cx="16" cy="16" r="8" fill="#ffe08a" stroke="#d99a1c"/>`,
  trophy: p('M9 7H4c0 6 2 9 6 9M23 7h5c0 6-2 9-6 9') + p('M9 4h14v8c0 5-3 8-7 8s-7-3-7-8z', Y) + p('M16 20v4M10 28h12v-4H10z', B),
  medal: p('M9 3l5 11M23 3l-5 11', 'none', 'stroke-width="5"') + p('M9 3l5 11M23 3l-5 11', 'none', `stroke="${R}" stroke-width="2.4"`) + c(16, 20, 8.5, Y) + p('M16 15.5l1.4 3 3.2.4-2.4 2.2.7 3.2-2.9-1.6-2.9 1.6.7-3.2-2.4-2.2 3.2-.4z', W, 'stroke-width="1"'),
  cap: p('M8 15v7c4 4 12 4 16 0v-7', B) + p('M2 12 16 6l14 6-14 6z', '#2f55b8') + p('M27 13.5V22') + c(27, 23.5, 1.8, Y),
  book: p('M4 6c4-1.500 8-1 12 1.500V27c-4-2.500-8-3-12-1.500z', L) + p('M28 6c-4-1.500-8-1-12 1.500V27c4-2.500 8-3 12-1.500z', W) + p('M8 11l4 .6M8 16l4 .6M24 11l-4 .6M24 16l-4 .6'),
  people: c(21, 11, 4.5, L) + p('M14 27c0-6 3-9 7-9s8 3 8 9z', L) + c(11, 11, 5, W) + p('M3 27c0-6 3-9 8-9s8 3 8 9z', B),
  clover: p('M16 17c1 5 2 8 5 11') + ['M16 16c-3-1-8-2-8-6s6-5 8-1c2-4 8-3 8 1s-5 5-8 6z', 'M16 16c-3 1-8 1-9 5s5 6 8 2l1-7zM16 16c3 1 8 1 9 5s-5 6-8 2z'].map(d => p(d, G)).join(''),
  check: r(4, 6, 24, 22, 4, W) + p('M4 13V10a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v3z', B) + p('M10 3v5M22 3v5M11 20l4 4 7-7'),
  bag: p('M11 10V8a5 5 0 0 1 10 0v2') + r(5, 10, 22, 18, 5, B) + r(10, 17, 12, 7, 2, L) + p('M16 17v3'),
  proof: p('M7 3h13l6 6v20H7z', W) + p('M20 3v6h6M11 14h9M11 19h5') + c(22, 23, 5, Y) + p('M20 23l1.500 1.500 2.500-3'),
  tag: p('M4 5h11l14 13-11 11L4 16z', L) + c(10, 11, 2.2, W),
  pencil: p('M5 27l2-7L21 6l5 5-14 14z', Y) + p('M18 9l5 5'),
  person: c(16, 11, 6, L) + p('M4 29c1-7 6-10 12-10s11 3 12 10z', B),
  pad: p('M9 9h14c5 0 7 14 4 16s-5-4-7-4h-8c-2 0-4 6-7 4S4 9 9 9z', B) + p('M10 13v5M7.500 15.500h5', 'none', `stroke="${W}"`) + c(21, 14, 1.4, Y) + c(24, 17, 1.4, R),
  // 오락실 게임
  g2048: r(3, 3, 12, 12, 3, W) + r(17, 3, 12, 12, 3, L) + r(3, 17, 12, 12, 3, B) + r(17, 17, 12, 12, 3, Y) + `<g fill="${N}" stroke="none" font-size="8" font-weight="800" text-anchor="middle"><text x="9" y="12">2</text><text x="23" y="12">0</text><text x="9" y="26" fill="#fff">4</text><text x="23" y="26">8</text></g>`,
  gcard: `<g transform="rotate(-12 12 16)">${r(4, 6, 14, 20, 3, B)}${c(11, 16, 3, L)}</g><g transform="rotate(10 21 17)">${r(14, 7, 14, 20, 3, W)}${p('M21 13l1.300 2.700 3 .4-2.200 2 .6 3-2.700-1.400-2.700 1.400.6-3-2.200-2 3-.4z', Y, 'stroke-width="1"')}</g>`,
  gomok: r(3, 3, 26, 26, 4, '#f3d39c') + p('M10 3v26M16 3v26M22 3v26M3 10h26M3 16h26M3 22h26', 'none', `stroke="${O}" stroke-width="1"`) + c(10, 10, 3.2, '#26304f') + c(16, 16, 3.2, '#26304f') + c(22, 10, 3.2, W) + c(10, 22, 3.2, W),
  gcross: p('M3 21v-5l4-1 4-6h10l4 6 4 1v5z', R) + p('M12 11h3v4H9zM17 11h3l3 4h-6z', W) + c(9, 22, 3.4, L) + c(23, 22, 3.4, L),
  gmole: r(4, 4, 18, 11, 4, O) + p('M17 14l9 13', 'none', 'stroke-width="6"') + p('M17 14l9 13', 'none', 'stroke="#e6b27c" stroke-width="3"') + p('M9 4v11M18 4v11'),
  duel: p('M6 4l16 18M26 4 10 22', 'none', 'stroke-width="5.500"') + p('M6 4l16 18', 'none', `stroke="${L}" stroke-width="2.600"`) + p('M26 4 10 22', 'none', `stroke="${L}" stroke-width="2.600"`) + p('M17 25l8-8M15 25l-8-8') + p('M22 22l5 6M10 22l-5 6', 'none', `stroke-width="4"`),
  puzzle: p('M5 10h6c-2-6 7-6 5 0h7v6c6-2 6 7 0 5v7H5z', B) + p('M9 15h5', 'none', `stroke="${L}"`),
  // 발전과제 (id는 study.js의 ACHS와 같음)
  first: p('M12 7V6a4 4 0 0 1 8 0v1') + r(6, 7, 20, 22, 7, R) + r(10, 18, 12, 8, 2.5, Y) + p('M10 13h12M16 18v3'),
  ...Object.fromEntries([['sem1', G, 1], ['sem4', B, 2], ['sem8', Y, 4]].map(([id, f, n]) => [id, p('M7 4h18v24H9a3 3 0 0 1-3-3V6z', f) + p('M6 25a3 3 0 0 1 3-3h16') + c(16, 13, 5.5, W) + `<text x="16" y="16.300" font-size="9" font-weight="800" text-anchor="middle" fill="${N}" stroke="none">${n}</text>`])),
  aplus: r(5, 3, 22, 26, 3, W) + `<text x="14.500" y="18" font-size="14" font-weight="800" text-anchor="middle" fill="#e5484d" stroke="none">A</text>` + p('M22 7v6M19 10h6', 'none', 'stroke="#e5484d"') + p('M9 23h14'),
  work10: p('M22 3 14 15') + p('M10 13l9 6-4 10H4z', Y) + p('M10 21l-2 8M15 22l-2 7'),
  night: r(3, 12, 11, 17, 1.5, B) + r(14, 17, 15, 12, 1.5, L) + p('M6 16h2M10 16h1M6 21h2M10 21h1M18 21h2M24 21h2M18 25h2M24 25h2', 'none', `stroke="${Y}" stroke-width="2.4"`) + p('M25 3a6 6 0 1 0 4 9 5 5 0 0 1-4-9z', Y),
  quiz10: p('M11 23c-6-5-5-19 5-19s11 14 5 19z', Y) + p('M12 27h8M13.500 30h5M13 14l3 3 3-3M16 17v6'),
  eclass7: r(5, 6, 22, 15, 2.5, W) + r(8, 9, 16, 9, 1, B) + p('M2 25h28l-2 3H4z', L),
  club: p('M12 24V7l14-3v17', 'none', 'stroke-width="2.6"') + p('M12 11l14-3') + `<ellipse cx="8.500" cy="24" rx="4.500" ry="3.600" fill="${R}"/><ellipse cx="22.500" cy="21" rx="4.500" ry="3.600" fill="${B}"/>`,
  caps: p('M16 9V4') + c(16, 4, 1.6, Y) + r(6, 9, 20, 17, 5, L) + c(12, 16, 2, B) + c(20, 16, 2, B) + p('M12 21.500h8M3 15v5M29 15v5'),
  gym10: p('M9 16h14', 'none', 'stroke-width="4"') + r(5, 8, 5, 16, 2, B) + r(22, 8, 5, 16, 2, B) + p('M2 13v6M30 13v6', 'none', 'stroke-width="2.6"'),
  net20: c(21, 11, 4.5, Y) + p('M14 27c0-6 3-9 7-9s8 3 8 9z', Y) + c(11, 11, 5, W) + p('M3 27c0-6 3-9 8-9s8 3 8 9z', B),
  ghost5: p('M2 16c7-11 21-11 28 0-7 11-21 11-28 0z', W) + c(16, 16, 6, '#8d6fd1') + c(16, 16, 2.4, N) + p('M16 3v2M6 6l1.500 2M26 6l-1.500 2'),
  fund: p('M16 28C4 20 2 14 4 9c3-6 10-5 12 0 2-5 9-6 12 0 2 5 0 11-12 19z', R) + p('M16 13v9M12.500 17.500h7', 'none', `stroke="${W}" stroke-width="2.400"`),
  arcade: r(5, 21, 22, 8, 3, B) + p('M16 21V11', 'none', 'stroke-width="3.4"') + c(16, 8, 5, R) + c(22.5, 25, 1.4, Y),
  egg3: p('M16 3c6 0 10 9 10 15s-4 11-10 11S6 24 6 18 10 3 16 3z', W) + p('M6.500 16l4 3 4-3 4 3 4-3 3 2', 'none', `stroke="${B}"`) + c(12, 24, 1.3, Y) + c(20, 24, 1.3, R),
  intern: p('M12 9V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3') + r(4, 9, 24, 18, 4, O) + p('M4 17h24') + r(13.5, 15, 5, 4.5, 1, Y),
  date: r(3, 7, 26, 19, 3, W) + p('M4 9l12 9 12-9') + p('M16 24c-5-3-5-7-2.500-7 1.500 0 2.500 1.600 2.500 1.600s1-1.600 2.500-1.600c2.500 0 2.500 4-2.500 7z', R),
  vote: p('M11 15V4h10v11', W) + p('M13.500 9l2 2 3.500-4', 'none', 'stroke="#e5484d"') + p('M6 15h20l2 4v9H4v-9z', B) + p('M4 19h24M12 15h8', 'none', 'stroke-width="2.4"'),
  stage: r(11, 3, 10, 16, 5, L) + p('M11 11h10M7 14c0 12 18 12 18 0M16 23v6M11 29h10'),
  team: r(5, 6, 16, 22, 2, W) + p('M9 13h8M9 18h8M9 23h5') + p('M26 9v11a4 4 0 0 1-8 0V7a2.600 2.600 0 0 1 5.200 0v12', 'none', `stroke="${B}" stroke-width="2.200"`),
  mt: p('M16 5 3 27h26z', Y) + p('M16 5l-3-3M16 5l3-3M16 13l-6 14h12z') + p('M16 14l-5.500 13h11z', '#8a5a34'),
  proofbook: p('M7 4h18v24H9a3 3 0 0 1-3-3V6z', R) + p('M6 25a3 3 0 0 1 3-3h16') + p('M16 18c-5-3-5-8-2.500-8 1.500 0 2.500 1.800 2.500 1.800s1-1.800 2.500-1.800c2.500 0 2.500 5-2.500 8z', W),
  // 편의점 음식 (id는 data.js의 ITEMS와 같음)
  hint: p('M13 5c2-3 4-3 6 0l9 17c1 3 0 5-3 5H7c-3 0-4-2-3-5z', W) + p('M10.500 17h11v10h-11z', '#2c3a63') + c(16, 11, 1, L),
  double: r(9, 6, 14, 23, 3, B) + p('M11 6l1-3h8l1 3z', L) + p('M17.500 10 12 19h3.500l-1 6 6-9H17z', Y),
  time: p('M6 11h20l-3 17H9z', R) + p('M7.400 19l.8 4.500h15.600l.8-4.500z', W) + r(4, 8, 24, 4, 2, W) + p('M12 5c-1-1 1-2 0-3M17 5c-1-1 1-2 0-3'),
  lunch: r(3, 6, 26, 20, 4, '#3a4a78') + r(6, 9, 11, 14, 2, W) + c(11.5, 16, 2, R) + r(19, 9, 7, 6, 1.5, Y) + r(19, 17, 7, 6, 1.5, G),
  // 운동
  run: p('M3 21c5-1 7-6 8-11l5 1 1 4 10 4c2 1 3 3 2 6H4c-1 0-1-3-1-4z', B) + p('M3 21.500h26v4H4z', W) + p('M14 16l3-2M17 18l3-2'),
  rope: p('M7 13C2 32 30 32 25 13', 'none', `stroke-width="4"`) + p('M7 13C2 32 30 32 25 13', 'none', `stroke="${Y}" stroke-width="1.800"`) + r(4.5, 3, 5, 11, 2.5, R) + r(22.5, 3, 5, 11, 2.5, R),
};
// 다른 이름으로 같은 그림을 쓰는 것
Object.assign(ICONS, { schol: ICONS.medal, grad: ICONS.cap, duel3: ICONS.duel, squat: ICONS.gym10 });
// 그림이 있으면 그림, 없으면 원래 이모지
export const icoOr = (id, emoji) => ICONS[id] ? ico(id) : emoji;
export const ico = (id, cls = '') => `<svg class="ic-c ${cls}" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="${N}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[id]}</svg>`;
export const achIcon = a => icoOr(a.id === 'proof' ? 'proofbook' : a.id, a.icon);
