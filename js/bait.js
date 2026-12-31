// 자유게시판에 사흘마다 올라오는 소문 글 (이스터에그 떡밥). 날짜로 계산해서 모두에게 똑같이 보임
const TIPS = [
  ['잔디밭 7번 밟으니까 뭐 있다는데?', '선배가 그러던데 진짜임? 팻말 무시하고 계속 밟아 본 사람 있음?'],
  ['편의점 앞에서 삼김을 다섯 번에 나눠 먹는 사람 봤는데', '한 입만 먹고 가방에 넣고, 한 입만 먹고 가방에 넣고… 왜 그러는 거야'],
  ['운동장 도는 사람 어지럽지도 않나', '열 바퀴째 도는 거 봤는데 표정이 뭔가 깨달은 표정이었음'],
  ['괴담에서 살아 나오면 이상한 걸 줍는다는 소문', '주머니에 처음 보는 물건이 들어 있었대. 박물관에서 좋아할 듯'],
  ['건물에 👁️ 떠 있는 거 나만 보임?', '들어갔더니 등골이 서늘했음. 근데 나오면서 돈 주웠다'],
  ['1-3반이 없다고?', '출석부는 있던데. 어디서 봤냐고? 그걸 모르겠어'],
];
const GAP = 3 * 864e5, START = Date.UTC(2026, 11, 27, 12);
export const isBait = p => String(p.id).startsWith('bait');
export function baitPosts(now = Date.now(), max = 4) {
  const n = Math.floor((now - START) / GAP), out = [];
  for (let i = n; i >= 0 && out.length < max; i--) { const [title, body] = TIPS[i % TIPS.length]; out.push({ id: `bait${i}`, title, body, anon: true, aid: `bait${i}`, author: '', likes: [], commentCount: 0, createdAt: START + i * GAP }); }
  return out;
}
