// 사용법: node tools/set-admin.mjs <게임 아이디>  (GOOGLE_APPLICATION_CREDENTIALS 필요)
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
const id = process.argv[2];
if (!id) { console.error('아이디를 넣어 주세요'); process.exit(1); }
initializeApp({ credential: applicationDefault(), projectId: 'hanguk-game' });
const db = getFirestore();
const snap = await db.collection('users').where('id', '==', id).get();
if (snap.empty) { console.error(`'${id}' 사용자를 찾지 못했어요`); process.exit(1); }
for (const d of snap.docs) { await d.ref.update({ role: 'admin' }); console.log(`${id} (${d.id}) → 관리자`); }
