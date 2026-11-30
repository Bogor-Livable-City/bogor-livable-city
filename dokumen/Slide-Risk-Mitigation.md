# Bahan slide Risk Management

Isi slide hanya memuat risiko berlevel High dari
`Risk-Register-Revisi-Kelompok3.docx`. Jumlahnya empat, dan keempatnya masih
terbuka.

## Teks tabel

Salin per sel. Susunan kolomnya sama seperti slide yang sudah ada.

| Risk ID | Risiko Prioritas | P × I / Level | Strategi & Aksi Utama |
|---|---|---|---|
| R01 | Halaman admin terbit tanpa autentikasi. Alamat `/admin` dapat dibuka langsung tanpa melewati form masuk | 4 × 4 = 16 / High | Avoid: hapus direktori `app/admin` dari repositori, pindahkan ke cabang yang tidak ikut terbit |
| R05 | Data hanya satu periode dan belum ada penanggung jawab pembaruannya setelah mata kuliah selesai | 4 × 4 = 16 / High | Mitigate: cantumkan tahun data di tiap halaman berskor, tulis prosedur pembaruan di `gis/README.md` |
| R06 | Kepemilikan akun Vercel dan organisasi GitHub belum disepakati untuk sesudah semester berakhir | 4 × 4 = 16 / High | Mitigate: jadikan minimal dua anggota pemilik organisasi GitHub sekaligus pemilik proyek Vercel |
| R11 | Monografi 68 kelurahan berisiko diisi tanpa sumber resmi karena profil kelurahan tidak tersedia daring | 3 × 5 = 15 / High | Avoid: tunda penerbitan monografi sampai ada sumber yang dapat ditunjuk, misalnya Kecamatan Dalam Angka BPS |

## Tiga kotak bawah

**Risk owner.** Radithya Dhiyaurrahman (Back End, R01), Muhamad Zaidan (GIS,
R05), Muhammad Karel P. S. (Project Manager, R06), Vezajiva Arieesta M. (System
Analyst, R11).

**Pemicu.** Alamat `/admin` masih dibalas 200 oleh aplikasi yang terbit (R01);
BPS menerbitkan Kecamatan Dalam Angka periode baru (R05); pemilik akun tidak
dapat dihubungi lebih dari dua pekan (R06); muncul usulan mengisi monografi
dari sumber yang tidak dapat disebutkan namanya (R11).

**Kontingensi.** Middleware membalas 404 untuk seluruh awalan `/admin` sampai
direktorinya dihapus (R01); pemberitahuan di halaman metodologi bahwa data
berhenti pada periode yang tertulis (R05); anggota lain yang berstatus pemilik
menghubungkan ulang repositori ke proyek Vercel miliknya (R06); tampilkan angka
indikator yang memang dimiliki tanpa paragraf naratif (R11).

## Mengapa empat ini yang masuk slide

Batasnya skor, bukan selera. Skor 15 ke atas masuk kategori High, dan hanya
empat risiko yang mencapainya dari 16 yang terdaftar. Tidak ada risiko yang
dipilih karena menarik diceritakan.

Keempatnya masih terbuka pada hari presentasi. Slide risk management yang
berisi masalah yang sudah selesai akan mengundang pertanyaan tentang apa yang
sebenarnya sedang dikelola, karena risiko yang sudah lewat tidak punya pemicu
maupun kontingensi yang berlaku.

Pemiliknya berbeda-beda. R01 di Back End, R05 di GIS, R06 di Project Manager,
dan R11 di System Analyst. Satu slide itu sekaligus menunjukkan tanggung jawab
tersebar ke empat peran, bukan menumpuk pada satu orang.

Kategorinya juga berbeda: keamanan, data, organisasi, dan integritas data.
Register yang seluruh risikonya teknis biasanya berarti risiko nonteknis belum
dipikirkan, dan R06 adalah contoh yang paling sering terlewat pada proyek
kuliah karena baru terasa setelah semester habis.

## Catatan presenter

Satu sampai dua kalimat per risiko, cukup untuk dibacakan.

**R01.** Form masuk pada halaman admin hanya mengarahkan pengguna ke dasbor
tanpa memeriksa apa pun, dan tidak ada middleware yang menjaga rutenya.
Responsnya Avoid, karena halaman itu memang sudah dikeluarkan dari lingkup
rilis sejak awal, sehingga penyebabnya bisa dihapus, bukan sekadar dikurangi.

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

Jawaban cadangan yang paling kuat adalah R02, skor 12 dan berlevel Medium: rute
`/api/tanya` terbuka tanpa pembatas laju, sehingga kuota Gemini tim dapat
dipakai pihak luar. Risiko itu tidak masuk slide karena skornya di bawah ambang
High, bukan karena tidak dianggap penting.

Total registernya 16 risiko: 4 High, 10 Medium, 2 Low, dengan 11 Mitigate, 3
Accept, dan 2 Avoid.
