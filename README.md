# Al-Qur'anku

Aplikasi web (PWA) untuk membaca Al-Qur'an. Bisa dipasang di HP dan dibaca offline.

## Fitur
- Daftar 114 surah dan 30 juz, pencarian surah (mis. `yasin`, `baqara`), lompat ke ayat (`2:255`)
- Teks Arab, teks Latin, terjemahan Kemenag RI (Latin/terjemahan bisa disembunyikan)
- Penanda ayat, "lanjutkan membaca" otomatis, salin ayat
- Ukuran huruf, pilihan huruf Arab, tema terang/gelap
- Simpan semua surah ke perangkat untuk dibaca offline
- Ekspor/impor cadangan penanda (JSON)

## Sumber data
Teks Arab, Latin, dan terjemahan diambil dari [equran.id](https://equran.id) API v2 dan
ditampilkan **apa adanya**, tanpa diubah. Huruf Arab: Amiri Quran / Scheherazade New (Google Fonts).

## Menjalankan di komputer
```powershell
python -m http.server 5510 --directory .
```
Lalu buka http://localhost:5510

## Struktur
- `index.html`: kerangka halaman
- `style.css`: tampilan
- `app.js`: logika (router, data, penanda, pengaturan, offline)
- `sw.js`: service worker (mode offline)
- `manifest.webmanifest`, ikon `icon*.png`/`icon.svg`: supaya bisa dipasang sebagai aplikasi

## Rencana berikutnya
- Audio murattal per ayat (data sudah tersedia di equran.id)
- Sinkronisasi antar perangkat. Semua data pengguna sudah disimpan di satu objek
  (`localStorage['alquranku:v1']`, dengan `updatedAt`) supaya mudah dikirim ke server nanti.
