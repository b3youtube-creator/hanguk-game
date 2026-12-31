// 발전과제 창: 난이도별 탭과 가지로 이어진 칸
import { ACHS, achShown } from './study.js';
import { achIcon } from './icons.js';

// rows 한 줄이 가지 하나. 왼쪽에서 오른쪽으로 갈수록 뒤에 있는 과제 (순서대로 깰 필요는 없음)
const LEVELS = [
  { id: 'easy', name: '쉬움', icon: '🌱',
    rows: [['first', 'sem1', 'schol'], ['night', 'arcade', 'stage'], ['team', 'mt'], ['date', 'vote']] },
  { id: 'normal', name: '보통', icon: '⭐',
    rows: [['sem4', 'quiz10', 'eclass7'], ['work10', 'intern', 'caps'], ['club', 'gym10'], ['proof', 'egg3']] },
  { id: 'hard', name: '어려움', icon: '🔥',
    rows: [['sem8', 'grad'], ['aplus'], ['net20', 'duel3'], ['ghost5', 'fund']] },
];
const byId = id => ACHS.find(a => a.id === id);
// 새로 만든 과제를 위 표에 안 넣어도 빠지지 않게 '보통'에 붙임
const placed = new Set(LEVELS.flatMap(l => l.rows.flat())), rest = ACHS.filter(a => !placed.has(a.id)).map(a => a.id);
while (rest.length) LEVELS[1].rows.push(rest.splice(0, 3));
LEVELS.forEach(l => { l.rows = l.rows.map(r => r.map(byId).filter(Boolean)).filter(r => r.length); });

const rowsFor = (l, p) => l.rows.map(r => r.filter(a => achShown(a, p))).filter(r => r.length);
const count = (l, p) => { const all = rowsFor(l, p).flat(); return [all.filter(a => p.ach?.[a.id]).length, all.length]; };

// 내 정보에 보이는 요약: 난이도마다 한 줄
export const advanceSummary = p => `<div class="adv-sum">${LEVELS.map(l => {
  const [n, all] = count(l, p);
  return `<button data-adv="${l.id}"><span>${l.icon}</span><b>${l.name}</b><i class="bar"><i style="width:${n / all * 100}%"></i></i><small>${n}/${all}</small></button>`;
}).join('')}</div>`;

const ROW = 92, MID = 28, X = c => 12.5 + c * 25; // 줄 높이, 칸 가운데 높이(px), 칸 가운데 위치(%)
export function openAdvance(ctx, id = 'easy') {
  const l = LEVELS.find(x => x.id === id), p = ctx.profile(), done = a => p.ach?.[a.id], [n, all] = count(l, p), rows = rowsFor(l, p);
  const h = rows.length * ROW, rootY = h / 2 - ROW / 2 + MID, y = r => r * ROW + MID;
  const line = (x1, y1, x2, y2, on) => `<line x1="${x1}%" y1="${y1}" x2="${x2}%" y2="${y2}"${on ? ' class="on"' : ''}/>`;
  // 달성한 칸으로 가는 선은 위에 겹쳐 그려야 해서 뒤로 보냄
  const lines = rows.flatMap((r, i) => r.flatMap((a, c) => {
    const on = !!done(a);
    return c ? [[on, line(X(c), y(i), X(c + 1), y(i), on)]]
      : [[on, line(X(0), rootY, 25, rootY, on) + line(25, rootY, 25, y(i), on) + line(25, y(i), X(1), y(i), on)]];
  })).sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
  const b = ctx.sheet(`<h2>발전과제</h2>
    <div class="adv-tabs" role="tablist">${LEVELS.map(x => `<button role="tab" aria-selected="${x === l}" data-lv="${x.id}">${x.icon} ${x.name}</button>`).join('')}</div>
    <div class="adv"><div class="adv-tree" style="height:${h}px"><svg aria-hidden="true">${lines}</svg>
      <div class="adv-node root" style="left:${X(0)}%;top:${rootY - MID}px"><span>${l.icon}</span><b>${n}/${all}</b></div>
      ${rows.map((r, i) => r.map((a, c) => `<button class="adv-node${done(a) ? ' on' : ''}" data-id="${a.id}" aria-label="${a.name}, ${done(a) ? '달성' : '미달성'}" style="left:${X(c + 1)}%;top:${i * ROW}px"><span>${achIcon(a)}</span><b>${a.name}</b></button>`).join('')).join('')}
    </div></div>
    <div class="adv-info" aria-live="polite"></div>`);
  const pick = a => {
    b.querySelectorAll('[data-id]').forEach(el => el.classList.toggle('sel', el.dataset.id === a.id));
    const t = done(a), d = new Date(t);
    b.querySelector('.adv-info').innerHTML = `<span>${achIcon(a)}</span><div><b>${a.name}</b><p>${a.how}</p><small class="${t ? 'on' : ''}">${t ? `${d.getMonth() + 1}월 ${d.getDate()}일 달성` : '500 코인'}</small></div>`;
  };
  const list = rows.flat();
  pick(list.find(a => !done(a)) || list[0]);
  b.querySelectorAll('[data-lv]').forEach(el => el.onclick = () => openAdvance(ctx, el.dataset.lv));
  b.querySelectorAll('[data-id]').forEach(el => el.onclick = () => pick(byId(el.dataset.id)));
}
