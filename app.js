'use strict';

/* =========================================================
   Al-Qur'anku — PWA baca Al-Qur'an
   Sumber data: equran.id API v2 (teks Arab, Latin,
   terjemahan Kemenag RI).
   Teks Al-Qur'an ditampilkan apa adanya dari sumber,
   tidak pernah diubah atau diketik ulang.
   ========================================================= */

// Putar tampilan (v60, lihat rotShell): ROT_SHELL = halaman luar yang hanya menjadi bingkai berputar;
// ROT_IN = aplikasi yang berjalan di dalam bingkai itu.
const ROT_Q = new URLSearchParams(location.search);
const ROT_TOP = (() => { try { return window.parent === window; } catch (e) { return true; } })();
const ROT_ANG = ROT_TOP && ['90', '270'].includes(ROT_Q.get('rot')) ? +ROT_Q.get('rot') : 0;
// Putar otomatis (v66, lihat raStart): bila dinyalakan, aplikasi SELALU berjalan di dalam bingkai — mulai
// tanpa putaran — supaya tampilan bisa diputar seketika oleh sensor tanpa memuat ulang halaman.
const ROT_AUTO = ROT_TOP && 'DeviceOrientationEvent' in window && (() => {
  try { return JSON.parse(localStorage.getItem('alquranku:v1') || '{}').settings.rotAuto === true; } catch (e) { return false; }
})();
const ROT_SHELL = ROT_ANG !== 0 || ROT_AUTO;
const ROT_IN = !ROT_TOP && ROT_Q.has('rotin');
// Sudut putaran saat ini (0/90/270) untuk aplikasi di dalam bingkai. Bisa berubah tanpa memuat ulang:
// bingkai mengabarkannya lewat pesan (lihat rotSync).
const rotInit = () => {
  if (!ROT_IN) return 0;
  let p = ROT_Q.get('rotin');
  // URL bingkai selalu memuat sudut terkini (?rot=) — juga pada bingkai versi lama; rotin hanya cadangan.
  try { p = new URLSearchParams(window.parent.location.search).get('rot'); } catch (e) { /* pakai rotin */ }
  return p === '90' || p === '270' ? +p : 0;
};
let rotA = rotInit();
const rotCur = () => rotA;
const rotOn = () => rotA !== 0;
if (rotOn()) document.documentElement.classList.add('rot-in'); // bacaan memenuhi layar (v61, lihat fitPage)

const API = 'https://equran.id/api/v2';
const DATA_CACHE = 'alquranku-data-v1';
const STORE_KEY = 'alquranku:v1';
const APP_VERSION = 'v95'; // samakan dengan VERSION di sw.js dan ?v= di index.html
// Mode pengembang (v74): fitur uji coba (saat ini Doa & Dzikir, Makhraj huruf & Setor hafalan di Tahfidz) hanya terbuka di perangkat yang sudah
// memasukkan PIN pengembang (ketuk versi aplikasi di Lainnya 7 kali). Yang disimpan hanya sidik SHA-256 PIN.
// Ini penyembunyi untuk pengguna biasa, bukan pengaman: situsnya statis dan kodenya terbuka.
const DEV_KEY = 'alquranku:dev';
const DEV_HASH = 'f35d03b8c02771555ea9866dc305906da23ddea51fd635e508d935f49605e376';
const devOn = () => { try { return localStorage.getItem(DEV_KEY) === DEV_HASH; } catch (e) { return false; } };
const COPYRIGHT = 'Copyright © 2026 Sambarang Production';
// Disalin persis dari ayat 1 Al-Fatihah pada sumber data.
const BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';

// Riwayat bacaan. Hafs dari equran.id; Syu'bah dari data resmi
// Mujamma' Malik Fahd (KFGQPC Uthmanic Shouba v0.8) di syubah.json.
// Mode "banding": teks Hafs Mushaf Madinah (KFGQPC) dengan kata yang berbeda
// pada riwayat Syu'bah ditandai; bacaan Syu'bah ada di catatan tepi halaman mushaf dan di lembar
// "Perbedaan bacaan" (ketuk kata bertanda).
// Mode "bandingS": kebalikannya, teks Syu'bah dengan bacaan Hafs.
const RIWAYAH = {
  hafs: "Hafs 'an 'Ashim",
  banding: "Hafs + tanda Syu'bah",
  bandingS: "Syu'bah + tanda Hafs",
  syubah: "Syu'bah 'an 'Ashim",
};
const RIWAYAH_SHORT = { hafs: 'Hafs', banding: "Hafs + Syu'bah", bandingS: "Syu'bah + Hafs", syubah: "Syu'bah" };
const innerIsSyubah = (r) => r === 'syubah' || r === 'bandingS';
// Di layar baca, riwayat dipilih dengan saklar dua pilihan (Hafs / Syu'bah) saja. Tanda perbedaan riwayat
// (kata merah menyala) diatur terpisah di Pengaturan; bila aktif, mode di dalamnya "banding"/"bandingS".
const hasMarks = (r) => r === 'banding' || r === 'bandingS';
const riwFrom = (base, marks) => (base === 'syubah' ? (marks ? 'bandingS' : 'syubah') : (marks ? 'banding' : 'hafs'));
const riwSwitch = (riw) => [['hafs', 'Hafs', "Hafs 'an 'Ashim"], ['syubah', "Syu'bah", "Syu'bah 'an 'Ashim"]].map(([k, l, t]) => {
  const on = (k === 'syubah') === innerIsSyubah(riw);
  return `<button type="button" class="${on ? 'active' : ''}" data-act="riw-sw" data-v="${k}" aria-pressed="${on}" title="${esc(t)}">${esc(l)}</button>`;
}).join('');
// Berkas data lokal disimpan cache-first di perangkat. Untuk berkas yang isinya masih akan ditambah
// (panduan waqaf, keterangan bacaan), naikkan nomor versinya setiap kali isinya berubah.
const localURL = (f, v = 1) => new URL(`${f}?v=${v}`, location.href).href;
const SYUBAH_URL = localURL('syubah.json');
const HAFS_KF_URL = localURL('hafs.json');
const BEDA_URL = localURL('beda-syubah.json');
const BEDA_HAFS_URL = localURL('beda-hafs.json');
// Tata letak Mushaf Madinah 15 baris (604 halaman), per riwayat teks di dalam bingkai.
const PAGES_URL = { hafs: localURL('pages-hafs.json'), syubah: localURL('pages-syubah.json') };
// Waqaf & ibtida' panduan (pasangan per ayat, dicocokkan ke teks yang tampil).
const PANDUAN_URL = localURL('waqaf-panduan.json', 3);
// Keterangan cara baca (dari rujukan guru/buku), dicocokkan ke teks yang tampil.
const KET_URL = localURL('keterangan-bacaan.json', 1);
// Teks DigitalKhatt New Madina per kata (satu satuan per kata teks KFGQPC Hafs / Shouba), untuk huruf halaman
// mushaf "DigitalKhatt". Hanya dimuat bila huruf itu dipilih (tidak termasuk DATA_URLS).
const DK_URL = localURL('dk-hafs.json');
const DK_SY_URL = localURL('dk-syubah.json');
// Huruf halaman Mushaf Madinah memanjang: KFGQPC QCF V2 (Mujamma' Malik Fahd, cetakan 1421 H), satu file huruf
// per halaman (qpc/p1.woff2 … p604.woff2). Setiap kata satu glif yang sudah memanjang sesuai baris cetaknya.
// qpc-hafs.json: kode glif per kata + tata letak barisnya sendiri (cetakan 1421 H; beberapa baris berbeda dari
// pages-hafs.json yang 1441 H, halamannya sama). Hanya Hafs; Syu'bah dan tampilan warna tajwid tetap memakai
// huruf KFGQPC (warna tajwid perlu huruf per huruf, sedangkan di sini satu kata satu glif).
const QPC_URL = localURL('qpc-hafs.json');
const QPC_CACHE = 'alquranku-qpc-v1'; // sama dengan sw.js
const qpcFontURL = (p) => new URL(`qpc/p${p}.woff2`, location.href).href;
// Lebar baris penuh huruf QCF V2 (em), diukur pada 604 halaman: median 15,57; persentil ke-90 15,71; ke-99 15,83.
const QPC_LINE_EM = 15.75;
const DATA_URLS = [SYUBAH_URL, HAFS_KF_URL, BEDA_URL, BEDA_HAFS_URL, PAGES_URL.hafs, PAGES_URL.syubah, PANDUAN_URL, KET_URL];

const ARAB_FONTS = {
  amiri: { label: 'Amiri Quran', css: "'Amiri Quran', 'Scheherazade New', serif" },
  scheherazade: { label: 'Scheherazade New', css: "'Scheherazade New', 'Amiri Quran', serif" },
  // KFGQPC Hafs hanya cocok dengan teksnya sendiri (teks equran.id kehilangan tanda mad ۤ pada huruf ini),
  // jadi pilihan ini sekaligus memakai teks Hafs Mushaf Madinah KFGQPC di tampilan per ayat.
  kfhafs: { label: 'KFGQPC Hafs (teks Mushaf Madinah)', css: "'KFGQPC Hafs', 'Amiri Quran', serif" },
};
// Huruf halaman mushaf (Hafs & Syu'bah). KFGQPC: Hafs = KFGQPC Hafs, Syu'bah = KFGQPC Shouba.
const MUSHAF_FONTS = {
  qpc: 'Mushaf Madinah memanjang (bawaan)',
  kfgqpc: 'KFGQPC — huruf biasa',
  dk: 'DigitalKhatt New Madina',
};
// Nama surah di kepala surah halaman mushaf memakai "Surah name font v1" (QUL/Tarteel, gaya Mushaf
// Madinah 1405 H): teks "surah-icon" → سورة dan "surah001"…"surah114" → nama surah (ligatur).
// Bingkainya dipilih di Pengaturan.
const SH_FRAMES = {
  pita: 'Pita berhias (kisi + bingkai lonjong)',
  lonjong: 'Bingkai lonjong saja',
  polos: 'Pita polos bergaris ganda',
  garis: 'Garis hias kiri-kanan',
};

// Banner nama surah di halaman mushaf: jumlah ayat (kanan) dan tempat turun (kiri, ikon Ka'bah = Makkiyah,
// kubah hijau Masjid Nabawi = Madaniyah). Tempat turun dari data equran.id (Kemenag RI), kecuali Al-Falaq &
// An-Nas = Makkiyah (pilihan pengguna, sama dengan metadata Tanzil dan deskripsi surah Kemenag sendiri; kolom
// tempatTurun equran.id menulis Madinah). Dipakai juga di daftar & info surah supaya seragam.
// Jumlah ayat = jumlah ayat teks KFGQPC (hitungan Kufi, Hafs & Syu'bah sama).
const SURAH_PLACE = 'KDDDDKKDDKKKDKKKKKKKKDKDKKKKKKKKDKKKKKKKKKKKKKDDDKKKKKDKDDDDDDDDDDKKKKKKKKKDKKKKKKKKKKKKKKKKKKKKKDDKKKKKKKKKKDKKKK'; // K = Makkiyah, D = Madaniyah (surah 1..114)
const placeName = (s) => (SURAH_PLACE[s - 1] === 'D' ? 'Madinah' : 'Mekah');
const SURAH_AYAT = (
  '7 286 200 176 120 165 206 75 129 109 123 111 43 52 99 128 111 110 98 135 112 78 118 64 77 227 93 ' +
  '88 69 60 34 30 73 54 45 83 182 88 75 85 54 53 89 59 37 35 38 29 18 45 60 49 62 55 78 96 29 22 24 ' +
  '13 14 11 11 18 12 12 30 52 52 44 28 28 20 56 40 31 50 40 46 42 29 19 36 25 22 17 19 26 30 20 15 ' +
  '21 11 8 8 19 5 8 8 11 11 8 3 9 5 4 7 3 6 3 5 4 5 6'
).split(' ').map(Number);

// Awal setiap juz [surah, ayat] — pembagian standar Mushaf Madinah.
// (Juz 7 dimulai di Al-Ma'idah 82, sesuai tanda ۞ di teks resmi KFGQPC.)
const JUZ_START = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];
// Awal setiap hizb (60 hizb; 1 juz = 2 hizb) [surah, ayat]. Dari metadata Tanzil (CC BY 3.0) dan dicocokkan
// dengan tanda ۞ (awal rub'/seperempat hizb) di teks resmi KFGQPC Hafs & Syu'bah: semua awal hizb yang
// bukan ayat 1 surah bertanda ۞ di teks, dan setiap awal juz jatuh tepat di awal hizb ganjil.
// (Di awal surah tanda ۞ memang tidak dicetak.)
const HIZB_START = [
  [1, 1], [2, 75], [2, 142], [2, 203], [2, 253], [3, 15], [3, 93], [3, 171], [4, 24], [4, 88],
  [4, 148], [5, 27], [5, 82], [6, 36], [6, 111], [7, 1], [7, 88], [7, 171], [8, 41], [9, 34],
  [9, 93], [10, 26], [11, 6], [11, 84], [12, 53], [13, 19], [15, 1], [16, 51], [17, 1], [17, 99],
  [18, 75], [20, 1], [21, 1], [22, 1], [23, 1], [24, 21], [25, 21], [26, 111], [27, 56], [28, 51],
  [29, 46], [31, 22], [33, 31], [34, 24], [36, 28], [37, 145], [39, 32], [40, 41], [41, 47], [43, 24],
  [46, 1], [48, 18], [51, 31], [55, 1], [58, 1], [62, 1], [67, 1], [72, 1], [78, 1], [87, 1],
];
// Awal setiap rub' (seperempat hizb; 240 rub', 4 per hizb) "surah:ayat", untuk tanda di tepi halaman seperti
// Mushaf Madinah (ربع الحزب / نصف الحزب / ثلاثة أرباع الحزب / الحزب / الجزء). Dari metadata Tanzil (CC BY 3.0)
// dan tanda ۞ di teks resmi KFGQPC; satu-satunya selisih (Tanzil 15:50, teks ۞ di 15:49) mengikuti teks.
// Setiap rub' ke-4 = HIZB_START, setiap rub' ke-8 = JUZ_START.
const RUB_START = ('1:1 2:26 2:44 2:60 2:75 2:92 2:106 2:124 2:142 2:158 2:177 2:189 2:203 2:219 2:233 2:243 '
  + '2:253 2:263 2:272 2:283 3:15 3:33 3:52 3:75 3:93 3:113 3:133 3:153 3:171 3:186 4:1 4:12 4:24 4:36 4:58 '
  + '4:74 4:88 4:100 4:114 4:135 4:148 4:163 5:1 5:12 5:27 5:41 5:51 5:67 5:82 5:97 5:109 6:13 6:36 6:59 6:74 '
  + '6:95 6:111 6:127 6:141 6:151 7:1 7:31 7:47 7:65 7:88 7:117 7:142 7:156 7:171 7:189 8:1 8:22 8:41 8:61 9:1 '
  + '9:19 9:34 9:46 9:60 9:75 9:93 9:111 9:122 10:11 10:26 10:53 10:71 10:90 11:6 11:24 11:41 11:61 11:84 '
  + '11:108 12:7 12:30 12:53 12:77 12:101 13:5 13:19 13:35 14:10 14:28 15:1 15:49 16:1 16:30 16:51 16:75 16:90 '
  + '16:111 17:1 17:23 17:50 17:70 17:99 18:17 18:32 18:51 18:75 18:99 19:22 19:59 20:1 20:55 20:83 20:111 21:1 '
  + '21:29 21:51 21:83 22:1 22:19 22:38 22:60 23:1 23:36 23:75 24:1 24:21 24:35 24:53 25:1 25:21 25:53 26:1 '
  + '26:52 26:111 26:181 27:1 27:27 27:56 27:82 28:12 28:29 28:51 28:76 29:1 29:26 29:46 30:1 30:31 30:54 31:22 '
  + '32:11 33:1 33:18 33:31 33:51 33:60 34:10 34:24 34:46 35:15 35:41 36:28 36:60 37:22 37:83 37:145 38:21 '
  + '38:52 39:8 39:32 39:53 40:1 40:21 40:41 40:66 41:9 41:25 41:47 42:13 42:27 42:51 43:24 43:57 44:17 45:12 '
  + '46:1 46:21 47:10 47:33 48:18 49:1 49:14 50:27 51:31 52:24 53:26 54:9 55:1 56:1 56:75 57:16 58:1 58:14 '
  + '59:11 60:7 62:1 63:4 65:1 66:1 67:1 68:1 69:1 70:19 72:1 73:20 75:1 76:19 78:1 80:1 82:1 84:1 87:1 90:1 '
  + '94:1 100:9').split(' ');
const RUB_IDX = new Map(RUB_START.map((k, i) => [k, i]));
// Tulisan tanda tepi rub' ke-i (0 = 1:1): baris-baris Arab (bertumpuk seperti di Mushaf Madinah) + keterangan.
function rubLabel(i) {
  const hz = Math.floor(i / 4) + 1;
  const q = i % 4;
  if (i % 8 === 0) return { ar: ['الجزء', arabDigits(i / 8 + 1), 'الحزب', arabDigits(hz)], id: `Awal Juz ${i / 8 + 1} · Hizb ${hz}` };
  if (q === 0) return { ar: ['الحزب', arabDigits(hz)], id: `Awal Hizb ${hz}` };
  return { ar: [...['ربع', 'نصف', 'ثلاثة أرباع'][q - 1].split(' '), 'الحزب', arabDigits(hz)], id: `Awal ${['¼', '½', '¾'][q - 1]} Hizb ${hz}` };
}
// Kepala halaman (nama surah & juz) mengikuti Mushaf Madinah cetak, dibaca langsung dari gambar halamannya.
// Mushaf Madinah tidak memakai satu rumus tetap, jadi halaman yang memuat lebih dari satu surah dicatat
// satu per satu: halaman → surah di kepala halaman (di juz 30 bisa 2–3 surah). Halaman lain berisi satu
// surah saja. Tata letak Hafs & Syu'bah sama persis, jadi berlaku untuk keduanya.
const HEAD_SURAH = Object.fromEntries((
  '106:5 221:11 235:11 255:14 267:16 293:17 312:20 359:24 385:27 396:28 404:29 434:34 440:36 458:39 '
  + '467:40 489:43 502:46 515:49 520:50 523:51 528:53 531:55 534:56 537:56 545:59 551:61 554:63 564:68 '
  + '566:68 568:69 570:71 575:73 577:75 578:75 580:77 583:78 586:81 587:82 589:84 590:85 591:86.87 592:88 '
  + '593:89 594:90 595:91.92 596:93.94 597:95.96 598:97.98 599:99.100 600:101.102 601:103.104.105 '
  + '602:106.107.108 603:109.110.111 604:112.113.114'
).split(' ').map((x) => { const [p, s] = x.split(':'); return [+p, s.split('.').map(Number)]; }));
// Halaman yang juznya berganti di tengah halaman → juz yang tertulis di kepala halaman Mushaf Madinah.
// (Halaman 62 & 502 sudah menulis juz baru; 121 & 201 masih juz lama.)
const HEAD_JUZ = { 62: 4, 121: 6, 201: 10, 502: 26 };

/* Qari murottal. Hafs: berkas per ayat dari everyayah.com (batas ayat pasti tepat), kecuali Bandar Baleela
   (tidak ada di everyayah): berkas per surah dari mp3quran.net dengan data waktu per ayat (read 217) yang sudah
   dicocokkan dengan jeda bacaan di audionya, dan Badr al-Turki: per surah dari mp3quran.net tanpa data waktu
   (diputar per surah tanpa sorot ayat). Syu'bah: berkas per surah dari mp3quran.net; Ali al-Hudhaifi punya
   data waktu per ayat (read 305) yang juga sudah dicocokkan, qari Syu'bah lain belum punya sehingga diputar per
   surah tanpa sorot ayat. (Data waktu Hafs mp3quran qari lain tidak dipakai: ada yang kurang ayat terakhir,
   label Al-Fatihah bergeser, dan At-Taubah Al-Minshawi meleset ±8 detik mulai ayat 92.)
   grp: kelompok di pilihan qari (QARI_GRP). */
const QARI = {
  'hudhaifi-h': { name: 'Ali al-Hudhaifi', riw: 'hafs', kind: 'ayat', grp: 'nabawi', base: 'https://everyayah.com/data/Hudhaify_128kbps/' },
  sudais: { name: 'Abdurrahman as-Sudais', riw: 'hafs', kind: 'ayat', grp: 'haram', base: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/' },
  muaiqly: { name: 'Maher al-Muaiqly', riw: 'hafs', kind: 'ayat', grp: 'haram', base: 'https://everyayah.com/data/MaherAlMuaiqly128kbps/' },
  dosari: { name: 'Yasser ad-Dosari', riw: 'hafs', kind: 'ayat', grp: 'haram', base: 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/' },
  baleela: { name: 'Bandar Baleela', riw: 'hafs', kind: 'surah', grp: 'haram', base: 'https://cdn.mp3quran.net/audio/bandar-baleela/r1/', read: 217 },
  juhany: { name: 'Abdullah al-Juhany', riw: 'hafs', kind: 'ayat', grp: 'haram', base: 'https://everyayah.com/data/Abdullaah_3awwaad_Al-Juhaynee_128kbps/' },
  turki: { name: 'Badr al-Turki', riw: 'hafs', kind: 'surah', grp: 'haram', base: 'https://cdn.mp3quran.net/audio/badr-turki/r1/' },
  shuraim: { name: 'Saud ash-Shuraim', riw: 'hafs', kind: 'ayat', grp: 'haram', base: 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps/' },
  'ali-jaber': { name: 'Ali Jaber', riw: 'hafs', kind: 'ayat', grp: 'haram', base: 'https://everyayah.com/data/Ali_Jaber_64kbps/' },
  budair: { name: 'Salah al-Budair', riw: 'hafs', kind: 'ayat', grp: 'nabawi', base: 'https://everyayah.com/data/Salah_Al_Budair_128kbps/' },
  qasim: { name: 'Abdulmohsen al-Qasim', riw: 'hafs', kind: 'ayat', grp: 'nabawi', base: 'https://everyayah.com/data/Muhsin_Al_Qasim_192kbps/' },
  ayyub: { name: 'Muhammad Ayyub', riw: 'hafs', kind: 'ayat', grp: 'nabawi', base: 'https://everyayah.com/data/Muhammad_Ayyoub_128kbps/' },
  afasy: { name: 'Mishary al-Afasy', riw: 'hafs', kind: 'ayat', base: 'https://everyayah.com/data/Alafasy_128kbps/' },
  husary: { name: 'Mahmoud Khalil al-Husary', riw: 'hafs', kind: 'ayat', base: 'https://everyayah.com/data/Husary_128kbps/' },
  minshawi: { name: 'Muhammad Siddiq al-Minshawi', riw: 'hafs', kind: 'ayat', base: 'https://everyayah.com/data/Minshawy_Murattal_128kbps/' },
  'hudhaifi-s': { name: 'Ali al-Hudhaifi', riw: 'syubah', kind: 'surah', base: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/', read: 305 },
  deeban: { name: 'Ahmad Deeban', riw: 'syubah', kind: 'surah', base: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r2/' },
  saber: { name: 'Saber Abdulhakam (mujawwad)', riw: 'syubah', kind: 'surah', base: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r7/' },
};
const QARI_GRP = [['haram', 'Imam Masjidil Haram'], ['nabawi', 'Imam Masjid Nabawi'], ['', 'Qari lain']];
const MR_RATES = [0.75, 1, 1.25, 1.5];
const MR_REPS = [1, 2, 3, 5, 10]; // ulang tiap ayat
const MR_GAPS = [0, 2, 5, -1]; // jeda sesudah tiap ayat (detik); -1 = sepanjang ayat itu
const MR_GAP_LBL = { 0: 'Tanpa jeda', 2: '2 detik', 5: '5 detik', '-1': 'Sepanjang ayat' };
const MR_RTIMES = [1, 3, 5, 0]; // ulang rentang; 0 = terus-menerus

// Materi tes tajwid (urutan tampil); namanya dari Tajwid.MATERI (tajwid.js).
const TQ_MAT = ['nun', 'mim', 'gh', 'qal', 'mad', 'sil', 'gr'];

/* ---------------- Penyimpanan ----------------
   Semua data pengguna ada di satu objek agar mudah
   disinkronkan ke server nanti. */
// Permainan di menu Belajar (urutan & nama lengkap di GAMES) dan sumber soalnya:
// jN = juz N, sN = surah N, all = seluruh Al-Qur'an, hf = halaman yang pernah dites hafalan.
const GM_IDS = ['sambung', 'susun', 'kata', 'ayat', 'kilat', 'kuis', 'surah'];
const GM_SRC_RE = /^(?:j(?:[1-9]|[12]\d|30)|s(?:[1-9]|[1-9]\d|10\d|11[0-4])|all|hf)$/;
// Tahfidz: jarak murajaah per tingkat (hari), nilai hafalan, satuan jatah, kunci bagian & cakupan target.
const TF_IV = [1, 3, 7, 14, 30];
const TF_RATE = { b: 'Belum hafal', s: 'Ada salah', l: 'Lancar' };
const TF_UNITS = { baris: 'baris', ayat: 'ayat', hal: 'halaman' };
const TF_KEY_RE = /^(?:h([1-9]\d{0,2})|s([1-9]\d{0,2})\.([1-9]\d{0,2})-([1-9]\d{0,2}))$/; // h582 · s78.1-16
const TF_SC_RE = /^(?:j(?:[1-9]|[12]\d|30)|s(?:[1-9]|[1-9]\d|10\d|11[0-4])|all)$/;
const RK_TARGETS = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120]; // target harian rekap (menit; 0 = tanpa target)
const DEFAULT_SETTINGS = {
  arabSize: 34,
  transSize: 16,
  arabFont: 'amiri',
  mushafFont: 'qpc', // huruf halaman mushaf Hafs & Syu'bah (MUSHAF_FONTS)
  shFrame: 'pita', // bingkai nama surah di halaman mushaf (SH_FRAMES)
  riwayah: 'banding', // Hafs, dengan tanda perbedaan riwayat Syu'bah
  view: 'ayat', // 'ayat' (per ayat + terjemahan) | 'halaman' (halaman mushaf 15 baris)
  pageSpread: 'dua', // layar lebar mendatar: 'dua' (2 halaman berdampingan) | 'satu' (1 halaman)
  showLatin: true,
  showTrans: true,
  showPanduan: true, // tampilkan waqaf & ibtida' panduan
  tajwid: true, // warna tajwid (teks Mushaf Madinah KFGQPC: halaman mushaf & per ayat riwayat bertanda)
  theme: 'auto',
  hfLevel: 'mudah', // tingkat hafalan: 'mudah' | 'sedang' | 'sulit'
  tjMat: ['nun', 'mim', 'gh', 'qal', 'mad', 'sil', 'gr'], // materi tes tajwid (TQ_MAT)
  // Murottal
  mrHafs: 'hudhaifi-h', // qari riwayat Hafs (QARI)
  mrSyubah: 'hudhaifi-s', // qari riwayat Syu'bah (QARI)
  mrRate: 1, // kecepatan
  mrRep: 1, // ulang tiap ayat
  mrGap: 0, // jeda sesudah tiap ayat (MR_GAPS)
  mrFollow: true, // sorot ayat yang dibaca & ikut pindah halaman
  // Jadwal shalat & kalender (falak.js)
  wsMetode: 'kemenag', // metode jadwal shalat: 'kemenag' | 's18' | 'uqura'
  lokasi: null, // { nama, prov, lat, lon, tz, elev?, tw?, gps? } — hanya disimpan di perangkat
  hjAdj: {}, // koreksi awal bulan Hijriah mengikuti rukyat/sidang isbat: { "1448-7": -1 | 1 }
  // Rekap membaca
  rkTarget: 15, // target harian (menit, RK_TARGETS)
  rkKal: 'hijriah', // rekap bulanan & tahunan: 'hijriah' | 'masehi'
  hcKal: 'masehi', // kalender di beranda: 'masehi' | 'hijriah'
  rotAuto: false, // putar tampilan otomatis lewat sensor gerak, walau kunci putar perangkat menyala (v66)
  mjOn: false, // peta masjid terdekat di beranda (memuat data OpenStreetMap) sudah dinyalakan pengguna
  mjPutar: true, // peta masjid ikut berputar mengikuti kompas saat kompas menyala (v73)
  // Permainan & kuis: sumber soal, jumlah soal, arah Tebak ayat ('campur' | 'arti' | 'ayat')
  gm: { src: 'j30', n: 10, dir: 'campur' },
};

function loadState() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { /* abaikan */ }
  raw = raw && typeof raw === 'object' ? raw : {};
  const settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
  if (!['ayat', 'halaman'].includes(settings.view)) settings.view = 'ayat';
  if (!['mudah', 'sedang', 'sulit'].includes(settings.hfLevel)) settings.hfLevel = 'mudah';
  settings.tjMat = Array.isArray(settings.tjMat) ? TQ_MAT.filter((k) => settings.tjMat.includes(k)) : [];
  if (!settings.tjMat.length) settings.tjMat = [...TQ_MAT];
  if (!SH_FRAMES[settings.shFrame]) settings.shFrame = 'pita';
  if (!MUSHAF_FONTS[settings.mushafFont]) settings.mushafFont = 'qpc';
  // v78: huruf Mushaf Madinah memanjang menjadi bawaan; pengguna lama yang memakai bawaan lama (KFGQPC) ikut
  // dipindah sekali. Yang memilih DigitalKhatt tetap.
  if (!settings.mfQpc) { if (settings.mushafFont === 'kfgqpc') settings.mushafFont = 'qpc'; settings.mfQpc = 1; }
  if (!ARAB_FONTS[settings.arabFont]) settings.arabFont = 'amiri';
  if (!['dua', 'satu'].includes(settings.pageSpread)) settings.pageSpread = 'dua';
  if (!QARI[settings.mrHafs] || QARI[settings.mrHafs].riw !== 'hafs') settings.mrHafs = DEFAULT_SETTINGS.mrHafs;
  if (!QARI[settings.mrSyubah] || QARI[settings.mrSyubah].riw !== 'syubah') settings.mrSyubah = DEFAULT_SETTINGS.mrSyubah;
  if (!MR_RATES.includes(settings.mrRate)) settings.mrRate = 1;
  if (!MR_REPS.includes(settings.mrRep)) settings.mrRep = 1;
  if (!MR_GAPS.includes(settings.mrGap)) settings.mrGap = 0;
  settings.mrFollow = settings.mrFollow !== false;
  if (!['kemenag', 's18', 'uqura'].includes(settings.wsMetode)) settings.wsMetode = 'kemenag';
  if (!okLokasi(settings.lokasi)) settings.lokasi = null;
  settings.hjAdj = cleanAdj(settings.hjAdj);
  if (!RK_TARGETS.includes(settings.rkTarget)) settings.rkTarget = DEFAULT_SETTINGS.rkTarget;
  if (!['hijriah', 'masehi'].includes(settings.rkKal)) settings.rkKal = 'hijriah';
  if (!['hijriah', 'masehi'].includes(settings.hcKal)) settings.hcKal = 'masehi';
  settings.mjOn = settings.mjOn === true;
  settings.mjPutar = settings.mjPutar !== false;
  settings.rotAuto = settings.rotAuto === true;
  const g0 = settings.gm && typeof settings.gm === 'object' ? settings.gm : {};
  settings.gm = { src: GM_SRC_RE.test(g0.src) ? g0.src : 'j30', n: [10, 20, 30].includes(g0.n) ? g0.n : 10, dir: ['campur', 'arti', 'ayat'].includes(g0.dir) ? g0.dir : 'campur' };
  return {
    settings,
    bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks : [],
    // Tanda waqaf & ibtida' pribadi: { "surah:ayat": { n, src, w: [idx], i: [idx], t } }
    // idx = urutan kata (0..n-1) dalam teks ayat; n = jumlah kata saat ditandai.
    wb: raw.wb && typeof raw.wb === 'object' ? raw.wb : {},
    // Kemajuan hafalan: { "halaman": { mudah|sedang|sulit: { best, last, t } } } (nilai dalam persen)
    hafalan: raw.hafalan && typeof raw.hafalan === 'object' ? raw.hafalan : {},
    lastHafal: Number.isInteger(raw.lastHafal) ? raw.lastHafal : 0,
    // Tes tajwid per halaman: { "halaman": { best, last, t } } (nilai dalam persen)
    tajwidTes: raw.tajwidTes && typeof raw.tajwidTes === 'object' ? raw.tajwidTes : {},
    lastTajwid: Number.isInteger(raw.lastTajwid) ? raw.lastTajwid : 0,
    lastRead: raw.lastRead || null,
    // Bacaan terakhir yang ditandai sendiri (per ayat): { surah, ayat, namaLatin, page, t }.
    // Hanya berubah saat pengguna menandai; kartu "Lanjutkan membaca" di beranda memakai ini.
    readMark: raw.readMark && raw.readMark.surah && raw.readMark.ayat ? raw.readMark : null,
    // Catatan ayat (mis. catatan dari guru atau pertanyaan untuk guru): { "surah:ayat": { text, nm, t } }
    notes: raw.notes && typeof raw.notes === 'object' ? raw.notes : {},
    // Rekap membaca: { d: { "YYYY-MM-DD": { b, m, t (detik), p: [halaman] } }, kh: { s, p: [halaman], n, h: [{ s, e }] } }
    rekap: cleanRekap(raw.rekap),
    // Skor permainan: { "permainan|sumber": { b (terbaik), l (terakhir), n (berapa kali main), t } }
    // Nilai dalam persen; Tajwid kilat: jumlah jawaban benar dalam 60 detik.
    game: cleanGame(raw.game),
    // Tahfidz: { items: { "h582" | "s78.1-16": {add, st, lv, due, n, last, done, err} }, target, pref }
    tahfidz: cleanTahfidz(raw.tahfidz),
    // Menulis: { h: { "nomor huruf": berapa kali dilatih }, s, a (ayat terakhir), n (kata sekali tulis), g (jiplak) }
    tulis: cleanTulis(raw.tulis),
    updatedAt: raw.updatedAt || 0,
  };
}
// Rekap membaca dari penyimpanan/cadangan: hanya angka & halaman yang sah (dipanggil sebelum modul rekap dimuat).
function cleanRekap(r) {
  const out = { d: {}, kh: { s: Date.now(), p: [], n: 0, h: [] } };
  if (!r || typeof r !== 'object') return out;
  const sec = (x) => (Number.isFinite(x) && x > 0 ? Math.min(86400, Math.round(x)) : 0);
  const pages = (a) => (Array.isArray(a) ? [...new Set(a.filter((p) => Number.isInteger(p) && p >= 1 && p <= 604))].sort((x, y) => x - y) : []);
  if (r.d && typeof r.d === 'object') {
    for (const [k, v] of Object.entries(r.d)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== 'object') continue;
      const e = { b: sec(v.b), m: sec(v.m), t: sec(v.t), p: pages(v.p) };
      if (e.b || e.m || e.t || e.p.length) out.d[k] = e;
    }
  }
  const kh = r.kh;
  if (kh && typeof kh === 'object') {
    out.kh = {
      s: Number.isFinite(kh.s) ? kh.s : Date.now(),
      p: pages(kh.p),
      n: Number.isInteger(kh.n) && kh.n >= 0 ? kh.n : 0,
      h: Array.isArray(kh.h) ? kh.h.filter((x) => x && Number.isFinite(x.s) && Number.isFinite(x.e)).map((x) => ({ s: x.s, e: x.e })) : [],
    };
  }
  return out;
}
function cleanTulis(t) {
  const out = { h: {}, s: 1, a: 1, n: 1, g: true };
  if (!t || typeof t !== 'object') return out;
  if (t.h && typeof t.h === 'object') {
    for (const [k, v] of Object.entries(t.h)) if (/^([1-9]|[12]\d|30)$/.test(k) && Number.isFinite(v) && v > 0) out.h[k] = Math.min(9999, Math.round(v));
  }
  if (Number.isInteger(t.s) && t.s >= 1 && t.s <= 114) out.s = t.s;
  if (Number.isInteger(t.a) && t.a >= 1 && t.a <= 286) out.a = t.a;
  if ([1, 2, 3].includes(t.n)) out.n = t.n;
  out.g = t.g !== false;
  return out;
}
function cleanGame(g) {
  const out = {};
  if (!g || typeof g !== 'object') return out;
  const num = (x, hi) => (Number.isFinite(x) && x >= 0 ? Math.min(hi, Math.round(x)) : 0);
  for (const [k, v] of Object.entries(g)) {
    const [id, src] = k.split('|');
    if (!GM_IDS.includes(id) || !GM_SRC_RE.test(src || '') || !v || typeof v !== 'object') continue;
    out[k] = { b: num(v.b, 999), l: num(v.l, 999), n: num(v.n, 1e6), t: Number.isFinite(v.t) ? v.t : 0 };
  }
  return out;
}
let state = loadState();
function saveState() {
  if (ROT_SHELL) return; // bingkai putar tidak menyimpan: yang menyimpan aplikasi di dalam iframe
  state.updatedAt = Date.now();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* penyimpanan penuh/terblokir */ }
}

/* ---------------- Utilitas ---------------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const arabDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const stripTags = (html) => new DOMParser().parseFromString(String(html || ''), 'text/html').body.textContent || '';

const ICONS = {
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  head: '<path d="M8.6 21v-3.4H6.4a1.8 1.8 0 0 1-1.8-1.8v-2.6l-1.7-.7 1.8-3.2a7.4 7.4 0 0 1 14.2 2.6c0 2.6-1.3 4.6-3 5.9V21"/><circle cx="11.2" cy="10.4" r="1.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  wave: '<path d="M4 10v4M8 6.5v11M12 3.5v17M16 6.5v11M20 10v4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  blank: '<path d="M3 6h18M3 12h5M16 12h5M3 18h12"/><path d="M10 12h4" stroke-dasharray="1.5 2.5"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.2 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  bubble: '<path d="M4 4h16v12H10l-5 4v-4H4z"/><path d="M8 8.5h8M8 12h5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.7-2.4 2.3-2.4 3.8M12 17v.5"/>',
  home: '<path d="M3 11l9-7.5 9 7.5"/><path d="M5.5 9.5V20h5v-6h3v6h5V9.5"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.8"/><path d="M22 9v5.5"/>',
  more: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chart: '<path d="M3 20h18M6 16.5V11M11 16.5V5M16 16.5v-8M20 16.5V13"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  // Waktu shalat di beranda (v59)
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.45 5.45l1.4 1.4M17.15 17.15l1.4 1.4M5.45 18.55l1.4-1.4M17.15 6.85l1.4-1.4"/>',
  'ws-fajr': '<path d="M2.75 17h18.5M6.5 20.5h11"/><path d="M8.25 17a3.75 3.75 0 0 1 7.5 0"/><path d="M12 8.25v2.25M6.6 10.9l1.35 1.25M17.4 10.9l-1.35 1.25"/>',
  sunrise: '<path d="M2.75 19h18.5"/><path d="M7.25 19a4.75 4.75 0 0 1 9.5 0"/><path d="M12 3.25v6.5M9.25 6l2.75-2.75L14.75 6"/>',
  sunset: '<path d="M2.75 19h18.5"/><path d="M7.25 19a4.75 4.75 0 0 1 9.5 0"/><path d="M12 3.25v6.5M9.25 7l2.75 2.75L14.75 7"/>',
  'ws-asr': '<circle cx="12" cy="11.25" r="3.75"/><path d="M3 19.5h18"/><path d="M12 3.5v1.5M6 6.1l1.05 1.05M18 6.1l-1.05 1.05M3.75 11.25h1.5M18.75 11.25h1.5"/>',
  'ws-night': '<path d="M16.5 16A7 7 0 1 1 8.5 6a5.5 5.5 0 0 0 8 10z"/><path d="M18 3.25v3.5M16.25 5h3.5M20.5 9.75v2.5M19.25 11h2.5"/>',
  timer: '<circle cx="12" cy="13.5" r="7.25"/><path d="M12 13.5V10M9.75 2.75h4.5"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  settings: '<path d="M3.5 7h8.75M17.75 7h2.75M3.5 17h2.75M11.75 17h8.75"/><circle cx="15" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  'chev-left': '<path d="M15 18l-6-6 6-6"/>',
  'chev-down': '<path d="M6 9l6 6 6-6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
  minus: '<path d="M5 12h14"/>',
  map: '<path d="M9 4L3.5 6.5v13L9 17l6 3 5.5-2.5v-13L15 7z"/><path d="M9 4v13M15 7v13"/>',
  kabah: '<path d="M12 3.25l8 3.5v10.5l-8 3.5-8-3.5V6.75z"/><path d="M4 6.75l8 3.5 8-3.5M12 10.25v10.5"/><path d="M4 10.5l8 3.5 8-3.5"/>',
  shield: '<path d="M12 3.25l7.25 2.75v5.5c0 4.5-3 7.75-7.25 9.25-4.25-1.5-7.25-4.75-7.25-9.25V6z"/><path d="M9 12l2.25 2.25L15.25 10"/>',
  mosque: '<path d="M5 20v-6.5a7 7 0 0 1 14 0V20"/><path d="M3 20h18M12 3.5v3"/><path d="M10 20v-3a2 2 0 0 1 4 0v3"/>',
  route: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M9.5 14v-2.5a1 1 0 0 1 1-1h4M12.7 8.5l2 2-2 2"/>',
  expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
  'chev-right': '<path d="M9 18l6-6-6-6"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  'bookmark-on': '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" fill="currentColor"/>',
  // Bacaan terakhir (batas baca): pita pembatas ramping berujung belah (beda dari penanda/bookmark yang lebar).
  readmark: '<path d="M8.5 2.75h7v18.5L12 17.6l-3.5 3.65z"/>',
  'readmark-on': '<path d="M8.5 2.75h7v18.5L12 17.6l-3.5 3.65z" fill="currentColor"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  pen: '<path d="M13.5 20.25h6.75"/><path d="M15.9 3.9a2.2 2.2 0 0 1 3.1 0l1.1 1.1a2.2 2.2 0 0 1 0 3.1L8.6 19.6l-4.85 1.1 1.1-4.85z"/><path d="M14 5.8l4.2 4.2"/>',
  // Halaman mushaf: 2 halaman terbuka, 3 baris di tiap sisi.
  page: '<path d="M12 6.4C10.1 5.1 7.5 4.5 3.5 4.7v13.6c4-.2 6.6.4 8.5 1.7 1.9-1.3 4.5-1.9 8.5-1.7V4.7c-4-.2-6.6.4-8.5 1.7zM12 6.4V20"/><path d="M6 9.1h3.5M6 12.35h3.5M6 15.6h3.5M14.5 9.1H18M14.5 12.35H18M14.5 15.6H18"/>',
  // Tampilan per ayat: 3 baris (baris terakhir lebih pendek, rata kanan, agar tak mirip ikon menu).
  ayat: '<path d="M4 6.5h16M4 12h16M8.5 17.5H20"/>',
  // Hafalan: lampu menyala (3 sinar), beda dari lampu "Bantuan" yang polos.
  lamp: '<path d="M9.75 18.25h4.5M10.6 21h2.8"/><path d="M12 6.75a4.6 4.6 0 0 0-2.7 8.3c.45.35.7.85.7 1.45v.25h4v-.25c0-.6.25-1.1.7-1.45A4.6 4.6 0 0 0 12 6.75z"/><path d="M12 2.5V4M6.3 4.9l1.05 1.05M17.7 4.9l-1.05 1.05"/>',
  // Tandai waqaf & ibtida': bendera segitiga.
  flag: '<path d="M5.75 21.25V3.25"/><path d="M5.75 4.25l13.5 5.25-13.5 5.25z"/>',
  dots: '<circle cx="5.5" cy="12" r="1.35" fill="currentColor"/><circle cx="12" cy="12" r="1.35" fill="currentColor"/><circle cx="18.5" cy="12" r="1.35" fill="currentColor"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  // Catatan ayat: kertas catatan berlipat di sudut.
  note: '<path d="M4 4h16v11l-5 5H4z"/><path d="M15 20v-5h5"/><path d="M8 9h8M8 13h5"/>',
  text: '<path d="M4 6h16M4 10h16M4 14h10M4 18h7"/>',
  // Murottal
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  // Tombol Murottal di bilah alat: play bergaris dengan isi tipis.
  'play-o': '<path d="M7.25 4.4v15.2L20 12z" fill="currentColor" fill-opacity=".16"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/>',
  'skip-prev': '<path d="M18.5 5.5v13L9 12z" fill="currentColor"/><path d="M5.5 5.5v13"/>',
  'skip-next': '<path d="M5.5 5.5v13L15 12z" fill="currentColor"/><path d="M18.5 5.5v13"/>',
  headphones: '<path d="M3.75 16.5V12a8.25 8.25 0 0 1 16.5 0v4.5"/><rect x="3.75" y="13.25" width="4.5" height="7.25" rx="1.75"/><rect x="15.75" y="13.25" width="4.5" height="7.25" rx="1.75"/>',
  rotate: '<rect x="3.25" y="9.25" width="8.5" height="12" rx="1.9"/><path d="M9 4.25h3.75a7.5 7.5 0 0 1 7.5 7.5v2.5"/><path d="M17.4 11.6l2.85 2.9 2.85-2.9"/>',
  repeat: '<path d="M17 2.5l3.5 3.5L17 9.5"/><path d="M3.5 11.5V10a4 4 0 0 1 4-4h13"/><path d="M7 21.5L3.5 18 7 14.5"/><path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13"/>',
  download: '<path d="M12 3.5v11.5M7 10.5l5 5 5-5"/><path d="M4.5 20.5h15"/>',
  // Jadwal shalat
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  // Rekap membaca
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  flame: '<path d="M12 21.5c3.9 0 6.5-2.6 6.5-6.2 0-3-1.8-5.2-3.7-7-.3 1.8-1.2 3-2.3 3.5.2-3.2-1.2-6.2-3.5-8.3.1 3.7-4 6.2-4 11.8 0 3.6 3 6.2 7 6.2z"/>',
  locate: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>',
};
const icon = (name) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
// Tombol bilah alat bacaan: ikon + label pendek (tampil di layar lebar) + label panjang (tampil di
// menu "Lainnya" di HP). attrs memuat data-act/href, aria-label, title.
function rtBtn(ic, lbl, attrs, long = lbl, on = false) {
  const a = /\bhref=/.test(attrs);
  const tag = a ? 'a' : 'button';
  return `<${tag} class="icon-btn rt${on ? ' on' : ''}"${a ? '' : ' type="button"'} ${attrs}>${icon(ic)}<span class="lbl">${lbl}</span><span class="lbl-l">${long}</span></${tag}>`;
}
const RT_SET = rtBtn('settings', 'Pengaturan', 'data-act="settings" aria-label="Pengaturan" title="Pengaturan"');
const RT_SEP = '<span class="rt-sep" aria-hidden="true"></span>';
// Putar tampilan (v60): 90° ke kanan → ke kiri → normal, tanpa mengubah rotasi perangkat.
const rotLbl = () => (rotOn() ? 'Putar tampilan lagi (sedang diputar)' : 'Putar tampilan (tanpa memutar perangkat)');
const rtRot = () => rtBtn('rotate', 'Putar', `data-act="rot" aria-pressed="${rotOn()}" aria-label="${rotLbl()}" title="${rotLbl()}"`, 'Putar tampilan', rotOn());
// Di halaman selain bacaan tombol hanya muncul saat tampilan sedang diputar, supaya selalu bisa dikembalikan
// (di dalam bingkai tombolnya selalu ada, tetapi disembunyikan CSS selama tampilan tidak diputar).
const rotMain = () => (ROT_IN ? `<button type="button" class="icon-btn on rot-main" data-act="rot" aria-pressed="true" aria-label="Putar tampilan lagi (sedang diputar)" title="Putar tampilan lagi (sedang diputar)">${icon('rotate')}</button>` : '');

let toastTimer = null;
function toast(msg, ms = 2200) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/* ---------------- Data ----------------
   Cache-first: data surah tidak berubah, jadi sekali
   diunduh langsung tersimpan untuk dipakai offline. */
const mem = new Map();
async function getJSON(path) {
  if (mem.has(path)) return mem.get(path);
  const url = API + path;
  const hasCache = 'caches' in window;
  let json = null;
  if (hasCache) {
    try { const hit = await caches.match(url); if (hit) json = await hit.json(); } catch (e) { /* abaikan */ }
  }
  if (!json) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (hasCache) {
      try { const c = await caches.open(DATA_CACHE); await c.put(url, res.clone()); } catch (e) { /* abaikan */ }
    }
    json = await res.json();
  }
  if (!json || !json.data) throw new Error('Data tidak valid');
  mem.set(path, json.data);
  return json.data;
}

// Berkas data lokal (teks KFGQPC), cache-first agar bisa dibaca offline.
const localMem = new Map();
async function getLocal(url) {
  if (localMem.has(url)) return localMem.get(url);
  const hasCache = 'caches' in window;
  let json = null;
  if (hasCache) {
    try { const hit = await caches.match(url); if (hit) json = await hit.json(); } catch (e) { /* abaikan */ }
  }
  if (!json) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (hasCache) {
      try { const c = await caches.open(DATA_CACHE); await c.put(url, res.clone()); } catch (e) { /* abaikan */ }
    }
    json = await res.json();
  }
  localMem.set(url, json);
  return json;
}
const mushafText = async (url) => {
  const j = await getLocal(url);
  if (!j || !Array.isArray(j.s) || j.s.length !== 114) throw new Error('Data teks tidak valid');
  return j.s;
};
let syubahData = null;
async function getSyubah() {
  syubahData = await mushafText(SYUBAH_URL);
  return syubahData;
}

// Data & huruf halaman QCF V2. Huruf tiap halaman dimuat sebagai FontFace (disimpan service worker di
// QPC_CACHE); paling banyak QPC_KEEP huruf halaman dipegang di memori, yang paling lama tak dipakai dilepas.
async function qpcData() {
  const j = await getLocal(QPC_URL);
  if (!j || !Array.isArray(j.s) || j.s.length !== 114 || !Array.isArray(j.p) || j.p.length !== 604) throw new Error('Data huruf Mushaf Madinah tidak valid');
  return j;
}
const QPC_KEEP = 12;
const qpcFaces = new Map(); // halaman -> { face, ready: Promise<boolean> }
function qpcFace(p) {
  if (!(p >= 1 && p <= 604) || typeof FontFace === 'undefined') return Promise.resolve(false);
  let f = qpcFaces.get(p);
  if (f) { qpcFaces.delete(p); qpcFaces.set(p, f); return f.ready; }
  const face = new FontFace(`qpc-p${p}`, `url("${qpcFontURL(p)}") format("woff2")`, { display: 'block' });
  f = { face, ready: face.load().then(() => { document.fonts.add(face); return true; }).catch(() => { qpcFaces.delete(p); return false; }) };
  qpcFaces.set(p, f);
  for (const [k, v] of qpcFaces) {
    if (qpcFaces.size <= QPC_KEEP) break;
    if (k === p || (pageCur && pageCur.ps && pageCur.ps.includes(k))) continue;
    document.fonts.delete(v.face);
    qpcFaces.delete(k);
  }
  return f.ready;
}
let qpcWarned = false;

// Penanda akhir ayat pada font KFGQPC: U+FC00 + (nomor ayat - 1).
const kfgqpcMark = (no) => String.fromCodePoint(0xFC00 + no - 1);

/* ---------------- Tampilan & pengaturan ---------------- */
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
function applySettings() {
  const s = state.settings;
  const r = document.documentElement;
  r.style.setProperty('--arab-size', s.arabSize + 'px');
  r.style.setProperty('--trans-size', s.transSize + 'px');
  r.style.setProperty('--arab-font', (ARAB_FONTS[s.arabFont] || ARAB_FONTS.amiri).css);
  r.dataset.shFrame = SH_FRAMES[s.shFrame] ? s.shFrame : 'pita';
  r.dataset.theme = s.theme;
  r.classList.toggle('hide-latin', !s.showLatin);
  r.classList.toggle('hide-trans', !s.showTrans);
  r.dataset.riwayah = s.riwayah;
  const dark = s.theme === 'dark' || (s.theme === 'auto' && darkQuery.matches);
  $('meta[name="theme-color"]').setAttribute('content', dark ? '#0c1211' : '#f7f6f2');
}
darkQuery.addEventListener('change', applySettings);

/* ---------------- Router ---------------- */
const app = $('#app');
let routeSeq = 0;
let current = null; // { n, data } saat membaca surah
let pageCur = null; // { p, first: [surah, ayat] } saat membaca per halaman
let pageFocus = null; // "surah:ayat" yang disorot setelah pindah ke tampilan halaman
let readObserver = null;
let lastReadTimer = null;

function route() {
  if (ROT_SHELL) return;
  rkTick(); // waktu sampai di sini dicatat untuk halaman sebelumnya
  rkVis = [];
  rkLive = null;
  setTimeout(rkTick, 0);
  const seq = ++routeSeq;
  document.body.classList.remove('ay-spot'); spotHlCard = null; // sorotan ayat dihitung ulang setelah tampilan baru
  if (MR.followNav) MR.followNav = false; else if (MR.on) MR.userNavAt = Date.now();
  stopQuiz();
  tq = null;
  gmStop();
  tfStop();
  tlStop();
  if (bedaOpen) closeWordSheet();
  closeNavSheet();
  toggleChrome(false); // pindah halaman: bilah alat kembali tersembunyi
  if (readObserver) { readObserver.disconnect(); readObserver = null; }
  clearTimeout(lastReadTimer);
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const tbk = tbFor(parts);
  navNote(parts, tbk);
  tbSet(tbk);
  // Memilih ayat bacaan terakhir tetap aktif saat berpindah antar halaman mushaf saja.
  if (readPick && parts[0] !== 'hal') setReadPick(false);
  if (parts[0] === 'surah') {
    const n = parseInt(parts[1], 10);
    const a = parseInt(parts[2], 10) || 0;
    if (n >= 1 && n <= 114) {
      if (state.settings.view === 'halaman') { current = null; if (markMode) setMarkMode(false); return openPageFor(n, a || 1, seq); }
      return renderSurah(n, a, seq);
    }
  }
  current = null;
  // Mode tandai tetap aktif saat berpindah antar halaman mushaf.
  if (markMode && parts[0] !== 'hal') setMarkMode(false);
  if (markMode) closeWordSheet();
  if (parts[0] === 'hal') {
    const p = parseInt(parts[1], 10);
    if (p >= 1 && p <= 604) {
      if (state.settings.view !== 'halaman') { state.settings.view = 'halaman'; saveState(); }
      return renderPage(p, seq);
    }
  }
  if (parts[0] === 'hafalan' && parts[1]) {
    const p = parseInt(parts[1], 10);
    if (p >= 1 && p <= 604) return renderPage(p, seq, true);
  }
  pageCur = null;
  if (parts[0] === 'tajwid' && parts[1]) {
    const p = parseInt(parts[1], 10);
    if (p >= 1 && p <= 604) return renderTajwidTes(p, seq);
  }
  if (parts[0] === 'main' && GAMES[parts[1]]) return renderGame(parts[1], seq);
  if (parts[0] === 'tahfidz' && parts[1]) return renderTahfidzSesi(parts[1], seq);
  if (parts[0] === 'menulis' && parts[1]) return renderTulis(parts, seq);
  if (parts[0] === 'waktu') return renderWaktu(seq);
  if (parts[0] === 'rekap') return renderRekap(seq);
  if (parts[0] === 'doa') return renderDoa(parts, seq);
  if (tbk === 'baca') return renderBacaan(NAV.b, seq);
  if (tbk === 'belajar') return renderBelajar(blSub(parts), seq);
  if (tbk === 'lainnya') return renderLainnya();
  renderBeranda();
}
window.addEventListener('hashchange', route);

function errorBox(msg) {
  return `<div class="empty"><p>${esc(msg)}</p><button class="btn" data-act="retry">Coba lagi</button></div>`;
}

/* ---------------- Menu utama: Bacaan · Beranda · Belajar · Lainnya ----------------
   Menu bawah tampil di halaman utama serta halaman jadwal & rekap; disembunyikan saat membaca, menghafal
   dan tes (layar penuh untuk bacaan). Di layar lebar menu pindah menjadi lajur di sisi kiri. */
const TB_TABS = [['baca', 'Bacaan', 'book'], ['beranda', 'Beranda', 'home'], ['belajar', 'Belajar', 'cap'], ['lainnya', 'Lainnya', 'more']];
const BACA_TABS = { surah: 'Surah', juz: 'Juz', halaman: 'Halaman', penanda: 'Penanda' };
// Menu asal (tujuan tombol kembali) & pilihan terakhir di Bacaan; bertahan selama tab browser terbuka.
const NAV = (() => {
  try {
    const v = JSON.parse(sessionStorage.getItem('alquranku:nav'));
    if (v && typeof v.m === 'string' && /^#\/[a-z/]*$/.test(v.m) && BACA_TABS[v.b]) return v;
  } catch (e) { /* abaikan */ }
  return { m: '#/', b: 'surah' };
})();
function navSave() { try { sessionStorage.setItem('alquranku:nav', JSON.stringify(NAV)); } catch (e) { /* abaikan */ } }
const navBack = () => NAV.m;
const bacaHref = (k) => (k === 'surah' ? '#/baca' : `#/baca/${k}`);
const tbOf = (hash) => { const p = hash.replace(/^#\/?/, '').split('/')[0]; return ['baca', 'belajar', 'lainnya'].includes(p) ? p : 'beranda'; };
// Menu yang aktif untuk alamat ini; null = layar penuh (menu disembunyikan).
function tbFor(parts) {
  const [p0, p1] = parts;
  if (p0 === 'main') return GAMES[p1] ? null : 'belajar'; // permainan: layar penuh
  if (p0 === 'tahfidz') return p1 ? null : 'belajar'; // sesi menghafal: layar penuh
  if (p0 === 'menulis') return p1 ? null : 'belajar'; // latihan menulis: layar penuh
  if (p0 === 'doa') return parts[2] ? null : 'beranda'; // satu bacaan doa: layar penuh
  const num = (hi) => { const v = parseInt(p1, 10); return v >= 1 && v <= hi; };
  if (p0 === 'surah' && num(114)) return null;
  if ((p0 === 'hal' || p0 === 'tajwid' || p0 === 'hafalan') && num(604)) return null;
  if (p0 === 'baca' || p0 === 'juz' || p0 === 'penanda') return 'baca'; // #/juz & #/penanda: alamat lama
  if (p0 === 'belajar' || p0 === 'hafalan') return 'belajar'; // #/hafalan: alamat lama
  if (p0 === 'lainnya') return 'lainnya';
  if (p0 === 'waktu' || p0 === 'rekap') return tbOf(NAV.m); // halaman turunan: menu asalnya tetap menyala
  return 'beranda';
}
// Catat menu utama yang sedang dibuka (untuk tombol kembali & tombol Bacaan di menu bawah).
function navNote(parts, tbk) {
  if (!tbk || parts[0] === 'waktu' || parts[0] === 'rekap') return;
  if (tbk === 'baca') {
    NAV.b = parts[0] === 'baca' ? (BACA_TABS[parts[1]] ? parts[1] : 'surah') : BACA_TABS[parts[0]] ? parts[0] : 'surah';
    NAV.m = bacaHref(NAV.b);
  } else if (tbk === 'belajar') NAV.m = `#/belajar${blSub(parts) ? `/${blSub(parts)}` : ''}`;
  else NAV.m = tbk === 'beranda' ? '#/' : `#/${tbk}`;
  navSave();
}
function tbSet(k) {
  let bar = $('#tabbar');
  if (!bar) {
    bar = document.createElement('nav');
    bar.id = 'tabbar';
    bar.className = 'tabbar';
    bar.setAttribute('aria-label', 'Menu utama');
    document.body.insertBefore(bar, $('#toast'));
  }
  bar.innerHTML = TB_TABS.map(([key, label, ic]) => {
    const href = key === 'baca' ? bacaHref(NAV.b) : key === 'beranda' ? '#/' : `#/${key}`;
    return `<a href="${href}" class="${key === k ? 'on' : ''}"${key === k ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`;
  }).join('');
  bar.hidden = !k;
  document.body.classList.toggle('tb-on', !!k);
}

function mainTop(title, sub, extra = '', logo = false) {
  return `
    <header class="topbar">
      <div class="brand">${logo ? `<span class="logo">${icon('book')}</span>` : ''}
        <div><h1>${title}</h1><p>${sub}</p></div>
      </div>${extra}${rotMain()}
    </header>`;
}
const appFoot = () => `
      <footer class="app-foot">
        <p>${COPYRIGHT}</p>
        <p>Teks &amp; terjemahan: equran.id · Riwayat Syu'bah &amp; Mushaf Madinah: KFGQPC</p>
      </footer>`;
const aboutHTML = () => `
      <p class="source">Teks Hafs, Latin &amp; terjemahan Kemenag RI:
        <a href="https://equran.id" target="_blank" rel="noopener">equran.id</a>.
        Teks Mushaf Madinah Hafs &amp; Syu'bah: KFGQPC Uthmanic Hafs v0.18 &amp; Shouba v0.8 (Mujamma' Malik Fahd).
        Huruf halaman Mushaf Madinah memanjang: KFGQPC QCF V2 (Mujamma' Malik Fahd), data kata dari api.quran.com.</p>
      <p class="copyright"><span data-act="dev-tap">Al-Qur'anku ${APP_VERSION}</span><br>${COPYRIGHT}</p>`;

// Kartu lanjut membaca. Bacaan terakhir yang ditandai sendiri didahulukan; tanpa tanda, posisi terakhir
// dibuka (otomatis). Membuka #/surah/s/a: di tampilan halaman, ayatnya menyala sekali.
function contHTML(sm) {
  const lr = state.lastRead, rm = state.readMark;
  const cls = `continue${sm ? ' sm' : ''}`;
  if (rm) return `
      <a class="${cls}" href="#/surah/${rm.surah}/${rm.ayat}">
        <span class="continue-label">${icon('readmark-on')} Bacaan terakhir</span>
        <strong>${esc(rm.namaLatin)} · Ayat ${rm.ayat}</strong>
        <span>${rm.page ? `Halaman ${rm.page}` : ''}</span>
        ${icon('chev-right')}
      </a>`;
  if (lr) {
    const pg = lr.page && state.settings.view === 'halaman';
    return `
      <a class="${cls}" href="${pg ? `#/hal/${lr.page}` : `#/surah/${lr.surah}/${lr.ayat}`}">
        <span class="continue-label">Lanjutkan membaca</span>
        <strong>${esc(lr.namaLatin)}</strong>
        <span>${pg ? `Halaman ${lr.page}` : `Ayat ${lr.ayat}`}</span>
        ${icon('chev-right')}
      </a>`;
  }
  return sm ? '' : `
      <a class="${cls}" href="#/baca">
        <span class="continue-label">Mulai membaca</span>
        <strong>Daftar surah</strong>
        <span>Pilih surah, juz, atau halaman</span>
        ${icon('chev-right')}
      </a>`;
}

// Pengingat puasa: hari ini (sampai Maghrib) dan besok, dari tanda hari di kalender Hijriah.
function pzHTML() {
  if (!hasFalak()) return '';
  const n = wsNow();
  const at = (dn) => {
    const [y, m, d] = Falak.ymdOfDayNum(dn);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return { dow, tags: hjTags(Falak.hijri(y, m, d, hjAdj), dow) };
  };
  const j = wsJadwal(n.dn);
  const lewat = !!j && j.maghrib !== null && n.min >= j.maghrib;
  const t = at(n.dn), b = at(n.dn + 1);
  const out = [];
  if (t.tags.length && !lewat) out.push(['Hari ini', t.tags]);
  if (b.tags.length) out.push([`Besok (${HARI[b.dow]})`, b.tags]);
  if (!out.length) return '';
  return `
      <a class="pz-card" href="#/waktu">${icon('moon')}
        <span>${out.map(([w, tags]) => `<span><b>${w}:</b> ${tags.map((x) => esc(x[1])).join(' · ')}</span>`).join('')}</span>
        ${icon('chev-right')}
      </a>`;
}

/* ---------------- Beranda ---------------- */
function renderBeranda() {
  document.title = "Al-Qur'anku";
  hcCal = null; hcHj = null; hcSel = null;
  // Jam shalat tersusun ke bawah, lalu kalender bulanan langsung di bawahnya (v59).
  app.innerHTML = `${mainTop("Al-Qur'anku", "Riwayat Hafs dan Syu'bah", '', true)}
    <main class="wrap home">
      ${hasFalak() ? `<div id="ws-home">${wsHomeHTML()}</div>` : ''}
      ${ahHTML()}
      ${doaHomeHTML()}
      ${hasFalak() ? `<h2 class="bl-h">Kalender</h2>
      <section id="hc-cal" aria-label="Kalender">${hcCalHTML()}</section>` : ''}
      <div id="qb-box">${qbHTML()}</div>
      <div id="mj-box">${mjHTML()}</div>
      <div id="pz-box">${pzHTML()}</div>
      ${tfHomeCardHTML()}
      ${contHTML()}
      ${rkCardHTML()}
      ${appFoot()}
    </main>`;
  window.scrollTo(0, 0);
  if ($('#ws-home')) wsStart();
  if (qbLive) qbStart();
  mjInit();
  ahLoad();
}

/* ---------------- Doa & Dzikir (v84; Dzikir Petang v85; Doa Kegiatan Sehari-hari v86; Haji & Umrah v87; Dzikir & Doa Shalat v88; Bacaan Ruqyah v89; Doa Karena Sebab v90; Doa Pilihan v91; Dzikir Setiap Saat v92; Dzikir Setelah Shalat v93; Ketika Dalam Perjalanan v94; Musibah dan Kesempitan v95) ----------------
   Kumpulan doa & dzikir. Isinya disalin persis dari Bekal Islam (bekalislam.online): judul, jumlah bacaan, teks Arab,
   latin, arti, penjelasan & referensi. Masih uji coba: hanya terbuka di mode pengembang sampai ada izin pemakaian
   dari pemilik isinya. Satu berkas data per kumpulan (doa/<id>.json); bacaan berpindah dengan Sebelumnya/Berikutnya,
   geser kiri/kanan, atau tombol panah. */
const DOA_SETS = [
  { id: 'dzikir-pagi', t: 'Dzikir Pagi', ic: 'sunrise', n: 19, home: true, url: localURL('doa/dzikir-pagi.json', 2) },
  { id: 'dzikir-petang', t: 'Dzikir Petang', ic: 'sunset', n: 17, home: true, url: localURL('doa/dzikir-petang.json', 1) },
  { id: 'doa-kegiatan', t: 'Doa Kegiatan Sehari-hari', ic: 'home', n: 22, url: localURL('doa/doa-kegiatan.json', 2) },
  { id: 'doa-haji-umrah', t: 'Doa Haji & Umrah', ic: 'kabah', n: 14, url: localURL('doa/doa-haji-umrah.json', 1) },
  { id: 'dzikir-doa-shalat', t: 'Dzikir & Doa Shalat', ic: 'mosque', n: 16, url: localURL('doa/dzikir-doa-shalat.json', 1) },
  { id: 'bacaan-ruqyah', t: 'Bacaan Ruqyah', ic: 'shield', n: 9, url: localURL('doa/bacaan-ruqyah.json', 1) },
  { id: 'doa-karena-sebab', t: 'Doa Karena Sebab', ic: 'bubble', n: 32, url: localURL('doa/doa-karena-sebab.json', 1) },
  { id: 'doa-pilihan', t: 'Doa Pilihan', ic: 'heart', n: 55, url: localURL('doa/doa-pilihan.json', 1) },
  { id: 'dzikir-setiap-saat', t: 'Dzikir Setiap Saat', ic: 'timer', n: 7, url: localURL('doa/dzikir-setiap-saat.json', 1) },
  { id: 'dzikir-setelah-shalat', t: 'Dzikir Setelah Shalat', ic: 'mosque', n: 12, url: localURL('doa/dzikir-setelah-shalat.json', 1) },
  { id: 'ketika-dalam-perjalanan', t: 'Ketika Dalam Perjalanan', ic: 'route', n: 6, url: localURL('doa/ketika-dalam-perjalanan.json', 1) },
  { id: 'musibah-dan-kesempitan', t: 'Musibah dan Kesempitan', ic: 'help', n: 8, url: localURL('doa/musibah-dan-kesempitan.json', 1) },
];
const doaSet = (id) => DOA_SETS.find((s) => s.id === id);
const doaTile = (s) => blTile(`href="#/doa/${s.id}/1"`, s.ic, esc(s.t), `${s.n} bacaan`);
function doaHomeHTML() {
  if (!devOn()) return '';
  return `<h2 class="bl-h">Doa &amp; Dzikir</h2>
      <div class="bl-grid">
        ${DOA_SETS.filter((s) => s.home).map(doaTile).join('')}
        ${blTile('href="#/doa"', 'list', 'Semua doa', `${DOA_SETS.length} kumpulan · uji coba`)}
      </div>`;
}
const doaTop = (back, label, h, p) => `
    <header class="topbar">
      <a class="icon-btn" href="${back}" aria-label="${label}">${icon('back')}</a>
      <div class="top-title"><h1>${h}</h1><p>${p}</p></div>
    </header>`;
async function renderDoa(parts, seq) {
  if (!devOn()) { location.replace('#/'); return; }
  const set = parts[1] && doaSet(parts[1]);
  if (!set) {
    document.title = "Doa & Dzikir — Al-Qur'anku";
    app.innerHTML = `${doaTop('#/', 'Kembali', 'Doa &amp; Dzikir', 'Kumpulan doa &amp; dzikir · uji coba')}
    <main class="wrap">
      <div class="bl-grid">${DOA_SETS.map(doaTile).join('')}</div>
      <p class="hint dz-soon">Kumpulan doa lainnya menyusul.</p>
      ${appFoot()}
    </main>`;
    window.scrollTo(0, 0);
    return;
  }
  document.title = `${set.t} — Al-Qur'anku`;
  app.innerHTML = `${doaTop('#/doa', 'Kembali', esc(set.t), 'Memuat…')}<main class="wrap"><div class="loading">Memuat…</div></main>`;
  let data;
  try { data = await getLocal(set.url); }
  catch (e) {
    if (seq === routeSeq) $('main').innerHTML = errorBox('Bacaan belum bisa dimuat. Periksa koneksi internet.');
    return;
  }
  if (seq !== routeSeq) return;
  const n = parseInt(parts[2], 10);
  if (n >= 1 && n <= data.d.length) doaItem(set, data.d, n);
  else doaList(set, data.d);
}
function doaList(set, d) {
  app.innerHTML = `${doaTop('#/doa', 'Kembali', esc(set.t), `${d.length} bacaan`)}
    <main class="wrap">
      <div class="list dz-list">${d.map((it, i) => `
        <a class="row" href="#/doa/${set.id}/${i + 1}">
          <span class="badge"><span>${i + 1}</span></span>
          <span class="row-main"><strong>${esc(it.t)}</strong>${it.r || it.j || it.g ? `<small>${esc(it.r || it.j || it.g)}</small>` : (it.v && !it.vb ? `<small>${it.v.length} bacaan</small>` : '')}</span>
          ${icon('chev-right')}
        </a>`).join('')}
      </div>
      <p class="dz-src">Sumber: <a href="https://bekalislam.online/dzikir-doa" target="_blank" rel="noopener">Bekal Islam</a></p>
      ${appFoot()}
    </main>`;
  window.scrollTo(0, 0);
}
// Kata Arab di tengah kalimat Indonesia memakai huruf Arab aplikasi.
const doaTxt = (s) => esc(s).replace(/[\u0600-\u06ff](?:[\u0600-\u06ff\s]*[\u0600-\u06ff])?/g, (m) => `<span class="dz-in" lang="ar" dir="rtl">${m}</span>`);
const doaBlocks = (b) => b.map(([k, s]) => (k === 'ar' ? `<p class="dz-ar2" lang="ar" dir="rtl">${esc(s)}</p>` : `<p>${doaTxt(s)}</p>`)).join('');
const doaCat = (n) => (n ? `<p class="dz-cat">${icon('help')}<span>${doaTxt(n)}</span></p>` : '');
// Satu bacaan yang punya beberapa versi (it.v): tiap versi punya teks Arab, latin, arti & catatan sendiri.
const doaVersi = (it) => (it.v || []).map((v, i) => `
        <section class="dz-v">
          <h3 class="dz-vn">${v.h ? esc(v.h) : it.vb ? `${esc(it.vb)} ${i + 1}` : `<span>${i + 1}</span>`}</h3>
          ${v.k ? `<p class="dz-ket">${esc(v.k)}</p>` : ''}
          ${v.ar ? `<p class="dz-ar" lang="ar" dir="rtl">${esc(v.ar)}</p>` : ''}
          ${v.lt ? `<p class="dz-lt">${esc(v.lt)}</p>` : ''}
          ${v.tr ? `<p class="dz-tr">${doaTxt(v.tr)}</p>` : ''}
          ${doaCat(v.n)}
        </section>`).join('');
function doaItem(set, d, n) {
  const it = d[n - 1], N = d.length, base = `#/doa/${set.id}`;
  document.title = `${it.t} — ${set.t} — Al-Qur'anku`;
  app.innerHTML = `${doaTop(base, `Daftar ${esc(set.t)}`, esc(set.t), `Bacaan ${n} dari ${N}`)}
    <main class="wrap dz-page" id="dz-main">
      <article class="dz-card">
        <h2 class="dz-t">${esc(it.t)}</h2>
        ${it.g ? `<p class="dz-r">${esc(it.g)}</p>` : ''}
        ${it.r ? `<p class="${it.r.length > 48 ? 'dz-ket' : 'dz-r'}">${esc(it.r)}</p>` : ''}
        ${it.ar ? `<p class="dz-ar" lang="ar" dir="rtl">${esc(it.ar)}</p>` : ''}
        ${it.lt ? `<p class="${it.ar ? 'dz-lt' : 'dz-tr'}">${esc(it.lt)}</p>` : ''}
        ${it.tr ? `<p class="dz-tr">${doaTxt(it.tr)}</p>` : ''}
        ${doaVersi(it)}
        ${it.go ? `<a class="btn dz-go" href="${esc(it.go[0])}">${icon('book')}<span>${esc(it.go[1])}</span></a>` : ''}
        ${doaCat(it.n)}
      </article>
      ${it.s && it.s.length ? `<details class="dz-more"><summary>Penjelasan ${icon('chev-down')}</summary>
        ${it.s.map((s) => `${s.h ? `<h3>${esc(s.h)}</h3>` : ''}${doaBlocks(s.b)}`).join('')}</details>` : ''}
      ${it.ref && it.ref.length ? `<details class="dz-more"><summary>Referensi ${icon('chev-down')}</summary>${doaBlocks(it.ref)}</details>` : ''}
      <p class="dz-src">Sumber: <a href="https://bekalislam.online/dzikir-doa" target="_blank" rel="noopener">Bekal Islam</a></p>
    </main>
    <nav class="dz-nav" aria-label="Pindah bacaan">
      <a class="btn" data-dz="prev" ${n > 1 ? `href="${base}/${n - 1}"` : 'aria-disabled="true"'}>${icon('chev-left')}<span>Sebelumnya</span></a>
      <a class="dz-pos" href="${base}" aria-label="Bacaan ${n} dari ${N}, buka daftar">${n} / ${N}</a>
      <a class="btn primary" data-dz="next" href="${n < N ? `${base}/${n + 1}` : base}">${n < N ? `<span>Berikutnya</span>${icon('chev-right')}` : `<span>Selesai</span>${icon('check')}`}</a>
    </nav>`;
  window.scrollTo(0, 0);
  // Pindah bacaan mengganti alamat (bukan menambah riwayat): tombol kembali tetap ke daftar.
  $('.dz-nav').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-dz]');
    if (!a) return;
    e.preventDefault();
    if (a.getAttribute('href')) location.replace(a.getAttribute('href'));
  });
  let sx = 0, sy = 0, st = 0;
  const m = $('#dz-main');
  m.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
  m.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Date.now() - st > 600 || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    if (window.getSelection && String(window.getSelection())) return; // sedang memilih teks
    doaGo(dx < 0 ? 'next' : 'prev');
  }, { passive: true });
}
function doaGo(dir) {
  const a = $(`.dz-nav a[data-dz="${dir}"]`);
  if (a && a.getAttribute('href') && !(dir === 'next' && a.getAttribute('href') === location.hash.replace(/\/\d+$/, ''))) location.replace(a.getAttribute('href'));
}
document.addEventListener('keydown', (e) => {
  if (!$('.dz-nav') || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
  if (e.key === 'ArrowRight') doaGo('next');
  else if (e.key === 'ArrowLeft') doaGo('prev');
});

/* ---------------- Bacaan ---------------- */
async function renderBacaan(tab, seq) {
  document.title = "Bacaan — Al-Qur'anku";
  const pc = penandaCount();
  const v = state.settings.view;
  app.innerHTML = `${mainTop('Bacaan', 'Al-Qur&#39;an &amp; terjemahan Kemenag', `
      <button class="icon-btn" data-act="settings" aria-label="Pengaturan bacaan" title="Pengaturan bacaan">${icon('settings')}</button>`)}
    <main class="wrap">
      ${contHTML(true)}
      <nav class="tabs" aria-label="Pilihan bacaan">
        ${Object.entries(BACA_TABS).map(([k, label]) => `
          <a href="${bacaHref(k)}" class="${k === tab ? 'active' : ''}"${k === tab ? ' aria-current="page"' : ''}>${label}${
            k === 'penanda' && pc ? ` <span class="count">${pc}</span>` : ''}</a>`).join('')}
      </nav>
      ${tab === 'surah' || tab === 'juz' ? `
      <div class="seg view-seg" role="group" aria-label="Cara baca">
        <button type="button" class="${v === 'ayat' ? 'active' : ''}" data-act="view-set" data-v="ayat" aria-pressed="${v === 'ayat'}" title="Per ayat, dengan terjemahan">${icon('ayat')} Per ayat</button>
        <button type="button" class="${v === 'halaman' ? 'active' : ''}" data-act="view-set" data-v="halaman" aria-pressed="${v === 'halaman'}" title="Per halaman Mushaf Madinah 15 baris">${icon('page')} Per halaman</button>
      </div>` : ''}
      ${tab === 'surah' ? `
        <label class="search">${icon('search')}
          <input id="q" type="search" placeholder="Cari surah, isi terjemahan, 2:255, hal 50" autocomplete="off" enterkeyhint="search" aria-label="Cari surah atau kata dalam terjemahan">
        </label>` : ''}
      <div id="list" class="list"><div class="loading">Memuat…</div></div>
      ${appFoot()}
    </main>`;
  window.scrollTo(0, 0);

  if (tab === 'penanda') return renderBookmarks();
  if (tab === 'halaman') return renderHalTab();

  let list;
  try { list = await getJSON('/surat'); }
  catch (e) {
    if (seq === routeSeq) $('#list').innerHTML = errorBox('Daftar surah belum bisa dimuat. Periksa koneksi internet.');
    return;
  }
  if (seq !== routeSeq) return;
  // Mode per halaman: tampilkan nomor halaman awal surah/juz.
  homePages = null;
  if (state.settings.view === 'halaman') {
    try { homePages = (await getLayout('hafs')).where; } catch (e) { homePages = null; }
    if (seq !== routeSeq) return;
  }

  if (tab === 'juz') return renderJuz(list);

  const q = $('#q');
  if (tsBack) q.value = tsBack.q; // kembali dari ayat hasil pencarian: kata cari dipulihkan
  renderSurahList(list, q.value);
  if (tsBack && !tsWanted(q.value)) tsBack = null;
  q.addEventListener('input', () => { tsBack = null; renderSurahList(list, q.value); });
  $('#list').addEventListener('click', (e) => { if (e.target.closest('a.row.ay')) tsBack = { q: q.value, y: window.scrollY }; });
  q.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const first = $('#list a.row');
    if (first) location.hash = first.getAttribute('href');
  });
}

// Pilihan "Halaman": 604 halaman Mushaf Madinah per juz. Hijau = sudah dibaca di putaran khatam ini.
function renderHalTab() {
  const box = $('#list');
  box.classList.remove('list');
  const kh = new Set(state.rekap.kh.p);
  const lp = state.lastRead && state.lastRead.page;
  box.innerHTML = `
    <div class="hl-go">
      <label>Buka halaman <input id="hl-page" type="number" min="1" max="604" inputmode="numeric" placeholder="1–604" aria-label="Nomor halaman"></label>
      <button type="button" class="btn primary" data-act="hl-go">${icon('page')} Buka</button>
    </div>
    <p class="hint hl-key"><span class="hl-p rd">1</span> sudah dibaca di putaran khatam ini${lp ? ` · <span class="hl-p cur">${lp}</span> terakhir dibuka` : ''}</p>
    ${RK_JUZ_PAGES.map((s, i) => {
      const e = (RK_JUZ_PAGES[i + 1] || 605) - 1;
      let c = '';
      for (let p = s; p <= e; p++) c += `<a href="#/hal/${p}" class="hl-p${kh.has(p) ? ' rd' : ''}${p === lp ? ' cur' : ''}">${p}</a>`;
      return `<section class="hl-juz"><h3>Juz ${i + 1}</h3><div class="hl-grid">${c}</div></section>`;
    }).join('')}`;
  $('#hl-page').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('[data-act="hl-go"]').click(); });
}

/* ---------------- Belajar ---------------- */
// Sub-halaman Belajar: #/belajar/hafalan (tes hafalan per halaman), #/belajar/tajwid (tes hukum tajwid),
// #/belajar/menulis (latihan menulis; latihannya sendiri di #/menulis/h/N dan #/menulis/a/S/A).
const blSub = (parts) => (parts[0] === 'hafalan' ? 'hafalan' : parts[0] === 'tahfidz' ? 'tahfidz' : parts[0] === 'menulis' ? 'menulis' : parts[0] === 'belajar' && ['hafalan', 'tajwid', 'tahfidz', 'menulis', 'makhraj'].includes(parts[1]) ? parts[1] : '');
function renderBelajar(sub, seq) {
  if (sub === 'tahfidz') return renderTahfidzHome(seq);
  if (sub === 'menulis') return renderTulisHome(seq);
  if (sub === 'makhraj') { // makhraj.js; uji coba, hanya mode pengembang
    if (devOn()) return renderMakhraj();
    location.replace('#/belajar');
    return;
  }
  if (sub) {
    const hf = sub === 'hafalan';
    document.title = `${hf ? 'Tes hafalan' : 'Tes hukum tajwid'} — Al-Qur'anku`;
    app.innerHTML = `
    <header class="topbar">
      <a class="icon-btn" href="#/belajar" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1>${hf ? 'Tes hafalan' : 'Tes hukum tajwid'}</h1><p>${hf ? 'Per halaman mushaf' : `${TQ_N} soal per halaman · riwayat Hafs`}</p></div>
    </header>
    <main class="wrap"><div id="list"></div>${appFoot()}</main>`;
    window.scrollTo(0, 0);
    return renderHafalanHome(seq, sub);
  }
  document.title = "Belajar — Al-Qur'anku";
  app.innerHTML = `${mainTop('Belajar', 'Hafalan, tajwid, menulis, kuis &amp; game')}
    <main class="wrap bl-page">
      <h2 class="bl-h">Hafalan</h2>
      <div class="bl-grid">
        ${blTile('href="#/belajar/tahfidz"', 'mic', 'Tahfidz', tfDueList().length ? `<b class="bl-due">${tfDueList().length} murajaah hari ini</b>` : 'menghafal &amp; murajaah')}
        ${blTile('href="#/belajar/hafalan"', 'lamp', 'Tes hafalan', 'per halaman')}
        ${gmTile('sambung')}${gmTile('susun')}${gmTile('kata')}${gmTile('ayat')}
      </div>
      <h2 class="bl-h">Tajwid</h2>
      <div class="bl-grid">
        ${devOn() ? blTile('href="#/belajar/makhraj"', 'head', 'Makhraj huruf', '<b class="bl-due">uji coba</b>') : ''}
        ${blTile('href="#/belajar/tajwid"', 'list', 'Tes tajwid', `${TQ_N} soal per halaman`)}
        ${gmTile('kilat')}
      </div>
      <h2 class="bl-h">Menulis</h2>
      <div class="bl-grid">
        ${blTile('href="#/belajar/menulis"', 'pen', 'Huruf hijaiyah', Object.keys(state.tulis.h).length ? `${Object.keys(state.tulis.h).length} dari ${TL_HURUF.length} dilatih` : 'menulis huruf')}
        ${blTile(`href="#/menulis/a/${state.tulis.s}/${Math.min(state.tulis.a, SURAH_AYAT[state.tulis.s - 1])}"`, 'ayat', 'Kata &amp; ayat', 'menulis potongan ayat')}
      </div>
      <h2 class="bl-h">Kuis &amp; game</h2>
      <div class="bl-grid">${gmTile('kuis')}${gmTile('surah')}</div>
      <div id="gm-scores"></div>
      ${appFoot()}
    </main>`;
  window.scrollTo(0, 0);
  gmScores();
}

/* ---------------- Ayat hari ini (v65) ----------------
   Kartu di beranda: satu ayat pilihan tiap hari. Teks Arab & terjemahannya diambil dari data aplikasi sendiri
   (tidak ada yang diketik ulang). Daftar ini hanya memuat ayat yang terjemahannya utuh bila dibaca sendirian;
   tiap ayat sudah diperiksa satu per satu. Hadits menyusul setelah daftarnya dikirim pengguna. */
const AH_LIST = ('2:152 2:153 2:183 2:186 2:261 2:263 3:92 3:102 3:104 3:139 3:185 3:200 4:59 4:86 5:8 6:59 7:31 7:55 7:56 ' +
  '7:180 7:199 7:204 7:205 9:119 10:57 10:62 11:6 11:114 14:7 14:40 15:9 16:18 16:43 16:90 16:97 16:125 16:128 17:23 ' +
  '17:32 17:36 17:37 17:53 17:70 17:82 18:46 20:114 20:132 21:35 21:87 22:77 23:1 23:115 25:63 29:2 29:45 29:57 29:69 ' +
  '30:21 31:14 31:17 31:18 33:21 33:56 33:70 39:10 40:60 41:30 41:34 42:30 42:36 47:7 49:10 49:13 50:16 51:56 54:17 ' +
  '55:60 59:18 62:9 63:9 64:16 66:6 93:11 94:6 99:7 99:8').split(' ').map((r) => r.split(':').map(Number));
let ahOff = 0; // "Ayat lain": geser dari ayat hari ini; kembali ke ayat hari ini saat aplikasi dibuka lagi
let ahSeq = 0;
const ahDay = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
// Langkah 37 (tidak punya faktor bersama dengan panjang daftar): hari berurutan tidak jatuh di surah yang sama.
const ahPick = () => AH_LIST[((ahDay() + ahOff) * 37) % AH_LIST.length];
function ahHTML() {
  return `<h2 class="bl-h">Ayat hari ini</h2>
      <section class="ah-card" id="ah-card" aria-label="Ayat hari ini"><p class="ah-wait">Memuat ayat…</p></section>`;
}
async function ahLoad() {
  if (!$('#ah-card')) return;
  const my = ++ahSeq;
  const [s, a] = ahPick();
  const inner = gmInner(), fc = gmFont(inner);
  let ar = '', tr = '', nm = '';
  try { ar = (await mushafText(inner === 'syubah' ? SYUBAH_URL : HAFS_KF_URL))[s - 1][a - 1] || ''; } catch (e) { /* teks belum tersedia */ }
  try {
    const d = await getJSON(`/surat/${s}`);
    nm = d.namaLatin || '';
    tr = stripTags((d.ayat[a - 1] || {}).teksIndonesia).replace(/\s+/g, ' ').trim();
  } catch (e) { /* terjemahan surah ini belum tersimpan & tidak ada internet */ }
  const box = $('#ah-card');
  if (my !== ahSeq || !box) return;
  if (!nm) nm = tlNm(s);
  if (!ar && !tr) {
    box.innerHTML = `<p class="ah-wait">Ayat hari ini belum bisa dimuat. Periksa koneksi internet.</p>
        <div class="ah-foot"><button type="button" class="btn sm" data-act="ah-retry">Coba lagi</button></div>`;
    return;
  }
  box.innerHTML = `${ar ? `<p class="ah-ar ${fc}" lang="ar" dir="rtl">${esc(ar)}${gmEnd(a, fc)}</p>` : ''}
        ${tr ? `<p class="ah-tr">${esc(tr)}</p>` : '<p class="ah-wait">Terjemahan tampil saat ada internet.</p>'}
        <div class="ah-foot">
          <a class="ah-ref" href="#/surah/${s}/${a}" title="Buka ayat ini">${icon('book')}<span>${esc(nm)} · ayat ${a}</span>${icon('chev-right')}</a>
          <button type="button" class="icon-btn" data-act="ah-next" aria-label="Tampilkan ayat lain" title="Ayat lain">${icon('shuffle')}</button>
        </div>`;
}

/* ---------------- Menulis (v65) ----------------
   Latihan menulis dengan jari atau stylus: huruf hijaiyah (tunggal, di awal, di tengah, di akhir) serta kata &
   potongan ayat. Contoh tampil samar untuk dijiplak, atau kecil di pojok untuk disalin sendiri.
   Petunjuk urutan & arah goresan BELUM ada: menunggu contoh dari pengguna — jangan dikarang. */
// [huruf, nama, sambung]: 1 = bersambung ke dua arah · 0 = tidak disambung ke huruf sesudahnya · -1 = berdiri sendiri
const TL_HURUF = [
  ['ا', 'Alif', 0], ['ب', 'Ba', 1], ['ت', 'Ta', 1], ['ث', 'Tsa', 1], ['ج', 'Jim', 1], ['ح', 'Ha', 1], ['خ', 'Kha', 1],
  ['د', 'Dal', 0], ['ذ', 'Dzal', 0], ['ر', 'Ra', 0], ['ز', 'Zai', 0], ['س', 'Sin', 1], ['ش', 'Syin', 1], ['ص', 'Shad', 1],
  ['ض', 'Dhad', 1], ['ط', 'Tha', 1], ['ظ', 'Zha', 1], ['ع', "'Ain", 1], ['غ', 'Ghain', 1], ['ف', 'Fa', 1], ['ق', 'Qaf', 1],
  ['ك', 'Kaf', 1], ['ل', 'Lam', 1], ['م', 'Mim', 1], ['ن', 'Nun', 1], ['و', 'Wau', 0], ['ه', 'Ha', 1], ['لا', 'Lam alif', 0],
  ['ء', 'Hamzah', -1], ['ي', 'Ya', 1],
];
const TL_TW = 'ـ'; // garis sambung (tatwil)
function tlForms(i) {
  const [c, , j] = TL_HURUF[i - 1];
  const f = [['Tunggal', c]];
  if (j === 1) f.push(['Di awal', c + TL_TW], ['Di tengah', TL_TW + c + TL_TW]);
  if (j >= 0) f.push(['Di akhir', TL_TW + c]);
  return f.map(([label, text]) => ({ label, text }));
}
const tlNm = (s, list) => { const su = (list || mem.get('/surat') || []).find((x) => x.nomor === s); return su ? su.namaLatin : `Surah ${s}`; };
const tlSurahOpts = (s, list) => Array.from({ length: 114 }, (_, i) => `<option value="${i + 1}"${i + 1 === s ? ' selected' : ''}>${i + 1}. ${esc(tlNm(i + 1, list))}</option>`).join('');
const tlAyatOpts = (s, a) => Array.from({ length: SURAH_AYAT[s - 1] }, (_, i) => `<option value="${i + 1}"${i + 1 === a ? ' selected' : ''}>Ayat ${i + 1}</option>`).join('');
function tlMerge(t) {
  const c = cleanTulis(t), h = state.tulis.h;
  for (const [k, v] of Object.entries(c.h)) h[k] = Math.max(h[k] || 0, v);
}

function renderTulisHome(seq) {
  document.title = "Menulis — Al-Qur'anku";
  const t = state.tulis;
  const s = t.s, a = Math.min(t.a, SURAH_AYAT[s - 1]);
  const inner = gmInner();
  app.innerHTML = `
    <header class="topbar">
      <a class="icon-btn" href="#/belajar" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1>Menulis</h1><p>Huruf hijaiyah, kata &amp; potongan ayat</p></div>
    </header>
    <main class="wrap tl-home">
      <h2 class="bl-h">Huruf hijaiyah</h2>
      <div class="tl-grid" dir="rtl">${TL_HURUF.map(([c, nm], i) => `
        <a class="tl-tile${t.h[i + 1] ? ' done' : ''}" href="#/menulis/h/${i + 1}" aria-label="Menulis huruf ${esc(nm)}${t.h[i + 1] ? ' (sudah dilatih)' : ''}"><span class="tl-c" lang="ar">${c}</span><small dir="ltr">${esc(nm)}</small></a>`).join('')}
      </div>
      <h2 class="bl-h">Kata &amp; potongan ayat</h2>
      <div class="tl-pick">
        <label>Surah <select id="tl-s">${tlSurahOpts(s)}</select></label>
        <label>Mulai dari <select id="tl-a">${tlAyatOpts(s, a)}</select></label>
        <button type="button" class="btn primary" data-act="tl-go">${icon('pen')} Mulai menulis</button>
        <p class="tl-note">Teks mengikuti riwayat yang sedang dipakai (${inner === 'syubah' ? "Syu'bah" : 'Hafs'}). Ayat ditulis kata demi kata, atau dua–tiga kata sekaligus.</p>
      </div>
      ${appFoot()}
    </main>`;
  window.scrollTo(0, 0);
  $('#tl-s').addEventListener('change', (e) => { $('#tl-a').innerHTML = tlAyatOpts(+e.target.value || 1, 1); });
  if (!mem.has('/surat')) {
    getJSON('/surat').then((list) => {
      const el = $('#tl-s');
      if (seq === routeSeq && el) el.innerHTML = tlSurahOpts(+el.value || s, list);
    }).catch(() => { /* nama surah menyusul saat ada internet */ });
  }
}

let tl = null; // latihan yang sedang terbuka
let tlEnd = false; // datang dari "Sebelumnya": mulai di bagian terakhir
function tlStop() {
  if (tl && tl.ro) tl.ro.disconnect();
  tl = null;
}
async function renderTulis(parts, seq) {
  const kind = parts[1] === 'h' || parts[1] === 'a' ? parts[1] : '';
  const x = parseInt(parts[2], 10), y = parseInt(parts[3], 10) || 1;
  const ok = kind === 'h' ? x >= 1 && x <= TL_HURUF.length : kind === 'a' && x >= 1 && x <= 114 && y >= 1 && y <= SURAH_AYAT[x - 1];
  const fromEnd = tlEnd;
  tlEnd = false;
  if (!ok) { location.replace('#/belajar/menulis'); return; }
  const t = state.tulis;
  const o = { kind, x, y, pi: 0, pieces: [], words: null, fc: '', strokes: [], cur: null, ro: null, w: 0, h: 0, u: 100, d: 1, lw: 4 };
  const top = (h1, sub) => `
    <header class="topbar">
      <a class="icon-btn" href="#/belajar/menulis" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1 id="tl-h1">${esc(h1)}</h1><p>${esc(sub)}</p></div>
    </header>`;
  let h1, sub;
  if (kind === 'h') {
    h1 = `Huruf ${TL_HURUF[x - 1][1]}`;
    sub = `Huruf ${x} dari ${TL_HURUF.length}`;
    o.pieces = tlForms(x);
  } else {
    const inner = gmInner();
    o.fc = gmFont(inner);
    h1 = `${tlNm(x)} · ayat ${y}`;
    sub = `Riwayat ${inner === 'syubah' ? "Syu'bah" : 'Hafs'}`;
    let T = null;
    try { T = await mushafText(inner === 'syubah' ? SYUBAH_URL : HAFS_KF_URL); } catch (e) { /* ditangani di bawah */ }
    if (seq !== routeSeq) return;
    o.words = T ? gmWords(T[x - 1][y - 1] || '').map(gmClean).filter(Boolean) : [];
    if (!o.words.length) {
      document.title = "Menulis — Al-Qur'anku";
      app.innerHTML = `${top(h1, sub)}<main class="wrap">${errorBox('Teks ayat belum bisa dimuat.')}</main>`;
      return;
    }
    if (t.s !== x || t.a !== y) { t.s = x; t.a = y; saveState(); }
  }
  document.title = `${h1} — Menulis — Al-Qur'anku`;
  app.innerHTML = `${top(h1, sub)}
    <main class="wrap tl-wrap">
      <div id="tl-top"></div>
      <div class="tl-board${t.g ? '' : ' off'}" id="tl-board">
        <div class="tl-guide" lang="ar" dir="rtl" aria-hidden="true"><span id="tl-gt"></span></div>
        <canvas id="tl-cv" role="img" aria-label="Bidang menulis"></canvas>
      </div>
      <div class="tl-tools">
        <button type="button" class="btn sm" data-act="tl-undo" aria-label="Urungkan goresan terakhir" title="Urungkan">${icon('undo')}<span class="tl-tx">Urungkan</span></button>
        <button type="button" class="btn sm" data-act="tl-clear" aria-label="Hapus semua tulisan" title="Hapus">${icon('trash')}<span class="tl-tx">Hapus</span></button>
        <button type="button" class="btn sm" id="tl-gbtn" data-act="tl-guide" aria-pressed="${t.g}" title="Contoh samar untuk dijiplak">${icon('eye')} Jiplak</button>
      </div>
      <div class="tl-nav">
        <button type="button" class="btn" data-act="tl-prev" aria-label="Sebelumnya">${icon('chev-left')}<span class="tl-lbl">Sebelumnya</span></button>
        <span id="tl-pos"></span>
        <button type="button" class="btn primary" data-act="tl-next">Berikutnya ${icon('chev-right')}</button>
      </div>
      <p class="tl-note" id="tl-note"></p>
    </main>`;
  window.scrollTo(0, 0);
  tl = o;
  if (kind === 'a') tlChunks();
  o.pi = fromEnd ? o.pieces.length - 1 : 0;
  tlBind($('#tl-cv'));
  tlShow();
  o.ro = new ResizeObserver(() => tlSize());
  o.ro.observe($('#tl-board'));
  tlSize();
  // Huruf contoh bisa baru selesai dimuat sesudah tampil: ukur ulang.
  if (document.fonts && document.fonts.ready) requestAnimationFrame(() => document.fonts.ready.then(() => { if (tl === o) { tlFit(); tlPaint(); } }));
  if (kind === 'a' && !mem.has('/surat')) {
    getJSON('/surat').then((list) => { if (tl === o && $('#tl-h1')) $('#tl-h1').textContent = `${tlNm(x, list)} · ayat ${y}`; }).catch(() => { /* abaikan */ });
  }
}
// Potongan ayat: n kata sekali tulis.
function tlChunks() {
  const n = state.tulis.n, w = tl.words;
  tl.pieces = [];
  for (let i = 0; i < w.length; i += n) tl.pieces.push({ from: i, to: Math.min(w.length, i + n), text: w.slice(i, i + n).join(' ') });
}
function tlSetN(n) {
  if (!tl || tl.kind !== 'a' || ![1, 2, 3].includes(n) || n === state.tulis.n) return;
  const at = tl.pieces[tl.pi].from;
  state.tulis.n = n;
  saveState();
  tlChunks();
  tl.pi = Math.max(0, tl.pieces.findIndex((p) => at >= p.from && at < p.to));
  tlShow();
}
function tlTop() {
  const box = $('#tl-top');
  if (!box) return;
  if (tl.kind === 'h') {
    box.innerHTML = tl.pieces.length > 1 ? `
      <div class="seg tl-seg" role="group" aria-label="Bentuk huruf">${tl.pieces.map((p, i) => `
        <button type="button" class="${i === tl.pi ? 'active' : ''}" data-act="tl-f" data-v="${i}" aria-pressed="${i === tl.pi}">${p.label}</button>`).join('')}
      </div>` : '';
    return;
  }
  const p = tl.pieces[tl.pi], n = state.tulis.n;
  box.innerHTML = `
      <div class="seg tl-seg" role="group" aria-label="Banyak kata sekali tulis">${[1, 2, 3].map((k) => `
        <button type="button" class="${k === n ? 'active' : ''}" data-act="tl-n" data-v="${k}" aria-pressed="${k === n}">${k} kata</button>`).join('')}
      </div>
      <p class="tl-ayat ${tl.fc}" lang="ar" dir="rtl">${tl.words.map((w, i) => `<span${i >= p.from && i < p.to ? ' class="on"' : ''}>${esc(w)}</span>`).join(' ')}</p>`;
  const c = $('.tl-ayat'), on = $('.tl-ayat .on');
  if (c && on) c.scrollTop = on.offsetTop - (c.clientHeight - on.offsetHeight) / 2;
}
// Tampilkan bagian yang sedang ditulis (bidang dikosongkan).
function tlShow() {
  if (!tl || !$('#tl-gt')) return;
  const p = tl.pieces[tl.pi];
  tl.strokes = [];
  tl.cur = null;
  tlTop();
  const g = $('#tl-gt');
  g.textContent = p.text;
  g.className = tl.kind === 'a' ? tl.fc : 'tl-hf';
  $('#tl-pos').textContent = tl.kind === 'h'
    ? (tl.pieces.length > 1 ? `${p.label} · ${tl.pi + 1}/${tl.pieces.length}` : p.label)
    : (p.to - p.from > 1 ? `Kata ${p.from + 1}–${p.to} dari ${tl.words.length}` : `Kata ${p.from + 1} dari ${tl.words.length}`);
  const tips = [];
  if (tl.kind === 'h' && TL_HURUF[tl.x - 1][2] === 0) tips.push('Huruf ini tidak disambung ke huruf sesudahnya.');
  tips.push(state.tulis.g
    ? 'Tulis dengan jari atau stylus di atas contoh yang samar. Matikan Jiplak untuk menulis sendiri.'
    : 'Tulis sendiri dengan jari atau stylus; contohnya ada di pojok. Nyalakan Jiplak untuk menulis di atas contoh.');
  $('#tl-note').textContent = tips.join(' ');
  tlFit();
  tlPaint();
  tlBtns();
}
function tlBtns() {
  if (!tl) return;
  const none = !tl.strokes.length;
  const first = tl.pi === 0 && (tl.kind === 'h' ? tl.x === 1 : tl.x === 1 && tl.y === 1);
  const last = tl.pi === tl.pieces.length - 1 && (tl.kind === 'h' ? tl.x === TL_HURUF.length : tl.x === 114 && tl.y === SURAH_AYAT[113]);
  const set = (act, dis) => { const b = $(`[data-act="${act}"]`); if (b) b.disabled = dis; };
  set('tl-undo', none);
  set('tl-clear', none);
  set('tl-prev', first);
  const nx = $('[data-act="tl-next"]');
  if (nx) nx.innerHTML = last ? `Selesai ${icon('check')}` : `Berikutnya ${icon('chev-right')}`;
}
// Ukuran & letak contoh: sebesar mungkin, seluruhnya masuk bidang, dan tintanya (bukan kotak barisnya) tepat di
// tengah. Tinta diukur lewat kanvas; garis dasar tulisan diukur lewat penanda tak terlihat di ujung teks.
// Ukuran huruf contoh juga menjadi satuan goresan (tl.u), jadi tulisan selalu ikut membesar/mengecil bersama contoh.
function tlFit() {
  const b = $('#tl-board'), g = $('#tl-gt');
  if (!tl || !b || !g) return;
  const off = b.classList.contains('off');
  const bw = b.clientWidth, bh = b.clientHeight;
  if (!bw || !bh) return;
  g.style.transform = '';
  let m = null;
  try {
    const c = document.createElement('canvas').getContext('2d');
    c.font = `100px ${getComputedStyle(g).fontFamily}`;
    c.direction = 'rtl';
    c.textAlign = 'center';
    m = c.measureText(g.textContent);
    if (!(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > 0) || !(m.actualBoundingBoxLeft + m.actualBoundingBoxRight > 0)) m = null;
  } catch (e) { m = null; }
  let fs;
  if (m) {
    const iw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, ih = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    fs = Math.min(bh * (tl.kind === 'h' ? 0.8 : 0.42), (100 * 0.76 * bw) / iw, (100 * 0.62 * bh) / ih);
  } else if (!off) {
    g.style.fontSize = '100px';
    fs = Math.min(bh * (tl.kind === 'h' ? 0.44 : 0.3), (100 * bw * 0.86) / (g.getBoundingClientRect().width || 1));
  } else fs = Math.min(bw, bh) * 0.3;
  fs = Math.max(26, fs);
  tl.u = fs;
  tl.lw = Math.max(3.5, Math.min(8, fs * 0.04));
  if (off) { g.style.fontSize = ''; return; }
  g.style.fontSize = `${fs.toFixed(1)}px`;
  if (!m) return;
  const k = fs / 100;
  const mk = document.createElement('i');
  mk.style.cssText = 'display:inline-block;width:0;height:0';
  g.appendChild(mk);
  const base = mk.getBoundingClientRect().top - b.getBoundingClientRect().top - b.clientTop;
  mk.remove();
  const dy = bh / 2 - (base + ((m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) * k) / 2);
  const dx = (-(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) * k) / 2;
  g.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
}
function tlSize() {
  const cv = $('#tl-cv');
  if (!tl || !cv) return;
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  tl.d = Math.min(3, window.devicePixelRatio || 1);
  tl.w = w;
  tl.h = h;
  cv.width = Math.round(w * tl.d);
  cv.height = Math.round(h * tl.d);
  tlFit();
  tlPaint();
}
// Titik goresan: [x, y, tebal]; x & y dihitung dari tengah bidang dalam satuan tl.u (ukuran huruf contoh).
const tlX = (p) => tl.w / 2 + p[0] * tl.u;
const tlY = (p) => tl.h / 2 + p[1] * tl.u;
function tlCtx() {
  const cv = $('#tl-cv');
  if (!cv) return null;
  const c = cv.getContext('2d');
  c.setTransform(tl.d, 0, 0, tl.d, 0, 0);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#1c2824';
  return c;
}
function tlDot(c, p) {
  c.beginPath();
  c.arc(tlX(p), tlY(p), (tl.lw * p[2]) / 2, 0, Math.PI * 2);
  c.fill();
}
function tlSeg(c, p, q) {
  c.lineWidth = (tl.lw * (p[2] + q[2])) / 2;
  c.beginPath();
  c.moveTo(tlX(p), tlY(p));
  c.lineTo(tlX(q), tlY(q));
  c.stroke();
}
function tlPaint() {
  if (!tl || !tl.w) return;
  const c = tlCtx();
  if (!c) return;
  c.clearRect(0, 0, tl.w, tl.h);
  for (const st of tl.strokes) {
    tlDot(c, st[0]);
    for (let i = 1; i < st.length; i++) tlSeg(c, st[i - 1], st[i]);
  }
}
function tlBind(cv) {
  const pt = (e) => {
    const r = cv.getBoundingClientRect();
    const k = e.pointerType === 'pen' && e.pressure > 0 ? 0.55 + e.pressure * 0.9 : 1;
    return [(e.clientX - r.left - r.width / 2) / tl.u, (e.clientY - r.top - r.height / 2) / tl.u, k];
  };
  let c = null;
  cv.addEventListener('pointerdown', (e) => {
    if (!tl || tl.cur || !tl.w || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* abaikan */ }
    c = tlCtx();
    const p = pt(e);
    tl.cur = { id: e.pointerId, p: [p] };
    tl.strokes.push(tl.cur.p);
    tlDot(c, p);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!tl || !tl.cur || tl.cur.id !== e.pointerId || !c) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of (evs.length ? evs : [e])) {
      const q = pt(ev), p = tl.cur.p[tl.cur.p.length - 1];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) * tl.u < 0.8) continue;
      tl.cur.p.push(q);
      tlSeg(c, p, q);
    }
  });
  const end = (e) => {
    if (!tl || !tl.cur || tl.cur.id !== e.pointerId) return;
    tl.cur = null;
    tlBtns();
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
}
function tlGuide() {
  if (!tl) return;
  state.tulis.g = !state.tulis.g;
  saveState();
  $('#tl-board').classList.toggle('off', !state.tulis.g);
  $('#tl-gbtn').setAttribute('aria-pressed', String(state.tulis.g));
  const keep = tl.strokes;
  tlShow();
  tl.strokes = keep; // menyalakan/mematikan contoh tidak menghapus tulisan
  tlPaint();
  tlBtns();
}
function tlMove(d) {
  if (!tl) return;
  if (d > 0 && tl.strokes.length && tl.kind === 'h') {
    const h = state.tulis.h;
    h[tl.x] = Math.min(9999, (h[tl.x] || 0) + 1);
    saveState();
  }
  const pi = tl.pi + d;
  if (pi >= 0 && pi < tl.pieces.length) { tl.pi = pi; tlShow(); return; }
  if (tl.kind === 'h') {
    const x = tl.x + d;
    if (x < 1) return;
    if (x > TL_HURUF.length) { location.replace('#/belajar/menulis'); return; }
    tlEnd = d < 0;
    location.replace(`#/menulis/h/${x}`);
    return;
  }
  let s = tl.x, a = tl.y + d;
  if (a < 1) {
    if (s === 1) return;
    s--;
    a = SURAH_AYAT[s - 1];
  } else if (a > SURAH_AYAT[s - 1]) {
    if (s === 114) { location.replace('#/belajar/menulis'); return; }
    s++;
    a = 1;
  }
  tlEnd = d < 0;
  location.replace(`#/menulis/a/${s}/${a}`);
}

/* ---------------- Lainnya ---------------- */
function lnRow(attrs, ic, title, sub) {
  const tag = attrs.startsWith('href') ? 'a' : 'button';
  return `
        <${tag} class="row"${tag === 'button' ? ' type="button"' : ''} ${attrs}>
          <span class="badge"><span>${icon(ic)}</span></span>
          <span class="row-main"><strong>${title}</strong><small>${sub}</small></span>
          ${icon('chev-right')}
        </${tag}>`;
}
function renderLainnya() {
  document.title = "Lainnya — Al-Qur'anku";
  const tot = rkTot(rkDay(rkTodayDn()));
  const kh = Math.floor((state.rekap.kh.p.length / 604) * 100);
  const L = state.settings.lokasi;
  app.innerHTML = `${mainTop('Lainnya', 'Rekap, pengaturan &amp; data')}
    <main class="wrap ln-page">
      <div class="list">
        <div class="list-label">Kemajuan</div>
        ${lnRow('href="#/rekap"', 'chart', 'Rekap membaca', `Hari ini ${rkDur(tot)} · khatam ${kh}%`)}
        ${hasFalak() ? lnRow('href="#/waktu"', 'calendar', 'Jadwal shalat &amp; kalender Hijriah', L ? esc(L.nama) : 'Lokasi belum diatur') : ''}
      </div>
      <div class="list">
        <div class="list-label">Pengaturan</div>
        ${lnRow('data-act="set-open" data-g="tampilan"', 'text', 'Tampilan &amp; huruf', 'Ukuran teks, huruf Arab, cara baca, tema')}
        ${lnRow('data-act="set-open" data-g="riwayat"', 'book', 'Riwayat &amp; tanda bacaan', 'Hafs atau Syu&#39;bah, tanda beda riwayat, waqaf panduan, warna tajwid')}
        ${lnRow('data-act="mr-panel"', 'headphones', 'Murottal', 'Qari, kecepatan, ulang ayat &amp; simpan audio')}
        ${hasFalak() ? lnRow('data-act="set-open" data-g="jadwal"', 'pin', 'Jadwal shalat &amp; lokasi', 'Lokasi &amp; metode hitung') : ''}
        ${lnRow('data-act="set-open" data-g="offline"', 'download', 'Simpan offline', 'Baca tanpa internet')}
      </div>
      <div class="list">
        <div class="list-label">Data</div>
        ${lnRow('data-act="set-open" data-g="data"', 'archive', 'Cadangan', 'Ekspor &amp; impor penanda, catatan, hafalan, tahfidz, nilai tes, skor &amp; rekap')}
      </div>
      ${devOn() ? `<div class="list">
        <div class="list-label">Pengembang</div>
        ${lnRow('data-act="dev-off"', 'lock', 'Mode pengembang aktif', 'Fitur uji coba terbuka: Doa & Dzikir (Beranda), Makhraj huruf (Belajar) & Setor hafalan (sesi Tahfidz). Ketuk untuk mengunci lagi.')}
      </div>` : ''}
      <div class="ln-about">${aboutHTML()}</div>
    </main>`;
  window.scrollTo(0, 0);
}

/* Mode pengembang: ketuk versi aplikasi 7 kali → lembar PIN. */
let devTaps = 0, devTapAt = 0;
function devTap() {
  const now = Date.now();
  devTaps = now - devTapAt < 1500 ? devTaps + 1 : 1;
  devTapAt = now;
  if (devTaps < 7) return;
  devTaps = 0;
  if (devOn()) { toast('Mode pengembang sudah aktif'); return; }
  openDevDlg();
}
function openDevDlg() {
  let dlg = $('#dev-dlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'dev-dlg';
    dlg.setAttribute('aria-label', 'Mode pengembang');
    document.body.appendChild(dlg);
  }
  dlg.innerHTML = `
    <form method="dialog" class="sheet note-sheet dev-sheet">
      <div class="sheet-head">
        <h2>Mode pengembang</h2>
        <button class="icon-btn" value="cancel" aria-label="Tutup">${icon('close')}</button>
      </div>
      <p class="hint">Masukkan PIN untuk membuka fitur uji coba di perangkat ini.</p>
      <input id="dev-pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="PIN" aria-label="PIN pengembang">
      <p class="dev-err" id="dev-err" role="alert"></p>
      <div class="note-btns">
        <button class="btn" value="cancel">Batal</button>
        <button type="button" class="btn primary" data-act="dev-pin-ok">Buka</button>
      </div>
    </form>`;
  const inp = $('#dev-pin', dlg);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); devCheck(); } });
  dlg.showModal();
  inp.focus();
}
async function devCheck() {
  const inp = $('#dev-pin'), err = $('#dev-err');
  if (!inp) return;
  if (!(window.crypto && crypto.subtle)) { err.textContent = 'Perlu koneksi aman (https).'; return; }
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`alquranku-dev-v1:${inp.value.trim()}`));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hex !== DEV_HASH) {
    err.textContent = 'PIN salah.';
    inp.value = '';
    inp.focus();
    return;
  }
  try { localStorage.setItem(DEV_KEY, DEV_HASH); } catch (e) { err.textContent = 'Penyimpanan peramban terblokir.'; return; }
  $('#dev-dlg').close();
  toast('Mode pengembang aktif. Doa & Dzikir ada di Beranda, Makhraj huruf di menu Belajar.', 3600);
  route();
}
function devLock() {
  try { localStorage.removeItem(DEV_KEY); } catch (e) { /* abaikan */ }
  toast('Mode pengembang dikunci');
  route();
}

function parseRef(q, list) {
  const m = String(q).trim().match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/);
  if (!m) return null;
  const su = list.find((s) => s.nomor === +m[1]);
  const a = +m[2];
  if (!su || a < 1 || a > su.jumlahAyat) return null;
  return { su, a };
}

let homePages = null; // Map "surah:ayat" → halaman (hanya di mode per halaman)
const pageTag = (s, a) => {
  const p = homePages && homePages.get(`${s}:${a}`);
  return p ? ` · <span class="pg">hal. ${p}</span>` : '';
};
function surahRow(s) {
  return `
    <a class="row" href="#/surah/${s.nomor}">
      <span class="badge"><span>${s.nomor}</span></span>
      <span class="row-main">
        <strong>${esc(s.namaLatin)}</strong>
        <small>${esc(s.arti)} · ${placeName(s.nomor)} · ${s.jumlahAyat} ayat${pageTag(s.nomor, 1)}</small>
      </span>
      <span class="row-arab" lang="ar" dir="rtl">${esc(s.nama)}</span>
    </a>`;
}

function renderSurahList(list, query) {
  const qn = norm(query);
  const ref = parseRef(query, list);
  const items = qn
    ? list.filter((s) => String(s.nomor) === query.trim() || norm(s.namaLatin).includes(qn) || norm(s.arti).includes(qn))
    : list;
  let html = '';
  const pm = String(query).trim().match(/^(?:hal(?:aman)?|h)\.?\s*(\d{1,3})$/i);
  if (pm && +pm[1] >= 1 && +pm[1] <= 604) {
    html += `
      <a class="row go" href="#/hal/${+pm[1]}">
        <span class="badge"><span>${icon('page')}</span></span>
        <span class="row-main"><strong>Buka halaman ${+pm[1]}</strong><small>Mushaf Madinah 15 baris</small></span>
      </a>`;
  }
  if (ref) {
    html += `
      <a class="row go" href="#/surah/${ref.su.nomor}/${ref.a}">
        <span class="badge"><span>${icon('arrow')}</span></span>
        <span class="row-main"><strong>Buka ${esc(ref.su.namaLatin)} ayat ${ref.a}</strong><small>QS ${ref.su.nomor}:${ref.a}</small></span>
      </a>`;
  }
  html += items.map(surahRow).join('');
  // Kata cari (≥ 3 huruf) juga dicari di terjemahan semua ayat (v64).
  const tq = tsWanted(query);
  if (tq !== tsQ) { tsQ = tq; tsLimit = 40; }
  tsList = list;
  $('#list').innerHTML = (html || (tq ? '' : '<div class="empty"><p>Surah tidak ditemukan.</p></div>')) + (tq ? '<div id="ts-box"></div>' : '');
  if (tq) tsRender();
}

/* ---------------- Cari di terjemahan ayat (v64) ----------------
   Kotak cari di daftar surah juga mencari kata di terjemahan (Kemenag RI, data equran.id) semua ayat, plus
   bacaan Latinnya. Indeks dibuat di memori dari data 114 surah; bila belum semuanya tersimpan di perangkat,
   pengguna diminta mengunduhnya dulu (sekali saja — sama dengan "Simpan offline"). */
let tsIdx = null; // [{ s, a, raw, t, l }]: raw = terjemahan polos, t = dinormalkan (spasi dipertahankan), l = Latin tanpa spasi
let tsBuild = null; // Promise pembuatan indeks
let tsMiss = 0; // surah yang gagal dimuat (tanpa internet)
let tsAuto = false; // pengguna sudah menyetujui pengunduhan pada sesi ini
let tsQ = '', tsLimit = 40, tsList = null;
let tsBack = null; // { q, y }: kembali dari sebuah ayat → cari & posisi gulir dipulihkan
// Huruf kecil tanpa diakritik; selain huruf/angka menjadi satu spasi. map[i] = posisi huruf ke-i di teks asli.
function tsNormMap(raw) {
  let t = '';
  const map = [];
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    let c = raw[i];
    if (code >= 65 && code <= 90) c = String.fromCharCode(code + 32);
    else if (code >= 128) c = c.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    for (const ch of c) {
      const k = ch.charCodeAt(0);
      if ((k >= 97 && k <= 122) || (k >= 48 && k <= 57)) { t += ch; map.push(i); }
      else if (t && t.charCodeAt(t.length - 1) !== 32) { t += ' '; map.push(i); }
    }
  }
  return [t, map];
}
const tsNorm = (s) => tsNormMap(String(s ?? ''))[0].trim();
// Kata cari yang layak dicari di terjemahan: minimal 3 huruf, bukan "hal 50".
function tsWanted(query) {
  const qn = tsNorm(query);
  return /[a-z]{3,}/.test(qn) && !/^(?:hal(?:aman)?|h) ?\d{1,3}$/.test(qn) ? qn : '';
}
async function tsLoad(s) {
  const path = `/surat/${s}`;
  if (mem.has(path)) return mem.get(path);
  const url = API + path;
  const hasCache = 'caches' in window;
  let json = null;
  if (hasCache) { try { const hit = await caches.match(url); if (hit) json = await hit.json(); } catch (e) { /* abaikan */ } }
  if (!json) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (hasCache) { try { const c = await caches.open(DATA_CACHE); await c.put(url, res.clone()); } catch (e) { /* abaikan */ } }
    json = await res.json();
  }
  if (!json || !json.data || !Array.isArray(json.data.ayat)) throw new Error('Data tidak valid');
  return json.data; // sengaja tidak disimpan di `mem`: 114 surah utuh terlalu besar untuk memori
}
// Berapa dari 114 surah yang teksnya sudah tersimpan di perangkat (-1: penyimpanan tidak tersedia).
async function tsCached() {
  if (!('caches' in window)) return -1;
  try {
    const urls = new Set((await (await caches.open(DATA_CACHE)).keys()).map((r) => r.url));
    let k = 0;
    for (let i = 1; i <= 114; i++) if (urls.has(`${API}/surat/${i}`)) k++;
    return k;
  } catch (e) { return -1; }
}
function tsEnsure() {
  if (tsBuild) return tsBuild;
  tsBuild = (async () => {
    const per = new Array(115);
    const queue = Array.from({ length: 114 }, (_, i) => i + 1);
    let done = 0, miss = 0;
    const worker = async () => {
      while (queue.length) {
        const s = queue.shift();
        try {
          const d = await tsLoad(s);
          per[s] = d.ayat.map((a, i) => {
            const raw = String(a.teksIndonesia || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
            return { s, a: a.nomorAyat || i + 1, raw, t: tsNormMap(raw)[0].trimEnd(), l: norm(a.teksLatin) };
          });
        } catch (e) { miss++; }
        done++;
        const st = $('#ts-st');
        if (st) st.textContent = `Menyiapkan pencarian ayat… ${done}/114`;
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    tsIdx = per.flat().filter(Boolean);
    tsMiss = miss;
  })();
  return tsBuild;
}
// Awalan & akhiran bahasa Indonesia yang boleh menempel pada kata cari.
const TS_PRE = new Set(['ber', 'be', 'bel', 'me', 'mem', 'men', 'meng', 'meny', 'menge', 'di', 'ke', 'pe', 'pem', 'pen', 'peng', 'peny', 'penge', 'per', 'ter', 'se', 'memper', 'diper', 'member', 'diber']);
const TS_SUF = /^(?:kan|an|i)?(?:ku|mu|nya)?(?:lah|kah|pun)?$/;
// Kemunculan w di t yang berupa kata utuh, awal kata, atau kata berimbuhan (ber-sabar, ke-sabar-an). Sisipan
// di tengah kata lain ("riba" dalam "beribadah") tidak dihitung. Hasil: [[posisi, kataUtuh]].
function tsOcc(t, w) {
  const out = [];
  for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) {
    const ws = t.lastIndexOf(' ', i) + 1;
    let we = t.indexOf(' ', i + w.length);
    if (we < 0) we = t.length;
    const pre = t.slice(ws, i), suf = t.slice(i + w.length, we);
    if (!pre || (TS_PRE.has(pre) && TS_SUF.test(suf))) out.push([i, !pre && !suf]);
  }
  return out;
}
// Urutan hasil: frasa sebagai kata utuh, frasa berimbuhan, semua kata ada (tidak berurutan), cocok di bacaan Latin.
function tsFind(qn) {
  const words = qn.split(' ').filter((w) => w.length >= 2);
  const ql = qn.replace(/ /g, '');
  const A0 = [], A1 = [], B = [], C = [];
  for (const e of tsIdx) {
    if (e.t.includes(qn)) {
      const oc = tsOcc(e.t, qn);
      if (oc.length) { (oc.some((o) => o[1]) ? A0 : A1).push({ e, terms: [qn] }); continue; }
    }
    if (words.length > 1 && words.every((w) => e.t.includes(w) && tsOcc(e.t, w).length)) B.push({ e, terms: words });
    else if (ql.length >= 5 && e.l.includes(ql)) C.push({ e, terms: null });
  }
  return A0.concat(A1, B, C);
}
// Cuplikan terjemahan di sekitar kata yang cocok, kata cocok ditandai <mark>.
function tsSnippet(raw, terms) {
  const cut = (a, b) => `${a > 0 ? '…' : ''}${esc(raw.slice(a, b))}${b < raw.length ? '…' : ''}`;
  if (!terms) return cut(0, Math.min(raw.length, 170));
  const [t, map] = tsNormMap(raw);
  let rg = [];
  for (const w of terms) {
    for (const [i] of tsOcc(t, w)) rg.push([map[i], map[i + w.length - 1] + 1]);
  }
  if (!rg.length) return cut(0, Math.min(raw.length, 170));
  rg.sort((p, q) => p[0] - q[0]);
  rg = rg.reduce((acc, r) => { const last = acc[acc.length - 1]; if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else acc.push(r); return acc; }, []);
  let a = Math.max(0, rg[0][0] - 60);
  if (a > 0) { const sp = raw.indexOf(' ', a); if (sp >= 0 && sp < rg[0][0]) a = sp + 1; }
  const b = Math.min(raw.length, a + 210);
  let html = a > 0 ? '…' : '', pos = a;
  for (const [x, y] of rg) {
    if (x >= b) break;
    html += `${esc(raw.slice(pos, x))}<mark>${esc(raw.slice(x, Math.min(y, b)))}</mark>`;
    pos = Math.min(y, b);
  }
  return `${html}${esc(raw.slice(pos, b))}${b < raw.length ? '…' : ''}`;
}
async function tsRender() {
  const q = tsQ;
  let box = $('#ts-box');
  if (!box || !q) return;
  if (!tsIdx) {
    if (!tsBuild && !tsAuto) {
      const k = await tsCached();
      box = $('#ts-box');
      if (q !== tsQ || !box) return;
      if (k !== 114) {
        box.innerHTML = `<div class="ts-ask"><p><b>Cari “${esc(q)}” di terjemahan ayat?</b></p>
          <p class="hint">${k > 0 ? `${114 - k} dari 114 surah belum tersimpan di perangkat` : 'Teks 114 surah belum tersimpan di perangkat'}, jadi perlu diunduh dulu — sekali saja, memakai internet. Sesudah itu pencarian berjalan tanpa internet.</p>
          <button type="button" class="btn primary" data-act="ts-go">${icon('search')} Unduh &amp; cari</button></div>`;
        return;
      }
    }
    if (!$('#ts-st')) box.innerHTML = '<p class="ts-st" id="ts-st">Menyiapkan pencarian ayat…</p>';
    await tsEnsure();
    box = $('#ts-box');
    if (q !== tsQ || !box) return; // kata cari sudah berganti: gambar ulang berikutnya yang menampilkan
  }
  const hits = tsFind(q);
  const names = new Map((tsList || []).map((s) => [s.nomor, s.namaLatin]));
  const miss = tsMiss ? `<div class="ts-ask"><p class="hint">${tsMiss} surah belum bisa dimuat (periksa koneksi internet), jadi hasil belum lengkap.</p><button type="button" class="btn" data-act="ts-go">Coba lagi</button></div>` : '';
  if (!hits.length) {
    box.innerHTML = `<p class="ts-none">Tidak ada ayat yang terjemahannya memuat “${esc(q)}”.</p>${miss}`;
  } else {
    const shown = hits.slice(0, tsLimit);
    box.innerHTML = `<h3 class="ts-h">Ayat yang memuat “${esc(q)}”<span>${qbNum(hits.length)} ayat</span></h3>
      ${shown.map(({ e, terms }) => `
      <a class="row ay" href="#/surah/${e.s}/${e.a}">
        <span class="ts-ref">${e.s}:${e.a}</span>
        <span class="row-main"><strong>${esc(names.get(e.s) || `Surah ${e.s}`)} · ayat ${e.a}</strong><small>${tsSnippet(e.raw, terms)}</small>${terms ? '' : '<em class="ts-lt">cocok di bacaan Latin</em>'}</span>
      </a>`).join('')}
      ${hits.length > shown.length ? `<button type="button" class="ts-more" data-act="ts-more">Tampilkan ${Math.min(40, hits.length - shown.length)} ayat berikutnya</button>` : ''}${miss}`;
  }
  if (tsBack && tsWanted(tsBack.q) === q) { const y = tsBack.y; tsBack = null; window.scrollTo(0, y); }
}
// "Unduh & cari" / "Coba lagi".
function tsGo() {
  tsAuto = true;
  if (tsMiss) { tsIdx = null; tsBuild = null; tsMiss = 0; }
  tsRender();
}

function renderJuz(list) {
  $('#list').innerHTML = JUZ_START.map(([s, a], i) => {
    const su = list.find((x) => x.nomor === s);
    return `
      <a class="row" href="#/surah/${s}/${a}">
        <span class="badge"><span>${i + 1}</span></span>
        <span class="row-main">
          <strong>Juz ${i + 1}</strong>
          <small>Mulai ${esc(su ? su.namaLatin : 'Surah ' + s)} ayat ${a}${pageTag(s, a)}</small>
        </span>
        ${su ? `<span class="row-arab" lang="ar" dir="rtl">${esc(su.nama)}</span>` : ''}
      </a>`;
  }).join('');
}

async function renderHafalanHome(seq, which) {
  const level = HF_LEVELS[state.settings.hfLevel] ? state.settings.hfLevel : 'mudah';
  const startP = state.lastHafal || (state.lastRead && state.lastRead.page) || 1;
  const box = $('#list');
  box.classList.remove('list');
  box.innerHTML = `
    <div class="hf-card">
      <h2>Hafalan per halaman</h2>
      <p>Semua kata di halaman disembunyikan, hanya nomor ayat yang tampil. Lengkapi ayat kata demi kata
        dengan memilih kata berikutnya dari pilihan di bawah.</p>
      <div class="seg hf-seg" role="group" aria-label="Tingkat kesulitan">
        ${Object.entries(HF_LEVELS).map(([k, v]) => `<button type="button" class="${k === level ? 'active' : ''}" data-act="hf-level" data-l="${k}" aria-pressed="${k === level}">${esc(v.label)}</button>`).join('')}
      </div>
      <p>${esc(HF_LEVELS[level].desc)}.</p>
      <div class="hf-form">
        <label>Hal. <input id="hf-page" type="number" min="1" max="604" value="${startP}" inputmode="numeric" aria-label="Nomor halaman"></label>
        <select id="hf-surah" aria-label="Atau pilih surah"><option value="">… atau pilih surah</option></select>
        <button type="button" class="btn primary" data-act="hf-start">${icon('lamp')} Mulai</button>
      </div>
    </div>
    <div class="hf-card tq-card">
      <h2>Tes hukum tajwid</h2>
      <p>Satu huruf di ayat ditandai; pilih nama hukum tajwidnya. Sesudah menjawab muncul alasan singkat.
        ${TQ_N} soal per putaran dari ayat-ayat di halaman yang dipilih. Riwayat Hafs (Syu'bah menyusul).</p>
      <div class="tq-mat" role="group" aria-label="Materi tes">
        ${TQ_MAT.map((k) => { const on = state.settings.tjMat.includes(k); return `<button type="button" class="chip${on ? ' on' : ''}" data-act="tq-mat" data-m="${k}" aria-pressed="${on}">${esc(window.Tajwid.MATERI[k])}</button>`; }).join('')}
      </div>
      <div class="hf-form">
        <label>Hal. <input id="tq-page" type="number" min="1" max="604" value="${state.lastTajwid || startP}" inputmode="numeric" aria-label="Nomor halaman tes tajwid"></label>
        <select id="tq-surah" aria-label="Atau pilih surah"><option value="">… atau pilih surah</option></select>
        <button type="button" class="btn primary" data-act="tq-start">${icon('list')} Mulai</button>
      </div>
    </div>
    <div id="hf-progress"></div>
    <div id="tq-progress"></div>`;
  if (which === 'tajwid') { $('.hf-card:not(.tq-card)', box).remove(); $('#hf-progress').remove(); }
  if (which === 'hafalan') { $('.tq-card', box).remove(); $('#tq-progress').remove(); }
  const pg = $('#hf-page');
  if (pg) pg.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('[data-act="hf-start"]').click(); });
  const tqp = $('#tq-page');
  if (tqp) tqp.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('[data-act="tq-start"]').click(); });
  const tqItems = Object.entries(state.tajwidTes).map(([p, r]) => ({ p: +p, r })).sort((a, b) => (b.r.t || 0) - (a.r.t || 0));
  if (tqItems.length && $('#tq-progress')) {
    $('#tq-progress').innerHTML = `<div class="list"><div class="list-label">Kemajuan tes tajwid (nilai terbaik)</div>${tqItems.map(({ p, r }) => `
      <a class="row" href="#/tajwid/${p}">
        <span class="badge"><span>${p}</span></span>
        <span class="row-main">
          <strong>Halaman ${p}</strong>
          <span class="hf-score"><span class="${r.best === 100 ? 'full' : ''}">Tajwid ${r.best}%</span></span>
        </span>
      </a>`).join('')}</div>`;
  }

  // Riwayat kemajuan
  const items = Object.entries(state.hafalan)
    .map(([p, r]) => ({ p: +p, r, t: Math.max(0, ...Object.values(r).map((x) => x.t || 0)) }))
    .sort((a, b) => b.t - a.t);
  if (items.length && $('#hf-progress')) {
    $('#hf-progress').innerHTML = `<div class="list"><div class="list-label">Kemajuan hafalan (nilai terbaik)</div>${items.map(({ p, r }) => `
      <a class="row" href="#/hafalan/${p}">
        <span class="badge"><span>${p}</span></span>
        <span class="row-main">
          <strong>Halaman ${p}</strong>
          <span class="hf-score">${Object.keys(HF_LEVELS).filter((k) => r[k]).map((k) => `<span class="${r[k].best === 100 ? 'full' : ''}">${HF_LEVELS[k].label} ${r[k].best}%</span>`).join('')}</span>
        </span>
      </a>`).join('')}</div>`;
  }

  let list = null, where = null;
  try { [list, where] = await Promise.all([getJSON('/surat'), getLayout('hafs').then((l) => l.where)]); } catch (e) { return; }
  if (seq !== routeSeq) return;
  const opts = list.map((s) => `<option value="${where.get(`${s.nomor}:1`) || ''}">${s.nomor}. ${esc(s.namaLatin)} (hal. ${where.get(`${s.nomor}:1`) || '?'})</option>`).join('');
  const sel = $('#hf-surah');
  if (sel) sel.insertAdjacentHTML('beforeend', opts);
  if (sel) sel.addEventListener('change', () => { if (sel.value) pg.value = sel.value; });
  const tsel = $('#tq-surah');
  if (tsel) tsel.insertAdjacentHTML('beforeend', opts);
  if (tsel) tsel.addEventListener('change', () => { if (tsel.value) tqp.value = tsel.value; });
}

function renderBookmarks() {
  const items = [...state.bookmarks].sort((x, y) => (y.t || 0) - (x.t || 0));
  const wbItems = Object.entries(state.wb)
    .map(([k, r]) => { const [s, a] = k.split(':').map(Number); return { s, a, ...r }; })
    .sort((x, y) => (y.t || 0) - (x.t || 0));
  const noteItems = Object.entries(state.notes)
    .map(([k, r]) => { const [s, a] = k.split(':').map(Number); return { k, s, a, ...r }; })
    .sort((x, y) => (y.t || 0) - (x.t || 0));
  const list = $('#list');
  if (!items.length && !wbItems.length && !noteItems.length) {
    list.innerHTML = `<div class="empty"><p>Belum ada penanda atau catatan.<br>Di halaman mushaf, tahan sebuah ayat untuk
      membuat catatan atau menandainya. Di tampilan per ayat, ketuk ikon ${icon('bookmark')} atau ${icon('note')} pada ayat,
      atau ikon ${icon('flag')} untuk memberi tanda waqaf &amp; ibtida'.</p></div>`;
    return;
  }
  const noteHTML = noteItems.length ? `
    <div class="list-label">Catatan ayat</div>
    ${noteItems.map((r) => `
    <div class="bm-row">
      <a class="row" href="#/surah/${r.s}/${r.a}">
        <span class="badge"><span>${r.s}</span></span>
        <span class="row-main">
          <strong>${esc(r.nm || 'Surah ' + r.s)} : ${r.a}</strong>
          <small class="note-snip">${esc(r.text.length > 160 ? r.text.slice(0, 160) + '…' : r.text)}</small>
        </span>
      </a>
      <button class="icon-btn" data-act="note-edit" data-k="${r.k}" data-nm="${esc(r.nm || 'Surah ' + r.s)}" aria-label="Ubah catatan">${icon('pen')}</button>
      <button class="icon-btn" data-act="note-del" data-k="${r.k}" aria-label="Hapus catatan">${icon('trash')}</button>
    </div>`).join('')}` : '';
  const wbHTML = wbItems.length ? `
    <div class="list-label">Waqaf &amp; ibtida'</div>
    ${wbItems.map((r) => `
    <div class="bm-row">
      <a class="row" href="#/surah/${r.s}/${r.a}">
        <span class="badge"><span>${r.s}</span></span>
        <span class="row-main">
          <strong>${esc(r.nm || 'Surah ' + r.s)} : ${r.a}</strong>
          <small>${wbPairs(r).length} pasang waqaf–ibtida'</small>
        </span>
      </a>
      <button class="icon-btn" data-act="wb-del" data-k="${r.s}:${r.a}" aria-label="Hapus tanda waqaf dan ibtida'">${icon('trash')}</button>
    </div>`).join('')}` : '';
  list.innerHTML = (items.length ? '<div class="list-label">Penanda ayat</div>' : '') + items.map((b) => `
    <div class="bm-row">
      <a class="row" href="#/surah/${b.surah}/${b.ayat}">
        <span class="badge"><span>${b.surah}</span></span>
        <span class="row-main">
          <strong>${esc(b.namaLatin)} : ${b.ayat}</strong>
          <small>${esc(b.cuplikan || '')}</small>
        </span>
      </a>
      <button class="icon-btn" data-act="bm-del" data-s="${b.surah}" data-a="${b.ayat}" aria-label="Hapus penanda">${icon('trash')}</button>
    </div>`).join('') + noteHTML + wbHTML;
}

/* ---------------- Baca surah ---------------- */
function isMarked(s, a) {
  return state.bookmarks.some((b) => b.surah === s && b.ayat === a);
}

// Teks Arab ayat sesuai riwayat yang dipilih (selalu dari sumber, tanpa diubah).
function arabText(n, a) {
  if (current && current.syubah) return current.syubah[a.nomorAyat - 1];
  if (current && current.kfHafs) return current.kfHafs[a.nomorAyat - 1];
  return a.teksArab;
}

/* ---------------- Waqaf & ibtida' pribadi ---------------- */
// "Kata" = potongan yang berisi huruf Arab (tanda waqaf/juz yang berdiri sendiri tidak dihitung).
const isWordTok = (t) => /[ء-غف-يٱ-ۓ]/.test(t);
const wordCount = (text) => text.split(/[  ]+/).filter(isWordTok).length;
const textSrc = () => (current && (current.kfHafs || current.syubah) ? 'kf' : 'eq');
let markMode = false;
let readPick = false; // sedang memilih ayat bacaan terakhir (halaman mushaf)

// Tanda untuk ayat ini, hanya bila jumlah kata cocok dengan teks yang sedang tampil.
function wbFor(s, a, text) {
  const r = state.wb[`${s}:${a}`];
  if (!r) return { rec: null, ok: true };
  return { rec: r, ok: r.n === wordCount(text) };
}

// Waqaf & ibtida' berpasangan: rec.p = [[kataWaqaf|null, kataIbtida|null], ...] menurut urutan
// menandai. Waqaf lalu ibtida'-nya (atau sebaliknya) = pasangan 1, tanda berikutnya = pasangan 2, dst.
// Data lama tanpa p: dipasangkan menurut urutan posisi (waqaf ke-1 dengan ibtida' ke-1, dst.).
function wbPairs(rec) {
  if (Array.isArray(rec.p)) return rec.p;
  const n = Math.max(rec.w.length, rec.i.length);
  return Array.from({ length: n }, (_, j) => [rec.w[j] ?? null, rec.i[j] ?? null]);
}
function wbSyncLists(rec) {
  rec.w = rec.p.map((x) => x[0]).filter((x) => x !== null).sort((a, b) => a - b);
  rec.i = rec.p.map((x) => x[1]).filter((x) => x !== null).sort((a, b) => a - b);
}

/* ---- Waqaf & ibtida' panduan ----
   Data: d["surah:ayat"] = [[kataWaqaf, kataIbtida, flag?, ke?], ...] (urutan pasangan). Letak kata dicari
   dengan mencocokkan huruf dasar ke teks yang sedang tampil, jadi berlaku untuk teks Hafs maupun Syu'bah. */
let panduan = null;
async function getPanduan() {
  if (panduan) return panduan;
  try { panduan = (await getLocal(PANDUAN_URL)).d || {}; } catch (e) { return {}; }
  return panduan;
}
const pdSkel = (w) => w.replace(/[ٱأإآ]/g, 'ا').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه')
  .replace(/[^ء-غف-ي]/g, '').replace(/ء/g, '').replace(/ا+/g, 'ا');
// Pencari frasa di teks ayat (berdasar huruf dasar). find(frasa) → { starts: [indeks kata awal], len }.
function pdFinder(text) {
  const sk = text.split(/[  ]+/).filter(isWordTok).map(pdSkel);
  const skNoAlif = sk.map((x) => x.replace(/ا/g, ''));
  const scan = (arr, pp) => {
    const out = [];
    if (!pp.length) return out;
    for (let s = 0; s + pp.length <= arr.length; s++) if (pp.every((p, k) => arr[s + k] === p)) out.push(s);
    return out;
  };
  return (phrase) => {
    const ps = phrase.split(/\s+/).map(pdSkel).filter(Boolean);
    let starts = scan(sk, ps);
    // Ejaan berbeda (alif panjang vs alif kecil, mis. تجارتهم / تجٰرتهم): coba lagi tanpa alif.
    if (!starts.length) starts = scan(skNoAlif, ps.map((x) => x.replace(/ا/g, '')));
    return { starts, len: ps.length };
  };
}
function pdResolve(text, entries) {
  const find = pdFinder(text);
  return entries.map(([wq, ib, flag = 0, ke = 0]) => {
    const W = find(wq);
    const w = W.starts.length ? W.starts[Math.min((ke || 1) - 1, W.starts.length - 1)] + W.len - 1 : null;
    // Ibtida' = kemunculan terdekat di atau sebelum kata waqaf (mengulang ke belakang), bila tidak ada: sesudahnya.
    const I = find(ib);
    let i = null;
    if (I.starts.length) {
      const before = I.starts.filter((x) => w === null || x <= w);
      i = before.length ? before[before.length - 1] : I.starts[0];
    }
    return [w, i, !!(flag & 1)];
  })
    // Kata tak ditemukan (mis. bacaan Syu'bah berbeda di kata itu): pasangan dilewati, jangan tampil separuh.
    .filter(([w, i]) => w !== null && i !== null);
}
function pdFor(s, a, text) {
  if (!state.settings.showPanduan || !panduan) return null;
  const e = panduan[`${s}:${a}`];
  return e ? pdResolve(text, e) : null;
}

/* ---- Keterangan cara baca ----
   Data (keterangan-bacaan.json): d["surah:ayat"] = [[kata, riwayat, keterangan, ke?], ...]
   - riwayat: "hafs", "syubah", atau "semua"
   - kata: kata/frasa seperti tertulis di mushaf; letaknya dicari dengan huruf dasar (seperti panduan
     waqaf), jadi berlaku untuk teks equran.id maupun KFGQPC. ke = kemunculan ke berapa bila kata berulang.
   Isi hanya dari rujukan yang pasti (guru/buku), bukan tebakan. Kosong = tidak ada yang tampil. */
const RIW_NAME = { hafs: "Hafs 'an 'Ashim", syubah: "Syu'bah 'an 'Ashim" };
let ketData = null;
async function getKet() {
  if (ketData) return ketData;
  try { ketData = (await getLocal(KET_URL)).d || {}; } catch (e) { return {}; }
  return ketData;
}
const ktMatch = (riw, r) => r === riw || r === 'semua';
// Kata yang punya keterangan di teks yang tampil: Map indeksKata → [indeks entri, ...], atau null.
function ktFor(s, a, text, riw) {
  const e = ketData && ketData[`${s}:${a}`];
  if (!e) return null;
  const find = pdFinder(text);
  const m = new Map();
  e.forEach(([kata, r, , ke = 0], idx) => {
    if (!ktMatch(riw, r)) return;
    const F = find(kata);
    if (!F.starts.length) return;
    const st = F.starts[Math.min((ke || 1) - 1, F.starts.length - 1)];
    for (let w = st; w < st + F.len; w++) m.set(w, [...(m.get(w) || []), idx]);
  });
  return m.size ? m : null;
}
// Keterangan untuk satu bacaan (dipakai di lembar perbedaan bacaan).
function ktForReading(s, a, riw, reading) {
  const e = ketData && ketData[`${s}:${a}`];
  if (!e || !reading) return [];
  const find = pdFinder(reading);
  return e.filter(([kata, r]) => ktMatch(riw, r) && find(kata).starts.length).map((x) => x[2]);
}
const surahHasKet = (n, riw) => !!ketData && Object.entries(ketData)
  .some(([k, e]) => k.startsWith(n + ':') && e.some((x) => ktMatch(riw, x[1])));

// Nomor tanda = nomor pasangannya. Supaya tidak menutupi huruf & harakat, tanda diletakkan di batas kata:
// ibtida' di awal kata (sisi kanan), waqaf di akhir kata (sisi kiri). Hasil: HTML siap pakai per kata.
// gd = pasangan panduan hasil pdFor (tampil bergaris tepi, terpisah dari tanda pribadi yang berwarna penuh).
function wbBadges(rec, gd = null) {
  const m = new Map();
  if (!rec && !gd) return m;
  const parts = new Map(); // w → { i: html, w: html }
  (gd || []).forEach(([wq, ib, opt], idx) => {
    const n = arabDigits(idx + 1) + (opt ? '*' : '');
    const note = opt ? ' (pilihan, bila tidak mampu sampai ujung ayat)' : '';
    if (ib !== null) {
      const p = parts.get(ib) || { i: '', w: '' };
      p.i += `<span class="wbm wb-i gd${opt ? ' opt' : ''}" title="Ibtida' panduan ${idx + 1}${note}"><b>ابتداء</b><sub>${n}</sub></span>`;
      parts.set(ib, p);
    }
    if (wq !== null) {
      const p = parts.get(wq) || { i: '', w: '' };
      p.w += `<span class="wbm wb-w gd${opt ? ' opt' : ''}" title="Waqaf panduan ${idx + 1}${note}"><b>وقف</b><sub>${n}</sub></span>`;
      parts.set(wq, p);
    }
  });
  (rec ? wbPairs(rec) : []).forEach(([wq, ib], idx) => {
    const n = arabDigits(idx + 1);
    const lone = wq === null || ib === null ? ' (belum berpasangan)' : '';
    if (ib !== null) {
      const p = parts.get(ib) || { i: '', w: '' };
      p.i += `<span class="wbm wb-i${lone ? ' lone' : ''}" title="Ibtida' pasangan ${idx + 1}${lone}"><b>ابتداء</b><sub>${n}</sub></span>`;
      parts.set(ib, p);
    }
    if (wq !== null) {
      const p = parts.get(wq) || { i: '', w: '' };
      p.w += `<span class="wbm wb-w${lone ? ' lone' : ''}" title="Waqaf pasangan ${idx + 1}${lone}"><b>وقف</b><sub>${n}</sub></span>`;
      parts.set(wq, p);
    }
  });
  for (const [w, p] of parts) {
    m.set(w, (p.i ? `<span class="wbs wbs-i">${p.i}</span>` : '') + (p.w ? `<span class="wbs wbs-w">${p.w}</span>` : ''));
  }
  return m;
}

/* ---------------- Tajwid ----------------
   Warna tajwid dihitung tajwid.js dari teks Mushaf Madinah KFGQPC (Hafs/Syu'bah), per ayat, lalu disimpan
   di memori. Hasilnya per token (dipisah spasi/nbsp seperti tampilan): potongan huruf + kode hukum. */
const tjCache = new Map();
const tjReady = () => !!(state.settings.tajwid && window.Tajwid);
// Token dipisah spasi & nbsp, sama dengan tampilan per ayat, halaman mushaf, dan data susunan baris
// (nbsp ada sesudah tanda ۞ di awal ayat).
function tjFor(text) {
  let r = tjCache.get(text);
  if (!r) {
    r = window.Tajwid.analyze(text.split(/[  ]/));
    if (tjCache.size > 4000) tjCache.clear();
    tjCache.set(text, r);
  }
  return r;
}
// Warna tajwid dihitung pada teks KFGQPC, lalu dipindah ke kata DigitalKhatt per satuan huruf: huruf dasar
// (\p{Lo}, wau/ya kecil ۥ ۦ, tatwil ـ) beserta harakat & tanda sesudahnya. Bila jumlah satuannya beda,
// tatwil di sisi yang lebih panjang (pembawa hamzah, mis. ـٔ͏َا ↔ أٓ) digabung ke huruf sesudahnya.
// Bila tetap beda (1 kata di seluruh mushaf), kata tampil tanpa warna.
const TJ_BASE = /[\p{Lo}\u06E5\u06E6\u0640]/u;
function tjUnits(str) { // → [{ s: teks satuan, bi: indeks huruf dasarnya (UTF-16), tat: tatwil? }]
  const u = [];
  let i = 0;
  for (const c of str) {
    if (TJ_BASE.test(c) || !u.length) u.push({ s: c, bi: i, tat: c === 'ـ' });
    else u[u.length - 1].s += c;
    i += c.length;
  }
  return u;
}
function tjDropTat(u) {
  const o = [];
  let carry = '';
  for (const x of u) {
    if (x.tat) { carry += x.s; continue; }
    o.push({ ...x, s: carry + x.s });
    carry = '';
  }
  if (carry && o.length) o[o.length - 1].s += carry;
  return o;
}
function tjMapDK(parts, word) {
  if (!parts || !parts.length) return null;
  const partAt = [];
  parts.forEach((x, i) => { for (let k = 0; k < x.t.length; k++) partAt.push(i); });
  let K = tjUnits(parts.map((x) => x.t).join(''));
  let W = tjUnits(word);
  if (W.length > K.length) W = tjDropTat(W);
  else if (K.length > W.length) K = tjDropTat(K);
  if (!W.length || K.length !== W.length) return null;
  const out = [];
  W.forEach((w, j) => {
    const pi = partAt[K[j].bi];
    const last = out[out.length - 1];
    if (last && last.i === pi) last.t += w.s;
    else out.push({ i: pi, t: w.s, r: parts[pi].r });
  });
  return out;
}
const tjGroup = (r) => (r && window.Tajwid.RULES[r] ? window.Tajwid.RULES[r][0] : '');
// Potongan satu kata → HTML; potongan berurutan dengan warna sama digabung dalam satu span.
function tjHTML(parts, fallback) {
  if (!parts) return esc(fallback);
  let html = '';
  let g0 = null;
  let buf = '';
  const flush = () => { if (buf) html += g0 ? `<span class="tj tj-${g0}">${esc(buf)}</span>` : esc(buf); buf = ''; };
  for (const { t, r } of parts) {
    const g = tjGroup(r) || null;
    if (g !== g0) { flush(); g0 = g; }
    buf += t;
  }
  flush();
  return html;
}
// Keterangan warna (Pengaturan).
function tjLegendHTML() {
  if (!window.Tajwid) return '';
  return Object.entries(window.Tajwid.GROUPS).map(([g, lbl]) =>
    `<div class="tj-lg tj-${g}"><span class="tj-dot"></span><span style="color:var(--text)">${esc(lbl)}</span></div>`).join('');
}

// Teks ayat → HTML. Pemisah (spasi/nbsp) dipertahankan apa adanya.
// qv: tanda beda riwayat Syu'bah (indeks potongan); wb: tanda waqaf/ibtida' (indeks kata);
// kt: kata yang punya keterangan cara baca (hasil ktFor); tj: hasil tjFor (warna tajwid) atau null.
function renderArab(text, qv, wb, gd = null, kt = null, tj = null) {
  const parts = text.split(/([  ])/);
  const starts = new Map((qv || []).map((it, k) => [it[0], { len: it[1], n: k + 1 }]));
  const badges = wbBadges(wb, gd);
  let raw = -1;
  let wi = -1;
  let closeAt = -1;
  let html = '';
  let ti = -1; // urutan token (sama dengan text.split(/[  ]/), termasuk token kosong)
  for (const p of parts) {
    if (p === ' ' || p === ' ') { html += p === ' ' ? ' ' : '&nbsp;'; continue; }
    ti++;
    if (!p) continue;
    raw++;
    const isW = isWordTok(p);
    if (isW) wi++;
    const st = starts.get(raw);
    if (st) { html += `<mark class="qv" data-n="${st.n}">`; closeAt = raw + st.len - 1; }
    const bd = isW ? badges.get(wi) : '';
    const kx = isW && kt ? kt.get(wi) : null;
    const ktAttr = kx ? ` data-kt="${kx.join(',')}" title="Ada keterangan cara baca — ketuk"` : '';
    html += isW
      ? `<span class="w${bd ? ' has-wb' : ''}${kx ? ' kt' : ''}" data-w="${wi}" data-t="${esc(p)}"${ktAttr}>${tj ? tjHTML(tj[ti], p) : esc(p)}${bd || ''}</span>`
      : esc(p);
    if (raw === closeAt) { html += '</mark>'; closeAt = -1; }
  }
  return html;
}

function ayatHTML(n, a) {
  const no = a.nomorAyat;
  const marked = isMarked(n, no);
  const readHere = !!(state.readMark && state.readMark.surah === n && state.readMark.ayat === no);
  const note = state.notes[`${n}:${no}`];
  const syb = current && current.syubah;
  const kf = current && current.kfHafs;
  const qv = current && current.beda ? current.beda[`${n}:${no}`] : null;
  const text = arabText(n, a);
  const wb = wbFor(n, no, text);
  const gd = pdFor(n, no, text);
  const kt = ktFor(n, no, text, syb ? 'syubah' : 'hafs');
  // Warna tajwid hanya untuk teks Mushaf Madinah KFGQPC (riwayat bertanda / Syu'bah).
  const tj = (syb || kf) && tjReady() ? tjFor(text) : null;
  const body = renderArab(text, qv, wb.ok && wb.rec ? wb.rec : null, gd, kt, tj);
  let arab;
  if (syb) arab = `${body}&nbsp;<span class="end kfgqpc">${kfgqpcMark(no)}</span>`;
  else if (kf) arab = `${body}&nbsp;<span class="end kf-hafs">${kfgqpcMark(no)}</span>`;
  else arab = `${body} <span class="end">﴿${arabDigits(no)}﴾</span>`;
  const wbWarn = wb.rec && !wb.ok
    ? '<p class="hint wb-warn">Tanda waqaf/ibtida\' ayat ini dibuat di tampilan riwayat lain (susunan kata berbeda), jadi tidak ditampilkan di sini.</p>' : '';
  // Bacaan riwayat lain tidak lagi ditulis di bawah ayat; dilihat lewat lembar "Perbedaan bacaan"
  // (ketuk kata bertanda).
  return `
    <article class="ayat${qv ? ' has-qv' : ''}${(wb.ok && wb.rec) || gd ? ' has-wbm' : ''}" id="a${no}" data-ayat="${no}">
      <div class="ayat-bar">
        <span class="num">${n}:${no}</span>
        <div class="actions">
          <button class="icon-btn ${readHere ? 'on' : ''}" data-act="read-here" aria-pressed="${readHere}" aria-label="Tandai ayat ${no} sebagai bacaan terakhir" title="Tandai sebagai bacaan terakhir">${icon(readHere ? 'readmark-on' : 'readmark')}</button>
          <button class="icon-btn ${marked ? 'on' : ''}" data-act="mark" aria-label="Tandai ayat ${no}">${icon(marked ? 'bookmark-on' : 'bookmark')}</button>
          <button class="icon-btn" data-act="mr-here" aria-label="Putar murottal dari ayat ${no}" title="Putar murottal dari ayat ini">${icon('play')}</button>
          <button class="icon-btn" data-act="copy" aria-label="Salin ayat ${no}">${icon('copy')}</button>
          <button class="icon-btn ${note ? 'on nt-on' : ''}" data-act="note-edit" aria-label="${note ? 'Ubah' : 'Buat'} catatan ayat ${no}" title="${note ? 'Ubah catatan' : 'Buat catatan'}">${icon('note')}</button>
        </div>
      </div>
      <div class="arab-wrap">
        <p class="arab${tj ? ' tj-on' : ''}" lang="ar" dir="rtl">${arab}</p>
      </div>${wbWarn}
      ${syb ? '' : `<p class="latin">${esc(a.teksLatin)}</p>`}
      <p class="trans">${esc(a.teksIndonesia)}</p>
      ${note ? `<button type="button" class="note-box" data-act="note-edit" title="Ubah catatan">
        <span class="note-lbl">${icon('note')} Catatan</span><span class="note-txt">${esc(note.text)}</span></button>` : ''}
    </article>`;
}

async function renderSurah(n, target, seq) {
  app.innerHTML = `
    <header class="topbar rd-bar">
      <a class="icon-btn" href="${navBack()}" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title app-name"><h1>Al-Qur'anku</h1></div>
      <nav class="rd-tools" aria-label="Alat baca">
        ${rtBtn('play-o', 'Murottal', 'data-act="mr-open" aria-label="Murottal (putar bacaan)" title="Murottal (putar bacaan)"')}
        ${rtBtn('page', 'Per halaman', 'data-act="view-page" aria-label="Tampilan halaman mushaf 15 baris" title="Tampilan halaman mushaf (15 baris)"')}
        ${rtBtn('flag', 'Waqaf', `data-act="mark-mode" aria-pressed="${markMode}" aria-label="Mode tandai waqaf &amp; ibtida'" title="Tandai waqaf &amp; ibtida'"`, "Tandai waqaf &amp; ibtida'", markMode)}
        ${rtRot()}${RT_SEP}${RT_SET}
      </nav>
    </header>
    <main class="wrap" id="reader"><div class="loading">Memuat surah…</div></main>`;
  window.scrollTo(0, 0);

  let d;
  try { d = await getJSON('/surat/' + n); }
  catch (e) {
    if (seq === routeSeq) {
      $('#reader').innerHTML = errorBox('Surah belum bisa dimuat. Periksa koneksi internet, atau simpan semua surah untuk offline (di Pengaturan) saat sedang online.');
    }
    return;
  }
  if (seq !== routeSeq) return;

  const riw = RIWAYAH[state.settings.riwayah] ? state.settings.riwayah : 'hafs';
  let syubah = null;
  let kfHafs = null;
  let beda = null;
  const kfFont = riw === 'hafs' && state.settings.arabFont === 'kfhafs';
  if (riw !== 'hafs' || kfFont) {
    try {
      if (kfFont) {
        kfHafs = (await mushafText(HAFS_KF_URL))[n - 1];
        if (!kfHafs || kfHafs.length !== d.jumlahAyat) throw new Error('jumlah ayat tidak cocok');
      } else if (innerIsSyubah(riw)) {
        syubah = (await getSyubah())[n - 1];
        if (!syubah || syubah.length !== d.jumlahAyat) throw new Error('jumlah ayat tidak cocok');
        if (riw === 'bandingS') beda = (await getLocal(BEDA_HAFS_URL)).d || {};
      } else {
        const [h, b] = await Promise.all([mushafText(HAFS_KF_URL), getLocal(BEDA_URL), getSyubah()]);
        kfHafs = h[n - 1];
        if (!kfHafs || kfHafs.length !== d.jumlahAyat) throw new Error('jumlah ayat tidak cocok');
        beda = b.d || {};
      }
    } catch (e) {
      if (seq === routeSeq) {
        $('#reader').innerHTML = errorBox(kfFont
          ? 'Teks Mushaf Madinah belum bisa dimuat. Periksa koneksi internet, atau ganti huruf Arab di Pengaturan.'
          : 'Teks riwayat belum bisa dimuat. Periksa koneksi internet, atau ganti ke riwayat Hafs di Pengaturan.');
      }
      return;
    }
    if (seq !== routeSeq) return;
  }

  await Promise.all([getPanduan(), getKet()]);
  if (seq !== routeSeq) return;
  current = { n, data: d, riwayah: riw, syubah, kfHafs, beda };
  setTimeout(rkTick, 0);
  const ketHint = surahHasKet(n, syubah ? 'syubah' : 'hafs')
    ? '<p class="hint riw-note">Kata <span class="kt-legend">berwarna biru</span> punya keterangan cara baca; ketuk untuk membacanya.</p>' : '';
  let bedaCount = 0;
  if (beda) d.ayat.forEach((a) => { bedaCount += (beda[`${n}:${a.nomorAyat}`] || []).length; });
  document.title = `${d.namaLatin} — Al-Qur'anku`;

  // Penanda pembatas di daftar ayat: "Juz N · Hizb M" di awal juz, "Hizb M" di awal hizb kedua tiap juz.
  const juzAt = new Map();
  JUZ_START.forEach(([s, a], i) => { if (s === n) juzAt.set(a, `Juz ${i + 1}`); });
  HIZB_START.forEach(([s, a], i) => { if (s === n) juzAt.set(a, juzAt.has(a) ? `${juzAt.get(a)} · Hizb ${i + 1}` : `Hizb ${i + 1}`); });

  const prev = d.suratSebelumnya;
  const next = d.suratSelanjutnya;
  const isS = riw === 'bandingS';
  $('#reader').innerHTML = `
    <section class="surah-head">
      <p class="surah-arab" lang="ar" dir="rtl">${esc(d.nama)}</p>
      <h2>${esc(d.namaLatin)}</h2>
      <p class="muted">${esc(d.arti)} · ${placeName(d.nomor)} · ${d.jumlahAyat} ayat</p>
      <div class="seg riw-sw" role="group" aria-label="Riwayat bacaan">${riwSwitch(riw)}</div>
      ${syubah ? `<p class="hint riw-note">Teks Arab riwayat Syu'bah dari Mujamma' Malik Fahd (KFGQPC).
        ${isS ? (bedaCount ? `<b>${bedaCount}</b> kata/frasa <mark class="qv">bertanda</mark> dibaca berbeda pada riwayat Hafs; ketuk kata bertanda untuk melihat perbedaan bacaannya.`
          : 'Tidak ada perbedaan bacaan Hafs di surah ini.') : ''}
        Terjemahan Kemenag mengikuti riwayat Hafs; teks Latin tidak ditampilkan.</p>` : ''}
      ${kfHafs ? `<p class="hint riw-note">Teks Hafs Mushaf Madinah (KFGQPC).
        ${!beda ? '' : bedaCount ? `<b>${bedaCount}</b> kata/frasa <mark class="qv">bertanda</mark> dibaca berbeda pada riwayat Syu'bah; ketuk kata bertanda untuk melihat perbedaan bacaannya.`
          : "Tidak ada perbedaan bacaan Syu'bah di surah ini."}
        ${beda ? "Tanda dihitung otomatis dari perbandingan teks resmi Hafs &amp; Syu'bah." : ''}</p>` : ''}
      ${ketHint}
      <details class="info">
        <summary>Tentang surah ini</summary>
        <p>${esc(stripTags(d.deskripsi))}</p>
      </details>
    </section>
    ${n !== 1 && n !== 9 ? `<p class="bismillah${syubah ? ' kfgqpc' : kfHafs ? ' kf-hafs' : ''}" lang="ar" dir="rtl">${esc(syubah ? syubahData[0][0] : kfHafs ? (await mushafText(HAFS_KF_URL))[0][0] : BISMILLAH)}</p>` : ''}
    <div class="ayat-list">
      ${d.ayat.map((a) => (juzAt.has(a.nomorAyat) ? `<div class="juz-mark">${juzAt.get(a.nomorAyat)}</div>` : '') + ayatHTML(n, a)).join('')}
    </div>
    <nav class="surah-nav">
      ${prev ? `<a class="btn" href="#/surah/${prev.nomor}">${icon('chev-left')} ${esc(prev.namaLatin)}</a>` : '<span></span>'}
      ${next ? `<a class="btn" href="#/surah/${next.nomor}">${esc(next.namaLatin)} ${icon('chev-right')}</a>` : '<span></span>'}
    </nav>
    <p class="source">${syubah
      ? 'Teks Arab riwayat Syu\'bah: KFGQPC Uthmanic Shouba v0.8 (Mujamma\' Malik Fahd). Terjemahan Kemenag RI:'
      : kfHafs ? `Teks Arab: KFGQPC Uthmanic Hafs v0.18${beda ? ' &amp; Shouba v0.8' : ''} (Mujamma' Malik Fahd). Latin &amp; terjemahan Kemenag RI:`
        : 'Sumber teks &amp; terjemahan Kemenag RI:'}
      <a href="https://equran.id" target="_blank" rel="noopener">equran.id</a></p>`;

  if (target > 1) {
    const el = $('#a' + target);
    if (el) {
      el.scrollIntoView({ block: 'start' });
      spotCard(el);
    }
  }
  watchReading(n, d);
  mrMark();
}

// Simpan otomatis ayat yang sedang dibaca sebagai "terakhir dibaca".
function watchReading(n, d) {
  if (!('IntersectionObserver' in window)) return;
  readObserver = new IntersectionObserver((entries) => {
    const seen = entries.filter((e) => e.isIntersecting).map((e) => +e.target.dataset.ayat);
    if (!seen.length) return;
    const no = Math.min(...seen);
    clearTimeout(lastReadTimer);
    lastReadTimer = setTimeout(() => {
      if (!current || current.n !== n) return;
      state.lastRead = { surah: n, ayat: no, namaLatin: d.namaLatin, t: Date.now() };
      saveState();
    }, 800);
  }, { rootMargin: '-80px 0px -65% 0px' });
  $$('.ayat').forEach((el) => readObserver.observe(el));
}

/* ---------------- Tampilan per halaman (Mushaf Madinah 15 baris) ----------------
   Baris per kata mengikuti tata letak resmi (pages-*.json). Pada mode banding,
   kata yang berbeda ditandai di dalam bingkai dan bacaan riwayat lainnya
   ditulis di tepi luar halaman, sejajar dengan barisnya. */
const layoutMem = {};
async function getLayout(kind) {
  if (layoutMem[kind]) return layoutMem[kind];
  const j = await getLocal(PAGES_URL[kind]);
  if (!j || !Array.isArray(j.p) || j.p.length !== 604) throw new Error('Data halaman tidak valid');
  const where = new Map();
  j.p.forEach((pg, i) => pg.forEach((ln) => {
    if (ln && Array.isArray(ln[0])) ln.forEach(([s, a]) => { const k = `${s}:${a}`; if (!where.has(k)) where.set(k, i + 1); });
  }));
  layoutMem[kind] = { p: j.p, where };
  return layoutMem[kind];
}
const layoutKind = () => (innerIsSyubah(state.settings.riwayah) ? 'syubah' : 'hafs');

// Nomor bagian (juz/hizb) tempat ayat s:a berada, dari daftar awal bagian.
function partOf(list, s, a) {
  let j = 1;
  list.forEach(([ls, la], i) => { if (s > ls || (s === ls && a >= la)) j = i + 1; });
  return j;
}
function juzOf(s, a) { return partOf(JUZ_START, s, a); }
function hizbOf(s, a) { return partOf(HIZB_START, s, a); }

async function openPageFor(n, a, seq) {
  app.innerHTML = '<main class="wrap"><div class="loading">Memuat halaman…</div></main>';
  let L;
  try { L = await getLayout(layoutKind()); }
  catch (e) {
    if (seq === routeSeq) app.innerHTML = `<main class="wrap">${errorBox('Data halaman mushaf belum bisa dimuat. Periksa koneksi internet.')}</main>`;
    return;
  }
  if (seq !== routeSeq) return;
  const p = L.where.get(`${n}:${a}`) || L.where.get(`${n}:1`) || 1;
  pageFocus = a > 1 ? `${n}:${a}` : null;
  location.replace(`#/hal/${p}`);
}

/* Mode tampilan halaman mushaf menurut ukuran layar:
   'spread' — layar lebar mendatar (komputer, tablet dimiringkan): 2 halaman berdampingan seperti mushaf
              terbuka (ganjil di kanan, genap di kiri), kecuali Pengaturan memilih 1 halaman.
   'scroll' — HP dimiringkan (layar pendek): 1 halaman selebar layar, digulir ke bawah.
   'single' — selain itu: 1 halaman utuh setinggi layar. Mode hafalan selalu 1 halaman. */
function pageMode(hafal) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w > h && h < 500) return 'scroll';
  if (!hafal && state.settings.pageSpread !== 'satu' && w >= 900 && w >= h * 1.15) return 'spread';
  // Tampilan diputar (v61): 1 halaman di layar mendatar → selebar layar & digulir, supaya layar terisi penuh.
  if (rotOn() && !hafal && w > h) return 'scroll';
  return 'single';
}
let lastPageMode = null;
// HP dimiringkan → pesan singkat (sekali tiap masuk mode gulir).
function notePageMode(mode) {
  if (mode === 'scroll' && lastPageMode !== 'scroll' && window.matchMedia('(pointer: coarse)').matches) {
    toast(rotOn() ? 'Tampilan diputar — halaman selebar layar, gulir ke bawah' : 'Mode gulir layar penuh — tegakkan HP untuk melihat 1 halaman utuh', 3500);
  }
  lastPageMode = mode;
  const r = $('#reader');
  if (r) r.classList.toggle('scroll-on', mode === 'scroll');
}

// Isi satu halaman mushaf (bingkai 15 baris) beserta datanya. ctx dipakai bersama oleh halaman-halaman
// yang tampil, jadi nomor catatan riwayat dan urutan kata hafalan bersambung antarhalaman.
// Baris rata tengah di Mushaf Madinah cetak: halaman 1–2 seluruhnya, dan baris-baris pendek di bagian
// akhir surah berikut (halaman → nomor baris). Semua baris lain rata kanan-kiri. Daftar ini hasil ukur lebar
// baris pada font halaman cetak KFGQPC (QCF4): 8.591 baris selebar penuh (95–105%), hanya baris-baris
// ini yang jauh lebih pendek (50–89%).
const CENTER_LINES = {
  255: [2], 528: [9], 534: [6], 545: [6], 586: [1], 593: [2], 594: [5], 600: [10],
  602: [5, 11, 15], 603: [10, 15], 604: [4, 9, 14, 15],
};
function buildPage(p, ctx) {
  const { L, T, beda, hafal } = ctx;
  const rows = L.p[p - 1];
  const centerAt = (ctx.Q ? ctx.Q.c && ctx.Q.c[p] : CENTER_LINES[p]) || [];
  let first = null;
  const surahsHere = [];
  const notes = []; // { line, n, text }
  const rubMarks = []; // { line, i }: awal rub' (seperempat hizb) di halaman ini
  const html = rows.map((ln, li) => {
    if (!ln) return '<div class="ln"></div>';
    if (ln[0] === 'H') {
      const su = ctx.nameOf(ln[1]);
      if (!surahsHere.includes(ln[1])) surahsHere.push(ln[1]);
      // Kepala surah: nama surah di bingkai tengah (huruf & bingkai sesuai Pengaturan).
      return `<div class="ln hdr">${shHTML(ln[1], su ? su.nama : '')}</div>`;
    }
    if (ln[0] === 'B') return `<div class="ln bsm" lang="ar" dir="rtl">${esc((ctx.D || T)[0][0])}</div>`;
    let out = '';
    for (const [s, a, from, to, eAt] of ln) {
      const toks = T[s - 1][a - 1].split(/[  ]/);
      if (!first && from < toks.length) first = [s, a];
      // Awal rub'/hizb/juz di baris ini → tanda tepi (halaman 1 tidak bertanda, seperti Mushaf Madinah).
      const ri = from === 0 ? RUB_IDX.get(`${s}:${a}`) : undefined;
      if (ri) rubMarks.push({ line: li, i: ri });
      if (!surahsHere.includes(s)) surahsHere.push(s);
      // Pemisah token WAJIB spasi + nbsp (nbsp ada sesudah ۞ di awal 199 ayat): sama dengan indeks
      // pages-*.json & beda-*.json. Bila nbsp hilang, kata/tanda di ayat-ayat itu bergeser satu.
      // (toks dibuat di awal perulangan.)
      const qv = beda ? beda[`${s}:${a}`] || [] : [];
      // Tanda waqaf/ibtida' pribadi (hanya bila susunan kata cocok dengan teks yang tampil).
      const wbr = wbFor(s, a, T[s - 1][a - 1]);
      const badges = hafal || ctx.tf ? new Map() : wbBadges(wbr.ok ? wbr.rec : null, pdFor(s, a, T[s - 1][a - 1]));
      const ktm = hafal || ctx.tf ? null : ktFor(s, a, T[s - 1][a - 1], ctx.inner);
      const tjp = ctx.tj ? tjFor(T[s - 1][a - 1]) : null;
      // Huruf DigitalKhatt: kata ke-wi diganti kata DigitalKhatt (indeks kata sama); tanda lain tetap.
      // Satuan kosong = kata yang tandanya tidak tergambar benar di DigitalKhatt (isymam ۬ pada د, Syu'bah
      // 18:2 & 18:76) → tetap teks & huruf KFGQPC riwayat itu.
      const dkw = ctx.D ? ctx.D[s - 1][a - 1].split(' ') : null;
      // Huruf Mushaf Madinah (QCF V2): kode glif per token (kata & ۞); kosong = sudah tergabung di glif token
      // sebelumnya. Tanda waqaf & ۩ sudah tergambar di dalam glif kata. Kode terakhir = penanda akhir ayat.
      const qt = ctx.Q ? ctx.Q.s[s - 1][a - 1].split(' ') : null;
      let wi = toks.slice(0, from).filter(isWordTok).length - 1;
      for (let r = from; r <= to; r++) {
        const t = toks[r];
        if (!t) continue;
        const q = qv.find((it) => r >= it[0] && r < it[0] + it[1]);
        let cls = 'pw';
        let sup = '';
        let wAttr = '';
        let qnAttr = '';
        let shown = t;
        if (isWordTok(t)) {
          wi++;
          if (qt) { shown = qt[r] || ''; cls += ' qp'; }
          else if (dkw && dkw[wi]) shown = dkw[wi];
          else if (dkw) cls += ` ${ctx.fontCls}`;
          wAttr = ` data-w="${wi}" data-t="${esc(t)}"`;
          const bd = badges.get(wi);
          if (bd) { sup += bd; cls += ' has-wb'; }
          const kx = ktm ? ktm.get(wi) : null;
          if (kx) { cls += ' kt'; wAttr += ` data-kt="${kx.join(',')}"`; }
          if (hafal) {
            out += `<span class="${cls} hid" data-k="${s}:${a}" data-q="${ctx.quizWords.length}">${esc(shown)}</span>`;
            ctx.quizWords.push({ t, s, a });
            continue;
          }
        } else if (qt) {
          if (!qt[r]) continue; // ۞ yang sudah tergambar di glif kata sesudahnya
          shown = qt[r];
          cls += ' qp';
        }
        if (q) {
          cls += ' qv';
          // nomor catatan (bertambah di kata terakhir frasa) & indeksnya di data beda ayat ini
          qnAttr = ` data-qn="${ctx.noteN + 1}" data-qi="${qv.indexOf(q)}"`;
          // Tanpa nomor di dalam bingkai (seperti mushaf cetak); kata merah menyala pelan sebagai penanda.
          if (r === q[0] + q[1] - 1) {
            ctx.noteN++;
            notes.push({ line: li, n: ctx.noteN, text: q[2] });
          }
        }
        const tparts = tjp ? (shown === t ? tjp[r] : tjMapDK(tjp[r], shown)) : null;
        out += `<span class="${cls}" data-k="${s}:${a}"${wAttr}${qnAttr}>${tparts ? tjHTML(tparts, shown) : esc(shown)}${sup}</span>`;
      }
      // Penanda akhir ayat: di baris token terakhir, kecuali tata letak QCF V2 menulisnya di baris berikutnya
      // (eAt 0 = bukan di baris ini, 1 = baris ini hanya memuat penanda akhir).
      if (eAt === undefined ? to === toks.length - 1 : eAt === 1) {
        out += qt ? `<span class="pw end qp" data-k="${s}:${a}">${qt[qt.length - 1]}</span>`
          : `<span class="pw end" data-k="${s}:${a}">${ctx.D ? `۝${arabDigits(a)}` : kfgqpcMark(a)}</span>`;
      }
    }
    const center = p <= 2 || centerAt.includes(li + 1);
    return `<div class="ln txt${center ? ' center' : ''}">${out}</div>`;
  }).join('');

  if (!first) { // halaman tanpa ayat (tidak terjadi pada data resmi)
    const nx = L.p.slice(p).flat().find((x) => x && Array.isArray(x[0]));
    first = nx ? nx[0].slice(0, 2) : [114, 1];
  }
  // Nama surah & juz mengikuti kepala halaman Mushaf Madinah (lihat HEAD_SURAH/HEAD_JUZ); selain halaman
  // yang dicatat, isinya satu surah & satu juz. Hizb: hizb ayat pertama, tetapi bila kepala halaman sudah
  // menulis juz baru (hal. 62 & 502), hizb pertama juz itu supaya pasangan juz–hizb tetap benar.
  const headS = HEAD_SURAH[p] || [first[0]];
  const juz = HEAD_JUZ[p] || juzOf(first[0], first[1]);
  const hizb = Math.max(hizbOf(first[0], first[1]), juz * 2 - 1);
  return { p, rows: rows.length, html, first, surahsHere, notes, rubMarks, headS, juz, hizb, qpc: !!ctx.Q };
}

// HTML satu halaman: bingkai, nomor halaman, catatan tepi, tanda tepi rub'. bar = bilah atas (1 halaman)
// atau '' (2 halaman: bilah atasnya satu untuk kedua halaman).
function pageHTML(pg, ctx, bar) {
  const { frameCls, noteCls, withNotes, inner, tj } = ctx;
  // Catatan tepi (layar lebar saja), tanpa nomor: setiap kata dibungkus .nw agar tidak pernah terpotong
  // di tengah kata. Layar sempit (HP): catatan tepi disembunyikan; bacaannya dilihat lewat lembar
  // "Perbedaan bacaan" (ketuk kata merah).
  const otherName = inner === 'syubah' ? 'Hafs' : "Syu'bah";
  const noteWords = (t) => t.split(/[  ]+/).filter(Boolean).map((w) => `<span class="nw">${esc(w)}</span>`).join(' ');
  const notesHTML = withNotes ? `
        <aside class="pg-notes" aria-label="Bacaan riwayat ${otherName}">
          ${pg.notes.map((x) => `<div class="pn" data-line="${x.line}" data-n="${x.n}" data-act="pn-show" title="Bacaan ${otherName} — ketuk untuk perbandingan"><span class="pn-t ${noteCls}" lang="ar" dir="rtl">${noteWords(x.text)}</span></div>`).join('')}
        </aside>` : '';
  // Tanda tepi awal rub'/hizb/juz seperti Mushaf Madinah. Layar lebar: tulisan lengkap bertumpuk di tepi;
  // HP: tanda emas kecil (tepi terlalu sempit) — ketuk untuk tulisan lengkapnya. Letak tingginya disetel fitPage.
  const rubHTML = pg.rubMarks.length ? `
        <div class="rub-marks">
          ${pg.rubMarks.map(({ line, i }) => {
            const lb = rubLabel(i);
            return `<button type="button" class="rm" data-line="${line}" data-act="rub-info" data-ar="${esc(lb.ar.join(' '))}" data-id="${esc(lb.id)}"
              title="${esc(lb.id)}" aria-label="${esc(lb.id)}"><span class="rm-t" lang="ar" dir="rtl">${lb.ar.map((x) => `<span>${esc(x)}</span>`).join('')}</span></button>`;
          }).join('')}
        </div>` : '';
  return `
      <div class="mpage ${pg.p % 2 ? 'odd' : 'even'}" data-p="${pg.p}" style="--rows:${pg.rows}">
        ${bar}
        <div class="frame ${frameCls}${tj ? ' tj-on' : ''}${pg.qpc ? ' qpc' : ''}"${pg.qpc ? ` style="--qpc-f:qpc-p${pg.p}"` : ''} lang="ar" dir="rtl">${pg.html}</div>
        <div class="pg-foot">
          <button type="button" class="pill pg-pill" data-act="pg-strip" title="Ketuk atau tahan untuk memilih halaman"
            aria-label="Halaman ${pg.p}. Ketuk atau tahan untuk memilih halaman">Hal. ${pg.p}<span class="sep" aria-hidden="true"></span><span lang="ar" aria-hidden="true">${arabDigits(pg.p)}</span></button>
        </div>
        ${notesHTML}
        ${rubHTML}
      </div>`;
}

// hafal = true: mode hafalan — semua kata disembunyikan, hanya nomor ayat yang terlihat.
// tf = bagian tahfidz { k, p }: halaman tampil utuh untuk dihafal (kata disembunyikan oleh tfApply).
async function renderPage(p, seq, hafal = false, tf = null) {
  const riw = RIWAYAH[state.settings.riwayah] ? state.settings.riwayah : 'hafs';
  const inner = innerIsSyubah(riw) ? 'syubah' : 'hafs';
  const fontCls = inner === 'syubah' ? 'kfgqpc' : 'kf-hafs';
  const noteCls = inner === 'syubah' ? 'kf-hafs' : 'kfgqpc';
  let dk = state.settings.mushafFont === 'dk';
  // Huruf Mushaf Madinah memanjang: Hafs saja. Diutamakan di atas warna tajwid (keputusan pengguna, v78):
  // warna tajwid per huruf tidak bisa pada glif per kata, jadi halaman berhuruf ini tampil tanpa warna tajwid.
  // Warna tajwid tetap ada di tampilan per ayat, "Tajwid ayat ini", dan huruf KFGQPC/DigitalKhatt.
  let qpc = state.settings.mushafFont === 'qpc' && inner === 'hafs';
  const tjOn = !hafal && !tf && tjReady();
  const withNotes = !hafal && !tf && (riw === 'banding' || riw === 'bandingS');
  const base = hafal ? '#/hafalan/' : '#/hal/';
  // 2 halaman: halaman ganjil (kanan) + genap sesudahnya (kiri), apa pun nomor halaman di alamat.
  const mode = pageMode(hafal || !!tf);
  const spread = mode === 'spread';
  const p0 = spread ? p - ((p + 1) % 2) : p;
  const ps = spread ? [p0, p0 + 1] : [p];
  const pLbl = ps.join('–');
  stopQuiz();
  document.title = `${tf ? 'Tahfidz · ' : hafal ? 'Hafalan · ' : ''}Halaman ${pLbl} — Al-Qur'anku`;
  // Mode baca: bilah alat disembunyikan agar fokus membaca; muncul saat halaman diketuk.
  if (tf) {
    app.innerHTML = `${tfTop(`Tahfidz · Halaman ${p}`, '')}
    <main class="page-wrap${mode === 'scroll' ? ' scroll-on' : ''}" id="reader"><div class="loading">Memuat halaman…</div></main>`;
  } else app.innerHTML = `
    <header class="topbar rd-bar${hafal ? '' : ' auto-hide'}">
      <a class="icon-btn" href="${hafal ? '#/belajar/hafalan' : navBack()}" aria-label="Kembali">${icon('back')}</a>
      ${hafal ? `<div class="top-title"><h1 id="tt">Hafalan · Halaman ${pLbl}</h1><p id="ts"></p></div>`
        : `<div class="top-title app-name"><h1>Al-Qur'anku</h1></div>`}
      <nav class="rd-tools" aria-label="Alat baca">
      ${hafal
        ? rtBtn('page', 'Buka halaman', `href="#/hal/${p}" aria-label="Buka halaman ini (keluar dari hafalan)" title="Buka halaman (keluar hafalan)"`)
        : `${rtBtn('play-o', 'Murottal', 'data-act="mr-open" aria-label="Murottal (putar bacaan)" title="Murottal (putar bacaan)"')}
        ${rtBtn('readmark', 'Batas baca', `data-act="read-pick" aria-pressed="${readPick}" aria-label="Tandai bacaan terakhir" title="Tandai bacaan terakhir"`, 'Tandai bacaan terakhir', readPick)}
        <div class="rt-more" id="rt-more">
          ${rtBtn('flag', 'Waqaf', `data-act="mark-mode" aria-pressed="${markMode}" aria-label="Mode tandai waqaf &amp; ibtida'" title="Tandai waqaf &amp; ibtida'"`, "Tandai waqaf &amp; ibtida'", markMode)}
          ${rtBtn('lamp', 'Hafalan', `href="#/hafalan/${p}" aria-label="Hafalan halaman ini" title="Hafalan halaman ini"`, 'Hafalan halaman ini')}
          ${rtBtn('ayat', 'Per ayat', 'data-act="view-ayat" aria-label="Tampilan per ayat dengan terjemahan" title="Tampilan per ayat (dengan terjemahan)"', 'Tampilan per ayat')}
        </div>
        <button type="button" class="icon-btn rt rt-dots" data-act="rt-more" aria-expanded="false" aria-controls="rt-more" aria-label="Alat lainnya" title="Alat lainnya">${icon('dots')}</button>`}
        ${rtRot()}${RT_SEP}${RT_SET}
      </nav>
    </header>
    <main class="page-wrap${hafal ? '' : ' read'}${spread ? ' spread-on' : ''}${mode === 'scroll' ? ' scroll-on' : ''}" id="reader"><div class="loading">Memuat halaman…</div></main>`;

  let L, T, D = null, Q = null, beda = null, list = null;
  try {
    [L, T] = await Promise.all([getLayout(inner), mushafText(inner === 'syubah' ? SYUBAH_URL : HAFS_KF_URL), getPanduan(), getKet()]);
    if (dk) {
      try { D = await mushafText(inner === 'syubah' ? DK_SY_URL : DK_URL); } catch (e) {
        dk = false;
        if (seq === routeSeq) toast('Huruf DigitalKhatt belum tersimpan di perangkat; sementara memakai huruf KFGQPC.', 4500);
      }
    }
    if (qpc) {
      try {
        Q = await qpcData();
        const ok = await Promise.all(ps.map(qpcFace));
        if (!ok.every(Boolean)) throw new Error('huruf halaman');
      } catch (e) {
        qpc = false;
        Q = null;
        if (seq === routeSeq && !qpcWarned) {
          qpcWarned = true;
          toast('Huruf Mushaf Madinah halaman ini belum tersimpan di perangkat; sementara memakai huruf KFGQPC.', 4500);
        }
      }
    }
    if (withNotes) beda = (await getLocal(riw === 'banding' ? BEDA_URL : BEDA_HAFS_URL)).d || {};
  } catch (e) {
    if (seq === routeSeq) $('#reader').innerHTML = errorBox('Halaman mushaf belum bisa dimuat. Periksa koneksi internet, atau simpan data offline di Pengaturan saat sedang online.');
    return;
  }
  try { list = await getJSON('/surat'); } catch (e) { list = null; }
  if (seq !== routeSeq) return;

  const nameOf = (s) => (list && list[s - 1] ? list[s - 1] : null);
  const frameCls = dk ? 'dk-madina' : fontCls;
  const ctx = { L: Q ? { ...L, p: Q.p } : L, T, D, Q, beda, hafal, tf: !!tf, nameOf, inner, fontCls, frameCls, noteCls, withNotes, tj: tjOn && !Q, noteN: 0, quizWords: [] };
  const pages = ps.map((q) => buildPage(q, ctx));
  const uniq = (arr) => [...new Set(arr)];
  const range = (arr) => (arr.length > 1 ? `${arr[0]}–${arr[arr.length - 1]}` : `${arr[0]}`);
  const first = pages[0].first;
  const surahsHere = uniq(pages.flatMap((x) => x.surahsHere));
  const headS = uniq(pages.flatMap((x) => x.headS));
  const juzs = uniq(pages.map((x) => x.juz));
  const hizbs = uniq(pages.map((x) => x.hizb));
  pageCur = { p: ps[0], ps, mode, first, hafal: hafal || !!tf, tf: !!tf, T, fontCls, nameOf, beda, inner, headS, juz: juzs[0], juzs, qpc };
  // Huruf halaman tetangga dimuat lebih dulu supaya geser halaman tetap lancar.
  if (qpc) setTimeout(() => { const z = ps[ps.length - 1]; [z + 1, ps[0] - 1, z + 2, ps[0] - 2].forEach((q) => { qpcFace(q); }); }, 600);
  setTimeout(rkTick, 0);
  if (hafal && markMode) setMarkMode(false);
  const juzLbl = `Juz ${range(juzs)}, Hizb ${range(hizbs)}`;
  const names = surahsHere.map((s) => (nameOf(s) ? nameOf(s).namaLatin : `Surah ${s}`)).join(' · ');
  if ($('#ts')) $('#ts').textContent = `${names} · ${juzLbl}`;
  if (!hafal && !tf) {
    state.lastRead = { surah: first[0], ayat: first[1], namaLatin: nameOf(first[0]) ? nameOf(first[0]).namaLatin : `Surah ${first[0]}`, page: ps[0], t: Date.now() };
    saveState();
  }
  const level = HF_LEVELS[state.settings.hfLevel] ? state.settings.hfLevel : 'mudah';

  // Bilah atas yang selalu tampil (bersih, tanpa tombol alat): nama surah · saklar riwayat · juz.
  // Ketuk nama surah / juz → dropdown daftar surah / juz. Ketuk nomor ayat untuk memilih ayat; tahan
  // sebuah ayat untuk menu ayat (catatan, penanda, dll.); ketuk/tahan nomor halaman untuk memilih halaman.
  // Label surah dicoba dari yang terlengkap; fitPage memakai yang pertama muat di bilah atas.
  const latinOf = (s) => (nameOf(s) ? nameOf(s).namaLatin : `Surah ${s}`);
  const surahLbl = headS.map((s) => `${s}. ${latinOf(s)}`).join(' · ');
  const surahFits = [surahLbl, headS.map(latinOf).join(' · ')];
  if (headS.length > 1) surahFits.push(`${latinOf(headS[0])} +${headS.length - 1}`, `${latinOf(headS[0])}…`);
  const bar = `
        <div class="pg-bar">
          <button type="button" class="pill pg-surah dd-btn" data-act="dd" data-v="surah" aria-haspopup="true" aria-expanded="false"
            data-fits="${esc(surahFits.join('|'))}" title="Pilih surah" aria-label="${esc(surahLbl)} — pilih surah"><span class="t">${esc(surahLbl)}</span></button>
          ${hafal || tf ? '<span></span>' : `<div class="seg riw-sw" role="group" aria-label="Riwayat bacaan">${riwSwitch(riw)}</div>`}
          <button type="button" class="pill pg-juz dd-btn" data-act="dd" data-v="juz" aria-haspopup="true" aria-expanded="false"
            title="Pilih juz" aria-label="${juzLbl} — pilih juz"><span class="t">${juzLbl}</span></button>
        </div>`;
  // Panah pindah halaman di samping halaman (komputer bermouse saja; HP/tablet cukup digeser).
  // Arah mushaf: panah kiri = halaman berikutnya, panah kanan = halaman sebelumnya (2 halaman: lompat 2).
  const arrow = (to, side, label) => (hafal || tf ? '' : to >= 1 && to <= 604
    ? `<a class="pg-arrow" href="${base}${to}" aria-label="${label} (hal. ${to})" title="${label} (hal. ${to})">${icon(side)}</a>`
    : '<span class="pg-arrow off" aria-hidden="true"></span>');
  // 2 halaman: halaman kanan (ganjil) lebih dulu di urutan baca; letaknya dibalik oleh CSS (row-reverse).
  const body = spread
    ? `<div class="sp">${bar}<div class="sp-pages">${pages.map((pg) => pageHTML(pg, ctx, '')).join('')}</div></div>`
    : pageHTML(pages[0], ctx, bar);
  $('#reader').innerHTML = `
    ${hafal ? `
    <div class="seg hf-seg" role="group" aria-label="Tingkat kesulitan">
      ${Object.entries(HF_LEVELS).map(([k, v]) => `<button type="button" class="${k === level ? 'active' : ''}" data-act="hf-level" data-l="${k}" aria-pressed="${k === level}" title="${esc(v.desc)}">${esc(v.label)}</button>`).join('')}
    </div>
    <p class="hint hf-desc">${esc(HF_LEVELS[level].desc)} · Riwayat ${esc(RIWAYAH_SHORT[inner])}</p>` : ''}
    <div class="mushaf${spread ? ' spread' : ''}${withNotes ? ' has-notes' : ''}${hafal ? ' hafal' : ''}${tf ? ' tf' : ''}">
      ${arrow(ps[0] + ps.length, 'chev-left', 'Halaman berikutnya')}
      ${body}
      ${arrow(ps[0] - ps.length, 'chev-right', 'Halaman sebelumnya')}
    </div>
    ${hafal ? `<nav class="pg-nav">
      ${p < 604 ? `<a class="btn" href="${base}${p + 1}" aria-label="Halaman berikutnya">${icon('chev-left')} ${p + 1}</a>` : '<span></span>'}
      <label class="pg-go">Hal. <input id="pg-input" type="number" min="1" max="604" value="${p}" inputmode="numeric" aria-label="Lompat ke halaman"></label>
      ${p > 1 ? `<a class="btn" href="${base}${p - 1}" aria-label="Halaman sebelumnya">${p - 1} ${icon('chev-right')}</a>` : '<span></span>'}
    </nav>` : ''}`;
  window.scrollTo(0, 0);

  const go = $('#pg-input');
  if (go) go.addEventListener('change', () => {
    const v = Math.min(604, Math.max(1, parseInt(go.value, 10) || p));
    if (v !== p) location.hash = `${base}${v}`;
  });
  // Ayat tujuan lompatan menyala sekali setelah halaman selesai ditata (lihat di bawah).
  const focusK = pageFocus;
  pageFocus = null;
  if (!hafal && !tf) {
    try {
      if (!localStorage.getItem('alquranku:hint-menu')) {
        localStorage.setItem('alquranku:hint-menu', '1');
        toast('Ketuk halaman untuk menampilkan menu');
      } else if (!localStorage.getItem('alquranku:hint-ayat')) {
        localStorage.setItem('alquranku:hint-ayat', '1');
        toast('Tahan ayat untuk catatan & menu ayat · ketuk nomor ayat untuk pindah ayat', 4500);
      }
    } catch (e) { /* abaikan */ }
  }
  notePageMode(mode);
  const pgFont = dk ? 'DigitalKhatt New Madina' : inner === 'syubah' ? 'KFGQPC Shouba' : 'KFGQPC Hafs';
  try {
    await Promise.all([document.fonts.load(`20px "${pgFont}"`, 'بسم'), loadShFont(),
      dk && inner === 'syubah' ? document.fonts.load('20px "KFGQPC Shouba"', 'بسم') : null]);
  } catch (e) { /* abaikan */ }
  if (seq !== routeSeq) return;
  fitPage();
  if (!hafal && !tf) { showReadMark(); showNoteMarks(); }
  if (focusK) flashAyat(focusK);
  mrMark();
  if (hafal) startQuiz({ p, inner, fontCls, level, words: ctx.quizWords, T });
  if (tf) tfStart(tf);
}

// Ukuran halaman tetap seperti mushaf cetak: bingkai berproporsi tetap (tinggi = PAGE_RATIO x lebar),
// 15 baris sama tinggi, dan ukuran huruf sama di semua halaman. Baris direnggangkan rata kanan-kiri;
// baris yang sedikit lebih panjang dari rata-rata dikecilkan sendiri agar tetap muat.
const PAGE_RATIO = 1.5;
const MAX_RATIO = 1.85; // batas tinggi:lebar saat halaman dipanjangkan mengisi layar HP
const MIN_RATIO = 1.3; // batas tinggi:lebar saat halaman dipadatkan di HP yang pendek
// Lebar baris penuh (em) ≈ persentil ke-90 lebar alami semua baris (diukur: Hafs 18,15; Syu'bah 17,9;
// DigitalKhatt 2,5% lebih lebar dari KFGQPC Hafs → 19).
const LINE_EM = { 'kf-hafs': 18.5, kfgqpc: 18.3, 'dk-madina': 19, qpc: QPC_LINE_EM };
function fitPage() {
  const reader = $('#reader');
  const mps = $$('.mpage');
  const frames = mps.map((m) => $('.frame', m));
  if (!reader || !mps.length || frames.some((f) => !f)) return;
  const mp = mps[0];
  const frame = frames[0];
  // Lebar alami tiap baris (em), diukur pada huruf 20px; semua halaman yang tampil diukur sekaligus.
  const lines = frames.map((f) => $$('.ln.txt', f));
  frames.forEach((f) => { f.classList.add('measure'); f.style.setProperty('--pg-fs', '20px'); });
  lines.flat().forEach((l) => { l.style.fontSize = ''; });
  const ems = lines.map((ls) => ls.map((l) => l.scrollWidth / 20));
  frames.forEach((f) => { f.classList.remove('measure'); f.style.removeProperty('--pg-fs'); });
  const px = (el, ...props) => { const cs = getComputedStyle(el); return props.reduce((t, k) => t + (parseFloat(cs[k]) || 0), 0); };
  const chrome = px(mp, 'paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth')
    + px(frame, 'paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth', 'marginLeft', 'marginRight');
  // Panah di samping halaman (bila tampil) ikut memakan lebar.
  const arr = $('.pg-arrow');
  const arrW = arr ? 2 * (arr.offsetWidth + px(arr, 'marginLeft', 'marginRight')) : 0;
  const wrapW = reader.clientWidth - px(reader, 'paddingLeft', 'paddingRight') - arrW;
  const n = mps.length; // 1 atau 2 halaman berdampingan
  const mode = pageCur ? pageCur.mode : 'single';
  // HP dimiringkan (mode gulir): halaman selebar layar, tingginya bebas (digulir).
  const hafal = pageCur && pageCur.hafal;
  // Tampilan diputar (v61): bacaan memenuhi layar — tanpa batas lebar, tanpa ruang kosong untuk bilah alat
  // (bilah alat menimpa halaman saat dimunculkan), dan tinggi halaman mengisi layar (1 maupun 2 halaman).
  const full = rotOn() && !!pageCur && !hafal && !pageCur.tf;
  let fw = (wrapW - n * chrome) / n;
  if (!full) fw = Math.min(fw, mode === 'scroll' ? 900 : 620);
  const tb = $('.topbar');
  const tbH = tb ? tb.offsetHeight : 60;
  let availH = window.innerHeight - 200;
  const padTop = full ? 6 : tbH + 4;
  if (!hafal) {
    // Mode baca: ruang kosong di atas setinggi bilah alat, supaya saat bilah alat muncul ia tidak
    // menutupi bilah nama surah · riwayat · juz. Tinggi yang tersisa diisi halaman.
    reader.style.paddingTop = `${padTop}px`;
    const outer = (el) => (el ? el.offsetHeight + px(el, 'marginTop', 'marginBottom') : 0);
    availH = window.innerHeight - px(reader, 'paddingTop', 'paddingBottom') - px(document.body, 'paddingBottom')
      - outer($('.pg-bar', reader)) - outer($('.pg-foot', mp)) - 2;
  }
  // Tahfidz: halaman utuh muat di antara bilah atas dan panel menghafal di bawah.
  const tfm = !!(pageCur && pageCur.tf);
  if (tfm) {
    const outer = (el) => (el ? el.offsetHeight + px(el, 'marginTop', 'marginBottom') : 0);
    const bar = $('#tf-bar');
    availH = window.innerHeight - tbH - px(reader, 'paddingTop', 'paddingBottom') - outer($('.pg-bar', reader))
      - outer($('.pg-foot', mp)) - (bar ? bar.offsetHeight : 200) - 8;
  }
  // Layar lebar: halaman utuh (1 atau 2) muat setinggi layar.
  if (mode !== 'scroll' && window.innerWidth >= 700) fw = Math.min(fw, Math.max(320, availH / (full ? MIN_RATIO : PAGE_RATIO)));
  fw = Math.max(150, Math.floor(fw));
  // HP (lebar terbatas): tinggi halaman mengikuti tinggi layar dengan mengatur jarak antarbaris —
  // paling panjang MAX_RATIO x lebar, paling pendek MIN_RATIO x lebar (HP pendek). Ukuran huruf tidak
  // berubah kecuali jarak baris terlalu rapat. Sisa ruang (layar sangat tinggi) dibagi atas-bawah.
  let fh = fw * PAGE_RATIO;
  if (((!hafal || tfm) && mode === 'single' && window.innerWidth < 700) || (full && mode !== 'scroll')) fh = Math.max(fw * MIN_RATIO, Math.min(availH, fw * MAX_RATIO));
  if (!hafal && availH > fh) reader.style.paddingTop = `${padTop + Math.floor((availH - fh) / 2)}px`;
  const lh = fh / 15;
  const K = LINE_EM[['qpc', 'kfgqpc', 'dk-madina'].find((c) => frame.classList.contains(c)) || 'kf-hafs'];
  const fs = Math.min(fw / K, lh / 1.7);
  mps.forEach((m) => {
    m.style.setProperty('--fw', fw + 'px');
    m.style.setProperty('--lh', lh.toFixed(2) + 'px');
    m.style.setProperty('--pg-fs', fs.toFixed(2) + 'px');
  });
  // Rata kanan-kiri/tengah sudah ditentukan saat halaman dibuat (CENTER_LINES); di sini hanya baris
  // yang kepanjangan dikecilkan agar muat.
  lines.forEach((ls, j) => ls.forEach((l, i) => {
    if (ems[j][i] * fs > fw) l.style.fontSize = (fw / ems[j][i]).toFixed(2) + 'px';
  }));
  // Nama surah panjang di layar sempit: tanpa nomor surah agar tidak terpotong.
  // (Beberapa surah di kepala halaman juz 30: tanpa nomor, lalu nama pertama + jumlah sisanya, lalu
  // nama pertama + "…". Daftar lengkapnya tetap terlihat di dropdown surah.)
  const sp = $('.pg-surah');
  const st = sp && $('.t', sp);
  if (st && sp.dataset.fits) {
    for (const t of sp.dataset.fits.split('|')) {
      st.textContent = t;
      if (st.scrollWidth <= st.clientWidth) break;
    }
  }
  alignTopbar();
  placeNotes();
  placeRubMarks();
  centerShNames();
  placePop();
}

// Layar lebar dengan 2 halaman berdampingan: isi bilah alat dilebarkan sejajar tepi bilah
// surah · riwayat · juz di bawahnya (bawaan: selebar 744px di tengah).
function alignTopbar() {
  const tb = $('.topbar.rd-bar');
  if (!tb) return;
  tb.style.paddingLeft = tb.style.paddingRight = '';
  const bars = $$('.pg-bar');
  if (!bars.length || window.innerWidth < 720) return;
  const rs = bars.map((x) => x.getBoundingClientRect());
  const l = Math.min(...rs.map((r) => r.left));
  const r = Math.max(...rs.map((x) => x.right));
  if (r - l <= 744) return;
  const vw = document.documentElement.clientWidth;
  tb.style.paddingLeft = `${Math.max(12, Math.round(l))}px`;
  tb.style.paddingRight = `${Math.max(12, Math.round(vw - r))}px`;
}

// Nama surah di kepala surah (s = nomor surah, nm = nama Arab untuk pembaca layar & cadangan).
// .sh-q: ligatur font QUL ("surah-icon surah003" → سورة آل عمران). .sh-a: teks Arab biasa, hanya
// dipakai bila font QUL gagal dimuat (kelas sh-fallback di <html>).
// Ikon tempat turun di banner: Ka'bah (Makkiyah) dan kubah hijau Masjid Nabawi (Madaniyah).
const SH_ICONS = {
  K: '<svg class="sh-ic kaaba" viewBox="0 0 24 24" aria-hidden="true"><path class="k-top" d="M12 3 21 7 12 11 3 7Z"/>'
    + '<path class="k-l" d="M3 7 12 11V21L3 17Z"/><path class="k-r" d="M12 11 21 7V17L12 21Z"/>'
    + '<path class="k-band" d="M3 9.4 12 13.4V15L3 11ZM12 13.4 21 9.4V11L12 15Z"/><path class="k-door" d="M15.2 15.6 17.6 14.5V18.2L15.2 19.3Z"/></svg>',
  D: '<svg class="sh-ic kubah" viewBox="0 0 24 24" aria-hidden="true"><path class="d-fin" d="M12 1.5V5"/>'
    + '<circle class="d-ball" cx="12" cy="4.6" r="1"/><path class="d-dome" d="M5.6 14C5.6 9.5 8.5 6.6 12 6.1 15.5 6.6 18.4 9.5 18.4 14Z"/>'
    + '<rect class="d-drum" x="4.8" y="14" width="14.4" height="6.6" rx=".6"/><path class="d-win" d="M8.4 16.3V18.6M12 16.3V18.6M15.6 16.3V18.6"/></svg>',
};
const placeLabel = (s) => (SURAH_PLACE[s - 1] === 'D' ? 'Madaniyah (diturunkan di Madinah)' : 'Makkiyah (diturunkan di Mekah)');
const shHTML = (s, nm) => {
  const label = `سورة ${nm || s}`;
  const n = SURAH_AYAT[s - 1];
  const pl = SURAH_PLACE[s - 1] === 'D' ? 'D' : 'K';
  return `<span class="sh" lang="ar" dir="rtl"><b role="img" aria-label="${esc(label)}">`
    // Teks pemicu ligatur berhuruf Latin (arah kiri→kanan): nama dulu, "surah-icon" (سورة) di kanan.
    + `<span class="sh-t sh-q" aria-hidden="true">surah${String(s).padStart(3, '0')} surah-icon</span>`
    + `<span class="sh-t sh-a" aria-hidden="true">${esc(label)}</span></b>`
    // Kanan: jumlah ayat; kiri: ikon tempat turun. Ketuk untuk keterangan.
    + (n ? `<button type="button" class="sh-side sh-ay" data-act="sh-info" data-s="${s}" title="${n} ayat" aria-label="${n} ayat">آياتها ${arabDigits(n)}</button>` : '')
    + `<button type="button" class="sh-side sh-pl" data-act="sh-info" data-s="${s}" title="${placeLabel(s)}" aria-label="${placeLabel(s)}">${SH_ICONS[pl]}</button>`
    + '</span>';
};
function loadShFont() {
  const root = document.documentElement;
  return document.fonts.load('20px "Surah Name V1"', 'surah001')
    .then((f) => root.classList.toggle('sh-fallback', !f.length))
    .catch(() => root.classList.add('sh-fallback'));
}
// Huruf Arab menyisakan ruang atas-bawah yang tidak sama (tempat harakat), sehingga nama surah tampak
// turun/naik dari tengah bingkai. Tinta hurufnya diukur (canvas) lalu digeser tegak tepat ke tengah.
let shCtx = null;
function centerShNames(root = document) {
  shCtx = shCtx || document.createElement('canvas').getContext('2d');
  $$('.sh-t', root).forEach((t) => {
    t.style.transform = '';
    const cs = getComputedStyle(t);
    if (cs.display === 'none') return;
    shCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    shCtx.direction = 'rtl';
    const m = shCtx.measureText(t.textContent);
    const A = m.fontBoundingBoxAscent;
    const D = m.fontBoundingBoxDescent;
    if (!(A > 0) || !(D >= 0) || !(m.actualBoundingBoxAscent > 0)) return; // peramban lama: biarkan
    // Pusat kotak teks vs pusat tinta, keduanya diukur dari garis dasar (ke bawah = positif).
    const dy = ((D - A) - (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent)) / 2;
    t.style.transform = `translateY(${dy.toFixed(1)}px)`;
  });
}
// Tanda tepi rub' disejajarkan dengan baris tempat rub' itu dimulai (per halaman yang tampil).
function placeRubMarks() {
  $$('.mpage').forEach((mp) => {
    const box = $('.rub-marks', mp);
    if (!box) return;
    const rowsEl = $$('.frame .ln', mp);
    const top0 = box.getBoundingClientRect().top;
    $$('.rm', box).forEach((el) => {
      const ln = rowsEl[+el.dataset.line];
      if (!ln) return;
      const r = ln.getBoundingClientRect();
      el.style.top = `${r.top - top0 + (r.height - el.offsetHeight) / 2}px`;
    });
  });
}

// Catatan tepi diletakkan sejajar dengan baris tempat kata bertanda berada (per halaman yang tampil).
function placeNotes() {
  $$('.mpage').forEach(placeNotesIn);
}
function placeNotesIn(mp) {
  const box = $('.pg-notes', mp);
  if (!box || !box.offsetParent) return; // tidak ada, atau disembunyikan (layar sempit)
  const rowsEl = $$('.frame .ln', mp);
  const top0 = box.getBoundingClientRect().top;
  let floor = $('.frame', mp).getBoundingClientRect().top - top0;
  $$('.pn', box).forEach((el) => {
    const ln = rowsEl[+el.dataset.line];
    if (!ln) return;
    // Kata terpanjang harus muat utuh selebar catatan; bila tidak, huruf catatan ini dikecilkan.
    const t = $('.pn-t', el);
    if (t) {
      t.style.fontSize = '';
      if (getComputedStyle(t).display !== 'none') {
        const cs = getComputedStyle(el);
        const avail = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
        const widest = Math.max(0, ...$$('.nw', t).map((w) => w.offsetWidth));
        if (widest > avail && avail > 0) {
          const fs = parseFloat(getComputedStyle(t).fontSize);
          t.style.fontSize = Math.max(9, Math.floor(fs * (avail / widest) * 10) / 10) + 'px';
        }
      }
    }
    const r = ln.getBoundingClientRect();
    const want = r.top - top0 + (r.height - el.offsetHeight) / 2;
    const y = Math.max(want, floor);
    el.style.top = y + 'px';
    floor = y + el.offsetHeight + 2;
  });
}
// Sorot sebentar kata bertanda + catatan tepinya.
let flashTimer = null;
function flashNote(n) {
  if (!n) return;
  $$('.flash').forEach((el) => el.classList.remove('flash'));
  const els = $$(`.frame .pw[data-qn="${n}"], .pn[data-n="${n}"]`);
  els.forEach((el) => el.classList.add('flash'));
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => els.forEach((el) => el.classList.remove('flash')), 1800);
}
// Ayat tujuan ("surah:ayat") disorot sebentar: ayat itu jelas, ayat lain redup, lalu kembali seperti biasa.
let ayatFlashTimer = null;
function flashAyat(k) {
  $$('.frame .pw.hl').forEach((el) => el.classList.remove('hl'));
  const hl = $$(`.frame .pw[data-k="${k}"]`);
  hl.forEach((el) => el.classList.add('hl'));
  spotUpdate();
  clearTimeout(ayatFlashTimer);
  ayatFlashTimer = setTimeout(() => { hl.forEach((el) => el.classList.remove('hl')); spotUpdate(); }, 3600);
}
/* Sorotan ayat (v79), pengganti cahaya di tepi huruf: satu ayat tampil jelas, ayat lain diredupkan sedikit
   (CSS "Sorotan ayat"). Urutan: ayat yang menunya terbuka > ayat tujuan lompatan > ayat murottal.
   Tampilan per ayat: kartu tujuan (sementara) > kartu murottal. */
var spotHlCard = null, spotCardTimer = null; // var: route() bisa memakainya sebelum baris ini dijalankan
function spotCard(el) {
  spotHlCard = el;
  spotUpdate();
  clearTimeout(spotCardTimer);
  spotCardTimer = setTimeout(() => { spotHlCard = null; spotUpdate(); }, 3600);
}
function spotUpdate() {
  const w = $('.frame .pw.asel') || $('.frame .pw.hl') || $('.frame .pw.mr-cur');
  const k = w ? w.dataset.k : '';
  $$('.frame .pw.spot').forEach((x) => { if (x.dataset.k !== k) x.classList.remove('spot'); });
  if (k) $$(`.frame .pw[data-k="${k}"]`).forEach((x) => x.classList.add('spot'));
  const card = (spotHlCard && spotHlCard.isConnected && spotHlCard) || $('.ayat-list .ayat.mr-cur');
  $$('.ayat-list .ayat.spot').forEach((x) => { if (x !== card) x.classList.remove('spot'); });
  if (card) card.classList.add('spot');
  document.body.classList.toggle('ay-spot', !!(k || card));
}

/* ---------------- Mode baca: bilah alat tersembunyi ----------------
   Seperti mushaf digital pada umumnya: layar hanya berisi halaman. Ketuk halaman untuk menampilkan
   atau menyembunyikan bilah alat (kembali, tandai waqaf, hafalan, per ayat, pengaturan). */
function toggleChrome(force) {
  document.body.classList.toggle('chrome-on', force);
}

/* ---------------- Lompat halaman / ayat lewat deret geser ----------------
   Ketuk atau tahan nomor halaman di bawah: deret nomor halaman 1–604 yang digeser ke kanan-kiri.
   Ketuk nomor sebuah ayat (atau "Pilih ayat" di dropdown surah): deret nomor ayat surah itu.
   Urutan deret dari kanan ke kiri, searah halaman mushaf. */
let navOpen = false;
function closeNavSheet() {
  const sh = $('#nav-sheet');
  if (sh) sh.hidden = true;
  navOpen = false;
}
function navSheet(title, sub, items) {
  let sh = $('#nav-sheet');
  if (!sh) {
    sh = document.createElement('div');
    sh.id = 'nav-sheet';
    sh.className = 'word-sheet nav-sheet';
    sh.setAttribute('role', 'dialog');
    document.body.appendChild(sh);
  }
  if (bedaOpen) closeWordSheet();
  sh.setAttribute('aria-label', title);
  sh.innerHTML = `
    <div class="ws-head bd-head">
      <div class="bd-title"><b>${esc(title)}</b><small>${esc(sub)}</small></div>
      <button type="button" class="icon-btn" data-act="nav-close" aria-label="Tutup">${icon('close')}</button>
    </div>
    <div class="strip" dir="rtl">${items}</div>`;
  sh.hidden = false;
  navOpen = true;
  const cur = $('.strip-it.cur', sh);
  if (cur) {
    const st = $('.strip', sh);
    const r = cur.getBoundingClientRect();
    const rs = st.getBoundingClientRect();
    st.scrollLeft += (r.left + r.width / 2) - (rs.left + rs.width / 2);
    cur.focus({ preventScroll: true });
  }
}
const firstSurahMem = {};
function pageFirstSurahs(kind) {
  if (firstSurahMem[kind]) return firstSurahMem[kind];
  const L = layoutMem[kind];
  if (!L) return null;
  firstSurahMem[kind] = L.p.map((pg) => {
    for (const ln of pg) if (ln && Array.isArray(ln[0])) return ln[0][0];
    return null;
  });
  return firstSurahMem[kind];
}
function openPageStrip() {
  if (!pageCur) return;
  const fs = pageFirstSurahs(pageCur.inner);
  if (!fs) return;
  const base = pageCur.hafal ? '#/hafalan/' : '#/hal/';
  const items = fs.map((s, i) => {
    const p = i + 1;
    const su = s ? pageCur.nameOf(s) : null;
    const cur = pageCur.ps.includes(p);
    return `<a class="strip-it${cur ? ' cur' : ''}" href="${base}${p}"${cur ? ' aria-current="page" data-act="nav-close"' : ''}>
      <b>${p}</b><small>${esc(su ? su.namaLatin : '')}</small></a>`;
  }).join('');
  navSheet('Pilih halaman', 'Geser ke kanan atau kiri, lalu ketuk nomor halamannya.', items);
}
function openAyatStrip(s, curA = 0) {
  if (!pageCur || pageCur.hafal) return;
  const su = pageCur.nameOf(s);
  const L = layoutMem[pageCur.inner];
  if (!su || !L) return;
  const items = Array.from({ length: su.jumlahAyat }, (_, i) => {
    const a = i + 1;
    const p = L.where.get(`${s}:${a}`);
    return `<button type="button" class="strip-it${a === curA ? ' cur' : ''}" data-act="ayat-go" data-s="${s}" data-a="${a}">
      <b>${a}</b><small>hal. ${p || '–'}</small></button>`;
  }).join('');
  navSheet(`${su.namaLatin} · pilih ayat`, 'Geser ke kanan atau kiri, lalu ketuk nomor ayatnya.', items);
}
function goAyat(s, a) {
  const L = pageCur && layoutMem[pageCur.inner];
  const p = L && L.where.get(`${s}:${a}`);
  if (!p) return;
  closeNavSheet();
  if (pageCur.ps.includes(p)) { flashAyat(`${s}:${a}`); return; }
  pageFocus = `${s}:${a}`;
  location.hash = `#/hal/${p}`;
}

/* ---------------- Dropdown nama surah & juz di bilah atas ----------------
   Ketuk nama surah → daftar 114 surah; ketuk "Juz …, Hizb …" → daftar 30 juz. Ketuk salah satu untuk
   pindah ke halaman awalnya (ayat awalnya disorot sebentar). Ketuk di luar, Esc, atau ketuk ulang = tutup. */
function closeDD() {
  const m = $('.dd-menu');
  if (!m) return false;
  m.remove();
  $$('.pg-bar .dd-btn[aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  return true;
}
const ddItem = (n, title, sub, ar, p, k, cur) => `
  <button type="button" class="dd-it${cur ? ' cur' : ''}" data-act="dd-go" data-p="${p || ''}" data-k="${k}"${cur ? ' aria-current="true"' : ''}>
    <span class="dd-n">${n}</span><span class="dd-l"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${ar ? `<span class="dd-ar" lang="ar" dir="rtl">${esc(ar)}</span>` : ''}
  </button>`;
function openDD(kind, btn) {
  const open = $('.dd-menu');
  const same = open && open.dataset.kind === kind;
  closeDD();
  if (same || !pageCur) return;
  const L = layoutMem[pageCur.inner];
  const bar = btn.closest('.pg-bar');
  if (!L || !bar) return;
  const pgOf = (s, a) => L.where.get(`${s}:${a}`);
  // Yang disorot = yang tertulis di bilah atas (kepala halaman Mushaf Madinah).
  const { headS, juzs } = pageCur;
  const latin = (s) => { const su = pageCur.nameOf(s); return su ? su.namaLatin : `Surah ${s}`; };
  let head = '';
  let items;
  if (kind === 'surah') {
    items = Array.from({ length: 114 }, (_, i) => {
      const s = i + 1;
      const su = pageCur.nameOf(s);
      return ddItem(s, latin(s), `${su ? `${su.jumlahAyat} ayat · ` : ''}hal. ${pgOf(s, 1) || '–'}`, su ? su.nama : '', pgOf(s, 1), `${s}:1`, headS.includes(s));
    }).join('');
    if (!pageCur.hafal) head = `<button type="button" class="dd-head" data-act="ayat-strip" data-s="${headS[0]}">${icon('list')}<span>Pilih ayat — ${esc(latin(headS[0]))}</span></button>`;
  } else {
    items = JUZ_START.map(([s, a], i) => ddItem(i + 1, `Juz ${i + 1}`, `${latin(s)} ${a} · hal. ${pgOf(s, a) || '–'}`, '', pgOf(s, a), `${s}:${a}`, juzs.includes(i + 1))).join('');
  }
  const m = document.createElement('div');
  m.className = `dd-menu dd-${kind}`;
  m.dataset.kind = kind;
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-label', kind === 'surah' ? 'Pilih surah' : 'Pilih juz');
  m.innerHTML = `${head}<div class="dd-list">${items}</div>`;
  bar.appendChild(m);
  btn.setAttribute('aria-expanded', 'true');
  // Jangan sampai melewati bawah layar.
  const top = m.getBoundingClientRect().top;
  m.style.maxHeight = `${Math.max(220, Math.min(window.innerHeight * 0.7, 520, window.innerHeight - top - 12))}px`;
  const list = $('.dd-list', m);
  const c = $('.dd-it.cur', m);
  if (c) {
    list.scrollTop = c.offsetTop - (list.clientHeight - c.offsetHeight) / 2;
    c.focus({ preventScroll: true });
  }
}
function ddGo(p, k) {
  closeDD();
  if (!p || !pageCur) return;
  const hafal = pageCur.hafal;
  if (pageCur.ps.includes(p)) { if (!hafal) flashAyat(k); return; }
  if (!hafal) pageFocus = k;
  location.hash = `${hafal ? '#/hafalan/' : '#/hal/'}${p}`;
}

// Tahan (±0,45 detik): di nomor halaman → deret halaman; di ayat dalam halaman → menu ayat
// (catatan, bacaan terakhir, penanda, salin, terjemahan). Pindah ayat: ketuk nomor ayatnya.
let lpTimer = null, lpXY = null, lpFired = false;
document.addEventListener('pointerdown', (e) => {
  lpFired = false;
  clearTimeout(lpTimer);
  if (!pageCur || pageCur.tf || e.button > 0) return;
  const pill = e.target.closest('.pg-pill');
  const w = !pageCur.hafal && !pill && !markMode && !readPick && e.target.closest('.frame .pw[data-k]');
  if (!pill && !w) return;
  lpXY = [e.clientX, e.clientY];
  lpTimer = setTimeout(() => {
    lpFired = true;
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) { /* abaikan */ }
    if (pill) openPageStrip();
    else openAyatMenu(w);
  }, 450);
});
document.addEventListener('pointermove', (e) => {
  if (lpXY && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) > 10) clearTimeout(lpTimer);
});
document.addEventListener('pointerup', () => clearTimeout(lpTimer));
document.addEventListener('pointercancel', () => clearTimeout(lpTimer));
// Ketukan yang menyusul tahanan tidak dihitung sebagai ketuk biasa.
document.addEventListener('click', (e) => {
  if (!lpFired) return;
  lpFired = false;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);
document.addEventListener('contextmenu', (e) => {
  if (!pageCur || !e.target.closest('.frame, .pg-pill')) return;
  e.preventDefault();
  // Komputer: klik kanan pada ayat juga membuka menu ayat (di layar sentuh menu sudah dibuka oleh tahanan).
  if (lpFired || pageCur.hafal || markMode || readPick) return;
  const w = e.target.closest('.frame .pw[data-k]');
  if (!w) return;
  clearTimeout(lpTimer);
  lpFired = true; // ketukan yang mungkin menyusul tidak menutup menunya
  openAyatMenu(w);
});

// Ukuran layar berubah (jendela diubah, tablet/HP diputar): tata ulang halaman. Bila perlu berganti
// antara 1 dan 2 halaman, halaman digambar ulang. Selama mengetik (keyboard layar muncul), abaikan.
let fitTimer = null;
function onPageResize() {
  if (!pageCur) return;
  if ($('dialog[open]') || (document.activeElement && document.activeElement.matches('input, textarea'))) return;
  const m = pageMode(pageCur.hafal);
  if (m !== pageCur.mode && (m === 'spread' || pageCur.mode === 'spread')) { route(); return; }
  if (m !== pageCur.mode) { pageCur.mode = m; notePageMode(m); }
  fitPage();
}
window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(onPageResize, 120); });

// Geser ke kanan = halaman berikutnya (arah baca mushaf), ke kiri = sebelumnya.
let touchX = null, touchY = null;
document.addEventListener('touchstart', (e) => {
  // Mode hafalan: geser dimatikan agar tidak pindah halaman tanpa sengaja.
  // Menggeser deret nomor atau lembar di bawah tidak ikut memindah halaman.
  if (!pageCur || pageCur.hafal || e.touches.length !== 1 || e.target.closest('#nav-sheet, #word-sheet, .dd-menu, #mr-bar')) { touchX = null; return; }
  touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!pageCur || touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  touchX = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
  const step = pageCur.ps.length; // 2 halaman berdampingan: pindah 2 halaman
  const to = pageCur.p + (dx > 0 ? step : -step);
  if (to >= 1 && to <= 604) location.hash = `#/hal/${to}`;
}, { passive: true });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#rt-more.open')) { setRtMore(false, true); return; }
  if (e.key === 'Escape' && navOpen) { closeNavSheet(); return; }
  if (e.key === 'Escape' && readPick) { setReadPick(false); return; }
  if (e.key === 'Escape' && $('.dd-menu')) {
    const b = $('.pg-bar .dd-btn[aria-expanded="true"]');
    closeDD();
    if (b) b.focus();
    return;
  }
  if (e.key === 'Escape' && !$('#word-sheet[hidden]') && $('#word-sheet')) { closeWordSheet(); return; }
  if (!pageCur || e.target.closest('input, select, textarea') || $('dialog[open]')) return;
  if (pageCur.hafal) {
    if (/^[1-4]$/.test(e.key)) quizPick(+e.key - 1);
    else if (e.key === 'h' || e.key === 'H' || e.key === '?') quizHint();
    return;
  }
  const step = pageCur.ps.length;
  if (e.key === 'ArrowLeft' && pageCur.p + step <= 604) location.hash = `#/hal/${pageCur.p + step}`;
  if (e.key === 'ArrowRight' && pageCur.p - step >= 1) location.hash = `#/hal/${pageCur.p - step}`;
});

/* ---------------- Hafalan (melengkapi ayat) ----------------
   Semua kata di halaman disembunyikan; pengguna memilih kata berikutnya dari 4 pilihan. */
const HF_LEVELS = {
  mudah: { label: 'Mudah', desc: 'Pilihan berupa kata yang berbeda' },
  sedang: { label: 'Sedang', desc: 'Pilihan berbeda huruf (huruf yang mirip bentuknya)' },
  sulit: { label: 'Sulit', desc: 'Pilihan berbeda harakat atau tanda baca' },
};
const HF_WAQF = /[ۖ-ۜ۞۩]/g; // tanda waqaf/juz/sajdah: tidak ikut ditebak
const HF_MARKS = /[ً-ٰٟۖ-ࣰۭ-ࣳـ]/g; // harakat & tanda baca Al-Qur'an
const hfDisp = (w) => w.replace(HF_WAQF, '');
const hfSkel = (w) => w.replace(HF_WAQF, '').replace(HF_MARKS, '');
// Huruf yang mirip bentuknya (untuk tingkat sedang).
// Kelompok utama = beda titik; kelompok cadangan (alif/hamzah) dipakai bila kurang.
const HF_LOOK = ['بتثني', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق', 'يئ'];
const HF_LOOK2 = ['اأإٱ', 'وؤ'];
const HF_HARAKAT = [['َ', 'ُ', 'ِ'], ['ً', 'ٌ', 'ٍ'], ['ࣰ', 'ࣱ', 'ࣲ']];
const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

const hfCorpusCache = {};
function hfCorpus(inner, T) {
  if (hfCorpusCache[inner]) return hfCorpusCache[inner];
  const forms = new Set();
  for (const su of T) for (const ay of su) for (const t of ay.split(/[  ]+/)) if (isWordTok(t)) forms.add(hfDisp(t));
  const bySkel = new Map();
  const all = [...forms];
  for (const f of all) { const k = hfSkel(f); if (!bySkel.has(k)) bySkel.set(k, []); bySkel.get(k).push(f); }
  return (hfCorpusCache[inner] = { all, bySkel });
}

// Tingkat sedang: ganti satu huruf dengan huruf yang mirip; harakat tetap.
function hfLetterSwaps(w, groups = HF_LOOK) {
  const chars = [...w];
  const out = [];
  const isLetter = (c) => /[ء-يٱ]/.test(c);
  const lastL = chars.reduce((k, c, i) => (isLetter(c) ? i : k), -1);
  const put = (i, r) => out.push(chars.slice(0, i).join('') + r + chars.slice(i + 1).join(''));
  chars.forEach((c, i) => {
    // ta marbuthah hanya di akhir kata. (ى ↔ ي di akhir kata tidak dipakai: di huruf mushaf Madinah
    // ya' akhir ditulis tanpa titik, jadi keduanya tampil sama persis.)
    if (groups === HF_LOOK && i === lastL && (c === 'ه' || c === 'ة')) put(i, c === 'ه' ? 'ة' : 'ه');
    const g = groups.find((x) => x.includes(c));
    if (!g) return;
    for (const r of g) if (r !== c) put(i, r);
  });
  return out;
}
// Tingkat sulit: ubah satu harakat (fathah/dhammah/kasrah, tanwin), hapus syaddah, sukun jadi fathah.
function hfMarkSwaps(w) {
  const chars = [...w];
  const out = [];
  const put = (i, r) => out.push(chars.slice(0, i).join('') + r + chars.slice(i + 1).join(''));
  chars.forEach((c, i) => {
    const g = HF_HARAKAT.find((x) => x.includes(c));
    if (g) g.forEach((r) => { if (r !== c) put(i, r); });
    else if (c === 'ّ') put(i, '');
    else if (c === 'ْ' || c === 'ۡ') put(i, 'َ');
  });
  return out;
}

// Pilihan jawaban tidak boleh tampil sama. Dua teks dianggap sama bila bentuk tulisannya sama setelah
// dinormalkan (urutan harakat; ي/ى di akhir kata), atau bila gambar hurufnya di huruf mushaf yang
// dipakai sama persis (dibandingkan di canvas; lebar teks dicek dulu supaya cepat).
const hfNorm = (t) => t.normalize('NFC').replace(/ي(?=[^ء-يٱ]*$)/, 'ى');
const hfCv = { g: null, font: '', pix: new Map() };
function hfLookInit(font) {
  if (hfCv.font === font && hfCv.g) return;
  try {
    const c = document.createElement('canvas');
    c.width = 900; c.height = 120;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = font; g.direction = 'rtl'; g.textBaseline = 'middle';
    Object.assign(hfCv, { g, font, pix: new Map() });
  } catch (e) { hfCv.g = null; }
}
function hfPix(t) {
  if (hfCv.pix.has(t)) return hfCv.pix.get(t);
  const g = hfCv.g;
  g.clearRect(0, 0, 900, 120);
  g.fillText(t, 880, 60);
  const w = Math.min(880, Math.ceil(g.measureText(t).width) + 20); // baca bagian yang berisi huruf saja
  const d = g.getImageData(890 - w, 0, w, 120).data;
  let h = 2166136261;
  for (let i = 3; i < d.length; i += 4) if (d[i]) { h ^= i * 31 + d[i]; h = Math.imul(h, 16777619); }
  hfCv.pix.set(t, h >>> 0);
  return h >>> 0;
}
function hfLooks() {
  const seen = [];
  const width = (t) => (hfCv.g ? hfCv.g.measureText(t).width : 0);
  return {
    has(t) {
      const n = hfNorm(t);
      if (seen.some((x) => x.n === n)) return true;
      if (!hfCv.g) return false;
      const w = width(t);
      return seen.some((x) => Math.abs(x.w - w) < 0.01 && hfPix(x.t) === hfPix(t));
    },
    add(t) { seen.push({ t, n: hfNorm(t), w: width(t) }); },
  };
}

function hfOptions(word, level, ctx) {
  const ans = hfDisp(word);
  const sk = hfSkel(ans);
  const looks = hfLooks();
  looks.add(ans);
  const res = [];
  const take = (cands, n) => {
    for (const c of shuffle([...new Set(cands)])) {
      if (res.length >= n) break;
      if (!c || !/[ء-ي]/.test(hfSkel(c)) || looks.has(c)) continue;
      looks.add(c); res.push(c);
    }
  };
  const different = () => {
    const len = sk.length;
    const near = (f) => hfSkel(f) !== sk && Math.abs(hfSkel(f).length - len) <= 2;
    take(ctx.pageForms.filter(near), 3);
    if (res.length < 3) take(Array.from({ length: 60 }, () => ctx.corpus.all[Math.floor(Math.random() * ctx.corpus.all.length)]).filter(near), 3);
    if (res.length < 3) take(ctx.corpus.all.slice(0, 200).filter((f) => hfSkel(f) !== sk), 3);
  };
  if (level === 'sulit') {
    take((ctx.corpus.bySkel.get(sk) || []).filter((f) => f !== ans), 2); // bentuk nyata dalam Al-Qur'an
    take(hfMarkSwaps(ans), 3);
    if (res.length < 3) take(hfLetterSwaps(ans), 3);
  } else if (level === 'sedang') {
    take(hfLetterSwaps(ans), 3);
    if (res.length < 3) { // kata lain dalam Al-Qur'an yang berbeda tepat satu huruf (mis. أَمۡ → لَمۡ)
      const a = [...sk];
      take(ctx.corpus.all.filter((f) => {
        const b = [...hfSkel(f)];
        return b.length === a.length && b.reduce((d, c, i) => d + (c !== a[i]), 0) === 1;
      }), 3);
    }
    if (res.length < 3) take(hfLetterSwaps(ans, HF_LOOK2), 3);
  }
  if (res.length < 3) different();
  return shuffle([ans, ...res]);
}

let quiz = null;
function stopQuiz() {
  quiz = null;
  document.body.classList.remove('quiz-on');
}

function startQuiz({ p, inner, fontCls, level, words, T }) {
  if (!words.length) return;
  const corpus = hfCorpus(inner, T);
  const pageForms = [...new Set(words.map((w) => hfDisp(w.t)))];
  quiz = { p, level, words, i: 0, wrong: 0, hints: 0, firstOk: 0, cur: { wrong: false, hint: false }, ctx: { corpus, pageForms }, opts: [] };
  state.lastHafal = p;
  saveState();
  app.insertAdjacentHTML('beforeend', `
    <section id="quiz" class="quiz" aria-label="Pilih kata berikutnya">
      <div class="qz-bar">
        <span id="qz-prog"></span>
        <span id="qz-stat" class="qz-stat"></span>
        <button type="button" class="btn sm" data-act="hf-hint" title="Tunjukkan jawaban (H)">${icon('bulb')} Bantuan</button>
      </div>
      <div id="qz-opts" class="qz-opts ${fontCls}" lang="ar" dir="rtl"></div>
    </section>`);
  document.body.classList.add('quiz-on');
  const q = quiz;
  const cs = getComputedStyle($('#qz-opts'));
  const font = `48px ${cs.fontFamily}`;
  hfLookInit(font);
  const fontReady = document.fonts && document.fonts.load ? document.fonts.load(font, 'بسم') : Promise.resolve();
  Promise.race([fontReady, new Promise((r) => setTimeout(r, 1500))]).catch(() => {}).then(() => {
    hfCv.pix.clear(); // gambar huruf sebelum font termuat tidak dipakai
    if (quiz === q) quizShow();
  });
}

function quizEl(i) { return $(`.pw[data-q="${i}"]`); }

function quizShow() {
  if (!quiz) return;
  const q = quiz;
  $$('.pw.cur').forEach((el) => el.classList.remove('cur'));
  if (q.i >= q.words.length) return quizDone();
  const w = q.words[q.i];
  q.cur = { wrong: false, hint: false };
  q.opts = hfOptions(w.t, q.level, q.ctx);
  q.ans = hfDisp(w.t);
  $('#qz-prog').textContent = `${q.i + 1}/${q.words.length} · QS ${w.s}:${w.a}`;
  quizStat();
  $('#qz-opts').innerHTML = q.opts.map((o, i) => `<button type="button" class="qz-opt" data-act="hf-pick" data-i="${i}"><span class="qz-k">${i + 1}</span>${esc(o)}</button>`).join('');
  const el = quizEl(q.i);
  if (el) {
    el.classList.add('cur');
    const r = el.getBoundingClientRect();
    const panel = $('#quiz').getBoundingClientRect();
    if (r.bottom > panel.top - 12 || r.top < 70) window.scrollBy({ top: r.top - Math.max(80, (panel.top - r.height) / 2), behavior: 'smooth' });
  }
}

function quizReveal() {
  const q = quiz;
  const el = quizEl(q.i);
  if (el) { el.classList.remove('hid', 'cur'); el.classList.add(q.cur.wrong || q.cur.hint ? 'miss' : 'ok'); }
  if (!q.cur.wrong && !q.cur.hint) q.firstOk++;
  q.i++;
}

function quizPick(i) {
  const q = quiz;
  if (!q || q.i >= q.words.length || !q.opts[i]) return;
  const b = $(`#qz-opts .qz-opt[data-i="${i}"]`);
  if (q.opts[i] === q.ans) {
    quizReveal();
    quizShow();
  } else if (b && !b.disabled) {
    b.disabled = true;
    b.classList.add('no');
    if (!q.cur.wrong) { q.cur.wrong = true; }
    q.wrong++;
    quizStat();
    if (navigator.vibrate) navigator.vibrate(60);
  }
}

function quizHint() {
  const q = quiz;
  if (!q || q.i >= q.words.length || q.cur.hint) return;
  q.cur.hint = true;
  q.hints++;
  const i = q.opts.indexOf(q.ans);
  const b = $(`#qz-opts .qz-opt[data-i="${i}"]`);
  if (b) b.classList.add('hint');
  quizStat();
}
function quizStat() {
  $('#qz-stat').innerHTML = `<span title="Pilihan salah">✗ ${quiz.wrong}</span><span title="Bantuan dipakai">${icon('bulb')}${quiz.hints}</span>`;
}

function quizDone() {
  const q = quiz;
  const n = q.words.length;
  const pct = Math.round((q.firstOk / n) * 100);
  const rec = state.hafalan[q.p] || (state.hafalan[q.p] = {});
  const prev = rec[q.level];
  const isBest = !prev || pct > prev.best;
  rec[q.level] = { best: Math.max(pct, prev ? prev.best : 0), last: pct, t: Date.now() };
  saveState();
  const msg = pct === 100 ? 'Masya Allah, sempurna!' : pct >= 90 ? 'Bagus sekali!' : pct >= 70 ? 'Bagus, terus ulangi.' : 'Terus semangat, ulangi lagi.';
  $('#quiz').innerHTML = `
    <div class="qz-done">
      <strong>${msg}</strong>
      <p>Benar tanpa salah: <b>${q.firstOk}/${n}</b> kata (${pct}%) · Salah ${q.wrong} · Bantuan ${q.hints}
        · ${esc(HF_LEVELS[q.level].label)}${isBest && prev ? ' · <b>rekor baru</b>' : prev ? ` · terbaik ${prev.best}%` : ''}</p>
      <div class="qz-actions">
        <button type="button" class="btn" data-act="hf-restart">Ulangi</button>
        ${q.p < 604 ? `<a class="btn primary" href="#/hafalan/${q.p + 1}">Halaman ${q.p + 1} ${icon('chev-left')}</a>` : ''}
      </div>
    </div>`;
}

/* ---------------- Tes hukum tajwid ----------------
   Soal dari ayat-ayat satu halaman mushaf (riwayat Hafs, teks KFGQPC): satu huruf ditandai, pengguna memilih
   nama hukumnya dari 4 pilihan, lalu melihat jawaban & alasannya. Butir soal dari Tajwid.quiz (tajwid.js). */
const TQ_N = 10; // soal per putaran
// Pilihan pengecoh diambil dari materi yang sama dulu, lalu materi yang dekat.
const TQ_NEAR = {
  nun: ['nun', 'mim', 'gh'], mim: ['mim', 'nun', 'gh'], gh: ['gh', 'nun', 'mim'], qal: ['qal', 'sil', 'nun'],
  mad: ['mad', 'gh'], sil: ['sil', 'nun', 'mim'], gr: ['gr', 'mad', 'sil'],
};
const TQ_SILENT = new Set(['hw', 'ls', 'ids', 'idj', 'idq']);
let tq = null;
const tqLabel = (r) => window.Tajwid.QUIZ[r][1];
const tqFam = (r) => window.Tajwid.QUIZ[r][0];

function tqBuild(p, L, T) {
  const keys = [];
  (L.p[p - 1] || []).forEach((ln) => {
    if (ln && Array.isArray(ln[0])) ln.forEach(([s, a]) => { const k = `${s}:${a}`; if (!keys.includes(k)) keys.push(k); });
  });
  const mats = state.settings.tjMat;
  const byChunk = new Map(); // satu soal per huruf; label lain huruf itu tidak dipakai sebagai pengecoh
  keys.forEach((k) => {
    const [s, a] = k.split(':').map(Number);
    const text = T[s - 1] && T[s - 1][a - 1];
    if (!text) return;
    const toks = text.split(/[  ]/);
    window.Tajwid.quiz(toks).forEach((x) => {
      if (!window.Tajwid.QUIZ[x.r]) return;
      const ck = `${k}:${x.w}:${x.k}`;
      const c = byChunk.get(ck) || { labels: new Set(), its: [] };
      c.labels.add(tqLabel(x.r));
      c.its.push({ ...x, s, a, toks });
      byChunk.set(ck, c);
    });
  });
  const pool = new Map(); // label → butir
  for (const c of byChunk.values()) {
    const ok = c.its.filter((x) => mats.includes(tqFam(x.r)));
    if (!ok.length) continue;
    const it = ok.find((x) => x.r !== 'sil' && x.r !== 'hw') || ok[0]; // huruf bertanda ganda: hukum utamanya
    it.labels = c.labels;
    const lb = tqLabel(it.r);
    if (!pool.has(lb)) pool.set(lb, []);
    pool.get(lb).push(it);
  }
  // Bergiliran antar hukum supaya soal beragam (mad thabi'i & hamzah washal tidak mendominasi).
  const lists = shuffle([...pool.values()].map((v) => shuffle(v)));
  const out = [];
  while (out.length < TQ_N && lists.some((v) => v.length)) {
    for (const v of lists) if (v.length && out.length < TQ_N) out.push(v.pop());
  }
  return shuffle(out).sort((x, y) => x.s - y.s || x.a - y.a || x.w - y.w || x.k - y.k);
}

function tqOptions(it) {
  const ans = tqLabel(it.r);
  const opts = [ans];
  const famLabels = (f) => [...new Set(Object.values(window.Tajwid.QUIZ).filter(([g]) => g === f).map(([, l]) => l))];
  for (const f of TQ_NEAR[tqFam(it.r)] || [tqFam(it.r)]) {
    for (const l of shuffle(famLabels(f))) {
      if (opts.length >= 4) break;
      if (opts.includes(l) || it.labels.has(l)) continue;
      // Lam syamsiyah, hamzah washal & idgham juga "tidak dibaca": pilihan itu tidak dipakai sebagai pengecohnya.
      if (l === tqLabel('sil') && TQ_SILENT.has(it.r)) continue;
      opts.push(l);
    }
  }
  return shuffle(opts);
}

// Ayat dengan huruf soal ditandai; ayat panjang dipotong di sekitar kata soal.
function tqAyahHTML(it) {
  const { toks, w, k } = it;
  const lo = toks.length > 16 ? Math.max(0, w - 6) : 0;
  const hi = toks.length > 16 ? Math.min(toks.length, w + 7) : toks.length;
  const parts = [];
  for (let i = lo; i < hi; i++) {
    if (i !== w) { parts.push(esc(toks[i])); continue; }
    const ch = window.Tajwid.chunks(toks[i]);
    parts.push(`<span class="tq-w">${ch.map((c, j) => (j === k ? `<span class="tq-hit">${esc(c)}</span>` : esc(c))).join('')}</span>`);
  }
  return `${lo > 0 ? '… ' : ''}${parts.join(' ')}${hi < toks.length ? ' …' : ''}`;
}

async function renderTajwidTes(p, seq) {
  document.title = `Tes tajwid · Halaman ${p} — Al-Qur'anku`;
  app.innerHTML = `
    <header class="topbar">
      <a class="icon-btn" href="#/belajar/tajwid" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1>Tes tajwid · Halaman ${p}</h1><p id="ts">Riwayat Hafs</p></div>
    </header>
    <main class="wrap tq-wrap" id="tq"><div class="loading">Menyiapkan soal…</div></main>`;
  window.scrollTo(0, 0);
  let L, T;
  try { [L, T] = await Promise.all([getLayout('hafs'), mushafText(HAFS_KF_URL)]); } catch (e) {
    if (seq === routeSeq) $('#tq').innerHTML = errorBox('Data mushaf belum bisa dimuat. Periksa koneksi internet.');
    return;
  }
  if (seq !== routeSeq) return;
  const items = tqBuild(p, L, T);
  getJSON('/surat').then((list) => {
    if (seq !== routeSeq || !$('#ts')) return;
    const names = [...new Set(items.map((x) => x.s))].map((s) => (list.find((x) => x.nomor === s) || {}).namaLatin).filter(Boolean);
    $('#ts').textContent = `Riwayat Hafs${names.length ? ' · ' + names.join(' · ') : ''}`;
  }).catch(() => {});
  if (!items.length) {
    $('#tq').innerHTML = `<div class="empty"><p>Tidak ada soal untuk materi yang dipilih di halaman ini. Pilih materi lain atau halaman lain.</p>
      <a class="btn" href="#/belajar/tajwid">Kembali</a></div>`;
    return;
  }
  state.lastTajwid = p;
  saveState();
  tq = { p, items, i: 0, ok: 0, wrong: [], answered: false, opts: [], ans: '' };
  tqShow();
}

function tqShow() {
  const q = tq;
  if (!q) return;
  if (q.i >= q.items.length) return tqDone();
  const it = q.items[q.i];
  q.answered = false;
  q.ans = tqLabel(it.r);
  q.opts = tqOptions(it);
  $('#tq').innerHTML = `
    <div class="tq-box">
      <div class="tq-top"><b>Soal ${q.i + 1}/${q.items.length}</b><span>QS ${it.s}:${it.a}</span><span class="tq-score">Benar ${q.ok}</span></div>
      <div class="tq-ayah kf-hafs" lang="ar" dir="rtl">${tqAyahHTML(it)}</div>
      <p class="tq-ask">Hukum tajwid pada huruf yang ditandai?</p>
      <div class="tq-opts">${q.opts.map((o, i) => `<button type="button" class="tq-opt" data-act="tq-pick" data-i="${i}"><span class="qz-k">${i + 1}</span>${esc(o)}</button>`).join('')}</div>
      <div id="tq-fb" class="tq-fb" aria-live="polite"></div>
    </div>`;
  const hit = $('.tq-hit');
  if (hit) hit.scrollIntoView({ block: 'nearest', inline: 'center' });
}

function tqPick(i) {
  const q = tq;
  if (!q || q.answered || q.i >= q.items.length || !q.opts[i]) return;
  q.answered = true;
  const it = q.items[q.i];
  const ok = q.opts[i] === q.ans;
  if (ok) q.ok++; else q.wrong.push({ it, pick: q.opts[i] });
  $$('.tq-opt').forEach((b, j) => {
    b.disabled = true;
    if (q.opts[j] === q.ans) b.classList.add('yes');
    else if (j === i) b.classList.add('no');
  });
  if (!ok && navigator.vibrate) navigator.vibrate(60);
  $('.tq-score').textContent = `Benar ${q.ok}`;
  $('#tq-fb').innerHTML = `
    <p class="${ok ? 'ok' : 'no'}"><b>${ok ? 'Benar' : 'Kurang tepat'}</b> · ${esc(q.ans)}</p>
    <p>${esc(window.Tajwid.why(it))}</p>
    <button type="button" class="btn primary" data-act="tq-next">${q.i + 1 < q.items.length ? 'Lanjut' : 'Lihat hasil'}</button>`;
  const nb = $('[data-act="tq-next"]');
  if (nb) nb.focus({ preventScroll: true });
}

function tqDone() {
  const q = tq;
  const n = q.items.length;
  const pct = Math.round((q.ok / n) * 100);
  const prev = state.tajwidTes[q.p];
  const isBest = prev && pct > prev.best;
  state.tajwidTes[q.p] = { best: Math.max(pct, prev ? prev.best : 0), last: pct, t: Date.now() };
  saveState();
  const msg = pct === 100 ? 'Masya Allah, sempurna!' : pct >= 80 ? 'Bagus sekali!' : pct >= 60 ? 'Bagus, terus belajar.' : 'Terus semangat, ulangi lagi.';
  $('#tq').innerHTML = `
    <div class="tq-box qz-done">
      <strong>${msg}</strong>
      <p>Benar <b>${q.ok}/${n}</b> soal (${pct}%)${isBest ? ' · <b>rekor baru</b>' : prev ? ` · terbaik ${prev.best}%` : ''}</p>
      ${q.wrong.length ? `<div class="tq-review"><div class="list-label">Yang perlu diulang</div>${q.wrong.map(({ it, pick }) => `
        <div class="tq-rv">
          <div class="tq-rv-a kf-hafs" lang="ar" dir="rtl">${tqAyahHTML(it)}</div>
          <p><b>${esc(tqLabel(it.r))}</b> (QS ${it.s}:${it.a}) · jawaban Anda: ${esc(pick)}</p>
          <p>${esc(window.Tajwid.why(it))}</p>
        </div>`).join('')}</div>` : ''}
      <div class="qz-actions">
        <button type="button" class="btn" data-act="tq-again">Ulangi (soal baru)</button>
        ${q.p < 604 ? `<a class="btn primary" href="#/tajwid/${q.p + 1}">Halaman ${q.p + 1} ${icon('chev-left')}</a>` : ''}
      </div>
    </div>`;
  window.scrollTo(0, 0);
}

document.addEventListener('keydown', (e) => {
  if (!tq || e.target.closest('input, select, textarea') || $('dialog[open]')) return;
  if (/^[1-4]$/.test(e.key)) tqPick(+e.key - 1);
  else if ((e.key === 'Enter' || e.key === ' ') && tq.answered && !e.target.closest('button, a')) { e.preventDefault(); tq.i++; tqShow(); }
});

/* ---------------- Belajar: permainan & kuis ----------------
   Soal dibuat dari teks Mushaf Madinah KFGQPC (riwayat yang dipilih; Tajwid kilat: Hafs), terjemahan Kemenag
   (equran.id), dan data surah di aplikasi. Sumber soal dipilih sendiri: juz/surah tertentu, seluruh
   Al-Qur'an, atau halaman yang pernah dites hafalan. Skor terbaik per permainan & sumber: state.game.
   Ayat yang teksnya muncul lebih dari sekali dalam Al-Qur'an tidak dijadikan soal sambung/tebak (jawabannya
   bisa lebih dari satu), dan pilihan jawaban tidak boleh tampil sama. */
const GAMES = {
  sambung: { label: 'Sambung ayat', sub: 'ayat berikutnya', ic: 'arrow', desc: 'Satu ayat ditampilkan; pilih awal ayat sesudahnya.' },
  susun: { label: 'Susun ayat', sub: 'kata diacak', ic: 'shuffle', desc: 'Kata-kata satu ayat diacak; ketuk satu per satu sesuai urutannya. Ayat panjang: 10 kata pertama.' },
  kata: { label: 'Tebak kata', sub: 'kata yang hilang', ic: 'blank', desc: 'Satu kata dalam ayat dihilangkan; pilih kata yang tepat.' },
  ayat: { label: 'Tebak ayat', sub: 'ayat & artinya', ic: 'bubble', desc: 'Pilih arti yang sesuai dengan ayat, atau ayat yang sesuai dengan arti (terjemahan Kemenag RI).' },
  kilat: { label: 'Tajwid kilat', sub: '60 detik', ic: 'bolt', desc: "60 detik: tebak hukum tajwid sebanyak-banyaknya. Riwayat Hafs (Syu'bah menyusul)." },
  kuis: { label: 'Kuis', sub: 'seputar surah', ic: 'help', desc: 'Pengetahuan surah: jumlah ayat, urutan, juz, tempat turun, dan arti nama.' },
  surah: { label: 'Tebak surah', sub: 'ayat ini dari?', ic: 'search', desc: 'Satu ayat ditampilkan; tebak dari surah apa.' },
};
const GM_NS = [10, 20, 30];
const GM_DIRS = { campur: 'Campur', arti: 'Ayat → arti', ayat: 'Arti → ayat' };
const GM_KILAT_MS = 60e3;
const GM_SPLIT = /[  ]+/;
const gmOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
const gmErr = (m) => Object.assign(new Error(m), { userMsg: m });
const gmInner = () => (innerIsSyubah(state.settings.riwayah) ? 'syubah' : 'hafs');
const gmFont = (inner) => (inner === 'syubah' ? 'kfgqpc' : 'kf-hafs');
const gmEnd = (a, fc) => `&nbsp;<span class="end ${fc}">${kfgqpcMark(a)}</span>`;
const gmHfPages = () => Object.keys(state.hafalan).map(Number).filter((p) => p >= 1 && p <= 604).sort((x, y) => x - y);
const gmHfCount = () => gmHfPages().length + Object.values(state.tahfidz.items).filter((v) => v.st === 'hafal').length;
function gmSrcLabel(src, list) {
  if (src === 'all') return "Seluruh Al-Qur'an";
  if (src === 'hf') return 'Yang sudah dihafal';
  const n = +src.slice(1);
  if (src[0] === 'j') return `Juz ${n}`;
  const su = list && list.find((x) => x.nomor === n);
  return su ? `QS ${n} ${su.namaLatin}` : `Surah ${n}`;
}
const gmScoreStr = (g, v) => (g === 'kilat' ? `${v} benar` : `${v}%`);

// Kata-kata ayat. Tanda waqaf yang berdiri sendiri ikut kata sebelumnya; tanda ۞ di awal ikut kata pertama.
function gmWords(text) {
  const out = [];
  let pre = '';
  for (const t of String(text).split(GM_SPLIT)) {
    if (!t) continue;
    if (isWordTok(t)) { out.push(pre + t); pre = ''; } else if (out.length) out[out.length - 1] += ' ' + t; else pre += t + ' ';
  }
  return out;
}
const gmClean = (w) => hfDisp(w).replace(/[\s ]+/g, ' ').trim(); // tanpa tanda waqaf/۞
const gmWKey = (w) => hfNorm(gmClean(w)); // pembanding kata (bentuk lengkap dengan harakat)
const gmKey = (t) => hfSkel(t).replace(/[\s ]+/g, ' ').trim(); // pembanding teks (huruf saja)
const gmSnip = (words, n) => (words.length > n ? `${words.slice(0, n).join(' ')} …` : words.join(' '));
const gmUniqCache = {};
// Berapa kali teks tiap ayat (huruf saja) muncul dalam Al-Qur'an.
function gmUniq(inner, T) {
  if (gmUniqCache[inner]) return gmUniqCache[inner];
  const m = new Map();
  T.forEach((su) => su.forEach((t) => { const k = gmKey(t); m.set(k, (m.get(k) || 0) + 1); }));
  return (gmUniqCache[inner] = m);
}

// Ayat-ayat sumber soal: [surah, ayat].
async function gmKeys(src) {
  const out = [];
  const push = (s, a1, a2) => { for (let a = a1; a <= a2; a++) out.push([s, a]); };
  if (src === 'all') { for (let s = 1; s <= 114; s++) push(s, 1, SURAH_AYAT[s - 1]); return out; }
  if (src[0] === 's') { const s = +src.slice(1); push(s, 1, SURAH_AYAT[s - 1]); return out; }
  if (src[0] === 'j') {
    const j = +src.slice(1);
    const [s1, a1] = JUZ_START[j - 1];
    const [s2, a2] = JUZ_START[j] || [115, 1];
    for (let s = s1; s <= Math.min(s2, 114); s++) push(s, s === s1 ? a1 : 1, s === s2 ? a2 - 1 : SURAH_AYAT[s - 1]);
    return out;
  }
  // Hafalan: halaman yang pernah dites hafalan (ayat yang dimulai di halaman itu) + bagian Tahfidz yang
  // sudah hafal (halaman atau rentang ayat).
  const pages = new Set(gmHfPages());
  const ayat = new Set();
  Object.entries(state.tahfidz.items).forEach(([k, v]) => {
    const u = v.st === 'hafal' && tfParse(k);
    if (!u) return;
    if (u.p) pages.add(u.p); else for (let a = u.a1; a <= u.a2; a++) ayat.add(`${u.s}:${a}`);
  });
  if (!pages.size && !ayat.size) return out;
  const { where } = await getLayout(layoutKind());
  for (let s = 1; s <= 114; s++) for (let a = 1; a <= SURAH_AYAT[s - 1]; a++) if (pages.has(where.get(`${s}:${a}`)) || ayat.has(`${s}:${a}`)) out.push([s, a]);
  return out;
}

// Susun soal pilihan ganda: jawaban di urutan acak. opts[0] = jawaban benar.
function gmMC(it, opts) {
  const order = shuffle(opts.map((_, i) => i));
  return { ...it, opts: order.map((i) => opts[i]), ans: order.indexOf(0) };
}

/* Sambung ayat: ayat tampil (ayat panjang: 20 kata terakhir), pilih awal ayat sesudahnya. */
function gmSambung(ctx, n) {
  const { keys, txt, uniq, fc } = ctx;
  const items = [];
  const cands = shuffle(keys.filter(([s, a]) => a < SURAH_AYAT[s - 1] && uniq.get(gmKey(txt(s, a))) === 1));
  for (const [s, a] of cands) {
    if (items.length >= n) break;
    const nextW = gmWords(txt(s, a + 1));
    const ans = gmSnip(nextW, 5);
    const seen = new Set([gmKey(ans)]);
    const opts = [ans];
    const pools = [
      shuffle(Array.from({ length: SURAH_AYAT[s - 1] }, (_, i) => [s, i + 1])),
      Array.from({ length: 60 }, () => gmOne(keys)),
      Array.from({ length: 40 }, () => { const s2 = 1 + Math.floor(Math.random() * 114); return [s2, 1 + Math.floor(Math.random() * SURAH_AYAT[s2 - 1])]; }),
    ];
    for (const pool of pools) {
      for (const [s2, a2] of pool) {
        if (opts.length >= 4) break;
        if (s2 === s && (a2 === a || a2 === a + 1)) continue;
        const o = gmSnip(gmWords(txt(s2, a2)), 5);
        const k = gmKey(o);
        if (seen.has(k)) continue;
        seen.add(k);
        opts.push(o);
      }
    }
    if (opts.length < 4) continue;
    const w = gmWords(txt(s, a));
    const q = w.length > 30 ? `… ${w.slice(-20).join(' ')}` : w.join(' ');
    items.push(gmMC({
      ref: `QS ${s}:${a}`, key: `QS ${s}:${a + 1}`, q: esc(q) + gmEnd(a, fc), qCls: fc, ask: 'Ayat sesudahnya dimulai dengan…',
      optCls: `ar ${fc}`, wide: true,
      after: `<div class="gm-show ${fc}" lang="ar" dir="rtl">${esc(nextW.join(' '))}${gmEnd(a + 1, fc)}</div>`,
    }, opts.map(esc)));
  }
  return items;
}

/* Susun ayat: kata diacak (ayat 3–12 kata; bila kurang, 10 kata pertama ayat panjang). */
function gmSusun(ctx, n) {
  const { keys, txt } = ctx;
  const all = shuffle(keys.slice());
  const len = (s, a) => gmWords(txt(s, a)).length;
  const items = [];
  for (const [s, a] of [...all.filter(([s, a]) => len(s, a) >= 3 && len(s, a) <= 12), ...all.filter(([s, a]) => len(s, a) > 12)]) {
    if (items.length >= n) break;
    const full = gmWords(txt(s, a));
    const cut = full.length > 12;
    const words = (cut ? full.slice(0, 10) : full).map(gmClean);
    if (new Set(words.map(hfNorm)).size < 2) continue;
    let order = shuffle(words.map((_, i) => i));
    for (let t = 0; t < 5 && order.every((x, i) => words[x] === words[i]); t++) order = shuffle(order);
    items.push({ type: 'susun', ref: `QS ${s}:${a}`, s, a, words, cut, full, order });
  }
  return items;
}

/* Tebak kata: satu kata disembunyikan, pilih dari 4 kata (pengecoh: kata lain di ayat/surah itu). */
function gmKata(ctx, n) {
  const { keys, txt, fc, inner, T } = ctx;
  const corpus = hfCorpus(inner, T);
  const formsOf = new Map();
  const surahForms = (s) => {
    if (!formsOf.has(s)) formsOf.set(s, [...new Set(T[s - 1].flatMap((t) => gmWords(t).map(gmClean)))]);
    return formsOf.get(s);
  };
  const items = [];
  for (const [s, a] of shuffle(keys.slice())) {
    if (items.length >= n) break;
    const w = gmWords(txt(s, a));
    if (w.length < 3) continue;
    const idx = shuffle(w.map((_, i) => i).filter((i) => hfSkel(gmClean(w[i])).length >= 2));
    const wi = idx.find((i) => i > 0) ?? idx[0];
    if (wi === undefined) continue;
    const ans = gmClean(w[wi]);
    const sk = hfSkel(ans);
    const looks = hfLooks();
    looks.add(ans);
    const opts = [ans];
    const near = (f) => hfSkel(f) !== sk && Math.abs(hfSkel(f).length - sk.length) <= 2;
    const add = (cands) => {
      for (const c of shuffle([...new Set(cands)])) {
        if (opts.length >= 4) break;
        if (!c || !/[ء-ي]/.test(hfSkel(c)) || looks.has(c)) continue;
        looks.add(c);
        opts.push(c);
      }
    };
    // Pengecoh: kata dari surah itu yang tidak tampil di ayat soal (kata yang terlihat mudah dicoret).
    const inAyat = new Set(w.map(gmWKey));
    const fresh = (f) => near(f) && !inAyat.has(gmWKey(f));
    add(surahForms(s).filter(fresh));
    if (opts.length < 4) add(Array.from({ length: 120 }, () => gmOne(corpus.all)).filter(fresh));
    if (opts.length < 4) add(w.map(gmClean).filter(near));
    if (opts.length < 4) continue;
    const lo = w.length > 16 ? Math.max(0, wi - 7) : 0;
    const hi = w.length > 16 ? Math.min(w.length, wi + 8) : w.length;
    const show = (fill) => {
      const parts = [];
      for (let i = lo; i < hi; i++) parts.push(i !== wi ? esc(w[i]) : fill ? `<span class="gm-fill">${esc(w[i])}</span>` : '<span class="gm-blank" aria-label="kata yang hilang"></span>');
      return `${lo > 0 ? '… ' : ''}${parts.join(' ')}${hi < w.length ? ' …' : gmEnd(a, fc)}`;
    };
    items.push(gmMC({ ref: `QS ${s}:${a}`, q: show(false), qDone: show(true), qCls: fc, ask: 'Kata yang hilang adalah…', optCls: `ar ${fc}` }, opts.map(esc)));
  }
  return items;
}

/* Tebak ayat: ayat → pilih artinya, atau arti → pilih ayatnya. Terjemahan Kemenag RI (equran.id). */
async function gmAyat(ctx, n, seq) {
  const { keys, txt, uniq, fc, cfg } = ctx;
  const tr = new Map();
  const getTr = async (s) => {
    if (!tr.has(s)) {
      try { tr.set(s, (await getJSON(`/surat/${s}`)).ayat); } catch (e) { throw Object.assign(gmErr('Terjemahan belum bisa dimuat. Periksa koneksi internet, atau simpan semua surah untuk dipakai offline (Lainnya → Simpan offline).'), { retry: true }); }
    }
    return tr.get(s);
  };
  const trOf = (s, a) => stripTags(((tr.get(s) || [])[a - 1] || {}).teksIndonesia || '').replace(/\s+/g, ' ').trim();
  const cutTr = (t) => (t.length > 170 ? `${t.slice(0, 165).replace(/\s+\S*$/, '')} …` : t);
  const items = [];
  const cands = shuffle(keys.filter(([s, a]) => uniq.get(gmKey(txt(s, a))) === 1 && gmWords(txt(s, a)).length >= 3)).slice(0, n * 3);
  for (const [s, a] of cands) {
    if (items.length >= n || seq !== routeSeq) break;
    await getTr(s);
    // Pengecoh dari surah yang sama; surah pendek ditambah surah tetangganya.
    const pool = Array.from({ length: SURAH_AYAT[s - 1] }, (_, i) => [s, i + 1]).filter(([, x]) => x !== a);
    for (let d = 1; pool.length < 8 && d < 6; d++) {
      for (const s2 of [s + d, s - d]) {
        if (s2 < 1 || s2 > 114 || pool.length >= 8) continue;
        await getTr(s2);
        pool.push(...Array.from({ length: SURAH_AYAT[s2 - 1] }, (_, i) => [s2, i + 1]));
      }
    }
    const myTr = trOf(s, a);
    if (!myTr) continue;
    // Arti yang sangat panjang tidak dijadikan soal "arti → ayat".
    let dir = cfg.dir === 'campur' ? (Math.random() < 0.5 ? 'arti' : 'ayat') : cfg.dir;
    if (dir === 'ayat' && myTr.length > 450) { if (cfg.dir === 'campur') dir = 'arti'; else continue; }
    const w = gmWords(txt(s, a));
    const opts = [];
    const seen = new Set();
    const trSeen = new Set([myTr.toLowerCase()]);
    const optOf = (s2, a2) => (dir === 'arti' ? cutTr(trOf(s2, a2)) : gmSnip(gmWords(txt(s2, a2)), 8));
    const first = optOf(s, a);
    opts.push(first);
    seen.add(dir === 'arti' ? first.toLowerCase() : gmKey(first));
    for (const [s2, a2] of shuffle(pool)) {
      if (opts.length >= 4) break;
      const t2 = trOf(s2, a2);
      if (!t2 || trSeen.has(t2.toLowerCase())) continue;
      const o = optOf(s2, a2);
      const k = dir === 'arti' ? o.toLowerCase() : gmKey(o);
      if (seen.has(k)) continue;
      seen.add(k);
      trSeen.add(t2.toLowerCase());
      opts.push(o);
    }
    if (opts.length < 4) continue;
    const arabFull = `<div class="gm-show ${fc}" lang="ar" dir="rtl">${esc(w.join(' '))}${gmEnd(a, fc)}</div>`;
    if (dir === 'arti') {
      items.push(gmMC({
        ref: `QS ${s}:${a}`, q: w.length > 30 ? `${esc(w.slice(0, 26).join(' '))} …` : `${esc(w.join(' '))}${gmEnd(a, fc)}`, qCls: fc, ask: 'Arti ayat ini adalah…', optCls: 'tr', wide: true,
        after: cutTr(myTr) !== myTr ? `<p class="gm-tr-full">${esc(myTr)}</p>` : '',
      }, opts.map(esc)));
    } else {
      // Nomor ayat baru tampil sesudah menjawab (penghafal bisa menebak dari nomornya).
      items.push(gmMC({
        ref: '', key: `QS ${s}:${a}`, q: `<span class="gm-tr">“${esc(myTr)}”</span>`, qCls: 'gm-trq', ask: 'Ayat yang artinya demikian adalah…', optCls: `ar ${fc}`, wide: true,
        after: w.length > 8 ? arabFull : '',
      }, opts.map(esc)));
    }
  }
  return items;
}

/* Tebak surah: ayat tampil, pilih surahnya (pengecoh dari sumber soal, lalu surah di dekatnya). */
function gmSurah(ctx, n) {
  const { keys, txt, uniq, fc, nm } = ctx;
  const inRange = [...new Set(keys.map(([s]) => s))];
  if (inRange.length < 2) throw gmErr('Tebak surah perlu sumber soal yang berisi beberapa surah: pilih juz atau seluruh Al-Qur\'an.');
  const items = [];
  for (const [s, a] of shuffle(keys.filter(([s, a]) => uniq.get(gmKey(txt(s, a))) === 1 && gmWords(txt(s, a)).length >= 3))) {
    if (items.length >= n) break;
    const others = [...new Set([...shuffle(inRange.filter((x) => x !== s)), ...shuffle([-3, -2, -1, 1, 2, 3].map((d) => s + d).filter((x) => x >= 1 && x <= 114 && x !== s))])];
    const opts = [s, ...others.slice(0, 3)];
    if (opts.length < 4) continue;
    const w = gmWords(txt(s, a));
    const q = w.length > 26 ? `${esc(w.slice(0, 24).join(' '))} …` : esc(w.join(' ')) + gmEnd(a, fc);
    items.push(gmMC({ ref: '', key: `QS ${s}:${a}`, q, qCls: fc, ask: 'Ayat ini dari surah…' }, opts.map((x) => esc(nm(x)))));
  }
  return items;
}

/* Kuis seputar surah (data di aplikasi: jumlah ayat hitungan Kufi, tempat turun, awal juz; nama & arti dari
   equran.id). Satu surah tidak ditanya dua kali dengan jenis soal yang sama. */
function gmKuis(ctx, n) {
  const { keys, list } = ctx;
  if (!list) throw gmErr('Daftar surah belum bisa dimuat. Periksa koneksi internet.');
  const S = (s) => list.find((x) => x.nomor === s) || { nomor: s, namaLatin: `Surah ${s}`, arti: '', nama: '' };
  const juzOf = (s) => JUZ_START.reduce((j, [s0, a0], i) => (s0 < s || (s0 === s && a0 <= 1) ? i + 1 : j), 1);
  const nums = (ans, lo, hi, spread) => {
    const set = new Set([ans]);
    for (let t = 0; set.size < 4 && t < 300; t++) { const v = ans + Math.round((Math.random() * 2 - 1) * spread); if (v >= lo && v <= hi) set.add(v); }
    return [...set];
  };
  const others = (s, k) => shuffle(list.map((x) => x.nomor).filter((x) => x !== s)).slice(0, k);
  const surahs = [...new Set(keys.map(([s]) => s))];
  const info = (s) => { const x = S(s); return `<p class="gm-info"><b>${esc(x.namaLatin)}</b> (${esc(x.arti)}) · surah ke-${s} · ${SURAH_AYAT[s - 1]} ayat · ${SURAH_PLACE[s - 1] === 'D' ? 'Madaniyah' : 'Makkiyah'} · mulai di juz ${juzOf(s)}</p>`; };
  // Tiap jenis soal: { q (teks/HTML), ask?, opts (opts[0] benar), num? (urut angka), fixed? (urutan tetap) }
  const make = {
    jml: (s) => { const o = nums(SURAH_AYAT[s - 1], 3, 286, Math.max(3, Math.round(SURAH_AYAT[s - 1] * 0.3))); return o.length < 4 ? null : { q: esc(`Berapa jumlah ayat surah ${S(s).namaLatin}?`), opts: o.map(String), num: true }; },
    urut: (s) => ({ q: esc(`Surah ${S(s).namaLatin} adalah surah ke-berapa dalam mushaf?`), opts: nums(s, 1, 114, 6).map(String), num: true }),
    nama: (s) => ({ q: esc(`Surah ke-${s} dalam mushaf adalah…`), opts: [s, ...shuffle([-4, -3, -2, -1, 1, 2, 3, 4].map((d) => s + d).filter((x) => x >= 1 && x <= 114))].slice(0, 4).map((x) => S(x).namaLatin) }),
    tempat: (s) => ({ q: esc(`Surah ${S(s).namaLatin} termasuk surah…`), opts: SURAH_PLACE[s - 1] === 'D' ? ['Madaniyah', 'Makkiyah'] : ['Makkiyah', 'Madaniyah'], fixed: true }),
    juz: (s) => ({ q: esc(`Surah ${S(s).namaLatin} dimulai di juz berapa?`), opts: nums(juzOf(s), 1, 30, 3).map(String), num: true }),
    arti: (s) => {
      const a = S(s).arti;
      if (!a) return null;
      const o = [a];
      for (const x of others(s, 40)) { const ax = S(x).arti; if (o.length < 4 && ax && !o.some((y) => y.toLowerCase() === ax.toLowerCase())) o.push(ax); }
      return o.length < 4 ? null : { q: esc(`Apa arti nama surah ${S(s).namaLatin}?`), opts: o };
    },
    arab: (s) => (S(s).nama ? { q: `<span class="gm-arname" lang="ar" dir="rtl">${esc(S(s).nama)}</span>`, ask: 'Nama Latin surah ini adalah…', opts: [s, ...others(s, 3)].map((x) => S(x).namaLatin) } : null),
  };
  const pairs = shuffle(surahs.flatMap((s) => Object.keys(make).map((k) => [s, k])));
  // Ragam jenis soal: putar per jenis.
  const byK = new Map();
  pairs.forEach((p) => { if (!byK.has(p[1])) byK.set(p[1], []); byK.get(p[1]).push(p); });
  const lists = shuffle([...byK.values()]);
  const order = [];
  while (lists.some((v) => v.length)) for (const v of lists) if (v.length) order.push(v.pop());
  const items = [];
  for (const [s, k] of order) {
    if (items.length >= n) break;
    const r = make[k](s);
    if (!r || new Set(r.opts).size !== r.opts.length) continue;
    const it = { ref: '', q: r.q, qCls: 'gm-qt', ask: r.ask || '', after: info(s) };
    if (r.fixed) { // Makkiyah lalu Madaniyah, selalu urutan yang sama
      const fixedOpts = ['Makkiyah', 'Madaniyah'];
      items.push({ ...it, opts: fixedOpts, ans: fixedOpts.indexOf(r.opts[0]) });
      continue;
    }
    const mc = gmMC(it, r.opts.map(esc));
    if (r.num) { const sorted = mc.opts.map((o, i) => [o, i]).sort((x, y) => +x[0] - +y[0]); mc.ans = sorted.findIndex(([, i]) => i === mc.ans); mc.opts = sorted.map(([o]) => o); }
    items.push(mc);
  }
  return items;
}

/* Tajwid kilat: soal dibuat terus selama 60 detik dari ayat acak di sumber soal (teks Hafs). */
function gmKilatQ(ctx) {
  const { keys, T } = ctx;
  const mats = state.settings.tjMat;
  for (let tries = 0; tries < 80; tries++) {
    const [s, a] = gmOne(keys);
    const text = T[s - 1] && T[s - 1][a - 1];
    if (!text) continue;
    const toks = text.split(/[  ]/);
    const byChunk = new Map();
    window.Tajwid.quiz(toks).forEach((x) => {
      if (!window.Tajwid.QUIZ[x.r]) return;
      const ck = `${x.w}:${x.k}`;
      const c = byChunk.get(ck) || { labels: new Set(), its: [] };
      c.labels.add(tqLabel(x.r));
      c.its.push({ ...x, s, a, toks });
      byChunk.set(ck, c);
    });
    const byLabel = new Map();
    for (const c of byChunk.values()) {
      const ok = c.its.filter((x) => mats.includes(tqFam(x.r)));
      if (!ok.length) continue;
      const it = ok.find((x) => x.r !== 'sil' && x.r !== 'hw') || ok[0];
      it.labels = c.labels;
      const lb = tqLabel(it.r);
      if (!byLabel.has(lb)) byLabel.set(lb, []);
      byLabel.get(lb).push(it);
    }
    if (!byLabel.size) continue;
    // Hukum yang baru saja ditanya dihindari bila ada pilihan lain (mad thabi'i tidak mendominasi).
    let labels = [...byLabel.keys()];
    if (labels.length > 1) labels = labels.filter((l) => l !== ctx.lastLb);
    const lb = gmOne(labels);
    ctx.lastLb = lb;
    const ti = gmOne(byLabel.get(lb));
    const opts = tqOptions(ti);
    return { ref: `QS ${s}:${a}`, q: tqAyahHTML(ti), qCls: 'kf-hafs', ask: 'Hukum tajwid huruf yang ditandai?', opts: opts.map(esc), ans: opts.indexOf(tqLabel(ti.r)), ti };
  }
  return null;
}

/* ---- Jalannya permainan ---- */
let gm = null; // { g, src, ctx, items, i, ok, wrong, answered, kilat?, end?, n? }
let gmCfg = null; // pilihan terakhir dari lembar "Mulai" (sumber, jumlah soal, arah)
let gmTimer = null;
let gmNextT = null;
function gmStop() {
  clearInterval(gmTimer);
  clearTimeout(gmNextT);
  gmTimer = gmNextT = null;
  gm = null;
}

async function renderGame(g, seq) {
  const G = GAMES[g];
  const cfg = { ...state.settings.gm, ...(gmCfg && gmCfg.g === g ? gmCfg : {}) };
  if (cfg.src === 'hf' && !gmHfCount()) cfg.src = 'j30';
  document.title = `${G.label} — Al-Qur'anku`;
  app.innerHTML = `
    <header class="topbar">
      <a class="icon-btn" href="#/belajar" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1>${esc(G.label)}</h1><p id="ts">${esc(gmSrcLabel(cfg.src, mem.get('/surat')))}</p></div>
      <button class="icon-btn" data-act="gm-open" data-g="${g}" aria-label="Ubah pilihan soal" title="Ubah pilihan soal">${icon('settings')}</button>
    </header>
    <main class="wrap tq-wrap gm-wrap" id="gm"><div class="loading">Menyiapkan soal…</div></main>`;
  window.scrollTo(0, 0);
  const inner = g === 'kilat' ? 'hafs' : gmInner();
  const fc = gmFont(inner);
  let ctx;
  try {
    const [T, list] = await Promise.all([mushafText(inner === 'syubah' ? SYUBAH_URL : HAFS_KF_URL), getJSON('/surat').catch(() => null)]);
    const keys = await gmKeys(cfg.src);
    if (!keys.length) throw gmErr('Tidak ada ayat pada sumber soal ini. Pilih sumber lain.');
    ctx = {
      g, cfg, inner, fc, T, list, keys, uniq: gmUniq(inner, T), txt: (s, a) => T[s - 1][a - 1],
      nm: (s) => { const x = list && list.find((y) => y.nomor === s); return x ? x.namaLatin : `Surah ${s}`; },
    };
    try { await Promise.race([document.fonts.load(`32px "${inner === 'syubah' ? 'KFGQPC Shouba' : 'KFGQPC Hafs'}"`, 'بسم'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* abaikan */ }
    if (seq !== routeSeq) return;
    hfLookInit(`48px "${inner === 'syubah' ? 'KFGQPC Shouba' : 'KFGQPC Hafs'}", serif`);
    hfCv.pix.clear();
    if ($('#ts')) $('#ts').textContent = `${gmSrcLabel(cfg.src, list)}${g === 'kuis' ? '' : ` · riwayat ${inner === 'syubah' ? "Syu'bah" : 'Hafs'}`}`;
    if (g === 'kilat') {
      gm = { g, src: cfg.src, ctx, kilat: true, items: [], i: 0, n: 0, ok: 0, wrong: [], answered: true };
      $('#gm').innerHTML = `
        <div class="tq-box gm-intro">
          <span class="bl-ic">${icon('bolt')}</span>
          <strong>Tajwid kilat</strong>
          <p>Jawab sebanyak-banyaknya dalam 60 detik. Materi: ${state.settings.tjMat.map((k) => esc(window.Tajwid.MATERI[k])).join(', ')}.</p>
          <button type="button" class="btn primary" data-act="gm-kstart">${icon('play')} Mulai 60 detik</button>
        </div>`;
      return;
    }
    const fn = { sambung: gmSambung, susun: gmSusun, kata: gmKata, ayat: gmAyat, kuis: gmKuis, surah: gmSurah }[g];
    const items = await fn(ctx, cfg.n, seq);
    if (seq !== routeSeq) return;
    if (!items.length) throw gmErr('Belum ada soal yang cocok dari sumber ini. Pilih sumber lain, misalnya juz atau seluruh Al-Qur\'an.');
    gm = { g, src: cfg.src, ctx, items, i: 0, ok: 0, wrong: [], answered: false };
  } catch (e) {
    if (seq === routeSeq) {
      $('#gm').innerHTML = `<div class="empty"><p>${esc(e.userMsg || 'Data belum bisa dimuat. Periksa koneksi internet.')}</p>
        <div class="qz-actions"><button type="button" class="btn primary" data-act="gm-open" data-g="${g}">Ubah pilihan</button>
        ${!e.userMsg || e.retry ? '<button type="button" class="btn" data-act="retry">Coba lagi</button>' : ''}</div></div>`;
    }
    return;
  }
  gmShow();
}

function gmQHTML(it, top) {
  const ar = (it.qCls || '').includes('kf');
  return `
    <div class="tq-box gm-box">
      ${top}
      <div class="gm-q ${it.qCls || ''}"${ar ? ' lang="ar" dir="rtl"' : ''}>${it.q}</div>
      ${it.ask ? `<p class="tq-ask">${esc(it.ask)}</p>` : ''}
      <div class="tq-opts gm-opts${it.wide ? ' wide' : ''}">${it.opts.map((o, i) => `<button type="button" class="tq-opt ${it.optCls || ''}" data-act="gm-pick" data-i="${i}"><span class="qz-k">${i + 1}</span><span class="gm-ot"${(it.optCls || '').includes('ar') ? ' lang="ar" dir="rtl"' : ''}>${o}</span></button>`).join('')}</div>
      <div id="gm-fb" class="tq-fb" aria-live="polite"></div>
    </div>`;
}

function gmShow() {
  const q = gm;
  if (!q || q.kilat) return;
  if (q.i >= q.items.length) return gmDone();
  const it = q.items[q.i];
  q.answered = false;
  const top = `<div class="tq-top"><b>Soal ${q.i + 1}/${q.items.length}</b><span>${esc(it.ref || '')}</span><span class="tq-score">Benar ${q.ok}</span></div>`;
  if (it.type === 'susun') return gmSusunShow(it, top);
  $('#gm').innerHTML = gmQHTML(it, top);
  window.scrollTo(0, 0);
}

function gmPick(i) {
  const q = gm;
  if (!q || q.answered) return;
  const it = q.kilat ? q.cur : q.items[q.i];
  if (!it || !it.opts || it.opts[i] === undefined) return;
  q.answered = true;
  const ok = i === it.ans;
  if (ok) q.ok++; else q.wrong.push({ it, pick: i });
  $$('#gm .tq-opt').forEach((b, j) => {
    b.disabled = true;
    if (j === it.ans) b.classList.add('yes');
    else if (j === i) b.classList.add('no');
  });
  if (!ok && navigator.vibrate) navigator.vibrate(60);
  const sc = $('#gm .tq-score');
  if (sc) sc.textContent = `Benar ${q.ok}`;
  if (q.kilat) {
    q.n++;
    gmNextT = setTimeout(() => { if (gm === q) gmKilatNext(); }, ok ? 450 : 1300);
    return;
  }
  if (it.qDone) $('#gm .gm-q').innerHTML = it.qDone;
  $('#gm-fb').innerHTML = `
    <p class="${ok ? 'ok' : 'no'}"><b>${ok ? 'Benar' : 'Kurang tepat'}</b>${it.key ? ` · ${esc(it.key)}` : ''}</p>
    ${it.after || ''}
    <button type="button" class="btn primary" data-act="gm-next">${q.i + 1 < q.items.length ? 'Lanjut' : 'Lihat hasil'}</button>`;
  const nb = $('[data-act="gm-next"]');
  if (nb) nb.focus({ preventScroll: true });
}

/* Susun ayat */
function gmSusunShow(it, top) {
  it.pos = 0;
  it.miss = 0;
  it.help = 0;
  it.used = new Set();
  $('#gm').innerHTML = `
    <div class="tq-box gm-box">
      ${top}
      <div class="gm-built ${gmFont(gm.ctx.inner)}" id="gm-built" lang="ar" dir="rtl"></div>
      <p class="tq-ask">Ketuk kata sesuai urutan ayat${it.cut ? ' (10 kata pertama)' : ''}</p>
      <div class="gm-chips ${gmFont(gm.ctx.inner)}" lang="ar" dir="rtl">${it.order.map((wi, i) => `<button type="button" class="gm-chip" data-act="gm-sus" data-i="${i}">${esc(it.words[wi])}</button>`).join('')}</div>
      <div class="gm-sus-bar"><button type="button" class="btn sm" data-act="gm-sus-hint">${icon('bulb')} Bantuan</button><span id="gm-miss"></span></div>
      <div id="gm-fb" class="tq-fb" aria-live="polite"></div>
    </div>`;
  gmSusunDraw(it);
  window.scrollTo(0, 0);
}
function gmSusunDraw(it) {
  const b = $('#gm-built');
  if (!b) return;
  const rest = it.words.length - it.pos;
  b.innerHTML = it.words.slice(0, it.pos).map(esc).join(' ') + (rest ? ` ${'<span class="gm-slot"></span>'.repeat(rest)}` : '');
  const m = $('#gm-miss');
  if (m) m.textContent = [it.miss ? `salah ${it.miss}×` : '', it.help ? `bantuan ${it.help}×` : ''].filter(Boolean).join(' · ');
}
function gmSusunTap(i, hint) {
  const q = gm;
  const it = q && !q.kilat && q.items[q.i];
  if (!it || it.type !== 'susun' || q.answered) return;
  const want = hfNorm(it.words[it.pos]);
  if (hint) i = it.order.findIndex((wi, j) => !it.used.has(j) && hfNorm(it.words[wi]) === want);
  const chip = $(`.gm-chip[data-i="${i}"]`);
  if (!chip || it.used.has(i)) return;
  if (hfNorm(it.words[it.order[i]]) !== want) {
    it.miss++;
    chip.classList.remove('shake');
    void chip.offsetWidth;
    chip.classList.add('shake');
    if (navigator.vibrate) navigator.vibrate(40);
    gmSusunDraw(it);
    return;
  }
  if (hint) it.help++;
  it.used.add(i);
  chip.classList.add('used');
  chip.disabled = true;
  it.pos++;
  gmSusunDraw(it);
  if (it.pos < it.words.length) return;
  q.answered = true;
  const ok = !it.miss && !it.help;
  if (ok) q.ok++; else q.wrong.push({ it });
  const sc = $('#gm .tq-score');
  if (sc) sc.textContent = `Benar ${q.ok}`;
  const fc = gmFont(q.ctx.inner);
  $('#gm-fb').innerHTML = `
    <p class="${ok ? 'ok' : 'no'}"><b>${ok ? 'Benar, tanpa salah' : 'Selesai'}</b>${ok ? '' : ` (${$('#gm-miss').textContent})`} · ${esc(it.ref)}</p>
    ${it.cut ? `<div class="gm-show ${fc}" lang="ar" dir="rtl">${esc(it.full.join(' '))}${gmEnd(it.a, fc)}</div>` : ''}
    <button type="button" class="btn primary" data-act="gm-next">${q.i + 1 < q.items.length ? 'Lanjut' : 'Lihat hasil'}</button>`;
  const nb = $('[data-act="gm-next"]');
  if (nb) nb.focus({ preventScroll: true });
}

/* Tajwid kilat */
function gmKilatStart() {
  const q = gm;
  if (!q || !q.kilat || q.end) return;
  q.end = Date.now() + GM_KILAT_MS;
  gmKilatNext();
  gmTimer = setInterval(() => {
    if (gm !== q) { clearInterval(gmTimer); return; }
    const left = Math.max(0, q.end - Date.now());
    const bar = $('#gm-tbar');
    if (bar) { bar.style.width = `${(left / GM_KILAT_MS) * 100}%`; bar.parentElement.classList.toggle('low', left < 10e3); }
    const lt = $('#gm-left');
    if (lt) lt.textContent = `${Math.ceil(left / 1000)} detik`;
    if (!left && !q.answered) gmDone();
  }, 100);
}
function gmKilatNext() {
  const q = gm;
  if (!q || !q.kilat) return;
  if (Date.now() >= q.end) return gmDone();
  const it = gmKilatQ(q.ctx);
  if (!it) { $('#gm').innerHTML = `<div class="empty"><p>Tidak ada soal untuk materi yang dipilih pada sumber ini. Ubah materi atau sumber soal.</p><button type="button" class="btn" data-act="gm-open" data-g="kilat">Ubah pilihan</button></div>`; gmStopTimer(); return; }
  q.cur = it;
  q.items.push(it);
  q.answered = false;
  const left = Math.max(0, q.end - Date.now());
  const top = `<div class="gm-timer${left < 10e3 ? ' low' : ''}"><div id="gm-tbar" style="width:${(left / GM_KILAT_MS) * 100}%"></div></div>
    <div class="tq-top"><b id="gm-left">${Math.ceil(left / 1000)} detik</b><span>${esc(it.ref)}</span><span class="tq-score">Benar ${q.ok}</span></div>`;
  $('#gm').innerHTML = gmQHTML(it, top);
  const hit = $('#gm .tq-hit');
  if (hit) hit.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function gmStopTimer() { clearInterval(gmTimer); clearTimeout(gmNextT); gmTimer = gmNextT = null; }

function gmDone() {
  const q = gm;
  if (!q || q.done) return;
  q.done = true;
  gmStopTimer();
  const n = q.kilat ? q.n : q.items.length;
  const pct = n ? Math.round((q.ok / n) * 100) : 0;
  const score = q.kilat ? q.ok : pct;
  const key = `${q.g}|${q.src}`;
  const prev = state.game[key];
  const isBest = !!prev && score > prev.b;
  state.game[key] = { b: Math.max(score, prev ? prev.b : 0), l: score, n: (prev ? prev.n : 0) + 1, t: Date.now() };
  saveState();
  const msg = q.kilat
    ? (q.ok >= 20 ? 'Masya Allah, cepat dan tepat!' : q.ok >= 10 ? 'Bagus sekali!' : 'Terus berlatih, makin cepat.')
    : pct === 100 ? 'Masya Allah, sempurna!' : pct >= 80 ? 'Bagus sekali!' : pct >= 60 ? 'Bagus, terus belajar.' : 'Terus semangat, ulangi lagi.';
  const fc = gmFont(q.ctx.inner);
  const rv = q.wrong.slice(0, 12).map(({ it, pick }) => {
    if (it.type === 'susun') return `<div class="tq-rv"><div class="tq-rv-a ${fc}" lang="ar" dir="rtl">${esc(it.full.join(' '))}${gmEnd(it.a, fc)}</div><p>${esc(it.ref)} · ${[it.miss ? `salah ${it.miss}×` : '', it.help ? `bantuan ${it.help}×` : ''].filter(Boolean).join(' · ')}</p></div>`;
    const ar = (it.optCls || '').includes('ar');
    const opt = (k, cls, lb) => `<div class="gm-rv-o ${cls}"><small>${lb}</small><span${ar ? ` class="${fc}" lang="ar" dir="rtl"` : ''}>${it.opts[k]}</span></div>`;
    const qa = (it.qCls || '').includes('kf');
    return `<div class="tq-rv">
      <div class="${qa ? `tq-rv-a ${it.qCls}` : 'gm-rv-q'}"${qa ? ' lang="ar" dir="rtl"' : ''}>${it.qDone || it.q}</div>
      ${opt(it.ans, 'ok', `Jawaban${it.key || it.ref ? ` · ${esc(it.key || it.ref)}` : ''}`)}
      ${opt(pick, 'no', 'Jawaban Anda')}
      ${it.ti ? `<p>${esc(window.Tajwid.why(it.ti))}</p>` : ''}
    </div>`;
  }).join('');
  $('#gm').innerHTML = `
    <div class="tq-box qz-done">
      <strong>${msg}</strong>
      <p>${q.kilat ? `Benar <b>${q.ok}</b> dari ${n} soal dalam 60 detik` : `Benar <b>${q.ok}/${n}</b> soal (${pct}%)`}${isBest ? ' · <b>rekor baru</b>' : prev ? ` · terbaik ${gmScoreStr(q.g, prev.b)}` : ''}</p>
      ${rv ? `<div class="tq-review"><div class="list-label">Yang perlu diulang</div>${rv}</div>` : ''}
      <div class="qz-actions">
        <button type="button" class="btn" data-act="gm-open" data-g="${q.g}">Ubah pilihan</button>
        <button type="button" class="btn primary" data-act="gm-again">Main lagi</button>
      </div>
    </div>`;
  window.scrollTo(0, 0);
}

document.addEventListener('keydown', (e) => {
  const t = e.target instanceof Element ? e.target : document.body;
  if (!gm || e.ctrlKey || e.metaKey || e.altKey || t.closest('input, select, textarea') || $('dialog[open]')) return;
  if (/^[1-4]$/.test(e.key)) gmPick(+e.key - 1);
  else if ((e.key === 'Enter' || e.key === ' ') && gm.answered && !gm.kilat && !gm.done && !t.closest('button, a')) {
    e.preventDefault();
    gm.i++;
    gmShow();
  }
});

/* ---- Lembar "Mulai": sumber soal, jumlah soal, arah ---- */
function gmOpen(g, src0) {
  const G = GAMES[g];
  if (!G) return;
  const cfg = { ...state.settings.gm };
  if (src0 && GM_SRC_RE.test(src0)) cfg.src = src0;
  const hfN = gmHfCount();
  if (cfg.src === 'hf' && !hfN) cfg.src = 'j30';
  const kind = cfg.src === 'all' || cfg.src === 'hf' ? cfg.src : 'pilih';
  const selV = kind === 'pilih' ? cfg.src : 'j30';
  const list = mem.get('/surat');
  let dlg = $('#gm-dlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'gm-dlg';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }
  dlg.setAttribute('aria-label', G.label);
  const seg = (act, vals, cur) => `<div class="seg" role="group">${vals.map(([v, l]) => `<button type="button" class="${v === cur ? 'active' : ''}" data-act="${act}" data-v="${v}" aria-pressed="${v === cur}">${esc(l)}</button>`).join('')}</div>`;
  const surOpt = (s) => { const x = list && list.find((y) => y.nomor === s); return `${s}. ${x ? x.namaLatin : 'Surah ' + s}`; };
  dlg.innerHTML = `
    <form method="dialog" class="sheet gm-sheet">
      <div class="sheet-head">
        <h2>${esc(G.label)}</h2>
        <button class="icon-btn" value="close" aria-label="Tutup">${icon('close')}</button>
      </div>
      <p class="hint">${esc(G.desc)}</p>
      <p class="gm-lbl">Soal diambil dari</p>
      <label class="gm-r"><input type="radio" name="gm-k" value="pilih"${kind === 'pilih' ? ' checked' : ''}>
        <span><b>Juz atau surah tertentu</b>
          <select id="gm-sel" aria-label="Pilih juz atau surah">
            <optgroup label="Juz">${Array.from({ length: 30 }, (_, i) => `<option value="j${i + 1}"${selV === `j${i + 1}` ? ' selected' : ''}>Juz ${i + 1}</option>`).join('')}</optgroup>
            <optgroup label="Surah">${Array.from({ length: 114 }, (_, i) => `<option value="s${i + 1}"${selV === `s${i + 1}` ? ' selected' : ''}>${esc(surOpt(i + 1))}</option>`).join('')}</optgroup>
          </select></span></label>
      <label class="gm-r"><input type="radio" name="gm-k" value="all"${kind === 'all' ? ' checked' : ''}>
        <span><b>Seluruh Al-Qur'an</b><small>Acak dari 114 surah</small></span></label>
      <label class="gm-r${hfN ? '' : ' off'}"><input type="radio" name="gm-k" value="hf"${kind === 'hf' ? ' checked' : ''}${hfN ? '' : ' disabled'}>
        <span><b>Yang sudah dihafal</b><small>${hfN ? `Hafalan di Tahfidz &amp; halaman yang pernah dites di Tes hafalan · ${hfN} bagian` : 'Belum ada. Hafalkan di Tahfidz atau kerjakan Tes hafalan dulu.'}</small></span></label>
      ${g === 'kilat' ? `
      <p class="gm-lbl">Materi</p>
      <div class="tq-mat" role="group" aria-label="Materi tajwid">${TQ_MAT.map((k) => { const on = state.settings.tjMat.includes(k); return `<button type="button" class="chip${on ? ' on' : ''}" data-act="tq-mat" data-m="${k}" aria-pressed="${on}">${esc(window.Tajwid.MATERI[k])}</button>`; }).join('')}</div>
      <p class="hint">Waktu 60 detik. Riwayat Hafs (Syu'bah menyusul).</p>` : `
      <p class="gm-lbl">Jumlah soal</p>
      ${seg('gm-n', GM_NS.map((x) => [String(x), `${x} soal`]), String(cfg.n))}`}
      ${g === 'ayat' ? `<p class="gm-lbl">Arah soal</p>${seg('gm-dir', Object.entries(GM_DIRS), cfg.dir)}` : ''}
      ${g === 'kilat' || g === 'kuis' ? '' : `<p class="hint">Teks ayat: riwayat ${gmInner() === 'syubah' ? "Syu'bah" : 'Hafs'} (mengikuti pilihan riwayat di Pengaturan).</p>`}
      <button type="button" class="btn primary gm-go" data-act="gm-go" data-g="${g}">${icon('play')} Mulai</button>
    </form>`;
  const sel = $('#gm-sel', dlg);
  sel.addEventListener('change', () => { $('input[value="pilih"]', dlg).checked = true; });
  sel.addEventListener('focus', () => { $('input[value="pilih"]', dlg).checked = true; });
  if (!dlg.open) dlg.showModal();
  if (!list) {
    getJSON('/surat').then((l) => {
      if (!$('#gm-sel')) return;
      $$('#gm-sel option[value^="s"]').forEach((o) => { const x = l.find((y) => `s${y.nomor}` === o.value); if (x) o.textContent = `${x.nomor}. ${x.namaLatin}`; });
    }).catch(() => {});
  }
}
function gmGo(g) {
  const dlg = $('#gm-dlg');
  if (!dlg || !GAMES[g]) return;
  const k = ($('input[name="gm-k"]:checked', dlg) || {}).value || 'pilih';
  const src = k === 'pilih' ? $('#gm-sel', dlg).value : k;
  if (!GM_SRC_RE.test(src)) return;
  const nb = $('[data-act="gm-n"].active', dlg);
  const db = $('[data-act="gm-dir"].active', dlg);
  const n = nb ? +nb.dataset.v : state.settings.gm.n;
  const dir = db ? db.dataset.v : state.settings.gm.dir;
  state.settings.gm = { src, n: GM_NS.includes(n) ? n : 10, dir: GM_DIRS[dir] ? dir : 'campur' };
  saveState();
  gmCfg = { g, ...state.settings.gm };
  dlg.close();
  const h = `#/main/${g}`;
  if (location.hash === h) route(); else location.hash = h;
}

// Gabung skor dari cadangan: nilai terbaik & jumlah main terbesar; nilai terakhir dari yang lebih baru.
function gmMerge(g) {
  let n = 0;
  for (const [k, v] of Object.entries(cleanGame(g))) {
    const m = state.game[k];
    if (!m) { state.game[k] = v; n++; continue; }
    m.b = Math.max(m.b, v.b);
    m.n = Math.max(m.n, v.n);
    if (v.t > m.t) { m.t = v.t; m.l = v.l; }
  }
  return n;
}

/* ---- Halaman Belajar ---- */
function blTile(attrs, ic, label, sub) {
  const tag = attrs.startsWith('href') ? 'a' : 'button';
  return `<${tag} class="bl-tile"${tag === 'button' ? ' type="button"' : ''} ${attrs}><span class="bl-ic">${icon(ic)}</span><b>${label}</b><small>${sub}</small></${tag}>`;
}
const gmTile = (g) => blTile(`data-act="gm-open" data-g="${g}"`, GAMES[g].ic, esc(GAMES[g].label), esc(GAMES[g].sub));
async function gmScores() {
  const box = $('#gm-scores');
  if (!box) return;
  const rows = Object.entries(state.game).sort((x, y) => y[1].t - x[1].t);
  const hf = Object.keys(state.hafalan).length;
  const tj = Object.keys(state.tajwidTes).length;
  if (!rows.length && !hf && !tj) { box.innerHTML = ''; return; }
  let list = null;
  try { list = await getJSON('/surat'); } catch (e) { /* nama surah tidak wajib */ }
  if (!$('#gm-scores')) return;
  $('#gm-scores').innerHTML = `
    <div class="list">
      <div class="list-label">Skor &amp; kemajuan</div>
      ${hf ? lnRow('href="#/belajar/hafalan"', 'lamp', 'Tes hafalan', `${hf} halaman sudah dites`) : ''}
      ${tj ? lnRow('href="#/belajar/tajwid"', 'list', 'Tes tajwid', `${tj} halaman sudah dites`) : ''}
      ${rows.map(([k, v]) => {
        const [g, src] = k.split('|');
        return lnRow(`data-act="gm-open" data-g="${g}" data-src="${src}"`, GAMES[g].ic, `${esc(GAMES[g].label)} · ${esc(gmSrcLabel(src, list))}`,
          `Terbaik ${gmScoreStr(g, v.b)} · terakhir ${gmScoreStr(g, v.l)} · ${v.n}× main`);
      }).join('')}
    </div>`;
}

/* ---------------- Tahfidz: menghafal, rekam suara, target & murajaah ----------------
   Bagian hafalan dipilih tiap kali: halaman mushaf ("h582") atau surah & rentang ayat ("s78.1-16").
   Mode menghafal: teks disembunyikan bertahap — 4 tingkat (semua · huruf awal · kata awal ayat · tertutup)
   atau persen acak — dan kata yang tersembunyi bisa diketuk untuk diintip sebentar.
   Rekam suara saat teks tersembunyi, lalu putar ulang sambil ayat ditampilkan untuk dicocokkan; kata yang
   salah/terlewat bisa ditandai. Sesudahnya dinilai sendiri (Lancar / Ada salah / Belum hafal) → jadwal
   murajaah interval bertahap: lancar diulang 1, 3, 7, 14, 30 hari lagi; ada salah / belum hafal: besok.
   Target: cakupan (juz/surah/seluruh), urutan, jatah harian (baris/ayat/halaman), hari libur → perkiraan
   tanggal selesai. Data di state.tahfidz (ikut cadangan). Rekaman terakhir tiap bagian disimpan di
   IndexedDB perangkat ini saja (tidak ikut cadangan, tidak dikirim ke mana pun). */
const TF_LV = [['Semua', 'Semua kata tampil'], ['Huruf awal', 'Hanya huruf awal tiap kata'], ['Awal ayat', 'Hanya kata pertama tiap ayat'], ['Tertutup', 'Semua kata disembunyikan']];
const TF_MAX_REC = 15 * 60e3; // rekaman berhenti sendiri sesudah 15 menit
const TF_HARI = ['Ahd', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function tfParse(k) {
  const m = TF_KEY_RE.exec(k || '');
  if (!m) return null;
  if (m[1]) { const p = +m[1]; return p <= 604 ? { k, p } : null; }
  const s = +m[2], a1 = +m[3], a2 = +m[4];
  if (s > 114 || a1 > a2 || a2 > SURAH_AYAT[s - 1]) return null;
  return { k, s, a1, a2 };
}
const tfKeyOf = (u) => (u.p ? `h${u.p}` : `s${u.s}.${u.a1}-${u.a2}`);
function tfName(s, list = mem.get('/surat')) { const x = list && list.find((y) => y.nomor === s); return x ? x.namaLatin : `Surah ${s}`; }
function tfLabel(u, list) {
  if (u.p) return `Halaman ${u.p}`;
  return `${tfName(u.s, list)} ${u.a1}${u.a2 > u.a1 ? `–${u.a2}` : ''}`;
}
const tfNew = (today = rkTodayDn()) => ({ add: today, st: 'baru', lv: 0, due: today, n: 0, last: null, done: 0, err: [] });
function tfDateStr(dn, opt = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Date(dn * 864e5).toLocaleDateString('id-ID', { timeZone: 'UTC', ...opt });
}
function tfRel(dn, today = rkTodayDn()) {
  const d = dn - today;
  if (d < -1) return `terlambat ${-d} hari`;
  if (d === -1) return 'terlambat 1 hari';
  if (d === 0) return 'hari ini';
  if (d === 1) return 'besok';
  if (d === 2) return 'lusa';
  if (d < 7) return `${HARI[new Date(dn * 864e5).getUTCDay()]} (${d} hari lagi)`;
  return `${tfDateStr(dn, { day: 'numeric', month: 'short' })} (${d} hari lagi)`;
}

// Jadwal sesudah dinilai. Lancar menaikkan tingkat hanya bila memang sudah waktunya (atau hafalan baru);
// murajaah sebelum jadwal yang lancar mengulang jarak tingkat yang sama mulai hari ini.
function tfNext(it, r, today = rkTodayDn()) {
  const x = { ...it };
  if (r === 'l') {
    const wasDue = x.st !== 'hafal' || today >= x.due;
    x.lv = wasDue ? Math.min(x.lv + 1, TF_IV.length) : Math.max(x.lv, 1);
    x.due = today + TF_IV[x.lv - 1];
    if (x.st !== 'hafal') { x.st = 'hafal'; x.done = today; }
  } else if (r === 's') {
    x.lv = Math.max(0, x.lv - 1);
    x.due = today + 1;
  } else {
    x.lv = 0;
    x.due = today + 1;
    x.st = 'baru';
    x.done = 0;
  }
  x.n = (x.n || 0) + 1;
  x.last = { dn: today, r };
  return x;
}

/* ---- Ayat, baris, dan target ---- */
// Ayat yang dimulai di tiap halaman & bagian baris tiap ayat (dari tata letak mushaf; dihitung sekali).
function tfLayoutInfo(L) {
  if (L.tf) return L.tf;
  const pa = new Map();
  L.where.forEach((p, k) => { if (!pa.has(p)) pa.set(p, []); pa.get(p).push(k); });
  // share: baris teks ayat (satuan "baris"); shareH: ditambah baris nama surah & basmalah yang dihitung
  // pada ayat pertama surahnya (satuan "halaman", supaya seluruh mushaf = 604 halaman).
  const share = new Map();
  const shareH = new Map();
  const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  let headS = 1;
  L.p.forEach((pg) => pg.forEach((ln) => {
    if (!ln) return;
    if (ln[0] === 'H') { headS = ln[1]; add(shareH, `${headS}:1`, 1); return; }
    if (ln[0] === 'B') { add(shareH, `${headS}:1`, 1); return; }
    if (!Array.isArray(ln[0])) return;
    const tot = ln.reduce((t, [, , f, e]) => t + (e - f + 1), 0) || 1;
    ln.forEach(([s, a, f, e]) => { const k = `${s}:${a}`; add(share, k, (e - f + 1) / tot); add(shareH, k, (e - f + 1) / tot); });
  }));
  return (L.tf = { pa, share, shareH });
}
function tfAyatOf(u, info) {
  if (u.p) return info.pa.get(u.p) || [];
  const out = [];
  for (let a = u.a1; a <= u.a2; a++) out.push(`${u.s}:${a}`);
  return out;
}
function tfScopeList(t) {
  let segs = [];
  if (t.sc === 'all') for (let s = 1; s <= 114; s++) segs.push([s, 1, SURAH_AYAT[s - 1]]);
  else if (t.sc[0] === 's') { const s = +t.sc.slice(1); segs.push([s, 1, SURAH_AYAT[s - 1]]); }
  else {
    const j = +t.sc.slice(1);
    const [s1, a1] = JUZ_START[j - 1];
    const [s2, a2] = JUZ_START[j] || [115, 1];
    for (let s = s1; s <= Math.min(s2, 114); s++) {
      const hi = s === s2 ? a2 - 1 : SURAH_AYAT[s - 1];
      if (hi >= (s === s1 ? a1 : 1)) segs.push([s, s === s1 ? a1 : 1, hi]);
    }
  }
  if (t.ord === 'mundur') segs = segs.reverse();
  const out = [];
  segs.forEach(([s, a1, a2]) => { for (let a = a1; a <= a2; a++) out.push(`${s}:${a}`); });
  return out;
}
function tfScLabel(sc, list) {
  if (sc === 'all') return "Seluruh Al-Qur'an";
  return sc[0] === 'j' ? `Juz ${sc.slice(1)}` : `QS ${tfName(+sc.slice(1), list)}`;
}
const tfAmt = (keys, unit, info) => {
  if (unit === 'ayat') return keys.length;
  const m = unit === 'hal' ? info.shareH : info.share;
  const ln = keys.reduce((t, k) => t + (m.get(k) || 0), 0);
  return unit === 'hal' ? ln / 15 : ln;
};
const tfFmt = (v, unit) => `${unit === 'ayat' ? Math.round(v) : unit === 'hal' ? Math.round(v * 10) / 10 : Math.round(v)} ${TF_UNITS[unit]}`;
const tfIsOff = (dn, t) => t.off.includes(new Date(dn * 864e5).getUTCDay());

// Ringkasan target & saran hafalan baru hari ini.
function tfPlan(L) {
  const info = tfLayoutInfo(L);
  const today = rkTodayDn();
  const items = Object.entries(state.tahfidz.items).map(([k, v]) => ({ u: tfParse(k), v })).filter((x) => x.u);
  const done = new Set();
  const doneToday = new Set();
  items.forEach(({ u, v }) => {
    if (v.st !== 'hafal') return;
    tfAyatOf(u, info).forEach((k) => { done.add(k); if (v.done === today) doneToday.add(k); });
  });
  const t = state.tahfidz.target;
  const plan = { info, done, today, t };
  if (!t) return plan;
  const scope = tfScopeList(t);
  const inScope = new Set(scope);
  const rest = scope.filter((k) => !done.has(k));
  plan.total = scope.length;
  plan.doneN = scope.length - rest.length;
  plan.pct = scope.length ? Math.floor((plan.doneN / scope.length) * 100) : 0;
  plan.restU = tfAmt(rest, t.unit, info);
  plan.todayU = tfAmt([...doneToday].filter((k) => inScope.has(k)), t.unit, info);
  plan.offToday = tfIsOff(today, t);
  plan.metToday = plan.todayU >= t.per - 1e-9;
  // Perkiraan selesai: sisa ÷ jatah, hanya di hari menghafal.
  if (rest.length) {
    let need = Math.ceil(plan.restU / t.per - 1e-9);
    let dn = plan.metToday || plan.offToday ? today + 1 : today;
    for (let guard = 0; guard < 20000; guard++, dn++) {
      if (tfIsOff(dn, t)) continue;
      if (--need <= 0) break;
    }
    plan.est = dn;
  }
  // Saran: lanjutkan yang sedang dihafal dulu; bila tidak ada, ayat berikutnya yang belum hafal.
  const baru = items.filter(({ v }) => v.st === 'baru').sort((a, b) => a.v.add - b.v.add);
  if (baru.length) plan.cont = baru[0].u;
  else if (rest.length && !plan.metToday && !plan.offToday) {
    const [s, a] = rest[0].split(':').map(Number);
    if (t.unit === 'hal') plan.next = { p: L.where.get(rest[0]) };
    else {
      const want = Math.max(t.per - plan.todayU, t.unit === 'ayat' ? 1 : 0.5);
      let a2 = a, got = tfAmt([rest[0]], t.unit, info);
      while (got < want - 1e-9 && a2 < SURAH_AYAT[s - 1] && !done.has(`${s}:${a2 + 1}`)) { a2++; got += tfAmt([`${s}:${a2}`], t.unit, info); }
      plan.next = { s, a1: a, a2, amt: got };
    }
    plan.next.k = tfKeyOf(plan.next);
  }
  return plan;
}

/* ---- Rekaman (IndexedDB, perangkat ini saja) ---- */
let tfDbP = null;
function tfDb() {
  if (!tfDbP) {
    tfDbP = new Promise((res, rej) => {
      const r = indexedDB.open('alquranku-rekam', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('rec');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }).catch((e) => { tfDbP = null; throw e; });
  }
  return tfDbP;
}
async function tfRecDo(mode, k, v) {
  try {
    const db = await tfDb();
    return await new Promise((res) => {
      const st = db.transaction('rec', mode === 'get' ? 'readonly' : 'readwrite').objectStore('rec');
      const q = mode === 'get' ? st.get(k) : mode === 'put' ? st.put(v, k) : st.delete(k);
      q.onsuccess = () => res(mode === 'get' ? q.result || null : true);
      q.onerror = () => res(null);
    });
  } catch (e) { return null; }
}

/* ---- Sesi menghafal ---- */
let tfS = null; // { k, u, words, order, phase: 'hafal'|'rec'|'setor'|'cek', rec, blob, url, recAt, peeked, panel, sr }
let tfMic = null; // mikrofon dibuka sekali per sesi (izin peramban cukup sekali untuk situs ini)
let tfWake = null;
function tfStop() {
  const S = tfS;
  tfS = null;
  if (S) {
    if (S.rec) { S.rec.cancel = true; clearInterval(S.rec.timer); try { if (S.rec.mr.state !== 'inactive') S.rec.mr.stop(); } catch (e) { /* abaikan */ } }
    if (S.url) URL.revokeObjectURL(S.url);
    clearTimeout(S.peekT);
  }
  if (SR) { srHalt(); SR = null; }
  srStopAudio();
  if (tfMic) { tfMic.getTracks().forEach((t) => t.stop()); tfMic = null; }
  if (tfWake) { tfWake.release().catch(() => {}); tfWake = null; }
  document.body.classList.remove('tf-on');
}

function tfTop(title, sub) {
  return `
    <header class="topbar">
      <a class="icon-btn" href="#/belajar/tahfidz" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1 id="tt">${esc(title)}</h1><p id="ts">${esc(sub)}</p></div>
      <button class="icon-btn" data-act="settings" aria-label="Pengaturan">${icon('settings')}</button>
    </header>`;
}

async function renderTahfidzSesi(k, seq) {
  const u = tfParse(k);
  if (!u) { location.replace('#/belajar/tahfidz'); return; }
  const items = state.tahfidz.items;
  if (!items[k]) { items[k] = tfNew(); saveState(); }
  if (u.p) return renderPage(u.p, seq, false, u);
  const inner = gmInner();
  const fc = gmFont(inner);
  document.title = `Tahfidz · ${tfLabel(u)} — Al-Qur'anku`;
  app.innerHTML = `${tfTop(`Tahfidz · ${tfLabel(u)}`, `Riwayat ${RIWAYAH_SHORT[inner]}`)}
    <main class="wrap tf-wrap" id="reader"><div class="loading">Memuat ayat…</div></main>`;
  window.scrollTo(0, 0);
  let T, list;
  try {
    [T, list] = await Promise.all([mushafText(inner === 'syubah' ? SYUBAH_URL : HAFS_KF_URL), getJSON('/surat').catch(() => null)]);
  } catch (e) {
    if (seq === routeSeq) $('#reader').innerHTML = errorBox('Teks ayat belum bisa dimuat. Periksa koneksi internet, atau simpan data offline di Pengaturan saat sedang online.');
    return;
  }
  if (seq !== routeSeq) return;
  $('#tt').textContent = `Tahfidz · ${tfLabel(u, list)}`;
  document.title = `Tahfidz · ${tfLabel(u, list)} — Al-Qur'anku`;
  let html = u.a1 === 1 && u.s !== 1 && u.s !== 9 ? `<div class="tf-bsm">${esc(T[0][0])}</div>` : '';
  for (let a = u.a1; a <= u.a2; a++) {
    let wi = -1;
    for (const t of T[u.s - 1][a - 1].split(/[  ]/)) {
      if (!t) continue;
      if (isWordTok(t)) { wi++; html += `<span class="pw" data-k="${u.s}:${a}" data-w="${wi}" data-t="${esc(t)}">${esc(t)}</span> `; }
      else html += `<span class="pw mk">${esc(t)}</span> `;
    }
    html += `<span class="pw end">${kfgqpcMark(a)}</span> `;
  }
  $('#reader').innerHTML = `<div class="tf-flow ${fc}" lang="ar" dir="rtl">${html}</div>`;
  try { await Promise.race([document.fonts.load(`24px "${inner === 'syubah' ? 'KFGQPC Shouba' : 'KFGQPC Hafs'}"`), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* abaikan */ }
  if (seq !== routeSeq) return;
  tfStart(u);
}

// Huruf awal kata (dengan harakatnya) + ZWJ supaya tampil dalam bentuk awal yang bersambung.
function tfFirst(t) {
  const m = /^[^ء-يٱ-ۓ]*[ء-يٱ-ۓ][ً-ٰٟۖ-ࣰۭ-ࣳ]*/.exec(t);
  if (!m) return '';
  return m[0].length < t.length ? `${m[0]}‍` : m[0];
}

function tfStart(u) {
  const reader = $('#reader');
  if (!reader) return;
  // Halaman mushaf: pilihan surah/juz/halaman di bilah atas tidak dipakai saat menghafal.
  $$('#reader [data-act="dd"], #reader [data-act="pg-strip"]').forEach((b) => { b.removeAttribute('data-act'); b.tabIndex = -1; b.classList.add('static'); });
  const words = $$('#reader .pw[data-w]');
  const it = state.tahfidz.items[u.k] || tfNew();
  const err = new Set(it.err || []);
  words.forEach((w, i) => {
    w.dataset.i = i;
    w.dataset.f = tfFirst(w.dataset.t || w.textContent);
    if (w.dataset.w === '0' || i === 0) w.classList.add('a0');
    if (err.has(`${w.dataset.k}:${w.dataset.w}`)) w.classList.add('was-err');
  });
  tfS = { k: u.k, u, words, order: shuffle(words.map((_, i) => i)), phase: 'hafal', peeked: new Set() };
  document.body.classList.add('tf-on');
  let bar = $('#tf-bar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'tf-bar'; bar.className = 'tf-bar'; app.appendChild(bar); }
  tfApply();
  tfBar();
  if (pageCur && pageCur.tf) fitPage();
  tfRecDo('get', u.k).then((r) => { if (r && tfS && tfS.k === u.k && !tfS.blob) { tfS.last = r; if (tfS.phase === 'hafal') tfBar(); } });
}

function tfApply() {
  const S = tfS;
  if (!S) return;
  const P = state.tahfidz.pref;
  const reader = $('#reader');
  // Setor (uji coba): kata disembunyikan & dimunculkan oleh setor.js sesuai bacaan yang terdengar.
  if (S.phase === 'setor') {
    S.words.forEach((w) => w.classList.remove('hid', 'f1', 'peek', 'peeked'));
    reader.classList.remove('tf-cek');
    reader.classList.add('tf-setor');
    srRender();
    return;
  }
  reader.classList.remove('tf-setor');
  const show = S.phase === 'cek';
  srClear(show);
  let f = () => '';
  if (!show) {
    if (P.m === 'pct') { const set = new Set(S.order.slice(0, Math.round((S.words.length * P.pct) / 100))); f = (i) => (set.has(i) ? 'hid' : ''); }
    else if (P.lv === 1) f = () => 'f1';
    else if (P.lv === 2) f = (i, w) => (w.classList.contains('a0') ? '' : 'hid');
    else if (P.lv === 3) f = () => 'hid';
  }
  S.words.forEach((w, i) => {
    const m = f(i, w);
    w.classList.toggle('hid', m === 'hid');
    w.classList.toggle('f1', m === 'f1');
    w.classList.remove('peek');
    w.classList.toggle('peeked', show && S.peeked.has(i));
  });
  reader.classList.toggle('tf-cek', show);
}

const tfTime = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function tfBar() {
  const S = tfS;
  const bar = $('#tf-bar');
  if (!S || !bar) return;
  const P = state.tahfidz.pref;
  const it = state.tahfidz.items[S.k] || tfNew();
  const today = rkTodayDn();
  if (S.phase === 'setor' && SR) {
    bar.innerHTML = srBarHTML();
    srStatus();
  } else if (S.phase === 'rec') {
    bar.innerHTML = `
      <div class="tf-recon"><span class="tf-dot" aria-hidden="true"></span>Merekam <b id="tf-time">${tfTime(Date.now() - S.rec.t0)}</b></div>
      <p class="tf-tip">Bacalah dari hafalan. Bila lupa, ketuk kata yang tersembunyi untuk mengintip.</p>
      <div class="tf-acts">
        <button type="button" class="btn" data-act="tf-rec-cancel">Batal</button>
        <button type="button" class="btn primary" data-act="tf-rec-stop">${icon('check')} Selesai</button>
      </div>`;
  } else if (S.phase === 'cek') {
    const nErr = $$('#reader .pw.err').length;
    bar.innerHTML = `
      ${S.panel != null ? srCardHTML(S.panel) : ''}
      ${S.url ? `<div class="tf-audio"><audio id="tf-audio" controls preload="auto" src="${S.url}"></audio>${S.recAt ? `<small>Rekaman ${esc(tfDateStr(rkDnOfKey(rkKeyOfTime(S.recAt)), { day: 'numeric', month: 'short' }))}, ${new Date(S.recAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small>` : ''}</div>` : ''}
      <p class="tf-tip">${S.sr ? srCekTip() : `${S.url ? 'Dengarkan rekaman sambil mencocokkan dengan ayat. ' : 'Ayat ditampilkan. '}Ketuk kata yang salah atau terlewat untuk menandainya`}${S.peeked.size ? ` · kata yang diintip bergaris emas (${S.peeked.size})` : ''}.${nErr ? ` <b>${nErr} kata ditandai.</b>` : ''}</p>
      <div class="tf-rates" role="group" aria-label="Nilai hafalan">
        ${Object.entries(TF_RATE).map(([r, l]) => `<button type="button" class="tf-rate r-${r}" data-act="tf-rate" data-r="${r}"><b>${l}</b><small>${r === 'b' ? 'lanjut menghafal besok' : `ulang ${tfRel(tfNext(it, r, today).due, today)}`}</small></button>`).join('')}
      </div>
      <div class="tf-acts sm">
        <button type="button" class="btn sm" data-act="tf-back">${icon('back')} Kembali menghafal</button>
        <button type="button" class="btn sm" data-act="tf-rec">${icon('mic')} ${S.url ? 'Rekam ulang' : 'Rekam'}</button>
      </div>`;
  } else {
    bar.innerHTML = `
      <div class="tf-row">
        <div class="seg tf-mode" role="group" aria-label="Cara menyembunyikan">
          <button type="button" class="${P.m === 'lv' ? 'active' : ''}" data-act="tf-m" data-v="lv" aria-pressed="${P.m === 'lv'}">Tingkat</button>
          <button type="button" class="${P.m === 'pct' ? 'active' : ''}" data-act="tf-m" data-v="pct" aria-pressed="${P.m === 'pct'}">Persen acak</button>
        </div>
      </div>
      <div class="tf-row">
        ${P.m === 'lv'
          ? `<div class="seg tf-lv" role="group" aria-label="Tingkat sembunyi">${TF_LV.map(([l, d], i) => `<button type="button" class="${P.lv === i ? 'active' : ''}" data-act="tf-lv" data-v="${i}" aria-pressed="${P.lv === i}" title="${d}">${l}</button>`).join('')}</div>`
          : `<label class="tf-pct"><input type="range" id="tf-pct" min="0" max="100" step="10" value="${P.pct}" aria-label="Persen kata disembunyikan"><b id="tf-pv">${P.pct}%</b></label>`}
      </div>
      <p class="tf-tip">${P.m === 'lv' ? esc(TF_LV[P.lv][1]) : `${P.pct}% kata disembunyikan acak`} · ketuk kata tersembunyi untuk mengintip.</p>
      ${srShow() ? `<button type="button" class="btn tf-setor-btn" data-act="sr-start">${icon('wave')} Setor hafalan · deteksi salah <b class="bl-due">uji coba</b></button>` : ''}
      <div class="tf-acts">
        <button type="button" class="btn" data-act="tf-rec">${icon('mic')} Rekam</button>
        ${S.last ? `<button type="button" class="btn" data-act="tf-last" title="Putar rekaman terakhir">${icon('play')} Rekaman terakhir</button>` : ''}
        <button type="button" class="btn primary" data-act="tf-cek">${icon('check')} Nilai</button>
      </div>`;
    const r = $('#tf-pct');
    if (r) r.addEventListener('input', () => {
      P.pct = +r.value;
      $('#tf-pv').textContent = `${P.pct}%`;
      const tip = $('#tf-bar .tf-tip');
      if (tip) tip.textContent = `${P.pct}% kata disembunyikan acak · ketuk kata tersembunyi untuk mengintip.`;
      tfApply();
    });
    if (r) r.addEventListener('change', saveState);
  }
  document.body.style.setProperty('--tf-h', `${bar.offsetHeight + 12}px`);
}

function tfPhase(ph) {
  const S = tfS;
  if (!S) return;
  S.phase = ph;
  S.panel = null;
  tfApply();
  tfBar();
}

async function tfRecStart() {
  const S = tfS;
  if (!S || S.phase === 'rec') return;
  if (!window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('Peramban ini belum bisa merekam suara. Coba Chrome atau Safari versi terbaru.', 4500);
    return;
  }
  try {
    if (!tfMic || tfMic.getAudioTracks().every((t) => t.readyState === 'ended')) {
      tfMic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    }
  } catch (e) {
    toast(e && e.name === 'NotAllowedError'
      ? 'Izin mikrofon belum diberikan. Izinkan mikrofon untuk situs ini di pengaturan peramban, lalu coba lagi.'
      : 'Mikrofon tidak bisa dibuka. Periksa apakah HP/komputer punya mikrofon yang aktif.', 5500);
    return;
  }
  if (tfS !== S) { if (tfMic) { tfMic.getTracks().forEach((t) => t.stop()); tfMic = null; } return; }
  if (MR.on && MR.playing) mrToggle(false); // murottal ikut terekam bila tetap berbunyi
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus']
    .find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
  let mr;
  try { mr = new MediaRecorder(tfMic, mime ? { mimeType: mime } : undefined); } catch (e) { toast('Perekam suara tidak bisa dimulai.'); return; }
  const chunks = [];
  const rec = { mr, t0: Date.now() };
  mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.onstop = () => {
    clearInterval(rec.timer);
    if (tfWake) { tfWake.release().catch(() => {}); tfWake = null; }
    if (rec.cancel || tfS !== S) return;
    const blob = new Blob(chunks, { type: mr.mimeType || mime || 'audio/webm' });
    S.rec = null;
    if (!blob.size) { toast('Rekaman kosong. Coba rekam lagi.'); tfPhase('hafal'); return; }
    if (S.url) URL.revokeObjectURL(S.url);
    S.blob = blob;
    S.url = URL.createObjectURL(blob);
    S.recAt = Date.now();
    S.last = { blob, t: S.recAt };
    tfRecDo('put', S.k, { blob, t: S.recAt });
    tfPhase('cek');
    window.scrollTo(0, 0);
  };
  mr.start(1000);
  // Merekam dimaksudkan tanpa melihat teks: bila semua kata masih tampil, tutup semuanya.
  const P = state.tahfidz.pref;
  if ((P.m === 'lv' && P.lv === 0) || (P.m === 'pct' && P.pct === 0)) {
    P.m = 'lv';
    P.lv = 3;
    saveState();
    toast('Teks disembunyikan selama merekam');
  }
  S.rec = rec;
  rec.timer = setInterval(() => {
    const t = $('#tf-time');
    const ms = Date.now() - rec.t0;
    if (t) t.textContent = tfTime(ms);
    if (ms >= TF_MAX_REC) tfRecStop();
  }, 500);
  try { if (navigator.wakeLock) tfWake = await navigator.wakeLock.request('screen'); } catch (e) { /* abaikan */ }
  tfPhase('rec');
}
function tfRecStop(cancel) {
  const S = tfS;
  if (!S || !S.rec) return;
  if (cancel) { S.rec.cancel = true; clearInterval(S.rec.timer); }
  try { S.rec.mr.stop(); } catch (e) { /* abaikan */ }
  if (cancel) { S.rec = null; tfPhase('hafal'); }
}
function tfPlayLast() {
  const S = tfS;
  if (!S || !S.last || !S.last.blob) return;
  if (S.url) URL.revokeObjectURL(S.url);
  S.blob = S.last.blob;
  S.url = URL.createObjectURL(S.blob);
  S.recAt = S.last.t;
  tfPhase('cek');
  const au = $('#tf-audio');
  if (au) au.play().catch(() => {});
}
function tfRateNow(r) {
  const S = tfS;
  if (!S || !TF_RATE[r]) return;
  const today = rkTodayDn();
  const it = tfNext(state.tahfidz.items[S.k] || tfNew(today), r, today);
  it.err = $$('#reader .pw.err').map((w) => `${w.dataset.k}:${w.dataset.w}`).slice(0, 300);
  state.tahfidz.items[S.k] = it;
  saveState();
  toast(r === 'b' ? `${TF_RATE[r]} · lanjut menghafal besok` : `${TF_RATE[r]} · murajaah berikutnya ${tfRel(it.due, today)}`, 3500);
  location.hash = '#/belajar/tahfidz';
}
// Ketuk kata: saat menghafal → intip sebentar; saat mencocokkan → tandai salah/terlewat.
function tfTap(w) {
  const S = tfS;
  if (!S) return false;
  const i = +w.dataset.i;
  if (S.phase === 'setor' || (S.phase === 'cek' && w.dataset.sr)) return srTap(w);
  if (S.phase === 'cek') {
    w.classList.toggle('err');
    w.classList.remove('was-err');
    const tip = $('#tf-bar .tf-tip b');
    const n = $$('#reader .pw.err').length;
    if (tip) tip.textContent = n ? `${n} kata ditandai.` : '';
    else if (n) $('#tf-bar .tf-tip').insertAdjacentHTML('beforeend', ` <b>${n} kata ditandai.</b>`);
    return true;
  }
  if (!w.classList.contains('hid') && !w.classList.contains('f1')) return true;
  S.peeked.add(i);
  w.classList.add('peek');
  setTimeout(() => w.classList.remove('peek'), 2500);
  return true;
}

/* ---- Halaman Tahfidz (Belajar → Tahfidz) ---- */
function tfDueList(today = rkTodayDn()) {
  return Object.entries(state.tahfidz.items).filter(([k, v]) => tfParse(k) && v.st === 'hafal' && v.due <= today).sort((a, b) => a[1].due - b[1].due);
}
function tfBaruList() {
  return Object.entries(state.tahfidz.items).filter(([k, v]) => tfParse(k) && v.st === 'baru').sort((a, b) => a[1].add - b[1].add);
}

async function renderTahfidzHome(seq) {
  document.title = "Tahfidz — Al-Qur'anku";
  app.innerHTML = `
    <header class="topbar">
      <a class="icon-btn" href="#/belajar" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1>Tahfidz</h1><p>Menghafal, rekam suara &amp; murajaah</p></div>
    </header>
    <main class="wrap tf-home"><div id="list"><div class="loading">Memuat…</div></div>${appFoot()}</main>`;
  window.scrollTo(0, 0);
  let L, list;
  try { [L, list] = await Promise.all([getLayout(layoutKind()), getJSON('/surat').catch(() => null)]); } catch (e) {
    if (seq === routeSeq) $('#list').innerHTML = errorBox('Data halaman belum bisa dimuat. Periksa koneksi internet.');
    return;
  }
  if (seq !== routeSeq) return;
  const plan = tfPlan(L);
  const { today, t } = plan;
  const lbl = (k) => tfLabel(tfParse(k), list);
  const due = tfDueList(today);
  const baru = tfBaruList();
  const all = Object.entries(state.tahfidz.items).filter(([k]) => tfParse(k)).sort((a, b) => (a[1].st === b[1].st ? a[1].due - b[1].due : a[1].st === 'baru' ? -1 : 1));
  const itSub = (v) => (v.st === 'baru'
    ? `Sedang dihafal · mulai ${tfDateStr(v.add, { day: 'numeric', month: 'short' })}`
    : `Murajaah ${tfRel(v.due, today)} · tingkat ${v.lv}/${TF_IV.length}${v.last ? ` · terakhir: ${TF_RATE[v.last.r].toLowerCase()}` : ''}`);

  let todayHTML = '';
  if (plan.cont) {
    todayHTML = `<p>Lanjutkan hafalan: <b>${esc(tfLabel(plan.cont, list))}</b></p>
      <a class="btn primary" href="#/tahfidz/${tfKeyOf(plan.cont)}">${icon('mic')} Lanjut menghafal</a>`;
  } else if (plan.next) {
    todayHTML = `<p>Hafalan baru hari ini: <b>${esc(tfLabel(plan.next, list))}</b>${plan.next.amt !== undefined && t.unit !== 'ayat' ? ` <small>(± ${tfFmt(plan.next.amt, t.unit)})</small>` : ''}</p>
      <a class="btn primary" href="#/tahfidz/${plan.next.k}">${icon('mic')} Mulai menghafal</a>`;
  } else if (t && plan.total && plan.doneN >= plan.total) todayHTML = '<p><b>Target sudah selesai dihafal. Masya Allah!</b> Pasang target berikutnya, dan jaga dengan murajaah.</p>';
  else if (t && plan.offToday) todayHTML = '<p>Hari ini libur hafalan baru. Murajaah tetap jalan.</p>';
  else if (t && plan.metToday) todayHTML = `<p><b>Jatah hari ini sudah terpenuhi</b> (${tfFmt(plan.todayU, t.unit)}). Masya Allah, barakallahu fik.</p>`;

  const tgHTML = t ? `
      <div class="tf-card">
        <div class="tf-card-h"><h2>Target: ${esc(tfScLabel(t.sc, list))}</h2><button type="button" class="btn sm" data-act="tf-target">Ubah</button></div>
        <div class="tf-prog" role="img" aria-label="${plan.pct}% sudah hafal"><div style="width:${plan.pct}%"></div></div>
        <p><b>${plan.doneN}</b> dari ${plan.total} ayat sudah hafal (${plan.pct}%)${plan.restU ? ` · sisa ± ${tfFmt(plan.restU, t.unit)}` : ''}</p>
        <p>Jatah ${tfFmt(t.per, t.unit)} per hari${t.off.length ? ` · libur ${t.off.map((d) => HARI[d]).join(', ')}` : ''} · ${t.ord === 'mundur' ? 'mulai dari surah terakhir' : 'urut dari awal'}</p>
        ${plan.est ? `<p>Perkiraan selesai: <b>${esc(tfDateStr(plan.est, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</b></p>` : ''}
      </div>` : `
      <div class="tf-card">
        <h2>Target hafalan</h2>
        <p>Pasang target (juz, surah, atau seluruh Al-Qur'an) dan jatah harian. Aplikasi menyarankan hafalan baru tiap hari dan memperkirakan tanggal selesai.</p>
        <button type="button" class="btn primary" data-act="tf-target">${icon('target')} Pasang target</button>
      </div>`;

  $('#list').classList.remove('list');
  $('#list').innerHTML = `
    <div class="tf-card tf-today">
      <h2>Hari ini · ${esc(tfDateStr(today))}</h2>
      ${todayHTML}
      <p class="tf-mj">${due.length ? `Murajaah: <b>${due.length} bagian</b> (daftar di bawah)` : 'Tidak ada murajaah hari ini.'}</p>
      <button type="button" class="btn" data-act="tf-new">${icon('plus')} Hafalan baru (pilih sendiri)</button>
    </div>
    ${due.length ? `<div class="list"><div class="list-label">Murajaah hari ini</div>${due.map(([k, v]) => lnRow(`href="#/tahfidz/${k}"`, 'repeat', esc(lbl(k)), esc(itSub(v)))).join('')}</div>` : ''}
    ${baru.length ? `<div class="list"><div class="list-label">Sedang dihafal</div>${baru.map(([k, v]) => lnRow(`href="#/tahfidz/${k}"`, 'mic', esc(lbl(k)), esc(itSub(v)))).join('')}</div>` : ''}
    ${tgHTML}
    ${all.length ? `<div class="list tf-all"><div class="list-label">Semua hafalan (${all.length})</div>${all.map(([k, v]) => `
      <div class="tf-it">${lnRow(`href="#/tahfidz/${k}"`, v.st === 'baru' ? 'mic' : 'check', esc(lbl(k)), esc(itSub(v)))}
        <button type="button" class="icon-btn" data-act="tf-del" data-k="${k}" aria-label="Hapus ${esc(lbl(k))} dari daftar" title="Hapus dari daftar">${icon('trash')}</button></div>`).join('')}</div>` : ''}
    <p class="hint tf-note">Teks mengikuti riwayat di Pengaturan (${RIWAYAH_SHORT[layoutKind()]}). Rekaman suara hanya disimpan di perangkat ini (rekaman terakhir tiap bagian) dan tidak ikut cadangan.</p>`;
}

/* ---- Lembar: hafalan baru & target ---- */
function tfDlg(label, html) {
  let dlg = $('#tf-dlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'tf-dlg';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }
  dlg.setAttribute('aria-label', label);
  dlg.innerHTML = `
    <form method="dialog" class="sheet gm-sheet tf-sheet">
      <div class="sheet-head"><h2>${esc(label)}</h2><button class="icon-btn" value="close" aria-label="Tutup">${icon('close')}</button></div>
      ${html}
    </form>`;
  if (!dlg.open) dlg.showModal();
  return dlg;
}
const tfSurahOpts = (sel, list) => Array.from({ length: 114 }, (_, i) => `<option value="${i + 1}"${sel === i + 1 ? ' selected' : ''}>${i + 1}. ${esc(tfName(i + 1, list))} (${SURAH_AYAT[i]} ayat)</option>`).join('');
function tfNewOpen() {
  const list = mem.get('/surat');
  const lr = state.lastRead;
  const s0 = lr ? lr.surah : 78;
  const p0 = lr && lr.page ? lr.page : 582;
  const dlg = tfDlg('Hafalan baru', `
      <p class="hint">Pilih bagian yang akan dihafal: satu halaman mushaf, atau surah &amp; rentang ayat.</p>
      <div class="seg tf-unit" role="group" aria-label="Satuan">
        <button type="button" class="active" data-act="tf-unit" data-v="h" aria-pressed="true">Halaman</button>
        <button type="button" data-act="tf-unit" data-v="s" aria-pressed="false">Surah &amp; ayat</button>
      </div>
      <div class="tf-f" data-u="h"><label>Halaman <input id="tf-p" type="number" min="1" max="604" value="${p0}" inputmode="numeric"></label></div>
      <div class="tf-f" data-u="s" hidden>
        <label>Surah <select id="tf-s">${tfSurahOpts(s0, list)}</select></label>
        <div class="tf-ab"><label>Ayat <input id="tf-a1" type="number" min="1" value="1" inputmode="numeric"></label>
          <label>sampai <input id="tf-a2" type="number" min="1" value="${Math.min(5, SURAH_AYAT[s0 - 1])}" inputmode="numeric"></label></div>
      </div>
      <button type="button" class="btn primary gm-go" data-act="tf-go">${icon('mic')} Mulai menghafal</button>`);
  const fix = () => {
    const n = SURAH_AYAT[+$('#tf-s', dlg).value - 1];
    ['#tf-a1', '#tf-a2'].forEach((q) => { const el = $(q, dlg); el.max = n; });
  };
  $('#tf-s', dlg).addEventListener('change', () => { fix(); $('#tf-a1', dlg).value = 1; $('#tf-a2', dlg).value = Math.min(5, $('#tf-a2', dlg).max); });
  fix();
}
function tfGo() {
  const dlg = $('#tf-dlg');
  if (!dlg) return;
  const uSel = $('[data-act="tf-unit"].active', dlg);
  let u;
  if (!uSel || uSel.dataset.v === 'h') {
    const p = parseInt($('#tf-p', dlg).value, 10);
    if (!(p >= 1 && p <= 604)) { toast('Nomor halaman 1–604'); return; }
    u = { p };
  } else {
    const s = +$('#tf-s', dlg).value;
    const n = SURAH_AYAT[s - 1];
    let a1 = parseInt($('#tf-a1', dlg).value, 10);
    let a2 = parseInt($('#tf-a2', dlg).value, 10);
    if (!(a1 >= 1 && a1 <= n) || !(a2 >= 1 && a2 <= n)) { toast(`Nomor ayat 1–${n}`); return; }
    if (a1 > a2) [a1, a2] = [a2, a1];
    u = { s, a1, a2 };
  }
  dlg.close();
  location.hash = `#/tahfidz/${tfKeyOf(u)}`;
}
function tfTargetOpen() {
  const list = mem.get('/surat');
  const t = state.tahfidz.target || { sc: 'j30', ord: 'mundur', per: 5, unit: 'baris', off: [] };
  const seg = (act, vals, cur) => `<div class="seg" role="group">${vals.map(([v, l]) => `<button type="button" class="${v === cur ? 'active' : ''}" data-act="${act}" data-v="${v}" aria-pressed="${v === cur}">${esc(l)}</button>`).join('')}</div>`;
  tfDlg('Target hafalan', `
      <p class="gm-lbl">Yang ingin dihafal</p>
      <select id="tf-sc" class="tf-sel" aria-label="Cakupan target">
        <optgroup label="Juz">${Array.from({ length: 30 }, (_, i) => `<option value="j${i + 1}"${t.sc === `j${i + 1}` ? ' selected' : ''}>Juz ${i + 1}</option>`).join('')}</optgroup>
        <optgroup label="Surah">${Array.from({ length: 114 }, (_, i) => `<option value="s${i + 1}"${t.sc === `s${i + 1}` ? ' selected' : ''}>${i + 1}. ${esc(tfName(i + 1, list))}</option>`).join('')}</optgroup>
        <option value="all"${t.sc === 'all' ? ' selected' : ''}>Seluruh Al-Qur'an</option>
      </select>
      <p class="gm-lbl">Urutan surah</p>
      ${seg('tf-ord', [['maju', 'Dari awal'], ['mundur', 'Dari surah terakhir']], t.ord)}
      <p class="hint">"Dari surah terakhir": mis. juz 30 dimulai dari An-Nas, lalu Al-Falaq, dst. Ayat di dalam surah tetap urut.</p>
      <p class="gm-lbl">Jatah hafalan baru per hari</p>
      <div class="tf-per"><input id="tf-per" type="number" min="0.5" max="999" step="0.5" value="${t.per}" inputmode="decimal" aria-label="Jumlah per hari">
        ${seg('tf-tunit', Object.entries(TF_UNITS), t.unit)}</div>
      <p class="gm-lbl">Hari libur hafalan baru</p>
      <div class="tq-mat" role="group" aria-label="Hari libur">${HARI.map((d, i) => `<button type="button" class="chip${t.off.includes(i) ? ' on' : ''}" data-act="tf-off" data-d="${i}" aria-pressed="${t.off.includes(i)}" title="${d}">${TF_HARI[i]}</button>`).join('')}</div>
      <p class="hint">Di hari libur tidak ada hafalan baru; murajaah tetap dijadwalkan.</p>
      <button type="button" class="btn primary gm-go" data-act="tf-tsave">${icon('check')} Simpan target</button>
      ${state.tahfidz.target ? '<button type="button" class="btn tf-tdel" data-act="tf-tdel">Hapus target</button>' : ''}`);
}
function tfTargetSave() {
  const dlg = $('#tf-dlg');
  if (!dlg) return;
  const sc = $('#tf-sc', dlg).value;
  const unit = ($('[data-act="tf-tunit"].active', dlg) || {}).dataset;
  const ord = ($('[data-act="tf-ord"].active', dlg) || {}).dataset;
  const off = $$('[data-act="tf-off"].on', dlg).map((b) => +b.dataset.d);
  const t = cleanTahfidz({ target: { sc, unit: unit && unit.v, ord: ord && ord.v, per: parseFloat($('#tf-per', dlg).value), off } }).target;
  if (!t) { toast('Isi jatah per hari dengan angka lebih dari 0'); return; }
  if (off.length === 7) { toast('Sisakan minimal satu hari untuk hafalan baru'); return; }
  state.tahfidz.target = t;
  saveState();
  dlg.close();
  route();
}

// Beranda: pengingat murajaah & hafalan yang sedang berjalan.
function tfHomeCardHTML() {
  const today = rkTodayDn();
  const due = tfDueList(today);
  const baru = tfBaruList();
  if (!due.length && !baru.length && !state.tahfidz.target) return '';
  const parts = [];
  if (due.length) parts.push(`<span><b>Murajaah:</b> ${due.length} bagian hari ini</span>`);
  if (baru.length) parts.push(`<span><b>Sedang dihafal:</b> ${esc(baru.slice(0, 2).map(([k]) => tfLabel(tfParse(k))).join(' · '))}${baru.length > 2 ? ` +${baru.length - 2}` : ''}</span>`);
  if (!parts.length) {
    const t = state.tahfidz.target;
    const doneToday = Object.values(state.tahfidz.items).some((v) => v.done === today);
    parts.push(`<span><b>Tahfidz:</b> ${tfIsOff(today, t) ? 'hari ini libur hafalan baru' : doneToday ? 'hafalan baru hari ini sudah ada' : 'saatnya hafalan baru hari ini'}</span>`);
  }
  return `<a class="pz-card tf-hcard" href="#/belajar/tahfidz">${icon('mic')}<span>${parts.join('')}</span>${icon('chev-right')}</a>`;
}

// Cadangan
function cleanTahfidz(t) {
  const out = { items: {}, target: null, pref: { m: 'lv', lv: 0, pct: 30 } };
  if (!t || typeof t !== 'object') return out;
  const int = (x, lo, hi, d) => (Number.isInteger(x) && x >= lo && x <= hi ? x : d);
  const DN0 = 10000, DN1 = 200000; // rentang nomor hari yang wajar (1997–2517)
  for (const [k, v] of Object.entries(t.items && typeof t.items === 'object' ? t.items : {})) {
    if (!tfParse(k) || !v || typeof v !== 'object') continue;
    const add = int(v.add, DN0, DN1, 0);
    if (!add) continue;
    const last = v.last && typeof v.last === 'object' && int(v.last.dn, DN0, DN1, 0) && TF_RATE[v.last.r] ? { dn: v.last.dn, r: v.last.r } : null;
    out.items[k] = {
      add, st: v.st === 'hafal' ? 'hafal' : 'baru', lv: int(v.lv, 0, TF_IV.length, 0), due: int(v.due, DN0, DN1, add),
      n: int(v.n, 0, 1e6, 0), last, done: int(v.done, 0, DN1, 0),
      err: Array.isArray(v.err) ? v.err.filter((x) => typeof x === 'string' && /^\d{1,3}:\d{1,3}:\d{1,3}$/.test(x)).slice(0, 300) : [],
    };
  }
  const g = t.target;
  if (g && typeof g === 'object' && TF_SC_RE.test(g.sc) && TF_UNITS[g.unit] && Number.isFinite(g.per) && g.per > 0 && g.per <= 999) {
    const off = Array.isArray(g.off) ? [...new Set(g.off.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [];
    out.target = {
      sc: g.sc, ord: g.ord === 'mundur' ? 'mundur' : 'maju', unit: g.unit,
      per: g.unit === 'hal' ? Math.max(0.5, Math.round(g.per * 2) / 2) : Math.max(1, Math.round(g.per)),
      off: off.length === 7 ? [] : off,
    };
  }
  const p = t.pref && typeof t.pref === 'object' ? t.pref : {};
  out.pref = { m: p.m === 'pct' ? 'pct' : 'lv', lv: int(p.lv, 0, 3, 0), pct: Number.isInteger(p.pct) && p.pct >= 0 && p.pct <= 100 && p.pct % 10 === 0 ? p.pct : 30 };
  return out;
}
// Impor: per bagian diambil yang terakhir dinilai; target dari cadangan dipakai bila di sini belum ada.
function tfMerge(t) {
  const c = cleanTahfidz(t);
  const ld = (x) => (x.last ? x.last.dn : x.add);
  let n = 0;
  for (const [k, v] of Object.entries(c.items)) {
    const m = state.tahfidz.items[k];
    if (!m || ld(v) > ld(m) || (ld(v) === ld(m) && v.n > m.n)) { state.tahfidz.items[k] = v; n++; }
  }
  if (!state.tahfidz.target && c.target) state.tahfidz.target = c.target;
  return n;
}

/* ---------------- Jadwal shalat & kalender Islam ----------------
   Hisab di perangkat (falak.js), tanpa internet. Lokasi hanya disimpan di perangkat. */
const HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI_S = ['Ahad', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BLN3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WS_LABEL = { imsak: 'Imsak', subuh: 'Subuh', terbit: 'Terbit', dhuha: 'Dhuha', dzuhur: 'Dzuhur', ashar: 'Ashar', maghrib: 'Maghrib', isya: 'Isya' };
const WS_EVENTS = ['subuh', 'terbit', 'dzuhur', 'ashar', 'maghrib', 'isya']; // untuk "berikutnya"
const WS_WAJIB = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];
// Catatan bulan (yang ada tuntunannya).
const HJ_NOTE = {
  1: 'Bulan haram (QS. At-Taubah: 36). Puasa paling utama sesudah Ramadhan adalah puasa di bulan Allah, Muharram (HR. Muslim).',
  7: 'Bulan haram (QS. At-Taubah: 36).',
  8: "Nabi ﷺ paling banyak berpuasa sunnah di bulan Sya'ban (HR. Bukhari & Muslim).",
  9: 'Bulan puasa wajib.',
  10: 'Puasa enam hari di bulan Syawal, boleh berurutan atau terpisah (HR. Muslim).',
  11: 'Bulan haram (QS. At-Taubah: 36).',
  12: 'Bulan haram (QS. At-Taubah: 36). Sepuluh hari pertama Dzulhijjah adalah hari-hari paling utama untuk beramal shalih (HR. Bukhari).',
};
const hasFalak = () => typeof Falak !== 'undefined';
const tzName = (tz) => ({ 7: 'WIB', 8: 'WITA', 9: 'WIT' }[tz] || `UTC${tz >= 0 ? '+' : ''}${tz}`);
const pad2 = (n) => String(n).padStart(2, '0');
const hhmm = (min) => (min === null || min === undefined ? '–' : `${pad2(Math.floor(min / 60) % 24)}:${pad2(Math.floor(min) % 60)}`);
const gregStr = (y, m, d, short) => {
  const w = HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return short ? `${w}, ${d} ${BLN3[m - 1]} ${y}` : `${w}, ${d} ${BLN[m - 1]} ${y}`;
};
const hijriStr = (h) => `${h.d} ${Falak.BULAN[h.m - 1]} ${h.y} H`;
const hjAdj = (hy, hm) => state.settings.hjAdj[`${hy}-${hm}`] || 0;
const wsTz = () => (state.settings.lokasi ? state.settings.lokasi.tz : -new Date().getTimezoneOffset() / 60);

function okLokasi(l) {
  return !!l && typeof l === 'object' && typeof l.nama === 'string' && Number.isFinite(l.lat) && Number.isFinite(l.lon)
    && Math.abs(l.lat) <= 90 && Math.abs(l.lon) <= 180 && Number.isFinite(l.tz) && l.tz >= -12 && l.tz <= 14
    && (l.elev === undefined || (Number.isFinite(l.elev) && l.elev >= 0 && l.elev <= 5000));
}
function cleanAdj(a) {
  const out = {};
  if (a && typeof a === 'object') for (const [k, v] of Object.entries(a)) if (/^\d{4}-(?:[1-9]|1[0-2])$/.test(k) && (v === 1 || v === -1)) out[k] = v;
  return out;
}

// Waktu sekarang di zona lokasi: tanggal & menit sejak tengah malam.
function wsNow() {
  const t = Date.now() + wsTz() * 3600e3;
  const d = new Date(t);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), min: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60, sec: d.getUTCSeconds(), dn: Falak.dayNum(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()) };
}
const wsJCache = new Map();
// Jadwal shalat satu tanggal (Masehi) di lokasi terpilih, atau null tanpa lokasi.
function wsJadwal(dn) {
  const L = state.settings.lokasi;
  if (!L || !hasFalak()) return null;
  const [y, m, d] = Falak.ymdOfDayNum(dn);
  const met = state.settings.wsMetode;
  const ram = met === 'uqura' && Falak.hijri(y, m, d, hjAdj).m === 9;
  const key = `${dn}|${L.lat}|${L.lon}|${L.tz}|${L.elev}|${L.tw}|${met}|${ram}`;
  if (!wsJCache.has(key)) {
    if (wsJCache.size > 400) wsJCache.clear();
    wsJCache.set(key, Falak.jadwal(y, m, d, L.lat, L.lon, L.tz, met, { ramadhan: ram, elev: L.elev, tw: !!L.tw }));
  }
  return wsJCache.get(key);
}
// Keadaan saat ini: tanggal, Hijriah (berganti saat Maghrib), waktu shalat sekarang & berikutnya.
function wsInfo() {
  const n = wsNow();
  const j = wsJadwal(n.dn);
  let h = Falak.hijri(n.y, n.m, n.d, hjAdj);
  let malam = false;
  if (j && j.maghrib !== null && n.min >= j.maghrib) {
    h = Falak.hijri(...Falak.ymdOfDayNum(n.dn + 1), hjAdj);
    malam = true;
  }
  let cur = null, next = null;
  if (j) {
    for (const k of WS_EVENTS) {
      if (j[k] === null) continue;
      if (n.min >= j[k]) cur = k;
      else if (!next) next = { k, at: j[k], dn: n.dn };
    }
    if (cur === 'terbit') cur = null; // antara terbit dan Dzuhur: bukan waktu shalat wajib
    if (!next) { const j2 = wsJadwal(n.dn + 1); if (j2 && j2.subuh !== null) next = { k: 'subuh', at: j2.subuh + 1440, dn: n.dn + 1 }; }
    if (!cur && n.min < (j.subuh ?? 0)) cur = 'isya'; // lewat tengah malam: masih waktu Isya
  }
  const left = next ? Math.max(0, Math.round((next.at - n.min) * 60)) : 0; // detik
  return { n, j, h, malam, cur, next, left };
}
// Waktu shalat yang sedang berlangsung berakhir saat waktu berikutnya masuk (Subuh sampai terbit,
// Maghrib sampai Isya, Isya sampai Subuh). 15 menit terakhir: "tinggal N menit" sebagai peringatan.
const WS_WARN = 15 * 60;
function wsUntil(I) {
  if (!I.cur || !I.next) return null;
  if (I.left <= WS_WARN) {
    const m = Math.floor(I.left / 60);
    return { txt: m < 1 ? 'segera berakhir' : `tinggal ${m} menit`, warn: true };
  }
  return { txt: `sampai ${hhmm(I.next.at % 1440)}`, warn: false };
}
const leftStr = (s, long) => {
  const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
  if (long) return `${pad2(hh)}:${pad2(mm)}:${pad2(ss)}`;
  if (hh) return `${hh} jam ${mm} menit lagi`;
  return mm ? `${mm} menit lagi` : 'kurang dari 1 menit';
};

/* Beranda: jam & shalat berikutnya, jadwal hari ini (tersusun ke bawah), waktu lainnya, kalender bulanan */
const WS_AR = {
  imsak: 'الإمساك', subuh: 'الفجر', terbit: 'الشروق', dhuha: 'الضحى', dzuhur: 'الظهر', ashar: 'العصر',
  maghrib: 'المغرب', isya: 'العشاء', tengah: 'منتصف الليل', sepertiga: 'الثلث الأخير من الليل',
};
const WS_IC = {
  imsak: 'ws-fajr', subuh: 'ws-fajr', terbit: 'sunrise', dhuha: 'sun', dzuhur: 'sun', ashar: 'ws-asr',
  maghrib: 'sunset', isya: 'moon', tengah: 'moon', sepertiga: 'ws-night',
};
const HS_LABEL = { ...WS_LABEL, tengah: 'Tengah malam', sepertiga: 'Sepertiga malam terakhir' };
// Malam yang sedang berjalan/akan datang: dari Maghrib sampai Subuh berikutnya (menit lokal 0–1439).
function wsMalam(I) {
  const { n, j } = I;
  if (!j || j.subuh === null) return null;
  let a, b;
  if (n.min < j.subuh) {
    const p = wsJadwal(n.dn - 1);
    if (!p || p.maghrib === null) return null;
    a = p.maghrib - 1440; b = j.subuh;
  } else {
    const q = wsJadwal(n.dn + 1);
    if (j.maghrib === null || !q || q.subuh === null) return null;
    a = j.maghrib; b = q.subuh + 1440;
  }
  const len = b - a;
  const norm = (x) => ((x % 1440) + 1440) % 1440;
  return { tengah: norm(Math.floor(a + len / 2)), sepertiga: norm(Math.ceil(a + (len * 2) / 3)) };
}
function wsHomeHTML() {
  const I = wsInfo();
  const L = state.settings.lokasi;
  const { n, h } = I;
  const nx = I.next;
  const hero = `
    <section class="hs-hero" aria-label="Waktu sekarang">
      <div class="hs-top">
        <button type="button" class="hs-loc" data-act="ws-loc" aria-label="${L ? `Lokasi: ${esc(L.nama)}. Ganti lokasi` : 'Atur lokasi jadwal shalat'}">${icon('pin')}<span>${L ? esc(L.nama) : 'Lokasi belum diatur'}</span></button>
        <a class="hs-more" href="#/waktu" aria-label="Jadwal sebulan &amp; kalender Hijriah" title="Jadwal sebulan &amp; kalender Hijriah">${icon('calendar')}</a>
      </div>
      <div class="hs-now">
        <div class="hs-now-t"><b class="hs-clock" id="ws-clock">${hhmm(n.min)}<small>:${pad2(n.sec)}</small></b>
          <p>${gregStr(n.y, n.m, n.d)} · ${tzName(wsTz())}</p></div>
        <div class="hs-hj" title="${hijriStr(h)}"><b>${h.d}</b><span>${Falak.BULAN[h.m - 1]}<br>${h.y} H</span></div>
      </div>
      ${I.malam ? '<p class="hs-mlm">Tanggal Hijriah sudah berganti sejak Maghrib.</p>' : ''}
      ${L && nx ? `
      <div class="hs-next">
        <span class="hs-ic">${icon(WS_IC[nx.k])}</span>
        <span class="hs-nl"><small>${nx.k === 'terbit' ? 'Berikutnya' : 'Shalat berikutnya'}${nx.dn !== n.dn ? ' (besok)' : ''}</small><b>${HS_LABEL[nx.k]}</b></span>
        <span class="hs-nt"><b>${hhmm(nx.at % 1440)}</b><small>${icon('timer')}<span id="ws-left">${leftStr(I.left)}</span></small></span>
      </div>` : ''}
      ${L ? '' : `<button type="button" class="btn hs-set" data-act="ws-loc">${icon('pin')} Atur lokasi untuk jadwal shalat</button>`}
    </section>`;
  if (!L || !I.j) return hero;
  const todayH = Falak.hijri(n.y, n.m, n.d, hjAdj);
  const nxToday = nx && nx.dn === n.dn ? nx.k : null;
  const un = wsUntil(I);
  // Waktu yang sedang berlangsung: jam mulainya + "sampai jam berakhirnya" (bukan jam saat ini).
  const row = (k, t, minor) => `
        <div class="hs-it${minor ? ' minor' : ''}${k === I.cur ? ' cur' : ''}${k === nxToday ? ' nx' : ''}">
          <span class="hs-ic">${icon(WS_IC[k])}</span>
          <span class="hs-nm"><b>${HS_LABEL[k]}</b><small lang="ar" dir="rtl">${WS_AR[k]}</small>${k === I.cur ? '<em class="cur-nm">berlangsung</em>' : ''}</span>
          ${k === I.cur ? '<em class="cur-row">berlangsung</em>' : k === nxToday ? '<em class="nx">berikutnya</em>' : ''}
          ${k === I.cur && un
    ? `<span class="hs-tw"><b class="hs-t">${hhmm(t)}</b><small id="ws-until" class="hs-until${un.warn ? ' warn' : ''}">${un.txt}</small></span>`
    : `<b class="hs-t">${hhmm(t)}</b>`}
        </div>`;
  const wajib = (todayH && todayH.m === 9 ? ['imsak'] : []).concat(WS_WAJIB);
  const ml = wsMalam(I);
  const lain = [['terbit', I.j.terbit], ['dhuha', I.j.dhuha]];
  if (ml) lain.push(['tengah', ml.tengah], ['sepertiga', ml.sepertiga]);
  return `${hero}
    <section class="hs-sec" aria-label="Jadwal shalat hari ini">
      <h2 class="bl-h hs-h">Jadwal hari ini<span>${esc(Falak.METODE[state.settings.wsMetode].label)}</span></h2>
      <div class="hs-list">${wajib.map((k) => row(k, I.j[k], k === 'imsak')).join('')}
      </div>
    </section>
    <section class="hs-sec" aria-label="Waktu lainnya">
      <h2 class="bl-h hs-h">Waktu lainnya</h2>
      <div class="hs-list">${lain.map(([k, t]) => row(k, t, true)).join('')}
      </div>
      ${ml ? '<p class="hint hs-note">Tengah malam &amp; sepertiga malam terakhir dihitung dari Maghrib sampai Subuh.</p>' : ''}
    </section>`;
}

// Kalender bulanan mulai Senin. Mode Masehi: tanggal Masehi besar + Hijriah kecil; mode Hijriah (v60):
// satu bulan Hijriah dengan tanggal Hijriah besar + Masehi kecil. Pilihan disimpan di settings.hcKal.
const HBLN3 = ['Muh', 'Saf', 'Rab I', 'Rab II', 'Jum I', 'Jum II', 'Raj', "Sya", 'Ram', 'Syaw', "Dzq", 'Dzh'];
const HC_WD = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Ahad'];
const HC_EVENTS = [[9, 1, 'Awal Ramadhan'], [10, 1, 'Idul Fitri'], [12, 9, 'Puasa Arafah'], [12, 10, 'Idul Adha'], [1, 1, 'Tahun Baru Hijriah'], [1, 10, 'Puasa Asyura']];
let hcCal = null; // { y, m } bulan Masehi yang tampil di beranda (mode Masehi)
let hcHj = null; // { hy, hm } bulan Hijriah yang tampil di beranda (mode Hijriah)
const hcHijriMode = () => state.settings.hcKal === 'hijriah';
let hcSel = null; // dayNum tanggal terpilih
function hcEvents(I) {
  const t = Falak.hijri(I.n.y, I.n.m, I.n.d, hjAdj);
  if (!t) return [];
  const out = [];
  for (const [hm, hd, nama] of HC_EVENTS) {
    for (const hy of [t.y, t.y + 1]) {
      const info = Falak.monthInfo(hy, hm, hjAdj);
      const dn = info.start + hd - 1;
      if (dn >= I.n.dn) { out.push({ dn, hy, hm, hd, nama }); break; }
    }
  }
  return out.sort((a, b) => a.dn - b.dn);
}
function hcCalHTML() {
  const I = wsInfo();
  const today = I.n.dn;
  const hij = hcHijriMode();
  // Bulan yang tampil: dn1 = hari pertama, days = jumlah hari.
  let dn1, days;
  if (hij) {
    if (!hcHj) { const t = Falak.hijri(I.n.y, I.n.m, I.n.d, hjAdj); hcHj = { hy: t.y, hm: t.m }; }
    const info = Falak.monthInfo(hcHj.hy, hcHj.hm, hjAdj);
    dn1 = info.start; days = info.len;
  } else {
    if (!hcCal) hcCal = { y: I.n.y, m: I.n.m };
    days = new Date(Date.UTC(hcCal.y, hcCal.m, 0)).getUTCDate();
    dn1 = Falak.dayNum(hcCal.y, hcCal.m, 1);
  }
  const inMonth = (dn) => dn >= dn1 && dn < dn1 + days;
  if (hcSel === null || !inMonth(hcSel)) hcSel = inMonth(today) ? today : dn1;
  const [fy, fm, fd] = Falak.ymdOfDayNum(dn1);
  const [ly, lm, ld] = Falak.ymdOfDayNum(dn1 + days - 1);
  const dow1 = new Date(Date.UTC(fy, fm - 1, fd)).getUTCDay(); // 0 = Ahad
  const lead = (dow1 + 6) % 7; // 0 = Senin
  let h = Falak.hijri(fy, fm, fd, hjAdj);
  const hs = [];
  let cells = '<span class="hc-d empty" aria-hidden="true"></span>'.repeat(lead);
  for (let i = 0; i < days; i++) {
    const dn = dn1 + i;
    const [gy, gm, gd] = Falak.ymdOfDayNum(dn);
    if (dn >= h.start + h.len) h = Falak.hijri(gy, gm, gd, hjAdj);
    const hd = dn - h.start + 1;
    if (!hs.length || hs[hs.length - 1].m !== h.m) hs.push({ y: h.y, m: h.m });
    const dow = (dow1 + i) % 7;
    const kinds = [...new Set(hjTags({ m: h.m, d: hd }, dow).map((x) => x[0]))];
    const hLbl = `${hd} ${Falak.BULAN[h.m - 1]} ${h.y} H`;
    // Angka besar = kalender yang dipilih; angka kecil = kalender satunya (nama bulan di hari pertamanya).
    const big = hij ? hd : gd;
    const small = hij ? (gd === 1 || i === 0 ? `${gd} ${BLN3[gm - 1]}` : gd) : (hd === 1 || i === 0 ? `${hd} ${HBLN3[h.m - 1]}` : hd);
    cells += `<button type="button" class="hc-d${dn === today ? ' today' : ''}${dn === hcSel ? ' sel' : ''}${dow === 5 ? ' jum' : ''}" data-act="hc-day" data-dn="${dn}" aria-pressed="${dn === hcSel}" aria-label="${hij ? `${hLbl}, ${gregStr(gy, gm, gd)}` : `${gregStr(gy, gm, gd)}, ${hLbl}`}${dn === today ? ' (hari ini)' : ''}">
        <b>${big}</b><small>${small}</small>${kinds.length ? `<i>${kinds.map((k) => `<em class="dot-${k}"></em>`).join('')}</i>` : ''}</button>`;
  }
  const title = hij ? `${Falak.BULAN[hcHj.hm - 1]} ${hcHj.hy} H` : `${BLN[hcCal.m - 1]} ${hcCal.y}`;
  const sub = hij
    ? `${fd} ${BLN3[fm - 1]}${fy !== ly ? ` ${fy}` : ''} – ${ld} ${BLN3[lm - 1]} ${ly}`
    : hs.length > 1 && hs[0].y !== hs[hs.length - 1].y
      ? hs.map((x) => `${Falak.BULAN[x.m - 1]} ${x.y}`).join(' – ') + ' H'
      : `${hs.map((x) => Falak.BULAN[x.m - 1]).join(' – ')} ${hs[hs.length - 1].y} H`;
  // Rincian tanggal terpilih
  const [sy, sm, sd] = Falak.ymdOfDayNum(hcSel);
  const sh = Falak.hijri(sy, sm, sd, hjAdj);
  const stags = hjTags(sh, new Date(Date.UTC(sy, sm - 1, sd)).getUTCDay());
  const sj = wsJadwal(hcSel);
  const df = hcSel - today;
  const rel = df === 0 ? 'Hari ini' : df === 1 ? 'Besok' : df === -1 ? 'Kemarin' : df > 0 ? `${df} hari lagi` : `${-df} hari yang lalu`;
  const ev = hcEvents(I);
  const evRel = (dd) => (dd === 0 ? 'Hari ini' : dd === 1 ? 'Besok' : `${dd} hari lagi`);
  const modeBtn = (k, l) => `<button type="button" class="${(k === 'hijriah') === hij ? 'active' : ''}" data-act="hc-mode" data-v="${k}" aria-pressed="${(k === 'hijriah') === hij}">${l}</button>`;
  return `
    <div class="hc-card">
      <div class="hc-top"><div class="seg hc-mode" role="group" aria-label="Jenis kalender">${modeBtn('masehi', 'Masehi')}${modeBtn('hijriah', 'Hijriah')}</div></div>
      <div class="hc-head">
        <button type="button" class="icon-btn" data-act="hc-prev" aria-label="Bulan sebelumnya">${icon('chev-left')}</button>
        <div><h3>${title}</h3><p>${sub}</p></div>
        ${inMonth(today) ? '' : '<button type="button" class="hc-today" data-act="hc-today">Hari ini</button>'}
        <button type="button" class="icon-btn" data-act="hc-next" aria-label="Bulan berikutnya">${icon('chev-right')}</button>
      </div>
      <div class="hc-grid">${HC_WD.map((w, i) => `<span class="hc-wd${i === 4 ? ' jum' : ''}">${w}</span>`).join('')}${cells}</div>
      <div class="ws-legend hc-legend"><span><em class="dot-sunnah"></em>Puasa sunnah</span><span><em class="dot-wajib"></em>Ramadhan</span><span><em class="dot-raya"></em>Hari raya</span><span><em class="dot-larang"></em>Dilarang puasa</span></div>
      <div class="hc-sel">
        <span class="hc-badge"><b>${sh.d}</b><small>${HBLN3[sh.m - 1]}</small></span>
        <div class="hc-sel-t"><small>${rel}</small><b>${sh.d} ${Falak.BULAN[sh.m - 1]} ${sh.y} H</b><span>${gregStr(sy, sm, sd)}</span></div>
      </div>
      ${stags.length ? `<ul class="hc-tags">${stags.map(([k, t]) => `<li class="tg-${k}"><em class="dot-${k}"></em>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${sj && df !== 0 ? `<div class="hc-times">${WS_WAJIB.map((k) => `<span><small>${WS_LABEL[k]}</small><b>${hhmm(sj[k])}</b></span>`).join('')}</div>` : ''}
      <p class="hint hc-hint">Tanggal Hijriah berganti saat Maghrib pada malam sebelumnya.</p>
      <a class="hc-link" href="#/waktu">${icon('calendar')}<span>Kalender Hijriah, jadwal sebulan &amp; koreksi tanggal</span>${icon('chev-right')}</a>
    </div>
    ${ev.length ? `
    <h2 class="bl-h">Hari penting mendatang</h2>
    <div class="hc-ev">${ev.map((e) => { const [gy, gm, gd] = Falak.ymdOfDayNum(e.dn); return `
      <button type="button" class="hc-e" data-act="hc-go" data-dn="${e.dn}" aria-label="${esc(e.nama)}, ${e.hd} ${Falak.BULAN[e.hm - 1]} ${e.hy} H, ${gregStr(gy, gm, gd)}, ${evRel(e.dn - today)}">
        <span class="hc-badge sm"><b>${e.hd}</b><small>${HBLN3[e.hm - 1]}</small></span>
        <span class="hc-et"><b>${esc(e.nama)}</b><small>${gregStr(gy, gm, gd)}</small></span>
        <em>${evRel(e.dn - today)}</em>
      </button>`; }).join('')}
    </div>` : ''}`;
}
// Bulan (Masehi & Hijriah) yang memuat tanggal dn — dipakai saat ganti jenis kalender / membuka hari penting.
function hcShow(dn) {
  const [gy, gm, gd] = Falak.ymdOfDayNum(dn);
  const hh = Falak.hijri(gy, gm, gd, hjAdj);
  hcCal = { y: gy, m: gm };
  hcHj = { hy: hh.y, hm: hh.m };
  hcSel = dn;
}
function hcDraw() {
  const c = $('#hc-cal');
  if (!c) return;
  const a = document.activeElement;
  const act = a && c.contains(a) ? a.dataset.act : null;
  c.innerHTML = hcCalHTML();
  const f = act === 'hc-day' ? $('.hc-d.sel', c) : act === 'hc-today' ? $('.hc-d.today', c) : act === 'hc-mode' ? $('.hc-mode .active', c)
    : act ? $(`[data-act="${act}"]`, c) : null;
  if (f) f.focus();
}
function hcMove(delta) {
  if (hcHijriMode()) {
    let { hy, hm } = hcHj;
    hm += delta;
    if (hm < 1) { hm = 12; hy--; } else if (hm > 12) { hm = 1; hy++; }
    hcHj = { hy, hm };
  } else {
    let { y, m } = hcCal;
    m += delta;
    if (m < 1) { m = 12; y--; } else if (m > 12) { m = 1; y++; }
    hcCal = { y, m };
  }
  hcSel = null;
  hcDraw();
}

/* ---------------- Arah kiblat & masjid terdekat di beranda (v63) ----------------
   Arah kiblat = sudut busur lingkaran besar dari lokasi (settings.lokasi) ke Ka'bah, dihitung dari utara
   sejati searah jarum jam. Bila perangkat punya sensor kompas, mawar kompas ikut berputar mengikuti arah HP
   (iPhone/iPad: webkitCompassHeading, perlu izin lewat ketukan; Android: deviceorientationabsolute).
   Masjid terdekat: data OpenStreetMap lewat Overpass API (cadangan: Photon) + peta vektor MapLibre/OpenFreeMap
   yang bisa berputar mengikuti kompas (v73). Peta baru dimuat sesudah pengguna menekan "Tampilkan peta"
   (settings.mjOn), karena perkiraan wilayah pengguna dikirim ke layanan luar. */
const KAABAH = { lat: 21.4225, lon: 39.8262 };
const qbRad = Math.PI / 180;
function qbBearing(lat, lon, lat2 = KAABAH.lat, lon2 = KAABAH.lon) {
  const p1 = lat * qbRad, p2 = lat2 * qbRad, dl = (lon2 - lon) * qbRad;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) / qbRad + 360) % 360;
}
// Jarak busur lingkaran besar (km).
function qbDist(lat, lon, lat2, lon2) {
  const p1 = lat * qbRad, p2 = lat2 * qbRad, dp = p2 - p1, dl = (lon2 - lon) * qbRad;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
const QB_ARAH = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];
const qbArah = (deg) => QB_ARAH[Math.round(deg / 45) % 8];
const qbNum = (n, d = 0) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

/* Deklinasi magnet (v69): World Magnetic Model 2025 (NOAA/NCEI & BGS), berlaku 2025.0–2030.0.
   Koefisien resmi WMM.COF (WMM-2025, 13 Nov 2024): g, h (nT) dan perubahan per tahun, n = 1..12, m = 0..n.
   Hasil hitung dicocokkan dengan WMM2025_TestValues.txt. Sesudah 2030 tabel ini perlu diganti (WMM2030). */
const WMM_EPOCH = 2025;
const WMM_COF = [-29351.8,0,12,0,-1410.8,4545.4,9.7,-21.5,-2556.6,0,-11.6,0,2951.1,-3133.6,-5.2,-27.7,1649.3,-815.1,-8,-12.1,1361,0,-1.3,0,-2404.1,-56.6,-4.2,4,1243.8,237.5,0.4,-0.3,453.6,-549.5,-15.6,-4.1,895,0,-1.6,0,799.5,278.6,-2.4,-1.1,55.7,-133.9,-6,4.1,-281.1,212,5.6,1.6,12.1,-375.6,-7,-4.4,-233.2,0,0.6,0,368.9,45.4,1.4,-0.5,187.2,220.2,0,2.2,-138.7,-122.9,0.6,0.4,-142,43,2.2,1.7,20.9,106.1,0.9,1.9,64.4,0,-0.2,0,63.8,-18.4,-0.4,0.3,76.9,16.8,0.9,-1.6,-115.7,48.8,1.2,-0.4,-40.9,-59.8,-0.9,0.9,14.9,10.9,0.3,0.7,-60.7,72.7,0.9,0.9,79.5,0,0,0,-77,-48.9,-0.1,0.6,-8.8,-14.4,-0.1,0.5,59.3,-1,0.5,-0.8,15.8,23.4,-0.1,0,2.5,-7.4,-0.8,-1,-11.1,-25.1,-0.8,0.6,14.2,-2.3,0.8,-0.2,23.2,0,-0.1,0,10.8,7.1,0.2,-0.2,-17.5,-12.6,0,0.5,2,11.4,0.5,-0.4,-21.7,-9.7,-0.1,0.4,16.9,12.7,0.3,-0.5,15,0.7,0.2,-0.6,-16.8,-5.2,0,0.3,0.9,3.9,0.2,0.2,4.6,0,0,0,7.8,-24.8,-0.1,-0.3,3,12.2,0.1,0.3,-0.2,8.3,0.3,-0.3,-2.5,-3.3,-0.3,0.3,-13.1,-5.2,0,0.2,2.4,7.2,0.3,-0.1,8.6,-0.6,-0.1,-0.2,-8.7,0.8,0.1,0.4,-12.9,10,-0.1,0.1,-1.3,0,0.1,0,-6.4,3.3,0,0,0.2,0,0.1,0,2,2.4,0.1,-0.2,-1,5.3,0,0.1,-0.6,-9.1,-0.3,-0.1,-0.9,0.4,0,0.1,1.5,-4.2,-0.1,0,0.9,-3.8,-0.1,-0.1,-2.7,0.9,0,0.2,-3.9,-9.1,0,0,2.9,0,0,0,-1.5,0,0,0,-2.5,2.9,0,0.1,2.4,-0.6,0,0,-0.6,0.2,0,0.1,-0.1,0.5,-0.1,0,-0.6,-0.3,0,0,-0.1,-1.2,0,0.1,1.1,-1.7,-0.1,0,-1,-2.9,-0.1,0,-0.2,-1.8,-0.1,0,2.6,-2.3,-0.1,0,-2,0,0,0,-0.2,-1.3,0,0,0.3,0.7,0,0,1.2,1,0,-0.1,-1.3,-1.4,0,0.1,0.6,0,0,0,0.6,0.6,0.1,0,0.5,-0.1,0,0,-0.1,0.8,0,0,-0.4,0.1,0,0,-0.2,-1,-0.1,0,-1.3,0.1,0,0,-0.7,0.2,-0.1,-0.1];
// Medan magnet bumi di (lat, lon geodetik WGS84; derajat), tahun desimal, ketinggian km di atas elipsoid.
// Mengembalikan { x: utara, y: timur, z: bawah (nT), d: deklinasi (derajat, + = utara magnet di timur utara sejati) }.
function wmmField(lat, lon, year, altKm = 0) {
  const rad = Math.PI / 180;
  const A = 6378.137, F = 1 / 298.257223563, E2 = F * (2 - F), RE = 6371.2;
  const t = Math.max(0, Math.min(5, year - WMM_EPOCH));
  const phi = lat * rad, lam = lon * rad;
  const sp = Math.sin(phi), cp = Math.cos(phi);
  const rc = A / Math.sqrt(1 - E2 * sp * sp);
  const pp = (rc + altKm) * cp, zz = (rc * (1 - E2) + altKm) * sp;
  const r = Math.hypot(pp, zz);
  const phiC = Math.asin(zz / r); // lintang geosentris
  const ct = Math.sin(phiC), st = Math.max(1e-10, Math.cos(phiC)); // cos & sin kolatitud
  const N = 12;
  // Fungsi Legendre terasosiasi semi-ternormalisasi Schmidt P[n][m](cos θ) dan turunannya terhadap θ.
  const P = [], dP = [];
  for (let n = 0; n <= N; n++) { P.push(new Array(n + 1).fill(0)); dP.push(new Array(n + 1).fill(0)); }
  P[0][0] = 1;
  for (let n = 1; n <= N; n++) {
    const k = n === 1 ? 1 : Math.sqrt(1 - 1 / (2 * n));
    P[n][n] = k * st * P[n - 1][n - 1];
    dP[n][n] = k * (st * dP[n - 1][n - 1] + ct * P[n - 1][n - 1]);
    for (let m = 0; m < n; m++) {
      const q = Math.sqrt(n * n - m * m);
      const p2 = n >= 2 && m <= n - 2 ? P[n - 2][m] : 0, d2 = n >= 2 && m <= n - 2 ? dP[n - 2][m] : 0;
      const kk = Math.sqrt((n - 1) * (n - 1) - m * m);
      P[n][m] = ((2 * n - 1) * ct * P[n - 1][m] - kk * p2) / q;
      dP[n][m] = ((2 * n - 1) * (ct * dP[n - 1][m] - st * P[n - 1][m]) - kk * d2) / q;
    }
  }
  let bt = 0, bl = 0, br = 0, i = 0;
  const ar = RE / r;
  let pw = ar * ar; // (a/r)^(n+2)
  for (let n = 1; n <= N; n++) {
    pw *= ar;
    for (let m = 0; m <= n; m++, i += 4) {
      const g = WMM_COF[i] + t * WMM_COF[i + 2], h = WMM_COF[i + 1] + t * WMM_COF[i + 3];
      const cm = Math.cos(m * lam), sm = Math.sin(m * lam);
      const gh = g * cm + h * sm;
      bt -= pw * gh * dP[n][m];
      bl += pw * m * (g * sm - h * cm) * P[n][m];
      br += pw * (n + 1) * gh * P[n][m];
    }
  }
  bl /= st;
  // Geosentris (utara = −Bθ, timur = Bλ, bawah = −Br) → geodetik.
  const xs = -bt, zs = -br, psi = phiC - phi;
  const x = xs * Math.cos(psi) - zs * Math.sin(psi), z = xs * Math.sin(psi) + zs * Math.cos(psi);
  return { x, y: bl, z, d: Math.atan2(bl, x) / rad };
}
// Deklinasi magnet di lokasi L hari ini (derajat; + = utara magnet di timur utara sejati). Kompas HP — iPhone/iPad
// (WebKit memakai magneticHeading) maupun Android (vektor rotasi) — menunjuk utara MAGNET, sedangkan arah kiblat
// dihitung dari utara sejati: arah sejati = arah magnet + deklinasi.
let qbDcl = null;
function qbDecl(L) {
  const now = new Date(), y = now.getFullYear();
  const k = `${L.lat.toFixed(2)},${L.lon.toFixed(2)},${y},${now.getMonth()}`;
  if (!qbDcl || qbDcl.k !== k) {
    const a = Date.UTC(y, 0, 1), b = Date.UTC(y + 1, 0, 1);
    qbDcl = { k, d: wmmField(L.lat, L.lon, y + (now.getTime() - a) / (b - a), (+L.elev || 0) / 1000).d };
  }
  return qbDcl.d;
}
let qbLive = false; // kompas diaktifkan pengguna pada sesi ini
let qbRot = 0; // sudut putar mawar kompas (kumulatif, supaya tidak berputar balik saat melewati 359° → 0°)
let qbGot = false, qbWait = 0, qbOk = false, qbTxt = '';
let qbH = null; // arah HP yang sudah dihaluskan (derajat dari utara)
const QB_IDLE = 'Aktifkan kompas, lalu putar perangkat sampai tanda Ka\'bah berada tepat di atas.';
const QB_STATIC = 'Tanda Ka\'bah menunjukkan arah kiblat bila sisi atas kompas (U) menghadap utara.';
function qbDialSVG(b) {
  let ticks = '';
  for (let a = 0; a < 360; a += 10) {
    const big = a % 30 === 0;
    ticks += `<line class="${big ? 'tk b' : 'tk'}" x1="110" y1="${big ? 10 : 12}" x2="110" y2="${big ? 19 : 17}" transform="rotate(${a} 110 110)"/>`;
  }
  const letters = [['U', 0], ['T', 90], ['S', 180], ['B', 270]]
    .map(([t, a]) => `<text class="${a ? 'cd' : 'cd n'}" x="110" y="62" transform="rotate(${a} 110 110)">${t}</text>`).join('');
  const bb = b.toFixed(2);
  return `<svg viewBox="0 0 220 220" aria-hidden="true">
    <circle class="qb-ring" cx="110" cy="110" r="104"/>
    <g id="qb-rose">${ticks}${letters}
      <g class="qb-q" transform="rotate(${bb} 110 110)">
        <line x1="110" y1="110" x2="110" y2="46"/>
        <g transform="rotate(${(-b).toFixed(2)} 110 33)"><circle cx="110" cy="33" r="12.5"/><rect x="104.2" y="27.4" width="11.6" height="11.2" rx="1.6"/><path d="M104.2 31.4h11.6"/></g>
      </g>
      <circle class="qb-c" cx="110" cy="110" r="4.5"/>
    </g>
    <path class="qb-ptr" d="M110 0l6.5 10h-13z"/>
  </svg>`;
}
function qbHTML() {
  const L = state.settings.lokasi;
  if (!L) {
    return `<h2 class="bl-h">Arah kiblat &amp; masjid terdekat</h2>
    <section class="qb-card qb-empty"><p>Atur lokasi untuk melihat arah kiblat dan masjid di sekitar Anda.</p>
      <button type="button" class="btn" data-act="ws-loc">${icon('pin')} Atur lokasi</button></section>`;
  }
  const b = qbBearing(L.lat, L.lon), km = qbDist(L.lat, L.lon, KAABAH.lat, KAABAH.lon);
  const sensor = 'DeviceOrientationEvent' in window;
  const dk = qbDecl(L), mb = (((b - dk) % 360) + 360) % 360;
  const dkTxt = Math.abs(dk) < 0.05 ? 'utara magnet di sini hampir sama dengan utara sejati'
    : `utara magnet di sini ${qbNum(Math.abs(dk), 1)}° di sebelah ${dk > 0 ? 'timur' : 'barat'} utara sejati`;
  return `<h2 class="bl-h">Arah kiblat</h2>
    <section class="qb-card${qbLive ? ' live' : ''}" id="qb-card" aria-label="Arah kiblat">
      <div class="qb-dial" role="img" aria-label="Kompas: kiblat ${qbNum(b, 1)} derajat dari utara, ke arah ${qbArah(b)}">${qbDialSVG(b)}</div>
      <div class="qb-info">
        <p class="qb-deg"><b>${qbNum(b, 1)}°</b><span>dari utara sejati, searah jarum jam<br>(ke arah ${qbArah(b)})</span></p>
        <p class="qb-mag">Dengan kompas biasa: <b>${qbNum(mb, 1)}°</b> — ${dkTxt}. Kompas di aplikasi ini sudah dikoreksi.</p>
        <p class="qb-km">${icon('pin')}<span>${esc(L.nama)} · ± ${qbNum(Math.round(km))} km ke Ka'bah</span></p>
        <p class="qb-st" id="qb-st" aria-live="polite">${sensor ? QB_IDLE : QB_STATIC}</p>
        ${sensor ? `<button type="button" class="btn${qbLive ? '' : ' primary'}" data-act="qb-on" id="qb-btn">${icon('compass')}<span>${qbLive ? 'Matikan kompas' : 'Aktifkan kompas'}</span></button>` : ''}
        <p class="hint qb-note">Rebahkan perangkat (layar menghadap ke atas), jauh dari logam, magnet, dan perangkat lain (tablet, laptop, pengeras suara). <b>Lepas dulu sarung/cover bermagnet dan keyboard tempel.</b> Bila arahnya aneh — misalnya sehabis berada di dekat magnet — gerakkan perangkat membentuk angka 8 beberapa kali sampai arahnya stabil. Untuk memastikan, cocokkan dengan <b>garis kiblat di peta</b> di bawah, yang dihitung dari lokasi Anda dan tidak terpengaruh magnet.</p>
        <p class="qb-dxw"><button type="button" class="qb-dx-btn" data-act="qb-dx" aria-expanded="${qbDxOn}">Rincian sensor</button><button type="button" class="qb-dx-btn" data-act="qb-dx-copy"${qbDxOn ? '' : ' hidden'}>Salin</button></p>
        <pre class="qb-dx" id="qb-dx"${qbDxOn ? '' : ' hidden'}>${qbDxOn ? esc(qbDxText()) : ''}</pre>
      </div>
    </section>`;
}
function qbMsg(t) {
  const st = $('#qb-st');
  if (st && qbTxt !== t) { qbTxt = t; st.textContent = t; }
}
function qbUI() {
  const card = $('#qb-card');
  if (!card) return;
  card.classList.toggle('live', qbLive);
  card.classList.toggle('ok', qbLive && qbOk);
  const btn = $('#qb-btn');
  if (btn) {
    btn.classList.toggle('primary', !qbLive);
    btn.lastElementChild.textContent = qbLive ? 'Matikan kompas' : 'Aktifkan kompas';
  }
  if (!qbLive) {
    const rose = $('#qb-rose');
    if (rose) rose.style.transform = '';
    qbRot = 0;
  }
}
// Sudut putar layar oleh perangkat (0/90/180/270; 90 = perangkat diputar ke kiri). window.orientation didahulukan
// (iPhone/iPad memakainya sejak lama), lalu screen.orientation.angle.
function scrAngle() {
  try {
    if (typeof window.orientation === 'number') return ((window.orientation % 360) + 360) % 360;
    if (screen.orientation && typeof screen.orientation.angle === 'number') return ((screen.orientation.angle % 360) + 360) % 360;
  } catch (e) { /* abaikan */ }
  // Perangkat yang tidak memberi tahu sudut layarnya (v70): layar mendatar/tegak dari ukuran tampilan, sisi mana
  // yang di atas dari sensor gerak (scrFeed).
  const land = scrLand();
  if (scrGuess !== null && (scrGuess % 180 === 90) === land) return scrGuess;
  return land ? 90 : 0;
}
let scrGuess = null;
function scrLand() {
  try { return (ROT_IN ? window.parent : window).matchMedia('(orientation: landscape)').matches; } catch (e) { return false; }
}
function scrFeed(e) {
  if (!e || typeof e.beta !== 'number' || typeof e.gamma !== 'number') return;
  const b = (e.beta * Math.PI) / 180, g = (e.gamma * Math.PI) / 180;
  const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b);
  if (Math.hypot(ux, uy) < 0.2) return; // rebah: pertahankan perkiraan terakhir
  scrGuess = scrLand() ? (ux > 0 ? 90 : 270) : (uy >= 0 ? 0 : 180);
}
// Rincian sensor (v70): angka mentah untuk mencari penyebab kompas yang salah arah di perangkat tertentu.
let qbDxOn = false, qbDx = null, qbDxT = 0, qbDxHold = 0;
// Penyaring arah (v72): sensor kompas sebagian HP Android melompat puluhan derajat sesaat saat HP digeser.
// Median 5 bacaan terakhir membuang lonjakan sesaat; penghalus berbasis waktu menenangkan getaran.
let qbBuf = [], qbT = 0, qbAbs = false, qbSt = null;
const qbNorm = (v) => (((v % 360) + 360) % 360);
const qbDiff = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
function qbStat(e, raw) {
  const s = qbSt;
  if (!s) return;
  const now = Date.now();
  s.n[e.type] = (s.n[e.type] || 0) + 1;
  if (raw !== null) {
    if (s.last !== null && Math.abs(qbDiff(raw, s.last)) > 30) s.jump++;
    s.last = raw;
    s.win.push([now, raw]);
    while (s.win.length && now - s.win[0][0] > 1000) s.win.shift();
  }
  const a = scrAngle();
  if (a !== s.scr) { s.scr = a; s.scrCh++; }
}
function qbSpread() {
  const w = qbSt ? qbSt.win : [];
  if (w.length < 2) return null;
  let x = 0, y = 0;
  for (const [, v] of w) { x += Math.cos(v * qbRad); y += Math.sin(v * qbRad); }
  const m = Math.atan2(y, x) / qbRad;
  return Math.max(...w.map(([, v]) => Math.abs(qbDiff(v, m))));
}
function qbDxSel() {
  const el = $('#qb-dx');
  if (!el) return;
  qbDxHold = Date.now() + 15000;
  const r = document.createRange();
  r.selectNodeContents(el);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
}
function qbDxText() {
  const f = (v, d = 1) => (typeof v === 'number' && !Number.isNaN(v) ? v.toFixed(d) : String(v));
  let so = 'tidak ada';
  try { if (screen.orientation) so = `${screen.orientation.type} ${screen.orientation.angle}`; } catch (e) { /* abaikan */ }
  const ua = navigator.userAgent || '';
  const os = `${(ua.match(/iPad|iPhone|Android [\d.]+|Macintosh|Windows/) || ['?'])[0]} ${(ua.match(/Version\/[\d.]+|Chrome\/\d+/) || [''])[0]}`.trim();
  const L = state.settings.lokasi, x = qbDx;
  return [
    `Aplikasi ${APP_VERSION} · ${os} · titik sentuh ${navigator.maxTouchPoints || 0}`,
    `Bingkai putar: ${ROT_IN ? `ya, ${rotCur()}°` : 'tidak'} · tampilan ${window.innerWidth}×${window.innerHeight}`,
    `window.orientation: ${typeof window.orientation === 'number' ? window.orientation : 'tidak ada'} · screen.orientation: ${so}`,
    `Sudut layar dipakai: ${scrAngle()}° · koreksi magnet: ${L ? f(qbDecl(L), 2) : '-'}°`,
    x ? `Sensor (${x.type}): arah ${f(x.wh)} · ketepatan ${f(x.acc)} · alpha ${f(x.a)} · beta ${f(x.b)} · gamma ${f(x.g)} · absolute ${x.abs}`
      : 'Sensor: belum ada bacaan (tekan Aktifkan kompas)',
    x && qbH !== null ? `Atas layar menghadap: ${f(qbH)}° dari utara sejati · kiblat: ${L ? f(qbBearing(L.lat, L.lon)) : '-'}°` : '',
    qbSt ? `Bacaan sejak aktif (${Math.round((Date.now() - qbSt.t0) / 1000)} dtk): ${Object.entries(qbSt.n).map(([k, v]) => `${k} ${v}`).join(', ') || '-'}` : '',
    qbSt && qbSt.last !== null ? `Goyangan 1 detik terakhir: ±${f(qbSpread(), 0)}° · lompatan > 30°: ${qbSt.jump} kali · sudut layar berubah: ${qbSt.scrCh} kali` : '',
  ].filter(Boolean).join('\n');
}
function qbDxDraw() {
  const el = $('#qb-dx');
  if (el && qbDxOn && Date.now() > qbDxHold) el.textContent = qbDxText();
}
// Sudut layar terhadap posisi tegak perangkat, ditambah putaran tombol "Putar" (aplikasi di dalam bingkai).
function qbScreenAngle() {
  return scrAngle() + rotCur();
}
function qbOnOri(e) {
  const rose = $('#qb-rose');
  if (!rose) { qbStop(false); return; } // sudah meninggalkan beranda: hentikan sensor, tetap ingat pilihan
  let raw = null;
  const wch = typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading);
  if (wch) raw = e.webkitCompassHeading;
  else if ((e.absolute === true || e.type === 'deviceorientationabsolute') && typeof e.alpha === 'number') raw = 360 - e.alpha;
  // Android/Chrome (v72): bila aliran deviceorientationabsolute ada, aliran lain diabaikan supaya tidak bercampur.
  if (raw !== null && e.type === 'deviceorientationabsolute') qbAbs = true;
  else if (qbAbs && !wch) raw = null;
  scrFeed(e);
  qbStat(e, raw);
  if (raw !== null || !qbGot) qbDx = { type: e.type, wh: e.webkitCompassHeading, acc: e.webkitCompassAccuracy, a: e.alpha, b: e.beta, g: e.gamma, abs: e.absolute };
  if (qbDxOn && Date.now() - qbDxT > 400) { qbDxT = Date.now(); qbDxDraw(); }
  if (raw === null) return;
  const L0 = state.settings.lokasi;
  raw = (((raw + qbScreenAngle() + (L0 ? qbDecl(L0) : 0)) % 360) + 360) % 360; // utara magnet → utara sejati (v69)
  qbGot = true;
  // Penyaring (v72): median 5 bacaan terakhir (lonjakan sesaat dibuang), lalu penghalus berbasis waktu
  // (getaran ditenangkan; putaran besar yang memang terjadi tetap diikuti dalam sepersekian detik).
  qbBuf.push(raw);
  if (qbBuf.length > 5) qbBuf.shift();
  const un = qbBuf.map((v) => raw + qbDiff(v, raw)).sort((p, q) => p - q);
  const med = qbNorm(un[un.length >> 1]);
  const now = performance.now();
  const dt = qbT ? Math.min(0.5, Math.max(0, (now - qbT) / 1000)) : 0;
  qbT = now;
  if (qbH === null) qbH = med;
  else {
    const d = qbDiff(med, qbH);
    const k = dt > 0 ? 1 - Math.exp(-dt / (Math.abs(d) > 30 ? 0.12 : 0.3)) : 0.2;
    qbH = qbNorm(qbH + d * k);
  }
  const h = qbH;
  qbRot += ((((-h - qbRot) % 360) + 540) % 360) - 180;
  rose.style.transform = `rotate(${qbRot.toFixed(1)}deg)`;
  mjFollow();
  const L = state.settings.lokasi;
  if (!L) return;
  const diff = ((((qbBearing(L.lat, L.lon) - h) % 360) + 540) % 360) - 180; // positif = kiblat di sebelah kanan
  // HP terlalu tegak: arah kompas tidak bisa dipercaya (kemiringan dari posisi rebah > 55°).
  let steep = false;
  if (typeof e.beta === 'number' && typeof e.gamma === 'number') {
    const c = Math.cos(e.beta * qbRad) * Math.cos(e.gamma * qbRad);
    steep = Math.acos(Math.max(-1, Math.min(1, c))) / qbRad > 55;
  }
  const acc = e.webkitCompassAccuracy;
  const bad = typeof acc === 'number' && (acc < 0 || acc > 20);
  // "Menghadap kiblat" hanya saat sensor layak dipercaya; batas keluar lebih longgar supaya tidak berkedip.
  const ok = !steep && !bad && Math.abs(diff) <= (qbOk ? 4 : 2.5);
  if (ok !== qbOk) {
    qbOk = ok;
    const card = $('#qb-card');
    if (card) card.classList.toggle('ok', ok);
    if (ok && navigator.vibrate) { try { navigator.vibrate(40); } catch (er) { /* abaikan */ } }
  }
  if (steep) { qbMsg('Rebahkan perangkat (layar menghadap ke atas) supaya kompas tepat.'); return; }
  const near = Math.abs(diff) <= 4;
  if (bad) {
    const kal = `Sensor kompas sedang kurang tepat${acc > 0 ? ` (± ${Math.round(acc)}°)` : ''}: gerakkan perangkat membentuk angka 8; jauhkan dari logam, magnet, dan sarung bermagnet.`;
    qbMsg(near ? kal : `Putar ke ${diff > 0 ? 'kanan' : 'kiri'} ${Math.round(Math.abs(diff))}°. ${kal}`);
    return;
  }
  qbMsg(ok ? 'Menghadap kiblat.' : `${near ? 'Hampir tepat — putar' : 'Putar'} ke ${diff > 0 ? 'kanan' : 'kiri'} ${Math.max(1, Math.round(Math.abs(diff)))}°.`);
}
function qbStart() {
  qbGot = false; qbOk = false; qbTxt = ''; qbH = null;
  qbBuf = []; qbT = 0; qbAbs = false;
  qbSt = { t0: Date.now(), n: {}, jump: 0, last: null, win: [], scr: scrAngle(), scrCh: 0 };
  window.addEventListener('deviceorientationabsolute', qbOnOri);
  window.addEventListener('deviceorientation', qbOnOri);
  clearTimeout(qbWait);
  qbWait = setTimeout(() => {
    if (qbGot || !qbLive) return;
    qbStop(true);
    qbMsg('Sensor kompas tidak tersedia di perangkat ini. Pakai angka derajat di atas dengan kompas biasa.');
  }, 3000);
  qbUI();
  qbMsg('Membaca sensor kompas…');
}
function qbStop(off) {
  window.removeEventListener('deviceorientationabsolute', qbOnOri);
  window.removeEventListener('deviceorientation', qbOnOri);
  clearTimeout(qbWait);
  qbOk = false;
  if (off) { qbLive = false; qbUI(); qbMsg(QB_IDLE); }
  mjFollow(true); // peta kembali utara di atas
}
async function qbToggle() {
  if (qbLive) { qbStop(true); return; }
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    let r = 'denied';
    try { r = await DOE.requestPermission(); } catch (e) { /* ditolak */ }
    if (r !== 'granted') { qbMsg('Izin sensor gerak tidak diberikan, jadi kompas tidak bisa mengikuti arah perangkat. Pakai angka derajat di atas.'); return; }
  }
  qbLive = true;
  qbStart();
}

/* Masjid terdekat (v73)
   Peta: MapLibre GL JS 5.24.1 (berkas sendiri, dimuat saat peta pertama kali tampil) + gaya OpenFreeMap (data
   OpenStreetMap; gratis, tanpa kunci): tajam di layar HP dan bisa berputar mengikuti kompas.
   Data masjid: Overpass API di server yang mempersilakan dipakai aplikasi apa pun (overpass-api.de tidak dipakai:
   aturannya tidak menganjurkan aplikasi umum). Server umum ini kadang sibuk/galat, jadi beberapa ditanya sekaligus;
   Photon hanya cadangan terakhir. */
const MJ_LIB = '5.24.1';
const MJ_STYLE = { light: 'https://tiles.openfreemap.org/styles/liberty', dark: 'https://tiles.openfreemap.org/styles/dark' };
const MJ_OVP = [
  // Wilayah Asia (termasuk seluruh Indonesia); data terbaru. Batas: 4 permintaan bersamaan per alamat IP.
  { u: 'https://ovp.dresel.systems/api-as/interpreter', ms: 15000, box: { w: 60, s: -12, e: 180, n: 82 } },
  { u: 'https://overpass.private.coffee/api/interpreter', ms: 15000 }, // seluruh dunia; data bisa beberapa bulan tertinggal
  { u: 'https://maps.vk.com/osm/tools/overpass/api/interpreter', ms: 30000, late: true }, // cadangan; kadang lambat
];
const MJ_PHOTON = 'https://photon.komoot.io/api/'; // cadangan: pencarian lewat nama
const MJ_KATA = ['masjid', 'mushola', 'musala', 'surau', 'langgar'];
const MJ_NAMA = /(masjid|mesjid|mush?[ao]ll?ah?|musola|surau|langgar|meunasah|mosque)/i;
const MJ_BUKAN = /(gereja|vihara|klenteng|kelenteng|kapel|church|chapel|temple|\bpura\b)/i;
const MJ_MAXN = 3000; // batas hasil Overpass per kotak
const MJ_ZMIN = 3, MJ_ZMAX = 19, MJ_ZCARI = 12.5; // perbesaran MapLibre (ubin 512 px)
const MJ_CACHE = 'alquranku:mj2'; // sessionStorage: hasil pencarian terakhir (hilang saat aplikasi ditutup)
const MJ_SHOW = 6, MJ_MORE = 20;
const MJ_LOCALE = {
  'CooperativeGesturesHandler.WindowsHelpText': 'Tekan Ctrl sambil menggulir untuk memperbesar peta',
  'CooperativeGesturesHandler.MacHelpText': 'Tekan ⌘ sambil menggulir untuk memperbesar peta',
  'CooperativeGesturesHandler.MobileHelpText': 'Pakai dua jari untuk menggeser peta',
  'AttributionControl.ToggleAttribution': 'Sumber peta',
  'AttributionControl.MapFeedback': 'Perbaiki data peta',
};
const MJ_NS = '<svg class="ic mj-ns" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l4.5 9h-9z" fill="currentColor"/><path d="M12 21l-4.5-9h9z"/></svg>';
let mj = null; // { key, lat, lon, st: 'idle'|'load'|'ok'|'err', list, r, c: [lat, lon], z, sel, more, big, done: [{ b, z, full, fail }], moved, busy }
let mjMap = null, mjReady = false, mjMk = [], mjMe = null, mjQl = null, mjRaf = 0, mjRst = false, mjLib = null;
const mjKey = (L) => `${L.lat.toFixed(3)},${L.lon.toFixed(3)}`;
const mjName = (x) => x.n || 'Masjid (belum bernama di peta)';
const mjJarak = (m) => (m < 1000 ? `± ${Math.max(50, Math.round(m / 50) * 50)} m` : `± ${qbNum(m / 1000, 1)} km`);
function mjDark() {
  const t = document.documentElement.dataset.theme;
  if (t === 'dark') return true;
  if (t && t !== 'auto') return false;
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}
function mjAccent() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  return /^(#[0-9a-f]{3,8}|rgb)/i.test(v) ? v : '#00a896';
}
// Titik sejauh d km dari (lat, lon) ke arah br (derajat dari utara) di permukaan bumi → [lon, lat].
function mjDest(lat, lon, br, d) {
  const a = d / 6371.0088, p1 = lat * qbRad, t = br * qbRad;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(a) + Math.cos(p1) * Math.sin(a) * Math.cos(t));
  const l2 = lon * qbRad + Math.atan2(Math.sin(t) * Math.sin(a) * Math.cos(p1), Math.cos(a) - Math.sin(p1) * Math.sin(p2));
  return [((l2 / qbRad + 540) % 360) - 180, p2 / qbRad];
}
// Garis kiblat: lintasan lingkaran besar dari lokasi ke Ka'bah. Titiknya rapat di dekat lokasi supaya arah awalnya tepat.
function mjQbGeo(m) {
  const b = qbBearing(m.lat, m.lon), D = qbDist(m.lat, m.lon, KAABAH.lat, KAABAH.lon);
  const ds = [0, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200];
  for (let d = 400; d < D; d += 200) ds.push(d);
  const pts = [];
  let prev = null;
  for (const d of ds.filter((x) => x < D).concat(D)) {
    const p = d === 0 ? [m.lon, m.lat] : mjDest(m.lat, m.lon, b, d);
    if (prev) p[0] = prev[0] + ((((p[0] - prev[0]) % 360) + 540) % 360) - 180; // melewati garis 180°: tetap bersambung
    pts.push(p);
    prev = p;
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } };
}
function mjHTML() {
  const L = state.settings.lokasi;
  if (!L) return '';
  const on = state.settings.mjOn;
  const head = `<h2 class="bl-h hs-h">Masjid terdekat${on ? '<span><button type="button" class="mj-off" data-act="mj-off">Sembunyikan</button></span>' : ''}</h2>`;
  if (!on) {
    return `${head}
    <section class="mj-card mj-ask" aria-label="Masjid terdekat">
      <span class="mj-ic">${icon('mosque')}</span>
      <div><p><b>Masjid di sekitar ${esc(L.nama)}</b></p>
        <p class="hint">Peta dan daftar masjid memakai data OpenStreetMap (lewat OpenFreeMap dan Overpass); perkiraan wilayah Anda dikirim ke layanan itu untuk mencari masjid di sekitarnya.</p></div>
      <button type="button" class="btn primary" data-act="mj-on">${icon('map')} Tampilkan peta</button>
    </section>`;
  }
  const gm = `https://www.google.com/maps/search/masjid/@${L.lat.toFixed(4)},${L.lon.toFixed(4)},16z`;
  return `${head}
    <section class="mj-card" id="mj-card" aria-label="Masjid terdekat">
      <div class="mj-map" id="mj-map">
        <div class="mj-gl" id="mj-gl"></div>
        <p class="mj-load" id="mj-load">Memuat peta…</p>
        <span class="mj-busy" id="mj-busy" hidden>Mencari masjid di area ini…</span>
        <div class="mj-ctl">
          <button type="button" data-act="mj-zin" aria-label="Perbesar peta">${icon('plus')}</button>
          <button type="button" data-act="mj-zout" aria-label="Perkecil peta">${icon('minus')}</button>
          <button type="button" data-act="mj-north" aria-pressed="false" aria-label="Putar peta mengikuti arah HP (menyalakan kompas)">${MJ_NS}</button>
          <button type="button" data-act="mj-me" aria-label="Kembali ke lokasi saya">${icon('locate')}</button>
          <button type="button" data-act="mj-big" aria-label="Besarkan peta agar bisa digeser satu jari" aria-pressed="false">${icon('expand')}</button>
        </div>
      </div>
      <div id="mj-list"></div>
      <div class="mj-foot">
        <a class="mj-gm" href="${gm}" target="_blank" rel="noopener">${icon('search')}<span>Cari masjid di Google Maps</span></a>
        <p class="hint">Data OpenStreetMap, bisa belum lengkap — Google Maps biasanya lebih lengkap.${L.gps ? '' : ` Jarak dihitung dari titik pusat ${esc(L.nama)} — <button type="button" class="mj-lk" data-act="ws-loc">pakai lokasi saya</button> agar tepat.`} <b>Cubit peta dengan dua jari</b> untuk memperbesar atau menggesernya; ketuk ${icon('expand')} untuk peta besar yang bisa digeser satu jari. <b>Saat kompas di atas menyala, peta ikut berputar</b> sesuai arah HP — ketuk ${MJ_NS} untuk mengembalikan utara ke atas. Garis hijau putus-putus = arah kiblat dari titik lokasi Anda.</p>
      </div>
    </section>`;
}
// Pustaka peta dimuat sekali, saat peta pertama kali dibutuhkan.
function mjLibLoad() {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (!mjLib) {
    mjLib = new Promise((res, rej) => {
      if (!document.querySelector('link[data-mj-lib]')) {
        const css = document.createElement('link');
        css.rel = 'stylesheet'; css.href = `maplibre-gl.css?v=${MJ_LIB}`; css.dataset.mjLib = '1';
        document.head.appendChild(css);
      }
      const s = document.createElement('script');
      s.src = `maplibre-gl.js?v=${MJ_LIB}`; s.async = true;
      s.onload = () => (window.maplibregl ? res(window.maplibregl) : rej(new Error('pustaka')));
      s.onerror = () => { s.remove(); rej(new Error('pustaka')); };
      document.head.appendChild(s);
    }).catch((e) => { mjLib = null; throw e; });
  }
  return mjLib;
}
function mjMsg(t) {
  const p = $('#mj-load');
  if (!p) return;
  p.hidden = !t;
  if (t) p.textContent = t;
}
function mjDrop() {
  if (mjRaf) { cancelAnimationFrame(mjRaf); mjRaf = 0; }
  if (mjMap) { try { mjMap.remove(); } catch (e) { /* abaikan */ } }
  mjMap = null; mjReady = false; mjMk = []; mjMe = null; mjQl = null; mjRst = false;
}
function mjMake() {
  const gl = $('#mj-gl'), m = mj;
  if (!gl || !m || (mjMap && mjMap.getContainer() === gl)) return;
  mjDrop();
  const gagal = 'Peta belum bisa dimuat. Periksa koneksi internet; daftar masjid di bawah tetap bisa dipakai.';
  mjLibLoad().then((ml) => {
    if (m !== mj || mjMap || !gl.isConnected) return;
    let map;
    try {
      map = new ml.Map({
        container: gl, style: mjDark() ? MJ_STYLE.dark : MJ_STYLE.light, center: [m.c[1], m.c[0]], zoom: m.z,
        minZoom: MJ_ZMIN, maxZoom: MJ_ZMAX, maxPitch: 0, dragRotate: false, pitchWithRotate: false, touchPitch: false,
        cooperativeGestures: !m.big, attributionControl: { compact: true }, locale: MJ_LOCALE,
      });
    } catch (e) { mjMsg('Peta tidak bisa ditampilkan di perangkat ini. Daftar masjid di bawah tetap bisa dipakai.'); return; }
    mjMap = map;
    map.touchZoomRotate.disableRotation(); // peta hanya diputar oleh kompas
    map.keyboard.disableRotation();
    map.on('load', () => {
      if (mjMap !== map || !mj) return;
      mjReady = true;
      mjMsg('');
      mjLayers();
      map.jumpTo({ center: [mj.c[1], mj.c[0]], zoom: mj.z });
      mjDrawMap();
      mjFollow(true);
    });
    map.on('moveend', (e) => {
      if (mjMap !== map || !mj || !mjReady) return;
      const c = map.getCenter(), z = map.getZoom();
      const same = Math.abs(c.lat - mj.c[0]) < 1e-7 && Math.abs(c.lng - mj.c[1]) < 1e-7 && Math.abs(z - mj.z) < 1e-6;
      mj.c = [c.lat, c.lng]; mj.z = z;
      if (same) return; // hanya berputar mengikuti kompas
      if (e.originalEvent) mj.moved = true;
      mjSoon();
    });
    map.on('zoom', mjQbl);
    map.on('rotate', mjNorth);
    map.on('click', 'mj-hit', (e) => { const f = e.features && e.features[0]; if (f) mjSel(+f.properties.i); });
    map.on('mouseenter', 'mj-hit', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'mj-hit', () => { map.getCanvas().style.cursor = ''; });
    // Gaya peta gagal dimuat (bukan ubin yang gagal sesekali).
    map.on('error', (e) => { if (mjMap === map && !mjReady && !(e && e.sourceId)) mjMsg(gagal); });
  }, () => mjMsg(gagal));
}
function mjLayers() {
  const map = mjMap, m = mj;
  if (!map || !m) return;
  const ac = mjAccent();
  map.addSource('mj-qb', { type: 'geojson', data: mjQbGeo(m) });
  map.addLayer({ id: 'mj-qb', type: 'line', source: 'mj-qb', paint: { 'line-color': ac, 'line-width': 3, 'line-dasharray': [2, 1.5], 'line-opacity': 0.9 } });
  map.addSource('mj-pts', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'mj-dots', type: 'circle', source: 'mj-pts', paint: { 'circle-radius': 5.5, 'circle-color': ac, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2, 'circle-opacity': 0.9, 'circle-stroke-opacity': 0.9 } });
  map.addLayer({ id: 'mj-hit', type: 'circle', source: 'mj-pts', paint: { 'circle-radius': 15, 'circle-opacity': 0 } });
}
// Penanda: bernomor untuk yang tampil di daftar (elemen HTML), titik kecil untuk sisanya (lapisan peta).
function mjDrawMap() {
  const map = mjMap, m = mj, ml = window.maplibregl;
  if (!map || !mjReady || !m || !ml) return;
  mjMk.forEach((k) => k.remove());
  mjMk = [];
  const shown = m.more ? MJ_MORE : MJ_SHOW, feats = [];
  m.list.forEach((x, i) => {
    const sel = i === m.sel;
    if (i >= shown && !sel) { feats.push({ type: 'Feature', properties: { i }, geometry: { type: 'Point', coordinates: [x.lon, x.lat] } }); return; }
    const el = document.createElement('div');
    el.className = `mj-mk${sel ? ' sel' : ''}`;
    el.innerHTML = `<button type="button" class="mj-m${i < shown ? '' : ' dot'}${sel ? ' sel' : ''}" data-act="mj-sel" data-i="${i}" aria-label="${esc(mjName(x))}, ${mjJarak(x.d)}">${i < shown ? i + 1 : ''}</button>`
      + (sel ? `<span class="mj-tip">${esc(mjName(x))}</span>` : '');
    mjMk.push(new ml.Marker({ element: el }).setLngLat([x.lon, x.lat]).addTo(map));
  });
  const src = map.getSource('mj-pts');
  if (src) src.setData({ type: 'FeatureCollection', features: feats });
  if (!mjMe) {
    const el = document.createElement('div');
    el.className = 'mj-me'; el.title = 'Lokasi Anda';
    mjMe = new ml.Marker({ element: el }).setLngLat([m.lon, m.lat]).addTo(map);
  }
  if (!mjQl) {
    const el = document.createElement('div');
    el.className = 'mj-qbl'; el.textContent = 'Kiblat';
    mjQl = new ml.Marker({ element: el }).setLngLat([m.lon, m.lat]).addTo(map);
  }
  mjQbl();
}
// Label "Kiblat" selalu ± 72 piksel dari titik lokasi, di atas garis kiblat.
function mjQbl() {
  if (!mjQl || !mjMap || !mj) return;
  const mpp = (78271.517 * Math.cos(mj.lat * qbRad)) / 2 ** mjMap.getZoom();
  mjQl.setLngLat(mjDest(mj.lat, mj.lon, qbBearing(mj.lat, mj.lon), (72 * mpp) / 1000));
}
// Peta berputar mengikuti kompas (v73): arah atas peta = arah atas layar HP (qbH, sudah dari utara sejati).
const mjFolOn = () => qbLive && qbH !== null && state.settings.mjPutar !== false;
function mjNorth() {
  const b = $('[data-act="mj-north"]');
  if (!b) return;
  const on = mjFolOn();
  const s = b.querySelector('.mj-ns');
  if (s) s.style.transform = `rotate(${(mjMap ? -mjMap.getBearing() : 0).toFixed(1)}deg)`;
  if (b.getAttribute('aria-pressed') !== String(on)) {
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Peta mengikuti arah HP — ketuk agar utara kembali di atas' : 'Putar peta mengikuti arah HP (menyalakan kompas)');
  }
}
function mjFollow(reset) {
  if (reset) mjRst = true;
  if (!mjMap || mjRaf) return;
  mjRaf = requestAnimationFrame(() => {
    mjRaf = 0;
    const map = mjMap, rst = mjRst;
    mjRst = false;
    if (!map) return;
    if (!map.getContainer().isConnected) { mjDrop(); return; }
    if (!mjReady) { mjRst = rst; return; }
    if (mjFolOn()) {
      if (Math.abs(((((qbH - map.getBearing()) % 360) + 540) % 360) - 180) > 0.2) map.setBearing(qbH);
    } else if (rst && map.getBearing() !== 0) map.easeTo({ bearing: 0, duration: 400 });
    mjNorth();
  });
}
function mjNorthTap() {
  if (mjFolOn()) { state.settings.mjPutar = false; saveState(); mjFollow(true); return; }
  state.settings.mjPutar = true;
  saveState();
  if (!qbLive) { qbToggle(); toast('Kompas dinyalakan: peta ikut berputar mengikuti arah HP.'); }
  mjFollow(true);
}
// Saat peta sedang mengikuti kompas, pindah langsung (animasi akan terpotong oleh putaran kompas).
function mjMove(lon, lat) {
  if (!mjMap) return;
  if (mjFolOn()) mjMap.jumpTo({ center: [lon, lat] });
  else mjMap.easeTo({ center: [lon, lat], duration: 400 });
}
function mjDrawList() {
  const box = $('#mj-list'), m = mj;
  if (!box || !m) return;
  if (m.st === 'idle' || m.st === 'load') { box.innerHTML = '<p class="mj-msg">Mencari masjid di sekitar…</p>'; return; }
  if (m.st === 'err') {
    box.innerHTML = '<div class="mj-msg"><p>Daftar masjid belum bisa dimuat. Periksa koneksi internet, lalu coba lagi — atau pakai tombol Google Maps di bawah.</p><button type="button" class="btn" data-act="mj-retry">Coba lagi</button></div>';
    return;
  }
  if (!m.list.length) { box.innerHTML = `<p class="mj-msg">Belum ada masjid yang tercatat di OpenStreetMap dalam jarak ${qbNum(m.r / 1000, 1)} km dari titik ini. Coba tombol Google Maps di bawah.</p>${mjPartHTML(m)}`; return; }
  const shown = Math.min(m.list.length, m.more ? MJ_MORE : MJ_SHOW);
  box.innerHTML = m.list.slice(0, shown).map((x, i) => `
      <div class="mj-it${i === m.sel ? ' sel' : ''}">
        <button type="button" class="mj-go" data-act="mj-sel" data-i="${i}"><span class="mj-n">${i + 1}</span><span class="mj-nm"><b>${esc(mjName(x))}</b><small>${mjJarak(x.d)} · ke arah ${qbArah(qbBearing(m.lat, m.lon, x.lat, x.lon))}</small></span></button>
        <a class="mj-rt" href="https://www.google.com/maps/dir/?api=1&amp;destination=${x.lat.toFixed(6)},${x.lon.toFixed(6)}" target="_blank" rel="noopener" aria-label="Rute ke ${esc(mjName(x))} (membuka Google Maps)">${icon('route')}<span>Rute</span></a>
      </div>`).join('')
    + (m.list.length > MJ_SHOW ? `<button type="button" class="mj-all" data-act="mj-more">${m.more ? 'Tampilkan lebih sedikit' : `Tampilkan ${Math.min(m.list.length, MJ_MORE) - MJ_SHOW} lainnya`}</button>` : '')
    + mjPartHTML(m);
}
// Pencarian di sekitar lokasi belum utuh: katakan apa adanya.
function mjPartHTML(m) {
  const d = m.done[0];
  if (!d || d.full) return '';
  if (d.fail) return '<div class="mj-msg mj-part"><p>Layanan data masjid sedang sibuk, jadi daftar ini mungkin belum lengkap.</p><button type="button" class="btn" data-act="mj-again">Cari lagi</button></div>';
  return '<p class="mj-msg mj-part">Daerah ini padat masjid: perbesar peta untuk memunculkan yang belum tampil.</p>';
}
function mjDraw() { mjDrawMap(); mjDrawList(); }
// Perbesaran awal: lokasi di tengah, beberapa masjid terdekat ikut terlihat.
function mjFit() {
  const el = $('#mj-map'), m = mj;
  if (!el || !m) return;
  m.c = [m.lat, m.lon];
  const far = m.list[Math.min(m.list.length, 4) - 1];
  if (!far) m.z = 14;
  else {
    const half = 0.42 * Math.min(el.clientWidth || 320, el.clientHeight || 240);
    m.z = Math.max(12, Math.min(16.5, Math.log2((78271.517 * Math.cos(m.lat * qbRad) * half) / Math.max(far.d, 60))));
  }
  m.moved = false;
  if (mjMap && mjReady) mjMap.jumpTo({ center: [m.c[1], m.c[0]], zoom: m.z });
}
// Kotak pencarian dibulatkan ke kisi 0,01° (± 1 km), jadi yang dikirim perkiraan wilayah, bukan titik tepatnya.
const mjGrid = (b) => ({ w: Math.floor(b.w * 100) / 100, s: Math.floor(b.s * 100) / 100, e: Math.ceil(b.e * 100) / 100, n: Math.ceil(b.n * 100) / 100 });
function mjBox(lat, lon, R) {
  const dy = R / 111320, dx = R / (111320 * Math.cos(lat * qbRad));
  return mjGrid({ w: lon - dx, s: lat - dy, e: lon + dx, n: lat + dy });
}
const mjIn = (a, b) => a.w >= b.w && a.e <= b.e && a.s >= b.s && a.n <= b.n; // a di dalam b
async function mjFetch(url, ms) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const res = await fetch(url, { signal: ac.signal });
    if (!res.ok) throw new Error(String(res.status));
    return await res.text();
  } finally { clearTimeout(t); }
}
// Overpass: semua masjid/musala OSM di kotak b — tempat ibadah Muslim, bangunan masjid, dan tempat ibadah tanpa
// keterangan agama yang namanya jelas masjid/musala. Jawaban CSV ringkas: jenis, id, lat, lon, nama.
function mjOvQ(b) {
  const bb = `${b.s},${b.w},${b.n},${b.e}`;
  return `[out:csv(::type,::id,::lat,::lon,name;false)][timeout:25];(`
    + `nwr["amenity"="place_of_worship"]["religion"="muslim"](${bb});`
    + `nwr["building"="mosque"](${bb});`
    + `nwr["amenity"="place_of_worship"][!"religion"]["name"~"^(masjid|mesjid|mush?[ao]ll?ah?|musola|surau|langgar|meunasah)",i](${bb});`
    + `);out center ${MJ_MAXN};`;
}
async function mjOver(s, b) {
  const url = `${s.u}?data=${encodeURIComponent(mjOvQ(b))}`;
  let txt = null, err = null;
  for (let k = 0; k < 2 && txt === null; k++) {
    if (k) await new Promise((r) => setTimeout(r, 2500));
    try {
      const t = await mjFetch(url, s.ms);
      if (/^\s*</.test(t)) throw new Error('halaman galat'); // server menjawab 200 tetapi berisi pesan galat
      txt = t;
    } catch (e) {
      err = e;
      if (e && e.name === 'AbortError') break; // terlalu lama: tidak diulang
    }
  }
  if (txt === null) throw err || new Error('gagal');
  const list = [];
  for (const ln of txt.split('\n')) {
    const f = ln.split('\t');
    if (f.length < 4) continue;
    const lat = parseFloat(f[2]), lon = parseFloat(f[3]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    list.push({ id: `${f[0].charAt(0)}${f[1]}`, n: f.slice(4).join(' '), lat, lon });
  }
  return { list, cut: list.length >= MJ_MAXN };
}
// Photon (cadangan): paling banyak 2 permintaan sekaligus; sesudah gagal, jeda 45 detik.
let mjRun = 0;
const mjWaitQ = [];
let mjCool = 0;
function mjSlot(fn) {
  return new Promise((res, rej) => {
    const go = () => {
      mjRun++;
      fn().then(res, rej).finally(() => { mjRun--; const nx = mjWaitQ.shift(); if (nx) nx(); });
    };
    if (mjRun < 2) go(); else mjWaitQ.push(go);
  });
}
async function mjPhoton(k, b) {
  const cy = (b.s + b.n) / 2, cx = (b.w + b.e) / 2;
  const url = `${MJ_PHOTON}?q=${k}&limit=50&osm_tag=amenity:place_of_worship&bbox=${b.w.toFixed(4)},${b.s.toFixed(4)},${b.e.toFixed(4)},${b.n.toFixed(4)}`
    + `&lat=${cy.toFixed(2)}&lon=${cx.toFixed(2)}&location_bias_scale=0.1&zoom=16&lang=default`;
  const t = await mjSlot(() => (Date.now() < mjCool ? Promise.reject(new Error('jeda'))
    : mjFetch(url, 9000).catch((e) => { mjCool = Date.now() + 45000; throw e; })));
  const j = JSON.parse(t);
  if (!j || !Array.isArray(j.features)) throw new Error('bentuk');
  const out = [];
  for (const f of j.features) {
    const p = f.properties || {}, g = f.geometry && f.geometry.coordinates;
    if (!Array.isArray(g) || p.osm_value !== 'place_of_worship' || !MJ_NAMA.test(p.name || '')) continue; // hanya yang namanya jelas masjid/musala
    out.push({ id: `${String(p.osm_type || '').toLowerCase()}${p.osm_id}`, n: p.name, lat: g[1], lon: g[0] });
  }
  return out;
}
// Gabungkan hasil mentah ke daftar m (terurut dari yang terdekat ke lokasi pengguna).
function mjMerge(m, raw) {
  const selObj = m.sel >= 0 ? m.list[m.sel] : null;
  for (const x of raw) {
    if (!Number.isFinite(x.lat) || !Number.isFinite(x.lon)) continue;
    const n = String(x.n || '').trim().slice(0, 80);
    if (n && MJ_BUKAN.test(n)) continue; // jelas bukan masjid (salah tanda di data)
    const item = { id: x.id || '', n, lat: x.lat, lon: x.lon, d: qbDist(m.lat, m.lon, x.lat, x.lon) * 1000 };
    // Satu masjid bisa datang dari dua server, atau tercatat dua kali (titik + bangunan): buang yang sama/berimpit.
    const dup = m.list.find((o) => (item.id && o.id === item.id)
      || (Math.abs(o.lat - item.lat) < 0.0004 && Math.abs(o.lon - item.lon) < 0.0004
        && qbDist(o.lat, o.lon, item.lat, item.lon) * 1000 < 25 && (!o.n || !item.n || o.n.toLowerCase() === item.n.toLowerCase())));
    if (dup) { if (!dup.n && item.n) dup.n = item.n; continue; }
    m.list.push(item);
  }
  m.list.sort((p, q) => p.d - q.d);
  if (m.list.length > 800) m.list.length = 800;
  m.sel = selObj ? m.list.indexOf(selObj) : -1;
}
function mjSave(m) {
  try { sessionStorage.setItem(MJ_CACHE, JSON.stringify({ key: m.key, list: m.list, r: m.r, done: m.done })); } catch (e) { /* penuh */ }
}
let mjDrawT = 0;
function mjDrawSoon() {
  if (mjDrawT) return;
  mjDrawT = setTimeout(() => { mjDrawT = 0; mjDraw(); }, 80);
}
// Cari masjid di kotak b dan gabungkan ke m; jawaban tiap server langsung tampil.
// Hasil: { ok: ada yang menjawab, full: kotak ini terambil seluruhnya, fail: tidak ada server Overpass yang menjawab }.
async function mjArea(m, b, fit) {
  let first = true;
  const part = (raw) => {
    if (m !== mj) return;
    mjMerge(m, raw);
    m.st = 'ok';
    if (fit && first && !m.moved && m.list.length) { first = false; mjFit(); }
    mjDrawSoon();
  };
  // Server utama ditanya bersamaan; server cadangan (late) baru ditanya bila belum ada yang menjawab dalam 3 detik
  // atau semua server utama gagal.
  const srv = MJ_OVP.filter((s) => !s.box || mjIn(b, s.box));
  let won = false, early = srv.filter((s) => !s.late).length, wake = null;
  const gate = new Promise((r) => { wake = r; setTimeout(r, 3000); });
  if (!early) wake();
  const rs = await Promise.all(srv.map(async (s) => {
    if (s.late) { await gate; if (won) return null; }
    try {
      const r = await mjOver(s, b);
      won = true;
      wake();
      part(r.list);
      return r;
    } catch (e) {
      if (!s.late && --early <= 0) wake();
      return null;
    }
  }));
  const got = rs.filter(Boolean);
  if (got.length) return { ok: true, full: got.some((r) => !r.cut), fail: false };
  const ps = await Promise.all(MJ_KATA.map((k) => mjPhoton(k, b).then((l) => { part(l); return true; }, () => false)));
  return { ok: ps.some(Boolean), full: false, fail: true };
}
async function mjLoad() {
  const m = mj;
  if (!m || m.st === 'load') return;
  m.st = 'load';
  mjDrawList();
  let hit = null;
  try { hit = JSON.parse(sessionStorage.getItem(MJ_CACHE) || 'null'); } catch (e) { /* abaikan */ }
  if (hit && hit.key === m.key && Array.isArray(hit.list)) {
    m.list = hit.list; m.r = hit.r; m.sel = -1;
    m.done = Array.isArray(hit.done) ? hit.done.filter((d) => d && d.b) : [];
    m.st = 'ok';
    mjFit();
    mjDraw();
    return;
  }
  let any = false;
  for (const [R, z] of [[1500, 13], [5000, 11]]) {
    const b = mjBox(m.lat, m.lon, R);
    const r = await mjArea(m, b, true);
    if (m !== mj) return; // lokasi berganti selagi memuat
    if (!r.ok) break;
    any = true;
    m.r = R;
    m.done.push({ b, z, full: r.full, fail: r.fail });
    if (m.list.length >= 5) break;
  }
  if (!any) {
    // "Cari lagi" yang gagal total: daftar lama tetap dipakai, keterangannya tetap "belum lengkap".
    if (m.list.length) { m.st = 'ok'; m.done.unshift({ b: mjBox(m.lat, m.lon, 1500), z: 13, full: false, fail: true }); mjDraw(); return; }
    m.st = 'err'; mjDrawList(); return;
  }
  m.st = 'ok';
  mjSave(m);
  if (!m.moved) mjFit();
  mjDraw();
}
// Peta digeser/diperbesar ke area yang belum dicari: cari masjid di area yang tampak.
let mjSoonT = 0;
function mjSoon() {
  clearTimeout(mjSoonT);
  mjSoonT = setTimeout(mjNeed, 800);
}
async function mjNeed() {
  const m = mj, map = mjMap;
  if (!m || !map || !mjReady || m.st !== 'ok') return;
  const z = map.getZoom();
  if (z < MJ_ZCARI) return;
  if (m.busy) { mjSoon(); return; }
  const bd = map.getBounds();
  const view = { w: bd.getWest(), s: bd.getSouth(), e: bd.getEast(), n: bd.getNorth() };
  if (m.done.some((d) => mjIn(view, d.b) && (d.full || z <= d.z))) return;
  // Sedikit lebih luas dari yang tampak, supaya geseran kecil berikutnya tidak perlu mencari lagi.
  const px = (view.e - view.w) * 0.25, py = (view.n - view.s) * 0.25;
  const b = mjGrid({ w: view.w - px, s: view.s - py, e: view.e + px, n: view.n + py });
  m.busy = true;
  const chip = $('#mj-busy');
  if (chip) chip.hidden = false;
  let r = { ok: false, full: false, fail: true };
  try { r = await mjArea(m, b, false); } catch (e) { /* abaikan */ }
  m.busy = false;
  const chip2 = $('#mj-busy');
  if (chip2) chip2.hidden = true;
  if (m !== mj || !r.ok) return;
  m.done.push({ b, z, full: r.full, fail: r.fail });
  if (m.done.length > 40) m.done.splice(1, 1); // kotak pertama (sekitar lokasi) dipertahankan
  mjSave(m);
}
function mjInit() {
  const L = state.settings.lokasi, el = $('#mj-map');
  if (!el) { mjDrop(); return; }
  if (!L || !state.settings.mjOn) return;
  const key = mjKey(L);
  if (!mj || mj.key !== key) mj = { key, lat: L.lat, lon: L.lon, st: 'idle', list: [], r: 0, c: [L.lat, L.lon], z: 14, sel: -1, more: false, big: false, done: [], moved: false, busy: false };
  mj.big = false;
  mjDrop(); // wadah peta lama sudah diganti
  el.addEventListener('gesturestart', (e) => e.preventDefault()); // iPhone/iPad: halaman tidak ikut diperbesar
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (mjMap && mjReady) { mjMap.resize(); mjQbl(); } }).observe(el);
  mjDrawList();
  const go = () => { mjMake(); if (mj && mj.st === 'idle') mjLoad(); };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '300px' });
    io.observe(el);
  } else go();
}
function mjSel(i) {
  const m = mj;
  if (!m || !m.list[i]) return;
  m.sel = m.sel === i ? -1 : i;
  if (m.sel >= 0) {
    const x = m.list[i];
    m.moved = true;
    if (i >= MJ_SHOW && i < MJ_MORE) m.more = true;
    mjMove(x.lon, x.lat);
  }
  mjDraw();
}
function mjZoom(d) {
  if (!mjMap || !mj) return;
  mj.moved = true;
  const z = Math.max(MJ_ZMIN, Math.min(MJ_ZMAX, Math.round(mjMap.getZoom()) + d));
  if (mjFolOn()) mjMap.jumpTo({ zoom: z });
  else mjMap.easeTo({ zoom: z, duration: 250 });
}
function mjBig() {
  const el = $('#mj-map');
  if (!el || !mj) return;
  mj.big = !mj.big;
  el.classList.toggle('big', mj.big);
  const b = $('[data-act="mj-big"]', el);
  if (b) { b.setAttribute('aria-pressed', String(mj.big)); b.setAttribute('aria-label', mj.big ? 'Kecilkan peta' : 'Besarkan peta agar bisa digeser satu jari'); }
  if (mjMap) { if (mj.big) mjMap.cooperativeGestures.disable(); else mjMap.cooperativeGestures.enable(); }
  if (mj.big) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
// Pindah halaman: lepaskan peta yang wadahnya sudah tidak tampil.
window.addEventListener('hashchange', () => setTimeout(() => { if (mjMap && !mjMap.getContainer().isConnected) mjDrop(); }, 0));
// Gambar ulang kedua kartu (lokasi berganti / peta dinyalakan-dimatikan).
function kbRedraw() {
  const q = $('#qb-box'), m = $('#mj-box');
  if (q) { q.innerHTML = qbHTML(); if (qbLive) qbStart(); }
  if (m) { m.innerHTML = mjHTML(); mjInit(); }
}

/* Halaman jadwal & kalender */
let wsCal = null; // { hy, hm } bulan Hijriah yang tampil
let wsSel = null; // dayNum tanggal terpilih di kalender
function renderWaktu(seq) {
  document.title = "Jadwal Shalat & Kalender — Al-Qur'anku";
  if (!hasFalak()) { app.innerHTML = errorBox('Modul hisab belum termuat.'); return; }
  const L = state.settings.lokasi;
  const I = wsInfo();
  wsCal = { hy: I.h.y, hm: I.h.m };
  wsSel = null;
  app.innerHTML = `
    <header class="topbar">
      <a class="icon-btn" href="${navBack()}" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1>Jadwal Shalat &amp; Kalender</h1><p>${L ? esc(L.nama) : 'Lokasi belum diatur'}</p></div>
      <button class="icon-btn" data-act="ws-loc" aria-label="Ganti lokasi">${icon('pin')}</button>
    </header>
    <main class="wrap ws-page" id="ws-page">
      <section class="ws-today" id="ws-today">${wsTodayHTML(I)}</section>
      <section class="ws-cal" id="ws-cal">${wsCalHTML(I)}</section>
      <footer class="app-foot"><p>${COPYRIGHT}</p></footer>
    </main>`;
  window.scrollTo(0, 0);
  wsStart();
}

function wsTodayHTML(I) {
  const L = state.settings.lokasi;
  const met = Falak.METODE[state.settings.wsMetode];
  const head = `
    <div class="ws-clock"><b id="ws-clock">${hhmm(I.n.min)}<small>:${pad2(I.n.sec)}</small></b> <span>${tzName(wsTz())}</span></div>
    <p class="ws-dates">${gregStr(I.n.y, I.n.m, I.n.d)}<br><b>${hijriStr(I.h)}</b>${I.malam ? ' <small>(tanggal baru sejak Maghrib)</small>' : ''}</p>`;
  if (!L) {
    return `${head}
      <div class="empty"><p>Atur lokasi untuk melihat jadwal shalat.</p>
        <button type="button" class="btn primary" data-act="ws-loc">${icon('pin')} Atur lokasi</button></div>`;
  }
  const todayH = Falak.hijri(I.n.y, I.n.m, I.n.d, hjAdj);
  const keys = (todayH.m === 9 ? ['imsak'] : []).concat(['subuh', 'terbit', 'dhuha', 'dzuhur', 'ashar', 'maghrib', 'isya']);
  const nextToday = I.next && I.next.dn === I.n.dn ? I.next.k : null;
  return `${head}
    ${I.next ? `<p class="ws-nextbig">${WS_LABEL[I.next.k]}${I.next.dn !== I.n.dn ? ' (besok)' : ''} dalam <b id="ws-left">${leftStr(I.left, true)}</b></p>` : ''}
    <div class="ws-list">${keys.map((k) => `
      <div class="ws-it${k === I.cur ? ' cur' : ''}${k === nextToday ? ' nx' : ''}${WS_WAJIB.includes(k) ? '' : ' minor'}">
        <span>${WS_LABEL[k]}${k === I.cur ? ` <small>berlangsung${wsUntil(I) ? ` · <span id="ws-until" class="hs-until${wsUntil(I).warn ? ' warn' : ''}">${wsUntil(I).txt}</span>` : ''}</small>` : ''}</span><b>${hhmm(I.j[k])}</b></div>`).join('')}
    </div>
    ${todayH.m === 9 ? '<p class="hint">Imsak: batas kehati-hatian 10 menit sebelum Subuh. Makan sahur tetap boleh sampai azan Subuh.</p>' : ''}
    <label class="field ws-met"><span>Metode hitung</span>
      <select id="ws-metode">${Object.entries(Falak.METODE).map(([k, v]) => `<option value="${k}" ${k === state.settings.wsMetode ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
    <p class="hint">${esc(met.ket)}. Ashar: bayangan 1× tinggi benda. ${L.gps ? 'Lokasi dari GPS perangkat.' : `${esc(L.nama)}${L.prov ? `, ${esc(L.prov)}` : ''}.`}</p>
    <details class="ws-month"><summary>Jadwal sebulan (${BLN[I.n.m - 1]} ${I.n.y})</summary>${wsMonthTable(I.n.y, I.n.m, I.n.dn)}</details>`;
}

function wsMonthTable(y, m, todayDn) {
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cols = ['subuh', 'terbit', 'dzuhur', 'ashar', 'maghrib', 'isya'];
  let rows = '';
  for (let d = 1; d <= days; d++) {
    const dn = Falak.dayNum(y, m, d);
    const j = wsJadwal(dn);
    rows += `<tr${dn === todayDn ? ' class="today"' : ''}><th>${d} <small>${HARI_S[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}</small></th>${cols.map((k) => `<td>${hhmm(j[k])}</td>`).join('')}</tr>`;
  }
  return `<div class="ws-tbl-wrap"><table class="ws-tbl"><thead><tr><th>Tgl</th>${cols.map((k) => `<th>${WS_LABEL[k]}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

// Tanda hari (puasa sunnah, hari raya, larangan puasa). dow: 0 = Ahad.
function hjTags(h, dow) {
  const { m, d } = h;
  if (m === 10 && d === 1) return [['raya', 'Idul Fitri — dilarang berpuasa']];
  if (m === 12 && d === 10) return [['raya', 'Idul Adha — dilarang berpuasa']];
  if (m === 12 && d >= 11 && d <= 13) return [['larang', `Hari Tasyriq (${d} Dzulhijjah) — dilarang berpuasa`]];
  if (m === 9) return [['wajib', `Puasa Ramadhan hari ke-${d}`]];
  const t = [];
  if (m === 12 && d === 9) t.push(['sunnah', 'Puasa Arafah']);
  if (m === 1 && d === 9) t.push(['sunnah', "Puasa Tasu'a"]);
  if (m === 1 && d === 10) t.push(['sunnah', 'Puasa Asyura']);
  if (m === 10 && d >= 2 && d <= 7) t.push(['sunnah', 'Puasa enam hari Syawal (boleh juga di hari lain bulan Syawal)']);
  if (d >= 13 && d <= 15) t.push(['sunnah', 'Puasa ayyamul bidh (tanggal 13, 14, 15)']);
  if (dow === 1) t.push(['sunnah', 'Puasa Senin']);
  if (dow === 4) t.push(['sunnah', 'Puasa Kamis']);
  return t;
}

function wsCalHTML(I) {
  if (!wsCal) wsCal = { hy: I.h.y, hm: I.h.m };
  const { hy, hm } = wsCal;
  const info = Falak.monthInfo(hy, hm, hjAdj);
  const first = Falak.ymdOfDayNum(info.start);
  const last = Falak.ymdOfDayNum(info.start + info.len - 1);
  const haram = [1, 7, 11, 12].includes(hm);
  const lead = new Date(Date.UTC(...[first[0], first[1] - 1, first[2]])).getUTCDay();
  if (wsSel === null || wsSel < info.start || wsSel >= info.start + info.len) {
    wsSel = I.n.dn >= info.start && I.n.dn < info.start + info.len ? I.n.dn : info.start;
  }
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span class="ws-d empty"></span>';
  for (let i = 0; i < info.len; i++) {
    const dn = info.start + i;
    const [y, m, d] = Falak.ymdOfDayNum(dn);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const tags = hjTags({ m: hm, d: i + 1 }, dow);
    const kinds = [...new Set(tags.map((t) => t[0]))];
    cells += `<button type="button" class="ws-d${dn === I.n.dn ? ' today' : ''}${dn === wsSel ? ' sel' : ''}${kinds.map((k) => ' k-' + k).join('')}${dow === 5 ? ' jum' : ''}" data-act="ws-day" data-dn="${dn}" aria-label="${i + 1} ${Falak.BULAN[hm - 1]}, ${gregStr(y, m, d)}">
      <b>${i + 1}</b><small>${d === 1 || i === 0 ? `${d} ${BLN3[m - 1]}` : d}</small>${kinds.length ? `<i>${kinds.map((k) => `<em class="dot-${k}"></em>`).join('')}</i>` : ''}</button>`;
  }
  // Rincian tanggal terpilih
  const [sy, sm, sd] = Falak.ymdOfDayNum(wsSel);
  const sh = Falak.hijri(sy, sm, sd, hjAdj);
  const stags = hjTags(sh, new Date(Date.UTC(sy, sm - 1, sd)).getUTCDay());
  const sj = wsJadwal(wsSel);
  const adj = hjAdj(hy, hm);
  const rawStart = Falak.ymdOfDayNum(info.start - adj);
  return `
    <div class="ws-cal-head">
      <button type="button" class="icon-btn" data-act="ws-cal-prev" aria-label="Bulan sebelumnya">${icon('chev-left')}</button>
      <div><h2>${Falak.BULAN[hm - 1]} ${hy} H${haram ? ' <span class="ws-haram">Bulan haram</span>' : ''}</h2>
        <p>${first[2]} ${BLN3[first[1] - 1]}${first[0] !== last[0] ? ` ${first[0]}` : ''} – ${last[2]} ${BLN3[last[1] - 1]} ${last[0]} · ${info.len} hari</p></div>
      <button type="button" class="icon-btn" data-act="ws-cal-next" aria-label="Bulan berikutnya">${icon('chev-right')}</button>
    </div>
    ${HJ_NOTE[hm] ? `<p class="ws-note">${esc(HJ_NOTE[hm])}</p>` : ''}
    <div class="ws-grid">${HARI_S.map((h) => `<span class="ws-wd">${h}</span>`).join('')}${cells}</div>
    <div class="ws-detail">
      <p><b>${sh.d} ${Falak.BULAN[sh.m - 1]} ${sh.y} H</b> · ${gregStr(sy, sm, sd)}</p>
      ${stags.length ? `<ul>${stags.map(([k, t]) => `<li class="tg-${k}">${esc(t)}</li>`).join('')}</ul>` : '<p class="hint">Tidak ada puasa khusus pada tanggal ini.</p>'}
      ${sj ? `<p class="hint">${WS_WAJIB.map((k) => `${WS_LABEL[k]} ${hhmm(sj[k])}`).join(' · ')}</p>` : ''}
      <p class="hint">Tanggal Hijriah dimulai saat Maghrib pada malam sebelumnya.</p>
    </div>
    <div class="ws-legend"><span><em class="dot-sunnah"></em>Puasa sunnah</span><span><em class="dot-wajib"></em>Puasa Ramadhan</span><span><em class="dot-raya"></em>Hari raya</span><span><em class="dot-larang"></em>Dilarang puasa</span></div>
    ${I.n.dn < info.start || I.n.dn >= info.start + info.len ? '<button type="button" class="btn ghost" data-act="ws-cal-today">Kembali ke bulan ini</button>' : ''}
    <div class="ws-adj">
      <p class="hint">Awal ${Falak.BULAN[hm - 1]} menurut hisab: <b>${gregStr(...rawStart)}</b> (kriteria MABIMS: tinggi hilal ≥ 3°, elongasi ≥ 6,4°).
        ${adj ? `Digeser ${adj > 0 ? '+1' : '−1'} hari menjadi <b>${gregStr(...first)}</b>.` : ''}
        Bila hasil rukyat/sidang isbat berbeda, geser awal bulan ini:</p>
      <div class="seg" role="group" aria-label="Koreksi awal bulan">
        <button type="button" class="${adj === -1 ? 'active' : ''}" data-act="ws-adj" data-v="-1">−1 hari</button>
        <button type="button" class="${adj === 0 ? 'active' : ''}" data-act="ws-adj" data-v="0">Sesuai hisab</button>
        <button type="button" class="${adj === 1 ? 'active' : ''}" data-act="ws-adj" data-v="1">+1 hari</button>
      </div>
    </div>`;
}

// Detak: perbarui jam & hitung mundur; gambar ulang saat waktu shalat/tanggal berganti.
let wsTimer = null, wsSig = '';
function wsStart() {
  wsSig = '';
  clearInterval(wsTimer);
  wsTick();
  wsTimer = setInterval(wsTick, 1000);
}
function wsTick() {
  const card = $('#ws-home'), page = $('#ws-page');
  if (!card && !page) { clearInterval(wsTimer); wsTimer = null; return; }
  const I = wsInfo();
  const sig = `${I.n.dn}|${I.malam}|${I.cur}|${I.next && I.next.k}|${I.h.d}|${state.settings.wsMetode}|${JSON.stringify(state.settings.lokasi)}`;
  if (wsSig && sig !== wsSig) { wsSig = sig; wsRefresh(); return; }
  wsSig = sig;
  const lf = $('#ws-left');
  if (lf) lf.textContent = leftStr(I.left, !!page);
  const un = $('#ws-until'), u = wsUntil(I);
  if (un && u) { un.textContent = u.txt; un.classList.toggle('warn', u.warn); }
  const ck = $('#ws-clock');
  if (ck) ck.innerHTML = `${hhmm(I.n.min)}<small>:${pad2(I.n.sec)}</small>`;
}
// Gambar ulang bagian jadwal (kartu beranda atau halaman jadwal) tanpa memuat ulang halaman.
function wsRefresh() {
  wsJCache.clear();
  const card = $('#ws-home');
  if (card) {
    card.innerHTML = wsHomeHTML();
    hcDraw();
    const pz = $('#pz-box');
    if (pz) pz.innerHTML = pzHTML();
    wsStart();
    return;
  }
  const page = $('#ws-page');
  if (page) {
    const I = wsInfo();
    const open = $('.ws-month', page) && $('.ws-month', page).open;
    $('#ws-today').innerHTML = wsTodayHTML(I);
    if (open && $('.ws-month', page)) $('.ws-month', page).open = true;
    $('#ws-cal').innerHTML = wsCalHTML(I);
    const tp = $('.topbar .top-title p');
    if (tp) tp.textContent = state.settings.lokasi ? state.settings.lokasi.nama : 'Lokasi belum diatur';
    wsSig = '';
    if (!wsTimer) wsStart();
  }
}
function wsCalMove(delta) {
  let { hy, hm } = wsCal;
  hm += delta;
  if (hm < 1) { hm = 12; hy--; } else if (hm > 12) { hm = 1; hy++; }
  wsCal = { hy, hm };
  wsSel = null;
  $('#ws-cal').innerHTML = wsCalHTML(wsInfo());
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'rk-target') {
    const m = +e.target.value;
    if (!RK_TARGETS.includes(m)) return;
    state.settings.rkTarget = m;
    saveState();
    rkRefresh();
    return;
  }
  if (e.target.id !== 'ws-metode') return;
  if (!Falak.METODE[e.target.value]) return;
  state.settings.wsMetode = e.target.value;
  saveState();
  wsRefresh();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && wsTimer) { wsSig = ''; wsTick(); } });

/* Pilih lokasi: GPS atau daftar kabupaten/kota */
let kotaLoad = null;
function loadKota() {
  if (window.KOTA) return Promise.resolve(window.KOTA);
  if (!kotaLoad) {
    kotaLoad = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = `kota.js?v=${APP_VERSION.slice(1)}`;
      s.onload = () => (window.KOTA ? res(window.KOTA) : rej(new Error('kosong')));
      s.onerror = () => { kotaLoad = null; rej(new Error('gagal')); };
      document.head.appendChild(s);
    });
  }
  return kotaLoad;
}
function wsLocOpen() {
  let dlg = $('#ws-dlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'ws-dlg';
    dlg.setAttribute('aria-label', 'Lokasi jadwal shalat');
    document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }
  const L = state.settings.lokasi;
  dlg.innerHTML = `
    <form method="dialog" class="sheet">
      <div class="sheet-head"><h2>Lokasi jadwal shalat</h2>
        <button class="icon-btn" value="close" aria-label="Tutup">${icon('close')}</button></div>
      ${L ? `<p class="hint">Sekarang: <b>${esc(L.nama)}</b>${L.prov ? `, ${esc(L.prov)}` : ''} · ${tzName(L.tz)}</p>` : ''}
      <button type="button" class="btn primary ws-gps" data-act="ws-gps">${icon('locate')} Pakai lokasi saya (GPS)</button>
      <p class="hint" id="ws-gps-msg"></p>
      <label class="search">${icon('search')}
        <input id="ws-q" type="search" placeholder="Cari kabupaten/kota atau provinsi" autocomplete="off" aria-label="Cari kabupaten/kota"></label>
      <div class="list ws-kota" id="ws-kota"><div class="loading">Memuat daftar kota…</div></div>
      <p class="hint">Lokasi hanya disimpan di perangkat ini. Jadwal dihitung di perangkat, tanpa internet.</p>
    </form>`;
  dlg.showModal();
  const q = $('#ws-q', dlg);
  loadKota().then((K) => {
    const draw = () => {
      const qn = norm(q.value);
      const hit = [];
      for (let i = 0; i < K.length && hit.length < 80; i++) {
        if (!qn || norm(K[i][0]).includes(qn) || norm(K[i][1]).includes(qn) || norm(K[i][0].replace(/^(Kab\.|Kota) /, '')).startsWith(qn)) hit.push(i);
      }
      $('#ws-kota', dlg).innerHTML = hit.length ? hit.map((i) => `
        <button type="button" class="row" data-act="ws-pick" data-i="${i}">
          <span class="row-main"><strong>${esc(K[i][0])}</strong><small>${esc(K[i][1])} · ${tzName(K[i][4])}</small></span></button>`).join('')
        + (qn ? '' : '<p class="hint ws-more">Ketik nama untuk mencari 500+ kabupaten/kota lainnya.</p>')
        : '<div class="empty"><p>Tidak ditemukan.</p></div>';
    };
    draw();
    q.addEventListener('input', draw);
  }).catch(() => { $('#ws-kota', dlg).innerHTML = '<div class="empty"><p>Daftar kota belum bisa dimuat. Periksa koneksi internet.</p></div>'; });
}
function wsSetLokasi(L) {
  state.settings.lokasi = L;
  saveState();
  const d = $('#ws-dlg');
  if (d && d.open) d.close();
  toast(`Lokasi: ${L.nama}`);
  const sd = $('#settings');
  if (sd && sd.open) openSettings();
  if ($('#ws-home') || $('#ws-page')) wsRefresh();
  kbRedraw();
}
function wsPick(i) {
  const k = window.KOTA && window.KOTA[i];
  if (!k) return;
  wsSetLokasi({ nama: k[0], prov: k[1], lat: k[2], lon: k[3], tz: k[4], elev: k[5], ...(k[6] === 1 ? { tw: true } : {}) });
}
function wsGps() {
  const msg = $('#ws-gps-msg');
  if (!navigator.geolocation) { if (msg) msg.textContent = 'Perangkat ini tidak mendukung GPS. Pilih kota dari daftar.'; return; }
  if (msg) msg.textContent = 'Mencari lokasi…';
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const lat = +pos.coords.latitude.toFixed(3), lon = +pos.coords.longitude.toFixed(3);
    let near = null;
    try {
      const K = await loadKota();
      let best = Infinity;
      for (const k of K) {
        const dl = (k[2] - lat) * 111, dx = (k[3] - lon) * 111 * Math.cos(lat * Math.PI / 180);
        const dist = Math.hypot(dl, dx);
        if (dist < best) { best = dist; near = { k, dist }; }
      }
    } catch (e) { /* tanpa daftar kota */ }
    const inID = near && near.dist < 150;
    wsSetLokasi({
      nama: inID ? `Lokasi saya (dekat ${near.k[0]})` : 'Lokasi saya',
      prov: inID ? near.k[1] : '',
      lat, lon, gps: true,
      tz: inID ? near.k[4] : -new Date().getTimezoneOffset() / 60,
      ...(near && near.dist < 30 ? { elev: near.k[5], ...(near.k[6] === 1 ? { tw: true } : {}) } : {}),
    });
  }, (err) => {
    const m = $('#ws-gps-msg');
    if (!m) return;
    m.textContent = err.code === 1 ? 'Izin lokasi tidak diberikan. Pilih kota dari daftar di bawah.'
      : 'Lokasi belum didapat. Coba lagi, atau pilih kota dari daftar.';
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
}

/* ---------------- Rekap waktu membaca ----------------
   Waktu dicatat per hari (tanggal perangkat) dan per jenis:
   b = membaca (halaman mushaf / per ayat), m = mendengar murottal, t = tes hafalan & tajwid.
   Membaca & tes dihitung selama halamannya tampil dan layar disentuh dalam 5 menit terakhir;
   murottal dihitung selama berbunyi (saat itu waktunya masuk "mendengar", bukan "membaca").
   Halaman terhitung dibaca setelah tampil ≥ 20 detik (sekali per hari) dan ikut kemajuan khatam.
   Penghitungan memakai "contoh lalu tahan": selang sejak detak terakhir dihitung untuk keadaan
   pada detak terakhir itu; detak tiap 5 detik + setiap pindah halaman, murottal berubah, atau layar
   kembali tampil. */
const RK_IDLE = 5 * 60e3; // batas diam
const RK_PAGE_MS = 20e3; // halaman terhitung dibaca
const RK_KINDS = [['b', 'Membaca'], ['m', 'Mendengar murottal'], ['t', 'Tahfidz, tes & permainan']];
// Halaman awal tiap juz Mushaf Madinah 604 halaman (cadangan bila data tata letak belum termuat).
const RK_JUZ_PAGES = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
const RK_HJ3 = ['Muh', 'Saf', 'RAw', 'RAk', 'JAw', 'JAk', 'Raj', 'Sya', 'Ram', 'Syw', 'Dzq', 'Dzh'];
const rkDn = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
const rkYmd = (dn) => { const t = new Date(dn * 864e5); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
const rkKeyOfDn = (dn) => { const [y, m, d] = rkYmd(dn); return `${y}-${pad2(m)}-${pad2(d)}`; };
const rkDnOfKey = (k) => rkDn(+k.slice(0, 4), +k.slice(5, 7), +k.slice(8, 10));
const rkKeyOfTime = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const rkTodayDn = () => rkDnOfKey(rkKeyOfTime(Date.now()));
const rkDay = (dn) => state.rekap.d[rkKeyOfDn(dn)] || null;
const rkTot = (r) => (r ? (r.b || 0) + (r.m || 0) + (r.t || 0) : 0);
const rkDateStr = (t) => { const d = new Date(t); return `${d.getDate()} ${BLN3[d.getMonth()]} ${d.getFullYear()}`; };
function rkDur(s, short) {
  s = Math.round(s || 0);
  if (s < 60) return s ? (short ? '<1 mnt' : 'kurang dari 1 menit') : (short ? '0' : '0 menit');
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (short) return h ? `${h} j${m ? ` ${m} m` : ''}` : `${m} mnt`;
  return h ? `${h} jam${m ? ` ${m} menit` : ''}` : `${m} menit`;
}

/* Pencatat */
let rkLastAct = Date.now(), rkLastTick = Date.now(), rkKind = null, rkVis = [];
let rkFrac = {}, rkPageMs = new Map(), rkPageDay = '', rkSavedAt = 0, rkDirty = false;
let rkWhere = null, rkWhereKind = '', rkLive = null;
const rkListening = () => MR.on && MR.playing && !MR.ended;
function rkKindNow() {
  if (rkListening()) return 'm';
  if (document.hidden || Date.now() - rkLastAct > RK_IDLE) return null;
  if (current) return 'b';
  if (pageCur) return pageCur.hafal ? 't' : 'b';
  if (tq || gm || tfS) return 't';
  return null;
}
// Halaman yang sedang tampil (untuk "halaman dibaca"): halaman mushaf, atau halaman ayat teratas di tampilan per ayat.
function rkVisNow() {
  if (document.hidden) return [];
  // current didahulukan: pageCur bisa masih berisi halaman mushaf sebelumnya saat tampilan per ayat.
  if (!current) return pageCur && !pageCur.hafal ? pageCur.ps || [pageCur.p] : [];
  const kind = layoutKind();
  if (rkWhereKind !== kind) {
    rkWhereKind = kind;
    rkWhere = null;
    getLayout(kind).then((l) => { if (rkWhereKind === kind) rkWhere = l.where; }).catch(() => { rkWhereKind = ''; });
  }
  if (!rkWhere) return [];
  const els = $$('.ayat[data-ayat]');
  let lo = 0, hi = els.length - 1, best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (els[mid].getBoundingClientRect().bottom > 90) { best = mid; hi = mid - 1; } else lo = mid + 1;
  }
  if (best < 0 || els[best].getBoundingClientRect().top > innerHeight) return [];
  const pg = rkWhere.get(`${current.n}:${els[best].dataset.ayat}`);
  return pg ? [pg] : [];
}
function rkTick() {
  const now = Date.now();
  if (rkKind) {
    let end = Math.min(now, rkLastTick + (rkKind === 'm' ? 600e3 : RK_IDLE));
    if (rkKind !== 'm') end = Math.min(end, rkLastAct + RK_IDLE);
    if (end > rkLastTick) {
      rkAdd(rkKind, rkLastTick, end);
      if (rkVis.length) rkDwell(rkVis, end - rkLastTick, end);
    }
  }
  rkLastTick = now;
  rkKind = rkKindNow();
  rkVis = rkKind === 'b' || rkKind === 'm' ? rkVisNow() : [];
  if (rkDirty && now - rkSavedAt > 30e3) rkSave();
  if (rkLive) rkLive();
}
function rkRec(key) {
  return state.rekap.d[key] || (state.rekap.d[key] = { b: 0, m: 0, t: 0, p: [] });
}
// Tambah selang [t0, t1) ke jenis kind, dibelah di tengah malam.
function rkAdd(kind, t0, t1) {
  while (t0 < t1) {
    const d = new Date(t0);
    const e = Math.min(t1, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime());
    const key = rkKeyOfTime(t0);
    const fk = key + kind;
    const ms = (rkFrac[fk] || 0) + (e - t0);
    const s = Math.floor(ms / 1000);
    if (Object.keys(rkFrac).length > 12) rkFrac = {};
    rkFrac[fk] = ms - s * 1000;
    if (s > 0) {
      const r = rkRec(key);
      r[kind] = Math.min(86400, (r[kind] || 0) + s);
      rkDirty = true;
    }
    t0 = e;
  }
}
function rkDwell(pages, ms, at) {
  const key = rkKeyOfTime(at);
  if (rkPageDay !== key) { rkPageDay = key; rkPageMs.clear(); }
  const share = ms / pages.length;
  for (const p of pages) {
    const before = rkPageMs.get(p) || 0;
    rkPageMs.set(p, before + share);
    if (before < RK_PAGE_MS && before + share >= RK_PAGE_MS) rkMarkPage(key, p);
  }
}
function rkMarkPage(key, p) {
  const r = rkRec(key);
  if (!r.p.includes(p)) { r.p.push(p); r.p.sort((a, b) => a - b); rkDirty = true; }
  const kh = state.rekap.kh;
  if (kh.p.includes(p)) return;
  kh.p.push(p);
  kh.p.sort((a, b) => a - b);
  rkDirty = true;
  if (kh.p.length >= 604) {
    kh.n += 1;
    kh.h.push({ s: kh.s, e: Date.now() });
    kh.p = [];
    kh.s = Date.now();
    rkSave();
    toast(`Alhamdulillah, khatam ke-${kh.n} selesai.`, 5000);
  }
}
function rkSave() {
  rkSavedAt = Date.now();
  rkDirty = false;
  saveState();
}
function rkActive() {
  const now = Date.now();
  if (now - rkLastAct > RK_IDLE) { rkTick(); rkLastAct = now; rkTick(); } else rkLastAct = now;
}
['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach((ev) => addEventListener(ev, rkActive, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => {
  rkTick();
  if (document.hidden) { if (rkDirty) rkSave(); } else { rkLastAct = Date.now(); rkTick(); }
});
addEventListener('pagehide', () => { rkTick(); if (rkDirty) rkSave(); });
setInterval(rkTick, 5000);

// Hari beruntun: hari dengan waktu ≥ 1 menit berturut-turut sampai hari ini (atau kemarin bila hari ini belum).
function rkStreak() {
  const on = (dn) => rkTot(rkDay(dn)) >= 60;
  const today = rkTodayDn();
  let cur = 0;
  for (let d = on(today) ? today : today - 1; on(d); d--) cur++;
  const dns = Object.keys(state.rekap.d).filter((k) => rkTot(state.rekap.d[k]) >= 60).map(rkDnOfKey).sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const x of dns) { run = prev !== null && x === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = x; }
  return { cur, best: Math.max(best, cur) };
}

// Cincin kemajuan target. pct null = tanpa target.
function rkRing(pct, done, size = 84) {
  const C = 2 * Math.PI * 34;
  const fill = pct === null ? 0 : Math.max(0, Math.min(1, pct));
  return `<span class="rk-ring${done ? ' done' : ''}" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 80 80" aria-hidden="true"><circle class="bg" cx="40" cy="40" r="34"/>${fill ? `<circle class="fg" cx="40" cy="40" r="34" stroke-dasharray="${(C * fill).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 40 40)"/>` : ''}</svg>
    <span>${pct === null ? icon('book') : done ? icon('check') : `${Math.floor(fill * 100)}%`}</span></span>`;
}

/* Kartu di beranda */
function rkCardHTML() {
  const tot = rkTot(rkDay(rkTodayDn()));
  const tgm = state.settings.rkTarget;
  const st = rkStreak();
  const kh = state.rekap.kh;
  return `
    <a class="rk-card" href="#/rekap" aria-label="Rekap membaca">
      ${rkRing(tgm ? tot / (tgm * 60) : null, tgm && tot >= tgm * 60, 46)}
      <span class="rk-cm"><small>Bersama Al-Qur'an hari ini</small>
        <b>${rkDur(tot)}${tgm ? ` <span>dari ${tgm} menit</span>` : ''}</b>
        <span>${st.cur ? `${icon('flame')} ${st.cur} hari beruntun · ` : ''}Khatam ${Math.floor((kh.p.length / 604) * 100)}%</span></span>
      ${icon('chev-right')}
    </a>`;
}

/* Halaman rekap */
let rkView = { per: 'pekan', off: 0, sel: null };
function renderRekap(seq) {
  document.title = "Rekap Membaca — Al-Qur'anku";
  rkView.off = 0;
  rkView.sel = null;
  app.innerHTML = `
    <header class="topbar">
      <a class="icon-btn" href="${navBack()}" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1>Rekap Membaca</h1><p>Waktu bersama Al-Qur'an</p></div>
    </header>
    <main class="wrap rk-page">
      <section class="rk-box" id="rk-today">${rkTodayHTML()}</section>
      <section class="rk-box" id="rk-per">${rkPerHTML()}</section>
      <section class="rk-box" id="rk-kh">${rkKhHTML()}</section>
      <p class="hint rk-how">Waktu membaca dan tes dicatat selama halamannya tampil di layar dan layar disentuh dalam 5 menit terakhir.
        Waktu mendengar dicatat selama murottal berbunyi; saat itu waktunya masuk ke "Mendengar", bukan "Membaca".
        Halaman terhitung dibaca setelah tampil 20 detik, sekali per hari. Pekan dimulai hari Ahad.
        Rekap hanya disimpan di perangkat ini dan ikut cadangan (ekspor/impor di Pengaturan).</p>
      <footer class="app-foot"><p>${COPYRIGHT}</p></footer>
    </main>`;
  window.scrollTo(0, 0);
  let sig = rkTodaySig();
  rkLive = () => {
    const s = rkTodaySig();
    if (s === sig || !$('#rk-today')) return;
    sig = s;
    $('#rk-today').innerHTML = rkTodayHTML();
  };
  rkKhMap(seq);
}
const rkTodaySig = () => JSON.stringify([rkDay(rkTodayDn()), state.settings.rkTarget]);

function rkTodayHTML() {
  const dn = rkTodayDn();
  const r = rkDay(dn) || {};
  const tot = rkTot(r);
  const tgm = state.settings.rkTarget;
  const tg = tgm * 60;
  const st = rkStreak();
  const done = tg && tot >= tg;
  return `
    <div class="rk-head"><h2>Hari ini</h2><span>${gregStr(...rkYmd(dn))}</span></div>
    <div class="rk-today">
      ${rkRing(tg ? tot / tg : null, done)}
      <div class="rk-sum">
        <b class="rk-big">${rkDur(tot)}</b>
        <span class="rk-tgt${done ? ' ok' : ''}">${tg ? (done ? `${icon('check')} Target ${tgm} menit tercapai` : `Target ${tgm} menit · kurang ${rkDur(tg - tot)}`) : 'Tanpa target harian'}</span>
      </div>
    </div>
    <ul class="rk-kinds">${RK_KINDS.map(([k, l]) => `<li><i class="rk-dot rk-${k}"></i><span>${l}</span><b>${rkDur(r[k] || 0)}</b></li>`).join('')}</ul>
    <div class="rk-stats">
      <div><b>${(r.p || []).length}</b><small>halaman dibaca</small></div>
      <div><b>${st.cur}</b><small>hari beruntun</small></div>
      <div><b>${st.best}</b><small>beruntun terpanjang</small></div>
    </div>
    <label class="field rk-tg"><span>Target harian</span>
      <select id="rk-target">${RK_TARGETS.map((m) => `<option value="${m}" ${m === tgm ? 'selected' : ''}>${m ? `${m} menit` : 'Tanpa target'}</option>`).join('')}</select></label>`;
}

// Kelompok batang untuk periode yang tampil: { title, unit: 'day'|'month', items: [{ dn: [hari...], lbl, full, today }] }
function rkBuckets() {
  const v = rkView;
  const today = rkTodayDn();
  const hij = state.settings.rkKal === 'hijriah' && hasFalak();
  const range = (a, n) => Array.from({ length: n }, (_, i) => a + i);
  if (v.per === 'pekan') {
    const start = today - new Date(today * 864e5).getUTCDay() + v.off * 7;
    const [y1, m1, d1] = rkYmd(start), [y2, m2, d2] = rkYmd(start + 6);
    return {
      title: `${d1}${m1 !== m2 || y1 !== y2 ? ` ${BLN3[m1 - 1]}` : ''}${y1 !== y2 ? ` ${y1}` : ''} – ${d2} ${BLN3[m2 - 1]} ${y2}`,
      unit: 'day',
      items: range(start, 7).map((dn) => ({ dn: [dn], lbl: HARI_S[new Date(dn * 864e5).getUTCDay()], sub: rkYmd(dn)[2], full: gregStr(...rkYmd(dn)), today: dn === today })),
    };
  }
  if (v.per === 'bulan') {
    if (hij) {
      const h0 = Falak.hijri(...rkYmd(today), hjAdj);
      let hy = h0.y, hm = h0.m + v.off;
      while (hm < 1) { hm += 12; hy--; }
      while (hm > 12) { hm -= 12; hy++; }
      const mi = Falak.monthInfo(hy, hm, hjAdj);
      const [ya, ma, da] = rkYmd(mi.start), [yb, mb, db] = rkYmd(mi.start + mi.len - 1);
      return {
        title: `${Falak.BULAN[hm - 1]} ${hy} H`,
        sub: `${da} ${BLN3[ma - 1]}${ya !== yb ? ` ${ya}` : ''} – ${db} ${BLN3[mb - 1]} ${yb}`,
        unit: 'day',
        items: range(mi.start, mi.len).map((dn, i) => ({ dn: [dn], lbl: String(i + 1), full: `${i + 1} ${Falak.BULAN[hm - 1]} ${hy} H (${gregStr(...rkYmd(dn), true)})`, today: dn === today })),
      };
    }
    const [ty, tm] = rkYmd(today);
    let y = ty, m = tm + v.off;
    while (m < 1) { m += 12; y--; }
    while (m > 12) { m -= 12; y++; }
    const len = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return {
      title: `${BLN[m - 1]} ${y}`, unit: 'day',
      items: range(rkDn(y, m, 1), len).map((dn, i) => ({ dn: [dn], lbl: String(i + 1), full: gregStr(y, m, i + 1), today: dn === today })),
    };
  }
  if (hij) {
    const hy = Falak.hijri(...rkYmd(today), hjAdj).y + v.off;
    return {
      title: `${hy} H`, unit: 'month',
      items: range(1, 12).map((hm) => {
        const mi = Falak.monthInfo(hy, hm, hjAdj);
        return { dn: range(mi.start, mi.len), lbl: RK_HJ3[hm - 1], full: `${Falak.BULAN[hm - 1]} ${hy} H`, today: today >= mi.start && today < mi.start + mi.len };
      }),
    };
  }
  const y = rkYmd(today)[0] + v.off;
  return {
    title: String(y), unit: 'month',
    items: range(1, 12).map((m) => {
      const a = rkDn(y, m, 1), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return { dn: range(a, n), lbl: BLN3[m - 1], full: `${BLN[m - 1]} ${y}`, today: today >= a && today < a + n };
    }),
  };
}
// Jumlah untuk sekumpulan hari (hari yang belum tiba dilewati).
function rkAgg(dns, today) {
  const a = { b: 0, m: 0, t: 0, p: 0, days: 0, act: 0, hit: 0, fut: true };
  const tg = state.settings.rkTarget * 60;
  for (const dn of dns) {
    if (dn > today) continue;
    a.fut = false;
    a.days++;
    const r = rkDay(dn);
    if (!r) continue;
    a.b += r.b || 0; a.m += r.m || 0; a.t += r.t || 0; a.p += (r.p || []).length;
    const tt = rkTot(r);
    if (tt >= 60) a.act++;
    if (tg && tt >= tg) a.hit++;
  }
  a.tot = a.b + a.m + a.t;
  return a;
}
function rkPerHTML() {
  const v = rkView;
  const today = rkTodayDn();
  const B = rkBuckets();
  const aggs = B.items.map((it) => rkAgg(it.dn, today));
  const all = rkAgg(B.items.flatMap((it) => it.dn), today);
  const tgm = state.settings.rkTarget;
  const showKal = v.per !== 'pekan' && hasFalak();
  const sel = v.sel !== null && B.items[v.sel] ? v.sel : null;
  const nowLbl = { pekan: 'Pekan ini', bulan: 'Bulan ini', tahun: 'Tahun ini' }[v.per];
  // Skala sumbu: kelipatan rapi, paling sedikit 1 jam per bulan / 30 menit per hari, mencakup target harian.
  const max0 = Math.max(...aggs.map((a) => a.tot), B.unit === 'day' ? Math.max(tgm * 60, 1800) : 3600);
  const step = [300, 600, 900, 1800, 3600, 7200, 10800, 18000, 36000, 72000, 180000].find((s) => max0 / s <= 4) || 360000;
  const top = Math.ceil(max0 / step) * step;
  const grid = [];
  for (let x = step; x <= top; x += step) grid.push(x);
  const every = B.items.length > 14 ? 5 : 1;
  const tgPct = B.unit === 'day' && tgm ? ((tgm * 60) / top) * 100 : 0;
  const bars = B.items.map((it, i) => {
    const a = aggs[i];
    const h = a.tot ? Math.max(1.5, (a.tot / top) * 100) : 0;
    const segs = ['t', 'm', 'b'].filter((k) => a[k] > 0).map((k) => `<i class="rk-${k}" style="flex-grow:${a[k]}"></i>`).join('');
    const showLbl = every === 1 || i === 0 || (i + 1) % every === 0;
    return `<button type="button" class="rk-bar${i === sel ? ' sel' : ''}${it.today ? ' today' : ''}${a.fut ? ' fut' : ''}" data-act="rk-bar" data-i="${i}"
        aria-label="${esc(it.full)}: ${rkDur(a.tot)}" aria-pressed="${i === sel}" title="${esc(it.full)}: ${rkDur(a.tot)}">
        <span class="rk-col"><span class="rk-stack" style="height:${h.toFixed(2)}%">${segs}</span></span>
        <span class="rk-xl">${showLbl ? esc(it.lbl) : ''}${it.sub ? `<small>${it.sub}</small>` : ''}</span></button>`;
  }).join('');
  const d = sel !== null ? aggs[sel] : all;
  const dTitle = sel !== null ? B.items[sel].full : v.off ? B.title : `${nowLbl} · ${B.title}`;
  const oneDay = sel !== null && B.unit === 'day';
  return `
    <div class="seg rk-seg" role="group" aria-label="Periode">
      ${[['pekan', 'Pekan'], ['bulan', 'Bulan'], ['tahun', 'Tahun']].map(([k, l]) => `<button type="button" class="${k === v.per ? 'active' : ''}" data-act="rk-per" data-p="${k}" aria-pressed="${k === v.per}">${l}</button>`).join('')}
    </div>
    ${showKal ? `<div class="seg rk-seg rk-kal" role="group" aria-label="Kalender">
      ${[['hijriah', 'Hijriah'], ['masehi', 'Masehi']].map(([k, l]) => `<button type="button" class="${k === state.settings.rkKal ? 'active' : ''}" data-act="rk-kal" data-k="${k}" aria-pressed="${k === state.settings.rkKal}">${l}</button>`).join('')}
    </div>` : ''}
    <div class="ws-cal-head rk-nav">
      <button type="button" class="icon-btn" data-act="rk-prev" aria-label="Sebelumnya">${icon('chev-left')}</button>
      <div><b>${esc(B.title)}</b>${B.sub ? `<small>${esc(B.sub)}</small>` : ''}</div>
      <button type="button" class="icon-btn" data-act="rk-next" aria-label="Berikutnya" ${v.off >= 0 ? 'disabled' : ''}>${icon('chev-right')}</button>
    </div>
    <div class="rk-legend">${RK_KINDS.map(([k, l]) => `<span><i class="rk-dot rk-${k}"></i>${l}</span>`).join('')}${tgPct ? '<span><i class="rk-tline"></i>Target</span>' : ''}</div>
    <div class="rk-chart">
      <div class="rk-grid">${grid.map((x) => `<span style="bottom:${((x / top) * 100).toFixed(2)}%"><small>${rkDur(x, true)}</small></span>`).join('')}
        ${tgPct ? `<span class="rk-tg-line" style="bottom:${tgPct.toFixed(2)}%"></span>` : ''}</div>
      <div class="rk-bars${B.items.length > 14 ? ' dense' : B.unit === 'month' ? ' yr' : ''}">${bars}</div>
    </div>
    <div class="rk-detail">
      <h3>${esc(dTitle)}</h3>
      <div class="rk-stats">
        <div><b>${rkDur(d.tot)}</b><small>total</small></div>
        ${oneDay ? `<div><b>${d.p}</b><small>halaman dibaca</small></div>
          <div><b>${tgm ? (d.tot >= tgm * 60 ? 'Tercapai' : 'Belum') : '–'}</b><small>target harian</small></div>`
        : `<div><b>${rkDur(d.days ? d.tot / d.days : 0)}</b><small>rata-rata per hari</small></div>
          <div><b>${d.act}<span>/${d.days}</span></b><small>hari membaca</small></div>
          ${tgm ? `<div><b>${d.hit}<span>/${d.days}</span></b><small>target tercapai</small></div>` : ''}
          <div><b>${d.p}</b><small>halaman dibaca</small></div>`}
      </div>
      <ul class="rk-kinds">${RK_KINDS.map(([k, l]) => `<li><i class="rk-dot rk-${k}"></i><span>${l}</span><b>${rkDur(d[k])}</b></li>`).join('')}</ul>
      ${sel !== null ? '<button type="button" class="btn rk-unsel" data-act="rk-bar" data-i="-1">Lihat jumlah seluruh periode</button>' : '<p class="hint">Ketuk batang untuk melihat rinciannya.</p>'}
    </div>
    ${v.off ? `<button type="button" class="btn rk-now" data-act="rk-now">Kembali ke ${nowLbl.toLowerCase()}</button>` : ''}
    <details class="ws-month rk-tbl"><summary>Tabel</summary><div class="ws-tbl-wrap"><table class="ws-tbl">
      <thead><tr><th>${B.unit === 'day' ? 'Tanggal' : 'Bulan'}</th><th>Total</th><th>Baca</th><th>Dengar</th><th>Tes</th><th>Hal.</th></tr></thead>
      <tbody>${B.items.map((it, i) => { const a = aggs[i]; return a.fut ? '' : `<tr${it.today ? ' class="today"' : ''}><td>${esc(B.unit === 'day' && v.per === 'pekan' ? `${it.lbl} ${it.sub}` : it.lbl)}</td><td>${rkDur(a.tot, true)}</td><td>${rkDur(a.b, true)}</td><td>${rkDur(a.m, true)}</td><td>${rkDur(a.t, true)}</td><td>${a.p}</td></tr>`; }).join('')}</tbody>
    </table></div></details>`;
}
function rkRefresh() {
  if ($('#rk-today')) $('#rk-today').innerHTML = rkTodayHTML();
  if ($('#rk-per')) $('#rk-per').innerHTML = rkPerHTML();
}

/* Kemajuan khatam */
function rkKhHTML() {
  const kh = state.rekap.kh;
  const n = kh.p.length;
  const pct = (n / 604) * 100;
  return `
    <div class="rk-head"><h2>Kemajuan khatam</h2><span>Putaran ke-${kh.n + 1}</span></div>
    <p class="rk-khnum"><b>${n}</b> dari 604 halaman <span>(${pct > 0 && pct < 10 ? String(Math.floor(pct * 10) / 10).replace('.', ',') : Math.floor(pct)}%)</span></p>
    <div class="rk-pbar" role="progressbar" aria-valuemin="0" aria-valuemax="604" aria-valuenow="${n}" aria-label="Kemajuan khatam"><i style="width:${pct.toFixed(2)}%"></i></div>
    <p class="hint">Mulai ${rkDateStr(kh.s)}${n < 604 ? ` · ${604 - n} halaman lagi` : ''}. Ketuk kotak halaman untuk membukanya.</p>
    <div class="rk-map" id="rk-map"><div class="loading">Memuat…</div></div>
    <div class="rk-maplg"><span><i class="rk-c on"></i>Sudah dibaca</span><span><i class="rk-c"></i>Belum</span></div>
    ${kh.h.length ? `<div class="rk-hist"><h3>Khatam yang sudah selesai</h3><ol>${kh.h.map((x) => `<li>${rkDateStr(x.s)} – ${rkDateStr(x.e)} <small>(${Math.max(1, Math.round((x.e - x.s) / 864e5))} hari)</small></li>`).join('')}</ol></div>` : ''}
    <button type="button" class="btn" data-act="rk-kh-reset">Mulai putaran baru</button>`;
}
let rkJuzStarts = null;
async function rkKhMap(seq) {
  let starts = null;
  try {
    const L = await getLayout(layoutKind());
    starts = JUZ_START.map(([s, a]) => L.where.get(`${s}:${a}`));
  } catch (e) { /* pakai pembagian Mushaf Madinah */ }
  if (seq !== routeSeq || !$('#rk-map')) return;
  if (!starts || starts.length !== 30 || starts.some((x, i) => !x || (i && x <= starts[i - 1]))) starts = RK_JUZ_PAGES;
  rkJuzStarts = starts;
  $('#rk-map').innerHTML = rkMapHTML(starts);
}
function rkMapHTML(starts) {
  const set = new Set(state.rekap.kh.p);
  return starts.map((p0, j) => {
    const p1 = j < 29 ? starts[j + 1] - 1 : 604;
    let done = 0;
    const cells = [];
    for (let p = p0; p <= p1; p++) {
      const on = set.has(p);
      if (on) done++;
      cells.push(`<a class="rk-c${on ? ' on' : ''}" href="#/hal/${p}" title="Halaman ${p}${on ? ' (sudah dibaca)' : ''}" aria-label="Halaman ${p}${on ? ', sudah dibaca' : ', belum dibaca'}"></a>`);
    }
    return `<div class="rk-juz${done === p1 - p0 + 1 ? ' full' : ''}"><span>Juz ${j + 1}</span><div>${cells.join('')}</div><small>${done}/${p1 - p0 + 1}</small></div>`;
  }).join('');
}
function rkKhReset() {
  const kh = state.rekap.kh;
  const msg = kh.p.length
    ? `Mulai putaran khatam baru? Kemajuan putaran ini (${kh.p.length} halaman) dikosongkan. Khatam yang sudah selesai tetap tercatat.`
    : 'Mulai putaran khatam baru dari hari ini?';
  if (!confirm(msg)) return;
  kh.p = [];
  kh.s = Date.now();
  rkPageMs.clear();
  rkSave();
  $('#rk-kh').innerHTML = rkKhHTML();
  $('#rk-map').innerHTML = rkMapHTML(rkJuzStarts || RK_JUZ_PAGES);
  toast('Putaran khatam baru dimulai');
}

// Gabungkan rekap dari cadangan: per hari diambil yang lebih besar (impor berulang tidak menggandakan),
// halaman digabung; khatam dengan awal yang sama digabung, selain itu dipakai yang lebih maju.
function rkMerge(raw) {
  const inc = cleanRekap(raw);
  let days = 0;
  for (const [k, v] of Object.entries(inc.d)) {
    const mine = state.rekap.d[k];
    if (!mine) { state.rekap.d[k] = v; days++; continue; }
    for (const x of ['b', 'm', 't']) mine[x] = Math.max(mine[x] || 0, v[x] || 0);
    mine.p = [...new Set([...(mine.p || []), ...v.p])].sort((a, b) => a - b);
  }
  const a = state.rekap.kh, b = inc.kh;
  const hist = [...a.h];
  for (const x of b.h) if (!hist.some((y) => y.s === x.s)) hist.push(x);
  hist.sort((x, y) => x.s - y.s);
  if (b.s === a.s) a.p = [...new Set([...a.p, ...b.p])].sort((x, y) => x - y);
  else if (b.n * 604 + b.p.length > a.n * 604 + a.p.length) { a.s = b.s; a.p = b.p; }
  a.h = hist;
  a.n = Math.max(a.n, b.n, hist.length);
  if (a.p.length >= 604) { a.n += 1; a.h.push({ s: a.s, e: Date.now() }); a.p = []; a.s = Date.now(); }
  return days;
}

function switchView(view) {
  state.settings.view = view;
  saveState();
  if (view === 'halaman') {
    const lr = state.lastRead;
    const s = current ? current.n : 1;
    const a = current && lr && lr.surah === current.n ? lr.ayat : 1;
    location.hash = `#/surah/${s}/${a}`;
    route();
  } else {
    const [s, a] = pageCur ? pageCur.first : [1, 1];
    location.hash = `#/surah/${s}/${a}`;
  }
}

const penandaCount = () => state.bookmarks.length + Object.keys(state.wb).length + Object.keys(state.notes).length;

function setMarkMode(on) {
  if (on && readPick) setReadPick(false);
  markMode = on;
  document.documentElement.classList.toggle('mark-mode', on);
  const b = $('[data-act="mark-mode"].icon-btn');
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  let bar = $('#mark-bar');
  if (on && !bar) {
    bar = document.createElement('div');
    bar.id = 'mark-bar';
    bar.className = 'mark-bar';
    bar.innerHTML = `<span>Mode tandai: ketuk kata untuk memberi tanda
      <b class="wb-w">وقف</b> waqaf atau <b class="wb-i">ابتداء</b> ibtida'.</span>
      <button type="button" class="btn" data-act="mark-mode">Selesai</button>`;
    document.body.appendChild(bar);
  }
  if (bar) bar.hidden = !on;
  document.body.classList.toggle('has-bar', on);
  closeWordSheet();
}

/* ---------------- Bacaan terakhir (ditandai sendiri, per ayat) ----------------
   Halaman mushaf: tombol "Tandai bacaan terakhir" di bilah alat → ketuk ayatnya. Per ayat: tombol di
   setiap ayat. Ayat itu diberi pita kecil; beranda menampilkan "Bacaan terakhir" ke ayat itu.
   Tanda hanya berubah saat pengguna menandai (tidak ikut berpindah saat membuka halaman lain). */
function setReadPick(on) {
  if (on && markMode) setMarkMode(false);
  readPick = on;
  const b = $('[data-act="read-pick"].icon-btn');
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  let bar = $('#read-bar');
  if (on && !bar) {
    bar = document.createElement('div');
    bar.id = 'read-bar';
    bar.className = 'mark-bar read-bar';
    bar.innerHTML = `<span>${icon('readmark')} Ketuk ayat terakhir yang kamu baca.</span>
      <button type="button" class="btn" data-act="read-pick">Batal</button>`;
    document.body.appendChild(bar);
  }
  if (bar) bar.hidden = !on;
  document.body.classList.toggle('has-bar', on || markMode);
  if (on) { closeWordSheet(); toggleChrome(false); }
}
// Tandai ayat s:a sebagai bacaan terakhir; ayat yang sama ditandai lagi → tanda dihapus.
function setReadMark(s, a, nm, page) {
  const rm = state.readMark;
  if (rm && rm.surah === s && rm.ayat === a) {
    state.readMark = null;
    toast('Tanda bacaan terakhir dihapus');
  } else {
    state.readMark = { surah: s, ayat: a, namaLatin: nm, page: page || null, t: Date.now() };
    toast(`Bacaan terakhir: ${nm} ayat ${a}`);
    if (!page) {
      // Dari tampilan per ayat: cari nomor halamannya untuk kartu di beranda.
      getLayout(layoutKind()).then((L) => {
        const m = state.readMark;
        if (m && m.surah === s && m.ayat === a) { m.page = L.where.get(`${s}:${a}`) || null; saveState(); }
      }).catch(() => {});
    }
  }
  saveState();
  showReadMark();
}
// Pita di ayat yang ditandai + keadaan tombol-tombolnya.
function showReadMark() {
  const rm = state.readMark;
  const k = rm ? `${rm.surah}:${rm.ayat}` : '';
  $$('.frame .pw.rmk').forEach((e) => e.classList.remove('rmk'));
  const ws = k ? $$(`.frame .pw[data-k="${k}"]`) : [];
  // Pita di nomor ayat; bila akhir ayat ada di halaman berikutnya, di kata terakhirnya di halaman ini.
  const at = ws.find((e) => e.classList.contains('end')) || ws[ws.length - 1];
  if (at) at.classList.add('rmk');
  const b = $('.topbar [data-act="read-pick"]');
  if (b) {
    const ic = $('.ic', b);
    if (ic) ic.outerHTML = icon(ws.length ? 'readmark-on' : 'readmark');
    b.title = ws.length ? `Bacaan terakhir: ${rm.namaLatin} ayat ${rm.ayat} (di halaman ini) — ketuk untuk memindah` : 'Tandai bacaan terakhir';
  }
  $$('.ayat [data-act="read-here"]').forEach((x) => {
    const on = !!(rm && current && rm.surah === current.n && rm.ayat === +x.closest('.ayat').dataset.ayat);
    x.classList.toggle('on', on);
    x.setAttribute('aria-pressed', String(on));
    x.innerHTML = icon(on ? 'readmark-on' : 'readmark');
  });
}

/* ---------------- Menu ayat (halaman mushaf) ----------------
   Tahan sebuah ayat (komputer: juga klik kanan) → balon menu yang menunjuk ayat itu: buat/ubah catatan,
   tandai bacaan terakhir, penanda, salin ayat, lihat terjemahan. Pindah ayat: ketuk nomor ayatnya. */
let amFor = null; // { s, a, k, nm, page, el, trans } — ayat yang menunya sedang terbuka
function openAyatMenu(w) {
  if (!pageCur || pageCur.hafal || !w || !w.dataset.k) return;
  const [s, a] = w.dataset.k.split(':').map(Number);
  const su = pageCur.nameOf(s);
  const mp = w.closest('.mpage');
  closeNavSheet();
  closeDD();
  toggleChrome(false);
  amFor = { s, a, k: `${s}:${a}`, nm: su ? su.namaLatin : `Surah ${s}`, page: mp ? +mp.dataset.p : pageCur.p, el: w, trans: null, tj: false };
  // Terjemahan & teks salin butuh data surah: dimuat sejak menu dibuka.
  getJSON('/surat/' + s).catch(() => {});
  renderAyatMenu();
}
function renderAyatMenu() {
  const m = amFor;
  if (!m || !m.el.isConnected) return;
  const sh = wordSheetEl(`Menu ayat ${m.nm} ${m.s}:${m.a}`);
  $$('.w.sel, .pw.sel, mark.qv.sel').forEach((x) => x.classList.remove('sel'));
  $$('.pw.asel').forEach((x) => x.classList.remove('asel'));
  $$(`.frame .pw[data-k="${m.k}"]`).forEach((x) => x.classList.add('asel'));
  spotUpdate();
  const note = state.notes[m.k];
  const rmOn = !!(state.readMark && state.readMark.surah === m.s && state.readMark.ayat === m.a);
  const bmOn = isMarked(m.s, m.a);
  const it = (act, ic, label, on = false) => `
      <button type="button" class="am-it${on ? ' on' : ''}" data-act="${act}">${icon(ic)}<span>${label}</span></button>`;
  const transLbl = pageCur && pageCur.inner === 'syubah' ? 'Terjemahan Kemenag (mengikuti riwayat Hafs)' : 'Terjemahan Kemenag';
  const html = `
    <div class="ws-head bd-head">
      <div class="bd-title"><b>${esc(m.nm)} · Ayat ${m.a}</b><small>QS ${m.s}:${m.a} · Halaman ${m.page}</small></div>
      <button type="button" class="icon-btn" data-act="ws-close" aria-label="Tutup">${icon('close')}</button>
    </div>
    ${note ? `<button type="button" class="note-box" data-act="am-note" title="Ubah catatan">
      <span class="note-lbl">${icon('note')} Catatan</span><span class="note-txt">${esc(note.text)}</span></button>` : ''}
    ${m.trans !== null ? `<div class="am-trans"><span class="note-lbl">${icon('text')} ${transLbl}</span>
      <p>${m.trans ? esc(m.trans) : 'Memuat terjemahan…'}</p></div>` : ''}
    ${m.tj ? tjAyatHTML(m.s, m.a) : ''}
    <div class="am-list">
      ${it('am-play', 'play', 'Putar murottal dari ayat ini')}
      ${it('am-rep', 'repeat', 'Ulang ayat ini (menghafal)')}
      ${it('am-note', 'note', note ? 'Ubah catatan' : 'Buat catatan')}
      ${it('am-read', rmOn ? 'readmark-on' : 'readmark', rmOn ? 'Hapus tanda bacaan terakhir' : 'Tandai bacaan terakhir', rmOn)}
      ${it('am-bm', bmOn ? 'bookmark-on' : 'bookmark', bmOn ? 'Hapus dari penanda' : 'Tambah ke penanda', bmOn)}
      ${it('am-copy', 'copy', 'Salin ayat')}
      ${m.trans === null ? it('am-trans', 'text', 'Lihat terjemahan') : ''}
      ${!m.tj && window.Tajwid ? it('am-tj', 'list', 'Tajwid ayat ini') : ''}
    </div>`;
  showBedaPop(sh, html, [m.el], m.el);
  sh.classList.add('am');
}
// Satu kata dengan hanya huruf-huruf hukum `name` yang diwarnai (bila tak ada yang cocok: seluruh kata).
function tjOnlyHTML(parts, fallback, name, g) {
  const cls = `tj tj-${g || 'x'}`;
  if (!parts) return `<span class="${cls}">${esc(fallback)}</span>`;
  const hit = (r) => !!r && window.Tajwid.RULES[r] && window.Tajwid.RULES[r][1] === name;
  if (!parts.some((x) => hit(x.r))) return `<span class="${cls}">${esc(fallback)}</span>`;
  let html = '';
  let on0 = null;
  let buf = '';
  const flush = () => { if (buf) html += on0 ? `<span class="${cls}">${esc(buf)}</span>` : esc(buf); buf = ''; };
  for (const { t, r } of parts) {
    const on = hit(r);
    if (on !== on0) { flush(); on0 = on; }
    buf += t;
  }
  flush();
  return html;
}
// Daftar hukum tajwid satu ayat (menu ayat): urut sesuai bacaan, tiap hukum dengan kata-katanya (berwarna).
function tjAyatHTML(s, a) {
  if (!pageCur || !window.Tajwid) return '';
  const text = pageCur.T[s - 1][a - 1];
  const toks = text.split(/[  ]/);
  const parts = tjFor(text);
  const rows = new Map(); // nama hukum → { g, ws: Set(no. token) }
  window.Tajwid.list(toks).forEach(({ r, w }) => {
    const rule = window.Tajwid.RULES[r];
    if (!rule) return;
    const row = rows.get(rule[1]) || { g: rule[0], ws: new Set() };
    row.ws.add(w);
    rows.set(rule[1], row);
  });
  const body = rows.size ? [...rows].map(([name, { g, ws }]) => `
      <div class="am-tj-row tj-${g || 'x'}"><span class="tj-dot"></span><span class="am-tj-name">${esc(name)}</span>
        <div class="am-tj-w ${pageCur.fontCls}" lang="ar" dir="rtl">${[...ws].map((w) => `<span class="ww">${tjOnlyHTML(parts[w], toks[w], name, g)}</span>`).join(' ')}</div></div>`).join('')
    : '<p class="am-tj-none">Tidak ada hukum tajwid yang ditandai di ayat ini.</p>';
  return `<div class="am-tj"><span class="note-lbl">${icon('list')} Tajwid ayat ini</span>${body}
    <p class="am-tj-none">Di tengah ayat dihitung bersambung; di akhir ayat dihitung berhenti (waqaf).</p></div>`;
}
async function amShowTrans() {
  const m = amFor;
  if (!m) return;
  m.trans = '';
  renderAyatMenu();
  try {
    const d = await getJSON('/surat/' + m.s);
    m.trans = (d.ayat[m.a - 1] || {}).teksIndonesia || '—';
  } catch (e) {
    m.trans = 'Terjemahan belum bisa dimuat. Periksa koneksi internet, atau simpan semua surah untuk offline di Pengaturan.';
  }
  if (amFor === m) renderAyatMenu();
}
// Penanda dari halaman mushaf: cuplikan terjemahan diambil dari data surah.
async function bookmarkFromPage(s, a) {
  let d;
  try { d = await getJSON('/surat/' + s); } catch (e) { toast('Data surah belum bisa dimuat. Periksa koneksi internet.'); return; }
  toggleBookmark(d, a);
}
// Salin dari halaman mushaf: teks Arab riwayat yang tampil (+ bacaan riwayat lain bila ditandai) & terjemahan.
// Data surah dibaca dari memori (sudah dimuat saat menu dibuka) agar penyalinan tetap dalam ketukan pengguna.
function copyAyatFromPage(s, a, nm) {
  if (!pageCur) return;
  const d = mem.get('/surat/' + s);
  copyText(ayatCopyText({
    nm, s, a, arab: pageCur.T[s - 1][a - 1], syb: pageCur.inner === 'syubah',
    qv: pageCur.beda ? pageCur.beda[`${s}:${a}`] : null, trans: d && d.ayat[a - 1] ? d.ayat[a - 1].teksIndonesia : '',
  }));
}

/* ---------------- Catatan ayat ----------------
   Satu catatan per ayat (mis. catatan dari guru, atau yang mau ditanyakan ke guru). Tersimpan di perangkat
   (state.notes), ikut ekspor/impor. Halaman mushaf: titik ungu kecil di nomor ayatnya; per ayat: kotak
   catatan di bawah ayat; semua catatan terkumpul di tab Penanda. */
const NOTE_MAX = 4000;
function openNoteDlg(s, a, nm) {
  let dlg = $('#note-dlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'note-dlg';
    document.body.appendChild(dlg);
  }
  const k = `${s}:${a}`;
  const cur = state.notes[k];
  dlg.dataset.k = k;
  dlg.dataset.nm = nm;
  dlg.setAttribute('aria-label', `Catatan ${nm} ayat ${a}`);
  dlg.innerHTML = `
    <form method="dialog" class="sheet note-sheet">
      <div class="sheet-head">
        <h2>Catatan · ${esc(nm)} ${s}:${a}</h2>
        <button class="icon-btn" value="cancel" aria-label="Tutup tanpa menyimpan">${icon('close')}</button>
      </div>
      <p class="hint">Misalnya catatan dari guru, atau hal yang mau ditanyakan ke guru. Tersimpan di perangkat ini dan ikut ekspor cadangan.</p>
      <textarea id="note-text" rows="7" maxlength="${NOTE_MAX}" placeholder="Tulis catatan…" aria-label="Isi catatan">${esc(cur ? cur.text : '')}</textarea>
      <div class="note-btns">
        ${cur ? `<button type="button" class="btn" data-act="note-del">${icon('trash')} Hapus</button>` : ''}
        <button class="btn" value="cancel">Batal</button>
        <button type="button" class="btn primary" data-act="note-save">Simpan</button>
      </div>
    </form>`;
  dlg.showModal();
  const ta = $('#note-text', dlg);
  ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
}
function noteChanged(k, msg) {
  saveState();
  toast(msg);
  showNoteMarks();
  if (current) {
    const [s, a] = k.split(':').map(Number);
    if (s === current.n) rerenderAyat(a);
  } else if (!pageCur && /^#\/penanda/.test(location.hash)) route();
}
function saveNote(k, nm, text) {
  const t = String(text || '').trim().slice(0, NOTE_MAX);
  if (t) {
    state.notes[k] = { text: t, nm, t: Date.now() };
    noteChanged(k, 'Catatan disimpan');
  } else if (state.notes[k]) {
    delete state.notes[k];
    noteChanged(k, 'Catatan dihapus');
  }
}
function deleteNote(k) {
  if (!state.notes[k] || !confirm('Hapus catatan ini? Catatan yang dihapus tidak bisa dikembalikan.')) return false;
  delete state.notes[k];
  noteChanged(k, 'Catatan dihapus');
  return true;
}
// Titik catatan di nomor ayat yang punya catatan (bila akhir ayat ada di halaman lain: di kata terakhirnya).
function showNoteMarks() {
  $$('.frame .pw.nt').forEach((e) => e.classList.remove('nt'));
  if (!pageCur || pageCur.hafal) return;
  Object.keys(state.notes).forEach((k) => {
    const ws = $$(`.frame .pw[data-k="${k}"]`);
    const at = ws.find((e) => e.classList.contains('end')) || ws[ws.length - 1];
    if (at) at.classList.add('nt');
  });
}

let wsTarget = null;
let bedaOpen = false; // lembar sedang menampilkan perbedaan bacaan (bukan menu waqaf/ibtida')
function closeWordSheet() {
  const sh = $('#word-sheet');
  if (sh) { sh.hidden = true; sh.classList.remove('beda', 'am'); resetPop(sh); }
  document.body.classList.remove('ws-open');
  $$('.w.sel, .pw.sel, mark.qv.sel').forEach((e) => e.classList.remove('sel'));
  $$('.pw.asel').forEach((e) => e.classList.remove('asel'));
  wsTarget = null;
  bedaOpen = false;
  amFor = null;
  spotUpdate();
}
function wordSheetEl(label) {
  let sh = $('#word-sheet');
  if (!sh) {
    sh = document.createElement('div');
    sh.id = 'word-sheet';
    sh.className = 'word-sheet';
    sh.setAttribute('role', 'dialog');
    document.body.appendChild(sh);
  }
  sh.setAttribute('aria-label', label);
  resetPop(sh); // kembali ke bentuk lembar bawah; balon dipasang lagi oleh showBedaPop
  return sh;
}
function resetPop(sh) {
  sh.classList.remove('pop', 'up', 'down');
  sh.removeAttribute('style');
  popFor = null;
}

/* ---------------- Perbedaan bacaan antarriwayat ----------------
   Ketuk kata bertanda (di bingkai halaman, di tampilan per ayat, atau nomor catatannya)
   → tampil bacaan Hafs dan Syu'bah untuk kata/frasa itu. */

// Bacaan Syu'bah untuk satu frasa, per jalur (thuruq).
// Saat ini aplikasi hanya punya satu teks Syu'bah, jadi hasilnya satu baris tanpa nama jalur.
// Bila data jalur dari rujukan guru sudah ada, kembalikan satu baris per jalur:
// [{ jalur: 'nama jalur', text: 'bacaan', ket: 'keterangan (opsional)' }, ...]
function syubahReadings(s, a, text) {
  return [{ jalur: null, text }];
}

// Cari data perbedaan dari elemen yang diketuk. Hasil: { s, a, nm, hafs, syubah } atau null.
function bedaInfo(el) {
  if (pageCur && !current) {
    const w = el.matches('.pw[data-qn]') ? el : $(`.frame .pw[data-qn="${el.dataset.n}"]`);
    if (!w || !pageCur.beda) return null;
    const [s, a] = w.dataset.k.split(':').map(Number);
    const q = (pageCur.beda[`${s}:${a}`] || [])[+w.dataset.qi];
    if (!q) return null;
    const base = pageCur.T[s - 1][a - 1].split(/[  ]/).slice(q[0], q[0] + q[1]).join(' ');
    const su = pageCur.nameOf(s);
    const baseIsS = pageCur.inner === 'syubah';
    return { s, a, n: w.dataset.qn, nm: su ? su.namaLatin : `Surah ${s}`, baseIsS,
      hafs: baseIsS ? q[2] : base, syubah: baseIsS ? base : q[2] };
  }
  if (current && current.beda) {
    const ay = el.closest('.ayat');
    if (!ay) return null;
    const a = +ay.dataset.ayat;
    const q = (current.beda[`${current.n}:${a}`] || [])[+el.dataset.n - 1];
    if (!q) return null;
    const base = arabText(current.n, current.data.ayat[a - 1]).split(/[  ]/).filter(Boolean)
      .slice(q[0], q[0] + q[1]).join(' ');
    const baseIsS = !!current.syubah;
    return { s: current.n, a, n: el.dataset.n, nm: current.data.namaLatin, baseIsS,
      hafs: baseIsS ? q[2] : base, syubah: baseIsS ? base : q[2] };
  }
  return null;
}

function openBedaSheet(el) {
  const d = bedaInfo(el);
  if (!d) return;
  wsTarget = null;
  $$('.w.sel, .pw.sel, mark.qv.sel').forEach((e) => e.classList.remove('sel'));
  const sh = wordSheetEl('Perbedaan bacaan');
  const syb = syubahReadings(d.s, d.a, d.syubah);
  const here = '<em class="bd-here">yang tampil</em>';
  // kets: daftar keterangan cara baca untuk baris itu (dari data jalur & keterangan-bacaan.json).
  const row = (cls, label, sub, text, font, kets = []) => `
      <div class="bd-row ${cls}">
        <span class="bd-lbl">${label}${sub ? `<small>${esc(sub)}</small>` : ''}</span>
        <span class="bd-txt ${font}" lang="ar" dir="rtl">${esc(text)}</span>
        ${kets.filter(Boolean).map((k) => `<span class="bd-ket">${esc(k)}</span>`).join('')}
      </div>`;
  const ketS = (r) => [r.ket, ...ktForReading(d.s, d.a, 'syubah', r.text)];
  const html = `
    <div class="ws-head bd-head">
      <div class="bd-title"><b>Perbedaan bacaan</b><small>${esc(d.nm)} ${d.s}:${d.a}</small></div>
      <button type="button" class="icon-btn" data-act="ws-close" aria-label="Tutup">${icon('close')}</button>
    </div>
    <div class="bd-rows">
      ${row('bd-h', `Hafs 'an 'Ashim${d.baseIsS ? '' : ` ${here}`}`, '', d.hafs, 'kf-hafs', ktForReading(d.s, d.a, 'hafs', d.hafs))}
      ${syb.length > 1 ? `<div class="bd-group"><span class="bd-glbl">Syu'bah 'an 'Ashim${d.baseIsS ? ` ${here}` : ''}<small>${syb.length} jalur</small></span>
        ${syb.map((r, i) => row('bd-s bd-j', esc(r.jalur || `Jalur ${i + 1}`), '', r.text, 'kfgqpc', ketS(r))).join('')}</div>`
        : row('bd-s', `Syu'bah 'an 'Ashim${d.baseIsS ? ` ${here}` : ''}`, syb[0].jalur ? `jalur ${syb[0].jalur}` : '', syb[0].text, 'kfgqpc', ketS(syb[0]))}
    </div>`;
  // Kata yang sedang dibahas tetap tersorot selama balon terbuka.
  let anchors;
  if (current) {
    const m = el.closest('mark.qv');
    if (m) m.classList.add('sel');
    anchors = [m || el];
  } else {
    anchors = $$(`.frame .pw[data-qn="${d.n}"]`);
    anchors.forEach((w) => w.classList.add('sel'));
    flashNote(d.n);
  }
  // Balon menunjuk kata yang diketuk; dari catatan tepi: kata pertama frasanya di halaman.
  showBedaPop(sh, html, anchors, el.matches('.pw, mark.qv') ? el : anchors[0]);
}

// Lembar perbedaan/keterangan bacaan berupa balon yang menunjuk kata yang diketuk: di bawah baris kata itu
// bila muat, kalau tidak di atasnya (mana yang lebih lega), sehingga baris kata itu tidak pernah tertutup.
let popFor = null; // { anchors: [elemen kata], tip: elemen yang ditunjuk }
function showBedaPop(sh, html, anchors, tip) {
  sh.innerHTML = `<div class="pop-in">${html}</div><i class="pop-tail" aria-hidden="true"></i>`;
  sh.classList.add('beda', 'pop');
  sh.hidden = false;
  bedaOpen = true;
  document.body.classList.add('ws-open');
  popFor = { anchors: anchors.filter(Boolean), tip: tip || anchors[0] };
  placePop();
}
function placePop() {
  const sh = $('#word-sheet');
  if (!sh || sh.hidden || !sh.classList.contains('pop') || !popFor || !popFor.tip) return;
  // Yang harus tetap terlihat: seluruh baris tempat kata itu berada (halaman mushaf) atau kata itu sendiri.
  const boxes = popFor.anchors.flatMap((el) => [...(el.closest('.frame .ln') || el).getClientRects()])
    .filter((r) => r.width || r.height);
  const tipR = popFor.tip.getClientRects()[0];
  if (!boxes.length || !tipR) return;
  const M = 8; // jarak dari tepi layar
  const GAP = 10; // jarak balon dari baris (ruang untuk ujung balon)
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const top = Math.min(...boxes.map((r) => r.top));
  const bottom = Math.max(...boxes.map((r) => r.bottom));
  const tb = $('.topbar');
  const tbR = tb && tb.getBoundingClientRect();
  const minTop = tbR && tbR.bottom > 0 ? tbR.bottom + M : M;
  const W = Math.min(360, vw - 2 * M);
  sh.style.width = `${W}px`;
  sh.style.maxHeight = 'none';
  const H = sh.offsetHeight;
  const below = vh - M - (bottom + GAP);
  const above = top - GAP - minTop;
  const down = below >= H || (above < H && below >= above);
  const room = Math.max(120, down ? below : above);
  sh.style.maxHeight = `${room}px`;
  const h = Math.min(H, room);
  const cx = tipR.left + tipR.width / 2;
  const left = Math.min(Math.max(M, cx - W / 2), vw - W - M);
  sh.style.left = `${left}px`;
  sh.style.top = `${down ? bottom + GAP : top - GAP - h}px`;
  sh.style.setProperty('--tail', `${Math.min(Math.max(18, cx - left), W - 18)}px`);
  sh.classList.toggle('down', down);
  sh.classList.toggle('up', !down);
}
addEventListener('resize', placePop);
addEventListener('scroll', placePop, { passive: true });

// Ketuk kata berketerangan (bacaan khusus dalam satu riwayat) → lembar "Keterangan bacaan".
function openKetSheet(el) {
  const onPage = el.classList.contains('pw');
  let s, a, text, riw, nm, fontCls, scope;
  if (onPage) {
    [s, a] = el.dataset.k.split(':').map(Number);
    text = pageCur.T[s - 1][a - 1];
    riw = pageCur.inner;
    const su = pageCur.nameOf(s);
    nm = su ? su.namaLatin : `Surah ${s}`;
    fontCls = pageCur.fontCls;
    scope = $$(`.frame .pw.kt[data-k="${s}:${a}"]`);
  } else {
    const ay = el.closest('.ayat');
    if (!ay || !current) return;
    s = current.n;
    a = +ay.dataset.ayat;
    text = arabText(s, current.data.ayat[a - 1]);
    riw = current.syubah ? 'syubah' : 'hafs';
    nm = current.data.namaLatin;
    fontCls = current.syubah ? 'kfgqpc' : current.kfHafs ? 'kf-hafs' : 'arab-font';
    scope = $$('.arab .w.kt', ay);
  }
  const e = (ketData && ketData[`${s}:${a}`]) || [];
  const idxs = (el.dataset.kt || '').split(',').filter(Boolean).map(Number);
  if (!idxs.length) return;
  wsTarget = null;
  $$('.w.sel, .pw.sel, mark.qv.sel').forEach((x) => x.classList.remove('sel'));
  // Kata yang dibahas = semua kata di ayat ini yang memuat entri yang sama, sesuai urutan teks.
  const wordsOf = (i) => scope.filter((x) => x.dataset.kt.split(',').map(Number).includes(i));
  const sh = wordSheetEl('Keterangan bacaan');
  const anchors = [el];
  const html = `
    <div class="ws-head bd-head">
      <div class="bd-title"><b>Keterangan bacaan</b><small>${esc(nm)} ${s}:${a} · riwayat ${esc(RIW_NAME[riw])}</small></div>
      <button type="button" class="icon-btn" data-act="ws-close" aria-label="Tutup">${icon('close')}</button>
    </div>
    <div class="bd-rows">
      ${idxs.map((i) => {
        const it = e[i];
        if (!it) return '';
        const ws = wordsOf(i);
        ws.forEach((x) => { x.classList.add('sel'); anchors.push(x); });
        const shown = ws.map((x) => x.dataset.t || x.textContent).join(' ') || it[0];
        return `<div class="bd-row kt-row">
          <span class="bd-txt ${fontCls}" lang="ar" dir="rtl">${esc(shown)}</span>
          <span class="bd-ket">${esc(it[2])}</span>
        </div>`;
      }).join('')}
    </div>`;
  showBedaPop(sh, html, anchors, el);
}

// Bisa dari tampilan per ayat (.arab .w) atau per halaman (.frame .pw[data-w]).
function openWordSheet(wordEl) {
  const onPage = wordEl.classList.contains('pw');
  let n, no, text, nm, fontCls;
  if (onPage) {
    [n, no] = wordEl.dataset.k.split(':').map(Number);
    text = pageCur.T[n - 1][no - 1];
    const su = pageCur.nameOf(n);
    nm = su ? su.namaLatin : `Surah ${n}`;
    fontCls = pageCur.fontCls;
  } else {
    n = current.n;
    no = +wordEl.closest('.ayat').dataset.ayat;
    text = arabText(n, current.data.ayat[no - 1]);
    nm = current.data.namaLatin;
    fontCls = current.syubah ? 'kfgqpc' : current.kfHafs ? 'kf-hafs' : 'arab-font';
  }
  const wi = +wordEl.dataset.w;
  const cnt = wordCount(text);
  const rec = state.wb[`${n}:${no}`];
  const ok = !rec || rec.n === cnt;
  const hasW = ok && rec && rec.w.includes(wi);
  const hasI = ok && rec && rec.i.includes(wi);
  wsTarget = { s: n, no, wi, cnt, nm, onPage, src: onPage ? 'kf' : textSrc() };
  $$('.w.sel, .pw.sel, mark.qv.sel').forEach((e) => e.classList.remove('sel'));
  wordEl.classList.add('sel');
  const sh = wordSheetEl("Tandai waqaf atau ibtida'");
  sh.classList.remove('beda');
  bedaOpen = false;
  sh.innerHTML = `
    <div class="ws-head">
      <span class="ws-word ${fontCls}" lang="ar" dir="rtl">${esc(wordEl.dataset.t || wordEl.textContent)}</span>
      <small>${esc(nm)} ${n}:${no} · kata ke-${wi + 1}</small>
      <button type="button" class="icon-btn" data-act="ws-close" aria-label="Tutup">${icon('close')}</button>
    </div>
    ${ok ? '' : '<p class="hint">Ayat ini punya tanda dari tampilan riwayat lain. Menambah tanda di sini akan menggantinya.</p>'}
    <div class="ws-btns">
      <button type="button" class="btn ws-w ${hasW ? 'on' : ''}" data-act="ws-waqf"><b class="wb-w">وقف</b> ${hasW ? 'Hapus waqaf' : 'Waqaf setelah kata ini'}</button>
      <button type="button" class="btn ws-i ${hasI ? 'on' : ''}" data-act="ws-ibt"><b class="wb-i">ابتداء</b> ${hasI ? "Hapus ibtida'" : "Ibtida' dari kata ini"}</button>
    </div>
    ${rec && ok && (rec.w.length || rec.i.length) ? '<button type="button" class="btn ghost" data-act="ws-clear">Hapus semua tanda di ayat ini</button>' : ''}`;
  sh.hidden = false;
  document.body.classList.add('ws-open');
}

function rerenderAyat(no) {
  const el = $('#a' + no);
  if (!el || !current) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = ayatHTML(current.n, current.data.ayat[no - 1]);
  const fresh = tmp.firstElementChild;
  el.replaceWith(fresh);
  if (readObserver) readObserver.observe(fresh);
}

// Perbarui lencana waqaf/ibtida' satu ayat di halaman mushaf tanpa memuat ulang halaman.
function refreshPageBadges(s, a) {
  const els = $$(`.frame .pw[data-k="${s}:${a}"][data-w]`);
  if (!els.length) return;
  const wbr = wbFor(s, a, pageCur.T[s - 1][a - 1]);
  const badges = wbBadges(wbr.ok ? wbr.rec : null, pdFor(s, a, pageCur.T[s - 1][a - 1]));
  els.forEach((el) => {
    $$('.wbs', el).forEach((x) => x.remove());
    const bd = badges.get(+el.dataset.w);
    el.classList.toggle('has-wb', !!bd);
    if (bd) el.insertAdjacentHTML('beforeend', bd);
  });
}
function afterWbChange(t) {
  if (t.onPage) refreshPageBadges(t.s, t.no); else rerenderAyat(t.no);
}

function wbToggle(kind) {
  if (!wsTarget) return;
  const t = wsTarget;
  const { wi, cnt } = t;
  const key = `${t.s}:${t.no}`;
  let rec = state.wb[key];
  if (!rec || rec.n !== cnt) rec = { n: cnt, w: [], i: [] };
  rec.p = wbPairs(rec).map((x) => [...x]);
  const slot = kind === 'w' ? 0 : 1;
  const other = 1 - slot;
  const label = kind === 'w' ? 'Waqaf' : "Ibtida'";
  const otherLabel = kind === 'w' ? "ibtida'" : 'waqaf';
  let msg;
  const had = rec.p.findIndex((x) => x[slot] === wi);
  if (had >= 0) { // hapus tanda; pasangannya tetap ada dan menunggu pasangan baru
    rec.p[had][slot] = null;
    if (rec.p[had][other] === null) rec.p.splice(had, 1);
    msg = `${label} dihapus`;
  } else {
    // Lengkapi pasangan terakhir yang masih menunggu tanda jenis ini; kalau tidak ada, buka pasangan baru.
    let j = -1;
    for (let x = rec.p.length - 1; x >= 0; x--) if (rec.p[x][slot] === null && rec.p[x][other] !== null) { j = x; break; }
    if (j >= 0) { rec.p[j][slot] = wi; msg = `${label} ${j + 1} ditandai · pasangan ${j + 1} lengkap`; }
    else {
      const pr = [null, null]; pr[slot] = wi; rec.p.push(pr);
      msg = `${label} ${rec.p.length} ditandai · lanjut tandai ${otherLabel}-nya`;
    }
  }
  wbSyncLists(rec);
  rec.src = t.src;
  rec.nm = t.nm;
  rec.t = Date.now();
  if (!rec.p.length) delete state.wb[key]; else state.wb[key] = rec;
  saveState();
  toast(msg);
  closeWordSheet();
  afterWbChange(t);
}

function toggleBookmark(d, no) {
  const i = state.bookmarks.findIndex((b) => b.surah === d.nomor && b.ayat === no);
  if (i >= 0) {
    state.bookmarks.splice(i, 1);
    toast('Penanda dihapus');
  } else {
    const a = d.ayat[no - 1];
    state.bookmarks.push({
      surah: d.nomor, ayat: no, namaLatin: d.namaLatin,
      cuplikan: (a.teksIndonesia || '').slice(0, 110), t: Date.now(),
    });
    toast(`${d.namaLatin} : ${no} ditandai`);
  }
  saveState();
  return i < 0;
}

// Teks salinan ayat: Arab (riwayat yang tampil), bacaan riwayat lain bila ditandai, terjemahan, rujukan.
function ayatCopyText({ nm, s, a, arab, syb, qv, trans }) {
  const ref = `QS. ${nm} [${s}]: ${a}${syb ? ", riwayat Syu'bah" : ''}`;
  const notes = qv && qv.length ? `\n\nRiwayat ${syb ? 'Hafs' : "Syu'bah"}: ${qv.map((it) => it[2]).join(' ، ')}` : '';
  return `${arab}${notes}${trans ? `\n\n${trans}` : ''}\n\n(${ref})`;
}
function copyAyat(d, no) {
  const a = d.ayat[no - 1];
  const here = current && current.n === d.nomor;
  const syb = here && current.syubah;
  const kf = here && current.kfHafs;
  const qv = here && current.beda ? current.beda[`${d.nomor}:${no}`] : null;
  const arab = syb ? current.syubah[no - 1] : kf ? current.kfHafs[no - 1] : a.teksArab;
  return copyText(ayatCopyText({ nm: d.namaLatin, s: d.nomor, a: no, arab, syb: !!syb, qv, trans: a.teksIndonesia }));
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Ayat disalin');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('Ayat disalin'); } catch (err) { toast('Gagal menyalin'); }
    ta.remove();
  }
}

/* ---------------- Pengaturan ---------------- */
// Pengaturan dibuka per kelompok (dari menu Lainnya); dari halaman baca: tampilan + riwayat sekaligus.
const SET_GROUPS = {
  baca: ['Pengaturan bacaan', ['tampilan', 'riwayat']],
  tampilan: ['Tampilan & huruf', ['tampilan']],
  riwayat: ['Riwayat & tanda bacaan', ['riwayat']],
  jadwal: ['Jadwal shalat & lokasi', ['jadwal']],
  offline: ['Simpan offline', ['offline']],
  data: ['Cadangan data', ['data']],
};
function openSettings(g) {
  if (!SET_GROUPS[g]) g = 'baca';
  const [title, groups] = SET_GROUPS[g];
  const has = (k) => groups.includes(k);
  const s = state.settings;
  let dlg = $('#settings');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'settings';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }
  dlg.setAttribute('aria-label', title);
  const opt = (obj, val) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === val ? 'selected' : ''}>${esc(v)}</option>`).join('');
  dlg.innerHTML = `
    <form method="dialog" class="sheet" id="settings-form">
      <div class="sheet-head">
        <h2>${esc(title)}</h2>
        <button class="icon-btn" value="close" aria-label="Tutup">${icon('close')}</button>
      </div>
      ${has('tampilan') ? `
      <div class="preview" lang="ar" dir="rtl">${BISMILLAH}</div>
      <label class="field"><span>Ukuran teks Arab <b id="v-arabSize">${s.arabSize}</b></span>
        <input type="range" name="arabSize" min="22" max="60" step="1" value="${s.arabSize}"></label>
      <label class="field"><span>Ukuran terjemahan <b id="v-transSize">${s.transSize}</b></span>
        <input type="range" name="transSize" min="13" max="24" step="1" value="${s.transSize}"></label>
      <label class="field"><span>Tampilan baca</span>
        <select name="view">${opt({ ayat: 'Per ayat (dengan terjemahan)', halaman: 'Per halaman mushaf (15 baris)' }, s.view)}</select></label>
      <label class="field"><span>Halaman mushaf di layar lebar mendatar (komputer, tablet dimiringkan)</span>
        <select name="pageSpread">${opt({ dua: '2 halaman berdampingan', satu: '1 halaman' }, s.pageSpread)}</select></label>
      <label class="field"><span>Huruf halaman mushaf</span>
        <select name="mushafFont">${opt(MUSHAF_FONTS, s.mushafFont)}</select></label>
      <p class="hint" style="margin-top:-4px">Mushaf Madinah: huruf memanjang memenuhi baris seperti mushaf cetak (riwayat Hafs), tanpa warna tajwid. Riwayat Syu'bah memakai huruf KFGQPC. Untuk warna tajwid di halaman mushaf, pilih huruf KFGQPC atau DigitalKhatt.</p>
      <label class="field"><span>Huruf Arab per ayat (Hafs tanpa tanda beda)</span>
        <select name="arabFont">${opt(Object.fromEntries(Object.entries(ARAB_FONTS).map(([k, v]) => [k, v.label])), s.arabFont)}</select></label>
      <label class="field"><span>Bingkai nama surah (halaman mushaf)</span>
        <select name="shFrame">${opt(SH_FRAMES, s.shFrame)}</select></label>
      <div class="sh-prev" aria-hidden="true">${shHTML(3, 'آل عمران')}</div>
      <label class="switch"><input type="checkbox" name="showLatin" ${s.showLatin ? 'checked' : ''}><span>Tampilkan teks Latin</span></label>
      <label class="switch"><input type="checkbox" name="showTrans" ${s.showTrans ? 'checked' : ''}><span>Tampilkan terjemahan</span></label>
      ${'DeviceOrientationEvent' in window ? `
      <label class="switch"><input type="checkbox" name="rotAuto" ${s.rotAuto ? 'checked' : ''}><span>Putar tampilan otomatis, walau kunci putar perangkat menyala</span></label>
      <p class="hint" id="ra-msg">Tampilan mengikuti posisi perangkat lewat sensor gerak. Di iPhone &amp; iPad izin sensor diminta saat dinyalakan.</p>` : ''}
      <label class="field"><span>Tema</span>
        <select name="theme">${opt({ auto: 'Ikuti perangkat', light: 'Terang', dark: 'Gelap' }, s.theme)}</select></label>` : ''}

      ${has('riwayat') ? `${has('tampilan') ? '<h3>Riwayat &amp; tanda bacaan</h3>' : ''}
      <label class="field"><span>Riwayat bacaan</span>
        <select name="riwBase">${opt({ hafs: "Hafs 'an 'Ashim", syubah: "Syu'bah 'an 'Ashim" }, innerIsSyubah(s.riwayah) ? 'syubah' : 'hafs')}</select></label>
      <label class="switch"><input type="checkbox" name="tandaBeda" ${hasMarks(s.riwayah) ? 'checked' : ''}><span>Tandai kata yang berbeda dengan riwayat lain (merah menyala)</span></label>
      <label class="switch"><input type="checkbox" name="showPanduan" ${s.showPanduan ? 'checked' : ''}><span>Tampilkan waqaf &amp; ibtida' panduan</span></label>
      <label class="switch"><input type="checkbox" name="tajwid" ${s.tajwid ? 'checked' : ''}><span>Tampilkan warna tajwid</span></label>
      <div class="tj-legend" id="tj-legend"${s.tajwid ? '' : ' hidden'}>${tjLegendHTML()}
        <p class="hint" style="margin:4px 0 0">Tampil di halaman mushaf berhuruf KFGQPC/DigitalKhatt (huruf Mushaf Madinah memanjang tanpa warna tajwid), dan di tampilan per ayat bila teksnya Mushaf Madinah (tanda beda riwayat menyala, atau riwayat Syu'bah). Daftar hukum tajwid satu ayat: tahan ayat di halaman mushaf, lalu pilih "Tajwid ayat ini".</p></div>` : ''}

      ${has('jadwal') && hasFalak() ? `
      <p class="hint">Lokasi: ${s.lokasi ? `<b>${esc(s.lokasi.nama)}</b>` : 'belum diatur'}. Disimpan di perangkat ini saja.</p>
      <div class="row-btns">
        <button type="button" class="btn" data-act="ws-loc">${icon('pin')} ${s.lokasi ? 'Ganti lokasi' : 'Atur lokasi'}</button>
        <a class="btn" href="#/waktu" data-act="ws-go">Jadwal &amp; kalender</a>
      </div>
      <label class="field"><span>Metode hitung jadwal shalat</span>
        <select name="wsMetode">${opt(Object.fromEntries(Object.entries(Falak.METODE).map(([k, v]) => [k, v.label])), s.wsMetode)}</select></label>` : ''}

      ${has('offline') ? `
      <p class="hint" id="off-status">Memeriksa…</p>
      <div class="progress" id="off-progress" hidden><div></div></div>
      <button type="button" class="btn" data-act="download-all">Simpan semua surah ke perangkat</button>
      <p class="hint">Setelah tersimpan, teks Arab, Latin &amp; terjemahan bisa dibaca tanpa internet.</p>
      ${s.mushafFont === 'qpc' ? `
      <p class="hint" id="qpc-status" style="margin-top:14px">Huruf Mushaf Madinah: halaman yang pernah dibuka tersimpan otomatis.</p>
      <div class="progress" id="qpc-progress" hidden><div></div></div>
      <button type="button" class="btn" data-act="qpc-save">Simpan huruf Mushaf Madinah 604 halaman (±90 MB)</button>` : ''}` : ''}

      ${has('data') ? `
      <p class="hint">Penanda, catatan ayat, tanda waqaf &amp; ibtida', nilai hafalan &amp; tes tajwid, skor permainan, tahfidz, rekap membaca, posisi terakhir dibaca, dan pengaturan tersimpan di perangkat ini. Buat cadangan untuk dipindah ke perangkat lain.</p>
      <div class="row-btns">
        <button type="button" class="btn" data-act="export">Ekspor cadangan</button>
        <label class="btn">Impor cadangan<input type="file" id="import-file" accept="application/json,.json" hidden></label>
      </div>` : ''}

      ${g === 'baca' ? '<p class="hint set-more">Murottal, jadwal shalat, simpan offline &amp; cadangan ada di menu <b>Lainnya</b>.</p>' : ''}
    </form>`;

  const form = $('#settings-form', dlg);
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'riwBase' || t.name === 'tandaBeda') {
      s.riwayah = riwFrom($('[name="riwBase"]', dlg).value, $('[name="tandaBeda"]', dlg).checked);
      saveState();
      applySettings();
      if (current || pageCur) route();
      mrRiwChanged();
      return;
    }
    if (!t.name || !(t.name in DEFAULT_SETTINGS)) return;
    s[t.name] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
    const v = $('#v-' + t.name, dlg);
    if (v) v.textContent = t.value;
    saveState();
    applySettings();
    if (t.name === 'tajwid') { const lg = $('#tj-legend', dlg); if (lg) lg.hidden = !t.checked; }
    if ((t.name === 'riwayah' || t.name === 'showPanduan' || t.name === 'tajwid') && (current || pageCur)) route();
    if (t.name === 'arabFont' && current) route(); // KFGQPC Hafs memakai teks Mushaf Madinah
    if ((t.name === 'pageSpread' || t.name === 'mushafFont') && pageCur) route();
    if (t.name === 'shFrame') centerShNames();
    if (t.name === 'rotAuto') raToggle(t);
    if (t.name === 'wsMetode') wsRefresh();
    if (t.name === 'view' && (current || pageCur)) { dlg.close(); switchView(t.value); }
    else if (t.name === 'view' && $('.view-seg')) route(); // daftar Bacaan: tombol cara baca ikut berubah
  });
  const imp = $('#import-file', dlg);
  if (imp) imp.addEventListener('change', importBackup);

  dlg.showModal();
  if (has('tampilan')) loadShFont().then(() => centerShNames(dlg));
  if (has('offline')) refreshOfflineStatus();
}

async function offlineCount() {
  if (!('caches' in window)) return -1;
  const c = await caches.open(DATA_CACHE);
  const urls = new Set((await c.keys()).map((r) => r.url));
  let k = 0;
  for (let i = 1; i <= 114; i++) if (urls.has(`${API}/surat/${i}`)) k++;
  return DATA_URLS.every((u) => urls.has(u)) ? k : Math.min(k, 113);
}

// Huruf Mushaf Madinah per halaman yang sudah tersimpan (cache service worker).
async function qpcSavedCount() {
  if (!('caches' in window)) return -1;
  try {
    const c = await caches.open(QPC_CACHE);
    return new Set((await c.keys()).map((r) => (r.url.match(/\/qpc\/p(\d+)\.woff2/) || [])[1]).filter(Boolean)).size;
  } catch (e) { return -1; }
}
async function refreshQpcStatus() {
  if (!$('#qpc-status')) return;
  const k = await qpcSavedCount();
  const el = $('#qpc-status');
  if (k < 0 || !el) return;
  el.textContent = k >= 604 ? 'Huruf Mushaf Madinah 604 halaman sudah tersimpan di perangkat ✓'
    : `Huruf Mushaf Madinah: ${k} dari 604 halaman tersimpan (halaman yang dibuka tersimpan otomatis).`;
  const b = $('[data-act="qpc-save"]');
  if (b) b.hidden = k >= 604;
}
let qpcSaving = false;
async function qpcSaveAll(btn) {
  if (qpcSaving || !('caches' in window)) return;
  qpcSaving = true;
  btn.disabled = true;
  const bar = $('#qpc-progress');
  if (bar) bar.hidden = false;
  const c = await caches.open(QPC_CACHE);
  const queue = Array.from({ length: 604 }, (_, i) => i + 1);
  let done = 0;
  let failed = 0;
  const worker = async () => {
    while (queue.length) {
      const url = qpcFontURL(queue.shift());
      try {
        if (!(await c.match(url, { ignoreSearch: true }))) {
          const res = await fetch(url);
          if (!res.ok) throw new Error(res.status);
          await c.put(url, res);
        }
      } catch (e) { failed++; }
      done++;
      const b2 = $('#qpc-progress');
      if (b2) b2.firstElementChild.style.width = `${(done / 604) * 100}%`;
      const st = $('#qpc-status');
      if (st) st.textContent = `Menyimpan huruf Mushaf Madinah… ${done}/604`;
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  qpcSaving = false;
  btn.disabled = false;
  if ($('#qpc-progress')) $('#qpc-progress').hidden = true;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  toast(failed ? `${failed} halaman gagal disimpan. Coba lagi.` : 'Huruf Mushaf Madinah 604 halaman tersimpan untuk offline');
  refreshQpcStatus();
}

async function refreshOfflineStatus() {
  refreshQpcStatus();
  const el = $('#off-status');
  if (!el) return;
  const k = await offlineCount();
  el.textContent = k < 0
    ? 'Browser ini tidak mendukung penyimpanan offline.'
    : k === 114 ? 'Semua 114 surah (Hafs & Syu\'bah) sudah tersimpan di perangkat ✓' : `${k} dari 114 surah tersimpan di perangkat.`;
}

let downloading = false;
async function downloadAll(btn) {
  if (downloading || !('caches' in window)) return;
  downloading = true;
  btn.disabled = true;
  const bar = $('#off-progress');
  bar.hidden = false;
  const c = await caches.open(DATA_CACHE);
  // Teks huruf DigitalKhatt ikut disimpan bila huruf itu dipakai di halaman mushaf.
  const urls = [API + '/surat', ...DATA_URLS, ...(state.settings.mushafFont === 'dk' ? [DK_URL, DK_SY_URL] : []), ...(state.settings.mushafFont === 'qpc' ? [QPC_URL] : [])];
  for (let i = 1; i <= 114; i++) urls.push(`${API}/surat/${i}`);
  let done = 0;
  let failed = 0;
  const queue = [...urls];
  const worker = async () => {
    while (queue.length) {
      const url = queue.shift();
      try {
        if (!(await c.match(url))) {
          const res = await fetch(url);
          if (!res.ok) throw new Error(res.status);
          await c.put(url, res);
        }
      } catch (e) { failed++; }
      done++;
      bar.firstElementChild.style.width = `${(done / urls.length) * 100}%`;
      const st = $('#off-status');
      if (st) st.textContent = `Menyimpan… ${done}/${urls.length}`;
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  downloading = false;
  btn.disabled = false;
  bar.hidden = true;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  toast(failed ? `${failed} surah gagal disimpan. Coba lagi.` : 'Semua surah tersimpan untuk offline');
  refreshOfflineStatus();
}

function exportBackup() {
  const payload = {
    app: 'alquranku', version: 1, exportedAt: new Date().toISOString(),
    bookmarks: state.bookmarks, wb: state.wb, notes: state.notes, hafalan: state.hafalan, tajwidTes: state.tajwidTes, lastRead: state.lastRead, readMark: state.readMark, settings: state.settings,
    rekap: state.rekap, game: state.game, tahfidz: state.tahfidz, tulis: state.tulis,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `alquranku-cadangan-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importBackup(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || data.app !== 'alquranku') throw new Error('bukan cadangan');
    const map = new Map(state.bookmarks.map((b) => [`${b.surah}:${b.ayat}`, b]));
    let added = 0;
    (Array.isArray(data.bookmarks) ? data.bookmarks : []).forEach((b) => {
      if (!b || !Number.isInteger(b.surah) || !Number.isInteger(b.ayat)) return;
      const key = `${b.surah}:${b.ayat}`;
      if (!map.has(key)) added++;
      if (!map.has(key) || (b.t || 0) > (map.get(key).t || 0)) map.set(key, b);
    });
    state.bookmarks = [...map.values()];
    let wbAdded = 0;
    if (data.wb && typeof data.wb === 'object') {
      for (const [k, r] of Object.entries(data.wb)) {
        if (!/^\d{1,3}:\d{1,3}$/.test(k) || !r || !Number.isInteger(r.n) || !Array.isArray(r.w) || !Array.isArray(r.i)) continue;
        const mine = state.wb[k];
        if (!mine) wbAdded++;
        if (!mine || (r.t || 0) > (mine.t || 0)) {
          const nv = { n: r.n, src: r.src, nm: r.nm, t: r.t || 0, w: r.w.filter(Number.isInteger), i: r.i.filter(Number.isInteger) };
          const okP = (x) => x === null || Number.isInteger(x);
          if (Array.isArray(r.p) && r.p.every((x) => Array.isArray(x) && x.length === 2 && okP(x[0]) && okP(x[1]) && (x[0] !== null || x[1] !== null))) {
            nv.p = r.p.map((x) => [x[0], x[1]]);
            wbSyncLists(nv);
          }
          state.wb[k] = nv;
        }
      }
    }
    // Catatan ayat: yang lebih baru (t) menang.
    let ntAdded = 0;
    if (data.notes && typeof data.notes === 'object') {
      for (const [k, r] of Object.entries(data.notes)) {
        if (!/^\d{1,3}:\d{1,3}$/.test(k) || !r || typeof r.text !== 'string' || !r.text.trim()) continue;
        const mine = state.notes[k];
        if (!mine) ntAdded++;
        if (!mine || (r.t || 0) > (mine.t || 0)) state.notes[k] = { text: r.text.slice(0, NOTE_MAX), nm: String(r.nm || ''), t: r.t || 0 };
      }
    }
    if (data.hafalan && typeof data.hafalan === 'object') {
      for (const [pg, lv] of Object.entries(data.hafalan)) {
        if (!/^\d{1,3}$/.test(pg) || !lv || typeof lv !== 'object') continue;
        const mine = state.hafalan[pg] || (state.hafalan[pg] = {});
        for (const k of Object.keys(HF_LEVELS)) {
          const r = lv[k];
          if (!r || typeof r.best !== 'number') continue;
          if (!mine[k] || r.best > mine[k].best) mine[k] = { best: r.best, last: r.last ?? r.best, t: r.t || 0 };
        }
      }
    }
    if (data.tajwidTes && typeof data.tajwidTes === 'object') {
      for (const [pg, r] of Object.entries(data.tajwidTes)) {
        if (!/^\d{1,3}$/.test(pg) || !r || typeof r.best !== 'number') continue;
        const mine = state.tajwidTes[pg];
        if (!mine || r.best > mine.best) state.tajwidTes[pg] = { best: r.best, last: r.last ?? r.best, t: r.t || 0 };
      }
    }
    const rkDays = data.rekap ? rkMerge(data.rekap) : 0;
    if (data.game) gmMerge(data.game);
    if (data.tahfidz) tfMerge(data.tahfidz);
    if (data.tulis) tlMerge(data.tulis);
    if (data.lastRead && (!state.lastRead || (data.lastRead.t || 0) > (state.lastRead.t || 0))) state.lastRead = data.lastRead;
    if (data.readMark && data.readMark.surah && data.readMark.ayat
      && (!state.readMark || (data.readMark.t || 0) > (state.readMark.t || 0))) state.readMark = data.readMark;
    saveState();
    toast(`Cadangan diimpor (${added} penanda, ${ntAdded} catatan, ${wbAdded} ayat bertanda waqaf/ibtida', ${rkDays} hari rekap baru)`, 3500);
    if (!current) route();
  } catch (err) {
    toast('File cadangan tidak valid');
  }
  e.target.value = '';
}

/* ---------------- Murottal ----------------
   Bilah pemutar di bawah layar: putar dari ayat mana saja, sorot ayat yang sedang dibaca & ikut pindah
   halaman, ulang tiap ayat / rentang ayat dengan jeda (menghafal), kecepatan, simpan audio per surah.
   Hafs diputar per ayat (satu berkas per ayat); Syu'bah per surah, batas ayatnya dari data waktu.
   Satu elemen audio memutar; elemen kedua hanya memuat lebih dulu berkas ayat berikutnya (tidak pernah
   diputar, jadi aman dari batasan putar otomatis di iPhone/iPad). */
const MR_CACHE = 'alquranku-audio';
const MR_IDX_KEY = 'alquranku:audio'; // { "qari|surah": { b: byte, t } } — audio surah yang disimpan offline
const pad3 = (n) => String(n).padStart(3, '0');
const mrIdx = () => { try { return JSON.parse(localStorage.getItem(MR_IDX_KEY) || '{}') || {}; } catch (e) { return {}; } };
const mrIdxSave = (o) => { try { localStorage.setItem(MR_IDX_KEY, JSON.stringify(o)); } catch (e) { /* abaikan */ } };
const mrKey = (qid, s) => `${qid}|${s}`;
const mrInner = () => (innerIsSyubah(state.settings.riwayah) ? 'syubah' : 'hafs');
const mrQid = (inner) => (inner === 'syubah' ? state.settings.mrSyubah : state.settings.mrHafs);
const mrAyahURL = (q, s, a) => `${q.base}${pad3(s)}${pad3(a)}.mp3`;
const mrSurahURL = (q, s) => `${q.base}${pad3(s)}.mp3`;
const mrTimingURL = (q, s) => `https://www.mp3quran.net/api/v3/ayat_timing?surah=${s}&read=${q.read}`;
const mrTimed = (q) => !!q && (q.kind === 'ayat' || !!q.read);
const mrMB = (b) => (b / 1048576).toFixed(1).replace('.', ',');
const mrX = (v) => `${String(v).replace('.', ',')}×`;
let mrNames = null;
const mrLatin = (s) => (mrNames && mrNames[s - 1] ? mrNames[s - 1].namaLatin : `Surah ${s}`);

const MR = {
  on: false, playing: false, loading: false, waiting: false, ended: false,
  qid: '', q: null, inner: 'hafs', s: 0, segs: [], i: 0, done: -1, repN: 0,
  range: null, rtimes: 3, prefill: null, pending: null, gapTimer: 0, raf: 0, token: 0,
  el: null, pre: null, blobs: new Map(), offline: false, shownK: '', metaT: '',
  followNav: false, userNavAt: 0, dl: null, start: null, failAt: 0,
};

// Data waktu per ayat (mp3quran) → [{ a, t0, t1 }] milidetik. Cache-first agar bisa dipakai offline.
async function mrTiming(q, s) {
  const url = mrTimingURL(q, s);
  let j = null;
  try { const hit = await (await caches.open(MR_CACHE)).match(url); if (hit) j = await hit.json(); } catch (e) { /* abaikan */ }
  if (!j) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    j = await res.clone().json();
    try { await (await caches.open(MR_CACHE)).put(url, res); } catch (e) { /* abaikan */ }
  }
  if (!Array.isArray(j)) throw new Error('Data waktu tidak valid');
  return j.filter((x) => x.ayah >= 1).sort((x, y) => x.ayah - y.ayah)
    .map((x) => ({ a: x.ayah, t0: x.start_time, t1: x.end_time }));
}

// Urutan potongan satu surah: { a, src, t0, t1 }. a = 0: basmalah/pembuka sebelum ayat 1;
// a = -1: seluruh surah (qari tanpa data waktu per ayat). t1 = null: diputar sampai berkas habis.
async function mrSegs(q, s) {
  const n = SURAH_AYAT[s - 1];
  if (q.kind === 'ayat') {
    // Berkas per ayat tidak memuat basmalah: diputar dulu (basmalah = Al-Fatihah ayat 1), kecuali di
    // Al-Fatihah sendiri dan At-Taubah.
    const segs = s !== 1 && s !== 9 ? [{ a: 0, src: mrAyahURL(q, 1, 1), t0: 0, t1: null }] : [];
    for (let a = 1; a <= n; a++) segs.push({ a, src: mrAyahURL(q, s, a), t0: 0, t1: null });
    return segs;
  }
  const src = mrSurahURL(q, s);
  if (q.read) {
    try {
      const t = await mrTiming(q, s);
      if (t.length === n && t.every((x, i) => x.a === i + 1 && x.t1 > x.t0)) {
        const segs = t[0].t0 > 300 ? [{ a: 0, src, t0: 0, t1: t[0].t0 }] : [];
        t.forEach((x, i) => segs.push({ a: x.a, src, t0: i === 0 && !segs.length ? 0 : x.t0, t1: i === n - 1 ? null : t[i + 1].t0 }));
        return segs;
      }
    } catch (e) { /* tanpa data waktu: diputar per surah */ }
  }
  return [{ a: -1, src, t0: 0, t1: null }];
}

function mrInit() {
  if (MR.el) return;
  const el = new Audio();
  MR.el = el;
  MR.pre = new Audio();
  MR.pre.preload = 'auto';
  el.preload = 'auto';
  el.addEventListener('ended', () => { if (MR.on && !MR.waiting && !MR.loading) mrSegDone(); });
  el.addEventListener('timeupdate', mrTick);
  el.addEventListener('playing', () => { if (MR.on) { MR.playing = true; MR.ended = false; mrShow(); mrLoop(); } });
  el.addEventListener('pause', () => {
    if (MR.on && !el.ended && !MR.waiting && !MR.loading && MR.playing) { MR.playing = false; mrShow(); }
  });
  el.addEventListener('error', () => { if (MR.on && el.getAttribute('src')) mrFail(); });
  if ('mediaSession' in navigator) {
    const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) { /* tidak didukung */ } };
    h('play', () => mrToggle(true));
    h('pause', () => mrToggle(false));
    h('previoustrack', () => mrStep(-1));
    h('nexttrack', () => mrStep(1));
    h('stop', () => mrClose());
  }
}

// Mulai memutar surah s dari ayat a. opt: { inner, keepRange, hold (dimuat tanpa langsung diputar), quiet }
async function mrStart(s, a = 1, opt = {}) {
  mrInit();
  const tok = ++MR.token;
  clearTimeout(MR.gapTimer);
  MR.pending = null;
  MR.waiting = false;
  MR.el.pause();
  const inner = opt.inner || mrInner();
  const qid = mrQid(inner);
  const q = QARI[qid];
  if (!mrNames) getJSON('/surat').then((l) => { mrNames = l; mrShow(); mrPanelRender(); }).catch(() => {});
  if (MR.s !== s || MR.qid !== qid) mrFreeBlobs();
  if (!opt.keepRange) MR.range = null;
  Object.assign(MR, { on: true, loading: true, playing: !opt.hold, ended: false, qid, q, inner, s, segs: [], i: 0, done: -1, repN: 0, start: [s, a, opt] });
  MR.offline = !!mrIdx()[mrKey(qid, s)];
  mrShow();
  const segs = await mrSegs(q, s).catch(() => null);
  if (tok !== MR.token) return;
  if (!segs) { mrFail(); return; }
  MR.segs = segs;
  let i = 0;
  if (segs[0].a === -1) {
    if (a > 1 && !opt.quiet) toast(`${q.name} belum punya data waktu per ayat — diputar dari awal surah`, 3500);
  } else if (a > 1) i = Math.max(0, segs.findIndex((x) => x.a === a));
  await mrLoadSeg(i, !!opt.hold);
}

async function mrSrc(url) {
  if (MR.blobs.has(url)) return MR.blobs.get(url);
  if (MR.offline || !navigator.onLine) {
    try {
      const hit = await (await caches.open(MR_CACHE)).match(url);
      if (hit) {
        const u = URL.createObjectURL(await hit.blob());
        MR.blobs.set(url, u);
        return u;
      }
    } catch (e) { /* abaikan */ }
  }
  return url;
}
function mrFreeBlobs() {
  MR.blobs.forEach((u) => URL.revokeObjectURL(u));
  MR.blobs.clear();
}

async function mrLoadSeg(i, hold = false) {
  const tok = MR.token;
  const seg = MR.segs[i];
  if (!seg) return;
  clearTimeout(MR.gapTimer);
  Object.assign(MR, { pending: null, waiting: false, ended: false, i, done: -1, loading: true, playing: !hold });
  const el = MR.el;
  if (el.dataset.u !== seg.src || el.error) {
    const src = await mrSrc(seg.src);
    if (tok !== MR.token) return;
    el.src = src;
    el.dataset.u = seg.src;
  }
  el.defaultPlaybackRate = state.settings.mrRate;
  el.playbackRate = state.settings.mrRate;
  try { el.currentTime = seg.t0 / 1000; } catch (e) { /* abaikan */ }
  mrShow();
  if (!hold) {
    try { await el.play(); } catch (e) {
      if (tok !== MR.token) return;
      if (e.name === 'NotAllowedError') MR.playing = false;
      else if (e.name !== 'AbortError') { MR.loading = false; mrFail(); return; }
    }
  }
  if (tok !== MR.token) return;
  MR.loading = false;
  mrShow();
  mrPreload();
}

// Berkas ayat berikutnya dimuat lebih dulu (elemen kedua, tidak diputar) agar jeda antarayat singkat.
async function mrPreload() {
  const seg = MR.segs[MR.i];
  const nx = MR.segs[MR.i + 1];
  if (!seg || !nx || nx.src === seg.src || MR.pre.dataset.u === nx.src) return;
  const tok = MR.token;
  const src = await mrSrc(nx.src);
  if (tok !== MR.token) return;
  MR.pre.src = src;
  MR.pre.dataset.u = nx.src;
  MR.pre.load();
}

function mrTick() {
  mrProg();
  if (!MR.on || MR.waiting || MR.loading) return;
  const seg = MR.segs[MR.i];
  if (seg && seg.t1 != null && MR.done !== MR.i && MR.el.currentTime * 1000 >= seg.t1 - 40) {
    MR.done = MR.i;
    mrSegDone();
  }
}
function mrLoop() {
  cancelAnimationFrame(MR.raf);
  const step = () => {
    if (!MR.on || !MR.playing) return;
    mrTick();
    MR.raf = requestAnimationFrame(step);
  };
  MR.raf = requestAnimationFrame(step);
}
function mrProg() {
  const bar = $('#mr-prog');
  const seg = MR.segs[MR.i];
  const el = MR.el;
  if (!bar || !seg || !el) return;
  const t = el.currentTime * 1000;
  const t1 = seg.t1 != null ? seg.t1 : el.duration * 1000;
  const f = t1 > seg.t0 ? (t - seg.t0) / (t1 - seg.t0) : 0;
  bar.style.width = `${Math.max(0, Math.min(1, f || 0)) * 100}%`;
}

function mrGapMs(seg) {
  const g = +state.settings.mrGap;
  if (!g) return 0;
  if (g > 0) return g * 1000;
  // Sepanjang ayat: jeda selama ayat itu dibaca (untuk menirukan).
  const len = (seg.t1 != null ? seg.t1 : MR.el.duration * 1000) - seg.t0;
  return Math.max(1500, Math.min(90000, (len || 0) / state.settings.mrRate));
}

// Satu potongan (ayat) selesai: ulang ayat, ulang rentang, jeda, lalu ayat/surah berikutnya.
function mrSegDone() {
  const seg = MR.segs[MR.i];
  if (!seg) return;
  let next = MR.i + 1;
  let jump = false;
  if (seg.a >= 1) {
    if (MR.repN + 1 < state.settings.mrRep) {
      MR.repN++;
      next = MR.i;
      jump = true;
    } else {
      MR.repN = 0;
      const r = MR.range;
      if (r && seg.a >= r.a2) {
        r.n++;
        if (r.times && r.n >= r.times) { mrEnd(`Pengulangan ayat ${r.a1 === r.a2 ? r.a1 : `${r.a1}–${r.a2}`} selesai`); return; }
        next = Math.max(0, MR.segs.findIndex((x) => x.a === r.a1));
        jump = true;
      }
    }
  }
  const gap = seg.a >= 1 ? mrGapMs(seg) : 0;
  if (next >= MR.segs.length) {
    if (MR.s >= 114) { mrEnd("Murottal selesai — akhir Al-Qur'an"); return; }
    const s = MR.s + 1;
    const go = () => mrStart(s, 1, { inner: MR.inner, quiet: true });
    if (gap) mrWait(gap, go); else go();
    return;
  }
  // Berkas per surah tanpa jeda/ulang: audio dibiarkan mengalir, hanya penanda ayat yang pindah.
  if (!jump && !gap && seg.t1 != null && MR.segs[next].src === seg.src) {
    MR.i = next;
    MR.done = -1;
    mrShow();
    return;
  }
  if (gap) mrWait(gap, () => mrLoadSeg(next)); else mrLoadSeg(next);
}
function mrWait(ms, fn) {
  MR.waiting = true;
  MR.pending = fn;
  MR.el.pause();
  mrShow();
  clearTimeout(MR.gapTimer);
  MR.gapTimer = setTimeout(() => {
    if (MR.pending !== fn) return;
    MR.pending = null;
    MR.waiting = false;
    fn();
  }, ms);
}
function mrEnd(msg) {
  clearTimeout(MR.gapTimer);
  Object.assign(MR, { pending: null, waiting: false, playing: false, ended: true, loading: false });
  if (MR.el) MR.el.pause();
  mrShow();
  if (msg) toast(msg, 3000);
}
function mrFail() {
  if (MR.el) MR.el.dataset.u = ''; // diputar lagi: berkas dimuat ulang
  mrEnd(null);
  if (Date.now() - MR.failAt < 2000) return;
  MR.failAt = Date.now();
  toast(navigator.onLine
    ? 'Audio belum bisa diputar. Periksa koneksi internet lalu coba lagi.'
    : 'Sedang offline. Simpan audio surah ini (di pengaturan murottal) saat online agar bisa diputar tanpa internet.', 4500);
}

function mrToggle(force) {
  if (!MR.on) return;
  const play = force === undefined ? !MR.playing : force;
  const el = MR.el;
  if (!play) {
    if (MR.waiting) { clearTimeout(MR.gapTimer); MR.waiting = false; } // MR.pending tetap: dilanjutkan saat diputar
    MR.playing = false;
    if (el) el.pause();
    mrShow();
    return;
  }
  if (!MR.segs.length) { if (MR.start) mrStart(...MR.start); return; }
  if (MR.pending) { const f = MR.pending; MR.pending = null; f(); return; }
  if (MR.ended) {
    if (MR.range) { MR.range.n = 0; mrLoadSeg(Math.max(0, MR.segs.findIndex((x) => x.a === MR.range.a1))); return; }
    mrLoadSeg(MR.i);
    return;
  }
  MR.playing = true;
  mrShow();
  el.play().catch(() => { MR.playing = false; mrShow(); });
}
function mrGoAyah(a) {
  const i = MR.segs.findIndex((x) => x.a === a);
  if (i < 0) return;
  MR.repN = 0;
  mrLoadSeg(i);
}
// Ayat sebelumnya / berikutnya (pindah surah bila perlu). Tanpa data waktu: surah sebelumnya / berikutnya.
function mrStep(d) {
  if (!MR.on) return;
  const seg = MR.segs[MR.i];
  const opt = { inner: MR.inner };
  if (!seg || seg.a === -1) {
    const s = MR.s + d;
    if (s >= 1 && s <= 114) mrStart(s, 1, opt);
    return;
  }
  if (d < 0) {
    if (seg.a > 1) mrGoAyah(seg.a - 1);
    else if (MR.s > 1) mrStart(MR.s - 1, SURAH_AYAT[MR.s - 2], opt);
  } else if (seg.a < SURAH_AYAT[MR.s - 1]) mrGoAyah(seg.a + 1);
  else if (MR.s < 114) mrStart(MR.s + 1, 1, opt);
}
function mrClose() {
  rkTick();
  MR.token++;
  clearTimeout(MR.gapTimer);
  cancelAnimationFrame(MR.raf);
  [MR.el, MR.pre].forEach((el) => {
    if (!el) return;
    el.pause();
    el.removeAttribute('src');
    el.dataset.u = '';
    try { el.load(); } catch (e) { /* abaikan */ }
  });
  Object.assign(MR, { on: false, playing: false, loading: false, waiting: false, ended: false, pending: null, range: null, segs: [], s: 0, shownK: '', metaT: '' });
  mrFreeBlobs();
  mrMark();
  const bar = $('#mr-bar');
  if (bar) bar.hidden = true;
  document.body.classList.remove('mr-on', 'mr-playing');
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
  if (pageCur) fitPage();
}
// Riwayat tampilan diganti saat murottal aktif: lanjut di ayat yang sama dengan qari riwayat itu.
function mrRiwChanged() {
  if (!MR.on || mrInner() === MR.inner) return;
  const seg = MR.segs[MR.i];
  mrStart(MR.s, seg && seg.a > 0 ? seg.a : 1, { inner: mrInner(), hold: !MR.playing });
}

function mrBar() {
  let bar = $('#mr-bar');
  if (bar) return bar;
  bar = document.createElement('div');
  bar.id = 'mr-bar';
  bar.className = 'mr-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Pemutar murottal');
  bar.innerHTML = `
    <div class="mr-prog" aria-hidden="true"><div id="mr-prog"></div></div>
    <button type="button" class="icon-btn" data-act="mr-prev" id="mr-prev">${icon('skip-prev')}</button>
    <button type="button" class="icon-btn mr-play" data-act="mr-toggle" id="mr-play"></button>
    <button type="button" class="icon-btn" data-act="mr-next" id="mr-next">${icon('skip-next')}</button>
    <button type="button" class="mr-info" data-act="mr-panel" title="Qari, kecepatan, ulang ayat, simpan offline"><b id="mr-t"></b><small id="mr-s"></small></button>
    <button type="button" class="icon-btn" data-act="mr-panel" id="mr-set" aria-label="Pengaturan murottal: qari, kecepatan, ulang ayat, simpan offline" title="Qari, kecepatan, ulang ayat, simpan offline">${icon('settings')}</button>
    <button type="button" class="icon-btn" data-act="mr-close" aria-label="Tutup pemutar murottal" title="Tutup pemutar">${icon('close')}</button>`;
  document.body.appendChild(bar);
  return bar;
}
function mrShow() {
  rkTick();
  if (!MR.on) return;
  const bar = mrBar();
  bar.hidden = false;
  if (!document.body.classList.contains('mr-on')) {
    document.body.classList.add('mr-on');
    if (pageCur) fitPage();
  }
  const seg = MR.segs[MR.i];
  const q = MR.q;
  const nm = mrLatin(MR.s);
  let t = nm;
  if (!seg) t = `Memuat ${nm}…`;
  else if (seg.a > 0) t = `${nm} · Ayat ${seg.a}`;
  else if (seg.a === 0) t = `${nm} · ${q.kind === 'ayat' ? 'Basmalah' : 'Pembuka'}`;
  else t = `${nm} · seluruh surah`;
  const bits = [q ? q.name : '', RIWAYAH_SHORT[MR.inner] || ''];
  if (state.settings.mrRate !== 1) bits.push(mrX(state.settings.mrRate));
  if (state.settings.mrRep > 1 && mrTimed(q)) bits.push(`ulang ${state.settings.mrRep}×`);
  if (MR.range) {
    const r = MR.range;
    bits.push(`ulang ayat ${r.a1 === r.a2 ? r.a1 : `${r.a1}–${r.a2}`}${r.times ? ` (${Math.min(r.n + 1, r.times)}/${r.times})` : ' terus'}`);
  }
  if (MR.waiting) bits.unshift('Jeda…');
  $('#mr-t', bar).textContent = t;
  $('#mr-s', bar).textContent = bits.filter(Boolean).join(' · ');
  const pl = $('#mr-play', bar);
  const playing = MR.playing;
  if (pl.dataset.st !== String(playing)) {
    pl.dataset.st = String(playing);
    pl.innerHTML = icon(playing ? 'pause' : 'play');
  }
  // Cahaya ayat yang dibaca bernapas hanya saat suara benar-benar terputar (bukan dijeda/menunggu jeda antar-ayat).
  document.body.classList.toggle('mr-playing', !!(playing && !MR.waiting));
  pl.setAttribute('aria-label', playing ? 'Jeda' : 'Putar');
  pl.title = playing ? 'Jeda' : 'Putar';
  const unit = seg && seg.a === -1 ? 'Surah' : 'Ayat';
  $('#mr-prev', bar).setAttribute('aria-label', `${unit} sebelumnya`);
  $('#mr-prev', bar).title = `${unit} sebelumnya`;
  $('#mr-next', bar).setAttribute('aria-label', `${unit} berikutnya`);
  $('#mr-next', bar).title = `${unit} berikutnya`;
  bar.classList.toggle('busy', MR.loading && MR.playing);
  $('#mr-set', bar).classList.toggle('on', state.settings.mrRep > 1 || !!MR.range || +state.settings.mrGap !== 0);
  // Ayat yang sedang dibaca: disorot, dan halaman/daftar ayat mengikutinya.
  const k = seg ? `${MR.s}:${seg.a}` : '';
  if (k !== MR.shownK) {
    MR.shownK = k;
    mrMark();
    if (seg) mrFollow(seg);
  }
  if ('mediaSession' in navigator) {
    try {
      if (MR.metaT !== t && window.MediaMetadata) {
        MR.metaT = t;
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t, artist: `${q.name} · riwayat ${RIWAYAH_SHORT[MR.inner]}`, album: "Al-Qur'anku",
          artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }],
        });
      }
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    } catch (e) { /* abaikan */ }
  }
}
function mrMark() {
  $$('.mr-cur').forEach((x) => x.classList.remove('mr-cur'));
  const seg = MR.on && state.settings.mrFollow ? MR.segs[MR.i] : null;
  if (seg && seg.a >= 1) {
    if (current) {
      const el = current.n === MR.s ? $('#a' + seg.a) : null;
      if (el) el.classList.add('mr-cur');
    } else if (pageCur && !pageCur.hafal) $$(`.frame .pw[data-k="${MR.s}:${seg.a}"]`).forEach((x) => x.classList.add('mr-cur'));
  }
  spotUpdate();
}
// Ikut pindah ke halaman/ayat yang dibaca (kecuali pengguna baru saja pindah halaman sendiri, atau sedang
// membuka menu/lembar).
function mrFollow(seg) {
  if (!state.settings.mrFollow || $('dialog[open]') || navOpen || bedaOpen || amFor || markMode || readPick || quiz) return;
  if (Date.now() - MR.userNavAt < 15000) return;
  const a = Math.max(1, seg.a);
  // (pageCur bisa tersisa dari halaman mushaf sebelumnya; tampilan per ayat ditandai oleh current.)
  if (current) {
    if (current.n !== MR.s) {
      MR.followNav = true;
      location.hash = `#/surah/${MR.s}`;
      return;
    }
    const el = seg.a >= 1 ? $('#a' + seg.a) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 90) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    return;
  }
  if (pageCur && !pageCur.hafal && $('.mpage')) {
    const L = layoutMem[pageCur.inner];
    const p = L && L.where.get(`${MR.s}:${a}`);
    if (p && !pageCur.ps.includes(p)) {
      MR.followNav = true;
      location.hash = `#/hal/${p}`;
    }
  }
}

/* Panel murottal: qari, kecepatan, sorot & ikut halaman, ulang (menghafal), simpan offline. */
function mrCtxSurah() {
  if (MR.prefill) return MR.prefill.s;
  if (MR.on) return MR.s;
  if (current) return current.n;
  if (pageCur && !pageCur.hafal) return pageCur.first[0];
  return 1;
}
function mrPanel() {
  let dlg = $('#mr-dlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'mr-dlg';
    dlg.setAttribute('aria-label', 'Murottal');
    document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { MR.prefill = null; });
    dlg.addEventListener('change', mrPanelChange);
    // Nomor ayat rentang yang sedang diketik tetap ada saat panel digambar ulang.
    dlg.addEventListener('input', (e) => {
      if (e.target.id !== 'mr-a1' && e.target.id !== 'mr-a2') return;
      MR.prefill = { s: mrCtxSurah(), a1: parseInt($('#mr-a1').value, 10) || 1, a2: parseInt($('#mr-a2').value, 10) || 1 };
    });
  }
  if (!mrNames) getJSON('/surat').then((l) => { mrNames = l; mrPanelRender(); mrShow(); }).catch(() => {});
  mrPanelRender();
  if (!dlg.open) dlg.showModal();
}
function mrPanelRender() {
  const dlg = $('#mr-dlg');
  if (!dlg) return;
  const st = state.settings;
  const s = mrCtxSurah();
  const n = SURAH_AYAT[s - 1];
  const inner = MR.on && !MR.prefill ? MR.inner : mrInner();
  const qid = mrQid(inner);
  const q = QARI[qid];
  const timed = mrTimed(q);
  const seg = MR.on && MR.s === s ? MR.segs[MR.i] : null;
  const r = MR.range && MR.s === s ? MR.range : null;
  const pf = MR.prefill;
  const lr = state.lastRead;
  const curA = seg && seg.a > 0 ? seg.a
    : current ? (lr && lr.surah === s ? lr.ayat : 1)
      : pageCur && pageCur.first[0] === s ? pageCur.first[1] : 1;
  const a1 = r ? r.a1 : pf ? pf.a1 : curA;
  const a2 = r ? r.a2 : pf ? pf.a2 : Math.min(n, a1 + 4);
  const seg2 = (vals, cur, act, fmt, off = false) => `<div class="seg mr-seg" role="group">${vals.map((v) => `
      <button type="button" class="${v === cur ? 'active' : ''}" aria-pressed="${v === cur}" data-act="${act}" data-v="${v}"${off ? ' disabled' : ''}>${fmt(v)}</button>`).join('')}</div>`;
  // Qari dikelompokkan (Imam Masjidil Haram, Imam Masjid Nabawi, qari lain) bila riwayat itu punya kelompok.
  const qopt = (riw, cur) => {
    const list = Object.entries(QARI).filter(([, x]) => x.riw === riw);
    const o = ([k, x]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(x.name)}${mrTimed(x) ? '' : ' — tanpa sorot ayat'}</option>`;
    if (!list.some(([, x]) => x.grp)) return list.map(o).join('');
    return QARI_GRP.map(([g, lbl]) => {
      const it = list.filter(([, x]) => (x.grp || '') === g);
      return it.length ? `<optgroup label="${esc(lbl)}">${it.map(o).join('')}</optgroup>` : '';
    }).join('');
  };
  const idx = mrIdx();
  const saved = idx[mrKey(qid, s)];
  const all = Object.entries(idx);
  const total = all.reduce((t, [, v]) => t + (v.b || 0), 0);
  const dlHere = MR.dl && MR.dl.qid === qid && MR.dl.s === s;
  dlg.innerHTML = `
    <div class="sheet mr-sheet">
      <div class="sheet-head">
        <h2>${icon('headphones')} Murottal</h2>
        <button type="button" class="icon-btn" data-act="mr-pclose" aria-label="Tutup">${icon('close')}</button>
      </div>
      <label class="field"><span>Qari riwayat Hafs</span><select name="mrHafs">${qopt('hafs', st.mrHafs)}</select></label>
      <label class="field"><span>Qari riwayat Syu'bah</span><select name="mrSyubah">${qopt('syubah', st.mrSyubah)}</select></label>
      <p class="hint">Yang diputar mengikuti riwayat yang sedang tampil (sekarang ${RIW_NAME[inner]}: ${esc(q.name)}).</p>
      <div class="field"><span>Kecepatan</span>${seg2(MR_RATES, st.mrRate, 'mr-rate', mrX)}</div>
      <label class="switch"><input type="checkbox" name="mrFollow"${st.mrFollow ? ' checked' : ''}><span>Sorot ayat yang dibaca &amp; ikut pindah halaman</span></label>

      <h3>Ulang (menghafal)</h3>
      ${timed ? '' : `<p class="hint">${esc(q.name)} belum punya data waktu per ayat, jadi ayat tidak bisa diulang satu per satu. Untuk menghafal, pilih ${q.riw === 'syubah' ? 'Ali al-Hudhaifi' : 'qari Hafs lain'}.</p>`}
      <div class="field"><span>Ulang tiap ayat</span>${seg2(MR_REPS, st.mrRep, 'mr-rep', (v) => (v === 1 ? 'Tidak' : `${v}×`), !timed)}</div>
      <div class="field"><span>Jeda sesudah tiap ayat (untuk menirukan)</span>${seg2(MR_GAPS, +st.mrGap, 'mr-gap', (v) => MR_GAP_LBL[v], !timed)}</div>
      <div class="field"><span>Ulang rentang ayat · ${esc(mrLatin(s))}</span>
        <div class="mr-range">Ayat <input type="number" id="mr-a1" min="1" max="${n}" value="${a1}" inputmode="numeric" aria-label="Dari ayat"${timed ? '' : ' disabled'}>
          sampai <input type="number" id="mr-a2" min="1" max="${n}" value="${a2}" inputmode="numeric" aria-label="Sampai ayat"${timed ? '' : ' disabled'}></div>
        ${seg2(MR_RTIMES, r ? r.times : MR.rtimes, 'mr-rtimes', (v) => (v ? `${v}×` : 'Terus-menerus'), !timed)}
        <div class="row-btns">
          <button type="button" class="btn primary" data-act="mr-range-go"${timed ? '' : ' disabled'}>${icon('repeat')} ${r ? 'Mulai ulang dari awal rentang' : 'Putar &amp; ulang rentang ini'}</button>
          ${r ? '<button type="button" class="btn" data-act="mr-range-off">Hentikan pengulangan</button>' : ''}
        </div>
      </div>

      <h3>Simpan offline</h3>
      <p class="hint" id="mr-dl-st">${saved
        ? `Audio ${esc(mrLatin(s))} (${esc(q.name)}) sudah tersimpan di perangkat · ${mrMB(saved.b)} MB ✓`
        : `Simpan audio ${esc(mrLatin(s))} (${esc(q.name)}) agar bisa diputar tanpa internet.`}</p>
      <div class="progress" id="mr-dl-bar"${dlHere ? '' : ' hidden'}><div></div></div>
      <div class="row-btns">${saved
        ? `<button type="button" class="btn" data-act="mr-del" data-k="${esc(mrKey(qid, s))}">${icon('trash')} Hapus audio surah ini</button>`
        : `<button type="button" class="btn" data-act="mr-dl" data-q="${esc(qid)}" data-s="${s}"${MR.dl ? ' disabled' : ''}>${icon('download')} Simpan audio surah ini</button>`}</div>
      ${all.length ? `<details class="info mr-saved"><summary>Audio tersimpan: ${all.length} surah · ${mrMB(total)} MB</summary>
        ${all.map(([k, v]) => {
          const [qq, ss] = k.split('|');
          const x = QARI[qq];
          return `<div class="mr-sv"><span>${esc(mrLatin(+ss))} · ${esc(x ? x.name : qq)} (${x ? RIWAYAH_SHORT[x.riw] : ''}) · ${mrMB(v.b || 0)} MB</span>
            <button type="button" class="icon-btn" data-act="mr-del" data-k="${esc(k)}" aria-label="Hapus audio ${esc(mrLatin(+ss))}">${icon('trash')}</button></div>`;
        }).join('')}
        <button type="button" class="btn ghost" data-act="mr-del-all">Hapus semua audio tersimpan</button></details>` : ''}
      <p class="source">Audio Hafs per ayat: <a href="https://everyayah.com" target="_blank" rel="noopener">everyayah.com</a>.
        Audio Syu'bah, Bandar Baleela, Badr al-Turki, &amp; data waktu ayatnya: <a href="https://mp3quran.net" target="_blank" rel="noopener">mp3quran.net</a>.</p>
    </div>`;
}
function mrPanelChange(e) {
  const t = e.target;
  const st = state.settings;
  if (t.name === 'mrHafs' || t.name === 'mrSyubah') {
    if (!QARI[t.value]) return;
    st[t.name] = t.value;
    saveState();
    if (MR.on && QARI[t.value].riw === MR.inner) {
      const seg = MR.segs[MR.i];
      if (!mrTimed(QARI[t.value])) MR.range = null;
      mrStart(MR.s, seg && seg.a > 0 ? seg.a : 1, { inner: MR.inner, keepRange: true, hold: !MR.playing });
    }
    mrPanelRender();
  } else if (t.name === 'mrFollow') {
    st.mrFollow = t.checked;
    saveState();
    MR.shownK = '';
    mrMark();
    if (MR.on) mrShow();
  }
}
function mrRangeGo() {
  const s = mrCtxSurah();
  const n = SURAH_AYAT[s - 1];
  let a1 = parseInt(($('#mr-a1') || {}).value, 10);
  let a2 = parseInt(($('#mr-a2') || {}).value, 10);
  if (!(a1 >= 1 && a1 <= n) || !(a2 >= 1 && a2 <= n)) { toast(`Isi nomor ayat 1–${n}`); return; }
  if (a2 < a1) [a1, a2] = [a2, a1];
  const inner = MR.on && !MR.prefill ? MR.inner : mrInner();
  MR.range = { a1, a2, times: MR.rtimes, n: 0 };
  MR.prefill = null;
  const dlg = $('#mr-dlg');
  if (dlg && dlg.open) dlg.close();
  if (MR.on && MR.s === s && MR.inner === inner && MR.segs.length) { mrGoAyah(a1); mrShow(); } else mrStart(s, a1, { inner, keepRange: true });
}

// Simpan audio satu surah (qari qid) ke perangkat.
async function mrDownload(qid, s) {
  const q = QARI[qid];
  if (MR.dl || !q || !('caches' in window)) return;
  const n = SURAH_AYAT[s - 1];
  const urls = q.kind === 'ayat'
    ? [...(s !== 1 && s !== 9 ? [mrAyahURL(q, 1, 1)] : []), ...Array.from({ length: n }, (_, i) => mrAyahURL(q, s, i + 1))]
    : [mrSurahURL(q, s)];
  MR.dl = { qid, s };
  mrPanelRender();
  const prog = (f, txt) => {
    if (!MR.dl || MR.dl.qid !== qid || MR.dl.s !== s) return;
    const b = $('#mr-dl-bar');
    if (b) { b.hidden = false; b.firstElementChild.style.width = `${Math.round(f * 100)}%`; }
    const el = $('#mr-dl-st');
    if (el) el.textContent = txt;
  };
  try {
    const c = await caches.open(MR_CACHE);
    if (q.read) { try { await mrTiming(q, s); } catch (e) { /* diputar tanpa sorot ayat */ } }
    let bytes = 0;
    if (q.kind === 'ayat') {
      const queue = [...urls];
      let done = 0;
      const worker = async () => {
        while (queue.length) {
          const u = queue.shift();
          const hit = await c.match(u);
          let b;
          if (hit) b = await hit.blob();
          else {
            const res = await fetch(u);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            b = await res.blob();
            await c.put(u, new Response(b, { headers: { 'Content-Type': 'audio/mpeg' } }));
          }
          bytes += b.size;
          done++;
          prog(done / urls.length, `Menyimpan… ${done}/${urls.length} berkas (${mrMB(bytes)} MB)`);
        }
      };
      await Promise.all([worker(), worker(), worker()]);
    } else {
      const res = await fetch(urls[0]);
      if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
      const total = +res.headers.get('content-length') || 0;
      const rd = res.body.getReader();
      const parts = [];
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        parts.push(value);
        bytes += value.length;
        prog(total ? bytes / total : 0, `Menyimpan… ${mrMB(bytes)}${total ? ` / ${mrMB(total)}` : ''} MB`);
      }
      const b = new Blob(parts, { type: 'audio/mpeg' });
      await c.put(urls[0], new Response(b, { headers: { 'Content-Type': 'audio/mpeg' } }));
      bytes = b.size;
    }
    const idx = mrIdx();
    idx[mrKey(qid, s)] = { b: bytes, t: Date.now() };
    mrIdxSave(idx);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if (MR.on && MR.qid === qid && MR.s === s) MR.offline = true;
    toast(`Audio ${mrLatin(s)} (${q.name}) tersimpan untuk offline`);
  } catch (e) {
    toast(e && e.name === 'QuotaExceededError'
      ? 'Ruang penyimpanan perangkat tidak cukup.'
      : 'Gagal menyimpan audio. Periksa koneksi internet lalu coba lagi.', 4000);
  }
  MR.dl = null;
  mrPanelRender();
}
async function mrDelete(key) {
  const [qid, ss] = String(key).split('|');
  const s = +ss;
  const q = QARI[qid];
  const idx = mrIdx();
  delete idx[key];
  mrIdxSave(idx);
  if (q && s && 'caches' in window) {
    const c = await caches.open(MR_CACHE);
    // Basmalah (= Al-Fatihah ayat 1) dipakai bersama semua surah qari ini: dihapus bila tak ada lagi yang tersimpan.
    const shared = Object.keys(idx).some((k) => k.startsWith(qid + '|'));
    const bsm = mrAyahURL(q, 1, 1);
    const urls = q.kind === 'ayat'
      ? [...Array.from({ length: SURAH_AYAT[s - 1] }, (_, i) => mrAyahURL(q, s, i + 1)), bsm].filter((u) => !(shared && u === bsm))
      : [mrSurahURL(q, s)];
    await Promise.all(urls.map((u) => c.delete(u)));
  }
  if (MR.qid === qid && MR.s === s) MR.offline = false;
  toast('Audio dihapus dari perangkat');
  mrPanelRender();
}
async function mrDeleteAll() {
  if (!window.confirm('Hapus semua audio murottal yang tersimpan di perangkat ini?')) return;
  mrIdxSave({});
  try { await caches.delete(MR_CACHE); } catch (e) { /* abaikan */ }
  MR.offline = false;
  toast('Semua audio tersimpan dihapus');
  mrPanelRender();
}
// Tombol Murottal (ikon play) di bilah alat: mulai dari ayat pertama halaman (atau ayat yang sedang dibaca di tampilan
// per ayat); bila murottal sudah aktif, buka panelnya.
function mrOpen() {
  if (MR.on) { mrPanel(); return; }
  if (current) {
    const lr = state.lastRead;
    mrStart(current.n, lr && lr.surah === current.n ? lr.ayat : 1);
  } else if (pageCur && !pageCur.hafal) mrStart(pageCur.first[0], pageCur.first[1]);
}

/* ---------------- Aksi (delegasi klik) ---------------- */
// Menu "Lainnya" di bilah alat halaman mushaf (HP): waqaf, hafalan, tampilan per ayat.
function setRtMore(open, focusBtn) {
  const m = $('#rt-more');
  const b = $('[data-act="rt-more"]');
  if (!m || !b) return;
  m.classList.toggle('open', open);
  b.setAttribute('aria-expanded', String(open));
  if (open) { const f = $('.rt', m); if (f && b.matches(':focus-visible')) f.focus(); }
  else if (focusBtn) b.focus();
}
document.addEventListener('click', (e) => {
  // Menu "Lainnya" terbuka: ketuk di luarnya hanya menutup menu; memilih isinya menutup menu lalu
  // menjalankan pilihan itu.
  if ($('#rt-more.open') && !e.target.closest('[data-act="rt-more"]')) {
    setRtMore(false);
    if (!e.target.closest('#rt-more')) return;
  }
  // Deret halaman/ayat terbuka: ketuk di luarnya hanya menutup deret.
  if (navOpen && !e.target.closest('#nav-sheet')) { closeNavSheet(); return; }
  // Dropdown surah/juz terbuka: ketuk di luarnya hanya menutup dropdown.
  if ($('.dd-menu') && !e.target.closest('.dd-menu, .dd-btn')) { closeDD(); return; }
  // Tahfidz: ketuk kata → intip (saat menghafal) atau tandai salah (saat mencocokkan).
  if (tfS && !e.target.closest('#tf-bar')) {
    const w = e.target.closest('#reader .pw[data-w]');
    if (w && tfTap(w)) return;
  }
  // Memilih ayat bacaan terakhir: ketuk kata mana pun dari ayat itu.
  if (readPick && pageCur && !pageCur.hafal && !current) {
    const w = e.target.closest('.frame .pw[data-k]');
    if (w) {
      const [s, a] = w.dataset.k.split(':').map(Number);
      const su = pageCur.nameOf(s);
      const mp = w.closest('.mpage');
      setReadPick(false);
      setReadMark(s, a, su ? su.namaLatin : `Surah ${s}`, mp ? +mp.dataset.p : pageCur.p);
      if (state.readMark) flashAyat(w.dataset.k);
      return;
    }
  }
  if (markMode && (current || (pageCur && !pageCur.hafal))) {
    const w = e.target.closest(current ? '.arab .w' : '.frame .pw[data-w]');
    if (w) { openWordSheet(w); return; }
  }
  // Ketuk nomor ayat di halaman mushaf → deret nomor ayat surah itu untuk pindah ke ayat lain.
  if (pageCur && !pageCur.hafal && !current && !markMode) {
    const en = e.target.closest('.frame .pw.end[data-k]');
    if (en) {
      const [s, a] = en.dataset.k.split(':').map(Number);
      openAyatStrip(s, a);
      return;
    }
  }
  // Kata bertanda beda riwayat (halaman mushaf atau per ayat): tampilkan perbedaan bacaannya.
  const qw = e.target.closest('.frame .pw[data-qn], .arab mark.qv');
  if (qw) { openBedaSheet(qw); return; }
  // Kata dengan keterangan cara baca (bacaan khusus dalam satu riwayat).
  const kw = e.target.closest('.frame .pw.kt, .arab .w.kt');
  if (kw) { openKetSheet(kw); return; }
  // Ketuk di luar lembar perbedaan → tutup.
  if (bedaOpen && !e.target.closest('#word-sheet, [data-act="pn-show"]')) {
    closeWordSheet();
    if (!e.target.closest('[data-act]')) return;
  }
  const btn = e.target.closest('[data-act]');
  if (!btn) {
    // Mode baca: ketuk halaman (bukan tombol/tautan) untuk menampilkan/menyembunyikan bilah alat.
    if (pageCur && !pageCur.hafal && !markMode && e.target.closest('#reader')
      && !e.target.closest('a, button, input, select, label, summary, #word-sheet')) toggleChrome();
    return;
  }
  const act = btn.dataset.act;
  const ayatEl = btn.closest('.ayat');
  const no = ayatEl ? +ayatEl.dataset.ayat : 0;

  switch (act) {
    case 'settings': openSettings(); break;
    case 'rt-more': setRtMore(btn.getAttribute('aria-expanded') !== 'true'); break;
    case 'set-open': openSettings(btn.dataset.g); break;
    // Permainan & kuis
    case 'gm-open': gmOpen(btn.dataset.g, btn.dataset.src); break;
    case 'gm-go': gmGo(btn.dataset.g); break;
    case 'gm-n': case 'gm-dir':
      $$(`[data-act="${act}"]`, btn.parentElement).forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn); });
      break;
    case 'gm-pick': gmPick(+btn.dataset.i); break;
    case 'gm-next': if (gm && gm.answered && !gm.kilat) { gm.i++; gmShow(); } break;
    case 'gm-again': route(); break;
    case 'gm-sus': gmSusunTap(+btn.dataset.i); break;
    case 'gm-sus-hint': gmSusunTap(-1, true); break;
    case 'gm-kstart': gmKilatStart(); break;
    // Tahfidz
    case 'tf-m': state.tahfidz.pref.m = btn.dataset.v === 'pct' ? 'pct' : 'lv'; saveState(); tfApply(); tfBar(); break;
    case 'tf-lv': state.tahfidz.pref.lv = Math.min(3, Math.max(0, +btn.dataset.v || 0)); saveState(); tfApply(); tfBar(); break;
    case 'tf-rec': tfRecStart(); break;
    case 'tf-rec-stop': tfRecStop(); break;
    case 'tf-rec-cancel': tfRecStop(true); break;
    case 'tf-last': tfPlayLast(); break;
    case 'tf-cek': tfPhase('cek'); break;
    case 'tf-back': { const au = $('#tf-audio'); if (au) au.pause(); tfPhase('hafal'); break; }
    case 'tf-rate': tfRateNow(btn.dataset.r); break;
    case 'sr-start': srStart(); break;
    case 'sr-stop': srFinish(); break;
    case 'sr-cancel': srCancel(); break;
    case 'sr-pause': if (SR) { SR.autoPaused = false; srPause(!SR.paused); } break;
    case 'sr-close': srClosePanel(); break;
    case 'sr-play': srPlay(+btn.dataset.s, +btn.dataset.a); break;
    case 'sr-unmark': {
      const w = tfS && tfS.words[+btn.dataset.i];
      if (w) { w.classList.remove('err', 'sr-beda', 'sr-miss'); delete w.dataset.sr; delete w.dataset.heard; }
      srClosePanel();
      break;
    }
    case 'tf-new': tfNewOpen(); break;
    case 'tf-go': tfGo(); break;
    case 'tf-target': tfTargetOpen(); break;
    case 'tf-tsave': tfTargetSave(); break;
    case 'tf-unit': case 'tf-ord': case 'tf-tunit':
      $$(`[data-act="${act}"]`, btn.parentElement).forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn); });
      if (act === 'tf-unit') $$('#tf-dlg .tf-f').forEach((f) => { f.hidden = f.dataset.u !== btn.dataset.v; });
      break;
    case 'tf-off': btn.classList.toggle('on'); btn.setAttribute('aria-pressed', btn.classList.contains('on')); break;
    case 'tf-tdel':
      if (confirm('Hapus target hafalan? Daftar hafalan dan jadwal murajaah tidak ikut terhapus.')) {
        state.tahfidz.target = null; saveState(); $('#tf-dlg').close(); route();
      }
      break;
    case 'tf-del': {
      const k = btn.dataset.k;
      const u = tfParse(k);
      if (u && confirm(`Hapus "${tfLabel(u)}" dari daftar hafalan? Jadwal murajaah dan rekaman terakhirnya ikut terhapus.`)) {
        delete state.tahfidz.items[k]; saveState(); tfRecDo('del', k); route();
      }
      break;
    }
    case 'hl-go': {
      const v = parseInt(($('#hl-page') || {}).value, 10);
      if (v >= 1 && v <= 604) location.hash = `#/hal/${v}`;
      else toast('Isi nomor halaman 1–604');
      break;
    }
    case 'retry': route(); break;
    case 'riw-sw': {
      const base = btn.dataset.v === 'syubah' ? 'syubah' : 'hafs';
      const r = riwFrom(base, hasMarks(state.settings.riwayah));
      if (r === state.settings.riwayah) break;
      state.settings.riwayah = r;
      saveState();
      applySettings();
      toast(`Riwayat ${RIW_NAME[base]}`);
      // Tetap di posisi ayat yang sedang dibaca.
      const lr = state.lastRead;
      const hash = current && lr && lr.surah === current.n && lr.ayat > 1 ? `#/surah/${current.n}/${lr.ayat}` : null;
      if (hash && location.hash !== hash) location.hash = hash; else route();
      mrRiwChanged();
      break;
    }
    case 'mark': {
      if (!current) break;
      const on = toggleBookmark(current.data, no);
      btn.classList.toggle('on', on);
      btn.innerHTML = icon(on ? 'bookmark-on' : 'bookmark');
      break;
    }
    case 'copy': if (current) copyAyat(current.data, no); break;
    case 'mark-mode':
      setMarkMode(!markMode);
      break;
    case 'read-pick': setReadPick(!readPick); break;
    case 'read-here': if (current) setReadMark(current.n, no, current.data.namaLatin, null); break;
    // Menu ayat (halaman mushaf)
    case 'am-note': if (amFor) { const m = amFor; closeWordSheet(); openNoteDlg(m.s, m.a, m.nm); } break;
    case 'am-read': if (amFor) {
      const m = amFor;
      closeWordSheet();
      setReadMark(m.s, m.a, m.nm, m.page);
      if (state.readMark) flashAyat(m.k);
    } break;
    case 'am-bm': if (amFor) { const m = amFor; closeWordSheet(); bookmarkFromPage(m.s, m.a); } break;
    case 'am-copy': if (amFor) { const m = amFor; closeWordSheet(); copyAyatFromPage(m.s, m.a, m.nm); } break;
    case 'am-trans': amShowTrans(); break;
    case 'am-tj': if (amFor) { amFor.tj = true; renderAyatMenu(); } break;
    // Catatan ayat: dari tampilan per ayat, dari daftar di tab Penanda, atau dari jendela catatan.
    case 'note-edit': {
      if (btn.dataset.k) {
        const [s, a] = btn.dataset.k.split(':').map(Number);
        openNoteDlg(s, a, btn.dataset.nm || `Surah ${s}`);
      } else if (current && no) openNoteDlg(current.n, no, current.data.namaLatin);
      break;
    }
    case 'note-save': {
      const dlg = $('#note-dlg');
      if (!dlg) break;
      saveNote(dlg.dataset.k, dlg.dataset.nm, $('#note-text', dlg).value);
      dlg.close();
      break;
    }
    case 'note-del': {
      const dlg = btn.closest('#note-dlg');
      const k = dlg ? dlg.dataset.k : btn.dataset.k;
      if (k && deleteNote(k) && dlg) dlg.close();
      break;
    }
    case 'pn-show': openBedaSheet(btn); break;
    case 'pg-strip': openPageStrip(); break;
    case 'ayat-strip': closeDD(); openAyatStrip(+btn.dataset.s); break;
    case 'dd': openDD(btn.dataset.v, btn); break;
    // Keterangan dulu, lalu tulisan Arabnya diisolasi (RLI…PDI) agar urutan teks campuran tidak kacau.
    case 'rub-info': toast(`${btn.dataset.id} — ⁧${btn.dataset.ar}⁩`); break;
    case 'sh-info': {
      const s = +btn.dataset.s;
      const su = pageCur && pageCur.nameOf ? pageCur.nameOf(s) : null;
      toast(`${su ? su.namaLatin : `Surah ${s}`} · ${placeLabel(s)} · ${SURAH_AYAT[s - 1]} ayat`);
      break;
    }
    case 'dd-go': ddGo(+btn.dataset.p, btn.dataset.k); break;
    case 'ayat-go': goAyat(+btn.dataset.s, +btn.dataset.a); break;
    case 'nav-close': closeNavSheet(); break;
    case 'view-page': if (markMode) setMarkMode(false); switchView('halaman'); break;
    case 'view-ayat': switchView('ayat'); break;
    case 'view-set': {
      const v = btn.dataset.v;
      if (v !== 'ayat' && v !== 'halaman') break;
      state.settings.view = v;
      saveState();
      toast(v === 'halaman' ? 'Baca per halaman mushaf (15 baris)' : 'Baca per ayat dengan terjemahan');
      route();
      break;
    }
    case 'ws-close': closeWordSheet(); break;
    case 'ws-waqf': wbToggle('w'); break;
    case 'ws-ibt': wbToggle('i'); break;
    case 'ws-clear': {
      if (!wsTarget) break;
      const t = wsTarget;
      delete state.wb[`${t.s}:${t.no}`];
      saveState();
      closeWordSheet();
      afterWbChange(t);
      toast('Tanda di ayat ini dihapus');
      break;
    }
    case 'wb-del':
      delete state.wb[btn.dataset.k];
      saveState();
      route();
      break;
    case 'bm-del': {
      const s = +btn.dataset.s;
      const a = +btn.dataset.a;
      state.bookmarks = state.bookmarks.filter((b) => !(b.surah === s && b.ayat === a));
      saveState();
      route();
      break;
    }
    case 'hf-level': {
      const l = btn.dataset.l;
      if (!HF_LEVELS[l]) break;
      state.settings.hfLevel = l;
      saveState();
      route(); // mulai ulang dengan tingkat baru
      break;
    }
    case 'hf-pick': quizPick(+btn.dataset.i); break;
    case 'tq-pick': tqPick(+btn.dataset.i); break;
    case 'tq-next': if (tq) { tq.i++; tqShow(); window.scrollTo(0, 0); } break;
    case 'tq-again': route(); break;
    case 'tq-mat': {
      const m = btn.dataset.m;
      if (!TQ_MAT.includes(m)) break;
      const cur = state.settings.tjMat;
      const on = !cur.includes(m);
      if (!on && cur.length === 1) { toast('Pilih minimal satu materi'); break; }
      state.settings.tjMat = TQ_MAT.filter((k) => (k === m ? on : cur.includes(k)));
      saveState();
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on);
      break;
    }
    case 'tq-start': {
      const v = parseInt(($('#tq-page') || {}).value, 10);
      if (v >= 1 && v <= 604) location.hash = `#/tajwid/${v}`;
      else toast('Isi nomor halaman 1–604');
      break;
    }
    case 'hf-hint': quizHint(); break;
    case 'hf-restart': route(); break;
    case 'hf-start': {
      const v = parseInt(($('#hf-page') || {}).value, 10);
      if (v >= 1 && v <= 604) location.hash = `#/hafalan/${v}`;
      else toast('Isi nomor halaman 1–604');
      break;
    }
    case 'download-all': downloadAll(btn); break;
    case 'qpc-save': qpcSaveAll(btn); break;
    // Murottal
    case 'mr-open': mrOpen(); break;
    case 'mr-here': if (current && no) mrStart(current.n, no); break;
    case 'am-play': if (amFor) { const m = amFor; closeWordSheet(); mrStart(m.s, m.a); } break;
    case 'am-rep': if (amFor) { const m = amFor; closeWordSheet(); MR.prefill = { s: m.s, a1: m.a, a2: m.a }; mrPanel(); } break;
    case 'mr-toggle': mrToggle(); break;
    case 'mr-prev': mrStep(-1); break;
    case 'mr-next': mrStep(1); break;
    case 'mr-close': mrClose(); break;
    case 'mr-panel': { const sd = $('#settings'); if (sd && sd.open) sd.close(); mrPanel(); break; }
    case 'mr-pclose': { const d = $('#mr-dlg'); if (d) d.close(); break; }
    case 'mr-rate': case 'mr-rep': case 'mr-gap': case 'mr-rtimes': {
      const v = act === 'mr-rate' ? parseFloat(btn.dataset.v) : parseInt(btn.dataset.v, 10);
      const ok = { 'mr-rate': MR_RATES, 'mr-rep': MR_REPS, 'mr-gap': MR_GAPS, 'mr-rtimes': MR_RTIMES }[act];
      if (!ok.includes(v)) break;
      $$('button', btn.parentElement).forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn); });
      if (act === 'mr-rate') {
        state.settings.mrRate = v;
        [MR.el, MR.pre].forEach((el) => { if (el) { el.defaultPlaybackRate = v; el.playbackRate = v; } });
      } else if (act === 'mr-rep') { state.settings.mrRep = v; MR.repN = 0; } else if (act === 'mr-gap') state.settings.mrGap = v;
      else { MR.rtimes = v; if (MR.range) MR.range.times = v; }
      saveState();
      mrShow();
      break;
    }
    case 'mr-range-go': mrRangeGo(); break;
    case 'mr-range-off': MR.range = null; mrPanelRender(); mrShow(); break;
    case 'mr-dl': mrDownload(btn.dataset.q, +btn.dataset.s); break;
    case 'mr-del': mrDelete(btn.dataset.k); break;
    case 'mr-del-all': mrDeleteAll(); break;
    case 'export': exportBackup(); break;
    // Rekap membaca
    case 'rk-per': rkView = { per: btn.dataset.p, off: 0, sel: null }; rkRefresh(); break;
    case 'rk-kal': state.settings.rkKal = btn.dataset.k === 'masehi' ? 'masehi' : 'hijriah'; saveState(); rkView.off = 0; rkView.sel = null; rkRefresh(); break;
    case 'rk-prev': rkView.off--; rkView.sel = null; rkRefresh(); break;
    case 'rk-next': if (rkView.off < 0) { rkView.off++; rkView.sel = null; rkRefresh(); } break;
    case 'rk-now': rkView.off = 0; rkView.sel = null; rkRefresh(); break;
    case 'rk-bar': { const i = +btn.dataset.i; rkView.sel = i < 0 || rkView.sel === i ? null : i; rkRefresh(); break; }
    case 'rk-kh-reset': rkKhReset(); break;
    // Jadwal shalat & kalender
    // Cari di terjemahan (daftar surah)
    case 'ah-next': ahOff++; ahLoad(); break;
    case 'ah-retry': ahLoad(); break;
    case 'dev-tap': devTap(); break;
    case 'dev-pin-ok': devCheck(); break;
    case 'dev-off': devLock(); break;
    case 'mk-pick': mkSelect(+btn.dataset.i); requestAnimationFrame(() => mkReveal(+btn.dataset.i)); break;
    case 'mk-area': mkSetArea(btn.dataset.k); break;
    case 'tl-go': location.hash = `#/menulis/a/${+($('#tl-s') || {}).value || 1}/${+($('#tl-a') || {}).value || 1}`; break;
    case 'tl-f': if (tl) { tl.pi = Math.min(tl.pieces.length - 1, Math.max(0, +btn.dataset.v || 0)); tlShow(); } break;
    case 'tl-n': tlSetN(+btn.dataset.v); break;
    case 'tl-undo': if (tl && tl.strokes.length) { tl.strokes.pop(); tlPaint(); tlBtns(); } break;
    case 'tl-clear': if (tl) { tl.strokes = []; tlPaint(); tlBtns(); } break;
    case 'tl-guide': tlGuide(); break;
    case 'tl-prev': tlMove(-1); break;
    case 'tl-next': tlMove(1); break;
    case 'ts-go': tsGo(); break;
    case 'ts-more': tsLimit += 40; tsRender(); break;
    // Arah kiblat & masjid terdekat (beranda)
    case 'qb-on': qbToggle(); break;
    case 'qb-dx': {
      qbDxOn = !qbDxOn;
      const dx = $('#qb-dx');
      if (dx) dx.hidden = !qbDxOn;
      btn.setAttribute('aria-expanded', String(qbDxOn));
      const cp = $('[data-act="qb-dx-copy"]');
      if (cp) cp.hidden = !qbDxOn;
      qbDxHold = 0;
      qbDxDraw();
      break;
    }
    case 'qb-dx-copy': {
      const t = qbDxText();
      const done = (ok) => {
        btn.textContent = ok ? 'Tersalin' : 'Teks sudah ditandai — salin dari menu';
        setTimeout(() => { btn.textContent = 'Salin'; }, 2500);
      };
      try {
        navigator.clipboard.writeText(t).then(() => done(true), () => { qbDxSel(); done(false); });
      } catch (er) { qbDxSel(); done(false); }
      break;
    }
    case 'mj-on': state.settings.mjOn = true; saveState(); kbRedraw(); break;
    case 'mj-off': state.settings.mjOn = false; saveState(); kbRedraw(); break;
    case 'mj-sel': mjSel(+btn.dataset.i); break;
    case 'mj-zin': mjZoom(1); break;
    case 'mj-zout': mjZoom(-1); break;
    case 'mj-me': if (mj) { mj.sel = -1; mjMove(mj.lon, mj.lat); mjDraw(); } break;
    case 'mj-north': mjNorthTap(); break;
    case 'mj-big': mjBig(); break;
    case 'mj-retry': if (mj) { mj.st = 'idle'; mjCool = 0; mjLoad(); } break;
    case 'mj-again':
      if (mj && mj.st === 'ok') {
        try { sessionStorage.removeItem(MJ_CACHE); } catch (e) { /* abaikan */ }
        mj.done = []; mj.st = 'idle'; mjCool = 0;
        mjLoad();
      }
      break;
    case 'mj-more': if (mj) { mj.more = !mj.more; mjDraw(); } break;
    case 'ws-loc': { const sd = $('#settings'); if (sd && sd.open) sd.close(); wsLocOpen(); break; }
    case 'ws-gps': wsGps(); break;
    case 'ws-pick': wsPick(+btn.dataset.i); break;
    case 'ws-go': { const sd = $('#settings'); if (sd && sd.open) sd.close(); break; }
    case 'ws-cal-prev': wsCalMove(-1); break;
    case 'ws-cal-next': wsCalMove(1); break;
    case 'ws-cal-today': wsCal = null; wsSel = null; wsRefresh(); break;
    case 'ws-day': wsSel = +btn.dataset.dn; $('#ws-cal').innerHTML = wsCalHTML(wsInfo()); break;
    case 'hc-prev': hcMove(-1); break;
    case 'hc-next': hcMove(1); break;
    case 'hc-today': hcCal = null; hcHj = null; hcSel = null; hcDraw(); break;
    case 'hc-mode': {
      const v = btn.dataset.v === 'hijriah' ? 'hijriah' : 'masehi';
      if (state.settings.hcKal === v) break;
      state.settings.hcKal = v;
      saveState();
      if (hcSel !== null) hcShow(hcSel); // tetap di tanggal yang sedang dipilih
      hcDraw();
      break;
    }
    case 'rot': rotNext(); break;
    case 'hc-day': hcSel = +btn.dataset.dn; hcDraw(); break;
    case 'hc-go': {
      hcShow(+btn.dataset.dn);
      hcDraw();
      const sel = $('#hc-cal .hc-d.sel');
      if (sel) { sel.scrollIntoView({ behavior: 'smooth', block: 'center' }); sel.focus({ preventScroll: true }); }
      break;
    }
    case 'ws-adj': {
      const v = +btn.dataset.v;
      const key = `${wsCal.hy}-${wsCal.hm}`;
      if (v === 1 || v === -1) state.settings.hjAdj[key] = v; else delete state.settings.hjAdj[key];
      saveState();
      wsRefresh();
      break;
    }
    default: break;
  }
});

/* ---------------- Dropdown rancangan sendiri (v61) ----------------
   Semua <select> diganti tampilannya: <select> asli tetap ada di DOM (disembunyikan) sehingga kode lain
   tetap membaca .value dan menerima peristiwa "change" seperti biasa; yang terlihat adalah tombol
   bergaya aplikasi + daftar pilihan milik sendiri (bukan daftar bawaan sistem, yang juga tidak ikut
   berputar saat tampilan diputar). Daftar memakai <dialog> modal supaya tampil di atas lembar
   pengaturan, menutup dengan Esc / ketuk di luar, dan fokus kembali ke tombolnya. */
let selPop = null; // { d, sel } daftar yang sedang terbuka
const selName = (sel) => {
  const a = sel.getAttribute('aria-label');
  if (a) return a;
  const lab = sel.closest('label');
  if (!lab) return 'Pilihan';
  const sp = $(':scope > span', lab);
  if (sp) return sp.textContent.trim();
  return [...lab.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').trim() || 'Pilihan';
};
function selSync(sel) {
  const b = sel._btn;
  if (!b) return;
  const o = sel.selectedOptions[0] || sel.options[0];
  const t = o ? o.textContent.trim() : '';
  const tx = b.firstElementChild;
  if (tx.textContent !== t) tx.textContent = t;
  b.classList.toggle('ph', !sel.value);
  b.disabled = sel.disabled;
  b.setAttribute('aria-label', `${selName(sel)}: ${t}`);
}
function selEnhance(sel) {
  if (sel._btn || sel.multiple) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `${sel.className} sel-btn`.trim();
  b.setAttribute('aria-haspopup', 'listbox');
  b.setAttribute('aria-expanded', 'false');
  b.innerHTML = `<span class="sel-t"></span>${icon('chev-down')}`;
  sel.classList.add('sel-native');
  sel.tabIndex = -1;
  sel.setAttribute('aria-hidden', 'true');
  sel.after(b);
  sel._btn = b;
  b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); selOpen(sel); });
  b.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); selOpen(sel); } });
  // Ketuk teks label → membuka daftar yang sama.
  sel.addEventListener('click', (e) => { e.preventDefault(); if (!selPop) selOpen(sel); });
  new MutationObserver(() => selSync(sel)).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label'] });
  selSync(sel);
}
function selScan() {
  $$('select:not(.sel-native)').forEach(selEnhance);
}
// Nilai yang diubah lewat kode (tanpa peristiwa): samakan tulisan tombol sesudah interaksi apa pun.
let selSyncT = 0;
function selSyncAll() {
  cancelAnimationFrame(selSyncT);
  selSyncT = requestAnimationFrame(() => $$('select.sel-native').forEach(selSync));
}
function selClose(refocus = true) {
  if (!selPop) return;
  const { d, sel } = selPop;
  selPop = null;
  if (d.open) d.close();
  d.remove();
  if (sel._btn) {
    sel._btn.setAttribute('aria-expanded', 'false');
    if (refocus && sel._btn.isConnected) sel._btn.focus({ preventScroll: true });
  }
}
function selPlace() {
  if (!selPop) return;
  const { d, sel } = selPop;
  const b = sel._btn;
  if (!b || !b.isConnected) { selClose(false); return; }
  const r = b.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight;
  const w = Math.min(Math.max(r.width, 230), vw - 16);
  d.style.width = `${w}px`;
  d.style.maxHeight = 'none';
  const nat = d.scrollHeight + 2;
  const below = vh - r.bottom - 12, above = r.top - 12;
  const down = below >= Math.min(nat, 260) || below >= above;
  const h = Math.min(nat, Math.max(140, down ? below : above), 460);
  d.style.maxHeight = `${h}px`;
  d.style.left = `${Math.max(8, Math.min(r.left, vw - w - 8))}px`;
  d.style.top = `${down ? Math.min(r.bottom + 6, vh - h - 8) : Math.max(8, r.top - 6 - h)}px`;
}
function selOpen(sel) {
  if (selPop && selPop.sel === sel) return;
  selClose(false);
  if (sel.disabled || !sel._btn) return;
  const name = selName(sel);
  const item = (o) => `<button type="button" role="option" class="sel-o${o.selected ? ' cur' : ''}" aria-selected="${o.selected}" data-i="${o.index}"${o.disabled ? ' disabled' : ''}><span>${esc(o.textContent.trim())}</span>${o.selected ? icon('check') : ''}</button>`;
  let html = '';
  for (const c of sel.children) {
    if (c.tagName === 'OPTGROUP') html += `<div class="sel-g" role="group" aria-label="${esc(c.label)}"><div class="sel-gl" aria-hidden="true">${esc(c.label)}</div>${[...c.children].map(item).join('')}</div>`;
    else if (c.tagName === 'OPTION') html += item(c);
  }
  const d = document.createElement('dialog');
  d.className = 'sel-pop';
  d.setAttribute('aria-label', name);
  d.innerHTML = `<div class="sel-list" role="listbox" aria-label="${esc(name)}">${html}</div>`;
  document.body.appendChild(d);
  selPop = { d, sel };
  sel._btn.setAttribute('aria-expanded', 'true');
  d.showModal();
  selPlace();
  const opts = () => $$('.sel-o:not([disabled])', d);
  const cur = $('.sel-o.cur', d) || opts()[0];
  if (cur) { cur.focus({ preventScroll: true }); cur.scrollIntoView({ block: 'center' }); }
  const pick = (o) => {
    const i = +o.dataset.i;
    const changed = sel.selectedIndex !== i;
    selClose();
    if (!changed) return;
    sel.selectedIndex = i;
    selSync(sel);
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  };
  d.addEventListener('cancel', (e) => { e.preventDefault(); selClose(); });
  d.addEventListener('click', (e) => {
    e.stopPropagation();
    const o = e.target.closest('.sel-o');
    if (o) pick(o); else if (e.target === d) selClose();
  });
  let typed = '', typedT = 0;
  d.addEventListener('keydown', (e) => {
    e.stopPropagation(); // tombol panah tidak ikut membalik halaman mushaf di belakangnya
    const list = opts();
    const i = list.indexOf(document.activeElement);
    const go = (j) => { const t = list[Math.max(0, Math.min(list.length - 1, j))]; if (t) { e.preventDefault(); t.focus(); } };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(list.length - 1);
    else if (e.key === 'PageDown') go(i + 8);
    else if (e.key === 'PageUp') go(i - 8);
    else if (e.key === 'Tab') { e.preventDefault(); selClose(); }
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Ketik beberapa huruf → lompat ke pilihan yang diawali / memuat huruf itu.
      clearTimeout(typedT);
      typed += e.key.toLowerCase();
      typedT = setTimeout(() => { typed = ''; }, 800);
      const txt = (o) => o.textContent.trim().toLowerCase();
      const hit = list.find((o) => txt(o).startsWith(typed)) || list.find((o) => txt(o).includes(typed));
      if (hit) hit.focus();
    }
  });
}
if (!ROT_SHELL) {
  new MutationObserver(selScan).observe(document.body, { childList: true, subtree: true });
  selScan();
  document.addEventListener('change', selSyncAll);
  document.addEventListener('click', selSyncAll);
  window.addEventListener('resize', selPlace);
  window.addEventListener('hashchange', () => selClose(false));
}

/* ---------------- Putar tampilan (v60) ----------------
   Tombol "Putar" memutar tampilan aplikasi 90° ke kanan → 90° ke kiri → normal, TANPA mengubah rotasi
   perangkat (berguna saat rotasi perangkat dikunci). Caranya: halaman luar dimuat ulang dengan ?rot=90/270
   dan hanya menjadi bingkai (rotShell); aplikasi berjalan di dalam iframe berukuran tinggi×lebar layar
   yang diputar dengan CSS. Karena lebar & tinggi iframe tertukar, seluruh tata letak (2 halaman di layar
   lebar, gulir, media query) mengikuti arah baru dengan sendirinya. Bingkai tidak pernah menulis ke
   penyimpanan (lihat saveState). */
const rotOrigin = () => (location.origin === 'null' ? '*' : location.origin);
const rotPost = (msg) => { try { window.parent.postMessage(msg, rotOrigin()); } catch (e) { /* abaikan */ } };
function rotNext() {
  if (ROT_IN) { rotPost({ aqRot: 'next' }); return; }
  const u = new URL(location.href);
  u.searchParams.set('rot', '90');
  location.replace(u.pathname + u.search + u.hash);
}
// Aplikasi di dalam bingkai: sudut berubah (tombol Putar atau sensor) → sesuaikan tampilan tanpa memuat ulang.
function rotSync() {
  const on = rotOn();
  document.documentElement.classList.toggle('rot-in', on);
  $$('.rt[data-act="rot"]').forEach((b) => {
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', rotLbl());
    b.title = rotLbl();
  });
  window.dispatchEvent(new Event('resize')); // halaman bacaan diukur ulang dengan aturan "diputar" yang baru
}
function rotShell() {
  document.documentElement.classList.add('rot-shell');
  app.innerHTML = '';
  let ang = ROT_ANG;
  const wrap = document.createElement('div');
  wrap.id = 'rot-wrap';
  const f = document.createElement('iframe');
  f.id = 'rot-frame';
  f.title = "Al-Qur'anku";
  f.setAttribute('allow', 'autoplay; fullscreen; screen-wake-lock; clipboard-write; microphone; geolocation; accelerometer; gyroscope; magnetometer');
  const u = new URL(location.href);
  u.searchParams.delete('rot');
  const baseSearch = u.search; // parameter lain (bila ada) dipertahankan saat kembali normal
  u.searchParams.set('rotin', String(ang));
  f.src = u.pathname + u.search + u.hash;
  wrap.appendChild(f);
  document.body.appendChild(wrap);
  const lay = () => {
    const r = wrap.getBoundingClientRect();
    const W = Math.round(r.width), H = Math.round(r.height);
    f.style.width = `${ang ? H : W}px`;
    f.style.height = `${ang ? W : H}px`;
    f.style.transform = ang === 90 ? `translate(${W}px, 0) rotate(90deg)` : ang === 270 ? `translate(0, ${H}px) rotate(-90deg)` : 'none';
  };
  const innerHash = () => { try { return f.contentWindow.location.hash || ''; } catch (e) { return ''; } };
  const shellUrl = () => `${location.pathname}${ang ? `${baseSearch ? `${baseSearch}&` : '?'}rot=${ang}` : baseSearch}${innerHash()}`;
  const send = (m) => { try { f.contentWindow.postMessage(m, rotOrigin()); } catch (e) { /* abaikan */ } };
  const tell = () => send({ aqRot: 'ang', ang });
  // Putar otomatis: bingkai ikut mendengarkan sensor (cadangan bila iframe tidak menerima kejadian sensor)
  // dan mengabarkan posisi mantap ke aplikasi di dalam — yang memutuskan tetap aplikasi di dalam.
  let pos = null;
  if (ROT_AUTO) window.addEventListener('deviceorientation', raWatch((p) => { pos = p; send({ aqRot: 'pos', s: p }); }));
  // Tema diganti dari dalam: latar & warna bilah status bingkai ikut berubah.
  window.addEventListener('storage', (e) => {
    if (e.key !== STORE_KEY) return;
    try { state = loadState(); applySettings(); } catch (err) { /* abaikan */ }
  });
  // Ganti sudut tanpa memuat ulang: bingkai diputar dengan CSS, aplikasi di dalamnya dikabari.
  const setAng = (a) => {
    if (a === ang) return;
    ang = a;
    history.replaceState(null, '', shellUrl());
    tell();
    lay();
  };
  const goNormal = () => location.replace(location.pathname + baseSearch + innerHash());
  lay();
  window.addEventListener('resize', lay);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', lay);
  f.addEventListener('load', () => { try { f.contentWindow.focus(); } catch (e) { /* abaikan */ } });
  window.addEventListener('message', (e) => {
    if (e.source !== f.contentWindow || (location.origin !== 'null' && e.origin !== location.origin) || !e.data) return;
    const m = e.data.aqRot;
    if (m === 'hash') {
      history.replaceState(null, '', shellUrl());
    } else if (m === 'hello') {
      tell();
      if (pos !== null) send({ aqRot: 'pos', s: pos });
    } else if (m === 'next') {
      // Tombol Putar: 90° ke kanan → ke kiri → normal. Dengan putar otomatis bingkai tetap dipakai saat normal.
      if (ang === 0) setAng(90);
      else if (ang === 90) setAng(270);
      else if (ROT_AUTO) setAng(0);
      else goNormal();
    } else if (m === 'set') {
      const a = e.data.ang;
      if (a === 90 || a === 270) setAng(a);
      else if (a === 0 && ROT_AUTO) setAng(0);
      else if (a === 0) goNormal();
    } else if (m === 'reload') {
      // Pengaturan putar otomatis diubah dari dalam: muat ulang supaya bingkai mengikuti pengaturan baru.
      history.replaceState(null, '', shellUrl());
      location.reload();
    }
  });
}
if (ROT_IN) {
  window.addEventListener('hashchange', () => rotPost({ aqRot: 'hash' }));
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || (location.origin !== 'null' && e.origin !== location.origin) || !e.data) return;
    if (e.data.aqRot === 'pos') { if ([0, 90, 270].includes(e.data.s)) raSet(e.data.s); return; }
    if (e.data.aqRot !== 'ang') return;
    const a = e.data.ang === 90 || e.data.ang === 270 ? e.data.ang : 0;
    if (a === rotA) return;
    rotA = a;
    rotSync();
  });
  rotPost({ aqRot: 'hello' }); // iframe yang dimuat ulang sendiri menanyakan sudut terkini
}

/* ---------------- Putar otomatis (v66) ----------------
   Pilihan (mati secara bawaan): tampilan ikut berputar saat perangkat dimiringkan, WALAU kunci putar perangkat
   menyala. Posisi perangkat dibaca dari sensor gerak (deviceorientation) oleh aplikasi di dalam bingkai, lalu
   bingkai diminta memutar (pesan 'set'). Bila perangkat sudah memutar layarnya sendiri (kunci mati), aplikasi
   tidak ikut memutar. iPhone/iPad: izin sensor hanya bisa diminta saat layar diketuk. */
const RA_WAIT = 800; // ms posisi baru harus bertahan (juga memberi perangkat kesempatan memutar layarnya dulu)
let raOn = false; // sensor sedang didengarkan
let raH = null;
let raSnap = null; // posisi mantap terakhir: 0 (tegak) | 90 (atas perangkat ke kiri) | 270 (ke kanan)
const raScreen = () => scrAngle();
// Putaran yang masih kurang = posisi perangkat − putaran layar oleh perangkat sendiri. Layar yang ikut berputar
// sendiri → 0 (tidak dobel); layar terkunci mendatar lalu perangkat ditegakkan → tetap diputar (v67).
function raApply(p) {
  if (!ROT_IN || !state.settings.rotAuto) return;
  const scr = (((Math.round(raScreen() / 90) * 90) % 360) + 360) % 360;
  const need = (p - scr + 360) % 360;
  if (need === 180) return; // tampilan terbalik tidak dibuat: biarkan apa adanya
  if (need !== rotCur()) rotPost({ aqRot: 'set', ang: need });
}
// Posisi baru hanya diterapkan saat BERUBAH: putaran dari tombol Putar bertahan sampai perangkat dimiringkan lagi.
function raSet(p) {
  if (p === raSnap) return;
  raSnap = p;
  raApply(p);
}
// Arah "atas" dunia di bidang layar, dihitung dari beta & gamma: 0° = perangkat tegak, +90° = sisi kanan
// perangkat di atas (perangkat diputar ke kiri), −90° = sisi kiri di atas. Rebah, terbalik, atau di antara
// dua posisi: tidak diputuskan (null).
function raPos(e) {
  if (!e || typeof e.beta !== 'number' || typeof e.gamma !== 'number') return null;
  const b = (e.beta * Math.PI) / 180, g = (e.gamma * Math.PI) / 180;
  const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b);
  if (Math.hypot(ux, uy) < 0.5) return null;
  const th = (Math.atan2(ux, uy) * 180) / Math.PI;
  return Math.abs(th) <= 28 ? 0 : th >= 62 && th <= 118 ? 90 : th <= -62 && th >= -118 ? 270 : null;
}
// Pendengar sensor: memanggil cb(posisi) sekali tiap posisi baru sudah bertahan RA_WAIT.
function raWatch(cb) {
  let last = null, cand = null, t = 0;
  return (e) => {
    scrFeed(e);
    const p = raPos(e);
    if (p === null || p === last) { cand = null; return; }
    const now = Date.now();
    if (cand !== p) { cand = p; t = now; return; }
    if (now - t < RA_WAIT) return;
    last = p;
    cand = null;
    cb(p);
  };
}
function raStart(gesture) {
  if (!ROT_IN || !state.settings.rotAuto || raOn) return;
  const D = window.DeviceOrientationEvent;
  if (!D) return;
  const add = () => {
    if (raOn) return;
    raOn = true;
    raH = raWatch(raSet);
    window.addEventListener('deviceorientation', raH);
  };
  if (typeof D.requestPermission !== 'function') { add(); return; }
  let p;
  try { p = D.requestPermission(); } catch (e) { p = Promise.reject(e); }
  // Tanpa ketukan izin belum bisa diminta: tunggu ketukan pertama di layar.
  const later = () => { if (!gesture) raArm(); };
  Promise.resolve(p).then((r) => { if (r === 'granted') add(); else later(); }).catch(later);
}
function raArm() {
  const h = () => { document.removeEventListener('click', h, true); raStart(true); };
  document.addEventListener('click', h, true);
}
function raStop() {
  if (raH) window.removeEventListener('deviceorientation', raH);
  raOn = false;
  raH = raSnap = null;
}
// Sakelar di pengaturan (dipanggil dari ketukan pengguna, jadi izin sensor boleh diminta di sini).
function raToggle(inp) {
  const msg = $('#ra-msg');
  const say = (t) => { if (msg) msg.textContent = t; };
  // Sesudah dialog pengaturan ditutup, halaman dimuat ulang supaya bingkai mengikuti pengaturan baru.
  const after = (fn) => { const d = $('#settings'); if (d && d.open) d.addEventListener('close', fn, { once: true }); else fn(); };
  const reload = () => after(() => { if (ROT_IN) rotPost({ aqRot: 'reload' }); else location.reload(); });
  if (!inp.checked) {
    raStop();
    say('Putar otomatis dimatikan.');
    if (ROT_IN) reload();
    return;
  }
  const fail = (t) => { state.settings.rotAuto = false; saveState(); inp.checked = false; say(t); };
  const ok = () => { say('Putar otomatis menyala. Berlaku setelah pengaturan ini ditutup.'); reload(); };
  // Baru dinyatakan menyala setelah sensor benar-benar mengirim data (komputer tanpa sensor: ditolak).
  const probe = () => {
    say('Memeriksa sensor gerak…');
    const wins = [window];
    if (ROT_IN) { try { if (window.parent.location.origin === location.origin) wins.push(window.parent); } catch (e) { /* abaikan */ } }
    let done = false;
    let tm = 0;
    const h = (e) => { if (typeof e.beta === 'number' && typeof e.gamma === 'number') end(true); };
    const end = (good) => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      wins.forEach((w) => w.removeEventListener('deviceorientation', h));
      if (!inp.checked) return; // sudah dimatikan lagi selagi diperiksa
      if (good) ok(); else fail('Perangkat atau browser ini tidak mengirim data sensor gerak, jadi putar otomatis tidak bisa dipakai di sini.');
    };
    tm = setTimeout(() => end(false), 2000);
    wins.forEach((w) => w.addEventListener('deviceorientation', h));
  };
  const D = window.DeviceOrientationEvent;
  if (!D) { fail('Sensor gerak tidak tersedia di perangkat atau browser ini.'); return; }
  if (typeof D.requestPermission !== 'function') { probe(); return; }
  let p;
  try { p = D.requestPermission(); } catch (e) { p = Promise.reject(e); }
  Promise.resolve(p).then((r) => {
    if (r === 'granted') probe(); else fail('Izin sensor gerak tidak diberikan, jadi putar otomatis belum bisa dipakai.');
  }).catch(() => fail('Izin sensor gerak belum bisa diminta. Coba nyalakan lagi.'));
}
if (ROT_IN) {
  // Kunci putar perangkat dilepas/dipasang, atau perangkat memutar layarnya sendiri: hitung ulang.
  const re = () => { if (raSnap !== null) raApply(raSnap); };
  try { if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', re); } catch (e) { /* abaikan */ }
  window.addEventListener('orientationchange', re);
}

/* ---------------- Mulai ---------------- */
applySettings();
if (ROT_SHELL) rotShell(); else { route(); raStart(false); }

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
