# Bahan slide Risk Management

Empat risiko dari `Risk-Register-Revisi-Kelompok3.docx`: R05, R11, R03, dan
R15. Diurutkan dari skor tertinggi.

## Judul dan subjudul

Judul: Risk Management

Subjudul: Risiko yang penyebabnya berada di luar kendali tim

## Teks tabel

Salin per sel. Susunan kolomnya sama seperti slide yang sudah ada.

| Risk ID | Risiko Prioritas | P × I / Level | Strategi & Aksi Utama |
|---|---|---|---|
| R05 | Data hanya satu periode dan belum ada penanggung jawab pembaruannya setelah mata kuliah selesai | 4 × 4 = 16 / High | Mitigate: cantumkan tahun data di tiap halaman berskor, tulis prosedur pembaruan di `gis/README.md` sampai bisa dijalankan orang luar tim |
| R11 | Monografi 68 kelurahan berisiko diisi tanpa sumber resmi karena profil kelurahan tidak tersedia daring | 3 × 5 = 15 / High | Avoid: tunda penerbitan monografi sampai ada sumber yang dapat ditunjuk, misalnya Kecamatan Dalam Angka terbitan BPS |
| R03 | Kuota gratis Gemini habis atau model ditarik tepat saat presentasi, sehingga halaman asisten berhenti menjawab | 3 × 3 = 9 / Medium | Mitigate: pertahankan jalur jawaban lokal yang membaca data proyek tanpa memanggil API, dan uji halaman asisten pagi hari presentasi |
| R15 | Pemerintah mengubah batas, memekarkan, atau menamai ulang kelurahan di Kota Bogor | 2 × 4 = 8 / Medium | Accept: periksa terbitan batas wilayah BPS setiap kali data diperbarui |

## Tiga kotak bawah

**Risk owner.** Muhamad Zaidan (GIS Developer, R05 dan R15), Vezajiva Arieesta
M. (System Analyst, R11), Radithya Dhiyaurrahman (Back End Programmer, R03).

**Pemicu.** BPS menerbitkan Kecamatan Dalam Angka periode baru (R05); muncul
usulan mengisi monografi dari sumber yang tidak dapat disebutkan namanya (R11);
permintaan ke Gemini dibalas galat kuota atau galat model tidak dikenal (R03);
terbit keputusan perubahan wilayah administratif Kota Bogor (R15).

**Kontingensi.** Pemberitahuan di halaman metodologi bahwa data berhenti pada
periode yang tertulis (R05); tampilkan angka indikator yang memang dimiliki
tanpa paragraf naratif (R11); demo asisten memakai pertanyaan seputar kelurahan
dan fasilitas yang dijawab jalur lokal tanpa API (R03); jalankan ulang pipeline
dengan berkas batas terbaru (R15).

## Mengapa empat ini

Penyebab keempatnya berada di luar kendali tim. Ketentuan paket gratis
ditetapkan Google, jadwal terbit data ditetapkan BPS, profil resmi kelurahan
memang tidak tersedia daring, dan perubahan wilayah administratif adalah
keputusan pemerintah. Tidak satu pun bisa diselesaikan dengan menulis kode yang
lebih baik, sehingga yang tersisa adalah memilih respons yang tepat.

Karena itu ketiga strategi respons muncul sekaligus di satu slide. R05 dan R03
memakai Mitigate karena penyebabnya tidak bisa dihapus tetapi dampaknya bisa
ditekan. R11 memakai Avoid karena pemicunya bisa dihilangkan dengan tidak
menerbitkan monografi sampai sumbernya ada. R15 memakai Accept karena
kemungkinannya kecil dan biaya menyiapkan penanganan khusus melebihi
manfaatnya.

Tiga dari empat menyangkut kebenaran angka yang ditampilkan ke publik, bukan
kelancaran sistem. Risiko sebuah atlas kelayakhunian memang lebih banyak ada di
datanya daripada di kodenya, dan slide ini menunjukkan tim menyadari itu.

## Catatan presenter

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

**R15.** Seluruh 68 baris data terikat pada kode wilayah yang berlaku saat data
diambil. Kemungkinan pemerintah mengubahnya kecil, tetapi kalau terjadi,
dampaknya menyentuh semua baris sekaligus. Diterima dengan pemantauan, karena
pipeline-nya memang dapat dijalankan ulang dengan berkas batas yang baru.

## Kalau ditanya kenapa bukan risiko berskor lebih tinggi

Register memuat 15 risiko terbuka dengan 4 berlevel High. Dua yang tidak masuk
slide ini adalah R04 soal keempat basemap yang berasal dari satu penyedia, dan
R06 soal kepemilikan akun hosting setelah semester berakhir. Keduanya siap
dipakai sebagai jawaban tambahan saat tanya jawab.

Kalau ditanya kenapa penomoran mulai dari R02, jawabannya R01 sudah ditutup
pada 30 November 2026 ketika direktori `app/admin` dihapus dari repositori.
Halaman admin itu sebelumnya terbit tanpa autentikasi.
