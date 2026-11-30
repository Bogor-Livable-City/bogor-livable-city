# Bahan slide Risk Management

Isi slide memuat risiko berlevel High dari
`Risk-Register-Revisi-Kelompok3.docx` yang masih dikelola. Jumlahnya empat.

## Teks tabel

Salin per sel. Susunan kolomnya sama seperti slide yang sudah ada.

| Risk ID | Risiko Prioritas | P × I / Level | Strategi & Aksi Utama |
|---|---|---|---|
| R04 | Keempat lapisan basemap berasal dari satu penyedia, Esri. Tidak ada penyedia cadangan di konfigurasi, sehingga perubahan ketentuan mematikan semua pilihan peta sekaligus | 4 × 4 = 16 / High | Mitigate: tambahkan sekurangnya satu penyedia tile dari pihak lain ke konfigurasi basemap, dan periksa tampilan peta sebelum tiap presentasi |
| R05 | Data hanya satu periode dan belum ada penanggung jawab pembaruannya setelah mata kuliah selesai | 4 × 4 = 16 / High | Mitigate: cantumkan tahun data di tiap halaman berskor, tulis prosedur pembaruan di `gis/README.md` |
| R06 | Kepemilikan akun Vercel dan organisasi GitHub belum disepakati untuk sesudah semester berakhir | 4 × 4 = 16 / High | Mitigate: jadikan minimal dua anggota pemilik organisasi GitHub sekaligus pemilik proyek Vercel |
| R11 | Monografi 68 kelurahan berisiko diisi tanpa sumber resmi karena profil kelurahan tidak tersedia daring | 3 × 5 = 15 / High | Avoid: tunda penerbitan monografi sampai ada sumber yang dapat ditunjuk, misalnya Kecamatan Dalam Angka BPS |

## Tiga kotak bawah

**Risk owner.** Nur Izza Yarismen (Front End, R04), Muhamad Zaidan (GIS, R05),
Muhammad Karel P. S. (Project Manager, R06), Vezajiva Arieesta M. (System
Analyst, R11).

**Pemicu.** Tile dibalas galat atau gambar pemberitahuan oleh penyedia (R04);
BPS menerbitkan Kecamatan Dalam Angka periode baru (R05); pemilik akun tidak
dapat dihubungi lebih dari dua pekan (R06); muncul usulan mengisi monografi
dari sumber yang tidak dapat disebutkan namanya (R11).

**Kontingensi.** Alihkan ke penyedia tile cadangan yang tidak memerlukan kunci
(R04); pemberitahuan di halaman metodologi bahwa data berhenti pada periode
yang tertulis (R05); anggota lain yang berstatus pemilik menghubungkan ulang
repositori ke proyek Vercel miliknya (R06); tampilkan angka indikator yang
memang dimiliki tanpa paragraf naratif (R11).

## Mengapa empat ini yang masuk slide

Batasnya skor, bukan selera. Skor 15 ke atas masuk kategori High, dan lima
risiko mencapainya dari 16 yang terdaftar.

Yang kelima, R01 soal halaman admin, tidak dibawa ke slide karena keputusannya
sudah diambil: modul itu tidak dipakai lagi dan tinggal dihapus. Risiko yang
responsnya sudah final bukan lagi bahan diskusi pengelolaan, dan slide risk
management akan lebih kuat bila berisi hal yang masih ditimbang.

Keempat sisanya masih terbuka pada hari presentasi, jadi kolom pemicu dan
kontingensinya benar-benar berlaku.

Pemiliknya berbeda-beda: R04 di Front End, R05 di GIS, R06 di Project Manager,
dan R11 di System Analyst. Satu slide itu sekaligus menunjukkan tanggung jawab
tersebar ke empat peran.

Kategorinya juga berbeda: ketergantungan pihak ketiga, data, organisasi, dan
integritas data. Register yang seluruh risikonya teknis biasanya berarti risiko
nonteknis belum dipikirkan, dan R06 adalah yang paling sering terlewat pada
proyek kuliah karena baru terasa setelah semester habis.

## Catatan presenter

**R04.** Ini satu-satunya risiko di slide yang sudah pernah terjadi dalam
bentuk lain pada proyek ini. CARTO mencabut basemap gratisnya di tengah
pengerjaan dan seluruh permintaan tile dibalas gambar pemberitahuan, sehingga
peta dasar kosong sampai penyedia diganti ke Esri. Masalahnya sekarang,
keempat lapisan peta berasal dari Esri saja, jadi kalau hal yang sama terulang,
tidak ada pilihan yang tersisa. P dinilai 4 karena polanya sudah terbukti satu
kali, bukan karena perkiraan.

**R05.** Skor dihitung di luar aplikasi lalu disimpan sebagai berkas statis.
Selama tidak ada yang ditunjuk untuk memperbaruinya, angka periode ini akan
tetap tampil pada tahun-tahun berikutnya seolah masih berlaku.

**R06.** Aplikasi terbit lewat akun yang dipegang anggota tim. Begitu semester
selesai dan tidak ada yang merawat, alamatnya mati dan hasil kerja satu
semester tidak bisa ditunjukkan lagi. Menambah pemilik kedua jauh lebih mudah
dilakukan sekarang daripada nanti.

**R11.** Profil resmi kelurahan tidak tersedia daring bahkan untuk kelurahan
yang paling terdokumentasi. Mengisi 68 paragraf berarti mengarang sebagian
besarnya, jadi bagian itu sengaja dikosongkan sampai sumbernya ada.

## Kalau ditanya risiko di luar slide

Dua jawaban cadangan yang paling kuat, keduanya berlevel Medium dengan skor 12.
Pertama, rute `/api/tanya` terbuka tanpa pembatas laju sehingga kuota Gemini
tim dapat dipakai pihak luar. Kedua, dokumen PRD menyatakan aplikasi terbit
tanpa variabel rahasia, padahal `GEMINI_API_KEY` sudah dipakai sejak halaman
Tanya Bogor jadi. Keduanya tidak masuk slide karena skornya di bawah ambang
High, bukan karena dianggap tidak penting.

Total registernya 16 risiko: 5 High, 9 Medium, 2 Low, dengan 11 Mitigate, 3
Accept, dan 2 Avoid.
