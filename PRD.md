# PRD Ruang Bogor

Product Requirements Document, versi berbasis implementasi.
Proyek: Bogor Livable City, Sistem Informasi Geografis Analisis Kelayakhunian Wilayah Kota Bogor.
A1_Kelompok 3_Liveable City, MPTI.
Disusun 3 Desember 2026, diperiksa terhadap commit `2da742d` (89 commit di `main`).

## 0. Tentang dokumen ini

Dokumen ini mencatat produk sebagaimana yang sudah dibangun sampai 3 Desember
2026. Dokumen perencanaan tim tetap PRD Bogor Liveable City v2.1 (25 Oktober
2026). Versi sebelumnya dari dokumen ini, `dokumen/PRD-Ruang-Bogor.md`,
berhenti pada 18 November dan sudah tertinggal pada bagian asisten, dashboard
admin, dan halaman peta.

Status tiap kebutuhan:

| Status | Arti |
|---|---|
| Selesai | Berfungsi di aplikasi yang dibangun dan sudah diperiksa di peramban |
| Mockup | Tampilannya ada, logikanya tidak |
| Dibatalkan | Pernah dibangun atau direncanakan, lalu dikeluarkan dari lingkup rilis |
| Belum | Disepakati perlu, belum dikerjakan |

## 1. Ringkasan produk

Ruang Bogor adalah atlas WebGIS yang memeringkat dan memetakan kelayakhunian 68
kelurahan di Kota Bogor. Pengguna dapat membuka peta interaktif, membaca skor
tiap kelurahan beserta enam dimensi penyusunnya, melihat tabel peringkat,
membandingkan dua kelurahan berdampingan, membuka profil tiap wilayah, dan
bertanya lewat halaman Tanya Bogor.

Sejak 3 Desember peta juga menjawab pertanyaan keterjangkauan: fasilitas apa
saja yang terjangkau dari satu titik dalam radius tertentu, berapa jarak dan
waktu tempuhnya lewat jaringan jalan, dan sejauh mana area yang bisa dicapai
dengan berjalan kaki, bersepeda, atau mobil. Perhitungannya berjalan di
peramban, tanpa layanan rute pihak ketiga.

Skor kelayakhunian tidak dihitung di dalam aplikasi. Angkanya hasil pengolahan
spasial di luar aplikasi yang masuk sebagai data statis. Aplikasi hanya
menghitung turunannya, misalnya rata-rata per kecamatan dan jarak tempuh dari
titik yang dipilih pengguna.

Alamat produksi: https://bogor-livable-city.vercel.app
Repositori: https://github.com/Bogor-Livable-City/bogor-livable-city

## 2. Masalah dan latar

Informasi kelayakhunian Kota Bogor tersebar di banyak sumber dengan satuan
wilayah yang berbeda-beda, sebagian pada tingkat kota, sebagian kecamatan.
Warga, mahasiswa, maupun perencana tidak punya satu tempat untuk membandingkan
kelurahan secara setara. Ruang Bogor menyatukannya pada satu satuan wilayah,
yaitu kelurahan, dengan metode yang sama untuk keenam puluh delapan wilayah dan
dengan perhitungan yang dapat ditelusuri ulang.

## 3. Pengguna sasaran

| Pengguna | Yang dicari | Halaman yang melayaninya |
|---|---|---|
| Warga dan calon penghuni | Seberapa layak huni satu kelurahan, apa kekurangannya, fasilitas apa yang terjangkau dari rumah | Peta, profil wilayah, Tanya Bogor |
| Mahasiswa dan peneliti | Angka per indikator, metode, data mentah | Metodologi, profil wilayah, unduhan GeoJSON |
| Perencana wilayah | Wilayah mana yang paling tertinggal, pada dimensi apa | Peringkat, statistik, perbandingan |

## 4. Lingkup

### 4.1 Masuk lingkup rilis

Tujuh halaman publik yang tertaut dari navigasi: beranda, peta, statistik,
peringkat, perbandingan, Tanya Bogor, dan metodologi, ditambah 68 halaman
profil wilayah. Seluruhnya berbahasa Indonesia dengan format angka Indonesia.

### 4.2 Dibatalkan dari lingkup rilis

| Bagian | Keadaan | Alasan |
|---|---|---|
| Dashboard admin (`/admin` dan lima turunannya) | Dihapus dari repositori pada 30 November 2026 | Tidak ada basis data saat aplikasi berjalan, sehingga tidak ada yang bisa disunting. Halaman masuknya menerima sandi apa pun |
| Simulasi bobot (`/sensitivitas`) | Rute masih ada dan ikut dibangun, tautannya dihapus 16 November 2026 | Tab Simulasi dikeluarkan dari halaman peta |
| Lapisan jangkauan faskes | `JANGKAUAN_PUSKESMAS_RUMAHSAKIT.geojson` masih ada di `public/data/` tetapi tidak dipanggil | Digantikan indikator cakupan yang dihitung dari kisi permukiman |
| Tabel indikator mentah di halaman perbandingan | Tidak dibangun | Sudah tersedia di halaman profil wilayah |

### 4.3 Di luar lingkup

Survei primer, data deret waktu lebih dari satu periode, akun pengguna,
penyuntingan data lewat antarmuka, dan monografi naratif 68 kelurahan selama
sumber resminya belum ada.

## 5. Arsitektur dan teknologi

| Lapis | Pilihan |
|---|---|
| Kerangka kerja | Next.js 16.4.3, App Router, Turbopack, React 19.3.0, TypeScript 5 |
| Peta 2D | Leaflet 1.9.4, basemap Esri dan OpenStreetMap |
| Peta 3D | Kanvas 2D murni, proyeksi isometrik ditulis sendiri, tanpa pustaka tambahan |
| Mesin rute | Ditulis sendiri di `app/lib/rute.ts`, berjalan di peramban atas graf `public/data/rute.json` |
| Asisten | Google Gemini lewat route server `app/api/tanya`, dengan jalur jawaban lokal sebagai cadangan |
| Gaya | CSS berkas statis, Tailwind 4 terpasang tetapi tidak dipakai di halaman publik |
| Data saat berjalan | GeoJSON dan JSON statis di `public/data/`, atribut kelurahan di `app/kelurahan-data.ts` |
| Basis data | Tidak ada saat aplikasi berjalan. PostgreSQL 18 dan PostGIS 3.6 hanya dipakai di luar aplikasi untuk mengolah data |
| Hosting | Vercel, paket Hobby |

Keputusan terpenting: halaman yang terbit seluruhnya statis dan tidak menyentuh
basis data. Satu-satunya bagian yang berjalan di server adalah route
`/api/tanya`, yang memegang kunci Gemini. Kuncinya tersimpan sebagai variabel
lingkungan di Vercel dan tidak pernah dikirim ke peramban.

| Variabel | Wajib | Isi |
|---|---|---|
| `GEMINI_API_KEY` | ya, kalau asisten dipakai | Kunci dari Google AI Studio |
| `GEMINI_MODEL` | tidak | Bawaannya `gemini-3.5-flash-lite` |
| `GEMINI_GROUNDING` | tidak | Diisi `1` supaya model boleh memakai Google Search |

Tanpa `GEMINI_API_KEY` aplikasi tetap terbit dan seluruh halaman lain berfungsi.
Yang berhenti hanya pertanyaan yang tidak terjawab dari data proyek.

## 6. Sumber data dan alur pengolahan

### 6.1 Sumber

| Data | Sumber | Tahun |
|---|---|---|
| Batas kelurahan dan kecamatan | RBI BIG | 2023 |
| Jaringan jalan | OpenStreetMap dan RBI BIG | 2026 |
| Fasilitas kesehatan | Dinas Kesehatan dan OpenStreetMap | 2026 |
| Sekolah | Kemendikbud | 2026 |
| Penduduk | SIMDATA Kota Bogor | 2026 |
| Penggunaan lahan dan vegetasi | Penggunaan lahan | 2023 |

### 6.2 Alur

GeoPackage hasil olahan QGIS masuk ke PostGIS lewat `gis/build-postgis.ps1`,
diolah skrip Python di `gis/olah/`, lalu diekspor menjadi `public/data/*.geojson`
dan `app/kelurahan-data.ts`. Graf rute dipadatkan terpisah oleh `gis/build-rute.py`
menjadi `public/data/rute.json`.

GeoJSON adalah sumber kebenarannya. Tabel PostGIS turunan, jadi tidak boleh
disunting langsung. Pipeline memerlukan `ogr2ogr` dari QGIS.

### 6.3 Berkas data yang disajikan

| Berkas | Ukuran | Isi |
|---|---|---|
| `rute.json` | 2,13 MB | Graf jaringan jalan OSM: 121.306 simpul, 128.944 ruas, 14 kelas jalan, koordinat delta berskala 100.000 |
| `jalan.geojson` | 815 KB | Lapisan jalan untuk tampilan peta |
| `kelurahan.geojson` | 260 KB | Poligon 68 kelurahan beserta skor |
| `sekolah.geojson` | 126 KB | 553 titik sekolah |
| `tempat.json` | 105 KB | 2.113 nama tempat untuk pencarian titik awal dan tujuan |
| `JANGKAUAN_PUSKESMAS_RUMAHSAKIT.geojson` | 77 KB | Sisa lapisan lama, tidak dipanggil |
| `kecamatan.geojson` | 67 KB | Poligon 6 kecamatan |
| `faskes.geojson` | 26 KB | 119 titik fasilitas kesehatan |

Seluruhnya sekitar 3,6 MB, dan `rute.json` sendiri hampir 60 persen dari itu.
Berkas rute baru diunduh ketika tab Aksesibilitas dibuka, jadi halaman peta
tidak menanggungnya saat pertama dimuat.

### 6.4 Koreksi koordinat

Pada 12 sampai 15 November 2026 ditemukan 56 titik fasilitas yang label
kelurahannya bertentangan dengan koordinatnya, dan 32 titik yang koordinatnya
diturunkan dari kelurahan sehingga tidak pernah mewakili lokasi sebenarnya. Dua
puluh empat klinik di antaranya menempati hanya 13 koordinat.

Hasil koreksi: 69 titik diperiksa manual, 64 koordinat diganti, 4 titik dihapus,
1 dipertahankan. Setelah perhitungan ulang, 47 dari 68 kelurahan berubah
peringkatnya, bergeser paling jauh 7 posisi, dan 7 kelurahan berpindah kelas.
Lima besar tidak berubah urutannya.

## 7. Metodologi skor

Dua belas indikator, dua per dimensi, berbobot sama di dalam dimensinya.

| Dimensi | Indikator | Arah |
|---|---|---|
| Kesehatan | Cakupan layanan faskes gabungan | Positif |
| | Jarak komposit ke fasilitas kesehatan | Negatif |
| Pendidikan | Sekolah per 10.000 penduduk | Positif |
| | Jarak jaringan jalan ke sekolah | Negatif |
| Sosial kependudukan | Kepadatan penduduk | Negatif |
| | Kriminalitas per 10.000 penduduk | Negatif |
| Ekonomi | Kawasan perdagangan | Positif |
| | Kawasan industri | Positif |
| Transportasi | Badan jalan | Positif |
| | Kerapatan jaringan jalan | Positif |
| Lingkungan | Tutupan vegetasi | Positif |
| | Vegetasi per penduduk | Positif |

Rantai perhitungannya: min-max per indikator, dibalik untuk yang berarah
negatif, lalu dirata-rata dalam dimensi, min-max lagi di tingkat dimensi,
`skor_livable` sebagai min-max dari rata-rata enam dimensi, lima kelas interval
setara, peringkat menurun.

Jarak diukur lewat jaringan jalan dengan Dijkstra multi-sumber, bukan garis
lurus, dirata-ratakan atas kisi permukiman 75 meter. Cakupan dihitung dari
persentase titik kisi di dalam radius, bukan dari luas buffer.

Metodologi ini tercatat di `gis/metodologi-skor.md` dan sudah diuji dapat
direproduksi dengan selisih 0,000000 terhadap sumbernya.

Yang perlu dicatat pembaca: bobot dan ambang kelas adalah keputusan tim, bukan
rujukan jurnal. Min-max dipakai tiga kali, jadi tiap dimensi selalu punya tepat
satu kelurahan bernilai 0 dan satu bernilai 1, dan skornya tidak bisa
dibandingkan antarperiode. `industri_pct` diperlakukan positif, dan itu dapat
diperdebatkan.

## 8. Kebutuhan fungsional

### 8.1 Beranda (`/`)

| ID | Kebutuhan | Status |
|---|---|---|
| FR-1.1 | Menampilkan ringkasan indeks kota dan ajakan membuka peta | Selesai |
| FR-1.2 | Pratinjau peta interaktif dengan pita kecamatan | Selesai |

### 8.2 Peta, lapisan dan tampilan (`/peta`)

| ID | Kebutuhan | Status |
|---|---|---|
| FR-2.1 | Choropleth 68 kelurahan, lima kelas warna | Selesai |
| FR-2.2 | Pilihan peta tematik: indeks dan enam dimensi | Selesai |
| FR-2.3 | Pengatur transparansi poligon | Selesai |
| FR-2.4 | Lapisan nama dan batas kelurahan serta kecamatan | Selesai |
| FR-2.5 | Lapisan jaringan jalan | Selesai |
| FR-2.6 | Titik fasilitas kesehatan (RS, puskesmas, klinik) dengan dropdown dan toggle induk per grup | Selesai |
| FR-2.7 | Titik fasilitas pendidikan (SD, SMP, SMA/SMK) dengan dropdown dan toggle induk per grup | Selesai |
| FR-2.8 | Tiga basemap: terang, satelit, dan jalan OSM | Selesai |
| FR-2.9 | Mode 3D ekstrusi: tinggi balok mengikuti skor, dapat diputar, skala tinggi 0,5 sampai 1,5 | Selesai |
| FR-2.10 | Cubitan dua jari untuk zoom, terbatas pada peta saja | Selesai |
| FR-2.11 | Pencarian kelurahan, kecamatan, dan titik lokasi dari 2.113 nama tempat | Selesai |
| FR-2.12 | Panel detail kelurahan terpilih: skor, enam dimensi, populasi, luas, kepadatan, cakupan faskes | Selesai |
| FR-2.13 | Tooltip saat hover, batas kelurahan jadi garis putus-putus bergerak | Selesai |
| FR-2.14 | Legenda satu kartu, dua tab (indeks dan fasilitas), dapat disembunyikan | Selesai |
| FR-2.15 | Petunjuk pemakaian memudar sendiri setelah lima detik | Selesai |
| FR-2.16 | Batas zoom terjauh dihitung dari batas kota, sehingga 68 kelurahan selalu muat dan wilayah kabupaten tidak ikut tampil | Selesai |
| FR-2.17 | Tiga tab panel: Layer, Filter, Aksesibilitas | Selesai |
| FR-2.18 | Simulasi bobot | Dibatalkan |

### 8.3 Peta, tab Aksesibilitas (`/peta`)

Perhitungan di bagian ini berjalan di peramban atas graf `rute.json`. Satu kali
Dijkstra dari titik asal memberi jarak jaringan ke seluruh simpul sekaligus,
jadi daftar fasilitas, area jangkauan, dan rute detail memakai hasil pencarian
yang sama. Bobotnya meter, dan durasi dihitung dari jalur yang sama memakai
kecepatan per kelas jalan.

| ID | Kebutuhan | Status |
|---|---|---|
| FR-2.19 | Meminta izin lokasi saat halaman dibuka, menampilkan titik dan lingkaran akurasi | Selesai |
| FR-2.20 | Titik asal dapat diambil dari lokasi perangkat, pencarian nama tempat, koordinat yang diketik, atau klik di peta | Selesai |
| FR-2.21 | Mode Terdekat: daftar fasilitas terjangkau beserta jarak dan waktu tempuh, terurut jarak jaringan | Selesai |
| FR-2.22 | Saringan jenis fasilitas: semua, puskesmas, rumah sakit, klinik, SD, SMP, SMA/SMK | Selesai |
| FR-2.23 | Batas jangkauan 1, 3, 5, atau 10 km | Selesai |
| FR-2.24 | Tiga moda perjalanan: kaki 4,5 km/jam, sepeda 12 km/jam, mobil memakai kecepatan per kelas jalan. Pejalan kaki mengabaikan arah jalan, sepeda dan mobil mematuhinya | Selesai |
| FR-2.25 | Area jangkauan digambar dari simpul yang terjangkau dalam batas | Selesai |
| FR-2.26 | Mode Rute: rute antara dua titik bebas, lengkap dengan geometri, jarak, dan durasi | Selesai |
| FR-2.27 | Panel detail satu fasilitas: jarak, waktu tempuh, kelurahan tempatnya berada, tombol rute | Selesai |
| FR-2.28 | Ukur jarak antara dua titik di peta | Selesai |
| FR-2.29 | Graf rute baru diunduh ketika tab dibuka atau pencarian dimulai | Selesai |

### 8.4 Statistik (`/dashboard`)

| ID | Kebutuhan | Status |
|---|---|---|
| FR-3.1 | Indeks agregat kota, ditimbang jumlah penduduk | Selesai |
| FR-3.2 | Kartu ringkas: kelurahan tertinggi, jumlah kelurahan perlu perhatian, cakupan puskesmas | Selesai |
| FR-3.3 | Peta SVG sebaran indeks dengan nama enam kecamatan | Selesai |
| FR-3.4 | Cubitan dua jari pada peta SVG, halaman tetap dapat digulir satu jari | Selesai |
| FR-3.5 | Legenda ringkas: judul, bar gradien, nama kelas di kedua ujung | Selesai |
| FR-3.6 | Rata-rata skor enam dimensi se-kota | Selesai |
| FR-3.7 | Tabel perbandingan enam kecamatan | Selesai |
| FR-3.8 | Unduh GeoJSON | Selesai |

### 8.5 Peringkat (`/peringkat`)

| ID | Kebutuhan | Status |
|---|---|---|
| FR-4.1 | Tabel 68 kelurahan terurut indeks, 12 baris per halaman | Selesai |
| FR-4.2 | Pencarian menurut nama kelurahan maupun kecamatan | Selesai |
| FR-4.3 | Filter kecamatan dan filter klasifikasi | Selesai |
| FR-4.4 | Ringkasan: skor tertinggi, median, rentang, sebaran klasifikasi | Selesai |

### 8.6 Perbandingan (`/perbandingan`)

| ID | Kebutuhan | Status |
|---|---|---|
| FR-5.1 | Memilih dua kelurahan, dapat diisi lewat parameter URL `a` dan `b` | Selesai |
| FR-5.2 | Perbandingan indeks dan enam dimensi berdampingan | Selesai |
| FR-5.3 | Tabel indikator mentah | Dibatalkan |

### 8.7 Profil wilayah (`/wilayah/[slug]`)

| ID | Kebutuhan | Status |
|---|---|---|
| FR-6.1 | Dibuat statis untuk 68 kelurahan | Selesai |
| FR-6.2 | Indeks, klasifikasi, peringkat, dan letak pada peta kota | Selesai |
| FR-6.3 | Penduduk, luas, kepadatan, cakupan faskes | Selesai |
| FR-6.4 | Enam dimensi dengan pembanding rata-rata kota | Selesai |
| FR-6.5 | Monografi: kode wilayah, kecamatan, klasifikasi, peringkat kota dan kecamatan, sarana kesehatan dan pendidikan, vegetasi, kerapatan jalan, guna lahan | Selesai, dengan catatan di bagian 11 |
| FR-6.6 | Tabel dua belas indikator, bersanding dengan rata-rata 68 kelurahan dan selisihnya | Selesai |
| FR-6.7 | Fun fact yang dihitung dari data: posisi di kecamatan, rekor tingkat kota, ruang hijau per jiwa, jarak ke fasilitas terdekat | Selesai, dengan catatan di bagian 11 |

### 8.8 Tanya Bogor (`/asisten`)

| ID | Kebutuhan | Status |
|---|---|---|
| FR-7.1 | Jalur lokal: menjawab pertanyaan lokasi dan jarak dari data proyek sendiri, yaitu 119 titik faskes, 553 sekolah, dan batas 68 kelurahan, tanpa memanggil API | Selesai |
| FR-7.2 | Jalur Gemini: pertanyaan yang tidak terjawab jalur lokal diteruskan ke `/api/tanya` | Selesai |
| FR-7.3 | Penolakan menjawab tempat di luar Kota Bogor, dan penjelasan sebab penolakannya | Selesai |
| FR-7.4 | Google Search sebagai grounding, dinyalakan lewat `GEMINI_GROUNDING` | Selesai, mati secara bawaan |

### 8.9 Lainnya

| ID | Kebutuhan | Status |
|---|---|---|
| FR-8.1 | Metodologi (`/metodologi`): penjelasan metode dan daftar sumber | Selesai |
| FR-8.2 | Navigasi dan footer memuat tujuh halaman publik | Selesai |
| FR-8.3 | Dashboard admin | Dibatalkan, dihapus 30 November 2026 |

## 9. API

| Endpoint | Parameter | Keluaran |
|---|---|---|
| `GET /api/regions` | `kecamatan`, `kelas`, `q` | Daftar kelurahan tersaring beserta seluruh atributnya, dengan `count` |
| `GET /api/analysis/ranking` | tidak ada | Peringkat 68 kelurahan |
| `GET /api/analysis/compare` | `a`, `b`, bawaan Pabaton dan Bantarjati | Perbandingan dua kelurahan |
| `POST /api/tanya` | `pertanyaan` di body JSON, dipotong 500 karakter | Jawaban Gemini, atau sebab penolakannya |
| `GET /api/tanya` | tidak ada | Diagnosis: model yang dipakai, asal setelannya, apakah kunci terpasang, apakah grounding menyala |

Ketiga endpoint analisis berfungsi dan mengembalikan JSON, tetapi belum ada
halaman yang memanggilnya. Halaman mengimpor data langsung dari modul
TypeScript. Endpoint disediakan untuk pemakaian luar dan untuk memenuhi WBS
1.4.4. Dokumentasi API tertulis belum ada.

## 10. Kebutuhan non-fungsional

| ID | Kebutuhan | Keadaan |
|---|---|---|
| NFR-1 | Bahasa antarmuka Indonesia, angka berformat Indonesia | Terpenuhi |
| NFR-2 | Layout luwes dari layar ponsel sampai desktop | Terpenuhi sebagian, lihat bagian 11 |
| NFR-3 | Penyajian layer spasial di bawah 500 ms | Belum diuji formal. Berkas tampilan terberat `jalan.geojson` 815 KB, seluruh `public/data/` sekitar 3,6 MB, dan 2,13 MB di antaranya `rute.json` yang baru diunduh saat tab Aksesibilitas dibuka. Geometri sudah disederhanakan 0,00003 derajat di pipeline |
| NFR-4 | Tidak ada kredensial yang sampai ke peramban | Terpenuhi. Kunci Gemini hanya dibaca di sisi server, dan tidak ada basis data maupun endpoint tulis |
| NFR-5 | Kontras, fokus papan ketik, dan sasaran sentuh 44 piksel | Terpenuhi sebagian, diatur di `app/revision.css` |
| NFR-6 | Build produksi lolos tanpa galat | Belum terverifikasi pada salinan kerja saat ini, lihat bagian 11 butir 1 |
| NFR-7 | Mesin rute berjalan tanpa layanan luar | Terpenuhi. Graf, Dijkstra, dan perhitungan durasi seluruhnya di peramban |

## 11. Batasan yang diketahui

1. Salinan kerja saat ini tidak lolos pemeriksaan tipe. `npx tsc --noEmit`
   mengeluarkan 78 galat, seluruhnya di `app/peta/page.tsx`, karena
   `mintaLokasi`, `bersihkanRute`, dan `gambarRute` terdeklarasi dua kali.
   Versi yang sudah di-commit tidak memuat duplikasi itu, jadi masalahnya ada
   pada suntingan yang belum di-commit. Perlu diselesaikan sebelum build
   berikutnya.
2. Monografi dan fun fact berasal dari data proyek, bukan riset luar. Profil
   kelurahan resmi tidak tersedia daring bahkan untuk kelurahan paling
   terdokumentasi seperti Batutulis, sehingga menulis 68 paragraf akan berarti
   mengarang sebagian besarnya. Bagian ini menunggu teks dari sumber resmi,
   misalnya "Kecamatan Dalam Angka" terbitan BPS Kota Bogor.
3. Penyederhanaan geometri menggeser batas sekitar 3,3 meter. Untuk titik
   fasilitas yang tepat berada di tepi batas, hasil uji titik-dalam-poligon
   dapat berubah. Tersisa 11 titik dalam kondisi demikian.
4. Jarak dan waktu tempuh dari tab Aksesibilitas memakai graf OSM apa adanya.
   Larangan belok, lampu lalu lintas, dan kemacetan tidak dimodelkan, dan
   kecepatan mobil per kelas jalan adalah angka setelan, bukan hasil pengukuran.
5. Dari lima lapisan tile yang dikonfigurasi, empat berasal dari Esri, yaitu
   dasar dan label untuk basemap terang dan satelit. Hanya basemap ketiga yang
   memakai OpenStreetMap. Penyedia sebelumnya, CARTO, sudah pernah mencabut
   layanan gratisnya di tengah pengerjaan, jadi dua dari tiga pilihan peta bisa
   mati bersamaan.
6. Halaman asisten bergantung pada kuota gratis Gemini. Kalau kuotanya habis,
   yang tersisa hanya jalur lokal.
7. Kartu legenda menutupi tombol kontrol 3D pada layar sempit.
8. Next.js 16.4.3 terkena advisory keamanan. CLI-nya menghentikan build sekali
   untuk memberitahukannya, lalu melanjutkan saat perintah diulang. Belum
   diupgrade.
9. Rute `/sensitivitas` masih ada tanpa tautan. Tidak dapat dicapai dari
   navigasi, tetapi masih dibangun dan terbit.
10. Data hanya satu periode, dan belum ada penanggung jawab pembaruannya setelah
    mata kuliah selesai. Tidak ada deret waktu, sehingga perubahan antartahun
    tidak dapat ditampilkan.

## 12. Yang belum dikerjakan

| Prioritas | Pekerjaan |
|---|---|
| 1 | Membereskan duplikasi di `app/peta/page.tsx` dan menjalankan build ulang |
| 2 | Pengukuran formal waktu muat layer terhadap ambang 500 ms, termasuk waktu unduh `rute.json` |
| 3 | Dokumentasi API tertulis untuk kelima endpoint |
| 4 | Menambahkan sekurangnya satu penyedia tile selain Esri |
| 5 | Monografi berbasis sumber resmi untuk 68 kelurahan |
| 6 | Upgrade Next.js menutup advisory keamanan |
| 7 | Pembersihan: hapus rute `/sensitivitas`, `app/admin.css` yang ikut tertinggal, dan `JANGKAUAN_PUSKESMAS_RUMAHSAKIT.geojson` yang tidak lagi dipakai |

## 13. Tim

| Peran | Nama |
|---|---|
| Project Manager | M. Karel Putra Shelvion |
| System Analyst | Vezajiva Arieesta Maheswari |
| GIS Developer | Muhamad Zaidan |
| Back End Programmer | Radithya Dhiyaurrahman |
| Front End Programmer | Nur Izza Yarismen |

## 14. Lampiran: susunan berkas

```
app/
  page.tsx                 Beranda
  peta/                    Peta 2D, 3D, dan tab Aksesibilitas
  dashboard/               Statistik kota
  peringkat/               Tabel peringkat
  perbandingan/            Perbandingan dua kelurahan
  wilayah/[slug]/          Profil 68 kelurahan
  metodologi/              Penjelasan metode
  asisten/                 Tanya Bogor
  sensitivitas/            Simulasi bobot (tidak ditaut)
  api/regions/             Daftar kelurahan tersaring
  api/analysis/            Peringkat dan perbandingan
  api/tanya/               Jembatan ke Gemini, plus diagnosis GET
  kelurahan-data.ts        Atribut 68 kelurahan
  lib/livability.ts        Tipe, klasifikasi, format angka
  lib/rute.ts              Graf jalan, Dijkstra, jangkauan, rute, format jarak dan durasi
  lib/terdekat.ts          Titik fasilitas, kategori, pencarian terdekat
  lib/tempat.ts            Indeks pencarian nama tempat dan pembaca koordinat
  lib/tanya-bogor.ts       Jawaban lokal dari data proyek
  lib/pinch.ts             Cubitan dua jari
  lib/simbol.ts            Simbol titik fasilitas
  components/              Peta Leaflet, peta 3D, peta SVG, legenda, select
public/data/               GeoJSON dan JSON statis, termasuk graf rute
gis/
  olah/                    Skrip Python perhitungan indikator dan skor
  sql/                     Skema dan kueri PostGIS
  build-rute.py            Pemadatan graf jalan OSM menjadi rute.json
  metodologi-skor.md       Rantai perhitungan lengkap
  README.md                Urutan menjalankan pipeline
dokumen/                   Dokumen praktikum, laporan akhir, dan PRD versi 18 November
```
