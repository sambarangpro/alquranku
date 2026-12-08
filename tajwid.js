/* Penanda tajwid Al-Qur'anku.
   Hukum tajwid dihitung langsung dari teks Mushaf Madinah (KFGQPC Hafs & Syu'bah). Tanda-tanda di
   teks itu sudah menyandikan sebagian besar hukum, sama untuk kedua riwayat:
   - nun/mim/huruf lain tanpa harakat & tanpa sukun = tidak dibaca jelas (ikhfa', idgham, lam syamsiyah);
   - tanwin "berurutan" (U+0657, U+065E, U+0656) = ikhfa'/idgham; tanwin bertumpuk = izhar;
   - mim kecil (U+06E2, U+06ED) = iqlab; sukun (U+06E1) = huruf mati dibaca jelas;
   - bulatan kecil (U+0652) = huruf tidak dibaca; persegi kecil (U+06E0) = tidak dibaca saat bersambung;
   - tanda mad (U+0653) = mad lebih dari 2 harakat (wajib/jaiz/lazim menurut huruf sesudahnya).
   Di dalam ayat bacaan dianggap bersambung (washal); di akhir ayat dianggap berhenti (waqaf):
   qalqalah kubra dan mad 'aridh lissukun.
   Hasil per huruf diuji dengan data tajwid Hafs quran.com (lihat README). */
(function (root) {
  const F = 'َ', D = 'ُ', K = 'ِ', SH = 'ّ', ZERO = 'ْ', SUK = 'ۡ';
  const MADDAH = 'ٓ', HAMZA_UP = 'ٔ', HAMZA_DOWN = 'ٕ', DAG = 'ٰ', RZERO = '۠';
  const IQLAB = /[ۭۢ]/;
  const TAN_OPEN = /[ٖٗٞ]/;
  const TAN_FATH = /[ًٗ]/;
  // Tanda bacaan gharib: sin kecil (saktah / sin di atas shad), imalah (titik/belah ketupat di bawah),
  // isymam/tashil (belah ketupat hitam di atas), nun kecil (نُـۨجِي).
  const SAKTAH = 'ۜ', IMALAH = /[ٜ۪]/, ISYMAM = '۬', NUN_KECIL = 'ۨ';
  const TAN_ANY = /[ًٌٍٖٗٞ]/;
  // Tanda yang memengaruhi bacaan (tanda waqaf, rub', dll. tidak termasuk).
  const PHON = /[ً-ٰٗٞ۠-ۣ۪ۨ-ۭ]/;
  const BASE = /[ء-غـ-يٱۥۦ]/;
  const HAMZAH = 'ءأإؤئ';
  const IKHFA = 'تثجدذزسشصضطظفقك';
  const QALQALAH = 'قطبجد';
  const SMALL = 'ۥۦ'; // waw & ya kecil (shilah)

  // Nama hukum (bahasa Indonesia) dan kelompok warnanya.
  // g = dengung, q = qalqalah, s = tidak dibaca, m2/m4/mj/m6 = mad menurut panjangnya, '' = tanpa warna.
  const RULES = {
    gh: ['g', 'Ghunnah (nun/mim bertasydid)'],
    ikh: ['g', "Ikhfa' haqiqi"],
    idg: ['g', 'Idgham bighunnah'],
    iql: ['g', 'Iqlab'],
    ikhs: ['g', "Ikhfa' syafawi"],
    idgm: ['g', 'Idgham mimi'],
    qal: ['q', 'Qalqalah sughra'],
    qalk: ['q', 'Qalqalah kubra (waqaf)'],
    m2: ['m2', "Mad thabi'i (alif kecil)"],
    msq: ['m2', 'Mad shilah qashirah'],
    mw: ['m4', 'Mad wajib muttashil'],
    mf: ['m4', 'Mad jaiz munfashil'],
    msl: ['m4', 'Mad shilah thawilah'],
    ma: ['mj', "Mad 'aridh lissukun"],
    mlin: ['mj', 'Mad lin (waqaf)'],
    mlk: ['m6', 'Mad lazim kilmi'],
    mlh: ['m6', 'Mad lazim harfi'],
    mfq: ['m6', 'Mad farq'],
    sak: ['gr', 'Saktah (berhenti sejenak tanpa bernapas)'],
    sin: ['gr', 'Shad bertanda sin kecil'],
    iml: ['gr', 'Imalah'],
    ism: ['gr', 'Isymam'],
    tas: ['gr', 'Tashil'],
    nql: ['gr', 'Naql'],
    nk: ['gr', 'Nun kecil'],
    hw: ['s', 'Hamzah washal'],
    ls: ['s', 'Lam syamsiyah'],
    sil: ['s', 'Huruf tidak dibaca'],
    idgb: ['s', 'Idgham bilaghunnah'],
    idgbt: ['', 'Idgham bilaghunnah'],
    ids: ['s', 'Idgham mutamatsilain'],
    idj: ['s', 'Idgham mutajanisain'],
    idq: ['s', 'Idgham mutaqaribain'],
  };
  const GROUPS = {
    m6: 'Mad 6 harakat (lazim)',
    m4: 'Mad 4–5 harakat (wajib muttashil, jaiz munfashil)',
    mj: "Mad 2/4/6 harakat ('aridh lissukun saat waqaf)",
    m2: "Mad 2 harakat (alif kecil, shilah)",
    g: "Dengung (ghunnah, ikhfa', idgham bighunnah, iqlab)",
    q: 'Qalqalah',
    s: 'Tidak dibaca (hamzah washal, lam syamsiyah, idgham)',
    gr: 'Bacaan gharib (saktah, imalah, isymam, tashil, naql, dll.)',
  };
  const JANIS = new Set(['دت', 'تد', 'تط', 'طت', 'ذظ', 'ثذ', 'بم']);
  const QARIB = new Set(['لر', 'قك']);

  const isWordTok = (t) => /[ء-غف-يٱ-ۓ]/.test(t);
  const has = (u, ch) => u.m.includes(ch);
  const PHON_G = new RegExp(PHON.source, 'g');
  const phon = (u) => (u.m.match(PHON_G) || []).join(''); // tanda bacaan saja
  const bare = (u) => !PHON.test(u.m);
  const isHamzah = (u) => HAMZAH.includes(u.ch) || has(u, HAMZA_UP) || has(u, HAMZA_DOWN);

  // Huruf per kata: { ch, m (tanda), w (no. token), dag (alif kecil: { r }) }
  function unitsOf(tok, w) {
    const us = [];
    let cur = null;
    for (const ch of tok) {
      if (BASE.test(ch)) { cur = { ch, m: '', w, r: null, r2: null, dag: null }; us.push(cur); }
      else if (cur) cur.m += ch;
    }
    us.forEach((u) => { if (u.m.includes(DAG)) u.dag = { r: null }; });
    return us;
  }

  // Hitung hukum tiap huruf satu ayat. toks = token ayat (dipisah spasi, sama seperti tampilan).
  function core(toks) {
    const U = [];
    const perTok = toks.map((t, w) => (isWordTok(t) ? unitsOf(t, w) : null));
    perTok.forEach((us) => { if (us) U.push(...us); });
    const n = U.length;
    if (!n) return perTok;
    const lastW = U[n - 1].w;
    const set = (u, r) => { if (u && !u.r) u.r = r; };
    const set2 = (u, r) => { if (u && !u.r2) u.r2 = r; };
    const prevIn = (i) => (i > 0 && U[i - 1].w === U[i].w ? U[i - 1] : null);
    const nextIn = (i) => (i + 1 < n && U[i + 1].w === U[i].w ? U[i + 1] : null);
    // Alif/ya yang ditulis sesudah tanwin fathah (tidak dibaca saat bersambung, tidak diberi warna).
    const tanCarrier = (i) => {
      const u = U[i];
      const p = prevIn(i);
      return !!p && bare(u) && (u.ch === 'ا' || u.ch === 'ى') && (TAN_FATH.test(p.m) || (has(p, F) && IQLAB.test(p.m)));
    };
    const silentAt = (i) => {
      const u = U[i];
      return has(u, ZERO) || (has(u, RZERO) && u.w !== lastW) || (u.ch === 'ٱ' && i > 0);
    };
    // Huruf berikutnya yang dibaca (melewati huruf tidak dibaca & alif tanwin).
    const nextP = (i) => {
      let j = i + 1;
      while (j < n && (silentAt(j) || tanCarrier(j))) j++;
      return j < n ? j : -1;
    };
    const madLetter = (i) => {
      const u = U[i];
      if (SMALL.includes(u.ch)) return !has(u, ZERO);
      const p = prevIn(i);
      if (!p || !(bare(u) || phon(u) === MADDAH)) return false;
      if (u.ch === 'ا') return has(p, F) && !TAN_ANY.test(p.m);
      if (u.ch === 'و') return has(p, D) && !TAN_ANY.test(p.m);
      if (u.ch === 'ي' || u.ch === 'ى') return has(p, K) && !TAN_ANY.test(p.m);
      return false;
    };
    const isLin = (i) => {
      const u = U[i];
      const p = prevIn(i);
      return !!p && (u.ch === 'و' || u.ch === 'ي') && has(u, SUK) && has(p, F);
    };
    // Lam pada "al-" (lam ta'rif): sesudah hamzah washal, atau sesudah lam berkasrah di awal kata (لِلنَّاسِ).
    const alLam = (i) => {
      const p = prevIn(i);
      if (!p) return false;
      if (p.ch === 'ٱ') return true;
      if (p.ch === 'ل' && has(p, K)) {
        const pp = prevIn(i - 1);
        return !pp || ((pp.ch === 'و' || pp.ch === 'ف') && !prevIn(i - 2));
      }
      return false;
    };
    // Lafaz Allah: lam tanpa tanda + lam bertasydid + ha di akhir kata (atau ٱللَّهُمَّ).
    const jalalah = (i) => {
      const a = nextIn(i);
      const b = a && nextIn(i + 1);
      if (!a || a.ch !== 'ل' || !has(a, SH) || !b || b.ch !== 'ه') return false;
      const c = nextIn(i + 2);
      return !c || (c.ch === 'م' && has(c, SH) && !nextIn(i + 3));
    };

    for (let i = 0; i < n; i++) {
      const u = U[i];
      const { ch } = u;
      // Huruf tidak dibaca
      if (has(u, ZERO) || (has(u, RZERO) && u.w !== lastW)) { set(u, 'sil'); continue; }
      if (ch === 'ٱ') { if (i > 0) set(u, 'hw'); continue; }
      // Mad dengan tanda mad
      if (has(u, MADDAH)) {
        const tgt = u.dag || u;
        const madCarrier = u.dag || 'اويى'.includes(ch) || SMALL.includes(ch);
        if ('أإآ'.includes(ch)) { /* hamzah + alif (mad badal, mis. ٱلۡأٓخِرَةِ): 2 harakat, tanpa warna */ }
        else if (!madCarrier) set(tgt, 'mlh'); // huruf muqattha'ah (الٓمٓ, حمٓ, ...)
        else {
          let j = i + 1;
          while (j < n && U[j].w === u.w && (silentAt(j) || (U[j].ch === 'ل' && bare(U[j])))) j++;
          const nx = j < n && U[j].w === u.w ? U[j] : null;
          const p = prevIn(i);
          if (nx && isHamzah(nx)) set(tgt, 'mw');
          // Mad farq: hamzah istifham + hamzah washal "al-" (ءَآلذَّكَرَيۡنِ, ءَآللَّهُ, ءَآلۡـَٰٔنَ)
          else if (nx && ch === 'ا' && p && p.ch === 'ء' && !prevIn(i - 1) && U[i + 1] && U[i + 1].ch === 'ل') set(tgt, 'mfq');
          else if (nx && (has(nx, SH) || has(nx, SUK))) set(tgt, 'mlk');
          else if (!nx) { if (u.w !== lastW) set(tgt, SMALL.includes(ch) ? 'msl' : 'mf'); } // akhir ayat: waqaf
          else set(tgt, 'mlk');
        }
      }
      // Alif kecil = mad thabi'i (alif kecil di atas ى dihitung seperti alif biasa: tanpa warna).
      if (u.dag && ch !== 'ى') {
        set(u.dag, 'm2');
        // و/ي pembawa alif kecil tanpa harakat (ٱلصَّلَوٰةَ, ٱلزَّكَوٰةَ): hurufnya tidak dibaca.
        if ((ch === 'و' || ch === 'ي') && u.dag.r === 'm2' && !/[ً-ْٖٗٞۡ]/.test(u.m)) set(u, 'sil');
      }
      // Mad shilah qashirah; di ujung ayat (waqaf) shilah tidak dibaca, jadi tanpa warna.
      if (SMALL.includes(ch) && !(u.w === lastW && nextP(i) < 0)) set(u, 'msq');
      // Iqlab: mim kecil di atas nun mati / tanwin. Di akhir ayat (waqaf) tidak berlaku.
      if (IQLAB.test(u.m)) {
        const j = nextP(i);
        if (j >= 0) {
          if ((ch === 'ن' || ch === 'م') && has(u, SH)) u.x = 'gh'; // صُمُّۢ: ghunnah sekaligus iqlab
          set(u, 'iql');
          set2(U[j], 'iql');
          if (i + 1 < n && tanCarrier(i + 1)) set2(U[i + 1], 'iql');
          continue;
        }
      }
      // Ghunnah: nun/mim bertasydid
      if ((ch === 'ن' || ch === 'م') && has(u, SH)) set(u, 'gh');
      // Nun mati tanpa tanda & tanwin berurutan. Mushaf Madinah: idgham ke ن/م/ل/ر ditulis dengan tasydid,
      // idgham ke و/ي (tidak sempurna) tanpa tasydid.
      const isNun = ch === 'ن' && bare(u);
      if (isNun || TAN_OPEN.test(u.m)) {
        const j = nextP(i);
        const nx = j >= 0 ? U[j] : null;
        let r = null;
        if (nx && ('يو'.includes(nx.ch) || ('نم'.includes(nx.ch) && has(nx, SH)))) r = 'idg';
        else if (nx && has(nx, SH) && 'لر'.includes(nx.ch)) r = isNun ? 'idgb' : 'idgbt';
        else if (nx && IKHFA.includes(nx.ch)) r = 'ikh';
        if (r) {
          set(u, r);
          if (r === 'idg' || r === 'ikh') {
            set2(nx, r);
            if (!isNun && i + 1 < n && tanCarrier(i + 1)) set2(U[i + 1], r);
          }
        }
        if (isNun) continue;
      }
      // Mim mati tanpa tanda
      if (ch === 'م' && bare(u)) {
        const j = nextP(i);
        const nx = j >= 0 ? U[j] : null;
        if (nx && nx.ch === 'ب') { set(u, 'ikhs'); set2(nx, 'ikhs'); }
        else if (nx && nx.ch === 'م' && has(nx, SH)) { set(u, 'idgm'); set2(nx, 'idgm'); }
        continue;
      }
      // Qalqalah sughra
      if (QALQALAH.includes(ch) && has(u, SUK)) set(u, 'qal');
      // Huruf tanpa tanda sebelum huruf bertasydid: lam syamsiyah / idgham
      if (bare(u) && !madLetter(i) && !tanCarrier(i) && i + 1 < n && has(U[i + 1], SH) && ch !== 'ا' && ch !== 'ى') {
        const nx = U[i + 1];
        if (ch === 'ل' && alLam(i)) { if (!jalalah(i)) set(u, 'ls'); }
        else if (ch === nx.ch) set(u, 'ids');
        else if (JANIS.has(ch + nx.ch)) set(u, 'idj');
        else if (QARIB.has(ch + nx.ch)) set(u, 'idq');
      }
    }

    // Akhir ayat (waqaf): qalqalah kubra & mad 'aridh lissukun / lin.
    let L = n - 1;
    while (L > 0 && (silentAt(L) || tanCarrier(L))) L--;
    const endsWithTanAlif = L < n - 1 && tanCarrier(n - 1);
    if (!endsWithTanAlif) {
      const last = U[L];
      if (QALQALAH.includes(last.ch) && !last.r) last.r = 'qalk';
      const p = L - 1 >= 0 ? U[L - 1] : null;
      if (p && p.w === last.w && !isHamzah(last)) {
        if (p.dag && p.dag.r === 'm2') p.dag.r = 'ma';
        else if (p.r === 'msq') p.r = 'ma';
        else if (!p.r && madLetter(L - 1)) p.r = 'ma';
        else if (!p.r && isLin(L - 1)) p.r = 'mlin';
      }
    }

    // Bacaan gharib yang bertanda khusus di teks mushaf. Warnanya mengalahkan hukum lain;
    // hukum lain huruf itu tetap ikut di daftar menu ayat.
    for (let i = 0; i < n; i++) {
      const u = U[i];
      let g = null;
      if (has(u, SAKTAH)) g = u.ch === 'ص' ? 'sin' : 'sak';
      else if (IMALAH.test(u.m)) g = 'iml';
      else if (has(u, ISYMAM)) g = u.ch === 'ا' ? 'tas' : 'ism';
      else if (has(u, NUN_KECIL)) g = 'nk';
      else if (u.ch === 'ل' && has(u, K) && prevIn(i) && prevIn(i).ch === 'ٱ' && !prevIn(i - 1) && nextIn(i) && nextIn(i).ch === 'ٱ') g = 'nql';
      if (!g) continue;
      if (u.r && u.r !== g && !u.x) u.x = u.r;
      u.r = g;
    }

    return perTok;
  }
  // Warna satu potongan huruf: hukum huruf itu sendiri, alif kecilnya, lalu hukum "huruf sesudah"
  // (mis. huruf sesudah nun ikhfa').
  const ruleOf = (u) => u.r || (u.dag && u.dag.r) || u.r2 || null;

  // Hasil per token: daftar potongan { t: teks, r: kode hukum | null } (huruf + tandanya; gabungannya
  // sama persis dengan token asli), atau null untuk token yang bukan kata.
  function analyze(toks) {
    const perTok = core(toks);
    return toks.map((t, w) => {
      const us = perTok[w];
      if (!us) return null;
      const parts = [];
      let k = -1;
      let buf = '';
      for (const ch of t) {
        if (BASE.test(ch)) {
          if (k >= 0 || buf) parts.push({ t: buf, r: k >= 0 ? ruleOf(us[k]) : null });
          k++;
          buf = ch;
        } else buf += ch;
      }
      if (buf) parts.push({ t: buf, r: k >= 0 ? ruleOf(us[k]) : null });
      return parts;
    });
  }

  // Daftar hukum dalam satu ayat (untuk menu ayat): [{ r, w (no. token) }], urut sesuai bacaan.
  // Hanya hukum milik huruf itu sendiri (bukan "huruf sesudah").
  function list(toks) {
    const out = [];
    (core(toks) || []).forEach((us) => {
      if (!us) return;
      us.forEach((u) => {
        if (u.r) out.push({ r: u.r, w: u.w });
        if (u.x) out.push({ r: u.x, w: u.w });
        if (u.dag && u.dag.r) out.push({ r: u.dag.r, w: u.w });
      });
    });
    return out;
  }

  // Untuk pengujian: kode hukum per huruf (alif kecil sebagai huruf tersendiri sesudah induknya).
  function debugUnits(toks) {
    const res = [];
    (core(toks) || []).forEach((us) => {
      if (!us) return;
      us.forEach((u) => {
        res.push([u.ch, u.w, u.r || '', u.r2 || '']);
        if (u.dag) res.push(['ٰ', u.w, u.dag.r || '', '']);
      });
    });
    return res;
  }

  root.Tajwid = { analyze, list, RULES, GROUPS, debugUnits };
})(typeof window !== 'undefined' ? window : globalThis);
