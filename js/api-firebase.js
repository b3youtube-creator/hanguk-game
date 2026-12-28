// Firebase 백엔드: 친구들 모두가 같은 데이터를 봄
const V = '13.5.0';
const base = `https://www.gstatic.com/firebasejs/${V}`;

export async function createFirebaseApi(config, emailDomain) {
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  const A = await import(`${base}/firebase-auth.js`);
  const F = await import(`${base}/firebase-firestore.js`);

  const app = initializeApp(config);
  const auth = A.getAuth(app);
  await A.setPersistence(auth, A.browserLocalPersistence); // 이 기기에서 로그인 유지
  const db = F.getFirestore(app);
  // 영문 소문자·숫자·_ 아이디는 예전 그대로, 그 밖(한글 닉네임 등)은 글자를 영문 코드(base32)로 바꿔 이메일 주소로 씀
  const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
  const b32 = str => { let bits = 0, v = 0, out = ''; for (const byte of new TextEncoder().encode(str)) { v = (v << 8) | byte; bits += 8; while (bits >= 5) { out += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) out += B32[(v << (5 - bits)) & 31]; return out; };
  const email = id => `${/^[a-z0-9_]+$/.test(id) ? id : 'n.' + b32(id)}@${emailDomain}`;
  const userRef = uid => F.doc(db, 'users', uid);
  const now = () => F.serverTimestamp();
  const anonRef = pid => F.doc(db, 'anonIds', `${pid}_${me.uid}`);
  const aidCache = new Map();
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), x => (x % 36).toString(36)).join('');
  const ms = t => (t && t.toMillis ? t.toMillis() : Date.now());

  const errMsg = e => {
    const c = e && e.code || '';
    if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return '아이디 또는 비밀번호가 맞지 않아요.';
    if (c.includes('email-already-in-use')) return '이미 있는 아이디예요.';
    if (c.includes('weak-password')) return '비밀번호는 6자 이상이어야 해요.';
    if (c.includes('too-many-requests')) return '시도가 너무 많아요. 잠시 후 다시 해 주세요.';
    if (c.includes('network')) return '인터넷 연결을 확인해 주세요.';
    return '문제가 생겼어요. 다시 시도해 주세요.';
  };
  const wrap = fn => async (...a) => { try { return await fn(...a); } catch (e) { console.error(e); throw new Error(e.userMessage || errMsg(e)); } };

  let me = null;
  const api = {
    mode: 'online',
    onAuth(cb) {
      return A.onAuthStateChanged(auth, u => {
        me = u ? { uid: u.uid, id: (u.email || '').split('@')[0] } : null;
        cb(me);
      });
    },
    register: wrap(async (id, pw) => {
      const cred = await A.createUserWithEmailAndPassword(auth, email(id), pw);
      await F.setDoc(userRef(cred.user.uid), {
        id, coins: 5000, v2: true, semDone: 0, grades: {}, inventory: {}, owned: [], title: '', courses: {}, createdAt: now(),
      });
    }),
    login: wrap(async (id, pw) => { await A.signInWithEmailAndPassword(auth, email(id), pw); }),
    logout: () => A.signOut(auth),

    async nameTaken(name, uid) {
      const s = await F.getDocs(F.query(F.collection(db, 'users'), F.where('name', '==', name), F.limit(2)));
      return s.docs.some(d => d.id !== uid);
    },
    onProfile(uid, cb) {
      return F.onSnapshot(userRef(uid), s => { if (s.exists()) cb({ uid, ...s.data() }); });
    },
    updateProfile: wrap(async (uid, patch) => { await F.updateDoc(userRef(uid), patch); }),
    // set: 그대로 저장, inc: 지금 값에 더하기 (한 번에 저장)
    act: wrap(async (uid, { set = {}, inc = {} }) => {
      const patch = { ...set };
      for (const [k, n] of Object.entries(inc)) patch[k] = F.increment(n);
      await F.updateDoc(userRef(uid), patch);
    }),
    // 지금 값을 보고 바꿀 내용을 정함 (fn이 null을 주면 아무것도 안 함)
    change: wrap(async (uid, fn) => F.runTransaction(db, async tx => {
      const s = await tx.get(userRef(uid)), patch = s.exists() ? fn(s.data()) : null;
      if (patch) tx.update(userRef(uid), patch);
      return !!patch;
    })),
    onReviews(cb) {
      const q = F.query(F.collection(db, 'reviews'), F.orderBy('createdAt', 'desc'), F.limit(100));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) }))), e => { console.error(e); cb([]); });
    },
    addReview: wrap(async ({ course, star, text, author }) => { await F.setDoc(F.doc(db, 'reviews', `${course}_${me.uid}`), { uid: me.uid, course, star, text, author, createdAt: now() }); }),
    deleteReview: wrap(async id => { await F.deleteDoc(F.doc(db, 'reviews', id)); }),
    getThesis: wrap(async uid => { const d = await F.getDoc(F.doc(db, 'theses', uid)); return d.exists() ? d.data() : { title: '', body: '' }; }),
    saveThesis: wrap(async ({ title, body }) => { await F.setDoc(F.doc(db, 'theses', me.uid), { uid: me.uid, title, body, at: now() }); }),
    addCoins: wrap(async (uid, n) => { await F.updateDoc(userRef(uid), { coins: F.increment(n) }); }),
    buyItem: wrap(async (uid, item) => {
      await F.runTransaction(db, async tx => {
        const s = await tx.get(userRef(uid));
        const d = s.data();
        if ((d.coins || 0) < item.price) { const e = new Error(); e.userMessage = '코인이 모자라요.'; throw e; }
        const patch = { coins: d.coins - item.price };
        if (item.type === 'consumable') {
          const key = item.same || item.id;
          patch[`inventory.${key}`] = ((d.inventory || {})[key] || 0) + 1;
        } else {
          if ((d.owned || []).includes(item.id)) { const e = new Error(); e.userMessage = '이미 가지고 있어요.'; throw e; }
          patch.owned = [...(d.owned || []), item.id];
        }
        tx.update(userRef(uid), patch);
      });
    }),
    useItem: wrap(async (uid, key) => {
      await F.runTransaction(db, async tx => {
        const d = (await tx.get(userRef(uid))).data();
        const n = (d.inventory || {})[key] || 0;
        if (n < 1) return;
        tx.update(userRef(uid), { [`inventory.${key}`]: n - 1 });
      });
    }),
    onRanking(cb) {
      const q = F.query(F.collection(db, 'users'), F.orderBy('coins', 'desc'), F.limit(10));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ uid: d.id, ...d.data() }))));
    },

    onNotices(cb) {
      const q = F.query(F.collection(db, 'notices'), F.orderBy('createdAt', 'desc'), F.limit(30));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) }))), e => { console.error(e); cb([]); });
    },
    addNotice: wrap(async ({ title, body }) => {
      await F.addDoc(F.collection(db, 'notices'), { uid: me.uid, title, body, createdAt: now() });
    }),
    deleteNotice: wrap(async id => { await F.deleteDoc(F.doc(db, 'notices', id)); }),
    onNotes(cb) {
      const q = F.query(F.collection(db, 'notes'), F.orderBy('createdAt', 'desc'), F.limit(60));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) }))), e => { console.error(e); cb([]); });
    },
    addNote: wrap(async ({ text, drawing, author, anon, color }) => {
      await F.addDoc(F.collection(db, 'notes'), { uid: me.uid, author, anon: !!anon, text: text || '', drawing: drawing || '', color: color || 0, createdAt: now() });
    }),
    deleteNote: wrap(async id => { await F.deleteDoc(F.doc(db, 'notes', id)); }),
    clearNotes: wrap(async () => {
      const s = await F.getDocs(F.collection(db, 'notes'));
      for (let i = 0; i < s.docs.length; i += 400) {
        const b = F.writeBatch(db);
        s.docs.slice(i, i + 400).forEach(d => b.delete(d.ref));
        await b.commit();
      }
      return s.size;
    }),
    // 들판: 지금 들어와 있는 사람 (25초마다 at 갱신, 나가면 지움)
    enterField: wrap(async () => { await F.setDoc(F.doc(db, 'field', me.uid), { uid: me.uid, at: now() }); }),
    // 채팅: 두 사람의 방 하나 (방 이름은 두 사람 uid를 차례대로 이어 붙인 것). 두 사람만 읽을 수 있음
    onChats(cb) {
      const uid = me.uid, q = F.query(F.collection(db, 'chats'), F.where('members', 'array-contains', uid));
      return F.onSnapshot(q, s => cb(s.docs.map(d => { const c = d.data(); return { id: d.id, ...c, at: ms(c.at), read: Object.fromEntries(Object.entries(c.read || {}).map(([k, v]) => [k, ms(v)])) }; })), e => { console.error(e); cb([]); });
    },
    onMessages(cid, cb) {
      const q = F.query(F.collection(db, 'chats', cid, 'msgs'), F.orderBy('at', 'desc'), F.limit(100));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data(), at: ms(d.data().at) })).reverse()), e => { console.error(e); cb([]); });
    },
    sendMessage: wrap(async (to, text) => {
      const members = [me.uid, to].sort(), chat = F.doc(db, 'chats', members.join('_')), b = F.writeBatch(db);
      b.set(chat, { members, last: text.slice(0, 60), lastBy: me.uid, at: now(), read: { [me.uid]: now() } }, { merge: true });
      b.set(F.doc(F.collection(chat, 'msgs')), { uid: me.uid, text, at: now() });
      await b.commit();
    }),
    readChat: wrap(async cid => { await F.updateDoc(F.doc(db, 'chats', cid), { [`read.${me.uid}`]: now() }); }),
    // 여럿이 함께 하는 것들(과팅·조별과제·대전·투표·공연·인증)의 문서 다루기
    onCol(col, { mine, eq } = {}, cb) {
      const w = [...(mine ? [F.where('members', 'array-contains', me.uid)] : []), ...Object.entries(eq || {}).map(([k, v]) => F.where(k, '==', v))];
      const q = F.query(F.collection(db, col), ...(w.length ? w : [F.orderBy('at', 'desc'), F.limit(60)]));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.at - a.at)), e => { console.error(e); cb([]); });
    },
    getOne: wrap(async (col, id) => { const d = await F.getDoc(F.doc(db, col, id)); return d.exists() ? { id, ...d.data() } : null; }),
    addOne: wrap(async (col, data, id = rid() + rid()) => { await F.setDoc(F.doc(db, col, id), data); return id; }),
    // 지금 값을 보고 바꿈. fn이 null을 주면 그대로 두고 false
    editOne: wrap(async (col, id, fn) => F.runTransaction(db, async tx => {
      const ref = F.doc(db, col, id), s = await tx.get(ref), patch = s.exists() ? fn(s.data()) : null;
      if (patch) tx.update(ref, patch);
      return !!patch;
    })),
    delOne: wrap(async (col, id) => { await F.deleteDoc(F.doc(db, col, id)); }),
    leaveField: async () => { try { await F.deleteDoc(F.doc(db, 'field', me.uid)); } catch (e) { console.warn(e); } },
    onField(cb) {
      return F.onSnapshot(F.collection(db, 'field'), s => cb(s.docs.map(d => ({ uid: d.id, at: d.data().at ? ms(d.data().at) : Date.now() }))), e => { console.error(e); cb([]); });
    },
    sendFieldChat: wrap(async ({ text, name }) => { await F.addDoc(F.collection(db, 'fieldChat'), { uid: me.uid, name, text, at: now() }); }),
    onFieldChat(cb) {
      const q = F.query(F.collection(db, 'fieldChat'), F.orderBy('at', 'desc'), F.limit(30));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data(), at: d.data().at ? ms(d.data().at) : Date.now() }))), e => { console.error(e); cb([]); });
    },
    onUsers(cb) {
      const q = F.query(F.collection(db, 'users'), F.orderBy('coins', 'desc'), F.limit(40));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ uid: d.id, ...d.data() }))));
    },
    onSettings(cb) {
      return F.onSnapshot(F.doc(db, 'settings', 'game'), s => cb(s.exists() ? s.data() : {}), e => { console.error(e); cb({}); });
    },
    setSettings: wrap(async patch => { await F.setDoc(F.doc(db, 'settings', 'game'), patch, { merge: true }); }),
    assignDorm: wrap(async (uid, dorm) => { await F.updateDoc(userRef(uid), { dorm: dorm || F.deleteField() }); }),
    onPosts(cb) {
      const q = F.query(F.collection(db, 'posts'), F.orderBy('createdAt', 'desc'), F.limit(100));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) }))));
    },
    // 익명 글·댓글: 글에는 작성자 대신 임의의 익명 번호(aid)만 남기고,
    // 누가 썼는지는 anonIds/{글id}_{uid} 에 따로 저장 (본인과 관리자만 볼 수 있음)
    addPost: wrap(async ({ title, body, anon, board = 'free', author, authorTitle }) => {
      const ref = F.doc(F.collection(db, 'posts')), b = F.writeBatch(db);
      const base = { title, body, board, likes: [], commentCount: 0, createdAt: now() };
      if (anon) {
        const aid = rid();
        b.set(ref, { ...base, anon: true, aid, author: '', authorTitle: '' });
        b.set(anonRef(ref.id), { uid: me.uid, pid: ref.id, aid, name: author });
        aidCache.set(ref.id, aid);
      } else b.set(ref, { ...base, uid: me.uid, author, authorTitle: authorTitle || '', anon: false });
      await b.commit();
    }),
    myAid: async pid => {
      if (aidCache.has(pid)) return aidCache.get(pid);
      try { const d = await F.getDoc(anonRef(pid)); const v = d.exists() ? d.data().aid : null; aidCache.set(pid, v); return v; } catch (e) { console.warn(e); return null; }
    },
    anonAuthors: async pid => { // 관리자용: 익명 번호 → 실제 작성자
      const s = await F.getDocs(F.query(F.collection(db, 'anonIds'), F.where('pid', '==', pid)));
      return new Map(s.docs.map(d => [d.data().aid, { uid: d.data().uid, name: d.data().name }]));
    },
    toggleLike: wrap(async (pid, liked) => {
      await F.updateDoc(F.doc(db, 'posts', pid), { likes: liked ? F.arrayRemove(me.uid) : F.arrayUnion(me.uid) });
    }),
    deletePost: wrap(async pid => { await F.deleteDoc(F.doc(db, 'posts', pid)); }),
    onComments(pid, cb) {
      const q = F.query(F.collection(db, 'posts', pid, 'comments'), F.orderBy('createdAt', 'asc'), F.limit(200));
      return F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) }))));
    },
    addComment: wrap(async (pid, { body, anon, author, authorTitle }) => {
      const b = F.writeBatch(db), ref = F.doc(F.collection(db, 'posts', pid, 'comments'));
      if (anon) {
        let aid = await api.myAid(pid);
        if (!aid) { aid = rid(); b.set(anonRef(pid), { uid: me.uid, pid, aid, name: author }); aidCache.set(pid, aid); }
        b.set(ref, { anon: true, aid, author: '', authorTitle: '', body, createdAt: now() });
      } else b.set(ref, { uid: me.uid, author, authorTitle: authorTitle || '', anon: false, body, createdAt: now() });
      b.update(F.doc(db, 'posts', pid), { commentCount: F.increment(1) });
      await b.commit();
    }),
  };
  return api;
}
