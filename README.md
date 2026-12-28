# NadaScope

**Sistem Klasifikasi Genre dan Rekomendasi Musik Interaktif Berdasarkan Karakteristik Audio Spotify Menggunakan Deep Learning**

[Demo web](https://nadascope-audio-209.burblingfjord256.chatgpt.site) · [Repositori GitHub](https://github.com/aldela5612/UAP-Machine-Learning-Spotify) · [Panduan demo](DEMO.md)

Pendengar sering ingin menemukan lagu dengan karakter tertentu meski tidak tahu nama genrenya. NadaScope memperkirakan keluarga genre dari fitur audio dan mencari enam tetangga audio terdekat. Pengguna bisa membandingkan tiga model, menggeser satu fitur dan mengamati perubahannya. Katalog bersifat statis. Sampul merupakan ilustrasi dan tautan lagu membuka Spotify. Aplikasi tidak memuat rekaman audio atau memerlukan kunci API.

![Tampilan Studio NadaScope](analysis/studio.png)

## Menjalankan aplikasi

Buka dist/index.html di Chrome atau Edge setelah mengekstrak seluruh proyek. Semua model dan metadata dimuat dari berkas JavaScript lokal. Favorit disimpan dengan localStorage bila diizinkan browser. Alternatif dengan Python 3.12 dari folder utama

```bash
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Buka http://127.0.0.1:8000. Untuk hosting statis, gunakan dist sebagai direktori publik tanpa perintah build. Demo web dapat dibuka tanpa login. Semua berkas untuk klasifikasi dan rekomendasi juga tersedia di folder `dist` untuk presentasi luring.

## Data dan persiapan

Sumber [Maharshi Pandya, Spotify Tracks Dataset](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset), dataset.csv. Data mentah 114.000 baris, 21 kolom termasuk indeks dan 114 label. Tidak ada augmentasi. Data latih, validasi dan uji dipisahkan sebelum perhitungan statistik normalisasi.

- Label mencampur gaya, suasana, bahasa dan wilayah. Target proyek ialah **sembilan keluarga genre buatan peneliti**. Pemetaan eksplisit ada di analysis/train.py, analysis/results.json dan halaman Tentang. Pemetaan bersifat subjektif, terutama penggabungan Hip-hop / Reggae serta Jazz / Soul. Label tanpa pemetaan diabaikan.
- Sesudah menyaring nilai wajib yang kosong dan label tak terpetakan, tersisa 95.999 baris. ID dengan beberapa keluarga terpetakan dikeluarkan. Satu baris per ID dan per vektor audio identik dipertahankan. Hasil akhir 62.685 lagu. Versi berbeda atau artis yang sama masih bisa muncul di beberapa bagian.
- Split stratifikasi 70/15/15 dengan seed 42 menghasilkan 43.879 latih, 9.403 validasi dan 9.403 uji. Tidak ada label, ID, judul, popularitas atau artis dalam masukan jaringan.
- 13 masukan ialah durasi, danceability, energy, key, loudness, mode, speechiness, acousticness, instrumentalness, liveness, valence, tempo dan time signature. Durasi memakai log1p. Speechiness, instrumentalness dan liveness memakai akar kuadrat. Standardisasi memakai rata-rata dan simpangan baku train lalu dibatasi ±5. Key diperlakukan numerik sehingga jarak belum menangkap sifat melingkar nada.
- Kelas terbesar Elektronik 16.552 lagu, terkecil Hip-hop / Reggae 3.128 lagu. Pelatihan memakai cross-entropy dengan bobot akar invers frekuensi relatif kelas pada train. Baseline mayoritas sekitar 26,4%.

## Eksperimen deep learning

Tiga arsitektur dilatih dari awal dengan NumPy dan backpropagation. Semua menggunakan 13 → 96 → 96 → 9, ReLU pada dua lapisan tersembunyi, softmax untuk keluaran, Adam, batch 256, laju awal 0,002 dengan penurunan linear, maksimum 35 epoch dan patience 7. Inisialisasi, urutan minibatch dan split sama. Bila h dan u adalah keluaran tersembunyi pertama dan kedua, masukan ke lapisan akhir berturut-turut u, u+h dan u×(1+h) secara elementwise. Residual menambah jalur langsung, sementara Product memodelkan interaksi multiplikatif. Semua memakai lapisan dense dengan struktur penghubung berbeda.

| Arsitektur | Epoch terpilih | Macro F1 validasi | Akurasi uji | Macro F1 uji | Top-3 uji |
|---|---:|---:|---:|---:|---:|
| MLP | 22 | 48,13% | 52,62% | 48,50% | 81,50% |
| Residual MLP | 19 | 48,04% | 51,78% | 48,29% | 81,00% |
| Product MLP | 35 | 48,32% | 52,43% | 48,41% | 80,88% |

![Perubahan F1 makro dan log loss selama pelatihan](analysis/validasi.png)

**Product MLP dipilih menggunakan F1 makro validasi** sebelum membuka hasil uji. MLP unggul tipis pada uji. Perbedaan kecil pada satu seed tidak membuktikan keunggulan umum. Product mencapai batas epoch. Pengujian berulang dengan pemisahan berdasarkan artis menjadi langkah lanjutan.

Product MLP memiliki F1 sekitar 68,1% untuk Elektronik dan 25,6% untuk Jazz / Soul. Dari 589 lagu Jazz / Soul, hanya 140 dikenali dan 99 masuk Pop. Kedekatan ciri audio dan luasnya kelompok mungkin menyulitkan pemisahan. Top-3 mengukur seberapa sering label benar masuk tiga prediksi teratas. Periksa history (epoch, F1 validasi, log loss validasi), classification report serta confusion matrix di [hasil lengkap](analysis/results.json). Baris matriks adalah acuan, kolom adalah prediksi, urutan sesuai groups.

![Matriks kebingungan Product MLP pada data uji](analysis/matriks.png)

## Rekomendasi dan interpretasi

dist/engine.js menjalankan jaringan dengan bobot hasil pelatihan. Rekomendasi berbasis konten memakai akar rata-rata kuadrat selisih 13 fitur terstandardisasi. Profil yang diubah menjadi titik pencarian baru. Sistem menyisihkan ID dan judul acuan serta membatasi satu lagu per artis utama. Filter memakai label katalog. Tidak ada data interaksi pengguna sehingga relevansi subjektif rekomendasi belum terukur. Akurasi klasifikasi tidak mengukur kepuasan pendengar.

Panel sensitivitas mengganti setiap fitur secara bergantian dengan median train, lalu menghitung perubahan probabilitas kelas terpilih dalam poin persentase. Ini pendekatan lokal sederhana yang bergantung pada nilai acuan. Hasil tidak membuktikan kausalitas.

## Reproduksi

```bash
python -m pip install -r requirements.txt
python analysis/train.py
python analysis/plot.py
```

Untuk membuat ulang kedua grafik dengan hasil yang sudah tersedia, cukup pasang dependensi dan jalankan `python analysis/plot.py`. Pelatihan ulang hanya diperlukan jika ingin mengulangi eksperimen.

Alternatif PDM dengan perintah pdm install, pdm run train, pdm run plot dan pdm run start. Skrip mengunduh CSV ke root bila belum tersedia. Jika unduhan gagal, letakkan dataset.csv dari sumber di atas di root. Skrip menimpa dist/models.js, dist/tracks.js dan analysis/results.json. SHA-256 CSV eksperimen tercatat dalam results.json. Uji kesetaraan inferensi dengan Node melalui `node analysis/check.cjs`. Font Manrope tersedia dengan lisensi di dist/OFL.txt.
