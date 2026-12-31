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
};
export const ico = (id, cls = '') => `<svg class="ic-c ${cls}" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="${N}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[id]}</svg>`;
