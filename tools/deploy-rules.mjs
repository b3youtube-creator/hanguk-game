// firestore.rules 를 Firebase에 적용 (GOOGLE_APPLICATION_CREDENTIALS 필요)
import { readFileSync } from 'node:fs';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getSecurityRules } from 'firebase-admin/security-rules';
initializeApp({ credential: applicationDefault(), projectId: 'hanguk-game' });
const r = await getSecurityRules().releaseFirestoreRulesetFromSource(readFileSync('firestore.rules', 'utf8'));
console.log('보안 규칙 적용됨:', r.name);
