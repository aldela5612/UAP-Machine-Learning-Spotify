# Panduan demo UAP NadaScope

[Demo HTML cadangan](https://nadascope-audio-209.burblingfjord256.chatgpt.site) · [Repositori](https://github.com/aldela5612/UAP-Machine-Learning-Spotify) · [Hasil eksperimen](analysis/results.json)

Untuk demo utama, ikuti [petunjuk instalasi Streamlit](README.md#menjalankan-aplikasi-streamlit). Jika sudah terpasang, dari folder utama jalankan `.\.venv\Scripts\python.exe -m streamlit run app.py` di Windows. Pertahankan terminal selama demo. Pelatihan ulang tidak diperlukan. Siapkan juga [grafik validasi](analysis/validasi.png). Versi HTML di `dist/index.html` bisa menjadi cadangan.

## Alur presentasi sekitar empat menit

### 1. Masalah dan data · 35 detik

“Saya membuat NadaScope untuk memprediksi kelompok genre dari karakter audio dan merekomendasikan lagu yang mirip. Sumbernya Spotify Tracks Dataset di Hugging Face. Dari 114.000 baris, saya memperoleh 62.685 lagu setelah menyaring label, mengeluarkan konflik antarkelompok, serta menghapus ID dan profil audio yang berulang. Ada 13 fitur, antara lain energi, tempo dan tingkat akustik. Judul dan artis hanya untuk pencarian dan tampilan.”

### 2. Prediksi langsung · 60 detik

Klik **Masuk Studio** di beranda. Lagu awal adalah **Glimpse of Us** oleh **Joji**. Jika lagu lain sudah dipilih, cari kembali judulnya. Tunjukkan tiga baris di panel **Perbandingan model**.

“Ketiga model menempatkan Pop di urutan pertama. MLP memberi skor 37,58%, TabNet 40,56%, dan FT-Transformer 39,92%. Ini skor untuk satu lagu. Akurasi harus dihitung dari banyak lagu yang labelnya diketahui.”

Klik baris TabNet. Geser **Energi** sampai 1,00, lepaskan penggeser, dan biarkan 12 fitur lain tetap. Pada versi ini, TabNet masih memilih Pop, sedangkan MLP dan FT-Transformer memilih Klasik / Instrumental. Kombinasi simulasi ini dapat terasa tidak alami. Klik **Atur ulang** dan kembalikan pilihan ke FT-Transformer.

“Pada bagian pengaruh fitur, saya mengganti satu nilai dengan median data latih dan mengukur perubahan skor. Ini menjelaskan seberapa peka model terhadap perubahan itu. Hasilnya tidak membuktikan hubungan sebab akibat.”

### 3. Rekomendasi · 30 detik

“Untuk rekomendasi saya mencari lagu dengan jarak terkecil pada 13 fitur yang sudah distandardisasi. Saya membatasi satu hasil per artis utama agar rekomendasi lebih bervariasi.”

Pilih filter Pop, buka satu rekomendasi, lalu simpan dan tampilkan halaman **Tersimpan**. Memilih baris model membuka rincian prediksinya. Rekomendasi tetap memakai profil audio yang sama. Favorit tersimpan selama sesi aktif.

### 4. Evaluasi model · 75 detik

Pilih **Evaluasi** di menu atas atau **Evaluasi Model** di beranda.

“Saya melatih tiga arsitektur dari awal. MLP menggabungkan semua fitur melalui dua lapisan tersembunyi. TabNet memilih fitur secara bertahap. FT-Transformer mengubah setiap angka menjadi representasi yang disebut token, lalu mempelajari hubungan antarfitur. Data dibagi 70% latih, 15% validasi, dan 15% uji. Saya memilih FT-Transformer melalui F1 makro validasi tertinggi, 50,19%. F1 makro memberi bobot sama kepada sembilan genre.”

“MLP memperoleh akurasi uji tertinggi 54,30%. FT-Transformer memperoleh 54,29%. Selisihnya hanya satu lagu dari 9.403. Saya mempertahankan keputusan berdasarkan validasi. Saat tiga pilihan ditampilkan, genre acuan masuk tiga besar pada 82,35% lagu uji FT-Transformer.”

Pilih FT-Transformer pada **Telusuri hasil uji**. Di bawah matriks, pilih **Jazz / Soul** pada **Genre acuan** dan **Pop** pada **Hasil prediksi**.

“Dari 589 lagu Jazz / Soul, sebanyak 119 dikenali dengan benar dan 129 diprediksi sebagai Pop. Kesalahan ini menarik karena angka akurasi keseluruhan tidak memperlihatkan pasangan genre yang sering tertukar.”

### 5. Penutup · 20 detik

“Saya membangun aplikasi dengan Streamlit. Pengguna mengatur fitur melalui browser, lalu Python menjalankan ketiga model dan mencari lagu serupa. Batasannya ialah cakupan sembilan kelompok genre dan belum adanya pengujian kepuasan pengguna. Untuk pengembangan berikutnya, saya ingin memisahkan artis antarbagian data dan meminta pendengar menilai rekomendasi.”

## Jika ingin menunjukkan kuis

Pilih **Kuis Genre** di beranda. Tunjukkan ciri audio lalu pilih salah satu dari empat jawaban. Bandingkan label katalog dengan prediksi ketiga model. Ada lima soal per sesi. Skor ini mengukur jawaban pemain dan terpisah dari hasil evaluasi model.

## Pertanyaan yang mungkin muncul

| Pertanyaan | Jawaban ringkas |
|---|---|
| Mengapa hanya sembilan genre? | Label awal mencakup gaya musik, suasana dan wilayah. Sebanyak 96 label dipetakan manual ke sembilan kelompok. Delapan belas label lainnya berada di luar cakupan. |
| Bagaimana menangani ketidakseimbangan data? | Elektronik memiliki 16.552 lagu, Hip-hop / Reggae 3.128. Kesalahan pada kelas langka diberi bobot lebih besar saat pelatihan. Bobot dihitung dari data latih saja. |
| Apa yang dioptimalkan? | Dua laju belajar MLP dibandingkan. Nilai 0,003 memberi F1 validasi 49,64% dan 0,001 memberi 48,22%. Setiap jaringan menyimpan epoch dengan F1 validasi terbaik. |
| Kenapa epoch berbeda? | Batas epoch dan kecepatan belajar berbeda. Epoch terbaik MLP 41, TabNet 43, FT-Transformer 31. Jumlah epoch yang dijalankan masing-masing 50, 52, dan 32. |
| Mana yang terbaik? | FT-Transformer dipilih di validasi dan unggul pada Top-3 uji. MLP unggul tipis pada akurasi dan F1 makro uji. TabNet memiliki F1 tertinggi di antara ketiga model untuk Jazz / Soul. |
| Contoh prediksi salah? | Cari As It Was oleh Harry Styles. Label katalog Pop, prediksi pertama FT-Transformer Latin dengan skor 28,65%. Ini contoh Studio, bukan bukti independen untuk data uji. |
| Apakah ini memakai transfer learning? | Seluruh parameter jaringan dipelajari dari awal menggunakan PyTorch. Bobot akhir digunakan untuk inferensi dengan NumPy di server Streamlit. |
| Apakah memakai Streamlit? | Ya. Streamlit mengatur halaman dan interaksi, Python menghitung prediksi dan rekomendasi. Komponen JavaScript khusus menangani lima penggeser vertikal. |
| Mengapa akurasi sekitar 54%? | Fitur angka dapat mirip pada beberapa kelompok. Label luas, lirik dan konteks budaya juga berpengaruh pada cara manusia mengelompokkan lagu. Perlu eksperimen tambahan untuk menguji penyebabnya. |
| Bagaimana mengecek hasil web? | Jalankan `python check_streamlit.py` di lingkungan Streamlit. Hasil prediksi dibandingkan dengan 32 contoh PyTorch per model. Uji HTML terpisah dijelaskan di README. |

## Lokasi kode untuk ditunjukkan

- `analysis/train.py` memuat pembersihan data di `dataset()`, arsitektur di `build()` dan `FTTransformer`, pelatihan di `train()`, serta pemilihan model dan evaluasi di `export()`.
- `app.py` mengatur navigasi, sesi, Studio, Kuis Genre, dan Evaluasi. Tunjukkan `controls()`, `compare()` dan `evaluation()`.
- `nadascope.py` menjalankan model dengan `predict()` serta menghitung rekomendasi dengan `nearest()`.
- `mixer.js` mengirim nilai lima penggeser utama ke Streamlit. Delapan fitur lainnya menggunakan `st.slider`.
- `analysis/results.json` memuat metrik tiap kelas. Kolom dan baris matriks mengikuti urutan `groups`.
