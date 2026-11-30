# Bahan slide progres

Isi untuk tiga section pada kartu progres. Seluruh angka diambil dari berkas
proyek, sumbernya dicantumkan di bagian akhir.

## Progres Utama

Lima sprint selesai dan aplikasi terbit di bogor-livable-city.vercel.app.
Indeks kelayakhunian 68 kelurahan tersusun dari 6 dimensi dan 12 indikator,
disajikan lewat tujuh halaman publik. Build produksi lolos 89 halaman.

## Kendala / Perubahan

Tiga CSV peta tematik ternyata berisi data identik, sehingga indikator air
bersih dan lama sekolah dibuang dan diganti indikator yang terisi penuh untuk
68 kelurahan.

Koreksi koordinat fasilitas: 69 titik diperiksa manual, 64 koordinat diganti, 4
dihapus, 1 dipertahankan. Hitung ulang menggeser peringkat 47 dari 68 kelurahan
dan memindahkan 7 kelurahan antarkelas.

## Keterkaitan rencana

Sembilan pekerjaan Sprint 4 selesai seluruhnya, termasuk peta 3D, halaman
metodologi, dan asisten Tanya Bogor. Deployment dijalankan pada 18 November di
Sprint 5 sesuai rencana, dan proyek ditutup 27 November sesuai baseline.
Dashboard admin dikeluarkan dari lingkup rilis.

## Dua koreksi atas kartu yang sekarang

Bagian Kendala menulis "Data faskes memerlukan koreksi". Dari 69 titik yang
diperiksa, 26 adalah fasilitas kesehatan dan 43 adalah sekolah, jadi
sebagiannya justru data sekolah. Cukup ganti menjadi "Data titik fasilitas".

Bagian Keterkaitan rencana menulis checklist Sprint 4 masih 0 persen dan
deployment belum dimulai. Keduanya sudah tidak berlaku. Seluruh pekerjaan
Sprint 4 selesai dan aplikasi sudah terbit.

## Pilihan lain untuk bagian Kendala

Pakai salah satu kalau ingin menonjolkan kejadian yang berbeda.

Penyedia basemap gratis dicabut di tengah pengerjaan. CARTO membalas seluruh
permintaan tile dengan gambar pemberitahuan sehingga peta dasar kosong.
Basemap dipindahkan ke Esri ArcGIS yang tidak memerlukan kunci.

Dashboard admin terbangun sepanjang 797 baris di enam halaman sebelum
diputuskan tidak dipakai, lalu dihapus dari repositori pada 30 November.

Dua cacat ditemukan menjelang rilis: fitur Point dan GeometryCollection
terselip pada jalan.geojson sehingga Leaflet menggambar marker rusak, dan titik
fasilitas tertimbun poligon karena berbagi z-index dengan pane choropleth.

## Sumber angka

| Angka | Berkas |
|---|---|
| 64 diganti, 4 dihapus, 1 dipertahankan, 69 titik diperiksa | `gis/koreksi-titik.csv` |
| 26 faskes dan 43 sekolah | `gis/koreksi-titik.csv`, kolom layer |
| Peringkat 47 dari 68 berubah, pergeseran terbesar 7 posisi | `gis/README.md` bagian Dampak koreksi koordinat |
| 7 kelurahan berpindah kelas | `gis/README.md`, bagian yang sama |
| 6 dimensi dan 12 indikator | `gis/metodologi-skor.md` |
| Build 89 halaman | PRD bagian 10, NFR-6 |
| Deployment 18 November, proyek tutup 27 November | MS Project, task 5.3 dan rentang proyek |
