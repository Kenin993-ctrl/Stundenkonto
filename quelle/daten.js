// Anmeldung und eigene Datenbank (Firebase). Wird zu seite/daten.js gebündelt: npm install && npm run build
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, terminate, clearIndexedDbPersistence, connectFirestoreEmulator } from 'firebase/firestore';

const SYNC = 'stundenkonto-abgeglichen';
const $ = id => document.getElementById(id);
const cfg = window.KONFIG || {};
const after = (ms, f) => new Promise((ok, no) => setTimeout(() => f(ok, no), ms));

const TEXT = {
  'auth/network-request-failed': 'Keine Verbindung. Bist du online?',
  'auth/too-many-requests': 'Zu viele Versuche. Warte ein paar Minuten.',
  'auth/user-disabled': 'Dieses Konto ist gesperrt.',
};

function start() {
  const app = initializeApp(cfg, 'stundenkonto');
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (cfg.emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  }
  const col = c => collection(fs, 'stundenkonto', auth.currentUser.uid, c);

  // Ohne Internet merkt sich Firebase die Änderung und schickt sie später. Die Seite wartet darauf höchstens 3 Sekunden.
  const save = p => {
    let late = false;
    p.catch(e => { if (late) dispatchEvent(new CustomEvent('stundenkonto-fehler', { detail: e })); });
    return Promise.race([p, after(3000, ok => { late = true; ok(); })]);
  };
  const db = {
    collection: c => ({
      // Nach dem ersten vollständigen Abgleich genügt der gespeicherte Stand zum Anzeigen
      onSnapshot: (f, err) => onSnapshot(col(c), { includeMetadataChanges: true }, s =>
        f({ docs: s.docs, size: s.size, metadata: { fromCache: s.metadata.fromCache && !localStorage.getItem(SYNC) } }), err),
      doc: id => {
        const ref = id ? doc(col(c), id) : doc(col(c));
        return {
          set: d => save(setDoc(ref, d)),
          update: d => save(updateDoc(ref, d)),
          delete: () => save(deleteDoc(ref)),
        };
      },
    }),
  };

  async function logout() {
    localStorage.removeItem(SYNC);
    await signOut(auth);
    // Auch die Kopie auf diesem Gerät löschen
    try { await terminate(fs); await clearIndexedDbPersistence(fs); } catch {}
    location.reload();
  }

  const msg = t => { $('lmsg').textContent = t; };
  $('lf').onsubmit = async e => {
    e.preventDefault();
    $('lgo').disabled = true;
    msg('');
    try { await signInWithEmailAndPassword(auth, $('lmail').value.trim(), $('lpass').value); }
    catch (x) { msg(TEXT[x.code] || 'E-Mail oder Passwort stimmt nicht.'); }
    $('lgo').disabled = false;
  };
  $('lfg').onclick = async () => {
    const mail = $('lmail').value.trim();
    if (!mail) return msg('Trag oben zuerst deine E-Mail ein.');
    try { await sendPasswordResetEmail(auth, mail); msg('Wenn es das Konto gibt, kommt gleich eine E-Mail. Schau auch im Spam nach.'); }
    catch (x) { msg(TEXT[x.code] || 'Das hat nicht geklappt. Stimmt die E-Mail?'); }
  };

  return new Promise(ok => onAuthStateChanged(auth, u => {
    $('login').hidden = !!u;
    if (u) { $('lpass').value = ''; ok({ db, mail: u.email, logout }); }
  }));
}

let ready;
if (cfg.apiKey && cfg.projectId) ready = start();
else {
  ready = new Promise(() => {});
  $('login').hidden = false;
  $('lgo').disabled = $('lfg').disabled = true;
  $('lmsg').textContent = 'Die Website ist noch nicht mit der Datenbank verbunden.';
}

window.konto = {
  ready,
  synced: () => localStorage.setItem(SYNC, '1'),
};
