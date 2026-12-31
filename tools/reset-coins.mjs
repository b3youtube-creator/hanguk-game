// 사용법: node tools/reset-coins.mjs <코인 수>  모든 사용자의 코인을 이 숫자로 맞춤 (GOOGLE_APPLICATION_CREDENTIALS 필요)
// 바꾸기 전 잔액은 backups/coins-<시각> 문서에 보관 (보안 규칙에 없어서 게임에서는 아무도 못 봄). 은행 내역에 '코인 리셋' 한 줄을 남김
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { START_COINS, COIN_SCALE } from '../js/study.js';
const n = Number(process.argv[2] || START_COINS);
if (!(Number.isInteger(n) && n >= 0 && n <= 100000 && n % COIN_SCALE === 0)) { console.error('0~100000 사이의 10 단위 숫자를 넣어 주세요'); process.exit(1); }
initializeApp({ credential: applicationDefault(), projectId: 'hanguk-game' });
const db = getFirestore(), snap = await db.collection('users').get(), t = Date.now();
const backup = db.doc(`backups/coins-${t}`);
await backup.create({ at: t, to: n, coins: Object.fromEntries(snap.docs.map(d => [d.id, d.get('coins') ?? 0])) });
if (Object.keys((await backup.get()).get('coins')).length !== snap.size) throw new Error('잔액 보관이 안 돼서 멈춤');
const month = new Date(t + 9 * 36e5).toISOString().slice(0, 7); // 한국 시간
let done = 0;
for (const { ref } of snap.docs) await db.runTransaction(async tx => {
  const d = await tx.get(ref); if (!d.exists) return;
  // 옛 규칙(v2가 없는) 기록은 다음 접속 때 코인이 10배가 되므로 미리 나눠 둠
  const v2 = d.get('v2'), had = (d.get('coins') || 0) * (v2 ? 1 : COIN_SCALE);
  tx.update(ref, { coins: v2 ? n : n / COIN_SCALE });
  if (had !== n) tx.set(db.doc(`bank/${ref.id}_${month}`), { log: FieldValue.arrayUnion({ t, n: n - had, w: '코인 리셋', b: n }) }, { merge: true });
}).then(() => done++);
const bad = (await db.collection('users').get()).docs.filter(d => d.get('coins') !== (d.get('v2') ? n : n / COIN_SCALE)).length;
console.log(`${done}명의 코인을 ${n}으로 맞춤. 지금 값이 다른 사람 ${bad}명 (그사이 코인을 벌거나 쓴 경우). 이전 잔액: ${backup.path}`);
