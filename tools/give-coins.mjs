// 사용법: node tools/give-coins.mjs <코인 수>  모든 사용자에게 코인 지급 (GOOGLE_APPLICATION_CREDENTIALS 필요)
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
const n = parseInt(process.argv[2], 10);
if (!(n > 0 && n <= 100000)) { console.error('1~100000 사이 숫자를 넣어 주세요'); process.exit(1); }
initializeApp({ credential: applicationDefault(), projectId: 'hanguk-game' });
const db = getFirestore();
const snap = await db.collection('users').get();
for (const d of snap.docs) { await d.ref.update({ coins: FieldValue.increment(n) }); console.log(`${d.get('id') || d.id} +${n}`); }
console.log(`${snap.size}명에게 ${n}코인 지급`);
