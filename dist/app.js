const $ = (id) => document.getElementById(id),
  fmt = (v) => (v * 100).toFixed(2).replace('.', ',') + '%',
  esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
let seed,
  a,
  likes = [];
try {
  likes = JSON.parse(localStorage.nada || '[]');
} catch {}
if (!Array.isArray(likes)) likes = [];
const fields = [
  'Durasi (detik)',
  'Danceability',
  'Energi',
  'Nada dasar',
  'Loudness (dB)',
  'Mode mayor',
  'Speechiness',
  'Akustik',
  'Instrumental',
  'Live',
  'Valensi',
  'Tempo (BPM)',
  'Birama',
];
const order = [2, 7, 10, 11, 9, 1, 8, 0, 3, 4, 5, 6, 12];
const bounds = fields.map((_, i) => [
  Math.min(...tracks.map((t) => t[i + 5])),
  Math.max(...tracks.map((t) => t[i + 5])),
]);

function art(t) {
  const id = t[3];
  return (
    '<span class="art" style="background-position:' +
    (id % 3) * 50 +
    '% ' +
    Math.floor(id / 3) * 50 +
    '%"></span>'
  );
}
const routes = {
  beranda: 'home',
  studio: 'workroom',
  koleksi: 'catalog',
  kuis: 'quiz',
  tersimpan: 'library',
  tentang: 'info',
  evaluasi: 'eval',
};
function go() {
  const key = location.hash.slice(1);
  const route = Object.hasOwn(routes, key) ? key : 'beranda';
  for (const [k, section] of Object.entries(routes)) $(section).hidden = k !== route;
  document.querySelectorAll('header a').forEach((el) => {
    if (el.hash === '#' + route) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  document.body.classList.toggle('home', route === 'beranda');
  $('matches').hidden = true;
  if (route === 'koleksi') drawCatalog();
  if (route === 'tersimpan') library();
  if (route === 'kuis' && !round) startQuiz();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', go);
function library() {
  $('count').textContent = likes.length;
  $('count').hidden = !likes.length;
  $('save').textContent = likes.includes(seed[0]) ? '♥ Tersimpan' : '♡ Simpan';
  const rows = likes.map((id) => tracks.find((t) => t[0] === id)).filter(Boolean);
  $('list').innerHTML =
    rows.map((t) => card(t)).join('') ||
    '<p>Tekan ♡ di Studio untuk menyimpan lagu di perangkat ini.</p>';
}
function toggle(id) {
  likes = likes.includes(id) ? likes.filter((x) => x !== id) : [id, ...likes];
  try {
    localStorage.nada = JSON.stringify(likes);
  } catch {
    alert('Penyimpanan dibatasi browser. Lagu hanya disimpan sementara.');
  }
  library();
  recommend();
  if (!$('catalog').hidden) drawCatalog();
}
function card(t, d) {
  const idx = tracks.indexOf(t);
  return (
    '<div class="item"><button class="song" data-track="' +
    idx +
    '">' +
    art(t) +
    '<div><b>' +
    esc(t[1]) +
    '</b><p>' +
    esc(t[2]) +
    '</p><em>' +
    labels[t[3]] +
    (d == null ? '' : ' · ' + d.toFixed(3).replace('.', ',')) +
    '</em></div></button><button class="heart" aria-label="Ubah simpan lagu" data-like="' +
    idx +
    '">' +
    (likes.includes(t[0]) ? '♥' : '♡') +
    '</button></div>'
  );
}
document.onclick = (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.track != null) choose(tracks[b.dataset.track]);
  if (b?.dataset.like != null) toggle(tracks[b.dataset.like][0]);
  if (!e.target.closest('.search') || b) $('matches').hidden = true;
};
const titles = tracks.map((t) => (t[1] + ' ' + t[2]).toLowerCase());
$('query').oninput = $('query').onfocus = () => {
  const q = $('query').value.toLowerCase().trim(),
    ids = [];
  for (let i = 0; i < titles.length && ids.length < 7; i++)
    if (titles[i].includes(q)) ids.push(i);
  $('matches').innerHTML =
    ids
      .map(
        (i) =>
          '<button data-track="' +
          i +
          '">' +
          esc(tracks[i][1]) +
          '<p>' +
          esc(tracks[i][2]) +
          '</p></button>',
      )
      .join('') || 'Lagu tidak ditemukan.';
  $('matches').hidden = false;
};
$('query').onkeydown = (e) => {
  if (e.key === 'Escape') $('matches').hidden = true;
  if (e.key === 'Enter') $('matches').querySelector('button')?.click();
};
$('save').onclick = () => toggle(seed[0]);
$('shuffle').onclick = () => choose(tracks[Math.floor(Math.random() * tracks.length)]);
$('reset').onclick = () => choose(seed);
$('model').innerHTML = lab.models.map((m) => '<option>' + m.kind + '</option>').join('');
$('model').selectedIndex = lab.winner;
$('model').onchange = render;
$('filter').innerHTML += labels
  .map((l, i) => '<option value="' + i + '">' + l + '</option>')
  .join('');
$('filter').onchange = recommend;
function recommend() {
  $('rec').innerHTML = nearest(a, seed, +$('filter').value)
    .map(([t, d]) => card(t, d))
    .join('');
}
function show(i) {
  const v = a[i],
    s = $('s' + i);
  $('v' + i).textContent =
    i === 0
      ? Math.round(v / 1000)
      : [3, 5, 12].includes(i)
        ? v
        : i === 11 || i === 4
          ? v.toFixed(1)
          : v.toFixed(2);
  $('v' + i).textContent = $('v' + i).textContent.replace('.', ',');
  const stop = ((v - s.min) / (s.max - s.min)) * 100;
  s.style.setProperty('--stop', stop + '%');
  s.setAttribute('aria-valuetext', $('v' + i).textContent);
}
let timer;
function choose(t, navigate = true) {
  seed = t;
  a = profile(t);
  if (navigate) {
    if (location.hash !== '#studio') location.hash = 'studio';
    else go();
  }
  $('query').value = '';
  $('tag').textContent = labels[t[3]];
  $('song').textContent = t[1];
  $('artist').textContent = t[2].replaceAll(';', ', ');
  $('spotify').href = 'https://open.spotify.com/track/' + encodeURIComponent(t[0]);
  $('sliders').innerHTML = $('extra').innerHTML = '';
  order.forEach((i, j) => {
    const el = document.createElement('label'),
      step = [0, 3, 5, 12].includes(i) ? 1 : 0.000001;
    el.innerHTML =
      (i === 11 ? 'Tempo' : fields[i]) +
      '<span id="v' +
      i +
      '"></span><input type="range" min="' +
      bounds[i][0] +
      '" max="' +
      bounds[i][1] +
      '" step="' +
      step +
      '" value="' +
      a[i] +
      '" id="s' +
      i +
      '">';
    el.querySelector('input').setAttribute('aria-label', fields[i]);
    $(j < 5 ? 'sliders' : 'extra').append(el);
    show(i);
    $('s' + i).oninput = (e) => {
      a[i] = +e.target.value;
      show(i);
      render();
      clearTimeout(timer);
      timer = setTimeout(recommend, 150);
    };
  });
  render();
  recommend();
  library();
}
function render() {
  let m = lab.models[$('model').selectedIndex],
    p = predict(a, m),
    rank = p.map((v, i) => i).sort((i, j) => p[j] - p[i]),
    k = rank[0];
  $('status').textContent = a.some((v, i) => v !== seed[5 + i])
    ? 'SIMULASI AUDIO'
    : 'LAGU ACUAN';
  $('prediction').innerHTML =
    '<div class="winner"><span>' +
    fmt(p[k]) +
    '</span>' +
    labels[k] +
    '</div><p>Genre katalog · ' +
    labels[seed[3]] +
    '</p>' +
    rank
      .slice(0, 3)
      .map(
        (i) =>
          '<div class="score"><span>' +
          fmt(p[i]) +
          '</span>' +
          labels[i] +
          '</div><div class="meter"><div style="width:' +
          100 * p[i] +
          '%"></div></div>',
      )
      .join('');
  updateComparison();
  const effects = a
    .map((_, i) => {
      const b = a.slice();
      b[i] = lab.med[i];
      return [i, (p[k] - predict(b, m)[k]) * 100];
    })
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  $('explain').innerHTML =
    '<p>Selisih skor ' +
    labels[k] +
    ' dibanding saat satu fitur diganti dengan median data latih, dalam poin persentase.</p>' +
    effects
      .slice(0, 4)
      .map(
        ([i, v]) =>
          '<div class="score"><span>' +
          (v > 0 ? '+' : '') +
          v.toFixed(2).replace('.', ',') +
          '</span>' +
          fields[i] +
          '</div>',
      )
      .join('') +
    '<p>Ini uji sensitivitas lokal. Selisih tidak menunjukkan hubungan sebab-akibat.</p>';
}

function updateComparison() {
  const genres = [];
  $('comparison').innerHTML = lab.models
    .map((m, i) => {
      const p = predict(a, m),
        hi = Math.max(...p),
        genre = labels[p.indexOf(hi)];
      genres.push(genre);
      return (
        '<button class="compare-row" data-model="' +
        i +
        '" aria-expanded="' +
        ($('details').open && $('model').selectedIndex === i) +
        '"><b>' +
        m.kind +
        '</b><span>' +
        genre +
        '</span><em>' +
        fmt(hi) +
        '</em><i><u style="width:' +
        hi * 100 +
        '%"></u></i></button>'
      );
    })
    .join('');
  const same = genres.every((g) => g === genres[0]);
  $('agreement').innerHTML = same
    ? '<b>✓</b> Ketiga model memprediksi ' + genres[0]
    : 'Model memberikan prediksi berbeda';
}
$('comparison').onclick = (e) => {
  const b = e.target.closest('button[data-model]');
  if (!b) return;
  $('model').selectedIndex = +b.dataset.model;
  $('details').open = true;
  render();
  $('model').focus({ preventScroll: true });
};
$('details').ontoggle = updateComparison;
let page = 0,
  visible = tracks;
$('find').oninput = () => {
  const query = $('find').value.trim().toLowerCase();
  visible = query ? tracks.filter((t, i) => titles[i].includes(query)) : tracks;
  page = 0;
  drawCatalog();
};
$('back').onclick = () => {
  page--;
  drawCatalog();
};
$('next').onclick = () => {
  page++;
  drawCatalog();
};
function drawCatalog() {
  const max = Math.ceil(visible.length / 12);
  $('total').textContent = visible.length
    ? nfmt(visible.length) + ' lagu · Pilih lagu untuk membuka Studio.'
    : 'Lagu tidak ditemukan. Coba judul atau artis lain.';
  $('page').textContent = max ? nfmt(page + 1) + ' / ' + nfmt(max) : '';
  $('back').disabled = page <= 0;
  $('next').disabled = page + 1 >= max;
  $('collection').innerHTML = visible
    .slice(page * 12, page * 12 + 12)
    .map((t) => card(t))
    .join('');
}
let round;
function sample(items, n) {
  const pool = items.slice(),
    list = [];
  while (list.length < n) list.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return list;
}
function startQuiz() {
  round = { tracks: sample(tracks, 5), index: 0, score: 0 };
  quizQuestion();
}
function quizQuestion() {
  const { index, score } = round;
  $('progress').textContent = 'Skor ' + score + ' / 5';
  if (index === 5) {
    $('question').innerHTML =
      '<h1>' +
      score +
      ' dari 5 jawaban benar</h1><p>Kamu telah menyelesaikan kuis. Coba lagu lain atau uji fitur audio di Studio.</p><div class="buttons"><button class="primary" id="retry">Main lagi</button><a href="#studio">Masuk Studio</a></div>';
    $('retry').onclick = startQuiz;
    return;
  }
  const t = round.tracks[index],
    features = profile(t),
    answer = labels[t[3]],
    options = sample(
      [
        answer,
        ...sample(
          labels.filter((g) => g !== answer),
          3,
        ),
      ],
      4,
    );
  $('question').innerHTML =
    '<small>SOAL ' +
    (index + 1) +
    ' DARI 5</small><h1>' +
    esc(t[1]) +
    '</h1><p>' +
    esc(t[2].replaceAll(';', ', ')) +
    '</p><div class="clues">' +
    [2, 7, 10, 11]
      .map(
        (i) =>
          '<span>' +
          fields[i] +
          '<b>' +
          features[i].toFixed(i === 11 ? 1 : 2).replace('.', ',') +
          '</b></span>',
      )
      .join('') +
    '</div><p>Menurutmu, apa kelompok genre lagu ini di katalog?</p><div class="options">' +
    options.map((g) => '<button>' + g + '</button>').join('') +
    '</div><div id="feedback" role="status"></div>';
  const buttons = document.querySelectorAll('.options button');
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        const correct = options[i] === answer;
        if (correct) round.score++;
        buttons.forEach((b, j) => {
          b.disabled = true;
          if (options[j] === answer) b.classList.add('right');
          else if (i === j) b.classList.add('wrong');
        });
        $('progress').textContent = 'Skor ' + round.score + ' / 5';
        const guesses = lab.models.map((m) => {
          const scores = predict(features, m);
          return m.kind + ' · ' + labels[scores.indexOf(Math.max(...scores))];
        });
        $('feedback').innerHTML =
          '<h3>' +
          (correct ? 'Benar! ' : 'Jawaban katalog · ') +
          answer +
          '</h3><p>' +
          guesses.join('<br>') +
          '</p><div class="buttons"><button class="primary" id="advance">' +
          (index === 4 ? 'Lihat hasil' : 'Soal berikutnya') +
          '</button><button data-track="' +
          tracks.indexOf(t) +
          '">Coba di Studio</button></div>';
        $('advance').onclick = () => {
          round.index++;
          quizQuestion();
          window.scrollTo(0, 0);
        };
      }),
  );
}
function table(header, rows) {
  return (
    '<div class="table-scroll"><table><thead><tr>' +
    header.map((v) => '<th scope="col">' + v + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows
      .map(
        (row) =>
          '<tr>' +
          row
            .map((v, j) => (j ? '<td>' + v + '</td>' : '<th scope="row">' + v + '</th>'))
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table></div>'
  );
}
const selected = lab.models[lab.winner];
const architecture = [
  'MLP menggabungkan 13 fitur melalui dua lapisan tersembunyi. Ukuran lapisannya 128 dan 96 neuron.',
  'TabNet memilih fitur yang relevan untuk setiap lagu pada tiga tahap keputusan. Hasil ketiga tahap dijumlahkan sebelum klasifikasi.',
  'FT-Transformer mengubah 13 fitur menjadi token. Dua blok perhatian dengan empat kepala mempelajari hubungan antartoken.',
];
const testLeader = lab.models.reduce((l, m) => (l.report.accuracy > m.report.accuracy ? l : m));
const nfmt = (n) => n.toLocaleString('id-ID');
const hitCount = (m) => m.matrix.reduce((s, row, i) => s + row[i], 0);
$('eval').innerHTML =
  '<h1>Evaluasi model</h1><p>' +
  lab.sizes.map((n, i) => nfmt(n) + ' lagu ' + ['latih', 'validasi', 'uji'][i]).join(' · ') +
  '</p>' +
  '<article><h3>Perbandingan tiga arsitektur</h3>' +
  table(
    ['Model', 'Epoch terbaik', 'F1 makro validasi', 'Akurasi uji', 'F1 makro uji', 'Top 3 uji'],
    lab.models.map((m) => [
      m.kind,
      m.epoch,
      fmt(m.valid),
      fmt(m.report.accuracy),
      fmt(m.report['macro avg']['f1-score']),
      fmt(m.top3),
    ]),
  ) +
  '<p><b>' +
  selected.kind +
  '</b> menjadi model utama karena F1 makro validasinya tertinggi. Metrik ini memberi bobot sama pada setiap genre. ' +
  testLeader.kind +
  ' meraih akurasi uji tertinggi dengan ' +
  nfmt(hitCount(testLeader)) +
  ' prediksi benar dari ' +
  nfmt(lab.sizes[2]) +
  ' lagu. Model utama dipilih sebelum data uji dinilai.</p>' +
  '<details><summary>Bagaimana eksperimennya dilakukan?</summary><p>Data latih menentukan standardisasi dan bobot kelas. Setiap model memakai pembagian data yang sama. Pada MLP, laju belajar 0,001 menghasilkan F1 makro validasi ' +
  fmt(lab.tuning.mlp1.valid) +
  ', sedangkan 0,003 menghasilkan ' +
  fmt(lab.tuning.mlp2.valid) +
  '.</p><p>Jika semua lagu diprediksi sebagai genre terbanyak dalam data latih, akurasi uji hanya ' +
  fmt(lab.baseline) +
  '. Top 3 menghitung seberapa sering genre acuan masuk tiga skor tertinggi. Kualitas rekomendasi memerlukan penilaian pendengar tersendiri.</p></details></article>' +
  '<div class="flex sub"><h3>Telusuri hasil uji</h3><select id="reportModel" aria-label="Pilih model evaluasi">' +
  lab.models.map((m) => '<option>' + m.kind + '</option>').join('') +
  '</select></div><div id="reportBody"></div>';
function drawReport() {
  const i = $('reportModel').selectedIndex,
    m = lab.models[i],
    rep = m.report;
  const sorted = labels.slice().sort((a, b) => rep[b]['f1-score'] - rep[a]['f1-score']);
  const best = sorted[0],
    worst = sorted.at(-1),
    k = labels.indexOf(worst);
  const mistakes = m.matrix[k].map((n, j) => (j === k ? 0 : n));
  const miss = Math.max(...mistakes),
    wrong = labels[mistakes.indexOf(miss)];
  const heat = m.matrix.map((row, r) => [
    labels[r],
    ...row.map((value, c) => {
      const pct = value / rep[labels[r]].support;
      const tip =
        labels[r] +
        ' diprediksi sebagai ' +
        labels[c] +
        ' · ' +
        value +
        ' lagu (' +
        fmt(pct) +
        ')';
      return (
        '<button class="cell" data-detail="' +
        esc(tip) +
        '" aria-label="' +
        esc(tip) +
        '" style="background:rgba(146,94,252,' +
        (0.07 + pct * 1.07) +
        ')">' +
        value +
        '</button>'
      );
    }),
  ]);
  $('reportBody').innerHTML =
    '<article><h3>' +
    m.kind +
    '</h3><p>' +
    architecture[i] +
    '</p>' +
    table(
      ['Keluarga genre', 'Presisi', 'Recall', 'F1', 'Lagu uji'],
      labels.map((l) => {
        const r = rep[l];
        return [l, fmt(r.precision), fmt(r.recall), fmt(r['f1-score']), nfmt(r.support)];
      }),
    ) +
    '<p>F1 tertinggi ada pada ' +
    best +
    ' (' +
    fmt(rep[best]['f1-score']) +
    '), sedangkan F1 terendah pada ' +
    worst +
    ' (' +
    fmt(rep[worst]['f1-score']) +
    ').</p></article>' +
    '<article class="heat"><h3>Matriks kesalahan</h3><p>Baris menunjukkan genre acuan dan kolom menunjukkan prediksi. Pilih angka untuk membaca rinciannya. Sel diagonal menunjukkan prediksi benar.</p>' +
    '<div class="readout" id="detail" aria-live="polite">' +
    miss +
    ' lagu ' +
    worst +
    ' diprediksi sebagai ' +
    wrong +
    '.</div>' +
    table(
      [
        'Genre acuan',
        [
          'Elektronik',
          'Rock',
          'Metal',
          'Pop',
          'Folk / Country',
          'Jazz / Soul',
          'Latin',
          'Klasik / Instr.',
          'Hip-hop / Reggae',
        ],
      ].flat(),
      heat,
    ) +
    '</article>';
}
$('reportModel').selectedIndex = lab.winner;
$('reportModel').onchange = drawReport;
$('reportBody').onclick = (e) => {
  const cell = e.target.closest('[data-detail]');
  if (!cell) return;
  document.querySelectorAll('.cell.chosen').forEach((el) => el.classList.remove('chosen'));
  cell.classList.add('chosen');
  $('detail').textContent = cell.dataset.detail;
};
drawReport();
$('mapping').innerHTML = labels
  .map((l) => '<p><b>' + l + '</b> · ' + lab.groups[l] + '</p>')
  .join('');
choose(tracks.find((t) => t[1] === 'Glimpse of Us' && t[2] === 'Joji') || tracks[1], false);
go();
