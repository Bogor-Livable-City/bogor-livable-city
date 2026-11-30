# Bahan slide Risk Management

Isi di bawah diambil dari `Risk-Register-Revisi-Kelompok3.docx`, yaitu risiko
yang masih terbuka pada aplikasi yang sudah terbit dan pada pekerjaan yang
masih direncanakan. Risiko yang sudah selesai ditangani selama Sprint 1 sampai
Sprint 5 tidak dipakai di slide, karena tidak ada lagi yang bisa dikelola
darinya.

## Tabel untuk slide

Empat baris ini adalah seluruh risiko berlevel High.

| Risk ID | Risiko yang masih terbuka | P × I / Level | Strategi & aksi utama |
|---|---|---|---|
| R01 | Halaman admin dan lima turunannya terbit tanpa autentikasi. Form masuknya hanya memanggil router.push, kolom sandi terisi password123, dan tidak ada middleware | 4 × 4 = 16 / High | Avoid: hapus direktori `app/admin` dari repositori. Bila ingin disimpan sebagai bukti pekerjaan, pindahkan ke cabang yang tidak ikut terbit |
| R05 | Data hanya satu periode dan belum ada penanggung jawab pembaruannya setelah mata kuliah selesai | 4 × 4 = 16 / High | Mitigate: cantumkan tahun data di tiap halaman berskor, dan tulis prosedur pembaruan di `gis/README.md` sampai bisa dijalankan orang luar tim |
| R06 | Kepemilikan akun Vercel dan organisasi GitHub belum disepakati untuk sesudah semester berakhir | 4 × 4 = 16 / High | Mitigate: jadikan minimal dua anggota sebagai pemilik organisasi GitHub sekaligus pemilik proyek Vercel |
| R11 | Monografi 68 kelurahan berisiko diisi tanpa sumber resmi karena profil kelurahan tidak tersedia daring | 3 × 5 = 15 / High | Avoid: jangan terbitkan monografi sebelum teksnya berasal dari sumber yang dapat ditunjuk, misalnya Kecamatan Dalam Angka terbitan BPS |

## Tiga kotak bawah

**Risk owner.** Radithya Dhiyaurrahman (Back End, R01), Muhamad Zaidan (GIS,
R05), Muhammad Karel P. S. (Project Manager, R06), Vezajiva Arieesta M. (System
Analyst, R11).

**Pemicu.** Alamat `/admin` masih dibalas 200 oleh aplikasi yang terbit (R01);
BPS menerbitkan Kecamatan Dalam Angka periode baru (R05); satu-satunya pemilik
akun tidak dapat dihubungi lebih dari dua pekan (R06); muncul usulan mengisi
monografi dari sumber yang tidak dapat disebutkan namanya (R11).

**Kontingensi.** Pasang middleware yang membalas 404 untuk seluruh awalan
`/admin` sampai direktorinya dihapus (R01); pasang pemberitahuan di halaman
metodologi bahwa data berhenti pada periode yang tertulis (R05); anggota lain
yang berstatus pemilik menghubungkan ulang repositori ke proyek Vercel miliknya
(R06); tampilkan angka indikator yang memang dimiliki tanpa paragraf naratif
(R11).

## Slide ringkasan

| Strategi | Jumlah | Dipakai ketika |
|---|---|---|
| Mitigate | 11 | Penyebabnya tidak bisa dihapus, tetapi dampaknya bisa ditekan |
| Accept | 3 | Dampaknya terbatas dan biaya menanganinya melebihi manfaatnya |
| Avoid | 2 | Pemicunya bisa dihilangkan lewat keputusan lingkup atau arsitektur |

16 risiko terbuka: 4 High, 10 Medium, 2 Low.

## Dua belas risiko lainnya

Dipakai kalau slide-nya muat lebih banyak, atau sebagai cadangan jawaban saat
tanya jawab.

| ID | Risiko | Skor | Strategi |
|---|---|---|---|
| R02 | Rute `/api/tanya` terbuka tanpa pembatas laju, sehingga kuota Gemini tim bisa dipakai pihak luar | 12 · Medium | Mitigate |
| R03 | Kuota gratis Gemini habis tepat saat presentasi | 9 · Medium | Mitigate |
| R04 | Esri mengubah ketentuan basemap gratisnya seperti yang sudah dilakukan CARTO | 12 · Medium | Mitigate |
| R07 | Next.js 16.4.3 terkena advisory keamanan dan belum dinaikkan versinya | 12 · Medium | Mitigate |
| R08 | Tidak ada tes otomatis, hanya skrip lint | 12 · Medium | Mitigate |
| R09 | Ambang 500 ms pada NFR-3 belum pernah diukur | 12 · Medium | Mitigate |
| R10 | Bobot dan arah indikator ditetapkan tim tanpa validasi luar | 12 · Medium | Mitigate |
| R12 | 11 titik fasilitas di tepi batas dapat berpindah kelurahan | 6 · Low | Accept |
| R13 | Rute `/sensitivitas` dan berkas tak terpakai masih ikut terbit | 6 · Low | Mitigate |
| R14 | PRD menyatakan aplikasi tanpa variabel rahasia, padahal GEMINI_API_KEY ada | 12 · Medium | Mitigate |
| R15 | Batas atau nama kelurahan berubah karena keputusan pemerintah | 8 · Medium | Accept |
| R16 | Paket Hobby Vercel melampaui batas atau dinilai di luar ketentuan | 8 · Medium | Accept |

## Urutan penanganan

R01 didahulukan karena satu-satunya risiko yang sudah terbuka sekarang dan
dapat ditutup dalam hitungan menit. R02 menyusul karena menyangkut kunci
berbayar milik tim dan perbaikannya hanya menambah beberapa baris pada satu
route handler. R06 perlu selesai sebelum semester berakhir, karena setelah itu
akan lebih sulit mengumpulkan anggota untuk menambah pemilik akun. R05 dan R11
dikerjakan sebelum aplikasi dipromosikan lebih luas, karena keduanya menyangkut
kebenaran yang ditampilkan ke publik.
