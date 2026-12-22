# Al-Qur'anku

Aplikasi web (PWA) untuk membaca Al-Qur'an. Bisa dipasang di HP dan dibaca offline.

## Fitur
- **Empat menu utama** (bilah bawah di HP, lajur kiri di layar ≥ 900px; disembunyikan saat membaca,
  menghafal, dan tes):
  - **Bacaan** (`#/baca`, `#/baca/juz`, `#/baca/halaman`, `#/baca/penanda`): lanjut membaca, daftar surah
    & juz, 604 halaman per juz (hijau = sudah dibaca di putaran khatam ini), penanda & catatan ayat, cara baca
    per ayat / per halaman.
  - **Beranda** (`#/`): jam & jadwal shalat hari ini, waktu lainnya, kalender bulanan & hari penting,
    pengingat puasa hari ini (sampai Maghrib) & besok, lanjut membaca, rekap hari ini.
  - **Belajar** (`#/belajar`): menu ubin per kelompok — Hafalan (Tahfidz `#/belajar/tahfidz`, Tes hafalan
    `#/belajar/hafalan`, Sambung
    ayat, Susun ayat, Tebak kata, Tebak ayat), Tajwid (Tes tajwid `#/belajar/tajwid`, Tajwid kilat), Kuis &
    game (Kuis, Tebak surah) — dan daftar skor & kemajuan.
  - **Lainnya** (`#/lainnya`): rekap membaca, jadwal & kalender, pengaturan per kelompok (tampilan & huruf,
    riwayat & tanda bacaan, murottal, jadwal & lokasi, simpan offline), cadangan, tentang & sumber data.
  - Alamat lama tetap jalan: `#/juz` dan `#/penanda` → Bacaan, `#/hafalan` → Tes hafalan. Tombol kembali di
    halaman baca, jadwal, dan rekap menuju menu asalnya.
- Daftar 114 surah dan 30 juz, pencarian surah (mis. `yasin`, `baqara`), lompat ke ayat (`2:255`)
- Teks Arab, teks Latin, terjemahan Kemenag RI (Latin/terjemahan bisa disembunyikan)
- **Riwayat**: saklar dua pilihan, **Hafs** / **Syu'bah**, di halaman surah dan di bilah atas halaman
  mushaf. Teks di dalam halaman mengikuti pilihan itu.
  - **Tanda perbedaan riwayat** (Pengaturan → "Tandai kata yang berbeda dengan riwayat lain", aktif
    bawaan): kata yang dibaca berbeda pada riwayat lain berwarna merah dan menyala pelan (cahaya merah
    di sekeliling huruf membesar lalu meredup, 2,4 detik), tanpa garis bawah dan tanpa nomor, seperti
    mushaf cetak. Ketuk kata merah untuk balon "Perbedaan bacaan". Bila perangkat memakai pengaturan
    "kurangi gerakan", cahayanya tetap menyala diam (tidak bergerak).
  - Di dalam kode, pilihan ini disimpan sebagai `riwayah`: `hafs`/`syubah` (tanpa tanda) atau
    `banding`/`bandingS` (Hafs/Syu'bah dengan tanda). Hafs tanpa tanda memakai teks equran.id;
    selain itu teks Mushaf Madinah KFGQPC.
  - Di tampilan per ayat tidak ada kotak catatan di bawah ayat; cukup ketuk kata bertanda.
- **Tampilan per halaman (Mushaf Madinah 15 baris, 604 halaman)**: baris per baris sama dengan
  mushaf cetak, **mode baca yang bersih**:
  - **Menurut layar**:
    - **Komputer & tablet mendatar** (layar ≥ 900px, lebih lebar dari tingginya): **2 halaman
      berdampingan** seperti mushaf terbuka. Halaman ganjil di kanan, genap di kiri (1–2, 3–4, …,
      603–604), apa pun nomor halaman yang dibuka. Satu bilah atas untuk kedua halaman (`Juz 3,
      Hizb 5–6` bila berbeda). Nomor halaman di bawah tiap halaman, garis lipatan tipis di tengah.
      Panah, geser, dan tombol panah keyboard pindah 2 halaman. Catatan riwayat tetap di tepi luar
      tiap halaman. Tanda rub'/hizb juga tetap di tepi luar seperti mushaf cetak (halaman kanan di kanan,
      halaman kiri di kiri), di kolom antara teks dan catatan riwayat.
      Pengaturan → "Halaman mushaf di layar lebar mendatar" → **1 halaman** untuk kembali ke satu halaman.
    - **HP dimiringkan** (layar mendatar yang pendek): tetap 1 halaman, tetapi **mode gulir layar
      penuh**. Halaman selebar layar dengan huruf besar, digulir ke bawah. Saat HP dimiringkan muncul
      pesan singkat "Mode gulir layar penuh — tegakkan HP untuk melihat 1 halaman utuh".
    - Selain itu (HP tegak, tablet tegak, jendela sempit): 1 halaman utuh setinggi layar.
    - Saat layar diputar atau jendela diubah ukurannya, tampilan berganti sendiri. Mode hafalan selalu
      1 halaman.
  - **Menu ayat**: **tahan** sebuah ayat (±½ detik; di komputer juga klik kanan) → balon yang menunjuk
    ayat itu; huruf ayatnya **menyala hijau** (v60: bukan latar blok seperti teks terpilih; kata beda
    riwayat & keterangan cara baca tetap memakai cahayanya sendiri). Isinya:
    - **Buat/Ubah catatan**: membuka jendela catatan.
    - **Tandai bacaan terakhir** (atau hapus tandanya).
    - **Tambah ke/Hapus dari penanda**.
    - **Salin ayat**: teks Arab riwayat yang tampil + terjemahan + rujukan.
    - **Lihat terjemahan**: terjemahan Kemenag tampil di balon tanpa pindah ke tampilan per ayat.
    Bila ayat sudah punya catatan, isinya tampil di atas pilihan (ketuk untuk mengubah).
  - **Catatan ayat**: satu catatan per ayat, satu jenis saja. Misalnya catatan dari guru, atau hal yang
    mau ditanyakan ke guru.
    - Halaman mushaf: ayat bercatatan diberi titik ungu kecil di pojok nomor ayatnya.
    - Tampilan per ayat: tombol catatan di samping tombol salin; isi catatan tampil di bawah terjemahan
      (ketuk untuk mengubah).
    - Semua catatan terkumpul di tab **Penanda → Catatan ayat**, dengan tombol ubah & hapus. Menghapus
      catatan selalu dikonfirmasi dulu.
    - Tersimpan di perangkat (`notes["surah:ayat"] = {text, nm, t}`, maksimal 4000 huruf) dan ikut
      ekspor/impor cadangan; saat impor, catatan yang lebih baru menang.
  - Tanpa kertas dan tanpa bingkai luar; teks langsung di latar. Kepala surah: tulisan `سورة …` memakai
    huruf kaligrafi nama surah gaya Mushaf Madinah (*Surah name font v1*, lihat Sumber data), berwarna sama
    dengan teks ayat (di komputer & tablet ukurannya 1,15× huruf ayat, di HP 1,45×), diletakkan
    tepat di tengah bingkai (atas-bawah dihitung dari bentuk hurufnya, bukan dari ukuran font), lalu
    basmalah. Bingkainya bisa dipilih di Pengaturan: **pita berhias** (kisi di kedua sisi + bingkai
    lonjong, bawaan), **bingkai lonjong saja**, **pita polos bergaris ganda**, atau **garis hias
    kiri-kanan**. Bila font gagal dimuat, nama surah tampil dengan huruf Amiri.
    Di sisi kanan banner ada lencana **jumlah ayat** (`آياتها ٢٨٦`), di sisi kiri **ikon tempat turun**:
    Ka'bah = Makkiyah (Mekah), kubah hijau Masjid Nabawi = Madaniyah (Madinah). Ketuk lencananya untuk
    keterangan ("Al-Baqarah · Madaniyah (diturunkan di Madinah) · 286 ayat"). Data `SURAH_PLACE` dan
    `SURAH_AYAT` di `app.js`: tempat turun dari equran.id (Kemenag RI), kecuali Al-Falaq & An-Nas
    yang dibuat Makkiyah (sama dengan metadata Tanzil dan deskripsi surah Kemenag sendiri; kolom tempat turun
    equran.id menulis Madinah). Jadi 86 Makkiyah dan 28 Madaniyah, dipakai juga di daftar & info surah. Jumlah ayat dari teks KFGQPC (hitungan Kufi, sama untuk Hafs & Syu'bah).
  - **Tandai bacaan terakhir (per ayat)**: munculkan bilah alat → tombol "Batas baca" (mushaf terbuka berpita) → ketuk ayat
    terakhir yang dibaca (bilah "Ketuk ayat terakhir yang kamu baca", ada tombol Batal / tombol Esc).
    Ayat itu diberi pita oranye kecil di atas penanda akhir ayatnya dan menyala sekali. Kartu beranda
    menjadi **"Bacaan terakhir"** (nama surah · Ayat N, Halaman H); mengetuknya membuka halaman itu dan
    ayatnya menyala. Hanya ada satu tanda; menandai ayat lain memindahkannya, mengetuk ayat yang sama
    menghapusnya. Di tampilan per ayat, tiap ayat punya tombol yang sama (di samping tombol penanda).
    Tanda ini ikut ekspor/impor cadangan. Selama belum ada tanda, kartu beranda tetap "Lanjutkan
    membaca" otomatis seperti sebelumnya.
  - Bilah atas yang selalu tampil: nama surah · saklar Hafs/Syu'bah · juz & hizb (`Juz 4, Hizb 8`).
    Nama surah & juz **mengikuti kepala halaman Mushaf Madinah cetak** (lihat bagian data di bawah);
    di juz 30 bisa 2–3 surah (`103. Al-'Asr · 104. Al-Humazah · 105. Al-Fil`).
    Bila label tidak muat (lebar halaman mengikuti teks, tidak ikut melebar), label dipendekkan bertahap:
    tanpa nomor surah → nama pertama `+2` → nama pertama `…`.
    Di bawah: nomor halaman (`Hal. 77 | ٧٧`).
  - **Tanda tepi rub'/hizb/juz** seperti Mushaf Madinah, sejajar dengan baris tempat ayatnya dimulai:
    `ربع الحزب ١`, `نصف الحزب ١`, `ثلاثة أرباع الحزب ١`, `الحزب ٢`, `الجزء ٢ الحزب ٣`. Di HP: tanda cokelat
    kecil di tepi luar (ukuran huruf Al-Qur'an tidak dikecilkan); ketuk untuk melihat tulisannya
    (mis. "Awal ½ Hizb 8 — نصف الحزب ٨"). Di layar lebar: tulisan lengkap bertumpuk dalam bingkai lonjong
    di tepi luar (halaman ganjil kanan, genap kiri). Bila catatan riwayat tampil: di tampilan 2 halaman
    tanda tetap di tepi luar (di antara teks dan catatan); di tampilan 1 halaman tanda pindah ke sisi seberang catatan.
    Halaman 1 tanpa tanda (seperti mushaf cetak). Juga tampil di mode hafalan.
  - **Dropdown surah & juz**: ketuk nama surah → daftar 114 surah (nama Latin & Arab, jumlah ayat,
    halaman awal); ketuk `Juz …, Hizb …` → daftar 30 juz (ayat & halaman awalnya). Yang sedang dibaca
    disorot. Ketuk salah satu untuk pindah ke halaman awalnya; ayat awalnya menyala sekali (cahaya emas terang di sekeliling huruf ±3,5 detik, tanpa latar sorotan). Dropdown
    surah juga punya tombol "Pilih ayat" (deret nomor ayat). Berlaku juga di mode hafalan.
  - Bilah alat (kembali, tandai bacaan terakhir, tandai waqaf/ibtida', hafalan, per ayat, pengaturan) **tersembunyi**; muncul
    saat halaman diketuk, hilang lagi saat diketuk ulang atau saat pindah halaman. Selalu tampil
    selama mode tandai aktif. Di atas bilah nama surah · riwayat · juz selalu disisakan ruang setinggi
    bilah alat, jadi saat bilah alat muncul tidak ada yang tertutup.
  - **Judul bilah = nama aplikasi (v57)**: di halaman mushaf & tampilan per ayat, judul bilah atas cukup
    "Al-Qur'anku" — halaman, surah, juz & hizb sudah tampil di bilah surah · riwayat · juz dan di kepala
    surah. Mode hafalan tetap menulis "Hafalan · Halaman N" sebagai penanda mode.
  - **Tata bilah alat (v56)**: judul rata kiri di samping tombol kembali; alat di kanan, lalu
    garis pemisah dan Pengaturan. Ikon bergaris halus (v58): play (Murottal, hijau), pita (Batas baca),
    bendera segitiga (Waqaf), lampu (Hafalan), 3 baris (Per ayat), mushaf 2 halaman 3 baris (Per halaman), slider
    (Pengaturan). Layar lebar (≥ 720px): tiap ikon berlabel pendek; saat 2 halaman berdampingan, isi
    bilah dilebarkan sejajar tepi bilah surah · riwayat · juz di bawahnya. HP: ikon saja — Murottal,
    Batas baca, menu ⋯ "Lainnya" (Tandai waqaf & ibtida', Hafalan halaman ini, Tampilan per ayat),
    Pengaturan — sehingga judul halaman tetap terbaca (sebelumnya terdesak habis). Bila mode tandai
    waqaf aktif, tombol ⋯ diberi titik hijau. Bilah tampilan per ayat memakai gaya yang sama
    (Murottal, Per halaman, Waqaf, Putar, Pengaturan).
  - **Putar tampilan (v60)**: tombol **Putar** di bilah alat bacaan memutar tampilan aplikasi 90° ke
    kanan → 90° ke kiri → kembali normal, **tanpa mengubah rotasi perangkat** (berguna saat rotasi
    perangkat dikunci). Tata letak ikut arah baru: HP → gulir penuh, tablet → 2 halaman. Cara kerja
    (`rotShell` di `app.js`): halaman dimuat ulang dengan `?rot=90`/`?rot=270` dan hanya menjadi
    bingkai; aplikasi berjalan di dalam iframe (`?rotin=1`) berukuran tinggi×lebar layar yang diputar
    dengan CSS. Bingkai tidak pernah menulis ke penyimpanan. Saat diputar, tombol Putar juga muncul di
    bilah atas halaman utama supaya selalu bisa dikembalikan. Murottal yang sedang berbunyi berhenti
    saat tampilan diputar/dikembalikan (halaman dimuat ulang).
    **Bacaan memenuhi layar saat diputar (v61)**: lebar halaman tidak dibatasi, ruang kosong untuk bilah
    alat dihapus (bilah menimpa halaman saat dimunculkan), dan tinggi halaman mengisi layar. 2 halaman:
    masing-masing setengah lebar layar, setinggi layar. 1 halaman di layar tegak: selebar & setinggi
    layar. 1 halaman di layar mendatar (HP, atau tablet dengan pilihan 1 halaman): selebar layar dan
    digulir. Catatan riwayat di tepi halaman disembunyikan selama diputar (kata beda riwayat tetap
    merah dan bisa diketuk).
  - **Lompat halaman**: ketuk atau tahan nomor halaman → deret nomor halaman 1–604 (dengan nama surah)
    yang digeser ke kanan-kiri, urut dari kanan seperti arah mushaf; ketuk nomornya.
  - **Lompat ayat**: **ketuk nomor ayat** di halaman (atau "Pilih ayat" di dropdown surah) → deret nomor
    ayat surah itu (dengan nomor halamannya); ketuk untuk pindah, ayatnya menyala sekali. (Menahan ayat
    sekarang membuka menu ayat.)
  - Geser layar untuk pindah halaman. Di komputer (bermouse, layar ≥ 700px) ada tombol panah bulat di
    samping kiri-kanan halaman (kiri = halaman berikutnya, kanan = sebelumnya, searah mushaf), juga tombol
    panah kiri/kanan di keyboard. HP & tablet sentuh tanpa tombol panah (cukup digeser).
  - Pada tanda perbedaan riwayat, bacaan riwayat lainnya ada di tepi luar halaman, sejajar dengan
    barisnya (halaman ganjil di kanan, genap di kiri), tanpa nomor dan tanpa judul nama riwayat (nama
    riwayat yang sedang dibaca sudah terlihat di saklar Hafs/Syu'bah). Di HP (layar < 700px) tepi
    halaman terlalu sempit, jadi catatan tepi tidak ditampilkan; bacaannya dilihat dengan mengetuk
    kata merah. Kata dalam catatan tepi tidak pernah dipotong di tengah kata.
  - Ukuran halaman tetap seperti mushaf cetak: selalu di tengah dengan proporsi tinggi:lebar 1,5,
    15 baris sama tinggi, dan ukuran huruf sama di semua halaman (lebar baris standar 18,5 em, diukur dari data).
    Semua baris **rata kanan-kiri** seperti mushaf cetak. Yang rata tengah hanya baris yang juga rata tengah di
    cetakannya: halaman 1–2 dan 17 baris pendek di bagian akhir surah (lihat `CENTER_LINES` di bagian data di bawah).
    Di HP (layar < 700px) tinggi halaman menyesuaikan tinggi layar supaya tidak ada ruang kosong
    di bawah: jarak antarbaris direnggangkan (paling panjang 1,85 × lebar) atau dirapatkan di HP
    pendek (paling pendek 1,3 × lebar), dengan ukuran huruf tetap. Mode hafalan tidak berubah.
  - Tanda waqaf/ibtida' pribadi ikut tampil kecil di atas kata. Ganti tampilan lewat bilah alat atau
    di Pengaturan; cari `hal 50` untuk lompat ke halaman.
- **Perbedaan bacaan**: saat tanda perbedaan riwayat aktif, ketuk kata bertanda (di bingkai halaman, di tampilan
  per ayat, atau catatan tepinya di layar lebar) untuk membuka balon yang menjajarkan bacaan Hafs dan Syu'bah
  untuk kata/frasa itu; riwayat yang sedang tampil diberi label "yang tampil". Balon menunjuk kata yang
  diketuk dan diletakkan di bawah barisnya bila muat, kalau tidak di atasnya (mana yang lebih lega), jadi
  baris kata itu tidak pernah tertutup; isinya bisa digulir bila ruangnya sempit, dan ikut bergeser saat
  halaman per ayat digulir. Balon "Keterangan bacaan" (kata biru) bekerja sama. Balon ini sudah
  bisa menampilkan beberapa jalur (thuruq) Syu'bah, masing-masing satu baris dengan nama jalur dan
  keterangan. Saat ini aplikasi baru punya satu teks Syu'bah, jadi baru satu baris; data jalur lain
  diisi lewat fungsi `syubahReadings(s, a, teks)` di `app.js` setelah rujukannya pasti.
- **Keterangan cara baca** (`keterangan-bacaan.json`): penjelasan "kenapa dibaca begini", hanya di
  tempat yang memang punya keterangan. Format `d["surah:ayat"] = [[kata, riwayat, keterangan, ke?], ...]`
  dengan `riwayat` = `"hafs"`, `"syubah"`, atau `"semua"`; kata dicocokkan dengan huruf dasar seperti
  panduan waqaf (berlaku untuk teks equran.id maupun KFGQPC), `ke` = kemunculan ke-berapa bila kata
  berulang. Tampil dua cara: (1) di balon "Perbedaan bacaan", di bawah bacaan riwayat yang bersangkutan;
  (2) untuk bacaan khusus dalam satu riwayat (kata yang tidak berbeda antarriwayat), kata itu berwarna
  biru dan menyala pelan (tanpa garis bawah); ketuk untuk membuka balon "Keterangan bacaan". Isinya hanya
  dari rujukan yang pasti (guru/buku). Berkas ini dan `waqaf-panduan.json` disimpan cache-first di
  perangkat, jadi **setiap kali isinya berubah, naikkan nomor versinya** di `app.js`
  (`localURL('keterangan-bacaan.json', N)` / `localURL('waqaf-panduan.json', N)`).
- **Penanda tajwid** (`tajwid.js`, bisa dimatikan di Pengaturan → "Tampilkan warna tajwid"): huruf
  diwarnai seperti mushaf tajwid umum. Merah tua = mad 6 harakat (lazim, farq), merah = mad 4–5 harakat
  (wajib muttashil, jaiz munfashil, shilah thawilah), oranye = mad 'aridh lissukun / lin di akhir ayat,
  cokelat muda = mad 2 harakat (alif kecil, shilah qashirah), hijau = dengung (ghunnah, ikhfa', idgham
  bighunnah, iqlab, ikhfa' syafawi, idgham mimi), biru = qalqalah (sughra; kubra di akhir ayat),
  abu-abu = tidak dibaca (hamzah washal, lam syamsiyah, idgham bilaghunnah/mutamatsilain/mutajanisain/
  mutaqaribain, huruf bertanda bulat), ungu = bacaan gharib. Di tengah ayat dihitung bersambung, di akhir
  ayat dihitung berhenti (waqaf). Hukum dihitung langsung dari tanda-tanda teks KFGQPC (tanwin berurutan/
  bertumpuk, huruf tanpa harakat, mim kecil iqlab, tanda mad, sukun, bulatan & persegi kecil), sama untuk
  Hafs dan Syu'bah. Warna dipasang per huruf beserta tandanya (huruf tetap tersambung). Tampil di halaman
  mushaf dan di tampilan per ayat bila teksnya KFGQPC (riwayat bertanda atau Syu'bah); teks equran.id tidak
  diwarnai. Menu ayat (tahan ayat di halaman mushaf) → **"Tajwid ayat ini"**: daftar hukum ayat itu, urut
  bacaan, tiap hukum dengan kata-katanya (huruf yang terkena hukum itu saja yang berwarna). Kata beda
  riwayat tetap merah menyala seluruhnya (kata berketerangan tetap biru): warna tajwid tidak dipakai di
  dalam kata itu. **Bacaan gharib** baru yang bertanda khusus di teks mushaf:
  saktah (ۜ), shad bertanda sin kecil, imalah (titik/belah ketupat di bawah huruf), isymam dan tashil
  (belah ketupat di atas huruf), nun kecil (21:88), naql (49:11); daftar lengkapnya menunggu guru.
- **Hafalan per halaman** (Belajar → Tes hafalan, atau tombol Hafalan — ikon lampu — di halaman mushaf): semua kata
  disembunyikan, hanya nomor ayat yang tampil. Lengkapi ayat kata demi kata dengan memilih dari 4 pilihan
  (tombol 1–4 di keyboard, H = bantuan). Tingkat:
  - **Mudah**: pengecoh berupa kata lain
  - **Sedang**: pengecoh beda satu huruf (huruf mirip yang beda titik, mis. ب/ت/ث/ن/ي, ج/ح/خ;
    atau kata Al-Qur'an lain yang beda satu huruf)
  - **Sulit**: pengecoh beda harakat/tanda baca (bentuk lain kata yang sama dalam Al-Qur'an, atau
    harakat/tanwin ditukar, syaddah dihapus, sukun jadi fathah)
  Kata yang salah atau memakai bantuan ditandai merah. Nilai (persen kata benar tanpa salah) disimpan per
  halaman & tingkat (`hafalan["hal"] = {mudah: {best, last, t}}`) dan ikut cadangan.
  - **Pilihan tidak pernah tampil kembar**: dua pilihan dianggap sama bila bentuk tulisannya sama setelah
    dinormalkan (urutan harakat, ي/ى di akhir kata) atau gambar hurufnya di huruf mushaf yang dipakai sama
    persis (dibandingkan di canvas). Penukaran ى → ي di akhir kata tidak dipakai lagi, karena di huruf mushaf
    Madinah ya' akhir ditulis tanpa titik sehingga keduanya tampil sama.
- **Tes hukum tajwid** (Belajar → Tes tajwid): pilih materi (nun sukun & tanwin, mim sukun,
  ghunnah, qalqalah, mad, hamzah washal/lam syamsiyah/huruf tidak dibaca, bacaan gharib) dan halaman.
  10 soal per putaran dari ayat-ayat di halaman itu (`#/tajwid/hal`), bergiliran antar hukum supaya
  beragam. Satu huruf ditandai (latar emas), pilih nama hukumnya dari 4 pilihan (tombol 1–4, Enter =
  lanjut); sesudah menjawab tampil jawaban dan alasan singkat (mis. "Nun sukun bertemu ت, salah satu dari 15
  huruf ikhfa'"). Pengecoh diambil dari materi yang sama dulu; hukum lain yang juga berlaku pada huruf itu
  tidak dipakai sebagai pengecoh. Di akhir putaran: nilai dan daftar "yang perlu diulang". Nilai terbaik
  per halaman disimpan (`tajwidTes["hal"] = {best, last, t}`) dan ikut cadangan.
  - Riwayat Hafs saja (teks KFGQPC); Syu'bah menyusul.
  - Selain hukum yang diwarnai, tes juga memakai **izhar halqi** (nun bersukun/tanwin bertumpuk sebelum
    huruf halqi), **izhar syafawi** (mim bersukun sebelum selain م/ب), dan **mad thabi'i** huruf mad biasa
    (kecuali sesudah hamzah/mad badal, dan huruf mad akhir kata sebelum hamzah washal). Ketiganya tidak
    diwarnai di halaman mushaf.
- Penanda ayat, "lanjutkan membaca" otomatis, salin ayat
- **Tanda waqaf & ibtida' pribadi**: tombol bendera di halaman surah atau di halaman mushaf
  (mode tandai tetap aktif saat pindah halaman), lalu ketuk kata →
  "Waqaf setelah kata ini" / "Ibtida' dari kata ini". Waqaf dan ibtida' **berpasangan** menurut urutan
  menandai: waqaf lalu ibtida'-nya (atau sebaliknya) = pasangan 1, dua tanda berikutnya = pasangan 2, dst.
  Keduanya memakai nomor pasangan yang sama; tanda yang belum berpasangan bergaris putus-putus.
  Disimpan sebagai `p: [[kataWaqaf, kataIbtida], ...]` (data lama dipasangkan menurut urutan posisi). Tanda tampil kecil di atas batas kata
  (waqaf di ujung akhir kata, ibtida' di awal kata) supaya tidak menutupi huruf dan harakat, dan
  bernomor urut per ayat. Di halaman mushaf berupa bulatan bernomor (oranye = waqaf, hijau = ibtida'). Disimpan per kata
  (`wb["surah:ayat"] = {n, w, i, src, nm, t}`; `n` = jumlah kata ayat saat ditandai, supaya tanda
  tidak bergeser bila teks riwayat lain punya jumlah kata berbeda), tampil di tab Penanda, ikut cadangan
- **Waqaf & ibtida' panduan** (`waqaf-panduan.json`): pasangan waqaf–ibtida' bawaan per ayat, tampil
  bergaris tepi (tanda pribadi berwarna penuh), bisa dimatikan di Pengaturan. Format
  `d["surah:ayat"] = [[kataWaqaf, kataIbtida, flag?, ke?], ...]`: kata boleh berupa frasa (waqaf = kata
  terakhir, ibtida' = kata pertama), `flag` 1 = pasangan pilihan (bertanda *), `ke` = kemunculan ke-berapa
  bila kata waqaf muncul lebih dari sekali. Letak kata dicari dengan mencocokkan huruf dasar ke teks yang
  tampil (Hafs equran.id, Hafs KFGQPC, atau Syu'bah), dengan cadangan tanpa alif untuk beda ejaan.
  Ibtida' = kemunculan terdekat di atau sebelum kata waqaf.
- **Murottal**: tombol play (Murottal) di bilah alat (mulai dari ayat pertama halaman / ayat terakhir dibaca),
  tombol putar di tiap ayat (tampilan per ayat), atau tahan ayat di halaman mushaf → "Putar murottal dari
  ayat ini". Bilah pemutar di bawah layar (sebelumnya/putar/berikutnya, panel, tutup); kontrol juga muncul
  di layar kunci HP (Media Session). Qari mengikuti riwayat yang sedang tampil, dan saat saklar riwayat
  diganti bacaan pindah ke riwayat itu di ayat yang sama.
  - **Hafs**, dikelompokkan di pilihan qari (v54 menambah imam Masjidil Haram & Masjid Nabawi):
    - *Imam Masjidil Haram*: Abdurrahman as-Sudais, Maher al-Muaiqly, Yasser ad-Dosari, Bandar Baleela,
      Abdullah al-Juhany, Badr al-Turki (v55), Saud ash-Shuraim, Ali Jaber;
    - *Imam Masjid Nabawi*: Ali al-Hudhaifi (bawaan), Salah al-Budair, Abdulmohsen al-Qasim, Muhammad Ayyub;
    - *Qari lain*: Mishary al-Afasy, Mahmoud Khalil al-Husary, Muhammad Siddiq al-Minshawi.

    Semua per ayat (everyayah.com), kecuali Bandar Baleela: per surah dari mp3quran.net dengan data waktu per
    ayat, jadi sorot ayat, ulang ayat, dan ulang rentang tetap bisa; dan Badr al-Turki: per surah dari
    mp3quran.net tanpa data waktu (114 berkas surah diperiksa ada semua), jadi diputar seluruh surah tanpa sorot
    dan tanpa ulang ayat. Basmalah qari per ayat diputar sebelum
    ayat 1 (kecuali Al-Fatihah dan At-Taubah).
  - **Syu'bah** (per surah): Ali al-Hudhaifi (bawaan, dengan data waktu per ayat), Ahmad Deeban, dan Saber
    Abdulhakam (mujawwad). Dua qari terakhir belum punya data waktu, jadi diputar seluruh surah tanpa sorot
    dan tanpa ulang ayat.
  - **Sorot ayat & ikut halaman** (v53): ayat yang dipilih untuk diputar / sedang dibaca menyala hijau di
    sekeliling hurufnya, tanpa latar seperti teks terpilih; saat terputar cahayanya bernapas pelan, saat dijeda
    menyala diam. Di tampilan per ayat, tepi kartunya ikut menyala. Warna huruf & tajwid tetap; kata beda riwayat
    (merah) dan keterangan cara baca (biru) tetap memakai cahayanya sendiri. Halaman/gulir ikut pindah, kecuali
    15 detik setelah pengguna pindah halaman sendiri.
  - **Menghafal**: ulang tiap ayat (1/2/3/5/10×), jeda sesudah tiap ayat (tanpa, 2 detik, 5 detik, atau
    sepanjang ayat itu untuk menirukan), dan ulang rentang ayat (1/3/5× atau terus-menerus). Dari menu ayat
    "Ulang ayat ini (menghafal)" panel langsung terisi ayat itu.
  - **Kecepatan** 0,75× / 1× / 1,25× / 1,5×.
  - **Simpan offline per surah** (panel murottal): disimpan di cache `alquranku-audio`, daftar di
    `localStorage['alquranku:audio']`; bisa dihapus per surah atau semua. Surah yang tersimpan diputar dari
    perangkat tanpa internet.
- **Tahfidz** (Belajar → Tahfidz, `#/belajar/tahfidz`; sesi menghafal `#/tahfidz/<bagian>` layar penuh):
  - **Bagian hafalan** dipilih tiap kali: satu **halaman mushaf** (`h582`, tampil seperti mushaf 15 baris) atau
    **surah & rentang ayat** (`s78.1-16`, ayat bersambung dengan ukuran teks Arab dari Pengaturan). Teks
    mengikuti riwayat di Pengaturan; tanda tajwid, tanda waqaf, dan catatan tepi tidak ditampilkan.
  - **Menyembunyikan teks bertahap** (pilihan diingat): *Tingkat* — Semua · Huruf awal (huruf pertama tiap kata,
    tetap di tempatnya) · Awal ayat (hanya kata pertama tiap ayat) · Tertutup; atau *Persen acak* 0–100%
    (geser; kata yang tersembunyi bertambah, tidak berganti). Kata tersembunyi bisa **diketuk untuk diintip**
    2,5 detik.
  - **Rekam suara** saat teks tersembunyi (bila semua kata masih tampil, otomatis ditutup), lalu **putar ulang
    sambil ayat ditampilkan** untuk mencocokkan hafalan: ketuk kata yang salah/terlewat untuk menandainya (merah);
    kata yang tadi diintip bergaris hijau. Izin mikrofon diminta peramban sekali; mikrofon dilepas saat keluar dari
    sesi. Murottal yang sedang berbunyi dijeda. Layar dijaga tetap menyala selama merekam (bila didukung).
    Rekaman terakhir tiap bagian disimpan di perangkat ini saja (IndexedDB), bisa diputar lagi dari sesi berikutnya.
  - **Penilaian sendiri** sesudah mencocokkan (atau langsung lewat tombol "Nilai"): *Lancar* / *Ada salah* /
    *Belum hafal*. Kata yang ditandai salah disimpan dan bergaris merah titik-titik saat teks tampil di sesi
    berikutnya.
  - **Jadwal murajaah interval bertahap**: Lancar menaikkan tingkat (1 → 5) dan murajaah berikutnya 1, 3, 7, 14,
    30 hari lagi (murajaah sebelum jadwal tidak menaikkan tingkat); Ada salah: turun satu tingkat, ulang besok;
    Belum hafal: kembali ke "sedang dihafal", lanjut besok. Daftar "Murajaah hari ini" (termasuk yang terlambat),
    "Sedang dihafal", dan "Semua hafalan" (bisa dihapus beserta rekamannya).
  - **Target**: cakupan (juz, surah, atau seluruh Al-Qur'an), urutan surah (dari awal, atau dari surah terakhir —
    mis. juz 30 mulai An-Nas; ayat di dalam surah tetap urut), jatah hafalan baru per hari dalam baris, ayat, atau
    halaman, dan hari libur. Ditampilkan: kemajuan (ayat yang sudah hafal), sisa, saran hafalan baru hari ini
    (sisa jatah hari ini; satuan halaman → halaman berikutnya), dan perkiraan tanggal selesai. Baris dihitung
    dari tata letak mushaf (baris yang dipakai bersama dibagi menurut jumlah kata); untuk satuan halaman baris
    nama surah & basmalah ikut dihitung, sehingga seluruh mushaf ≈ 604 halaman.
  - Kartu pengingat di Beranda (murajaah hari ini / sedang dihafal), dan jumlah murajaah di ubin Tahfidz.
  - Bagian yang sudah hafal ikut menjadi sumber soal "Yang sudah dihafal" di permainan & kuis.
  - Data: `tahfidz = { items: { "h582" | "s78.1-16": {add, st, lv, due, n, last, done, err} }, target, pref }`
    (tanggal berupa nomor hari).
- **Permainan & kuis** (menu Belajar, `#/main/<nama>`; layar penuh, kembali ke Belajar):
  - Sebelum mulai, lembar pilihan: **sumber soal** (juz atau surah tertentu; seluruh Al-Qur'an; atau yang sudah
    dihafal — bagian Tahfidz yang lancar & halaman yang pernah dites di Tes hafalan) dan **jumlah soal** 10/20/30. Pilihan terakhir diingat
    (`settings.gm = {src, n, dir}`); tombol pengaturan di bilah atas membukanya lagi.
  - **Sambung ayat**: satu ayat tampil (ayat panjang: 20 kata terakhir), pilih awal ayat sesudahnya (5 kata).
    Pengecoh dari surah yang sama dulu.
  - **Susun ayat**: kata-kata satu ayat diacak (ayat 3–12 kata; ayat panjang: 10 kata pertama); ketuk satu per
    satu sesuai urutan. Ketukan salah bergetar dan dihitung; "Bantuan" memasang kata berikutnya. Benar bila
    tanpa salah dan tanpa bantuan. Kata kembar dalam satu ayat boleh dipilih yang mana saja.
  - **Tebak kata**: satu kata dalam ayat dikosongkan, pilih dari 4 kata. Pengecoh: kata dari surah itu yang
    panjangnya mirip dan tidak tampil di ayat soal; tidak pernah tampil kembar (cara yang sama dengan Tes hafalan).
  - **Tebak ayat**: dua arah (atau campur) — ayat → pilih artinya, atau arti → pilih ayatnya (nomor ayat baru
    tampil sesudah menjawab). Terjemahan Kemenag RI (equran.id); perlu internet atau surah yang sudah disimpan
    offline.
  - **Tajwid kilat**: 60 detik, tebak hukum tajwid huruf yang ditandai sebanyak-banyaknya dari ayat acak
    sumber soal (materi bisa dipilih, sama dengan Tes tajwid). Riwayat Hafs saja; Syu'bah menyusul.
  - **Kuis**: seputar surah di sumber soal — jumlah ayat (hitungan Kufi), urutan dalam mushaf, nama surah
    ke-N, Makkiyah/Madaniyah (data yang sama dengan daftar surah), juz awal, arti nama, dan nama Arab → Latin.
  - **Tebak surah**: satu ayat tampil, pilih surahnya (perlu sumber berisi beberapa surah).
  - Teks ayat mengikuti riwayat di Pengaturan (Hafs atau Syu'bah, teks KFGQPC). Ayat yang teksnya muncul
    lebih dari sekali dalam Al-Qur'an tidak dijadikan soal sambung/tebak, supaya jawabannya hanya satu.
  - Tombol 1–4 di keyboard untuk memilih, Enter = lanjut. Di akhir: nilai, rekor, dan "yang perlu diulang".
  - Skor per permainan & sumber: `game["nama|sumber"] = {b (terbaik), l (terakhir), n (berapa kali), t}`;
    nilai dalam persen, Tajwid kilat dalam jumlah benar. Ikut cadangan (impor: nilai terbaik diambil).
- **Jadwal shalat & kalender Islam** (kartu di Beranda, atau Lainnya → `#/waktu`). Semua dihitung di perangkat
  (`falak.js`), tanpa internet. Lokasi hanya disimpan di perangkat (`settings.lokasi`).
  - **Beranda (v59)**, berurutan ke bawah:
    1. Kartu hijau: lokasi (ketuk untuk ganti), jam berdetik, tanggal Masehi & Hijriah, shalat berikutnya
       dengan hitung mundur. Tanggal Hijriah berganti saat Maghrib.
    2. **Jadwal hari ini**: Subuh, Dzuhur, Ashar, Maghrib, Isya tersusun ke bawah (ikon, nama Latin & Arab,
       jam); Imsak ikut di bulan Ramadhan. Waktu sekarang diberi latar, waktu berikutnya bertanda.
    3. **Waktu lainnya**: Terbit, Dhuha, Tengah malam, Sepertiga malam terakhir. Tengah malam & sepertiga
       malam terakhir dihitung dari Maghrib sampai Subuh berikutnya (sebelum Subuh: malam yang sedang berjalan).
    4. **Kalender** bulanan (mulai Senin) dengan pilihan **Masehi / Hijriah** (v60, tersimpan di
       `settings.hcKal`). Masehi: tanggal Masehi besar + Hijriah kecil. Hijriah: satu bulan Hijriah,
       tanggal Hijriah besar + Masehi kecil. Saat berganti jenis, tanggal terpilih tetap. Hari ini
       berlatar hijau, titik tanda puasa sunnah / Ramadhan / hari raya / dilarang puasa (sama dengan
       kalender Hijriah). Ketuk tanggal → rincian (tanggal Hijriah, tanda puasa, jadwal shalat hari itu).
       Tautan ke kalender Hijriah lengkap & koreksi tanggal (`#/waktu`).
    5. **Hari penting mendatang**: Awal Ramadhan, Idul Fitri, Puasa Arafah, Idul Adha, Tahun Baru Hijriah,
       Puasa Asyura, dengan hitung hari; ketuk untuk membuka tanggalnya di kalender.
  - **Lokasi**: tombol "Pakai lokasi saya (GPS)", atau pilih dari daftar kabupaten/kota (`kota.js`).
  - **Metode** (Pengaturan atau halaman jadwal):
    - Kemenag RI (bawaan): Subuh 20°, Isya 18°, ihtiyath 2 menit;
    - Subuh 18°;
    - Umm al-Qura: Subuh 18,5°, Isya 90 menit sesudah Maghrib (120 menit di bulan Ramadhan).
    - Ashar memakai bayangan 1× tinggi benda.
  - **Halaman jadwal**: jam, hitung mundur, Imsak (hanya di bulan Ramadhan), Subuh, Terbit, Dhuha, Dzuhur,
    Ashar, Maghrib, Isya, dan tabel jadwal sebulan.
  - **Kalender Hijriah** per bulan:
    - puasa sunnah: Senin & Kamis, ayyamul bidh 13–15, Arafah, Tasu'a & Asyura, enam hari Syawal;
    - Puasa Ramadhan, Idul Fitri, Idul Adha, dan hari tasyriq (dilarang puasa);
    - tanda bulan haram dan catatan bulan yang ada tuntunannya.
    - Perayaan yang tidak ada tuntunannya tidak dicantumkan.
  - **Awal bulan**: kriteria MABIMS saat matahari terbenam (tinggi hilal ≥ 3°, elongasi ≥ 6,4°), diperiksa
    di 12 titik ujung barat & selatan Indonesia. Bila hasil rukyat/sidang isbat berbeda, awal tiap bulan bisa
    digeser −1/+1 hari (`settings.hjAdj`).
- **Rekap membaca** (kartu di Beranda, atau Lainnya → `#/rekap`). Disimpan hanya di perangkat (`state.rekap`).
  - Waktu dicatat per hari dan per jenis:
    - membaca: halaman mushaf atau tampilan per ayat;
    - mendengar: murottal yang sedang berbunyi;
    - tahfidz, tes & permainan: menghafal di Tahfidz, tes hafalan, tes tajwid, permainan & kuis.
  - Membaca & tes dihitung selama halamannya tampil dan layar disentuh dalam 5 menit terakhir.
    Saat murottal berbunyi, waktunya masuk ke "mendengar".
  - Halaman terhitung dibaca setelah tampil 20 detik (sekali per hari). Di tampilan per ayat dipakai
    halaman ayat teratas.
  - Rekap pekanan (mulai Ahad), bulanan, dan tahunan, dengan kalender Hijriah atau Masehi: grafik batang
    bertumpuk per jenis, rincian per hari/bulan, dan tabel.
  - Target harian (bawaan 15 menit, bisa diganti atau dimatikan), hari beruntun (≥ 1 menit per hari), dan
    jumlah halaman dibaca.
  - Kemajuan khatam: peta 604 halaman per juz. Bila semua halaman sudah terbaca, khatam tercatat dan
    putaran baru dimulai; putaran juga bisa dimulai ulang sendiri.
- Ukuran huruf, pilihan huruf Arab, tema terang/gelap
- **Peta masjid baru (v73)**: peta vektor MapLibre GL JS 5.24.1 (`maplibre-gl.js/.css`, lisensi BSD-3 di
  `maplibre-LICENSE.txt`, dimuat saat peta tampil) dengan gaya OpenFreeMap (gratis, tanpa kunci; gelap/terang).
  Saat kompas menyala peta ikut berputar (`mjFollow`, pengaturan `mjPutar`; tombol panah utara). Garis kiblat =
  lintasan lingkaran besar ke Ka'bah. Data masjid: Overpass di ovp.dresel.systems/api-as (Asia) + overpass.private.coffee
  (bersamaan), maps.vk.com bila keduanya belum menjawab dalam 3 detik; CSV ringkas; overpass-api.de tidak dipakai karena
  aturannya. Photon hanya cadangan terakhir dengan saringan nama.
  Tombol "Cari masjid di Google Maps".
- **Mode pengembang (v74)**: fitur yang masih uji coba disembunyikan dari pengguna biasa dan hanya terbuka di
  perangkat yang sudah memasukkan PIN pengembang (yang disimpan di kode hanya sidik SHA-256-nya). Ini sekadar
  penyembunyi, bukan pengaman, karena situsnya statis dan kodenya terbuka. Isi uji coba saat ini: materi
  makhraj huruf bergambar (`makhraj.js`), menunggu pemeriksaan guru dan rekaman suara.
  v75: gerak bibir diperbaiki. ب م rapat (aliran udara tertahan), و dimonyongkan (aliran keluar lewat celah),
  ف bibir bawah naik ke ujung gigi seri atas; penanda makhraj bibir berupa lingkaran putus-putus supaya bibir
  tetap terlihat, dan gambar kecil "Tampak depan" (mulut) untuk ف dan ب م و.
- **Tanda waqaf & ibtida' di halaman mushaf lebih kecil (v81)**: bulatan ±.27 ukuran huruf ayat (min. 6 px; ±6 px
  di HP, ±7 px di layar lebar; angka .19em) tanpa lingkar warna kertas di sekelilingnya (dulu 11 px + lingkar 1,5 px
  yang menutupi huruf/harakat), sedikit di atas baris (.05em) & digeser .1em ke celah antarkata. Ukuran & letak
  dipilih dengan mengukur tinta huruf/harakat di halaman 1–3 (HP, tablet, layar lebar, KFGQPC): tak ada tanda yang saling
  berdempetan, dan hanya 1 dari 64 tanda (tablet, 2:11) yang berjarak kurang dari 1 px dari tinta huruf.
- **Data waqaf & ibtida' panduan diperluas (v82)**: dari 13 ayat (1:7, 2:3–2:19) menjadi 688 ayat / 1.018 pasangan:
  Al-Baqarah 20–284, Ali 'Imran 3–86, dan Al-Ahzab 33 sampai Al-Bayyinah (juz 22–30). Disalin dari tabel panduan,
  lalu setiap kata dicocokkan ke teks ayat (`waqaf-panduan.json`, versi data 2). Pasangan yang katanya muncul lebih
  dari sekali di ayat yang sama dan belum jelas mana yang dimaksud belum dimasukkan (menunggu jawaban). Bila sebuah kata
  pasangan tidak ada di teks yang tampil (bacaan Syu'bah berbeda, mis. 34:40 dan 46:16), pasangan itu tidak ditampilkan.
  Tanda panduan kini bulat berisi warna penuh (oranye waqaf, hijau ibtida'; angka putih, di mode gelap angka gelap),
  tanda pribadi berupa kotak membulat. Tampilan per ayat tidak berubah (label bertulisan di atas kata).
- **Doa Haji & Umrah (v87, uji coba)**: kumpulan keempat di menu Doa & Dzikir, 14 bacaan (`doa/doa-haji-umrah.json`). Beranda hanya menampilkan Dzikir Pagi, Dzikir Petang & Semua doa; kumpulan lain ada di Semua doa. Kata Arab di tengah kalimat penjelasan tidak lagi terpotong ke baris sendiri. Arti Talbiyah tertukar di sumbernya (sama dengan niat umrah): ditandai catatan, menunggu diperiksa.
- **Dzikir & Doa Shalat (v88, uji coba)**: kumpulan kelima di menu Doa & Dzikir, 16 bacaan dari takbiratul ihram sampai istikharah (`doa/dzikir-doa-shalat.json`). Bacaan yang punya beberapa versi (mis. 12 doa iftitah) tampil per nomor dengan teks Arab, latin & artinya masing-masing (kolom `v`). Doa istikharah disatukan menjadi dua bagian yang bersambung. Teks yang tampak salah ketik di sumbernya diberi catatan, tidak diubah.
- **Bacaan Ruqyah (v89, uji coba)**: kumpulan keenam di menu Doa & Dzikir, 9 bacaan (`doa/bacaan-ruqyah.json`). Surah & potongan ayat tampil terpisah dengan namanya, daftar menampilkan keterangan singkat (kolom `j`), dan bacaan surah Al-Baqarah punya tombol untuk membukanya.
- **Doa Karena Sebab (v90, uji coba)**: kumpulan ketujuh di menu Doa & Dzikir, 32 bacaan (`doa/doa-karena-sebab.json`): jenazah, hutang, pengantin & kelahiran, musibah, bertemu musuh, hari raya. Nama doa jadi judul, kelompoknya jadi label (kolom `g`).
- **Doa Pilihan (v91, uji coba)**: kumpulan kedelapan di menu Doa & Dzikir, 55 bacaan (`doa/doa-pilihan.json`): ampunan, akhlak, keluarga, doa para nabi, dan doa berlindung. Doa berganda tampil terpisah per nomor.
- **Dzikir Setiap Saat (v92, uji coba)**: kumpulan kesembilan di menu Doa & Dzikir, 7 bacaan (`doa/dzikir-setiap-saat.json`): tahlil, takbir, tahmid, tasbih, hauqalah, istighfar, dan shalawat, masing-masing dengan beberapa lafal.
- **Dzikir Setelah Shalat (v93, uji coba)**: kumpulan kesepuluh di menu Doa & Dzikir, 12 bacaan (`doa/dzikir-setelah-shalat.json`): dzikir setelah shalat fardhu, witir, dan dhuha, serta penjelasan untuk shalat sunnah lainnya.
- **Ketika Dalam Perjalanan (v94, uji coba)**: kumpulan kesebelas di menu Doa & Dzikir, 6 bacaan (`doa/ketika-dalam-perjalanan.json`): naik kendaraan, pulang, masuk pasar, menjelang subuh, dan doa untuk/dari musafir.
- **Musibah dan Kesempitan (v95, uji coba)**: kumpulan kedua belas di menu Doa & Dzikir, 8 bacaan (`doa/musibah-dan-kesempitan.json`): saat kesulitan, sedih, ditimpa musibah, sempit rizki, dan hutang.
- **Doa Kegiatan Sehari-hari (v86, uji coba)**: kumpulan ketiga di menu Doa & Dzikir, 22 bacaan (bangun tidur, kamar mandi, sebelum tidur, wudhu, dll.). Data di `doa/doa-kegiatan.json`.
- **Dzikir Petang (v85, uji coba)**: kumpulan kedua di menu Doa & Dzikir, 17 bacaan dengan cara pindah yang sama. Data di `doa/dzikir-petang.json`.
- **Doa & Dzikir (v84, uji coba)**: menu baru di Beranda, dimulai dengan Dzikir Pagi (19 bacaan: teks Arab, latin, arti, penjelasan & referensi hadits, disalin dari Bekal Islam). Bacaan berpindah dengan Sebelumnya/Berikutnya, geser kiri/kanan, atau tombol panah; ketuk nomor "n / 19" untuk daftar. Masih terkunci mode pengembang. Data di `doa/dzikir-pagi.json`.
- **Data waqaf & ibtida' panduan lengkap 30 juz (v83)**: ditambah Ali 'Imran 87 sampai Al-Ahzab 32 (juz 4–22), jadi
  2.010 ayat / 2.780 pasangan (`waqaf-panduan.json`, versi data 3). Cara yang sama: disalin dari tabel panduan, setiap
  kata dicocokkan ke teks ayat, dan pasangan yang katanya muncul lebih dari sekali tanpa kepastian mana yang dimaksud
  belum dimasukkan (menunggu jawaban). Perbaikan: 4 pasangan v82 (2:76, 2:113, 3:72, 48:17) sebelumnya tercatat di
  ayat sebelumnya sehingga tidak tampil; kini di ayat yang benar.
- **Sorotan ayat (v79; v80: mode gelap diterangkan)**: cahaya (glow) di tepi huruf untuk ayat murottal, ayat tujuan lompatan dan ayat yang
  menunya terbuka diganti mode sorotan: ayat itu tampil jelas seperti biasa, ayat lain (juga kepala surah &
  basmalah) diredupkan (`--spot-dim: .65`, transisi .35 dtk). Urutan: menu ayat > tujuan (3,6 dtk) > murottal.
  Kata beda riwayat & keterangan cara baca di halaman mushaf tidak ikut diredupkan. Tampilan per ayat: kartu
  lain diredupkan, kartu murottal bergaris hijau tipis tanpa cahaya. Mode gelap: huruf ayat yang disorot putih penuh
  (biasanya `#e6ecea`) + `-webkit-text-stroke: .018em currentColor` (sedikit lebih tebal, warna tajwid tetap). `spotUpdate()` di app.js memasang `.spot`
  & `body.ay-spot`; `route()` menghapusnya sebelum tampilan baru.
- **Huruf halaman Mushaf Madinah memanjang (v78)**: pilihan huruf halaman mushaf baru dan menjadi bawaan
  ("Mushaf Madinah memanjang"): huruf halaman resmi **KFGQPC QCF V2** (Mujamma' Malik Fahd, cetakan 1421 H),
  satu file huruf per halaman (`qpc/p1.woff2` … `qpc/p604.woff2`, ±95 MB, dari CDN huruf quran.com). Setiap kata
  satu glif yang sudah memanjang (kasyidah) sesuai baris cetaknya, jadi baris penuh tanpa celah spasi.
  - Data `qpc-hafs.json` (disusun dari api.quran.com `code_v2` & `line_number`): `s[surah][ayat]` = kode glif per
    token teks KFGQPC Hafs aplikasi (kata & ۞; kosong = sudah tergabung di glif sebelumnya), kode terakhir =
    penanda akhir ayat; `p` = tata letak 15 baris cetakan 1421 H (format pages-hafs.json; unsur ke-5 baris:
    0 = penanda akhir ayat di baris berikutnya, 1 = baris hanya berisi penanda akhir); `c` = baris rata tengah.
    Halaman setiap kata sama dengan tata letak aplikasi (1441 H); 379 halaman berbeda susunan barisnya
    (mis. kepala An-Nisa' di baris 15 hal. 76). ۞ di data V2 menempel di kata sesudahnya ("۞ إِنَّ" satu
    entri dengan dua glif) dan 5 ayat berbeda pemisahan katanya (2:181, 13:37, 15:7, 27:20, 36:22) →
    dicocokkan lewat panjang kerangka huruf. Lebar baris: median 15,57 em, persentil ke-99 15,83 em; baris
    rata tengah sama dengan daftar 1441 H.
  - Hanya Hafs; Syu'bah tetap huruf KFGQPC Shouba. **Diutamakan di atas warna tajwid** (keputusan pengguna):
    warna tajwid aplikasi per huruf, sedangkan di sini satu kata satu glif, jadi halaman berhuruf ini tampil
    tanpa warna tajwid walau tajwid menyala. Warna tajwid tetap ada di tampilan per ayat, "Tajwid ayat ini",
    dan bila huruf KFGQPC/DigitalKhatt dipilih. Versi berwarna QCF V4 tidak dipakai: hanya COLRv1 (belum tentu
    tampil di semua perangkat) dan skema warnanya berbeda dengan keterangan tajwid aplikasi.
  - Huruf tiap halaman dimuat sebagai FontFace (maks. 12 di memori) + halaman tetangga dimuat lebih dulu;
    service worker menyimpannya di cache tetap `alquranku-qpc-v1` (cache-first). Pengaturan → Simpan offline
    punya tombol "Simpan huruf Mushaf Madinah 604 halaman". Bila huruf halaman belum tersimpan & offline,
    halaman memakai huruf KFGQPC (pemberitahuan sekali).
  - Pengguna lama yang memakai bawaan lama (KFGQPC) dipindah sekali ke huruf ini (`mfQpc`); pilihan
    DigitalKhatt tetap.
- **Penanda waktu shalat berlangsung (v77)**: di jadwal Beranda & halaman Jadwal, label "sekarang" diganti
  "berlangsung" dan di bawah jam mulainya tertulis "sampai HH:MM" (jam waktu berikutnya masuk: Subuh sampai
  terbit, Maghrib sampai Isya, Isya sampai Subuh). 15 menit terakhir: "tinggal N menit" / "segera berakhir"
  berwarna peringatan. Laporan user: "sekarang 18:13" terbaca seolah jam saat ini. Di HP ≤ 420 px label
  pindah ke bawah nama agar nama tidak terpotong. Batas waktu tidak diubah (mengikuti definisi jadwal).
- **Setor hafalan, deteksi salah (v76, uji coba di mode pengembang)**: di sesi Tahfidz ada tombol "Setor hafalan ·
  deteksi salah". Semua kata disembunyikan (kotak abu-abu); pengenal suara bawaan peramban (Web Speech API,
  `ar-SA`) mendengarkan, dan tiap kata yang terdengar dicocokkan dengan kata berikutnya (`setor.js`). Pencocokan
  tanpa harakat & alif/hamzah, dengan selisih berbobot: beda ejaan rasm (و/ي, ة/ت, ص/س) ringan, huruf lain
  berat, sehingga ينزلون ≠ ينزفون. Kata berbeda = merah, terlewat (dicari sampai 3 kata ke depan) = merah garis
  titik, dibaca ulang dengan benar = "dibetulkan" (jingga). Kata sangat pendek & huruf muqatta'ah yang tak
  tertangkap tidak dihitung salah; ta'awudz/basmalah di awal diabaikan. Ketuk kata bertanda → kartu rincian
  (kata benar, yang terdengar, dengar ayat; pengenal dijeda). Selesai → tanda salah masuk tahap Nilai Tahfidz.
  Batasan: harakat, panjang-pendek, dan tajwid tidak dinilai; hanya riwayat Hafs; di Chrome suara diproses
  server Google, di Safari oleh Apple; tidak ada rekaman yang disimpan. Belum diuji di HP asli.
- **Penyaring kompas (v72)**: laporan user: di HP Android arah kompas kadang benar lalu melompat saat HP digeser sedikit.
  Kini median 5 bacaan terakhir + penghalus berbasis waktu (τ 0,3 dtk; 0,12 dtk untuk putaran > 30°), dan bila
  `deviceorientationabsolute` ada, aliran `deviceorientation` diabaikan. Rincian sensor menampilkan jumlah bacaan per jenis,
  goyangan 1 detik, jumlah lompatan > 30°, perubahan sudut layar, dan tombol Salin.
- **v71**: Rincian sensor di Android hanya menyimpan kejadian yang memberi arah (`deviceorientationabsolute`); catatan
  kartu kiblat menyebut perangkat lain di dekatnya dan kalibrasi ulang angka 8.
- **Rincian sensor kompas (v70)**: tombol kecil di kartu kiblat menampilkan angka mentah (`qbDxText`: sudut layar,
  bacaan sensor, koreksi) untuk mencari penyebab kompas salah arah di perangkat tertentu (laporan: iPad bersarung
  magnet). `scrAngle` kini punya cadangan (`scrFeed`) bila perangkat tidak memberi tahu sudut layarnya.
- **Koreksi utara magnet (v69)**: `wmmField` menghitung deklinasi magnet dari World Magnetic Model 2025
  (koefisien resmi NOAA `WMM.COF`, tertanam di `WMM_COF`; cocok dengan 100 nilai uji NOAA). Kompas HP menunjuk
  utara magnet, jadi arah sejati = arah sensor + deklinasi (`qbDecl`). Kartu kiblat juga menampilkan angka untuk
  kompas biasa. Model berlaku sampai 2030.0; sesudah itu ganti koefisiennya (WMM2030).
- **Kompas & peta masjid (v68)**: arah kompas dihaluskan (`qbH`), peringatan saat HP terlalu tegak atau sensor
  kurang tepat, sudut layar dari `scrAngle()` (window.orientation didahulukan). Peta: garis kiblat dari lokasi
  pengguna (`.mj-qb`), cubit dua jari (`mjBind`, pratinjau skala CSS lalu `mjZoomAt`), roda/trackpad, ketuk dua
  kali. Pencarian: 6 sebutan di Photon (paling banyak 2 permintaan sekaligus — layanan itu menahan permintaan
  beruntun), kotak penuh (50 hasil) dibelah empat sekali (`mjPhoton`), Overpass sebagai pelengkap (`mjOver`,
  sering menolak), hasil tampil bertahap, dan area yang baru tampak setelah peta digeser/diperbesar ikut dicari
  (`mjNeed`; `m.done` mencatat kotak, perbesaran, dan apakah hasilnya terpotong).
- **Putar otomatis (v66)**: sakelar di Tampilan & huruf (mati secara bawaan, `rotAuto`). Bila menyala, aplikasi
  selalu berjalan di dalam bingkai putar (`ROT_AUTO`, mulai 0°) dan sensor gerak (`deviceorientation`, `ra*`)
  memutar bingkai 0/90/270 dengan CSS tanpa memuat ulang — walau kunci putar perangkat menyala. Bila perangkat
  memutar layarnya sendiri, aplikasi tidak ikut memutar. iPhone/iPad: izin sensor diminta saat sakelar
  dinyalakan, dan lagi pada ketukan pertama setelah aplikasi dibuka. Tombol Putar di dalam bingkai juga tidak
  lagi memuat ulang (sudut dikabarkan lewat pesan `aqRot: 'ang'`, lihat `rotSync`).
  v67: layar yang dikunci perangkat dalam posisi mendatar ikut dihitung (`raApply`: posisi − sudut layar);
  sakelar baru menyala setelah sensor terbukti mengirim data (`probe`); sudut awal dibaca dari URL bingkai.
- **Ayat hari ini (v65)**: kartu di beranda (di bawah jadwal shalat) menampilkan satu ayat pilihan tiap hari —
  teks Arab dari data mushaf aplikasi (mengikuti riwayat), terjemahan dari equran.id. Daftarnya (`AH_LIST`,
  86 ayat) hanya memuat ayat yang terjemahannya utuh bila dibaca sendirian. Tombol acak = ayat lain.
  Hadits belum ada: menunggu daftar (teks + sumber) dari pengguna; jangan ditulis dari ingatan.
- **Menulis (v65)**: Belajar → Menulis. Huruf hijaiyah (tunggal/di awal/di tengah/di akhir) serta kata &
  potongan ayat (1–3 kata) ditulis dengan jari/stylus di kanvas (`tl*`). Jiplak menyala = contoh samar di
  bawah tulisan; mati = contoh kecil di pojok. Petunjuk urutan goresan belum ada: menunggu contoh dari
  pengguna.
- **Cari di terjemahan (v64)**: kotak cari di daftar surah juga mencari kata (≥ 3 huruf) di terjemahan
  semua ayat dan bacaan Latinnya; hasil tampil di bawah daftar surah dengan cuplikan dan kata yang cocok
  ditandai. Urutan: frasa utuh, lalu ayat yang memuat semua kata, lalu yang cocok di bacaan Latin. Indeks
  dibuat di memori dari data 114 surah (`tsEnsure`); bila belum semuanya tersimpan, pengguna diminta
  mengunduhnya sekali (*Unduh & cari*). Kata cari dan posisi gulir dipulihkan saat kembali dari ayat.
- **Arah kiblat (v63)** di beranda: sudut kiblat dihitung dari lokasi (busur lingkaran besar ke Ka'bah,
  dari utara sejati). Tombol *Aktifkan kompas* membuat mawar kompas mengikuti arah HP (iPhone/iPad:
  `webkitCompassHeading`, perlu izin; Android: `deviceorientationabsolute`); sudut layar dan putaran tombol
  Putar ikut diperhitungkan (`qbScreenAngle`). Tanpa sensor, angka derajat tetap tampil.
- **Masjid terdekat (v63)** di beranda: sesudah pengguna menekan *Tampilkan peta* (`settings.mjOn`), kotak
  wilayah di sekitar lokasi (dibulatkan ke kisi 0,01°, radius 1,5 km lalu 5 km bila hasilnya kurang dari 5)
  dikirim ke Photon (`photon.komoot.io`, pencarian di atas data OpenStreetMap) untuk tempat ibadah yang
  namanya memuat masjid/mushola; bila Photon tidak menjawab, dicoba Overpass API. Server Overpass umum
  sering menolak/lambat, karena itu bukan sumber utama. Peta ubin OpenStreetMap digambar sendiri tanpa
  pustaka (`mjDrawMap`). Hasil disimpan di `sessionStorage` saja. Tautan *Rute* membuka Google Maps.
- **Dropdown rancangan sendiri (v61)**: semua `<select>` (pengaturan, qari, metode jadwal, target rekap,
  pilih surah/juz di hafalan, tes tajwid, permainan & tahfidz) tampil sebagai tombol bergaya aplikasi
  dengan daftar pilihan milik sendiri — bukan daftar bawaan sistem, yang juga tidak ikut berputar saat
  tampilan diputar. `<select>` asli tetap ada di DOM (tersembunyi) sehingga nilai & peristiwa `change`
  bekerja seperti biasa (`selEnhance`/`selOpen` di `app.js`). Papan ketik: panah, Home/End, ketik huruf
  untuk melompat, Esc menutup.
- **Tampilan (v50)**: modern minimalis — latar putih gading, kartu bersudut bulat dengan bayangan halus,
  aksen hijau `#00a896` (teks & tombol memakai hijau sedikit lebih tua `#008577` agar tetap terbaca; mode
  gelap `#2cc5ae`), lis (garis tepi) dan ornamen cokelat muda (v60: `#bd9a74`; mode gelap `#a88c6c`): bintang delapan
  pada nomor surah/juz dan label kelompok, garis cokelat tipis di bawah bilah atas, tanda akhir ayat,
  bingkai nama surah, dan tanda rub' di halaman mushaf. Ikon aplikasi ikut hijau dengan bintang cokelat
  muda. Warna diatur lewat variabel CSS di awal `style.css` (`--brand`, `--accent`, `--gold` = cokelat
  ornamen) dan lapisan "Desain v50" di akhir berkas.
  - **Cokelat hanya ornamen (v60)**: cokelat tidak lagi dipakai untuk teks, tombol aktif, sorotan kata,
    lencana, atau tanggal hari ini — semuanya memakai hijau (`--accent`) atau abu-abu (`--muted`).
    Tanda akhir ayat memakai `--ayah-mark` (cokelat sedikit lebih tua, `#a67c52`) supaya angkanya tetap
    terbaca. Tanda Ramadhan di kalender memakai ungu (`--ws-wajib`).
- **Pilihan huruf (v51)** di Pengaturan → Tampilan:
  - **Huruf halaman mushaf:** *KFGQPC* (bawaan; Hafs = KFGQPC Hafs, Syu'bah = KFGQPC Shouba) atau
    *DigitalKhatt New Madina* (Hafs sejak v51, Syu'bah sejak v52). DigitalKhatt memakai teksnya sendiri
    (`dk-hafs.json`, `dk-syubah.json`), satu satuan per kata teks KFGQPC riwayat itu, jadi tata letak 15 baris, tanda merah beda riwayat, waqaf & ibtida',
    keterangan cara baca, dan hafalan/Tahfidz tetap memakai indeks kata yang sama. Warna tajwid dihitung
    pada teks KFGQPC lalu dipindah ke kata DigitalKhatt per huruf dasar (`tjMapDK`): 77.429 dari 77.430
    kata cocok; hanya فَٱدَّٰرَٰءۡتُمۡ (2:72) tampil tanpa warna karena hamzahnya ditulis berbeda. Lebar
    baris penuh DigitalKhatt 19 em (2,5% lebih lebar dari KFGQPC). Lembar-lembar (tajwid ayat, beda bacaan,
    kata) tetap menampilkan teks KFGQPC.
  - **DigitalKhatt untuk Syu'bah (v52)** (`dk-syubah.json`): DigitalKhatt hanya menerbitkan teks Hafs, jadi
    kata Syu'bah yang sama persis dengan kata Hafs (76.889 dari 77.431) memakai bentuk DigitalKhatt-nya dari
    `dk-hafs.json`; 2:72 memakai bentuk Hafs (beda ejaan digital saja); 539 kata khas Syu'bah diubah dengan
    aturan pengodean KFGQPC → DigitalKhatt (sukun, hamzah dengan kursinya, tanwin berurutan, saktah, tatwil
    hiasan, titik imalah ٜ) yang menghasilkan ulang 21.119 dari 21.122 kata Hafs (3 sisanya ejaan khusus yang
    sudah tertangani kamus). Isymam ۬ pada د (لَّد۬نِهِۦ 18:2, لَّد۬نِي 18:76) tidak tergambar benar di
    DigitalKhatt (titiknya jatuh ke dalam huruf), jadi dua kata itu tetap tampil dengan huruf KFGQPC Shouba
    (satuan kosong di data). Warna tajwid: 77.431 dari 77.431 kata Syu'bah berhasil dipindah. Lebar baris
    sama dengan Hafs DigitalKhatt (19 em).
  - **Huruf Arab per ayat (Hafs tanpa tanda beda):** Amiri Quran, Scheherazade New, atau *KFGQPC Hafs*.
    Pilihan KFGQPC sekaligus memakai teks Hafs Mushaf Madinah KFGQPC (bukan teks equran.id), karena teks
    equran.id kehilangan tanda mad ۤ (mis. أُولَٰٓئِكَ, سَوَآءٌ) bila memakai huruf KFGQPC; warna tajwid
    ikut tampil.
- Simpan semua surah ke perangkat untuk dibaca offline
- Ekspor/impor cadangan penanda, catatan ayat, tanda waqaf/ibtida', nilai tes, skor permainan, Tahfidz (daftar
  hafalan, jadwal murajaah, target), dan rekap membaca (JSON). Rekaman suara tidak ikut cadangan.
  Saat impor, rekap per hari diambil yang lebih besar, jadi impor berulang tidak menggandakan waktu.

## Sumber data
- **Riwayat Hafs:** teks Arab, Latin, dan terjemahan dari [equran.id](https://equran.id) API v2,
  ditampilkan **apa adanya**. Huruf Arab: Amiri Quran / Scheherazade New (Google Fonts).
- **Nama surah di kepala surah halaman mushaf:** *Surah name font v1* dari QUL (Tarteel), disimpan di
  aplikasi sebagai `surah-name-v1.woff2` (diambil dari CDN resmi yang dirujuk dokumentasi QUL). Teks
  `surah001`…`surah114` dan `surah-icon` berubah menjadi kaligrafi nama surah dan `سورة` (ligatur).
  Status lisensi di halaman QUL: **"Not yet confirmed"** (belum dikonfirmasi).
- **Riwayat Syu'bah:** teks resmi *KFGQPC Uthmanic Shouba Data v0.8* (Mujamma' Malik Fahd, 2021),
  diambil dari salinan di [thetruetruth/quran-data-kfgqpc](https://github.com/thetruetruth/quran-data-kfgqpc),
  beserta font `shouba.woff2`. Disimpan di `syubah.json`; teks ayat tidak diubah, hanya angka penanda
  akhir ayat yang dilepas lalu digambar ulang dengan glyph penanda ayat dari font KFGQPC.
  Terjemahan pada mode Syu'bah tetap terjemahan Kemenag (berbasis riwayat Hafs).
- **Tanda perbedaan Syu'bah** (`beda-syubah.json`, 607 tempat di 543 ayat): dihitung otomatis dengan
  membandingkan kata per kata teks resmi *KFGQPC Hafs v0.18* (`hafs.json`, font `hafs.woff2`) dan
  *Shouba v0.8*. Tanda waqaf diabaikan; perbedaan yang hanya spasi dibuang (36:22, 37:17, 41:51), dan
  2:72 dikecualikan karena hanya perubahan ejaan digital di data Hafs v18. Belum ditinjau ahli qira'at.
- **Huruf DigitalKhatt New Madina** (`dk-madina.woff2`, rilis *fonts-v0.1.0* dari
  [DigitalKhatt/typesetting](https://github.com/DigitalKhatt/typesetting), SHA-256 cocok dengan
  `SHA256SUMS.txt` rilisnya). Lisensi **SIL Open Font License 1.1** (`OFL-DigitalKhatt.txt`). Teksnya
  (`dk-hafs.json`) dari `quran_text_madina.ts` di [DigitalKhatt/digitalkhatt-js](https://github.com/DigitalKhatt/digitalkhatt-js)
  (MIT): kata disusun ulang per ayat & dicocokkan dengan kata teks KFGQPC Hafs (6.236 ayat cocok; tanda ۞
  dilepas karena sudah jadi token sendiri; لَّوۡمَا 15:7, مَالِيَ 27:20 & 36:22 yang ditulis terpisah di
  DigitalKhatt digabung jadi satu satuan). Huruf tidak diubah. `dk-syubah.json` disusun dari teks Shouba v0.8
  dengan kamus & aturan di atas (lihat *Pilihan huruf*).

- **Tata letak 15 baris** (`pages-hafs.json`, `pages-syubah.json`): nomor halaman & baris tiap kata
  dari paket [quran-qcf4](https://www.npmjs.com/package/quran-qcf4) (Mushaf Madinah, KFGQPC), lalu
  diverifikasi: halaman serta baris awal/akhir **semua 6.236 ayat** sama dengan kolom
  `page`/`line_start`/`line_end` resmi KFGQPC Hafs v18 dan Shouba v0.8 (kedua riwayat sama tata letaknya).
  Pemisahan kata yang beda antar-sumber (15:7, 27:20, 36:22, 37:17, 41:51) disejajarkan per huruf.
- **Baris rata tengah** (`CENTER_LINES` di `app.js`): diukur dari lebar baris pada font halaman cetak
  KFGQPC di paket quran-qcf4. Dari 8.621 baris ayat, 8.591 baris selebar penuh (95–105% lebar baris).
  Yang jauh lebih pendek (50–89%) hanya 30 baris: 13 baris di halaman 1–2 dan 17 baris di bagian akhir surah:
  hal. 255:2, 528:9, 534:6, 545:6, 586:1, 593:2, 594:5, 600:10, 602:5/11/15, 603:10/15 dan 604:4/9/14/15.
  Semua baris lain dibuat rata kanan-kiri.
- **Tajwid** (`tajwid.js`): diuji per huruf terhadap data tajwid Hafs quran.com (6.236 ayat, 327.261
  huruf yang sejajar): 99,0% sama persis. Selisih terbesar disengaja: huruf pembawa tanwin ikut diwarnai
  (quran.com mulai dari tanda tanwinnya), lam syamsiyah tanpa alif washal (لِلنَّاسِ) dan idgham
  mutamatsilain antarkata (رَبِحَت تِّجَٰرَتُهُمۡ) ditandai abu-abu, mad lazim ءَآلذَّكَرَيۡنِ/ءَآللَّهُ (mad farq)
  ditandai, dan iqlab di ujung ayat diganti qalqalah kubra karena waqaf. Tajwid Syu'bah dihitung dengan
  aturan yang sama dari teks Shouba v0.8; 198 kata yang hasilnya berbeda dengan Hafs dikumpulkan untuk dicek
  guru (berkas lokal, tidak diunggah).
- **Tanda perbedaan Hafs** (`beda-hafs.json`): kebalikan `beda-syubah.json`, untuk mode Syu'bah + Hafs.
- **Audio murottal**: Hafs dari [everyayah.com](https://everyayah.com) (satu berkas per ayat, 128 kbps), Syu'bah
  dari [mp3quran.net](https://mp3quran.net) (satu berkas per surah). Batas ayat Syu'bah Ali al-Hudhaifi dari API
  `ayat_timing` mp3quran (read 305), dicocokkan dengan jeda bacaan di audionya (surah 18, 36, 67) dan lengkap
  untuk 114 surah. Data waktu Hafs dari mp3quran umumnya tidak dipakai karena tidak tepat (ada yang tanpa ayat
  terakhir, label Al-Fatihah bergeser, At-Taubah Al-Minshawi meleset ±8 detik mulai ayat 92); karena itu Hafs
  memakai berkas per ayat. Pengecualian (v54): Bandar Baleela (tidak ada di everyayah) memakai berkas per surah
  mp3quran + data waktu read 217. Data waktunya lengkap & berurutan untuk 114 surah, dan batas ayatnya jatuh di
  jeda bacaan pada audio: 1 (5/6), 36 (77/82), 67 (27/29), 112 (3/3), 114 (5/5), 18 (108/109), 26 (223/226),
  55 (77/77), 9 (126/128, paruh akhir 100% — tidak melenceng). Sebagai pembanding, batas yang sengaja digeser 2,5 detik hanya 5/82 di surah 36.
  Folder everyayah qari baru diperiksa: berkas ayat pertama & terakhir 114 surah ada semua, plus 120 ayat acak
  per qari.
- **Juz & hizb** (`JUZ_START`, `HIZB_START` di `app.js`): 30 juz, 60 hizb (1 juz = 2 hizb). Awal hizb dari
  metadata [Tanzil](https://tanzil.net/docs/quran_metadata) (CC BY 3.0), lalu dicocokkan dengan tanda ۞
  (awal rub'/seperempat hizb) di teks resmi KFGQPC Hafs & Syu'bah: 199 tanda ۞ cocok dengan daftar rub'
  Tanzil (selisih satu ayat hanya di rub' 15:49/15:50, bukan awal hizb); 40 rub' di ayat 1 surah memang
  tanpa ۞ di teks; dan setiap awal juz jatuh tepat di awal hizb ganjil. Dari pemeriksaan ini awal Juz 7
  diperbaiki menjadi Al-Ma'idah 82 (sebelumnya 83). Di tampilan per ayat ada pembatas "Juz N · Hizb M" / "Hizb M".
- **Kepala halaman** (`HEAD_SURAH`, `HEAD_JUZ` di `app.js`): nama surah & juz di bilah atas halaman mushaf
  disamakan dengan kepala halaman Mushaf Madinah cetak, dibaca langsung dari gambar halamannya. Mushaf Madinah
  tidak memakai satu rumus tetap (mis. hal. 235 tetap "Hud" walau Yusuf mulai di situ, sedangkan hal. 502 sudah
  "Al-Ahqaf"), jadi ke-54 halaman yang memuat lebih dari satu surah dicatat satu per satu; halaman lain hanya
  berisi satu surah. Juz berganti di tengah halaman hanya di 4 halaman: hal. 62 tertulis Juz 4 dan hal. 502
  Juz 26 (juz baru), hal. 121 Juz 6 dan hal. 201 Juz 10 (juz lama). Awal juz/hizb di tengah halaman tetap
  terlihat dari tanda ۞ di teks. Hizb di bilah atas = hizb ayat pertama di halaman, kecuali bila kepala
  halaman sudah menulis juz baru (hal. 62 → Hizb 7, hal. 502 → Hizb 51). Tata letak Hafs & Syu'bah sama
  persis di semua 604 halaman (sudah diperiksa), jadi data ini berlaku untuk keduanya.
- **Awal rub'** (`RUB_START` di `app.js`): 240 rub' (60 hizb × 4) dari metadata Tanzil (CC BY 3.0), dengan
  rub' 15:50 diganti 15:49 sesuai tanda ۞ di teks KFGQPC. Diperiksa: setiap rub' ke-4 = awal hizb, setiap
  rub' ke-8 = awal juz, dan semua posisi ۞ di teks Hafs & Syu'bah cocok. Tulisan tanda tepinya dicocokkan
  dengan gambar halaman Mushaf Madinah (hal. 5, 7, 9, 11, 77, 121, 151, 264, 312, 566, 582, 600).

- **Hisab** (`falak.js`, tanpa pustaka luar):
  - **Rumus**: matahari Meeus bab 25 dan bulan Meeus bab 47. Contoh di buku Meeus cocok sampai
    0,0003°, dan waktu ijtimak 2024–2026 meleset kurang dari 1,5 menit.
  - **Jadwal metode Kemenag**: Dzuhur ditambah 3 menit, dan terbit/Maghrib memperhitungkan ketinggian
    tempat. Kedua penyesuaian ini dicocokkan dengan jadwal Kemenag (myQuran API) yang diambil Desember 2026.
  - **Hilal**: tinggi dihitung toposentrik + refraksi, elongasi geosentrik. Untuk Banda Aceh 28 Feb 2025
    hasilnya 4,68° & 6,40°, sedangkan data Kemenag Aceh 4,67° & 6,4°.
  - **Awal bulan**: hasil hisab sama dengan 19 tanggal resmi Indonesia (sidang isbat & kalender Kemenag)
    dari Ramadhan 1444 sampai Rajab 1448, termasuk 1 Ramadhan 1446 = 1 Mar 2025, 1 Syawal 1447 =
    21 Mar 2026, dan 1 Rajab 1448 = 10 Des 2026.
- **Daftar kabupaten/kota** (`kota.js`): nama & provinsi mengikuti daftar lokasi jadwal shalat Kemenag.
  - Koordinat dari [GeoNames](https://www.geonames.org) (CC BY 4.0), yaitu ibu kota kabupaten/kota.
  - Setiap kota dicek terhadap jadwal Kemenag-nya sendiri. Yang meleset ≥ 2 menit dicocokkan ulang
    koordinatnya.
  - Ketinggian efektif tiap kota dicocokkan dari waktu terbit & Maghrib Kemenag.
  - Untuk 8 kabupaten (kebanyakan di pegunungan Papua), jadwal Kemenag juga memperhitungkan ketinggian
    pada Subuh & Isya; kota.js menandainya.
  - Hasil pengecekan terhadap jadwal Kemenag Desember 2026 (517 lokasi × 31 hari × 8 waktu = 128.216 waktu):
    91,4% sama persis, 8,6% selisih 1 menit, 0,06% selisih 2 menit.
  - Zona waktu (WIB/WITA/WIT) ditentukan menurut provinsi.

## Menjalankan di komputer
```powershell
python -m http.server 5510 --directory .
```
Lalu buka http://localhost:5510

## Struktur
- `index.html`: kerangka halaman
- `style.css`: tampilan
- `app.js`: logika (router, data, penanda, pengaturan, offline)
- `tajwid.js`: mesin penanda tajwid (`Tajwid.analyze`, `Tajwid.list`), dipakai `app.js`
- `falak.js`: hisab jadwal shalat & kalender Hijriah (`Falak.jadwal`, `Falak.hijri`, `Falak.monthInfo`)
- `kota.js`: daftar kabupaten/kota untuk jadwal shalat (dimuat saat memilih lokasi)
- `makhraj.js`: materi & gambar animasi makhraj huruf (uji coba, hanya di mode pengembang)
- `setor.js`: setor hafalan dengan pengenal suara & pencocok kata (uji coba, hanya di mode pengembang)
- `sw.js`: service worker (mode offline)
- Huruf: `hafs.woff2`, `shouba.woff2` (KFGQPC), `dk-madina.woff2` (DigitalKhatt, OFL 1.1), `surah-name-v1.woff2`,
  `qpc/p1.woff2` … `qpc/p604.woff2` (KFGQPC QCF V2, huruf halaman Mushaf Madinah) + datanya `qpc-hafs.json`
- `manifest.webmanifest`, ikon `icon*.png`/`icon.svg`: supaya bisa dipasang sebagai aplikasi.
  Sejak v62 manifest **tidak mengunci arah layar** (dulu `"orientation": "portrait"`): aplikasi terpasang
  ikut berputar otomatis mengikuti perangkat bila putar-otomatis perangkat menyala; tombol **Putar**
  tetap ada sebagai cara manual (mis. saat rotasi perangkat dikunci).

## Hak cipta
Copyright © 2026 Sambarang Production — untuk aplikasi ini (kode dan tampilan).
Teks Al-Qur'an, teks Latin, terjemahan, dan font tetap milik sumbernya masing-masing (lihat *Sumber data*).

## Rencana berikutnya
- Sinkronisasi antar perangkat. Semua data pengguna sudah disimpan di satu objek
  (`localStorage['alquranku:v1']`, dengan `updatedAt`) supaya mudah dikirim ke server nanti.
