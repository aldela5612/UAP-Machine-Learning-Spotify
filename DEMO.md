# Demo praktikum · NadaScope

**Pembukaan (20 detik)**

“Saya membuat NadaScope untuk menjawab dua pertanyaan. Dari karakteristik audio, genre apa yang paling mungkin? Lalu, lagu lain mana yang punya karakter serupa? Sistem berjalan di browser dan menggunakan metadata Spotify dari Hugging Face.”

**Studio (1 menit)**

Cari Glimpse of Us oleh Joji. Tunjukkan genre katalog dan tiga skor tertinggi. Prediksi berbeda dari katalog tetap perlu ditunjukkan. Coba juga As It Was oleh Harry Styles. Product MLP memprediksi Latin walau label katalog Pop. Ini contoh nyata keterbatasan klasifikasi. Ubah energi sambil menjaga 12 fitur lain. Lihat perubahan skor dan enam rekomendasi. Tekan Atur ulang, buka sensitivitas, lalu bandingkan model pada lagu yang sama.

**Rekomendasi (35 detik)**

Pilih satu keluarga genre, amati perubahan kandidat, klik kartu untuk menjadikannya acuan baru. Simpan satu lagu dan buka Tersimpan. Jarak kecil menandakan kedekatan karakter audio. Nilai itu tidak mewakili peluang pendengar menyukai lagu.

**Evaluasi (45 detik)**

“Data bersih berisi 62.685 lagu dan 13 masukan. Model dasar meneruskan fitur lapis kedua, residual menjumlahkannya dengan lapis pertama, dan Product memakai perkalian antarlapis. Macro F1 memberi bobot yang sama pada setiap keluarga. Product MLP dipilih pada validasi, lalu diuji pada 9.403 lagu dengan akurasi 52,43%. Model biasa mendapat 52,62% pada uji, tetapi saya tidak memilih ulang berdasarkan hasil itu.”

**Membaca grafik (30 detik)**

Tunjukkan [grafik validasi](analysis/validasi.png). “Titik merah menunjukkan F1 makro tertinggi Product MLP pada epoch ke-35. Skor ketiga model berdekatan. Saya memakai F1 makro karena jumlah lagu tiap genre berbeda dan saya ingin setiap genre memiliki bobot yang sama dalam penilaian.”

Lanjutkan ke [matriks kesalahan](analysis/matriks.png). “Saya baca baris keenam, yaitu Jazz / Soul. Sebanyak 140 lagu dikenali dengan benar, sedangkan 99 lagu diprediksi sebagai Pop. Dari sini terlihat jenis kesalahan yang tidak bisa diketahui hanya dari angka akurasi.”

## Pertanyaan latihan

- **Mengapa bukan 114 kelas?** Sejumlah label menunjukkan negara atau suasana. Ada pula lagu dengan beberapa label. Saya menetapkan sembilan keluarga secara manual, menyisihkan konflik, dan mengakui bahwa hasilnya berlaku pada definisi ini saja.
- **Bagaimana mencegah kebocoran?** ID dan vektor identik dipisahkan lewat deduplikasi sebelum split. Standardisasi dan bobot kelas memakai train. Judul, artis, popularitas dan label tidak masuk jaringan.
- **Apakah rekomendasi menggunakan deep learning?** Klasifikasinya menggunakan tiga jaringan saraf. Rekomendasi memakai jarak fitur audio. Keduanya menggunakan profil yang sama sehingga kesalahan prediksi tidak mengunci kandidat.
- **Mengapa akurasi sedang?** Sebagian genre saling beririsan pada fitur numerik. Audio mentah, lirik dan konteks budaya tidak tersedia sebagai masukan. Jangan mengklaim kesalahan pasti disebabkan oleh satu faktor.
- **Bagaimana web bekerja?** Python melatih model. JavaScript memuat bobot dan menjalankan perhitungan yang sama di browser. Tidak perlu server inferensi, login Spotify atau instalasi Python untuk demo.
- **Apa batasannya?** Katalog tidak diperbarui langsung. Tidak ada uji kepuasan pendengar. Belum ada pengujian lintas artis dan beberapa random seed.

## Peta rubrik

Halaman 4–6 modul meminta sumber data, dua model atau lebih, analisis, antarmuka, deployment, README, serta link GitHub dan demo. Halaman 7 memberi total 40 poin untuk penjelasan hasil serta tanya jawab. Siapkan tautan yang bisa dibuka asisten, masukkan keduanya ke spreadsheet kelas dan bawa salinan lokal untuk demo.
