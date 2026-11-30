# Bahan slide Batasan & Output Utama

Isi untuk empat kotak. Tiap butir diambil dari keadaan proyek pada 30 November
2026, bukan dari rencana awal.

## In scope

- Peta 2D choropleth & 3D ekstrusi (68 kelurahan)
- Layer jalan, titik faskes & sekolah
- Statistik kota, peringkat, perbandingan, profil & metodologi
- Asisten Tanya Bogor, menjawab dari data proyek

## Out of Scope

- Survei primer & data deret waktu (>1 periode)
- Akun pengguna, login, dan admin CRUD
- Basis data saat aplikasi berjalan; seluruh layer statis
- Monografi naratif 68 kelurahan, sumber resminya belum ada

## Deliverables

- WebGIS Ruang Bogor terbit di Vercel, repositori di organisasi GitHub tim
- Pipeline spasial: ogr2ogr/QGIS, 12 skrip SQL PostGIS, Python, keluaran GeoJSON statis
- Dokumen: PRD, metodologi skor, risk register, laporan akhir, baseline MS Project

## Stakeholder

- Sponsor: Dr. Sofiyanti Indriasari (Dosen Pengampu MPTI)
- Internal: Tim Pengembang Kelompok 3, lima peran
- Pengguna: Warga, peneliti & perencana wilayah Kota Bogor

## Tiga koreksi atas kartu yang sekarang

Deliverables menyebut "diagram UML/ERD". Tidak ada berkas UML maupun ERD di
repositori, jadi kalau diminta menunjukkannya tidak ada yang bisa dibuka. Yang
memang ada adalah skema basis datanya dalam bentuk 12 berkas SQL di `gis/sql/`,
dan itu yang dipakai sebagai gantinya. Pilihan lain: buat ERD-nya dulu dari
berkas SQL itu, lalu klaim lama bisa dipertahankan.

In scope belum menyebut asisten Tanya Bogor, padahal halamannya terbit dan
tercatat di MS Project sebagai task 4.9. Itu fitur yang paling membedakan
produk ini dari atlas peta biasa, sayang kalau tidak disebut.

Out of Scope belum menyebut keputusan arsitektur yang paling menentukan, yaitu
aplikasi tidak memakai basis data saat berjalan. Keputusan itu yang membuat
biaya hosting nol, tidak ada kredensial yang terbit, dan admin CRUD tidak
mungkin ada. Satu butir itu menjelaskan tiga hal sekaligus.

## Kalau kotaknya cuma muat tiga butir

In scope: gabungkan butir ketiga dan keempat menjadi "Statistik kota,
peringkat, perbandingan, profil, metodologi & asisten Tanya Bogor".

Out of Scope: buang butir monografi, karena yang paling sering ditanyakan
adalah akun pengguna dan basis data.

## Sumber

| Butir | Berkas |
|---|---|
| 68 kelurahan, 6 dimensi, 12 indikator | `gis/metodologi-skor.md` |
| Tidak ada UML maupun ERD | hasil pencarian `*uml*`, `*erd*`, `*diagram*`, `*.drawio`, `*.puml` di repositori |
| 12 skrip SQL PostGIS | `gis/sql/` |
| Halaman asisten terbit | `app/asisten/page.tsx`, `app/api/tanya/route.ts`, MS Project task 4.9 |
| Tanpa basis data saat berjalan | PRD bagian 5 |
| Nama sponsor | Project Charter, bagian Project Sponsor |
