# Bab 3 Risk & Quality Management, tabel pengganti

Isi diambil dari `Risk-Register-Revisi-Kelompok3.docx`, register yang mendaftar
risiko masih terbuka pada keadaan kode 30 November 2026.

## Kalimat pembuka bab

Bab ini menyatakan Risk Register Ruang Bogor tertanggal 30 November 2026 beserta Risk
Response Plan yang menyertainya. Register mendaftar risiko yang masih terbuka pada
aplikasi yang sudah terbit dan pada pekerjaan yang masih direncanakan, bernomor RT01
sampai RT15. Register lengkap beserta strategi responsnya ada pada Lampiran B dan C,
sedangkan Risk Management Plan tingkat proyek ada pada Lampiran D.

## 3.2 Ringkasan Risk Register

Register mencatat 15 risiko dari 10 kategori dengan komposisi 4 High, 11 Medium, dan
0 Low. Tabel berikut menampilkan keempat risiko berlevel High. Penyebab keempatnya
berada di luar kendali tim: ketentuan layanan tile ditetapkan Esri, jadwal terbit data
ditetapkan BPS, kepemilikan akun bergantung pada kesepakatan setelah semester berakhir,
dan profil resmi kelurahan memang tidak tersedia daring.

Tabel 3.1. Risiko prioritas (High)

| Risk ID | Kategori | Risk Event | P | I | Skor / Level | Risk Owner |
|---|---|---|---|---|---|---|
| RT03 | Pihak ketiga | Esri membatasi kuota atau mensyaratkan kunci untuk tile yang sekarang dipakai bebas. | 4 | 4 | 16 / High | Nur Izza Yarismen (Front End Programmer) |
| RT04 | Data | Data periode 2025 tetap tampil pada tahun-tahun berikutnya tanpa ada yang memperbarui. | 4 | 4 | 16 / High | Muhamad Zaidan (GIS Developer) |
| RT05 | Organisasi | Pemegang akun berhenti merawat, lulus, atau akunnya menjadi tidak aktif. | 4 | 4 | 16 / High | Muhammad Karel Putra S. (Project Manager) |
| RT10 | Integritas data | Monografi 68 kelurahan diisi dari penalaran atau keluaran model bahasa karena sumbernya tidak ditemukan. | 3 | 5 | 15 / High | Vezajiva Arieesta M. (System Analyst) |

## 3.3 Risk Response Plan

Strategi untuk kelima belas risiko terbagi menjadi 11 Mitigate, 3 Accept, dan 1 Avoid.
Tidak ada yang ditransfer, karena pada proyek perkuliahan tidak ada pihak lain yang
menanggung konsekuensinya. Satu-satunya risiko yang dihindari adalah RT10, yaitu dengan
tidak menerbitkan monografi sampai sumber resminya ada, sehingga pemicunya hilang dan
bukan sekadar berkurang.

Tabel 3.2. Ringkasan Risk Response Plan untuk risiko High

| Risk ID | Strategi | Tindakan preventif utama | Trigger | Contingency |
|---|---|---|---|---|
| RT03 | Mitigate | Simpan sekurang-kurangnya satu penyedia tile dari pihak lain di konfigurasi basemap supaya ada pilihan yang tetap hidup. Periksa tampilan peta setiap kali aplikasi akan dipresentasikan. | Tile dibalas galat atau gambar pemberitahuan dari penyedia. | Alihkan ke penyedia cadangan yang tidak memerlukan kunci, lalu umumkan perubahannya di halaman metodologi. |
| RT04 | Mitigate | Cantumkan tahun data pada setiap halaman yang menampilkan skor. Tulis prosedur pembaruan di gis/README.md sampai dapat dijalankan orang di luar tim. | BPS menerbitkan Kecamatan Dalam Angka periode baru. | Bila tidak ada yang memperbarui, pasang pemberitahuan di halaman metodologi bahwa data berhenti pada periode yang tertulis. |
| RT05 | Mitigate | Jadikan minimal dua anggota sebagai pemilik organisasi GitHub sekaligus pemilik proyek Vercel. Catat penanggung jawabnya di README. | Satu-satunya pemilik akun tidak dapat dihubungi lebih dari dua pekan. | Anggota lain yang berstatus pemilik menghubungkan ulang repositori ke proyek Vercel miliknya. |
| RT10 | Avoid | Jangan terbitkan monografi sebelum teksnya berasal dari sumber yang dapat ditunjuk, misalnya Kecamatan Dalam Angka terbitan BPS Kota Bogor. Biarkan bagian itu kosong selama sumbernya belum ada. | Muncul usulan mengisi monografi dari sumber yang tidak dapat disebutkan namanya. | Tampilkan angka indikator yang memang dimiliki, tanpa paragraf naratif. |

Kategori yang dipakai: Biaya, Data, Dokumentasi, Integritas data, Keamanan, Kualitas, Lingkup, Organisasi, Pihak ketiga, Teknis.

## Bagian lain yang ikut berubah

Mengganti dua tabel saja membuat laporan bertentangan dengan dirinya sendiri. Berikut
yang perlu menyusul, berurutan dari yang paling terlihat.

| Letak | Isi lama | Yang benar sekarang |
|---|---|---|
| Ringkasan Eksekutif | Risk Register versi 9, 14 risiko dari 8 kategori, 6 High, 7 Medium, 1 Low | Register 30 November 2026, 15 risiko dari 10 kategori, 4 High, 11 Medium, 0 Low |
| Ringkasan Eksekutif | Dua risiko tertinggi R01 skor 20 dan R11 skor 15 | Tiga risiko berskor 16 yaitu RT03, RT04, RT05, lalu RT10 berskor 15 |
| Pembuka Bab 3 | Register versi 9 tertanggal 9 November 2026, R01 sampai R14 | Register 30 November 2026, RT01 sampai RT15 |
| 3.2 paragraf | Enam risiko tertinggi, tiga di antaranya mengancam jadwal lewat jalur yang sama | Empat risiko tertinggi, penyebab keempatnya di luar kendali tim |
| 3.2 paragraf penutup | Keterkaitan dengan WBS lewat R02, R11, R08, R01, R04, R14 | Perlu ditulis ulang; register baru tidak memetakan risiko ke work package |
| 3.3 paragraf | Tiga risiko yang dihindari: R12, R13, R14 | Satu risiko yang dihindari: RT10 |
| 3.3 paragraf residual | Estimasi residual keenam risiko High | Register baru tidak memiliki kolom residual. Hapus paragrafnya, atau tim menetapkan angka residual baru |
| 3.5 Analisis Keterkaitan | Dibangun di atas R09 dan R02 versi 9 | Perlu ditulis ulang. Padanan terdekatnya RT07 soal tidak adanya tes otomatis dan RT09 soal bobot tanpa validasi luar |
| Tabel 5.1 baris M3 | 14 risiko, Risk Register mencapai versi 9 pada 9 November 2026 | 15 risiko, register diperbarui 30 November 2026 |
| Lampiran B dan C | Register lengkap R01 sampai R14 | Ganti dengan RT01 sampai RT15 dari dokumen register |

## Satu keputusan yang sudah kuambil

Bab 3.1 menetapkan skala Low 1 sampai 5, Medium 6 sampai 14, dan High 15 sampai 25.
Register sebelumnya memakai Low sampai 6, sehingga RT11 dan RT12 yang berskor 6 terbaca
Low. Ambangnya kusamakan dengan Bab 3.1 karena itu aturan yang dipakai praktikum, dan
akibatnya tidak ada lagi risiko berlevel Low. Kalau tim lebih suka mempertahankan Low
sampai 6, yang perlu diubah justru kalimat skala di Bab 3.1.
