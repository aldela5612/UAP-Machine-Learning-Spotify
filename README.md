<h1 align="center">NadaScope</h1>

<p align="center">
  <strong>Sistem Klasifikasi Genre dan Rekomendasi Musik Interaktif Berdasarkan Karakteristik Audio Spotify Menggunakan Deep Learning</strong>
</p>

<p align="center">
  <a href="https://uap-machine-learning-spotify.streamlit.app/"><img src="https://img.shields.io/badge/Buka_NadaScope-Streamlit_Cloud-7839B9?style=for-the-badge&amp;logo=streamlit&amp;logoColor=white" alt="Buka NadaScope di Streamlit Cloud"></a>
</p>

<p align="center">
  <a href="https://uap-machine-learning-spotify.streamlit.app/"><img src="dist/desk.webp" width="100%" alt="Studio NadaScope dengan pemutar piringan hitam dan latar kota pada malam hari"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.12-3572A5?logo=python&amp;logoColor=white" alt="Python 3.12">
  <img src="https://img.shields.io/badge/PyTorch-2.8.0-D54B28?logo=pytorch&amp;logoColor=white" alt="PyTorch 2.8.0">
  <img src="https://img.shields.io/badge/Streamlit-1.58.0-C33355?logo=streamlit&amp;logoColor=white" alt="Streamlit 1.58.0">
  <img src="https://img.shields.io/badge/NumPy-2.3.5-196D83?logo=numpy&amp;logoColor=white" alt="NumPy 2.3.5">
</p>

<p align="center">
  <a href="https://uap-machine-learning-spotify.streamlit.app/"><strong>Demo langsung</strong></a> ·
  <a href="DEMO.md">Panduan demo</a> ·
  <a href="https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset">Dataset</a> ·
  <a href="#hasil-evaluasi">Hasil eksperimen</a> ·
  <a href="#menjalankan-aplikasi-streamlit">Instalasi</a>
</p>

**Pengembang** [@aldela5612](https://github.com/aldela5612) · Ujian Akhir Praktikum Machine Learning · Informatika, Universitas Muhammadiyah Malang

| Lagu setelah pembersihan | Fitur audio | Kelompok genre | Model yang dibandingkan |
|:---:|:---:|:---:|:---:|
| **62.685** | **13** | **9** | **MLP · TabNet · FT-Transformer** |

## Latar belakang dan tujuan

Dua lagu bisa memiliki tempo yang sama, tetapi terdengar sangat berbeda. Sebuah lagu mungkin didominasi piano akustik, sementara lagu lainnya memiliki ketukan elektronik yang kuat. Sebaliknya, lagu dari genre yang berbeda bisa memiliki karakter audio yang serupa.

NadaScope menguji seberapa baik **13 ciri audio** dapat digunakan untuk mengenali kelompok genre. Pengguna bisa membandingkan prediksi tiga model, mengubah satu ciri untuk melihat pengaruhnya, lalu menemukan enam lagu dengan profil audio terdekat.

**Daftar isi** · [Demo dan fitur](#demo-dan-fitur) · [Data](#dataset-dan-persiapan) · [Model](#tiga-model-deep-learning) · [Pelatihan](#pelatihan-dan-optimasi) · [Evaluasi](#hasil-evaluasi) · [Analisis per genre](#analisis-per-genre) · [Rekomendasi](#rekomendasi-dan-interpretasi) · [Instalasi](#menjalankan-aplikasi-streamlit) · [Reproduksi](#reproduksi-eksperimen) · [Struktur](#struktur-repositori) · [Pengembangan](#batasan-dan-pengembangan) · [Referensi](#referensi)

## Demo dan fitur

| Beranda | Studio |
|:---:|:---:|
| [![Beranda dengan pilihan fitur](analysis/beranda.jpg)](analysis/beranda.jpg) | [![Studio dengan kontrol audio dan hasil tiga model](analysis/studio.png)](analysis/studio.png) |

### Coba satu lagu dalam satu menit

1. Buka [NadaScope di Streamlit Cloud](https://uap-machine-learning-spotify.streamlit.app/) dan pilih **Masuk Studio**. Cari *Glimpse of Us* oleh Joji jika lagu lain sedang aktif.
2. Klik **Atur ulang**. Pilih salah satu model untuk melihat tiga genre teratas dan empat fitur yang paling memengaruhi skornya.
3. Naikkan **Energi** dari sekitar **0,32** ke **1,00**, lalu lepaskan penggeser. Biarkan 12 nilai lainnya tetap sama.

| Model | Profil asli | Setelah Energi menjadi 1,00 |
|---|---|---|
| MLP | Pop · 37,58% | Klasik / Instrumental · 62,26% |
| TabNet | Pop · 40,56% | Pop · 24,97% |
| FT-Transformer | Pop · 39,92% | Klasik / Instrumental · 31,90% |

Pada simulasi ini, TabNet tetap memilih Pop meskipun skornya turun. Dua model lain mengubah pilihan pertama. Angka di atas adalah skor untuk **satu profil lagu**. [Akurasi pengujian](#hasil-evaluasi) dihitung dari 9.403 lagu berlabel. Penggeser mengubah masukan model tanpa mengubah rekaman asli.

| Fitur | Yang dapat dicoba |
|---|---|
| Koleksi Lagu | Cari judul atau artis, lalu pilih **Buka Studio**. |
| Studio | Ubah energi, tingkat akustik, valensi, tempo dan kesan pertunjukan langsung. Buka **8 fitur lainnya** untuk mengatur sisa masukan. |
| Rekomendasi | Bandingkan enam lagu terdekat, saring berdasarkan genre katalog dan pilih acuan baru. |
| Tersimpan dan Spotify | Simpan favorit selama sesi berlangsung atau buka lagu di Spotify. |
| Kuis Genre | Jawab lima soal, lalu bandingkan tebakan dengan label katalog dan prediksi model. |
| Evaluasi dan Panduan | Telusuri hasil uji, baca matriks kesalahan dan periksa pemetaan label genre. |

## Dataset dan persiapan

Sumber data adalah [Spotify Tracks Dataset](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset) dari Maharshi Pandya. Setiap baris berisi metadata dan karakteristik audio yang sudah diukur. Aplikasi memakai katalog statis tanpa memerlukan kunci API Spotify.

| Tahap | Jumlah | Proses |
|---|---:|---|
| Data mentah | 114.000 baris | 21 kolom termasuk indeks dan 114 label awal. |
| Seleksi | 95.999 baris | Hapus baris yang kehilangan nilai wajib dan label di luar cakupan pemetaan. |
| Katalog akhir | 62.685 lagu | Keluarkan ID dengan konflik kelompok genre. Pertahankan satu lagu untuk setiap ID dan setiap profil audio identik. |

Sebagian label awal menggambarkan suasana, bahasa atau wilayah. Dalam proyek ini, **96 label dipetakan secara manual ke sembilan kelompok** dan 18 label disisihkan. Contohnya, *house* dan *techno* masuk Elektronik. Daftar lengkap tersedia di [fungsi persiapan data dan kamus genre](analysis/train.py) serta menu **Panduan**. Data tidak diperbanyak melalui augmentasi.

![Sebaran 62.685 lagu. Elektronik memiliki 16.552 lagu dan Hip-hop / Reggae memiliki 3.128 lagu.](analysis/distribusi-genre.svg)

<details>
<summary><strong>Lihat 13 fitur masukan dan cara membacanya</strong></summary>

| Fitur | Arti |
|---|---|
| <code>duration_ms</code> | Durasi lagu dalam milidetik. |
| <code>danceability</code> | Kesesuaian ritme lagu untuk menari. |
| <code>energy</code> | Intensitas yang dirasakan pendengar. |
| <code>key</code> | Nada dasar yang terdeteksi. |
| <code>loudness</code> | Tingkat kenyaringan rata-rata dalam desibel. |
| <code>mode</code> | Tangga nada minor (0) atau mayor (1). |
| <code>speechiness</code> | Keberadaan unsur ucapan. |
| <code>acousticness</code> | Perkiraan seberapa akustik karakter lagu. |
| <code>instrumentalness</code> | Kecenderungan lagu untuk tidak mengandung vokal. |
| <code>liveness</code> | Indikasi kehadiran penonton dalam rekaman. |
| <code>valence</code> | Kesan positif yang disampaikan musik. |
| <code>tempo</code> | Kecepatan dalam ketukan per menit (BPM). |
| <code>time_signature</code> | Perkiraan jumlah ketukan per birama. |

Judul, artis, ID lagu, popularitas dan label genre tidak digunakan sebagai masukan jaringan.

</details>

### Pembagian data dan ketidakseimbangan kelas

Ketiga model menggunakan pembagian data yang sama. Stratifikasi dengan *seed* 42 menjaga proporsi genre di setiap bagian.

| Bagian | Proporsi | Lagu | Kegunaan |
|---|---:|---:|---|
| Latih | 70% | 43.879 | Mempelajari bobot jaringan dan menghitung statistik fitur. |
| Validasi | 15% | 9.403 | Memilih konfigurasi, epoch dan model utama. |
| Uji | 15% | 9.403 | Mengukur performa akhir setelah pemilihan model. |

- **Skala fitur.** Durasi ditransformasi dengan `log1p`. Nilai *speechiness*, *instrumentalness* dan *liveness* ditransformasi dengan akar kuadrat. Standardisasi memakai rata-rata dan simpangan baku data latih, lalu nilai dibatasi pada rentang −5 hingga 5.
- **Bobot kelas.** Jumlah lagu Elektronik lebih dari lima kali jumlah Hip-hop / Reggae. Kesalahan pada genre langka diberi bobot lebih besar dalam *cross-entropy*. Bobot dihitung dari akar kebalikan frekuensi relatif kelas pada data latih.

## Tiga model deep learning

Semua model mempelajari tugas klasifikasi yang sama dari awal dengan PyTorch. Masing-masing menghasilkan sembilan skor genre melalui *softmax*. Studio menampilkan prediksi setiap model secara terpisah.

| Model | Cara kerja | Alasan pemilihan |
|---|---|---|
| **MLP** | Dua lapisan tersembunyi berisi 128 dan 96 neuron menggabungkan semua fitur melalui aktivasi SiLU, normalisasi batch dan dropout. | Menjadi pembanding untuk mengukur manfaat arsitektur yang lebih kompleks. |
| **TabNet** | Tiga langkah keputusan menggunakan *sparsemax* untuk memberi perhatian pada fitur yang relevan bagi setiap lagu. | Menguji manfaat pemilihan fitur yang dapat berbeda antarlagu. |
| **FT-Transformer** | Setiap fitur menjadi vektor 32 dimensi. Dua blok *self-attention* dengan empat kepala per blok mempelajari hubungan antarfitur. | Menguji interaksi seperti pengaruh tempo pada lagu dengan energi dan tingkat akustik berbeda. |

TabNet memakai `TabNetNoEmbeddings` dengan lebar keputusan dan perhatian masing-masing 16 serta penalti entropi 0,001. FT-Transformer memakai ReGLU dan token CLS untuk menghasilkan sembilan skor.

## Pelatihan dan optimasi

[Implementasi pelatihan](analysis/train.py) menggunakan AdamW dengan penurunan laju belajar mengikuti kurva kosinus. Setiap akhir epoch, program menghitung F1 makro validasi dan menyimpan bobot terbaik. Pelatihan berhenti setelah sembilan epoch tanpa peningkatan atau saat mencapai batas epoch.

| Model | Laju belajar awal | Ukuran batch | Batas epoch | Dijalankan | Epoch terbaik |
|---|---:|---:|---:|---:|---:|
| MLP | 0,003 | 512 | 55 | 50 | 41 |
| TabNet | 0,015 | 1.024 | 60 | 52 | 43 |
| FT-Transformer | 0,0015 | 512 | 32 | 32 | 31 |

**Eksperimen laju belajar MLP.** Pada 0,001, F1 makro validasi terbaik mencapai 48,22% di epoch 51. Pada 0,003, nilainya mencapai 49,64% di epoch 41. Peningkatan **1,42 poin persentase** menjadi dasar pemilihan konfigurasi kedua.

![Perubahan F1 makro dan log loss validasi tiap epoch untuk ketiga model](analysis/validasi.png)

Grafik ini dibuat oleh [plot.py](analysis/plot.py) dari riwayat pelatihan di [results.json](analysis/results.json). F1 makro yang lebih tinggi menunjukkan keseimbangan presisi dan *recall* yang lebih baik secara rata-rata. *Log loss* memberi penalti besar ketika model sangat yakin pada jawaban yang salah.

## Hasil evaluasi

**FT-Transformer dipilih sebagai model utama** karena memperoleh F1 makro validasi tertinggi, **50,19%**. Metrik ini menghitung F1 setiap genre terlebih dahulu, lalu merata-ratakannya dengan bobot yang sama. Dengan begitu, genre beranggota sedikit tetap berpengaruh dalam pemilihan model.

| Model | F1 makro validasi | Akurasi uji | F1 makro uji | Top-3 uji |
|---|---:|---:|---:|---:|
| MLP | 49,64% | **54,30%** | **49,98%** | 82,30% |
| TabNet | 48,62% | 52,83% | 48,97% | 81,06% |
| FT-Transformer | **50,19%** | 54,29% | 49,96% | **82,35%** |

- **Pilihan pertama.** MLP mengenali 5.106 lagu dengan benar, FT-Transformer 5.105 dan TabNet 4.968. Selisih satu lagu antara dua model teratas terlalu kecil untuk menyimpulkan bahwa salah satunya selalu unggul.
- **Tiga pilihan teratas.** Pada 7.743 dari 9.403 lagu uji, FT-Transformer menempatkan genre acuan di antara tiga skor tertingginya. Angka 82,35% ini mengukur cakupan prediksi genre, terpisah dari kualitas rekomendasi lagu.
- **Pembanding sederhana.** Selalu memilih Elektronik, kelas terbanyak pada data latih, memberikan akurasi uji 26,41%.

## Analisis per genre

Tabel berikut membandingkan **F1 pada data uji**. Angka tebal menunjukkan hasil tertinggi untuk setiap kelompok genre. Kolom jumlah lagu mencakup seluruh katalog, sedangkan kolom uji hanya mencakup lagu yang dipakai untuk evaluasi akhir.

| Genre | Jumlah lagu | Uji | MLP | TabNet | FT-Transformer |
|---|---:|---:|---:|---:|---:|
| Elektronik | 16.552 | 2.483 | 69,84% | 68,43% | **70,42%** |
| Pop | 8.656 | 1.299 | 42,68% | 39,42% | **42,87%** |
| Rock | 7.889 | 1.184 | 37,57% | **39,90%** | 37,48% |
| Latin | 6.713 | 1.007 | **59,16%** | 56,83% | 59,04% |
| Folk / Country | 5.367 | 805 | 46,11% | 44,17% | **46,20%** |
| Metal | 5.298 | 794 | 65,70% | 65,82% | **67,18%** |
| Klasik / Instrumental | 5.153 | 773 | **70,06%** | 67,79% | 69,84% |
| Jazz / Soul | 3.929 | 589 | 24,03% | **25,18%** | 24,02% |
| Hip-hop / Reggae | 3.128 | 469 | **34,68%** | 33,22% | 32,60% |

FT-Transformer mencapai F1 tertinggi pada Elektronik dan terendah pada Jazz / Soul. Untuk Jazz / Soul, TabNet mencatat F1 tertinggi di antara ketiga model. Perbedaan ini menunjukkan manfaat memeriksa hasil setiap genre meskipun sudah ada model utama.

### Kesalahan yang bisa ditelusuri

Di **Evaluasi → Telusuri hasil uji**, pilih FT-Transformer, **Genre acuan** Jazz / Soul dan **Hasil prediksi** Pop. Dari 589 lagu Jazz / Soul, hanya **119** yang dikenali dengan benar. Sebanyak **129** justru masuk Pop. Kemiripan karakteristik audio dan penggabungan beberapa subgenre dapat mempersulit pemisahan kedua kelompok.

![Matriks kesalahan FT-Transformer. Baris menunjukkan genre acuan dan kolom menunjukkan hasil prediksi.](analysis/matriks.png)

Baris menunjukkan label acuan, kolom menunjukkan hasil prediksi, dan sel diagonal menghitung prediksi yang benar. [Laporan lengkap](analysis/results.json) memuat matriks, presisi, *recall*, F1 dan jumlah sampel untuk setiap model.

## Rekomendasi dan interpretasi

### Bagaimana lagu dipilih?

[Mesin rekomendasi](nadascope.py) menggunakan *content-based filtering*. Sistem menghitung akar rata-rata kuadrat selisih 13 fitur audio yang sudah ditransformasi dan distandardisasi. Jarak yang lebih kecil berarti profil lagu lebih mirip.

Judul lagu acuan dikeluarkan dari hasil. Dari daftar yang sudah diurutkan, sistem mengambil enam lagu dengan artis utama yang berbeda. Filter genre mengikuti label katalog. Mengubah penggeser memicu perhitungan ulang prediksi dan rekomendasi.

**Contoh.** Pada profil asli *Glimpse of Us* dengan filter **Semua genre**, urutan pertama adalah *One Day Less* oleh Anson Seabra dengan jarak **0,212**. Lagu ini berlabel Folk / Country, sedangkan lagu acuan berlabel Pop. Dua lagu dari kelompok berbeda tetap bisa berdekatan secara audio.

### Mengapa skor prediksi berubah?

Panel **Pengaruh fitur** memakai analisis sensitivitas lokal. Sistem mengganti satu nilai dengan median data latih, menghitung kembali skor genre terpilih, lalu mengembalikan nilai itu sebelum memeriksa fitur berikutnya. Empat perubahan terbesar ditampilkan dalam poin persentase.

Pada profil asli *Glimpse of Us*, mengganti *danceability* dengan median data latih menurunkan skor Pop FT-Transformer sekitar **6,77 poin persentase**. Hasil ini menggambarkan respons model terhadap satu simulasi. Hubungan sebab akibat memerlukan pengujian tersendiri.

## Menjalankan aplikasi Streamlit

Untuk mencoba tanpa instalasi, buka **[NadaScope di Streamlit Cloud](https://uap-machine-learning-spotify.streamlit.app/)**. [Demo HTML cadangan](https://nadascope-audio-209.burblingfjord256.chatgpt.site) juga tersedia.

Untuk menjalankan aplikasi di komputer, gunakan **Python 3.12**. Unduh melalui **Code → Download ZIP**, ekstrak, lalu buka terminal di folder yang berisi `app.py`. Pertahankan folder `dist/` dan `analysis/` di tempatnya. Bobot model dan katalog sudah tersedia sehingga aplikasi bisa langsung digunakan setelah instalasi.

### Windows PowerShell

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m streamlit run app.py
```

### Linux dan macOS

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m streamlit run app.py
```

Pertahankan terminal selama aplikasi digunakan. Buka alamat yang ditampilkan, biasanya [localhost:8501](http://localhost:8501). Tekan `Ctrl+C` untuk berhenti. Saat menjalankan kembali, cukup gunakan perintah terakhir sesuai sistem operasi.

<details>
<summary><strong>Pengaturan Streamlit Community Cloud dan versi HTML</strong></summary>

| Pengaturan | Nilai |
|---|---|
| Repositori | `aldela5612/UAP-Machine-Learning-Spotify` |
| Cabang | `main` |
| Berkas utama | `app.py` |
| Python | `3.12` |
| Dependensi aplikasi | [requirements.txt](requirements.txt) |

Aplikasi tidak memerlukan *secrets*. Ikuti [panduan deployment Streamlit](https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/deploy) untuk konfigurasi Cloud. Versi HTML dapat dibuka lewat `dist/index.html`. Alur GitHub Pages dalam repositori hanya menerbitkan versi statis.

</details>

## Reproduksi eksperimen

### Memeriksa aplikasi tanpa melatih ulang

Streamlit menyimpan katalog dengan `st.cache_resource` dan pengaturan tiap pengunjung dengan `st.session_state`. Python membaca bobot dan data dari `dist/models.js` dan `dist/tracks.js` sebagai JSON. Demo HTML memakai bobot yang sama melalui JavaScript.

**Windows PowerShell**

```powershell
.\.venv\Scripts\python.exe check_streamlit.py
```

**Linux dan macOS**

```bash
.venv/bin/python check_streamlit.py
```

[Pengujian Streamlit](check_streamlit.py) membandingkan 32 contoh per model dengan keluaran PyTorch, total 96 prediksi. Pengujian juga memeriksa katalog, filter, navigasi, kuis dan favorit. Kesesuaian implementasi dan akurasi klasifikasi adalah dua pengukuran terpisah.

<details>
<summary><strong>Melatih model dan membuat ulang grafik</strong></summary>

Dependensi pelatihan tersedia di [requirements-train.txt](requirements-train.txt). Gunakan salinan kerja terpisah jika ingin mempertahankan bobot hasil eksperimen yang ada. Berikut langkah untuk Windows PowerShell dengan lingkungan virtual yang sudah dibuat.

```powershell
.\.venv\Scripts\python.exe -m pip install torch==2.8.0 --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r requirements-train.txt
.\.venv\Scripts\python.exe analysis/train.py
.\.venv\Scripts\python.exe analysis/plot.py
```

Pada Linux atau macOS, ganti jalur Python dengan `.venv/bin/python`. Pengguna PDM dapat menjalankan `pdm install -G train`, `pdm run train`, `pdm run plot` dan `pdm run start`.

[train.py](analysis/train.py) mengunduh [dataset.csv](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset/blob/main/dataset.csv) bila belum tersedia dan memeriksa kecocokan SHA-256. Jika unduhan otomatis gagal, letakkan CSV yang sama di folder utama. Pelatihan menulis ulang `dist/models.js`, `dist/tracks.js` dan `analysis/results.json`.

Untuk membuat ulang grafik validasi dan matriks kesalahan saja, jalankan `analysis/plot.py` setelah memasang dependensi pelatihan. Diagram distribusi dan tabel README merangkum data eksperimen yang diterbitkan. Jika hasil berubah, perbarui ringkasan dan mulai ulang aplikasi.

</details>

<details>
<summary><strong>Menguji demo HTML dengan Node.js</strong></summary>

Jalankan `node analysis/check.cjs` untuk memeriksa versi JavaScript secara luring. Pengujian penuh memerlukan CSV dan lingkungan Python dengan dependensi pelatihan. Di PowerShell, gunakan perintah berikut untuk mencocokkan matriks kesalahan serta Top-3 pada semua lagu uji.

```powershell
$env:PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
node analysis/check.cjs --full
```

</details>

## Struktur repositori

| Lokasi | Fungsi |
|---|---|
| [app.py](app.py) | Halaman Streamlit, pencarian, pengaturan sesi, kuis dan evaluasi. |
| [nadascope.py](nadascope.py) | Inferensi dengan NumPy, normalisasi, analisis sensitivitas dan rekomendasi. |
| [analysis/train.py](analysis/train.py) | Pembersihan data, implementasi tiga jaringan, pelatihan dan ekspor. |
| [analysis/results.json](analysis/results.json) · [analysis/plot.py](analysis/plot.py) | Metrik, riwayat eksperimen dan pembuat grafik. |
| [dist/](dist/) | Bobot model, katalog, aset tampilan dan aplikasi HTML cadangan. |
| [streamlit.css](streamlit.css) · [mixer.js](mixer.js) · [mixer.css](mixer.css) | Tampilan responsif dan komponen penggeser audio. |
| [check_streamlit.py](check_streamlit.py) · [analysis/check.cjs](analysis/check.cjs) | Pengujian versi Streamlit dan HTML. |
| [pyproject.toml](pyproject.toml) · [requirements.txt](requirements.txt) · [requirements-train.txt](requirements-train.txt) | Konfigurasi proyek dan dependensi. |
| [DEMO.md](DEMO.md) | Urutan demonstrasi, contoh interaksi dan pertanyaan evaluasi. |

## Batasan dan pengembangan

- **Cakupan genre.** Sembilan kelompok mengikuti pemetaan proyek. Eksperimen berikutnya dapat menguji label yang lebih spesifik dan representasi nada dasar yang memperhitungkan sifat melingkar nada.
- **Generalisasi.** Pengujian memakai satu pembagian data yang juga digunakan pada versi sebelumnya. Artis yang sama dapat muncul di beberapa bagian. Pemisahan berdasarkan artis dan beberapa *seed* akan membantu mengukur kestabilan hasil.
- **Rekomendasi.** Katalog tidak memuat riwayat mendengarkan. Langkah berikutnya adalah meminta pendengar menilai relevansi dan keragaman enam lagu yang diberikan.

## Referensi

- [Maharshi Pandya • Spotify Tracks Dataset](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset)
- [Arık dan Pfister • TabNet: Attentive Interpretable Tabular Learning](https://arxiv.org/abs/1908.07442) · [Implementasi PyTorch](https://github.com/dreamquark-ai/tabnet)
- [Gorishniy dkk. • Revisiting Deep Learning Models for Tabular Data](https://arxiv.org/abs/2106.11959)
- [Lisensi font Manrope](dist/OFL.txt)

[**Buka NadaScope**](https://uap-machine-learning-spotify.streamlit.app/) · [Kembali ke atas](#nadascope)
