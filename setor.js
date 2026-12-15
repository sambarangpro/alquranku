/* Setor hafalan dengan deteksi salah (v76, uji coba: hanya terbuka di mode pengembang, lihat devOn di app.js).
   Bagian Tahfidz disembunyikan semua; pengenal suara bawaan peramban (Web Speech API, bahasa Arab)
   mendengarkan bacaan dan tiap kata yang terdengar dicocokkan dengan kata ayat berikutnya. Pencocokan
   tanpa harakat dan tanpa alif/hamzah (penulisan rasm Utsmani berbeda dengan tulisan biasa), jadi yang
   terdeteksi hanya kata yang BERBEDA atau TERLEWAT; harakat, panjang-pendek, dan tajwid tidak dinilai.
   Hanya riwayat Hafs (pengenal suara mengikuti bacaan Hafs). Di Chrome suara diproses server Google, di
   Safari oleh Apple; aplikasi ini tidak menyimpan rekamannya. Hasilnya menjadi tanda kata salah di
   tahap penilaian Tahfidz (tfPhase('cek')), jadi jadwal murajaah tetap memakai alur yang sama. */
const SR_API = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;
const SR_LOOK = 4; // berapa kata ke depan yang boleh dicari bila ada kata yang terlewat
const SR_MAX = 15 * 60e3;
const SR_ST = { HID: 0, OK: 1, BEDA: 2, MISS: 3, FIX: 4 };
// Huruf muqatta'ah dibaca nama hurufnya (alif lam mim), tidak bisa dicocokkan dengan tulisannya.
const SR_MUQ = new Set(['2:1', '3:1', '7:1', '10:1', '11:1', '12:1', '13:1', '14:1', '15:1', '19:1', '20:1', '26:1', '27:1', '28:1',
  '29:1', '30:1', '31:1', '32:1', '36:1', '38:1', '40:1', '41:1', '42:1', '42:2', '43:1', '44:1', '45:1', '46:1', '50:1', '68:1']);
let SR = null;

// Bentuk dasar kata untuk dicocokkan: tanpa harakat & tanda waqaf, tanpa alif/hamzah, ta marbutah = ha.
function srNorm(t) {
  return String(t || '')
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]/g, '')
    .replace(/[ٱأإآاٲٳٵء]/g, '')
    .replace(/ؤ/g, 'و').replace(/[ئىیۍ]/g, 'ي').replace(/ة/g, 'ه').replace(/ک/g, 'ك')
    .replace(/[^ء-ي]/g, '');
}
function srLev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
// Selisih berbobot: beda ejaan rasm Utsmani vs tulisan biasa dianggap ringan (و/ي yang ditambah/dibuang,
// ة/ت, ص/س seperti يَبْصُۜطُ); huruf lain yang berganti, hilang, atau bertambah dianggap berat.
const SR_SOFT = new Set(['و', 'ي']);
const SR_SOFT_SUB = new Set(['ته', 'هت', 'صس', 'سص', 'وي', 'يو']);
function srCost(a, b) {
  const m = a.length, n = b.length;
  const id = (c) => (SR_SOFT.has(c) ? 0.25 : 1);
  let prev = [0];
  for (let j = 1; j <= n; j++) prev[j] = prev[j - 1] + id(b[j - 1]);
  for (let i = 1; i <= m; i++) {
    const cur = [prev[0] + id(a[i - 1])];
    for (let j = 1; j <= n; j++) {
      const x = a[i - 1], y = b[j - 1];
      const sub = x === y ? 0 : SR_SOFT_SUB.has(x + y) ? 0.25 : 1;
      cur[j] = Math.min(prev[j] + id(x), cur[j - 1] + id(y), prev[j - 1] + sub);
    }
    prev = cur;
  }
  return prev[n];
}
// Dianggap sama: kata pendek harus persis; selebihnya hanya boleh beda ejaan ringan (kata panjang boleh
// satu beda berat, karena pengenal suara kadang meleset satu huruf).
function srMatch(a, b) {
  if (!a || !b) return false;
  const L = Math.max(a.length, b.length);
  return srCost(a, b) <= (L <= 2 ? 0 : L < 8 ? 0.5 : 1.5);
}
const srSim = (a, b) => (a && b ? 1 - srLev(a, b) / Math.max(a.length, b.length) : 0);
// Ta'awudz & basmalah sebelum mulai tidak dihitung salah.
const SR_PRE = new Set('أعوذ بالله من الشيطان الرجيم بسم الله الرحمن الرحيم'.split(' ').map(srNorm));

const srShow = () => devOn();
function srCanStart() {
  if (gmInner() !== 'hafs') { toast('Setor otomatis baru untuk riwayat Hafs. Ganti riwayat di Pengaturan bila ingin mencoba.', 4500); return false; }
  if (!SR_API()) { toast('Peramban ini belum punya pengenal suara. Coba Chrome (Android/komputer) atau Safari (iPhone/iPad).', 5000); return false; }
  return true;
}

function srStart() {
  const S = tfS;
  if (!S || S.phase === 'setor' || !srCanStart()) return;
  if (MR.on && MR.playing) mrToggle(false); // suara murottal ikut terdengar oleh pengenal suara
  const E = S.words.map((w) => srNorm(w.dataset.t || w.textContent));
  const lenient = S.words.map((w, i) => !E[i] || (w.dataset.w === '0' && SR_MUQ.has(w.dataset.k)));
  SR = {
    on: true, paused: false, rec: null, t0: Date.now(), E, lenient, pos: 0, tent: 0,
    st: E.map(() => SR_ST.HID), heard: E.map(() => ''), noise: [], lastFinal: '', said: '', fails: 0, timer: 0,
  };
  srSkipLenient();
  S.phase = 'setor';
  S.panel = null;
  tfApply();
  tfBar();
  window.scrollTo(0, 0);
  srListen();
  SR.timer = setInterval(() => {
    const t = $('#sr-time');
    const ms = Date.now() - SR.t0;
    if (t) t.textContent = tfTime(ms);
    if (ms >= SR_MAX) srFinish();
  }, 500);
  if (navigator.wakeLock && !tfWake) navigator.wakeLock.request('screen').then((w) => { tfWake = w; }).catch(() => {});
}

// Satu sesi pengenal suara. Chrome/Safari menghentikan sesi sendiri sesudah diam atau ~1 menit, jadi
// dimulai ulang selama setoran masih berjalan.
function srListen() {
  if (!SR || !SR.on || SR.paused) return;
  const API = SR_API();
  let rec;
  try { rec = new API(); } catch (e) { toast('Pengenal suara tidak bisa dimulai.'); srCancel(); return; }
  rec.lang = 'ar-SA';
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  SR.rec = rec;
  SR.lastFinal = '';
  rec.onresult = (e) => {
    if (!SR || SR.rec !== rec) return;
    SR.fails = 0;
    const interim = [];
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) srFinal(res); else interim.push(res[0] ? res[0].transcript : '');
    }
    srTent(interim.join(' '));
    srRender();
  };
  rec.onerror = (e) => {
    if (!SR || SR.rec !== rec) return;
    const er = e && e.error;
    if (er === 'no-speech' || er === 'aborted') return;
    if (er === 'not-allowed' || er === 'service-not-allowed') { toast('Izin mikrofon / pengenal suara belum diberikan untuk situs ini. Izinkan di pengaturan peramban, lalu coba lagi.', 6000); srCancel(); return; }
    if (er === 'audio-capture') { toast('Mikrofon tidak ditemukan atau sedang dipakai aplikasi lain.', 5000); srCancel(); return; }
    if (er === 'network') { toast('Pengenal suara perlu koneksi internet.', 4500); }
    if (er === 'language-not-supported') { toast('Pengenal suara di perangkat ini belum mendukung bahasa Arab.', 5000); srCancel(); return; }
    SR.fails++;
  };
  rec.onend = () => {
    if (!SR || SR.rec !== rec) return;
    SR.rec = null;
    srTent('');
    srRender();
    if (!SR.on || SR.paused) return;
    if (SR.fails >= 5) { toast('Pengenal suara berhenti berulang kali. Setoran dijeda.', 4500); srPause(true); return; }
    if (document.visibilityState !== 'visible') return; // dilanjutkan saat halaman tampil lagi
    setTimeout(srListen, 250);
  };
  try { rec.start(); } catch (e) { SR.rec = null; setTimeout(srListen, 600); }
  srStatus();
}

// Hasil final: pilih alternatif yang paling cocok dengan lanjutan ayat, lalu cocokkan kata demi kata.
function srFinal(res) {
  let best = null;
  for (let j = 0; j < res.length; j++) {
    const txt = String(res[j].transcript || '').trim();
    if (!txt) continue;
    // Chrome Android kadang mengulang seluruh teks sejak awal sesi di hasil berikutnya.
    const t = SR.lastFinal && txt.startsWith(SR.lastFinal) ? txt.slice(SR.lastFinal.length) : txt;
    const words = srWords(t);
    const score = srGreedy(words, SR.pos);
    if (!best || score > best.score) best = { txt, words, score };
  }
  if (!best) return;
  SR.lastFinal = best.txt;
  SR.said = best.txt;
  srFeed(best.words);
}
const srWords = (t) => String(t || '').split(/\s+/).map((o) => ({ o, n: srNorm(o) })).filter((x) => x.n);
// Berapa kata yang langsung cocok berurutan mulai dari posisi p (tanpa mengubah keadaan).
function srGreedy(R, p) {
  const E = SR.E;
  let i = 0;
  let n = 0;
  while (i < R.length && p < E.length) {
    const m = srAt(R, i, p);
    if (!m) break;
    i += m.used;
    p += m.span;
    n += m.span;
  }
  return n;
}
// Cocokkan kata terdengar R[i] dengan kata ayat ke-p: satu lawan satu, dua kata terdengar lawan satu
// kata ayat (يَٰقَوْمِ ↔ يا قوم), atau satu lawan dua.
function srAt(R, i, p) {
  const E = SR.E;
  const r = R[i].n;
  if (srMatch(r, E[p])) return { used: 1, span: 1 };
  if (R[i + 1] && srMatch(r + R[i + 1].n, E[p])) return { used: 2, span: 1 };
  if (p + 1 < E.length && srMatch(r, E[p] + E[p + 1])) return { used: 1, span: 2 };
  return null;
}
function srTent(t) {
  SR.tent = SR.paused ? 0 : srGreedy(srWords(t), SR.pos);
  if (t) SR.said = t;
}
function srFeed(R) {
  let i = 0;
  while (i < R.length) i += srStep(R, i);
  srSkipLenient();
}
function srSkipLenient() {
  while (SR.pos < SR.E.length && SR.lenient[SR.pos] && SR.st[SR.pos] === SR_ST.HID) SR.st[SR.pos++] = SR_ST.OK;
}
function srStep(R, i) {
  const E = SR.E;
  const N = E.length;
  const r = R[i].n;
  if (SR.pos >= N) return 1;
  const take = (m, j) => {
    for (let x = SR.pos; x < j; x++) {
      if (SR.st[x] !== SR_ST.HID) continue;
      // Kata yang dilompati: huruf muqatta'ah & kata sangat pendek (sering tak tertangkap pengenal suara)
      // tidak dihitung salah; selebihnya ditandai terlewat.
      SR.st[x] = SR.lenient[x] || E[x].length <= 2 ? SR_ST.OK : SR_ST.MISS;
    }
    for (let x = j; x < j + m.span; x++) SR.st[x] = SR_ST.OK;
    SR.pos = j + m.span;
    SR.noise = [];
    return m.used;
  };
  const m0 = srAt(R, i, SR.pos);
  if (m0) return take(m0, SR.pos);
  // Mengulang kata yang tadi salah lalu benar → dibetulkan.
  const b = SR.pos - 1;
  if (b >= 0 && SR.st[b] === SR_ST.BEDA && srMatch(r, E[b])) { SR.st[b] = SR_ST.FIX; SR.noise = []; return 1; }
  // Ada kata yang terlewat: cari beberapa kata ke depan. Kata pendek (sering muncul di mana-mana) baru
  // dipercaya bila kata terdengar berikutnya juga cocok dengan lanjutannya.
  for (let k = 1; k < SR_LOOK && SR.pos + k < N; k++) {
    const j = SR.pos + k;
    const m = srAt(R, i, j);
    if (!m) continue;
    if (r.length < 3 && !(R[i + m.used] && j + m.span < N && srAt(R, i + m.used, j + m.span))) continue;
    return take(m, j);
  }
  // Mengulang kata sebelumnya (memperbaiki bacaan / pengenal suara mengulang): diabaikan.
  for (let x = Math.max(0, SR.pos - 3); x < SR.pos; x++) if (srMatch(r, E[x])) return 1;
  if (SR.pos === 0 && SR_PRE.has(r)) return 1;
  SR.noise.push(R[i].o);
  if (srSim(r, E[SR.pos]) >= 0.34 || SR.noise.length >= 2) {
    SR.st[SR.pos] = SR_ST.BEDA;
    SR.heard[SR.pos] = SR.noise.join(' ');
    SR.pos++;
    SR.noise = [];
  }
  return 1;
}

const SR_CLS = ['sr-hid', 'sr-ok', 'sr-tent', 'sr-beda', 'sr-miss', 'sr-fix', 'sr-cur', 'sr-new'];
function srRender() {
  const S = tfS;
  if (!S || !SR || S.phase !== 'setor') return;
  let cur = null;
  S.words.forEach((w, i) => {
    const st = SR.st[i];
    const tent = st === SR_ST.HID && i >= SR.pos && i < SR.pos + SR.tent;
    const was = w.classList.contains('sr-ok') || w.classList.contains('sr-tent');
    w.classList.toggle('sr-hid', st === SR_ST.HID && !tent);
    w.classList.toggle('sr-tent', tent);
    w.classList.toggle('sr-ok', st === SR_ST.OK);
    w.classList.toggle('sr-beda', st === SR_ST.BEDA);
    w.classList.toggle('sr-miss', st === SR_ST.MISS);
    w.classList.toggle('sr-fix', st === SR_ST.FIX);
    if (st === SR_ST.OK && !was) { w.classList.add('sr-new'); setTimeout(() => w.classList.remove('sr-new'), 700); }
    const isCur = i === SR.pos + SR.tent && SR.pos + SR.tent < S.words.length;
    w.classList.toggle('sr-cur', isCur);
    if (isCur) cur = w;
  });
  if (cur) srFollow(cur);
  srStatus();
}
// Kata berikutnya dijaga tetap terlihat di atas panel bawah.
function srFollow(w) {
  const r = w.getBoundingClientRect();
  const bar = $('#tf-bar');
  const bottom = innerHeight - (bar ? bar.offsetHeight : 0) - 24;
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  if (r.bottom > bottom) window.scrollBy({ top: r.bottom - bottom + r.height * 2, behavior: smooth });
  else if (r.top < 70) window.scrollBy({ top: r.top - 90, behavior: smooth });
}
function srCount() {
  const c = { ok: 0, salah: 0, fix: 0 };
  if (!SR) return c;
  SR.st.forEach((s) => { if (s === SR_ST.OK) c.ok++; else if (s === SR_ST.BEDA || s === SR_ST.MISS) c.salah++; else if (s === SR_ST.FIX) c.fix++; });
  return c;
}
function srStatus() {
  const el = $('#sr-stat');
  if (!el || !SR) return;
  const c = srCount();
  const left = SR.E.length - SR.pos;
  el.innerHTML = `<span>Benar <b>${c.ok}</b></span><span class="sr-bad">Salah <b>${c.salah}</b></span>${c.fix ? `<span>Dibetulkan <b>${c.fix}</b></span>` : ''}<span>${left ? `${left} kata lagi` : 'Sampai akhir'}</span>`;
  const st = $('#sr-on');
  if (st) {
    const listening = !!SR.rec && !SR.paused;
    st.classList.toggle('off', !listening);
    $('#sr-lbl').textContent = SR.paused ? 'Dijeda' : listening ? 'Mendengarkan' : 'Menyambung…';
  }
  const said = $('#sr-said');
  if (said) said.textContent = SR.said || '…';
  if (!left && SR.on && !SR.doneT) SR.doneT = setTimeout(() => { if (SR && SR.on && SR.pos >= SR.E.length) srFinish(); }, 1200);
}

function srBarHTML() {
  return `
    ${tfS.panel != null ? srCardHTML(tfS.panel) : ''}
    <div class="sr-head"><span class="sr-on" id="sr-on"><span class="sr-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span id="sr-lbl">Mendengarkan</span></span><b id="sr-time">${tfTime(Date.now() - SR.t0)}</b></div>
    <div class="sr-stat" id="sr-stat"></div>
    <p class="tf-tip">Bacalah dari hafalan. Kata muncul saat terdengar; kata yang berbeda atau terlewat ditandai merah. Ketuk kata merah untuk melihat rinciannya.</p>
    <p class="sr-said" title="Yang tertangkap pengenal suara (mode pengembang)">Terdengar: <span id="sr-said" lang="ar" dir="rtl">…</span></p>
    <div class="tf-acts">
      <button type="button" class="btn" data-act="sr-cancel">Batal</button>
      <button type="button" class="btn" data-act="sr-pause">${icon(SR.paused ? 'play' : 'pause')} ${SR.paused ? 'Lanjut' : 'Jeda'}</button>
      <button type="button" class="btn primary" data-act="sr-stop">${icon('check')} Selesai</button>
    </div>`;
}

// Kartu rincian kata (kata ke-i): kata yang benar, apa yang terdengar, dan tombol dengar ayat.
function srCardHTML(i) {
  const S = tfS;
  const w = S.words[i];
  if (!w) return '';
  const [s, a] = (w.dataset.k || '').split(':').map(Number);
  const kind = SR && S.phase === 'setor' ? ['', '', 'beda', 'miss', 'fix'][SR.st[i]] : w.dataset.sr;
  const heard = SR && S.phase === 'setor' ? SR.heard[i] : w.dataset.heard;
  const why = kind === 'beda' ? `<span class="sr-tag">Kata berbeda</span>${heard ? ` Terdengar: <span lang="ar" dir="rtl">${esc(heard)}</span>` : ''}`
    : kind === 'miss' ? '<span class="sr-tag">Terlewat</span> Kata ini tidak terdengar.'
    : kind === 'fix' ? `<span class="sr-tag fix">Dibetulkan</span> Sempat salah lalu dibaca ulang dengan benar.${heard ? ` Tadinya: <span lang="ar" dir="rtl">${esc(heard)}</span>` : ''}`
    : '';
  return `
    <div class="sr-card" role="group" aria-label="Rincian kata">
      <div class="sr-card-h"><b>${esc(tfName(s))} ${a}</b><small>Kata ke-${+w.dataset.w + 1}</small>
        <button type="button" class="icon-btn" data-act="sr-close" aria-label="Tutup">${icon('close')}</button></div>
      <div class="sr-card-w kf-hafs" lang="ar" dir="rtl">${esc(w.dataset.t || w.textContent)}</div>
      ${why ? `<p class="sr-card-why">${why}</p>` : ''}
      ${w.classList.contains('was-err') ? '<p class="sr-card-why">Kata ini juga ditandai salah di setoran sebelumnya.</p>' : ''}
      <div class="tf-acts sm">
        <button type="button" class="btn sm" data-act="sr-play" data-s="${s}" data-a="${a}">${icon('headphones')} Dengar ayat ${a}</button>
        ${S.phase === 'cek' && w.classList.contains('err') ? `<button type="button" class="btn sm" data-act="sr-unmark" data-i="${i}">${icon('undo')} Hapus tanda</button>` : ''}
      </div>
    </div>`;
}
let srAudio = null;
function srPlay(s, a) {
  const P = state.settings;
  let q = QARI[P.mrHafs];
  if (!q || q.kind !== 'ayat' || q.riw !== 'hafs') q = QARI.husary;
  if (!srAudio) srAudio = new Audio();
  if (srAudio.dataset.k === `${s}:${a}` && !srAudio.paused) { srAudio.pause(); return; }
  srAudio.dataset.k = `${s}:${a}`;
  srAudio.src = mrAyahURL(q, s, a);
  srAudio.play().catch(() => toast('Bacaan ayat belum bisa diputar. Periksa koneksi internet.'));
}
function srStopAudio() { if (srAudio) { srAudio.pause(); srAudio.removeAttribute('src'); delete srAudio.dataset.k; } }

// Ketuk kata saat setoran: kata merah/dibetulkan → kartu rincian (pengenal suara dijeda selama kartu terbuka
// supaya bacaan ayat yang diputar tidak ikut terdengar).
function srTap(w) {
  const S = tfS;
  const i = +w.dataset.i;
  if (S.phase === 'setor') {
    const st = SR.st[i];
    if (st !== SR_ST.BEDA && st !== SR_ST.MISS && st !== SR_ST.FIX) return true;
    srPanel(i);
    return true;
  }
  if (S.phase === 'cek' && w.dataset.sr) { srPanel(i); return true; }
  return false;
}
function srPanel(i) {
  const S = tfS;
  if (!S) return;
  S.panel = i;
  if (S.phase === 'setor' && SR && !SR.paused) { SR.autoPaused = true; srPause(true, true); }
  tfBar();
}
function srClosePanel() {
  const S = tfS;
  if (!S) return;
  S.panel = null;
  srStopAudio();
  if (S.phase === 'setor' && SR && SR.autoPaused) { SR.autoPaused = false; srPause(false, true); }
  tfBar();
}
function srPause(on, quiet) {
  if (!SR || !SR.on) return;
  SR.paused = on;
  if (on) { const r = SR.rec; SR.rec = null; if (r) try { r.abort(); } catch (e) { /* abaikan */ } SR.tent = 0; srRender(); }
  else srListen();
  if (!quiet) tfBar(); else srStatus();
}
function srHalt() {
  if (!SR) return;
  SR.on = false;
  clearInterval(SR.timer);
  clearTimeout(SR.doneT);
  const r = SR.rec;
  SR.rec = null;
  if (r) try { r.abort(); } catch (e) { /* abaikan */ }
  if (tfWake) { tfWake.release().catch(() => {}); tfWake = null; }
}
function srCancel() {
  srHalt();
  SR = null;
  srStopAudio();
  if (tfS && tfS.phase === 'setor') { tfS.panel = null; tfPhase('hafal'); }
}
// Selesai: kata berbeda/terlewat menjadi tanda salah di tahap penilaian Tahfidz.
function srFinish() {
  const S = tfS;
  if (!S || !SR) return;
  srHalt();
  const c = srCount();
  S.words.forEach((w, i) => {
    const st = SR.st[i];
    const kind = ['', '', 'beda', 'miss', 'fix'][st];
    w.classList.toggle('err', st === SR_ST.BEDA || st === SR_ST.MISS);
    if (kind) { w.dataset.sr = kind; if (SR.heard[i]) w.dataset.heard = SR.heard[i]; else delete w.dataset.heard; }
    else { delete w.dataset.sr; delete w.dataset.heard; }
    if (st === SR_ST.BEDA || st === SR_ST.MISS || st === SR_ST.FIX) w.classList.remove('was-err');
  });
  S.sr = { ...c, reached: SR.pos, n: SR.E.length };
  SR = null;
  S.panel = null;
  srStopAudio();
  tfPhase('cek');
  window.scrollTo(0, 0);
}
// Kelas & data setoran dibersihkan saat kembali menghafal.
function srClear(keepMarks) {
  const S = tfS;
  if (!S) return;
  S.words.forEach((w) => {
    w.classList.remove('sr-hid', 'sr-tent', 'sr-cur', 'sr-new', 'sr-ok');
    if (!keepMarks) { w.classList.remove('sr-beda', 'sr-miss', 'sr-fix'); delete w.dataset.sr; delete w.dataset.heard; }
  });
  if (!keepMarks) S.sr = null;
}
function srCekTip() {
  const S = tfS;
  if (!S || !S.sr) return '';
  const r = S.sr;
  return `Hasil setoran: ${r.ok} kata benar, ${r.salah} salah${r.fix ? `, ${r.fix} dibetulkan` : ''}${r.reached < r.n ? ` (berhenti di kata ke-${r.reached + 1} dari ${r.n})` : ''}. Ketuk kata bertanda untuk rinciannya, atau kata lain untuk menandai sendiri`;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && SR && SR.on && !SR.paused && !SR.rec) setTimeout(srListen, 300);
});
