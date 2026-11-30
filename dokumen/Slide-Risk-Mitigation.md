# Bahan slide Risk Management

Empat risiko dari `Risk-Register-Revisi-Kelompok3.docx`: RT03, RT04, RT10, dan
RT02. Diurutkan dari skor tertinggi.

## Judul dan subjudul

Judul: Risk Management

Subjudul: Risiko yang penyebabnya berada di luar kendali tim

## Teks tabel

Salin per sel. Susunan kolomnya sama seperti slide yang sudah ada.

| Risk ID | Risiko Prioritas | P × I / Level | Strategi & Aksi Utama |
|---|---|---|---|
| RT03 | Keempat lapisan basemap berasal dari satu penyedia, Esri. Tidak ada cadangan di konfigurasi, sehingga perubahan ketentuan mematikan semua pilihan peta sekaligus | 4 × 4 = 16 / High | Mitigate: tambahkan sekurangnya satu penyedia tile dari pihak lain ke konfigurasi basemap, dan periksa tampilan peta sebelum tiap presentasi |
| RT04 | Data hanya satu periode dan belum ada penanggung jawab pembaruannya setelah mata kuliah selesai | 4 × 4 = 16 / High | Mitigate: cantumkan tahun data di tiap halaman berskor, tulis prosedur pembaruan di `gis/README.md` sampai bisa dijalankan orang luar tim |
| RT10 | Monografi 68 kelurahan berisiko diisi tanpa sumber resmi karena profil kelurahan tidak tersedia daring | 3 × 5 = 15 / High | Avoid: tunda penerbitan monografi sampai ada sumber yang dapat ditunjuk, misalnya Kecamatan Dalam Angka terbitan BPS |
| RT02 | Kuota gratis Gemini habis atau model ditarik tepat saat presentasi, sehingga halaman asisten berhenti menjawab | 3 × 3 = 9 / Medium | Mitigate: pertahankan jalur jawaban lokal yang membaca data proyek tanpa memanggil API, dan uji halaman asisten pagi hari presentasi |

## Tiga kotak bawah

**Risk owner.** Nur Izza Yarismen (Front End Programmer, RT03), Muhamad Zaidan
(GIS Developer, RT04), Vezajiva Arieesta M. (System Analyst, RT10), Radithya
Dhiyaurrahman (Back End Programmer, RT02).

**Pemicu**

    RT03  Tile dibalas galat atau gambar pemberitahuan
    RT04  BPS menerbitkan data periode baru
    RT10  Monografi hendak diisi tanpa sumber resmi
    RT02  Permintaan Gemini dibalas galat kuota

**Kontingensi**

    RT03  Pindah ke penyedia tile cadangan
    RT04  Tandai periode data di halaman metodologi
    RT10  Tampilkan angka indikator saja, tanpa narasi
    RT02  Demo pakai pertanyaan yang dijawab jalur lokal

Kalau masih kepanjangan, pakai versi satu baris berikut.

    Pemicu       Tile gagal dimuat · data periode baru terbit ·
                 monografi tanpa sumber · kuota Gemini habis
    Kontingensi  Ganti penyedia tile · tandai periode data ·
                 tampilkan angka saja · demo lewat jalur lokal

Kotak Risk owner juga bisa diringkas jadi peran saja bila ruangnya kurang:
Front End (RT03), GIS Developer (RT04), System Analyst (RT10), Back End (RT02).

## Mengapa empat ini

Penyebab keempatnya berada di luar kendali tim. Ketentuan layanan tile
ditetapkan Esri, ketentuan paket gratis ditetapkan Google, jadwal terbit data
ditetapkan BPS, dan profil resmi kelurahan memang tidak tersedia daring. Tidak
satu pun bisa diselesaikan dengan menulis kode yang lebih baik, sehingga yang
tersisa adalah memilih respons yang tepat untuk tiap penyebab.

Tiga dari empat berlevel High, dan ketiganya adalah risiko High tertinggi di
register. RT02 ditambahkan meski berlevel Medium karena menyangkut halaman yang
akan ditunjukkan saat demo berlangsung.

Pemiliknya berbeda-beda, satu per peran: Front End, GIS Developer, System
Analyst, dan Back End. Satu slide itu sekaligus menunjukkan tanggung jawab
tersebar ke seluruh tim, bukan menumpuk pada satu orang.

## Catatan presenter

**RT03.** Ini satu-satunya risiko di slide yang sudah pernah terjadi dalam
bentuk lain pada proyek ini. CARTO mencabut basemap gratisnya di tengah
pengerjaan dan seluruh permintaan tile dibalas gambar pemberitahuan, sehingga
peta dasar kosong sampai penyedia diganti ke Esri. Masalahnya sekarang,
keempat lapisan peta berasal dari Esri saja, jadi kalau hal yang sama terulang,
tidak ada pilihan yang tersisa. P dinilai 4 karena polanya sudah terbukti satu
kali, bukan karena perkiraan.

**RT04.** Skor dihitung di luar aplikasi lalu disimpan sebagai berkas statis.
Selama tidak ada yang ditunjuk untuk memperbaruinya, angka periode ini akan
tetap tampil pada tahun-tahun berikutnya seolah masih berlaku. Responsnya
menekan dampak, yaitu memberi tahu pembaca tahun datanya, bukan berpura-pura
data selalu terbaru.

**RT10.** Profil resmi kelurahan tidak tersedia daring bahkan untuk kelurahan
yang paling terdokumentasi seperti Batutulis. Mengisi 68 paragraf berarti
mengarang sebagian besarnya, jadi bagian itu sengaja dikosongkan. Ini contoh
Avoid yang paling jelas: pemicunya dihapus, bukan dikurangi.

**RT02.** Halaman Tanya Bogor punya dua jalur jawaban. Jalur lokal membaca data
proyek sendiri dan tidak memanggil API sama sekali, sedangkan Gemini hanya
dipakai untuk pertanyaan yang tidak terjawab dari data itu. Kalau kuotanya
habis, halaman tetap menjawab pertanyaan seputar kelurahan dan fasilitas.

## Kalau ditanya risiko di luar slide

Register memuat 15 risiko terbuka dengan 4 berlevel High. Satu yang berlevel
High dan tidak masuk slide adalah RT05, soal kepemilikan akun Vercel dan
organisasi GitHub yang belum disepakati untuk sesudah semester berakhir. Itu
jawaban tambahan yang paling siap dipakai saat tanya jawab, disusul RT01 soal
rute `/api/tanya` yang terbuka tanpa pembatas laju.

Kalau ditanya kenapa nomornya berawalan RT dan bukan R biasa: awalan itu
dipakai supaya tidak tertukar dengan R01 sampai R14 pada Risk Register versi 9
tertanggal 9 November 2026, yang dirujuk Bab 3 laporan akhir. Versi 9 mencatat
risiko selama proyek berjalan, sedangkan register RT melanjutkannya dengan
risiko yang masih terbuka setelah proyek ditutup. Keduanya dokumen berbeda,
bukan dua versi dari daftar yang sama.

Satu risiko sempat terdaftar lalu ditutup sebelum register ini terbit, yaitu
halaman admin yang terbit tanpa autentikasi. Risiko itu hilang pada 30 November
2026 ketika direktori `app/admin` dihapus dari repositori.
