/* ---------------- Makhraj huruf (v74, uji coba: hanya terbuka di mode pengembang, lihat devOn di app.js) ----------------
   Gambar penampang samping mulut & tenggorokan (digambar sendiri, SVG). Titik makhraj menyala, aliran udara
   bergerak, dan lidah / bibir / langit-langit lunak / pita suara dianimasikan. Untuk ض dan ل ditambah
   gambar kecil tampak atas (tepi lidah & lengkung gigi atas).
   Materi mengikuti pembagian 17 makhraj. Isi materi WAJIB diperiksa guru sebelum dirilis.
   Suara belum ada: menunggu rekaman orang (guru/pengguna). Jangan pakai suara buatan (TTS). */

// Kurva halus (Catmull-Rom → Bézier) melalui titik-titik; bentuk yang bergerak cukup diubah titiknya.
function mkPath(pts, closed = true) {
  const n = pts.length;
  const P = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  const f = (v) => Math.round(v * 10) / 10;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/* Bentuk-bentuk gambar (satuan viewBox 320 × 340, wajah menghadap ke kiri). */
const MK_SHAPE = {
  // Lidah: 0 ujung, 1–10 punggung sampai akar lidah, 11–15 bagian bawah kembali ke ujung.
  tongue: {
    rest: [[69, 161], [78, 153], [96, 146], [124, 140], [154, 139], [181, 146], [201, 160], [212, 180], [215, 205], [212, 230], [204, 250], [186, 258], [156, 250], [124, 232], [96, 210], [78, 184]],
    low: [[71, 163], [81, 156], [101, 150], [128, 146], [156, 147], [182, 153], [202, 167], [212, 186], [214, 210], [211, 233], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [76, 183]],
    // ujung lidah naik ke pangkal gigi seri atas (ت د ط)
    tip: [[68, 146], [76, 141], [92, 147], [124, 145], [156, 143], [182, 149], [203, 163], [213, 183], [215, 208], [212, 232], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [78, 168]],
    // pangkal lidah naik menyentuh langit-langit lunak (ق)
    back: [[71, 161], [82, 153], [104, 147], [132, 142], [161, 138], [187, 133], [207, 136], [217, 156], [218, 184], [215, 212], [206, 248], [188, 258], [158, 250], [126, 230], [96, 206], [76, 182]],
    // akar lidah mundur, rongga tenggorokan menyempit (ع ح)
    root: [[70, 160], [80, 151], [100, 145], [128, 141], [156, 143], [183, 151], [205, 167], [219, 186], [226, 208], [226, 232], [214, 252], [190, 258], [158, 250], [126, 230], [96, 206], [76, 182]],
    // pangkal lidah sedikit naik mendekati anak tekak (غ خ)
    uvula: [[70, 160], [80, 151], [100, 144], [129, 139], [158, 138], [186, 141], [207, 150], [218, 170], [219, 196], [214, 226], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [76, 182]],
    // pangkal lidah menyentuh langit-langit, sedikit di depan makhraj qaf (ك)
    kaf: [[71, 161], [81, 153], [101, 146], [128, 139], [156, 133.5], [180, 132], [200, 136.5], [212, 153], [216, 180], [215, 210], [206, 248], [188, 258], [158, 250], [126, 230], [96, 206], [76, 182]],
    // tengah lidah naik ke langit-langit keras, ujung lidah di belakang gigi bawah (ج ش ي)
    mid: [[70, 160], [79, 151], [97, 140], [120, 130], [146, 127], [170, 131], [193, 143], [208, 162], [213, 188], [212, 220], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [76, 182]],
    // badan lidah terangkat sehingga tepinya menempel pada geraham atas (ض; tepi terlihat di gambar tampak atas)
    side: [[70, 160], [80, 152], [98, 143], [124, 136.5], [151, 134], [177, 137], [198, 149], [210, 168], [214, 194], [212, 224], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [76, 182]],
    // ujung & tepi depan lidah ke gusi gigi atas (ل)
    lam: [[71, 144.5], [78, 140.5], [92, 145], [122, 144], [154, 142], [181, 148], [202, 162], [213, 182], [215, 207], [212, 231], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [79, 170]],
    // ujung lidah ke gusi gigi seri atas (ن)
    nun: [[72.5, 144.5], [79, 140.8], [93, 146], [123, 144.5], [155, 142.5], [181, 148], [202, 162], [213, 182], [215, 207], [212, 231], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [79, 169]],
    // ujung lidah ke gusi, sedikit lebih masuk ke punggung lidah (ر)
    ra: [[77, 144.5], [84, 140.2], [100, 139.5], [126, 142], [156, 141], [182, 148], [203, 163], [213, 183], [215, 207], [212, 231], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [82, 170]],
    // ujung lidah di atas gigi seri bawah, dekat gigi seri atas (ص س ز)
    sin: [[66, 158.5], [71, 153], [86, 149], [114, 146], [148, 143.5], [179, 148], [201, 161], [212, 181], [215, 206], [212, 231], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [74, 174]],
    // ujung lidah ke ujung gigi seri atas (ث ذ ظ)
    tsa: [[61, 158.5], [66, 154.5], [82, 150], [110, 146], [146, 143], [178, 148], [200, 161], [212, 181], [215, 206], [212, 231], [205, 250], [188, 258], [158, 250], [126, 230], [96, 206], [72, 172]],
  },
  // Langit-langit lunak + anak tekak. up = menutup jalan ke hidung, down = jalan ke hidung terbuka.
  velum: {
    up: [[170, 121], [196, 117], [222, 118], [244, 122], [247, 130], [238, 137], [231, 147], [225, 141], [204, 134], [170, 131]],
    down: [[170, 121], [194, 123], [210, 131], [220, 143], [224, 156], [223, 166], [218, 171], [213, 163], [194, 140], [170, 131]],
  },
  // Bibir: 9 titik; garis tepi hanya titik 0–7 (sisi 8→0 tersembunyi di dalam jaringan).
  lipU: {
    rest: [[54, 116], [47.5, 124], [42.5, 133.5], [40.2, 141], [42, 147.6], [49, 151.4], [55, 151], [57.5, 145], [58, 132]],
    close: [[54, 116], [48, 122], [43, 132], [40, 141.5], [40.6, 149.6], [45, 153.5], [55, 153.6], [57.5, 147], [58, 132]],
    f: [[54, 116], [48, 122], [43, 131], [40, 139], [41.5, 145], [47, 148], [54, 148.5], [57, 143], [58, 132]],
    w: [[54, 116], [45, 123.5], [36, 133], [31.5, 141], [31.6, 147.6], [35, 151.4], [43, 151.6], [54, 147], [58, 132]],
  },
  lipL: {
    rest: [[53, 182], [44, 176], [40, 167], [42, 159], [48, 155.5], [55, 155], [59, 160], [61, 171], [61, 182]],
    close: [[53, 182], [44, 176], [40.4, 166.5], [41, 158], [45, 153.7], [55, 153.7], [59, 157.5], [61, 169], [61, 182]],
    open: [[53, 182], [44, 177], [40, 170], [42, 163], [48, 159.5], [55, 159], [59, 164], [61, 174], [61, 182]],
    f: [[53, 182], [45, 177], [42.5, 168], [44.5, 160.5], [50, 156.8], [57, 155.8], [61.6, 157.2], [62, 168], [61, 182]],
    w: [[53, 182], [42, 177], [34, 169], [31.6, 161.5], [34.6, 155.8], [42, 155.2], [53, 158], [59, 169], [61, 182]],
  },
  // Pita suara (dilihat dari samping): ujung lipatan depan & belakang.
  folds: { open: [219, 223], close: [221, 221] },
};

// Jalur aliran udara: dari batang tenggorokan naik, lalu ke mulut atau ke hidung.
const MK_TR = [[221, 338], [221, 300], [226, 270], [233, 240], [235, 205]];
const MK_MOUTH = [[229, 174], [213, 152], [190, 142], [160, 135], [126, 136], [98, 140], [78, 147], [60, 153], [44, 153], [24, 153]];
const MK_NOSE = [[241, 168], [241, 132], [232, 110], [206, 100.5], [160, 100], [110, 100], [74, 104], [50, 110], [30, 118]];
const mkFlowTo = (n) => [...MK_TR, ...MK_MOUTH.slice(0, n)];

/* Data 17 makhraj. Item bertanda soon: true akan tampil "Menyusul" (saat ini tidak ada).
   viz: pt titik makhraj, glow rongga yang menyala (A hidung, B mulut), top gambar tampak atas (D tepi, L tepi depan),
   bentuk saat diam (base) dan saat huruf diucapkan (acts, bergantian bila lebih dari satu). */
const MK_AREA = [
  { k: 'jauf', nm: 'Rongga mulut', lt: 'Al-Jauf', ar: 'الجَوْف', ket: 'Rongga mulut dan tenggorokan' },
  { k: 'halq', nm: 'Tenggorokan', lt: 'Al-Halq', ar: 'الحَلْق', ket: 'Tiga tempat di tenggorokan' },
  { k: 'lisan', nm: 'Lidah', lt: 'Al-Lisān', ar: 'اللِّسَان', ket: 'Sepuluh tempat di lidah' },
  { k: 'syafatain', nm: 'Dua bibir', lt: 'Asy-Syafatain', ar: 'الشَّفَتَان', ket: 'Dua tempat di bibir' },
  { k: 'khaisyum', nm: 'Pangkal hidung', lt: 'Al-Khaisyūm', ar: 'الخَيْشُوم', ket: 'Tempat keluarnya dengung' },
];
const MK_LIST = [
  {
    a: 'jauf', h: 'ا و ي', nm: 'Rongga mulut & tenggorokan', lt: 'Al-Jauf',
    ket: 'Huruf mad: alif yang didahului fathah, wau sukun yang didahului dhammah, dan ya sukun yang didahului kasrah. Suaranya keluar dari rongga mulut dan tenggorokan tanpa bertumpu pada satu titik, dan berakhir bersama berhentinya suara.',
    ex: 'قَالَ · يَقُولُ · قِيلَ', exL: 'Contoh',
    viz: { glow: 'B', flow: MK_TR.concat(MK_MOUTH), acts: [{ tongue: 'low', lipL: 'open' }], base: { lipL: 'open', tongue: 'low' } },
  },
  {
    a: 'halq', h: 'ء ه', nm: 'Pangkal tenggorokan', lt: 'Aqshal halq', ar: 'أَقْصَى الحَلْق',
    ket: 'Bagian tenggorokan yang paling dalam, paling dekat ke dada.',
    ex: 'أَءْ · أَهْ', exL: 'Latihan',
    viz: { pt: [221, 291], flow: MK_TR.slice(0, 2), acts: [{ folds: 'close', say: 'ء' }, { say: 'ه' }] },
  },
  {
    a: 'halq', h: 'ع ح', nm: 'Tengah tenggorokan', lt: 'Wasathul halq', ar: 'وَسَطُ الحَلْق',
    ket: 'Bagian tengah tenggorokan.',
    ex: 'أَعْ · أَحْ', exL: 'Latihan',
    viz: { pt: [237, 238], flow: MK_TR.slice(0, 4), acts: [{ tongue: 'root' }] },
  },
  {
    a: 'halq', h: 'غ خ', nm: 'Ujung tenggorokan', lt: 'Adnal halq', ar: 'أَدْنَى الحَلْق',
    ket: 'Bagian tenggorokan yang paling dekat ke mulut.',
    ex: 'أَغْ · أَخْ', exL: 'Latihan',
    viz: { pt: [236, 190], flow: MK_TR, acts: [{ tongue: 'uvula' }] },
  },
  {
    a: 'lisan', h: 'ق', nm: 'Pangkal lidah & langit-langit lunak', lt: 'Aqshal lisan', ar: 'أَقْصَى اللِّسَان',
    ket: 'Pangkal lidah (bagian paling belakang) bertemu langit-langit lunak di atasnya, dekat anak tekak.',
    ex: 'أَقْ', exL: 'Latihan',
    viz: { pt: [209, 136], flow: mkFlowTo(1), acts: [{ tongue: 'back' }] },
  },
  {
    a: 'lisan', h: 'ك', nm: 'Pangkal lidah, sedikit di depan qaf',
    ket: 'Pangkal lidah bertemu langit-langit di atasnya, sedikit lebih ke depan (lebih dekat ke mulut) daripada makhraj qaf.',
    ex: 'أَكْ', exL: 'Latihan',
    viz: { pt: [181, 131.5], flow: MK_TR.concat([[229, 174], [221, 155], [208, 140.5]]), acts: [{ tongue: 'kaf' }] },
  },
  {
    a: 'lisan', h: 'ج ش ي', nm: 'Tengah lidah & langit-langit keras', lt: 'Wasathul lisan', ar: 'وَسَطُ اللِّسَان',
    ket: 'Tengah lidah bertemu langit-langit keras di atasnya. Ya di sini adalah ya yang bukan mad.',
    ex: 'أَجْ · أَشْ · أَيْ', exL: 'Latihan',
    viz: { pt: [134, 127], flow: MK_TR.concat([[229, 174], [218, 153], [204, 141], [188, 136.5], [182, 135.5]]), acts: [{ tongue: 'mid' }] },
  },
  {
    a: 'lisan', h: 'ض', nm: 'Tepi lidah & geraham atas', lt: 'Hafatul lisan', ar: 'حَافَةُ اللِّسَان',
    ket: 'Tepi lidah menempel pada gigi geraham atas, bisa dari satu sisi atau kedua sisi. Lihat gambar tampak atas.',
    ex: 'أَضْ', exL: 'Latihan',
    viz: { top: 'D', flow: MK_TR.concat([[229, 174], [214, 152], [192, 140], [166, 131.5], [140, 130.5], [118, 133]]), acts: [{ tongue: 'side' }] },
  },
  {
    a: 'lisan', h: 'ل', nm: 'Tepi depan lidah & gusi gigi atas',
    ket: 'Ujung lidah beserta tepi depannya menempel pada gusi gigi seri atas, gigi taring, dan geraham kecil. Lihat gambar tampak atas.',
    ex: 'أَلْ', exL: 'Latihan',
    viz: { pt: [77, 140.8], top: 'L', flow: mkFlowTo(6), acts: [{ tongue: 'lam' }] },
  },
  {
    a: 'lisan', h: 'ن', nm: 'Ujung lidah & gusi gigi seri atas',
    ket: 'Ujung lidah bertemu gusi gigi seri atas, sedikit di bawah makhraj lam.',
    ex: 'أَنْ', exL: 'Latihan',
    viz: { pt: [73.5, 141.4], flow: mkFlowTo(6), acts: [{ tongue: 'nun' }] },
  },
  {
    a: 'lisan', h: 'ر', nm: 'Ujung lidah & gusi, ke arah punggung lidah',
    ket: 'Ujung lidah bertemu gusi gigi seri atas, dekat makhraj nun tetapi sedikit lebih masuk ke punggung lidah.',
    ex: 'أَرْ', exL: 'Latihan',
    viz: { pt: [83, 139.8], flow: mkFlowTo(5), acts: [{ tongue: 'ra' }] },
  },
  {
    a: 'lisan', h: 'ت د ط', nm: 'Ujung lidah & pangkal gigi seri atas',
    ket: 'Ujung lidah bertemu pangkal gigi seri atas, yaitu gusi di bagian dalamnya.',
    ex: 'أَتْ · أَدْ · أَطْ', exL: 'Latihan',
    viz: { pt: [69, 142], flow: mkFlowTo(7), acts: [{ tongue: 'tip' }] },
  },
  {
    a: 'lisan', h: 'ص س ز', nm: 'Ujung lidah & gigi seri bawah',
    ket: 'Ujung lidah berada di atas gigi seri bawah, berdekatan dengan gigi seri atas. Ada sedikit celah sehingga suaranya mendesis.',
    ex: 'أَصْ · أَسْ · أَزْ', exL: 'Latihan',
    viz: { pt: [65, 157.5], flow: mkFlowTo(7), acts: [{ tongue: 'sin', lipL: 'open' }] },
  },
  {
    a: 'lisan', h: 'ث ذ ظ', nm: 'Ujung lidah & ujung gigi seri atas',
    ket: 'Ujung lidah bertemu ujung gigi seri atas.',
    ex: 'أَثْ · أَذْ · أَظْ', exL: 'Latihan',
    viz: { pt: [61.5, 157], flow: mkFlowTo(7), acts: [{ tongue: 'tsa', lipL: 'open' }] },
  },
  {
    a: 'syafatain', h: 'ف', nm: 'Bibir bawah & gigi seri atas',
    ket: 'Bagian dalam bibir bawah bertemu ujung gigi seri atas.',
    ex: 'أَفْ', exL: 'Latihan',
    viz: { pt: [58.5, 156.5], ring: 9, front: true, flow: mkFlowTo(8), base: { lipL: 'open', front: 'open' }, acts: [{ lipL: 'f', lipU: 'f', front: 'f' }] },
  },
  {
    a: 'syafatain', h: 'ب م و', nm: 'Dua bibir', lt: 'Asy-Syafatain',
    ket: 'Kedua bibir. Ba dan mim: bibir dirapatkan. Wau yang bukan mad: bibir dimonyongkan, tidak dirapatkan.',
    ex: 'أَبْ · أَمْ · أَوْ', exL: 'Latihan',
    // ب م: udara tertahan di balik bibir yang rapat; و: udara keluar lewat celah bibir yang dimonyongkan.
    viz: {
      pt: [44, 153.5], ring: 12, front: true, flow: mkFlowTo(8), base: { lipL: 'open', front: 'open' },
      acts: [
        { lipL: 'close', lipU: 'close', front: 'close', say: 'ب م', flow: mkFlowTo(8) },
        { lipL: 'w', lipU: 'w', front: 'round', say: 'و', flow: mkFlowTo(10) },
      ],
    },
  },
  {
    a: 'khaisyum', h: 'نّ مّ', nm: 'Pangkal hidung', lt: 'Al-Khaisyum',
    ket: 'Tempat keluarnya dengung (ghunnah): nun dan mim bertasydid, juga pada bacaan ikhfa\', idgham bighunnah, dan iqlab.',
    ex: 'إِنَّ · ثُمَّ', exL: 'Contoh',
    viz: { glow: 'A', flow: MK_TR.concat(MK_NOSE), base: { velum: 'down', lipL: 'close', lipU: 'close' }, acts: [{ velum: 'down', lipL: 'close', lipU: 'close' }] },
  },
];
MK_LIST.forEach((m, i) => { m.i = i; });

/* Gambar tetap (tidak bergerak). Gaya v74b: warna alami (kulit, selaput lendir, tulang, tulang rawan). */
// Kulit: isi tanpa garis; garis profil wajah digambar terpisah supaya bibir menyambung tanpa bekas.
const MK_PROF1 = mkPath([[82, -36], [72, -16], [66, -3], [68, 9], [62, 30], [50, 60], [31, 90], [27, 101], [35, 111], [54, 116]], false);
const MK_PROF2 = mkPath([[53, 182], [49, 194], [48, 210], [57, 226], [82, 236], [124, 242], [160, 250], [174, 268], [179, 288], [180, 312], [182, 344]], false);
const MK_SKIN = `${MK_PROF1}L58 124L58 150L59 170${MK_PROF2.replace(/^M/, 'L')}L324 344L324 -40Z`;
// Cuping hidung (lekuk sayap hidung).
const MK_ALA = 'M33 99C37 95 45 96 49 102C51 106 49 110 45 111';
// Seluruh rongga udara (hidung, mulut, tenggorokan) sebagai satu bentuk, melingkari langit-langit keras.
const MK_AIR = mkPath([[38, 112], [44, 100], [62, 86], [98, 77], [148, 74], [196, 80], [229, 95], [245, 115], [250, 140], [251, 172], [251, 205], [250, 238], [246, 266], [239, 284], [237, 302], [237, 346], [205, 346], [205, 300], [204, 282], [199, 262], [186, 250], [150, 232], [118, 208], [90, 186], [72, 176], [64, 174], [58, 163], [50, 157], [44, 153], [50, 149], [56, 147], [62, 140], [66, 139], [78, 141], [96, 134], [122, 128], [150, 125], [172, 127], [177, 122], [172, 116], [140, 113], [100, 112], [62, 114], [46, 115]]);
// Daerah nyala: rongga hidung (A) dan rongga mulut + tenggorokan (B).
const MK_AIR_A = mkPath([[38, 112], [44, 100], [62, 86], [98, 77], [148, 74], [196, 80], [229, 95], [245, 115], [249, 140], [236, 147], [214, 129], [192, 119], [170, 115], [110, 112], [60, 114], [46, 115]]);
const MK_AIR_B = `M44 153L56 147L64 139C70 140 72 141 78 141C88 138 104 131 122 128C138 125 156 124 172 127C182 124 190 121 198 121C212 120 224 120 236 124C246 128 250 134 251 146C252 170 252 205 250 238C249 258 246 270 239 284L237 344L205 344L205 292C204 280 203 268 199 257C186 248 162 236 124 210C104 196 92 188 86 182C78 177 70 174 66 172L56 162Z`;
// Karang hidung (konka) bawah, tengah, atas.
const MK_CONCHA = [
  [[94, 107.5], [104, 103.5], [130, 102.5], [166, 103], [190, 105.5], [198, 108.5], [188, 111], [150, 111], [116, 110.5], [100, 110.5]],
  [[112, 93], [124, 88.5], [152, 86.5], [182, 88], [198, 92], [194, 96], [170, 96.5], [138, 96], [118, 97]],
  [[150, 81], [170, 77.5], [190, 79], [196, 83], [182, 85], [160, 84.5]],
].map((p) => mkPath(p)).join('');
// Tulang: rahang atas + langit-langit keras, rahang bawah (dagu), tulang lidah (hyoid), tulang leher.
const MK_MAXILLA = mkPath([[58, 117], [74, 115.5], [110, 115.6], [150, 116.6], [168, 118], [172, 121], [166, 123.2], [130, 122.4], [100, 123.4], [84, 126], [74, 131], [69, 137], [64, 135], [59.5, 133], [58, 126]]);
const MK_MANDIBLE_IN = mkPath([[63, 183], [68, 181], [72.5, 187], [78.5, 200], [82.5, 213], [80.5, 222], [73.5, 226.5], [64.5, 223.5], [59.5, 214], [58.4, 200], [59.6, 190]]);
const MK_MANDIBLE = mkPath([[60, 176], [66, 173], [71, 175], [76, 184], [84, 200], [88, 214], [85, 226], [74, 231], [62, 228], [55, 216], [54, 200], [56, 186]]);
const MK_HYOID = 'M183 260.5Q192 256 201.5 259Q203.5 263.5 199.5 266Q191 264.5 185 266.5Q180.5 264 183 260.5Z';
const MK_SPINE = `<ellipse cx="268" cy="114" rx="5.5" ry="7"/>${
  [[128, 40], [178, 27], [213, 27], [248, 27], [283, 27], [318, 27]].map(([y, h]) => `<rect x="264" y="${y}" width="30" height="${h}" rx="7"/>`).join('')}`;
const MK_DISC = [170, 205, 240, 275, 310].map((y) => `<rect x="265.5" y="${y}" width="27" height="6" rx="3"/>`).join('');
// Otot dinding belakang tenggorokan & kerongkongan (esofagus, tertutup).
const MK_WALL = 'M243 90C252 120 256 170 256 220C256 268 254 300 254 346L264 346L264 90Z';
const MK_ESO = 'M238 285C242 300 241.5 322 241.5 346L254 346C254 322 253 300 250 283Z';
// Tulang rawan: epiglotis, jakun (tiroid), krikoid, cincin batang tenggorokan.
const MK_EPI = 'M203 255C206 241 214 231 223 222C226.5 222.5 226.5 226.5 224.5 230C218 238 212 246 209.5 258Z';
const MK_THYROID = 'M197 270C193 280 192 292 195.5 302L200.5 302C199 292 199.5 281 202 271Z';
const MK_CRICOID = 'M195.5 305Q199 303 203.5 305L203.5 314Q199 316.5 195.5 313.5Z';
const MK_RINGS = [322, 332, 342].map((y) => `<rect x="199.5" y="${y}" width="5.5" height="6" rx="2.6"/>`).join('');
// Gigi seri atas & bawah: mahkota + akar.
const MK_TOOTH_U = 'M60 133L58.2 145Q57 151 59 156.5L62.6 156.5Q66.2 150 67.4 142L66.6 133Z';
const MK_ROOT_U = 'M60.4 134C61 126 63 120 65.6 116.5C67.4 118 68.2 125 66.6 134Z';
const MK_TOOTH_L = 'M62.3 159.3L65.6 159Q68.6 166 69.6 177L62.6 178.4Q60.6 169 61.2 162Z';
const MK_ROOT_L = 'M62.8 177.6C64 186 66.8 193 70.4 197.5C72 192 71.6 184 69.6 176.6Z';
// Gusi di pangkal gigi seri (depan & belakang, atas & bawah).
const MK_GUM = 'M57.6 124C59.5 127 61 131 60.4 137.5Q59 139.6 57.4 137.6ZM66.4 131C69 132.5 72.5 135 74 138.6Q71 140.8 67.2 139.6C66.8 137 66.8 134 66.4 131ZM61.4 171C62.6 174 63.2 178 62.8 182.4L60.4 182.4C60.8 178 61 174 61.4 171ZM69.4 170.5C71.6 173 73.2 176 73.6 180L69.8 178.6Z';
// Serat otot lidah (dipotong mengikuti bentuk lidah).
const MK_FIBER = [[100, 147], [128, 141], [156, 141], [182, 150], [202, 168], [212, 192], [212, 222]]
  .map(([x, y]) => `M74 214Q${(74 + x) / 2 - 6} ${(214 + y) / 2 + 8} ${x} ${y}`).join('');

/* Gambar kecil tampak atas (lengkung gigi atas + lidah) untuk ض (tepi lidah & geraham) dan ل (tepi depan lidah).
   Muncul di pojok kanan atas hanya untuk kedua makhraj itu. Depan mulut di kiri, sama seperti gambar utama. */
function mkTopView() {
  const cy = 44, xb = 84, D = 70, ry = 26, N = 120;
  const A = (t) => [xb - D * Math.cos(t) ** 0.7, cy + ry * Math.sin(t)];
  const pts = [], len = [0];
  for (let i = 0; i <= N; i++) {
    pts.push(A((i / N) * (Math.PI / 2)));
    if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const at = (d) => {
    let i = 1;
    while (i < N && len[i] < d) i++;
    const f = (d - len[i - 1]) / (len[i] - len[i - 1]);
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI];
  };
  // 8 gigi tiap sisi: seri tengah, seri samping, taring, geraham kecil ×2, geraham besar ×3.
  const TL = [9.2, 7.2, 8.2, 7.6, 7.2, 11, 10, 9.4], TW = [3.2, 3.4, 5, 5.6, 5.6, 7.2, 7, 6.6];
  const k = len[N] / TL.reduce((a, b) => a + b, 0);
  let d0 = 0, teeth = '';
  TL.forEach((l, i) => {
    const w = l * k, [x, y, ang] = at(d0 + w / 2);
    d0 += w;
    for (const [yy, aa] of [[y, ang], [2 * cy - y, -ang]]) {
      teeth += `<rect x="${(-w / 2 + 0.6).toFixed(1)}" y="${(-TW[i] / 2).toFixed(1)}" width="${(w - 1.2).toFixed(1)}" height="${TW[i]}" rx="${Math.min(2.4, TW[i] / 2)}" transform="translate(${x.toFixed(1)} ${yy.toFixed(1)}) rotate(${aa.toFixed(1)})"/>`;
    }
  });
  const half = pts.filter((_, i) => i % 6 === 0);
  const gum = `M${[...half].reverse().map(([x, y]) => `${x.toFixed(1)} ${(2 * cy - y).toFixed(1)}`).join('L')}L${half.slice(1).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
  const tgTop = [[20, 44], [22, 36], [28, 29], [38, 24], [52, 21.5], [68, 21], [86, 21.5], [104, 22.5], [118, 23]];
  const tongue = mkPath([...tgTop, [130, 44], ...tgTop.slice(1).reverse().map(([x, y]) => [x, 2 * cy - y])]);
  const glow = (dd) => `<path class="mk-tglow-u" d="${dd}"/><path class="mk-tglow" d="${dd}"/>`;
  return `<g class="mk-top" id="mk-top" transform="translate(158 -8)" aria-hidden="true">
      <rect class="mk-top-bg" width="110" height="80" rx="10"/>
      <g clip-path="url(#mk-topc)">
        <path class="mk-top-gum" d="${gum}"/>
        <path class="mk-tg" d="${tongue}" fill="url(#mk-gt)"/>
        <path class="mk-top-mid" d="M27 44L108 44"/>
        <g class="mk-tooth">${teeth}</g>
        <g id="mk-topD" class="mk-tg-hl">${glow('M52 21.5C62 20.8 74 20.8 88 21.6')}${glow('M52 66.5C62 67.2 74 67.2 88 66.4')}</g>
        <g id="mk-topL" class="mk-tg-hl">${glow('M46 22.3C36 24.5 28 29 23.4 35.5C20.4 39.5 20.4 48.5 23.4 52.5C28 59 36 63.5 46 65.7')}</g>
      </g>
      <text class="mk-top-t" x="8" y="12.5">Tampak atas</text>
    </g>`;
}

/* Gambar kecil tampak depan (mulut) untuk makhraj bibir: terbuka (diam), rapat (ب م), monyong (و),
   gigi seri atas di bibir bawah (ف). Bentuknya dari beberapa angka yang dihaluskan antar-pose. */
const MK_FRONT = {
  open: { a: 34, hu: 10.5, hl: 12.5, ow: 23, oh: 4.4, tf: 0.55 },
  close: { a: 35, hu: 10.5, hl: 12, ow: 24, oh: 0, tf: 0 },
  round: { a: 17, hu: 13, hl: 14, ow: 5.2, oh: 5, tf: 0.3 },
  f: { a: 35, hu: 8.4, hl: 10, ow: 22, oh: 3.8, tf: 1 },
};
const MK_FR_C = [55, 47];
function mkFrontDraw(q) {
  const [cx, cy] = MK_FR_C, { a, hu, hl, ow, oh, tf } = q;
  const set = (id, k, v) => { const el = document.getElementById(id); if (el) el.setAttribute(k, v); };
  set('mk-frL', 'd', mkPath([[cx - a, cy], [cx - a * 0.62, cy - hu * 0.86], [cx - a * 0.2, cy - hu], [cx, cy - hu * 0.78], [cx + a * 0.2, cy - hu],
    [cx + a * 0.62, cy - hu * 0.86], [cx + a, cy], [cx + a * 0.58, cy + hl * 0.86], [cx, cy + hl], [cx - a * 0.58, cy + hl * 0.86]]));
  const o = Math.max(0.01, oh);
  set('mk-frO', 'd', `M${(cx - ow).toFixed(2)} ${cy}A${ow.toFixed(2)} ${o.toFixed(2)} 0 0 1 ${(cx + ow).toFixed(2)} ${cy}A${ow.toFixed(2)} ${o.toFixed(2)} 0 0 1 ${(cx - ow).toFixed(2)} ${cy}Z`);
  set('mk-frT', 'y', (cy - o).toFixed(2));
  set('mk-frT', 'height', (2 * o * tf).toFixed(2));
  set('mk-frS', 'd', `M${(cx - a + 3).toFixed(1)} ${cy}Q${cx} ${cy + 1.2} ${(cx + a - 3).toFixed(1)} ${cy}`);
  const sm = document.getElementById('mk-frS');
  if (sm) sm.style.opacity = Math.max(0, 1 - oh / 2.5).toFixed(2);
  const pk = document.getElementById('mk-frP');
  if (pk) pk.style.opacity = Math.min(1, Math.max(0, (30 - a) / 12)).toFixed(2); // kerut kecil saat bibir dimonyongkan
}
function mkFrontView() {
  const [cx, cy] = MK_FR_C;
  const pk = [-150, -125, -55, -30, 30, 55, 125, 150].map((d) => {
    const t = (d * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    return `M${(cx + 20 * c).toFixed(1)} ${(cy + 16 * s).toFixed(1)}L${(cx + 24.5 * c).toFixed(1)} ${(cy + 19.5 * s).toFixed(1)}`;
  }).join('');
  const teethLines = [-12, -6, 0, 6, 12].map((x) => `M${cx + x} ${cy - 8}L${cx + x} ${cy + 8}`).join('');
  return `<g class="mk-top mk-front" id="mk-front" transform="translate(158 -8)" aria-hidden="true">
      <rect class="mk-front-bg" width="110" height="80" rx="10"/>
      <path class="mk-front-ph" d="M51 14Q52 22 52.5 30M59 14Q58 22 57.5 30"/>
      <path class="mk-fr-lip" id="mk-frL"/>
      <path class="mk-fr-in" id="mk-frO"/>
      <g clip-path="url(#mk-frc)"><rect class="mk-fr-teeth" id="mk-frT" x="${cx - 26}" width="52"/><path class="mk-fr-tl" d="${teethLines}"/></g>
      <path class="mk-fr-seam" id="mk-frS"/>
      <path class="mk-fr-pk" id="mk-frP" d="${pk}"/>
      <text class="mk-top-t" x="8" y="12.5">Tampak depan</text>
    </g>`;
}

function mkSVG() {
  return `<svg class="mk-svg" viewBox="0 -12 320 352" role="img" aria-label="Gambar penampang samping mulut dan tenggorokan">
    <defs>
      <linearGradient id="mk-gs" x1="0" x2="1" y1="0" y2="0"><stop offset=".1" style="stop-color:var(--mk-skin)"/><stop offset=".85" style="stop-color:var(--mk-skin2)"/></linearGradient>
      <linearGradient id="mk-gu" x1="0" x2="0" y1="0" y2="1"><stop offset=".36" style="stop-color:var(--mk-skin)"/><stop offset=".68" style="stop-color:var(--mk-lip)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--mk-lip) 85%, var(--mk-tg-e))"/></linearGradient>
      <linearGradient id="mk-gd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--mk-lip) 85%, var(--mk-tg-e))"/><stop offset=".3" style="stop-color:var(--mk-lip)"/><stop offset=".66" style="stop-color:var(--mk-skin)"/></linearGradient>
      <linearGradient id="mk-gt" x1="0" x2="0" y1="0" y2="1"><stop offset=".05" style="stop-color:var(--mk-tg1)"/><stop offset=".45" style="stop-color:var(--mk-tg2)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--mk-tg2) 45%, var(--mk-skin2))"/></linearGradient>
      <linearGradient id="mk-gm" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--mk-muc)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--mk-muc) 80%, var(--mk-muc-e))"/></linearGradient>
      <linearGradient id="mk-gb" x1="0" x2="1" y1="0" y2="1"><stop offset="0" style="stop-color:var(--mk-bone)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--mk-bone) 82%, var(--mk-bone-e))"/></linearGradient>
      <linearGradient id="mk-ge" x1="0" x2="1" y1="0" y2="0"><stop offset="0" style="stop-color:var(--mk-tooth)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--mk-tooth) 86%, var(--mk-tooth-e))"/></linearGradient>
      <clipPath id="mk-tgc"><use href="#mk-tg"/></clipPath>
      <radialGradient id="mk-gl"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.75"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></radialGradient>
      <linearGradient id="mk-fr" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient>
      <linearGradient id="mk-ft" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
      <linearGradient id="mk-fb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient>
      <mask id="mk-mask" maskUnits="userSpaceOnUse" x="0" y="-40" width="320" height="380">
        <rect y="-40" width="320" height="380" fill="#fff"/>
        <rect x="270" y="-40" width="50" height="380" fill="url(#mk-fr)"/>
        <rect y="-40" width="320" height="28" fill="#000"/><rect y="-12" width="320" height="32" fill="url(#mk-ft)"/>
        <rect y="310" width="320" height="30" fill="url(#mk-fb)"/>
      </mask>
      <radialGradient id="mk-gbl"><stop offset="0" style="stop-color:var(--mk-lip)" stop-opacity=".22"/><stop offset="1" style="stop-color:var(--mk-lip)" stop-opacity="0"/></radialGradient>
      <clipPath id="mk-airc"><path d="${MK_AIR}"/></clipPath>
      <clipPath id="mk-topc"><rect width="110" height="80" rx="10"/></clipPath>
      <clipPath id="mk-frc"><use href="#mk-frO"/></clipPath>
    </defs>
    <g mask="url(#mk-mask)">
      <path class="mk-skin" d="${MK_SKIN}" fill="url(#mk-gs)"/>
      <ellipse class="mk-blush" cx="128" cy="66" rx="40" ry="24" fill="url(#mk-gbl)"/>
      <path class="mk-wall" d="${MK_WALL}"/>
      <g class="mk-bone" fill="url(#mk-gb)">${MK_SPINE}<path d="${MK_MAXILLA}"/><path d="${MK_MANDIBLE}"/><path d="${MK_HYOID}"/></g>
      <path class="mk-marrow" d="${MK_MANDIBLE_IN}"/>
      <g class="mk-disc">${MK_DISC}</g>
      <path class="mk-muc" d="${MK_ESO}" fill="url(#mk-gm)"/><path class="mk-line" d="M246.5 290L247.5 346"/>
      <g class="mk-cart"><path d="${MK_THYROID}"/><path d="${MK_CRICOID}"/>${MK_RINGS}</g>
      <path class="mk-root" d="${MK_ROOT_U}"/><path class="mk-root" d="${MK_ROOT_L}"/>
      <path class="mk-air" d="${MK_AIR}"/>
      <g class="mk-ish" clip-path="url(#mk-airc)"><path d="${MK_AIR}" stroke-width="11"/><path d="${MK_AIR}" stroke-width="4.5"/></g>
      <path class="mk-hl" id="mk-hlA" d="${MK_AIR_A}"/>
      <path class="mk-hl" id="mk-hlB" d="${MK_AIR_B}"/>
      <path class="mk-muc" d="${MK_CONCHA}" fill="url(#mk-gm)"/>
      <path class="mk-muc" id="mk-vel" fill="url(#mk-gm)"/>
      <path class="mk-tg" id="mk-tg" fill="url(#mk-gt)"/>
      <g clip-path="url(#mk-tgc)"><path class="mk-fib" d="${MK_FIBER}"/><path class="mk-sheen" id="mk-tgs"/></g>
      <path class="mk-tge" id="mk-tge"/>
      <path class="mk-cart" d="${MK_EPI}"/>
      <path class="mk-muc" id="mk-vf1"/><path class="mk-muc" id="mk-vf2"/>
      <path class="mk-tooth" d="${MK_TOOTH_U}" fill="url(#mk-ge)"/>
      <path class="mk-tooth" d="${MK_TOOTH_L}" fill="url(#mk-ge)"/>
      <path class="mk-gum" d="${MK_GUM}"/>
      <path class="mk-lip" id="mk-ul" fill="url(#mk-gu)"/><path class="mk-lipe" id="mk-ule"/>
      <path class="mk-lip" id="mk-ll" fill="url(#mk-gd)"/><path class="mk-lipe" id="mk-lle"/>
      <ellipse class="mk-glint" id="mk-ulg" rx="1.6" ry="2.6"/><ellipse class="mk-glint" id="mk-llg" rx="2" ry="3.4"/>
      <path class="mk-edge" d="${MK_PROF1}${MK_PROF2}"/>
      <path class="mk-ala" d="${MK_ALA}"/>
      <path class="mk-flow" id="mk-flow"/>
      <g id="mk-pt" class="mk-pt"><circle r="18" fill="url(#mk-gl)"/><circle class="mk-ring" r="7"/><circle class="mk-dot" r="3.4"/><circle class="mk-halo" id="mk-halo" r="12"/></g>
    </g>
    ${mkTopView()}
    ${mkFrontView()}
  </svg>`;
}

/* ---- Animasi ---- */
let mkA = null; // { m: makhraj aktif, disp: bentuk yang tampil, t0, raf, last, act }
const MK_PERIOD = 2600;
const mkEase = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
// Kekuatan gerak dalam satu putaran: naik, tahan, turun, diam.
function mkPulse(p) {
  if (p < 0.22) return mkEase(p / 0.22);
  if (p < 0.62) return 1;
  if (p < 0.84) return 1 - mkEase((p - 0.62) / 0.22);
  return 0;
}
const mkLerp = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
function mkGoal(m, act, k) {
  const base = (m.viz && m.viz.base) || {};
  const g = {};
  for (const part of ['tongue', 'velum', 'lipU', 'lipL']) {
    const b = MK_SHAPE[part][base[part] || (part === 'velum' ? 'up' : 'rest')];
    const a = MK_SHAPE[part][(act && act[part]) || base[part] || (part === 'velum' ? 'up' : 'rest')];
    g[part] = mkLerp(b, a, k);
  }
  const fb = MK_SHAPE.folds[base.folds || 'open'], fa = MK_SHAPE.folds[(act && act.folds) || base.folds || 'open'];
  g.folds = [fb[0] + (fa[0] - fb[0]) * k, fb[1] + (fa[1] - fb[1]) * k];
  return g;
}
function mkDraw(d) {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.setAttribute('d', v); };
  set('mk-tg', mkPath(d.tongue));
  set('mk-tge', mkPath(d.tongue.slice(0, 11), false)); // garis tepi punggung lidah saja
  set('mk-tgs', mkPath(d.tongue.slice(1, 9).map(([x, y]) => [x + 1.5, y + 3.2]), false)); // kilau di punggung lidah
  set('mk-vel', mkPath(d.velum));
  set('mk-ul', mkPath(d.lipU));
  set('mk-ll', mkPath(d.lipL));
  set('mk-ule', mkPath(d.lipU.slice(0, 8), false));
  set('mk-lle', mkPath(d.lipL.slice(0, 8), false));
  const glint = (id, a, b, dx) => {
    const el = document.getElementById(id);
    if (el) { el.setAttribute('cx', ((a[0] + b[0]) / 2 + dx).toFixed(1)); el.setAttribute('cy', ((a[1] + b[1]) / 2).toFixed(1)); }
  };
  glint('mk-ulg', d.lipU[2], d.lipU[3], 3.2);
  glint('mk-llg', d.lipL[2], d.lipL[3], 3.4);
  set('mk-vf1', `M205 285.5L${d.folds[0].toFixed(1)} 291L205 296.5Z`);
  set('mk-vf2', `M237 285.5L${d.folds[1].toFixed(1)} 291L237 296.5Z`);
}
function mkFrame(now) {
  if (!mkA) return;
  const svg = document.querySelector('.mk-svg');
  if (!svg) { mkStop(); return; }
  mkA.raf = requestAnimationFrame(mkFrame);
  if (document.hidden) return;
  const m = mkA.m, v = m.viz || {};
  const acts = v.acts || [{}];
  const el = Math.max(0, now - mkA.t0) / MK_PERIOD; // stempel waktu bingkai bisa sedikit lebih awal dari t0
  const cyc = Math.floor(el), ph = el - cyc;
  const ai = cyc % acts.length, act = acts[ai];
  if (ai !== mkA.ai) { // aliran udara bisa berbeda per gerakan (mis. ب م tertahan, و keluar)
    mkA.ai = ai;
    const f = document.getElementById('mk-flow');
    if (f) f.setAttribute('d', (act.flow || v.flow) ? mkPath(act.flow || v.flow, false) : '');
  }
  const k = mkA.still ? 1 : mkPulse(ph);
  const goal = mkGoal(m, act, k);
  const dt = Math.min(64, now - (mkA.last || now));
  mkA.last = now;
  const s = mkA.disp ? 1 - Math.exp(-dt / 70) : 1; // perpindahan antarmakhraj dihaluskan
  if (!mkA.disp) mkA.disp = goal;
  else {
    for (const part of ['tongue', 'velum', 'lipU', 'lipL']) mkA.disp[part] = mkLerp(mkA.disp[part], goal[part], s);
    mkA.disp.folds = mkA.disp.folds.map((x, i) => x + (goal.folds[i] - x) * s);
  }
  mkDraw(mkA.disp);
  // nyala titik, rongga & aliran udara mengikuti gerak
  const lit = 0.3 + 0.7 * k;
  const pt = document.getElementById('mk-pt');
  if (pt) {
    pt.style.display = v.pt ? '' : 'none';
    if (v.pt) { pt.setAttribute('transform', `translate(${v.pt[0]} ${v.pt[1]})`); pt.style.opacity = lit; }
    // makhraj bibir: lingkaran mengelilingi bibir (titik & nyala penuh akan menutupi gerak bibir)
    pt.classList.toggle('ring', !!v.ring);
    if (v.ring) document.getElementById('mk-halo')?.setAttribute('r', v.ring);
  }
  const hA = document.getElementById('mk-hlA'), hB = document.getElementById('mk-hlB');
  if (hA) hA.style.opacity = v.glow === 'A' ? 0.12 + 0.3 * k : 0;
  if (hB) hB.style.opacity = v.glow === 'B' ? 0.12 + 0.3 * k : 0;
  const fv = document.getElementById('mk-front');
  if (fv) {
    fv.style.opacity = v.front ? 1 : 0;
    if (v.front) {
      const base = v.base || {}, A = MK_FRONT[base.front || 'open'], B = MK_FRONT[act.front || base.front || 'open'];
      const goalF = {};
      for (const key in A) goalF[key] = A[key] + (B[key] - A[key]) * k;
      if (!mkA.fq) mkA.fq = goalF;
      else for (const key in goalF) mkA.fq[key] += (goalF[key] - mkA.fq[key]) * s;
      mkFrontDraw(mkA.fq);
    }
  }
  const tp = document.getElementById('mk-top');
  if (tp) tp.style.opacity = v.top ? 1 : 0;
  for (const [id, key] of [['mk-topD', 'D'], ['mk-topL', 'L']]) {
    const g = document.getElementById(id);
    if (g) g.style.opacity = v.top === key ? lit : 0;
  }
  const fl = document.getElementById('mk-flow');
  if (fl) fl.style.opacity = v.flow ? 0.15 + 0.85 * k : 0;
  if (act.say !== mkA.say) {
    mkA.say = act.say;
    const sy = document.getElementById('mk-say');
    if (sy) sy.textContent = act.say || m.h;
  }
}
function mkStop() {
  if (mkA && mkA.raf) cancelAnimationFrame(mkA.raf);
  mkA = null;
}
function mkSelect(i) {
  const m = MK_LIST[i];
  if (!m || m.soon) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!mkA) mkA = { disp: null };
  Object.assign(mkA, { m, t0: performance.now(), still, say: undefined, ai: undefined });
  const fl = document.getElementById('mk-flow');
  if (fl) fl.setAttribute('d', m.viz && m.viz.flow ? mkPath(m.viz.flow, false) : '');
  document.querySelectorAll('.mk-row').forEach((r) => {
    const on = +r.dataset.i === i;
    r.classList.toggle('on', on);
    r.setAttribute('aria-pressed', String(on));
  });
  const cap = document.getElementById('mk-cap');
  if (cap) cap.innerHTML = `<b id="mk-say" lang="ar" dir="rtl">${esc(m.h)}</b><span>${esc(m.nm)}</span>`;
  if (!mkA.raf) mkA.raf = requestAnimationFrame(mkFrame);
}

// Baris yang diketuk digeser ke tempat yang terlihat: tidak tertutup gambar (yang menempel di atas) atau menu bawah.
function mkReveal(i) {
  const row = document.querySelector(`.mk-row[data-i="${i}"]`), st = document.querySelector('.mk-stage');
  if (!row || !st) return;
  const wide = matchMedia('(min-width: 900px)').matches;
  const top = (wide ? 76 : st.getBoundingClientRect().bottom) + 10;
  const bar = document.getElementById('tabbar');
  const bottom = innerHeight - (bar && !wide ? bar.offsetHeight : 0) - 10;
  const r = row.getBoundingClientRect();
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  if (r.top < top) window.scrollBy({ top: r.top - top, behavior: smooth });
  else if (r.bottom > bottom) window.scrollBy({ top: Math.min(r.bottom - bottom, r.top - top), behavior: smooth });
}

/* ---- Halaman #/belajar/makhraj ---- */
let mkArea = 'halq';
function mkRows() {
  return MK_LIST.filter((m) => m.a === mkArea).map((m) => (m.soon
    ? `<div class="mk-row soon" aria-disabled="true"><span class="mk-h" lang="ar" dir="rtl">${esc(m.h)}</span><div class="mk-tx"><b>Menyusul</b></div></div>`
    : `<div class="mk-row" data-i="${m.i}">
        <button type="button" class="mk-pick" data-act="mk-pick" data-i="${m.i}" aria-label="Tampilkan makhraj ${esc(m.nm)}">
          <span class="mk-h" lang="ar" dir="rtl">${esc(m.h)}</span>
          <span class="mk-tx"><b>${esc(m.nm)}</b>${m.lt || m.ar ? `<small>${m.lt ? esc(m.lt) : ''}${m.ar ? ` <span lang="ar" dir="rtl">${esc(m.ar)}</span>` : ''}</small>` : ''}
            <span class="mk-ket">${esc(m.ket)}</span>
            <span class="mk-ex"><em>${esc(m.exL)}:</em> <span lang="ar" dir="rtl">${esc(m.ex)}</span></span></span>
        </button>
        <button type="button" class="icon-btn mk-play" disabled aria-label="Suara menyusul" title="Suara menyusul">${icon('play')}</button>
      </div>`)).join('');
}
function mkAreaHTML() {
  const a = MK_AREA.find((x) => x.k === mkArea);
  return `<div class="mk-area-h"><b>${esc(a.lt)}</b> <span lang="ar" dir="rtl">${esc(a.ar)}</span><small>${esc(a.ket)}</small></div>${mkRows()}`;
}
function renderMakhraj() {
  mkStop();
  document.title = "Makhraj huruf — Al-Qur'anku";
  app.innerHTML = `
    <header class="topbar">
      <a class="icon-btn" href="#/belajar" aria-label="Kembali">${icon('back')}</a>
      <div class="top-title"><h1>Makhraj huruf</h1><p>Tempat keluarnya huruf hijaiyah</p></div>
    </header>
    <main class="wrap mk-page">
      <p class="mk-proto">Uji coba (mode pengembang). Suara tiap huruf menyusul.</p>
      <div class="mk-tabs" role="group" aria-label="Tempat keluarnya huruf">${MK_AREA.map((a) => `
        <button type="button" data-act="mk-area" data-k="${a.k}" class="${a.k === mkArea ? 'on' : ''}" aria-pressed="${a.k === mkArea}">${esc(a.nm)}</button>`).join('')}
      </div>
      <div class="mk-body">
        <figure class="mk-stage">${mkSVG()}<figcaption class="mk-cap" id="mk-cap"></figcaption></figure>
        <div class="mk-list" id="mk-list">${mkAreaHTML()}</div>
      </div>
      ${appFoot()}
    </main>`;
  window.scrollTo(0, 0);
  const first = MK_LIST.find((m) => m.a === mkArea && !m.soon);
  mkSelect(first.i);
}
function mkSetArea(k) {
  if (!MK_AREA.some((a) => a.k === k)) return;
  mkArea = k;
  document.querySelectorAll('.mk-tabs button').forEach((b) => {
    const on = b.dataset.k === k;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const box = document.getElementById('mk-list');
  if (box) box.innerHTML = mkAreaHTML();
  const first = MK_LIST.find((m) => m.a === k && !m.soon);
  if (first) mkSelect(first.i);
}
