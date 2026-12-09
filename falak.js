/* Hisab Al-Qur'anku: jadwal shalat dan kalender Hijriah (tanpa pustaka luar, tanpa internet).
   - Matahari: Meeus, Astronomical Algorithms bab 25 (ketelitian ±0,01°).
   - Bulan: Meeus bab 47 (deret ELP-2000/82 yang diringkas, ±10" bujur, ±4" lintang).
   - Jadwal shalat: metode Kemenag RI (Subuh 20°, Isya 18°, ihtiyath 2 menit), Subuh 18°, atau Umm al-Qura.
   - Awal bulan Hijriah: kriteria MABIMS baru (tinggi hilal ≥ 3°, elongasi ≥ 6,4°) saat matahari terbenam,
     diperiksa di beberapa titik Indonesia; awal bulan = hari sesudah sore pertama yang memenuhi.
   Hasil hisab hanya perkiraan; awal bulan bisa dikoreksi ±1 hari mengikuti hasil rukyat/sidang isbat. */
(function (root) {
  const D2R = Math.PI / 180;
  const sin = (d) => Math.sin(d * D2R);
  const cos = (d) => Math.cos(d * D2R);
  const tan = (d) => Math.tan(d * D2R);
  const asin = (x) => Math.asin(Math.max(-1, Math.min(1, x))) / D2R;
  const acos = (x) => Math.acos(Math.max(-1, Math.min(1, x))) / D2R;
  const atan2 = (y, x) => Math.atan2(y, x) / D2R;
  const n360 = (x) => ((x % 360) + 360) % 360;
  const n180 = (x) => { const r = n360(x); return r > 180 ? r - 360 : r; };
  const jdOf = (ms) => ms / 86400000 + 2440587.5;
  const msOf = (jd) => (jd - 2440587.5) * 86400000;
  // ΔT = TT − UT (detik), perkiraan polinom Espenak & Meeus 2005–2050.
  const deltaT = (jd) => { const y = 2000 + (jd - 2451545) / 365.25 - 2000; return 62.92 + 0.32217 * y + 0.005589 * y * y; };
  const ttOf = (jd) => jd + deltaT(jd) / 86400;

  function nutation(T) {
    const om = 125.04452 - 1934.136261 * T;
    const L = 280.4665 + 36000.7698 * T;
    const Lm = 218.3165 + 481267.8813 * T;
    const dpsi = (-17.2 * sin(om) - 1.32 * sin(2 * L) - 0.23 * sin(2 * Lm) + 0.21 * sin(2 * om)) / 3600;
    const deps = (9.2 * cos(om) + 0.57 * cos(2 * L) + 0.1 * cos(2 * Lm) - 0.09 * cos(2 * om)) / 3600;
    const eps0 = 23 + 26 / 60 + (21.448 - 46.815 * T - 0.00059 * T * T + 0.001813 * T * T * T) / 3600;
    return { dpsi, eps: eps0 + deps };
  }

  // Matahari: bujur ekliptika tampak, RA, deklinasi (derajat), jarak (SA). jd = UT.
  const sun = (jd) => sunT((ttOf(jd) - 2451545) / 36525);
  function sunT(T) {
    const L0 = n360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = n360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
    const v = M + C;
    const R = (1.000001018 * (1 - e * e)) / (1 + e * cos(v));
    const { dpsi, eps } = nutation(T);
    const lam = n360(L0 + C - 0.005691 / R + dpsi); // bujur sejati + aberasi + nutasi
    const ra = n360(atan2(cos(eps) * sin(lam), cos(lam)));
    const dec = asin(sin(eps) * sin(lam));
    return { lam, beta: 0, ra, dec, R, eps };
  }

  // Bulan (Meeus bab 47). Koefisien: [D, M, M', F, Σl, Σr] dan [D, M, M', F, Σb].
  const LR = [
    [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968],
    [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149],
    [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733],
    [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
    [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0],
    [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210],
    [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824],
    [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
    [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403],
    [0, 1, -2, 0, -2689, -7003], [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056],
    [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884], [0, 1, 2, 0, -2120, 5751],
    [0, 2, 0, 0, -2069, 0], [2, -2, -1, 0, 2048, -4950], [2, 0, 1, -2, -1773, 4130],
    [2, 0, 0, 2, -1595, 0], [4, -1, -1, 0, 1215, -3958], [0, 0, 2, 2, -1110, 0],
    [3, 0, -1, 0, -892, 3258], [2, 1, 1, 0, -810, 2616], [4, -1, -2, 0, 759, -1897],
    [0, 2, -1, 0, -713, -2117], [2, 2, -1, 0, -700, 2354], [2, 1, -2, 0, 691, 0],
    [2, -1, 0, -2, 596, 0], [4, 0, 1, 0, 549, -1423], [0, 0, 4, 0, 537, -1117],
    [4, -1, 0, 0, 520, -1571], [1, 0, -2, 0, -487, -1739], [2, 1, 0, -2, -399, 0],
    [0, 0, 2, -2, -381, -4421], [1, 1, 1, 0, 351, 0], [3, 0, -2, 0, -340, 0],
    [4, 0, -3, 0, 330, 0], [2, -1, 2, 0, 327, 0], [0, 2, 1, 0, -323, 1165],
    [1, 1, -1, 0, 299, 0], [2, 0, 3, 0, 294, 0], [2, 0, -1, -2, 0, 8752],
  ];
  const BT = [
    [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
    [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
    [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
    [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211],
    [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794],
    [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475],
    [0, 1, 1, -1, -1410], [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107],
    [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833], [0, 0, 1, -3, 777], [4, 0, -2, 1, 671],
    [2, 0, 0, -3, 607], [2, 0, 2, -1, 596], [2, -1, 1, -1, 491], [2, 0, -2, 1, -451],
    [0, 0, 3, -1, 439], [2, 0, 2, 1, 422], [2, 0, -3, -1, 421], [2, 1, -1, 1, -366],
    [2, 1, 0, 1, -351], [4, 0, 0, 1, 331], [2, -1, 1, 1, 315], [2, -2, 0, -1, 302],
    [0, 0, 1, 3, -283], [2, 1, 1, -1, -229], [1, 1, 0, -1, 223], [1, 1, 0, 1, 223],
    [0, 1, -2, -1, -220], [2, 1, -1, -1, -220], [1, 0, 1, 1, -185], [2, -1, -2, -1, 181],
    [0, 1, 2, 1, -177], [4, 0, -2, -1, 176], [4, -1, -1, -1, 166], [1, 0, 1, -1, -164],
    [4, 0, 1, -1, 132], [1, 0, -1, -1, -119], [4, -1, 0, -1, 115], [2, -2, 0, 1, 107],
  ];
  const moon = (jd) => moonT((ttOf(jd) - 2451545) / 36525);
  function moonT(T) {
    const Lp = n360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T + (T * T * T) / 538841 - (T * T * T * T) / 65194000);
    const D = n360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + (T * T * T) / 545868 - (T * T * T * T) / 113065000);
    const M = n360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T + (T * T * T) / 24490000);
    const Mp = n360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + (T * T * T) / 69699 - (T * T * T * T) / 14712000);
    const F = n360(93.272095 + 483202.0175233 * T - 0.0036539 * T * T - (T * T * T) / 3526000 + (T * T * T * T) / 863310000);
    const A1 = n360(119.75 + 131.849 * T);
    const A2 = n360(53.09 + 479264.29 * T);
    const A3 = n360(313.45 + 481266.484 * T);
    const E = 1 - 0.002516 * T - 0.0000074 * T * T;
    let sl = 0, sr = 0, sb = 0;
    for (const [d, m, mp, f, l, r] of LR) {
      const arg = d * D + m * M + mp * Mp + f * F;
      const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
      sl += l * e * sin(arg);
      sr += r * e * cos(arg);
    }
    for (const [d, m, mp, f, b] of BT) {
      const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
      sb += b * e * sin(d * D + m * M + mp * Mp + f * F);
    }
    sl += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
    sb += -2235 * sin(Lp) + 382 * sin(A3) + 175 * sin(A1 - F) + 175 * sin(A1 + F) + 127 * sin(Lp - Mp) - 115 * sin(Lp + Mp);
    const { dpsi, eps } = nutation(T);
    const lam = n360(Lp + sl / 1e6 + dpsi);
    const beta = sb / 1e6;
    const dist = 385000.56 + sr / 1000; // km
    const ra = n360(atan2(sin(lam) * cos(eps) - tan(beta) * sin(eps), cos(lam)));
    const dec = asin(sin(beta) * cos(eps) + cos(beta) * sin(eps) * sin(lam));
    return { lam, beta, ra, dec, dist, eps };
  }

  // Waktu sideris Greenwich tampak (Meeus 12.4 + persamaan ekuinoks), derajat. jd = UT.
  function gmst(jd) {
    const T = (jd - 2451545) / 36525;
    const { dpsi, eps } = nutation(T);
    return n360(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - (T * T * T) / 38710000 + dpsi * cos(eps));
  }
  const altOf = (lat, dec, H) => asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H));

  // Waktu (JD UT) saat matahari di sudut jam LHA = target (derajat, −180..180), dekat jd0.
  // target dapat berupa fungsi dari posisi matahari (mis. sudut jam terbit untuk tinggi tertentu).
  function sunAtHA(jd0, lon, targetFn) {
    let jd = jd0;
    for (let i = 0; i < 6; i++) {
      const s = sun(jd);
      const tgt = targetFn(s);
      if (tgt === null) return null;
      const lha = n180(gmst(jd) + lon - s.ra);
      const dt = n180(tgt - lha) / 360.98564736629;
      jd += dt;
      if (Math.abs(dt) < 1e-6) break;
    }
    return jd;
  }
  const haFor = (lat, h) => (s) => {
    const c = (sin(h) - sin(lat) * sin(s.dec)) / (cos(lat) * cos(s.dec));
    return c < -1 || c > 1 ? null : acos(c);
  };

  // Matahari terbenam (JD UT) pada tanggal lokal y-m-d (tz jam), ufuk −1° seperti jadwal Maghrib Kemenag.
  function sunsetJD(y, m, d, lat, lon, tz, h0 = -1) {
    const noon = jdOf(Date.UTC(y, m - 1, d, 12) - tz * 3600e3);
    const tr = sunAtHA(noon, lon, () => 0);
    return sunAtHA(tr + 0.25, lon, (s) => { const H = haFor(lat, h0)(s); return H === null ? null : H; });
  }

  /* ---------------- Jadwal shalat ---------------- */
  const METODE = {
    // dz: tambahan Dzuhur (menit); elev: terbit & Maghrib memperhitungkan ketinggian tempat (bawaan 30 m)
    // — dicocokkan dengan jadwal Kemenag.
    kemenag: { label: 'Kemenag RI', ket: 'Subuh 20°, Isya 18°, ihtiyath 2 menit', fajr: 20, isha: 18, ihti: 2, dz: 3, elev: true },
    s18: { label: 'Subuh 18°', ket: 'Subuh 18°, Isya 18°, ihtiyath 2 menit', fajr: 18, isha: 18, ihti: 2, dz: 3, elev: true },
    uqura: { label: 'Umm al-Qura (Makkah)', ket: 'Subuh 18,5°, Isya 90 menit sesudah Maghrib (120 menit di bulan Ramadhan)', fajr: 18.5, ishaMin: 90, ihti: 0, dz: 0, elev: false },
  };
  const NAMA = ['imsak', 'subuh', 'terbit', 'dhuha', 'dzuhur', 'ashar', 'maghrib', 'isya'];

  // Waktu shalat untuk tanggal lokal y-m-d. Hasil: { nama: menit sejak tengah malam lokal (bilangan bulat) }.
  // opt.ramadhan = true: Isya Umm al-Qura 120 menit.
  function jadwal(y, m, d, lat, lon, tz, metode = 'kemenag', opt = {}) {
    const M = METODE[metode] || METODE.kemenag;
    const elev = M.elev ? (Number.isFinite(opt.elev) ? opt.elev : 30) : 0;
    const mid = Date.UTC(y, m - 1, d) - tz * 3600e3; // tengah malam lokal (ms UT)
    const noonJD = jdOf(mid + 12 * 3600e3);
    const tr = sunAtHA(noonJD, lon, () => 0);
    const dip = 0.0293 * Math.sqrt(Math.max(0, elev)); // kerendahan ufuk 1,76'·√tinggi
    const h0 = -0.8333 - dip; // refraksi + semidiameter + kerendahan ufuk
    // opt.tw: ketinggian juga dipakai untuk Subuh & Isya (seperti jadwal Kemenag sebagian kabupaten pegunungan).
    const twd = M.elev && opt.tw ? dip : 0;
    const rise = sunAtHA(tr - 0.25, lon, (s) => { const H = haFor(lat, h0)(s); return H === null ? null : -H; });
    const set = sunAtHA(tr + 0.25, lon, haFor(lat, h0));
    const fajr = sunAtHA(tr - 0.3, lon, (s) => { const H = haFor(lat, -M.fajr - twd)(s); return H === null ? null : -H; });
    const dhuha = sunAtHA(tr - 0.2, lon, (s) => { const H = haFor(lat, 4.5)(s); return H === null ? null : -H; });
    const sTr = sun(tr);
    const hAsr = Math.atan(1 / (1 + Math.abs(tan(lat - sTr.dec)))) / D2R;
    const asr = sunAtHA(tr + 0.15, lon, haFor(lat, hAsr));
    const isha = M.ishaMin ? set + (opt.ramadhan ? 120 : M.ishaMin) / 1440 : sunAtHA(tr + 0.3, lon, haFor(lat, -M.isha - twd));
    const loc = (jd) => (jd === null ? null : (msOf(jd) - mid) / 60000);
    // Pembulatan seperti jadwal Kemenag: waktu masuk + ihtiyath dibulatkan ke atas, terbit − ihtiyath dibulatkan ke bawah.
    const up = (x, add) => (x === null ? null : Math.ceil(x + add - 1e-9));
    const ih = M.ihti;
    const out = {
      subuh: up(loc(fajr), ih),
      terbit: loc(rise) === null ? null : Math.floor(loc(rise) - ih + 1e-9),
      dhuha: up(loc(dhuha), ih),
      dzuhur: up(loc(tr), M.dz),
      ashar: up(loc(asr), ih),
      maghrib: up(loc(set), ih),
      isya: M.ishaMin ? up(loc(isha), 0) : up(loc(isha), ih),
    };
    out.imsak = out.subuh === null ? null : out.subuh - 10;
    out.raw = { subuh: loc(fajr), terbit: loc(rise), dhuha: loc(dhuha), dzuhur: loc(tr), ashar: loc(asr), maghrib: loc(set), isya: loc(isha) };
    return out;
  }

  /* ---------------- Kalender Hijriah ---------------- */
  // Ijtimak (konjungsi) terdekat sesudah/di sekitar jd: bujur bulan = bujur matahari.
  function conjunction(jdGuess) {
    let jd = jdGuess;
    for (let i = 0; i < 12; i++) {
      const diff = n180(moon(jd).lam - sun(jd).lam);
      const dt = -diff / 12.190749; // derajat per hari (rata-rata gerak relatif)
      jd += dt;
      if (Math.abs(dt) < 1e-7) break;
    }
    return jd;
  }
  const SYN = 29.530588861;
  const K_EPOCH = 2451550.09766; // ijtimak rata-rata k = 0 (6 Jan 2000)
  const kOf = (jd) => Math.round((jd - K_EPOCH) / SYN);
  const conjOfK = (k) => conjunction(K_EPOCH + SYN * k);
  // 1 Muharram 1446 H = ijtimak 5 Juli 2024 (k = 303) → indeks bulan Hijriah = (tahun − 1) × 12 + (bulan − 1).
  const K0 = 303, IDX0 = (1446 - 1) * 12;

  // Posisi hilal saat matahari terbenam di satu titik.
  // Tinggi: toposentrik pusat bulan + refraksi (Saemundsson); elongasi: geosentrik.
  // (Dicek: Banda Aceh 28 Feb 2025 → 4,68° & 6,40°, sama dengan data Kemenag Aceh 4,67° & 6,4°.)
  function hilalAt(y, m, d, site) {
    const ss = sunsetJD(y, m, d, site.lat, site.lon, site.tz || 7);
    if (ss === null) return null;
    const s = sun(ss), mo = moon(ss);
    const lst = gmst(ss) + site.lon;
    const hGeo = altOf(site.lat, mo.dec, n180(lst - mo.ra));
    const par = asin(6378.14 / mo.dist);
    const topo = hGeo - par * cos(hGeo);
    const alt = topo + (topo > -1.5 ? 1.02 / tan(topo + 10.3 / (topo + 5.11)) / 60 : 0);
    const elong = acos(cos(mo.beta) * cos(mo.lam - s.lam));
    return { ss, alt, topo, elong };
  }
  // Titik pemeriksaan bawaan (ujung barat & selatan Indonesia); aplikasi mengganti dengan semua kab/kota lewat setSites().
  let SITES = [
    { lat: 5.8926, lon: 95.3238 }, { lat: 5.5577, lon: 95.3222 }, { lat: 4.1363, lon: 96.1285 }, { lat: 2.4803, lon: 96.3801 },
    { lat: -0.9471, lon: 100.4172 }, { lat: -3.8004, lon: 102.2655 }, { lat: -5.1931, lon: 103.9306 }, { lat: -6.9871, lon: 106.5482 },
    { lat: -7.7015, lon: 108.496 }, { lat: -8.1951, lon: 111.1023 }, { lat: -8.6705, lon: 115.2126 }, { lat: -10.1772, lon: 123.607 },
  ];
  function setSites(list) {
    if (!Array.isArray(list) || !list.length) return;
    SITES = list.map((p) => ({ lat: p.lat !== undefined ? p.lat : p[0], lon: p.lon !== undefined ? p.lon : p[1] }));
    startCache.clear();
  }
  const ymdAdd = (y, m, d, n) => { const t = new Date(Date.UTC(y, m - 1, d + n)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
  const startCache = new Map();
  // Awal bulan Hijriah ke-k (tanggal Masehi [y, m, d], WIB) menurut kriteria MABIMS.
  // Umur bulan dijaga 29–30 hari terhadap bulan sebelumnya (hilal hanya dilihat pada sore tanggal 29).
  function monthStart(k) {
    const r = rawStart(k);
    const p = rawStart(k - 1);
    const dn = dayNum(...r.start), pdn = dayNum(...p.start);
    const c = Math.min(pdn + 30, Math.max(pdn + 29, dn));
    return c === dn ? r : { k, conj: r.conj, start: ymdOfDayNum(c), raw: r.start };
  }
  function rawStart(k) {
    if (startCache.has(k)) return startCache.get(k);
    const cj = conjOfK(k);
    const t = new Date(msOf(cj) + 7 * 3600e3); // tanggal WIB saat ijtimak
    let [y, m, d] = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()];
    let res = null;
    for (let i = 0; i < 3 && !res; i++) {
      const ok = SITES.some((st) => {
        const h = hilalAt(y, m, d, st);
        return h && h.ss > cj && h.alt >= 3 && h.elong >= 6.4;
      });
      if (ok) res = ymdAdd(y, m, d, 1);
      else [y, m, d] = ymdAdd(y, m, d, 1);
    }
    if (!res) res = [y, m, d];
    const out = { k, conj: cj, start: res };
    startCache.set(k, out);
    return out;
  }
  const BULAN = ['Muharram', 'Shafar', "Rabi'ul Awal", "Rabi'ul Akhir", 'Jumadil Awal', 'Jumadil Akhir', 'Rajab', "Sya'ban", 'Ramadhan', 'Syawal', "Dzulqa'dah", 'Dzulhijjah'];
  const hijriOfK = (k) => { const idx = IDX0 + (k - K0); return { y: Math.floor(idx / 12) + 1, m: (idx % 12) + 1 }; };
  const kOfHijri = (hy, hm) => K0 + ((hy - 1) * 12 + (hm - 1) - IDX0);
  const dayNum = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 86400000);
  // adj(hy, hm) → koreksi awal bulan (hari, mis. −1/0/+1) dari pengguna.
  function startOf(hy, hm, adj) {
    const s = monthStart(kOfHijri(hy, hm)).start;
    const a = adj ? adj(hy, hm) || 0 : 0;
    return dayNum(...s) + a;
  }
  // Tanggal Hijriah untuk tanggal Masehi (siang hari); tanggal berganti saat Maghrib diurus pemanggil.
  function hijri(y, m, d, adj) {
    const dn = dayNum(y, m, d);
    let k = kOf(jdOf(Date.UTC(y, m - 1, d, 0)) - 1);
    for (let i = 0; i < 4; i++) {
      const h = hijriOfK(k);
      const st = startOf(h.y, h.m, adj);
      const nh = hijriOfK(k + 1);
      const nst = startOf(nh.y, nh.m, adj);
      if (dn < st) { k--; continue; }
      if (dn >= nst) { k++; continue; }
      return { y: h.y, m: h.m, d: dn - st + 1, len: nst - st, start: st };
    }
    return null;
  }
  // Panjang & awal bulan Hijriah (untuk kalender bulanan): { start: dayNum, len }.
  function monthInfo(hy, hm, adj) {
    const st = startOf(hy, hm, adj);
    const n = hm === 12 ? [hy + 1, 1] : [hy, hm + 1];
    return { start: st, len: startOf(n[0], n[1], adj) - st };
  }
  const ymdOfDayNum = (dn) => { const t = new Date(dn * 86400000); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };

  root.Falak = {
    jadwal, METODE, NAMA, BULAN, hijri, monthInfo, monthStart, rawStart, setSites, hijriOfK, kOfHijri, hilalAt, conjunction, conjOfK,
    sun, moon, sunT, moonT, dayNum, ymdOfDayNum, msOf, jdOf, sunsetJD,
  };
})(typeof window !== 'undefined' ? window : globalThis);
