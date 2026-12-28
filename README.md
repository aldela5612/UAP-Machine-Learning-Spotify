# NadaScope · Streamlit

**Sistem Klasifikasi Genre dan Rekomendasi Musik Interaktif Berdasarkan Karakteristik Audio Spotify Menggunakan Deep Learning**

[Demo HTML cadangan](https://nadascope-audio-209.burblingfjord256.chatgpt.site) · [Repositori GitHub](https://github.com/aldela5612/UAP-Machine-Learning-Spotify) · [Panduan demo](DEMO.md)

Aplikasi utama menggunakan **Streamlit dan Python**. NadaScope memprediksi satu dari sembilan keluarga genre dari 13 fitur audio dan merekomendasikan enam lagu dengan karakter paling mirip. Pengguna bisa membandingkan tiga model, menggeser satu fitur dan mengamati perubahannya. Katalog bersifat statis. Sampul merupakan ilustrasi dan tautan lagu membuka Spotify. Aplikasi tidak memuat rekaman audio atau memerlukan kunci API.

![Beranda NadaScope](analysis/beranda.jpg)

## Mencoba NadaScope

1. Pilih **Masuk Studio**. *Glimpse of Us* oleh Joji menjadi contoh awal. Ketiga prediksi tampil bersama di **Perbandingan model**. Klik baris model untuk melihat tiga prediksi dan uji sensitivitasnya.
2. Geser energi, amati hasil dan tekan **Atur ulang**. Pilih filter genre atau simpan satu rekomendasi.
3. Di **Evaluasi**, pilih model dalam **Telusuri hasil uji**. Di bawah matriks, pilih **Genre acuan** dan **Hasil prediksi** untuk membaca jumlah lagu serta persentasenya.
4. Di **Koleksi Lagu**, cari judul atau artis dan pilih lagunya untuk membuka Studio.
5. Di **Kuis Genre**, tebak label katalog lima lagu. Setelah menjawab, bandingkan tebakanmu dengan hasil tiga model. Skor pemain hanya berlaku selama sesi berlangsung.

![Tampilan Studio NadaScope](analysis/studio.png)

## Menjalankan aplikasi Streamlit

Gunakan Python 3.12. Ekstrak seluruh ZIP, lalu buka terminal di folder yang berisi `app.py`. Pertahankan folder `dist` dan `analysis` di lokasi aslinya. Pemasangan dependensi memerlukan internet untuk pertama kali. Bobot ketiga model dan 62.685 lagu sudah tersedia.

**Windows PowerShell** dapat menjalankan Python di lingkungan virtual secara langsung tanpa mengaktifkan skrip PowerShell.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m streamlit run app.py
```

Saat membuka kembali aplikasi, cukup jalankan baris terakhir. Untuk menghentikan server, tekan Ctrl+C di terminal. Jika browser belum terbuka, buka alamat yang muncul di terminal, biasanya [localhost:8501](http://localhost:8501).

**Linux atau macOS**

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m streamlit run app.py
```

### Cara kerja aplikasi

- [app.py](app.py) mengatur tujuh halaman, navigasi, pencarian, filter, dan kuis dengan Streamlit. Katalog dibaca sekali melalui `st.cache_resource`. Profil audio, favorit, dan skor kuis disimpan dalam `st.session_state` masing-masing pengunjung. Memuat ulang halaman bisa mengakhiri sesi.
- [nadascope.py](nadascope.py) membaca bagian JSON dari `dist/models.js` dan `dist/tracks.js` tanpa mengeksekusi JavaScript. NumPy menjalankan inferensi MLP, TabNet, FT-Transformer serta mencari enam lagu terdekat. Aplikasi memakai bobot PyTorch hasil pelatihan yang sama dengan demo HTML.
- [mixer.js](mixer.js) dan [mixer.css](mixer.css) mengatur lima penggeser vertikal melalui komponen Streamlit dua arah. Saat penggeser dilepas, Python menghitung ulang prediksi. Delapan fitur lain memakai `st.slider`. Desain utama ada di [streamlit.css](streamlit.css).
- **Uji lokal** dengan Python di lingkungan aplikasi menggunakan `python check_streamlit.py`. Di Windows, gunakan `.\.venv\Scripts\python.exe check_streamlit.py`. Pengujian membandingkan 96 prediksi dengan PyTorch, memeriksa katalog, laporan, filter rekomendasi dan interaksi melalui Streamlit AppTest.
- **Streamlit Community Cloud** menggunakan repositori `aldela5612/UAP-Machine-Learning-Spotify`, cabang `main`, berkas utama `app.py`, dan Python 3.12. Aplikasi tidak membutuhkan secrets. [Panduan resmi](https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/deploy).
- **Cadangan HTML** tersedia di `dist/index.html` dan dapat dibuka langsung. Alur GitHub Pages yang disertakan hanya untuk versi statis. Gunakan `app.py` untuk mendemonstrasikan Streamlit.

## Data dan persiapan

Sumber [Maharshi Pandya, Spotify Tracks Dataset](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset), dataset.csv. Data mentah 114.000 baris, 21 kolom termasuk indeks dan 114 label. Tidak ada augmentasi. Data latih, validasi dan uji dipisahkan sebelum perhitungan statistik normalisasi.

- Label mencampur gaya, suasana, bahasa dan wilayah. Target proyek ialah **sembilan keluarga genre buatan peneliti**. Pemetaan eksplisit ada di analysis/train.py, analysis/results.json dan halaman Panduan. Pemetaan bersifat subjektif, terutama penggabungan Hip-hop / Reggae serta Jazz / Soul. Sebanyak 96 dari 114 label dipetakan. Delapan belas label di luar cakupan diabaikan.
- Sesudah menyaring nilai wajib yang kosong dan label tak terpetakan, tersisa 95.999 baris. ID dengan beberapa keluarga terpetakan dikeluarkan. Satu baris per ID dan per vektor audio identik dipertahankan. Hasil akhir 62.685 lagu. Versi berbeda atau artis yang sama masih bisa muncul di beberapa bagian.
- Split stratifikasi 70/15/15 dengan seed 42 menghasilkan 43.879 latih, 9.403 validasi dan 9.403 uji. Tidak ada label, ID, judul, popularitas atau artis dalam masukan jaringan.
- 13 masukan ialah durasi, danceability, energy, key, loudness, mode, speechiness, acousticness, instrumentalness, liveness, valence, tempo dan time signature. Durasi memakai log1p. Speechiness, instrumentalness dan liveness memakai akar kuadrat. Standardisasi memakai rata-rata dan simpangan baku train lalu dibatasi ±5. Key diperlakukan numerik sehingga jarak belum menangkap sifat melingkar nada.
- Kelas terbesar Elektronik 16.552 lagu, terkecil Hip-hop / Reggae 3.128 lagu. Pelatihan memakai cross-entropy dengan bobot akar invers frekuensi relatif kelas pada train. Sebagai pembanding, selalu menebak Elektronik memberikan akurasi uji 26,41%.

## Tiga arsitektur deep learning

Model dilatih dari awal menggunakan PyTorch. Data dan urutan pengacakan setiap epoch memakai seed 42. Setiap model mendapatkan indeks latih, validasi, dan uji yang identik. Ukuran batch disesuaikan dengan arsitektur.

| Model | Cara mengolah masukan dan alasan pemilihan | Laju awal | Batch | Maks. epoch |
|---|---|---:|---:|---:|
| MLP | Jaringan padat 128 dan 96 neuron dengan SiLU, normalisasi batch dan dropout. Menjadi pembanding sederhana untuk 13 fitur numerik. | 0,003 | 512 | 55 |
| TabNet | Tiga tahap keputusan menggunakan sparsemax untuk memilih fitur yang relevan bagi tiap lagu. Lebar keputusan dan perhatian masing-masing 16. | 0,015 | 1.024 | 60 |
| FT-Transformer | Setiap fitur menjadi token berdimensi 32. Dua blok perhatian, masing-masing empat kepala, mempelajari interaksi seperti tempo dan energi. Token CLS menghasilkan sembilan skor. | 0,0015 | 512 | 32 |

TabNet memakai `TabNetNoEmbeddings` dari `pytorch-tabnet` karena semua masukan berupa angka. FT-Transformer diimplementasikan dalam ukuran ringkas dengan ReGLU. Ketiganya menggunakan AdamW, penurunan laju belajar kosinus, pembobotan kelas dan penghentian setelah sembilan epoch berturut-turut tanpa kenaikan F1 makro validasi. TabNet juga memakai penalti entropi 0,001.

**Pemilihan parameter.** Dua laju belajar MLP diuji. F1 makro validasi terbaik pada 0,001 mencapai 48,22% di epoch 51. Pada 0,003, hasilnya 49,64% di epoch 41. Konfigurasi kedua dipertahankan. FT-Transformer mencapai batas 32 epoch, dengan hasil validasi tertinggi di epoch 31. Model yang digunakan untuk pengujian selalu berasal dari epoch validasi terbaik masing-masing.

## Hasil pada 9.403 lagu uji

| Model | Epoch terpilih | F1 makro validasi | Akurasi uji | F1 makro uji | Top-3 uji |
|---|---:|---:|---:|---:|---:|
| MLP | 41 | 49,64% | **54,30%** | **49,98%** | 82,30% |
| TabNet | 43 | 48,62% | 52,83% | 48,97% | 81,06% |
| FT-Transformer | 31 | **50,19%** | 54,29% | 49,96% | **82,35%** |

**FT-Transformer menjadi model utama** karena F1 makro validasinya tertinggi. F1 makro merata-ratakan F1 setiap genre dengan bobot yang sama sehingga kelas besar tidak mendominasi pemilihan. Model dipilih sebelum menghitung hasil uji ketiga arsitektur ini.

Pada data uji, MLP mengklasifikasi 5.106 lagu dengan benar, FT-Transformer 5.105, dan TabNet 4.968. Perbedaan satu lagu antara MLP dan FT-Transformer terlalu kecil untuk menyimpulkan salah satu selalu unggul. Pada 7.743 lagu, genre acuan masuk tiga prediksi tertinggi FT-Transformer. Angka Top-3 ini berbeda dari persentase benar untuk satu tebakan.

![F1 makro dan log loss validasi per epoch](analysis/validasi.png)

**Analisis kesalahan.** F1 FT-Transformer paling tinggi pada Elektronik (70,42%) dan paling rendah pada Jazz / Soul (24,02%). Dari 589 lagu Jazz / Soul, 119 dikenali dengan benar dan 129 masuk Pop. TabNet justru meraih F1 lebih tinggi untuk Jazz / Soul (25,18%). Kemiripan fitur dan cakupan genre yang luas dapat mempersulit pemisahan kelas. Lihat [laporan setiap model](analysis/results.json) untuk presisi, recall, F1, jumlah lagu dan riwayat pelatihan.

![Matriks kesalahan FT-Transformer pada data uji](analysis/matriks.png)

**Batas interpretasi.** Pembagian data yang sama digunakan dalam eksperimen versi sebelumnya. Hasil ini mengukur kinerja pada satu pembagian data, dengan definisi sembilan keluarga buatan proyek. Pengujian lintas artis dan beberapa seed diperlukan untuk menilai kestabilan. Contoh lagu pada Studio diambil dari seluruh katalog, sehingga tidak semuanya merupakan data uji.

## Rekomendasi dan interpretasi

Di Streamlit, fungsi `Studio.predict()` dan `Studio.nearest()` dalam `nadascope.py` menjalankan inferensi serta pencarian lagu. Rekomendasi berbasis konten memakai akar rata-rata kuadrat selisih 13 fitur terstandardisasi. Profil yang diubah menjadi titik pencarian baru. Sistem menyisihkan ID dan judul acuan serta membatasi satu lagu per artis utama. Filter memakai label katalog. Tidak ada data interaksi pengguna sehingga relevansi subjektif rekomendasi belum terukur. Akurasi klasifikasi tidak mengukur kepuasan pendengar.

Panel sensitivitas mengganti setiap fitur secara bergantian dengan median train, lalu menghitung perubahan probabilitas kelas terpilih dalam poin persentase. Ini pendekatan lokal sederhana yang bergantung pada nilai acuan. Hasil tidak membuktikan kausalitas.

## Reproduksi eksperimen

Dependensi pelatihan terpisah agar aplikasi Streamlit tetap ringan. Perintah berikut digunakan bila ingin **mengulangi pelatihan**, dari direktori utama dengan Python 3.12. Di Windows, lingkungan virtual dapat dipakai langsung tanpa aktivasi PowerShell.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch==2.8.0 --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r requirements-train.txt
.\.venv\Scripts\python.exe analysis/train.py
.\.venv\Scripts\python.exe analysis/plot.py
```

Alternatif di lingkungan Python aktif, gunakan `python -m pip install -r requirements-train.txt`, `python analysis/train.py`, lalu `python analysis/plot.py`. Dengan PDM jalankan `pdm install -G train`, `pdm run train`, `pdm run plot` dan `pdm run start`. Lingkungan eksperimen memakai Python 3.12 dan PyTorch 2.8.0 CPU. Hasil pelatihan ulang dapat sedikit berubah pada perangkat lain.

- [Skrip pelatihan](analysis/train.py) mengunduh `dataset.csv` jika belum tersedia dan memeriksa SHA-256 terhadap versi eksperimen di [Hugging Face](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset/blob/main/dataset.csv). CSV mentah tidak disertakan. Jika unduhan gagal, simpan CSV dari tautan tersebut di direktori utama.
- Pelatihan memperbarui `dist/models.js`, `dist/tracks.js` dan `analysis/results.json`. Berkas bobot untuk aplikasi sudah tersedia. Gunakan `python analysis/plot.py` jika hanya ingin membuat ulang grafik dari hasil yang tersimpan. Mulai ulang server Streamlit setelah mengganti bobot atau katalog. Perbarui juga tabel dokumentasi bila hasil eksperimen berubah.
- [Mesin prediksi versi HTML](dist/engine.js) menjalankan ketiga jaringan dalam JavaScript. Jalankan `node analysis/check.cjs` dengan Node.js untuk menguji 32 contoh per model, konsistensi laporan, keunikan katalog dan rekomendasi. Uji singkat ini dapat berjalan luring.
- Untuk pengujian penuh, jalankan `node analysis/check.cjs --full` dengan dependensi Python terpasang dan CSV tersedia atau dapat diunduh. Di PowerShell, jika memakai langkah Windows di atas, atur `$env:PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path` terlebih dahulu. Uji ini mencocokkan matriks kesalahan dan Top-3 JavaScript dengan laporan PyTorch pada semua lagu uji.

## Referensi implementasi

- [TabNet, Arık dan Pfister](https://arxiv.org/abs/1908.07442) dan [pytorch-tabnet](https://github.com/dreamquark-ai/tabnet)
- [FT-Transformer, Gorishniy dkk.](https://arxiv.org/abs/2106.11959)
- Font Manrope dan [lisensinya](dist/OFL.txt)
