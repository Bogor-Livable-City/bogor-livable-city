# Bahan slide Risk Mitigation

Isi di bawah sudah disesuaikan dengan keadaan proyek per jadwal final 27 November
2026. Register Praktikum 11 (9 November) dipakai sebagai dasar, lalu dikoreksi
dengan temuan Praktikum 12 dan bukti di repositori.

## Slide 1 — Ringkasan respons risiko

Dari 15 risiko yang terdaftar:

| Strategi | Jumlah | Dipakai ketika |
|---|---|---|
| Mitigate | 10 | Penyebabnya tidak bisa dihapus, tetapi dampaknya bisa ditekan |
| Avoid | 3 | Pemicunya bisa dihilangkan lewat keputusan arsitektur atau lingkup |
| Accept | 2 | Dampaknya terbatas dan biaya menanganinya melebihi manfaatnya |

Sebaran level: 6 High, 8 Medium, 1 Low.

## Slide 2 — Enam risiko teratas dan penanganannya

| Risiko | Skor | Respons | Tindakan yang dijalankan |
|---|---|---|---|
| Penyelesaian MVP melampaui baseline | 20 · High | Mitigate | Daftar fitur wajib dibekukan (peta, indeks, peringkat, perbandingan, profil) dan dikerjakan lebih dulu; sisanya masuk backlog |
| Indikator pengganti tidak lengkap untuk 68 kelurahan | 16 · High | Mitigate | Keterisian tiap indikator diuji sebelum formula dikunci; dasar penggantian dicatat di `gis/metodologi-skor.md` |
| Pekerjaan di luar WBS menyita kapasitas | 16 · High | Avoid | Dashboard admin dikeluarkan dari lingkup rilis, sehingga pemicunya hilang, bukan sekadar berkurang |
| Cacat kritis lolos sampai demo | 16 · High | Mitigate | Verifikasi lewat pemeriksaan terprogram, bukan pengamatan visual; dua cacat geometri dan z-index ditemukan dan diperbaiki sebelum rilis |
| Aplikasi belum dapat diakses publik saat demo | 15 · High | Mitigate | Arsitektur ditetapkan tanpa basis data saat berjalan sehingga deployment tidak punya ketergantungan; jalur cadangan berupa fork repositori disiapkan |
| Kredensial atau endpoint tulis terekspos | 12 · Medium | Avoid | Aplikasi publik tidak terhubung ke basis data dan tidak memegang variabel rahasia; modul admin dibatalkan |

## Slide 3 — Satu risiko yang dinilai terlalu rendah

Risiko penyedia basemap mencabut layanan gratisnya dinilai 2 × 2 = 4 (Low),
dan justru itu yang terjadi. CARTO menutup basemap gratisnya dan membalas
seluruh permintaan tile dengan gambar "API key required" berukuran 2.049 byte.

Respons: Avoid. Seluruh basemap dipindahkan ke Esri ArcGIS, yang tidak
memerlukan kunci dan sudah dipakai proyek ini untuk mode satelit.

Pelajarannya: probabilitas rendah pada pihak ketiga di luar kendali tim tidak
berarti aman, karena keputusan pencabutan layanan tidak mengikuti pola
kegagalan teknis yang biasa diperkirakan.

## Koreksi atas register Praktikum 11

Bagian ini tidak perlu masuk slide, hanya catatan supaya angka di slide tidak
bertentangan dengan dokumen lain.

| Butir lama | Masalahnya | Yang benar |
|---|---|---|
| Batas akhir 16 November 2026 (R07, R08, refleksi) | Jadwal final sudah berubah | Proyek berakhir 27 November 2026; Sprint 5 berjalan 13 sampai 27 November |
| R06 lisensi Mapbox dan geocoding berbayar Rp1.500.000 | Layanan itu tidak pernah dipakai | Seluruh basemap memakai Esri ArcGIS tanpa kunci; pos anggaran tidak terpakai. Ketergantungan API pihak ketiga yang nyata adalah Gemini pada halaman Tanya Bogor, dan itu belum terdaftar |
| R10 rate limit OSM/CartoDB saat demo | Terlalu ringan | CARTO mencabut basemap gratisnya sama sekali, bukan sekadar membatasi kuota |
| R11 indeks spasial PostGIS membuat kueri endpoint lambat | Tidak berlaku | Aplikasi tidak menyentuh PostGIS saat berjalan; seluruh layer disajikan sebagai GeoJSON statis dari `public/data/` |
| R03 GeoJSON "berukuran megabyte besar" | Berlebihan | `kelurahan.geojson` 254 KB; berkas terbesar `jalan.geojson` 796 KB |
| 3 High, 9 Medium, 0 Low | Tidak ada risiko yang dinilai rendah sama sekali | Penilaian ulang menghasilkan 6 High, 7 Medium, 1 Low, dan yang Low itulah yang terjadi |

Empat risiko yang benar-benar terjadi tetapi tidak ada di register lama:
indikator yang datanya tidak dapat dipakai (tiga CSV berisi data identik, data
ekonomi SIMDATA hanya mencakup sekitar 20 dari 68 kelurahan), 56 titik
fasilitas yang label kelurahannya bertentangan dengan koordinatnya, dashboard
admin sepanjang 800 baris di luar WBS, dan deployment yang tertahan karena
repositori berada di akun pihak lain.

## Teks pengganti untuk slide "Risk Management" yang sudah ada

Susunan slide tidak diubah. Empat baris itu memang empat skor tertinggi.
Yang diganti hanya isi selnya.

### Tabel

| Risk ID | Risiko Prioritas | P × I / Level | Strategi & Aksi Utama |
|---|---|---|---|
| R01 | Akumulasi durasi work package melampaui baseline 27 Nov 2026 sehingga demo tertunda atau fitur dikurangi | 4 × 5 = 20 / High | Mitigate: bekukan daftar fitur wajib dan selesaikan lebih dulu; pantau sisa pekerjaan tiap 2 hari. (Terjadi: demo berjalan dengan fitur wajib) |
| R02 | Indikator pengganti tidak lengkap atau tidak terverifikasi untuk 68 kelurahan (WP 1.3.4 gagal) | 4 × 4 = 16 / High | Mitigate: uji keterisian tiap indikator sebelum formula dikunci; catat dasar penggantian. (Terjadi: 3 CSV berisi data identik, data ekonomi hanya ±20 dari 68 kelurahan) |
| R14 | Pekerjaan tambahan di luar WBS (dashboard admin) menyita kapasitas tim | 4 × 4 = 16 / High | Avoid: bandingkan PRD dengan WBS; keluarkan fitur tanpa work package dari lingkup rilis. (Terjadi: 797 baris di 6 halaman, dibatalkan) |
| R11 | Aplikasi belum terbit ke publik saat demo (WP 1.4.2 gagal) | 3 × 5 = 15 / High | Mitigate: arsitektur statis tanpa basis data agar deployment tidak punya ketergantungan. (Terjadi karena akses repo pihak lain; kontingensi dijalankan, repo pindah ke organisasi tim dan aplikasi terbit) |

### Tiga kotak bawah

**Risk owner.** Muhammad Karel P. S. (PM, R01 dan R14), Muhamad Zaidan (GIS, R02),
Radithya Dhiyaurrahman (BE, R11).

**Trigger penting.** Fitur wajib belum selesai pada H-3 demo (R01); ditemukan
indikator kosong pada satu kelurahan atau lebih saat uji keterisian (R02); akses
repositori belum diperoleh pada H-1 (R11).

**Kontingensi.** Demo dijalankan dengan fitur wajib dari build lokal (R01);
indikator bermasalah dikeluarkan dan dimensi dihitung ulang (R02); repositori
dipindahkan ke organisasi GitHub tim untuk terbit ke Vercel (R11, sudah
dijalankan).

### Yang berubah dari versi lama

1. Dua tanggal "16 Nov 2026" pada R01 dan R14 diganti 27 Nov 2026 mengikuti
   jadwal final MS Project.
2. R14 lama menyebut "dashboard admin & asisten AI" dikeluarkan dari lingkup.
   Asisten Tanya Bogor akhirnya dibangun dan terbit, jadi yang dibatalkan hanya
   dashboard admin.
3. R11 lama berbunyi seolah masih menggantung. Kontingensinya sudah dijalankan:
   repositori berada di organisasi tim dan aplikasi sudah dapat diakses.
4. R02 diberi bukti angka supaya tidak terdengar sebagai perkiraan.
