# WBS Ruang Bogor, versi revisi

Disusun ulang mengikuti task pada berkas MS Project final. Sprint Planning dan
Sprint Review tidak dijadikan kotak tersendiri karena keduanya kegiatan
pengelolaan, bukan hasil kerja, dan sudah terwakili pada 1.1.2.

## 1.0 Bogor Livable City WebGIS

### 1.1 Project Management & Inisiasi

- 1.1.1 Penyusunan Project Charter & Rencana Kerja
- 1.1.2 Monitoring Proyek, Sprint Review & Evaluasi Demo

### 1.2 Analisis Kebutuhan & Desain Sistem

- 1.2.1 Elisitasi Kebutuhan & Penyusunan PRD
- 1.2.2 Perumusan Formula & Pembobotan Livability Index
- 1.2.3 Penetapan 12 Indikator & Sumber Datanya
- 1.2.4 Pemodelan Sistem (UML: Use Case, Activity Diagram)
- 1.2.5 Perancangan Skema Data Spasial & Struktur GeoJSON
- 1.2.6 Desain UI/UX Wireframe & Prototipe Interaktif Figma

### 1.3 Pengolahan Data Spasial (GIS Preprocessing)

- 1.3.1 Harmonisasi Koordinat (CRS) & Topologi Dataset Spasial
- 1.3.2 Penggantian Indikator yang Datanya Tidak Dapat Dipakai
- 1.3.3 Perhitungan Tutupan Vegetasi & Cakupan Layanan Faskes
- 1.3.4 Agregasi Data Atribut Indikator ke Level Kelurahan
- 1.3.5 Koreksi Koordinat Titik Fasilitas & Uji Titik dalam Poligon

### 1.4 Pengembangan Basis Data & Backend Service

- 1.4.1 Setup Database PostgreSQL/PostGIS & Import Layer GeoJSON
- 1.4.2 Pipeline Perhitungan Indeks dengan Skrip Python
- 1.4.3 Ekspor GeoJSON Statis & Simplifikasi Geometri
- 1.4.4 Endpoint Pembacaan Wilayah, Peringkat & Perbandingan

### 1.5 Pengembangan Front End WebGIS

- 1.5.1 Setup Layout Dashboard & Integrasi Map Engine (Leaflet)
- 1.5.2 Kontrol Layer Tematik & Basemap Switcher
- 1.5.3 Rendering Choropleth Map Livability Index
- 1.5.4 Modul Filter, Pencarian & Interaksi Klik Wilayah
- 1.5.5 Halaman Peringkat & Perbandingan Wilayah
- 1.5.6 Peta 3D Ekstrusi Berbasis Kanvas
- 1.5.7 Halaman Profil Wilayah, Statistik & Metodologi
- 1.5.8 Halaman Asisten Tanya Bogor

### 1.6 Pengujian, Deployment & Penutupan

- 1.6.1 Pengujian Fungsional Sistem & Akurasi Data Spasial
- 1.6.2 Deployment Sistem ke Cloud Hosting (Vercel)
- 1.6.3 Penyusunan Laporan Akhir & Final Product Demonstration

## Yang berubah dari WBS lama

### Kotak baru, enam buah

| Kotak | Mengapa ada |
|---|---|
| 1.2.3 Penetapan 12 Indikator & Sumber Datanya | Formula final memakai 12 indikator, dan penetapan sumber tiap indikator jadi pekerjaan tersendiri |
| 1.3.2 Penggantian Indikator yang Datanya Tidak Dapat Dipakai | Tiga CSV peta tematik berisi data identik, sehingga indikator air bersih dan lama sekolah harus diganti |
| 1.3.5 Koreksi Koordinat Titik Fasilitas & Uji Titik dalam Poligon | 69 titik diperiksa manual, 64 koordinat diganti, 4 dihapus, 1 dipertahankan |
| 1.4.3 Ekspor GeoJSON Statis & Simplifikasi Geometri | Aplikasi menyajikan berkas statis, bukan kueri basis data, sehingga ekspor jadi langkah wajib |
| 1.5.6 Peta 3D Ekstrusi Berbasis Kanvas | Halaman peta tiga dimensi ditulis sendiri di atas kanvas 2D |
| 1.5.7 dan 1.5.8 Halaman Profil/Statistik/Metodologi dan Asisten Tanya Bogor | Keduanya terbit dan tercatat sebagai task 4.8 dan 4.9 di MS Project |

### Kotak yang diganti isinya

| Lama | Baru | Alasan |
|---|---|---|
| 1.2.4 Perancangan Arsitektur Data Spasial & Skema ERD | 1.2.5 Perancangan Skema Data Spasial & Struktur GeoJSON | Tidak ada berkas ERD di repositori. Skemanya ada dalam bentuk 12 skrip SQL, dan struktur GeoJSON itulah yang benar-benar dirancang |
| 1.3.2 Analisis Spasial Buffer Jangkauan Faskes | 1.3.3 Perhitungan Tutupan Vegetasi & Cakupan Layanan Faskes | Hasil buffer tidak lagi dipanggil aplikasi, digantikan indikator cakupan yang dihitung dari kisi permukiman |
| 1.4.3 Implementasi Business Logic Kalkulasi Livability Index | 1.4.2 Pipeline Perhitungan Indeks dengan Skrip Python | Skor tidak pernah dihitung di dalam aplikasi. Angkanya hasil pengolahan di luar aplikasi yang masuk sebagai data statis |
| 1.4.2 dan 1.4.4 dua kotak endpoint terpisah | 1.4.4 Endpoint Pembacaan Wilayah, Peringkat & Perbandingan | Ketiganya dibangun sebagai satu set rute pembacaan |

### Kotak yang dihapus

1.3.3 Analisis Overlay Kesesuaian Penggunaan Lahan vs Pola Ruang keluar dari
WBS karena tidak ada di MS Project final. Pengolahannya tetap dikerjakan dan
hasilnya lengkap untuk 68 kelurahan di `gis/kesesuaian_kelurahan.csv`, tetapi
tidak diterbitkan sebagai fitur aplikasi. Kalau ingin tetap muncul, taruh
sebagai 1.3.6 dengan catatan bahwa keluarannya berhenti di berkas pengolahan.

## Satu hal yang perlu diputuskan

1.2.4 Pemodelan Sistem (UML) kubiarkan karena masih tercantum sebagai task 1.5
di MS Project. Di repositori tidak ada berkas UML, ERD, drawio, maupun puml.
Jadi pilihannya buat diagramnya, atau keluarkan kotak itu dari WBS supaya
rencana dan bukti tidak berbeda. Hal yang sama berlaku untuk 1.2.6 Figma.

## Jumlah

| Paket kerja | Lama | Baru |
|---|---|---|
| 1.1 Project Management & Inisiasi | 2 | 2 |
| 1.2 Analisis Kebutuhan & Desain Sistem | 5 | 6 |
| 1.3 Pengolahan Data Spasial | 4 | 5 |
| 1.4 Basis Data & Backend Service | 4 | 4 |
| 1.5 Front End WebGIS | 5 | 8 |
| 1.6 Pengujian, Deployment & Penutupan | 3 | 3 |
| Total | 23 | 28 |
