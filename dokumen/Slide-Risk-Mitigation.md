# Bahan slide Risk Management

Empat risiko dari `Risk-Register-Revisi-Kelompok3.docx`: R04, R05, R11, dan
R03. Diurutkan dari skor tertinggi.

## Judul dan subjudul

Judul: Risk Management

Subjudul: Risiko yang penyebabnya berada di luar kendali tim

## Teks tabel

Salin per sel. Susunan kolomnya sama seperti slide yang sudah ada.

| Risk ID | Risiko Prioritas | P × I / Level | Strategi & Aksi Utama |
|---|---|---|---|
| R04 | Keempat lapisan basemap berasal dari satu penyedia, Esri. Tidak ada cadangan di konfigurasi, sehingga perubahan ketentuan mematikan semua pilihan peta sekaligus | 4 × 4 = 16 / High | Mitigate: tambahkan sekurangnya satu penyedia tile dari pihak lain ke konfigurasi basemap, dan periksa tampilan peta sebelum tiap presentasi |
| R05 | Data hanya satu periode dan belum ada penanggung jawab pembaruannya setelah mata kuliah selesai | 4 × 4 = 16 / High | Mitigate: cantumkan tahun data di tiap halaman berskor, tulis prosedur pembaruan di `gis/README.md` sampai bisa dijalankan orang luar tim |
| R11 | Monografi 68 kelurahan berisiko diisi tanpa sumber resmi karena profil kelurahan tidak tersedia daring | 3 × 5 = 15 / High | Avoid: tunda penerbitan monografi sampai ada sumber yang dapat ditunjuk, misalnya Kecamatan Dalam Angka terbitan BPS |
| R03 | Kuota gratis Gemini habis atau model ditarik tepat saat presentasi, sehingga halaman asisten berhenti menjawab | 3 × 3 = 9 / Medium | Mitigate: pertahankan jalur jawaban lokal yang membaca data proyek tanpa memanggil API, dan uji halaman asisten pagi hari presentasi |

## Tiga kotak bawah

**Risk owner.** Nur Izza Yarismen (Front End Programmer, R04), Muhamad Zaidan
(GIS Developer, R05), Vezajiva Arieesta M. (System Analyst, R11), Radithya
Dhiyaurrahman (Back End Programmer, R03).

**Pemicu**

    R04  Tile dibalas galat atau gambar pemberitahuan
    R05  BPS menerbitkan data periode baru
    R11  Monografi hendak diisi tanpa sumber resmi
    R03  Permintaan Gemini dibalas galat kuota

**Kontingensi**

    R04  Pindah ke penyedia tile cadangan
    R05  Tandai periode data di halaman metodologi
    R11  Tampilkan angka indikator saja, tanpa narasi
    R03  Demo pakai pertanyaan yang dijawab jalur lokal

Kalau masih kepanjangan, pakai versi satu baris berikut.

    Pemicu       Tile gagal dimuat · data periode baru terbit ·
                 monografi tanpa sumber · kuota Gemini habis
    Kontingensi  Ganti penyedia tile · tandai periode data ·
                 tampilkan angka saja · demo lewat jalur lokal

Kotak Risk owner juga bisa diringkas jadi peran saja bila ruangnya kurang:
Front End (R04), GIS Developer (R05), System Analyst (R11), Back End (R03).

## Mengapa empat ini

Penyebab keempatnya berada di luar kendali tim. Ketentuan layanan tile
ditetapkan Esri, ketentuan paket gratis ditetapkan Google, jadwal terbit data
ditetapkan BPS, dan profil resmi kelurahan memang tidak tersedia daring. Tidak
satu pun bisa diselesaikan dengan menulis kode yang lebih baik, sehingga yang
tersisa adalah memilih respons yang tepat untuk tiap penyebab.

Tiga dari empat berlevel High, dan ketiganya adalah risiko High tertinggi di
register. R03 ditambahkan meski berlevel Medium karena menyangkut halaman yang
akan ditunjukkan saat demo berlangsung.

Pemiliknya berbeda-beda, satu per peran: Front End, GIS Developer, System
Analyst, dan Back End. Satu slide itu sekaligus menunjukkan tanggung jawab
tersebar ke seluruh tim, bukan menumpuk pada satu orang.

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
tetap tampil pada tahun-tahun berikutnya seolah masih berlaku. Responsnya
menekan dampak, yaitu memberi tahu pembaca tahun datanya, bukan berpura-pura
data selalu terbaru.

**R11.** Profil resmi kelurahan tidak tersedia daring bahkan untuk kelurahan
yang paling terdokumentasi seperti Batutulis. Mengisi 68 paragraf berarti
mengarang sebagian besarnya, jadi bagian itu sengaja dikosongkan. Ini contoh
Avoid yang paling jelas: pemicunya dihapus, bukan dikurangi.

**R03.** Halaman Tanya Bogor punya dua jalur jawaban. Jalur lokal membaca data
proyek sendiri dan tidak memanggil API sama sekali, sedangkan Gemini hanya
dipakai untuk pertanyaan yang tidak terjawab dari data itu. Kalau kuotanya
habis, halaman tetap menjawab pertanyaan seputar kelurahan dan fasilitas.

## Kalau ditanya risiko di luar slide

Register memuat 15 risiko terbuka dengan 4 berlevel High. Satu yang berlevel
High dan tidak masuk slide adalah R06, soal kepemilikan akun Vercel dan
organisasi GitHub yang belum disepakati untuk sesudah semester berakhir. Itu
jawaban tambahan yang paling siap dipakai saat tanya jawab, disusul R02 soal
rute `/api/tanya` yang terbuka tanpa pembatas laju.

Kalau ditanya kenapa penomoran register mulai dari R02, jawabannya R01 sudah
ditutup pada 30 November 2026 ketika direktori `app/admin` dihapus dari
repositori. Halaman admin itu sebelumnya terbit tanpa autentikasi.
