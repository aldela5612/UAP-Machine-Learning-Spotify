const $ = (id) => document.getElementById(id),
  fmt = (v) => (v * 100).toFixed(2).replace('.', ',') + '%',
  esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
let seed,
  a,
  likes = [];
try {
  likes = JSON.parse(localStorage.nada || '[]');
} catch {}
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
const order = [1, 2, 7, 10, 11, 8, 0, 3, 4, 5, 6, 9, 12];
const bounds = fields.map((_, i) => [
  Math.min(...tracks.map((t) => t[i + 5])),
  Math.max(...tracks.map((t) => t[i + 5])),
]);
function art(t) {
  const u = [...t[0]].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
  return (
    '<svg class="art" viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="hsl(' +
    u +
    ',45%,22%)"/><circle cx="100" cy="82" r="61" fill="hsl(' +
    ((u + 95) % 360) +
    ',100%,78%)"/>' +
    Array.from(
      { length: 52 },
      (_, i) =>
        '<path d="M-5 ' +
        (95 + i * 3) +
        ' Q50 ' +
        (10 + i * 5 + (u % 30)) +
        ' 100 ' +
        (107 + i * 2) +
        ' T210 ' +
        (74 + i * 3) +
        '" fill="none" stroke="hsl(' +
        ((u + i * 2) % 360) +
        ',83%,' +
        (75 - i * 0.65) +
        '%)" stroke-width="3"/>',
    ).join('') +
    '<text x="12" y="22" font-family="monospace" font-size="11" fill="white">NS / ' +
    String(u).padStart(3, '0') +
    '</text></svg>'
  );
}
function waves() {
  const c = document.querySelector('canvas'),
    w = (c.width = c.clientWidth * 2),
    h = (c.height = c.clientHeight * 2),
    g = c.getContext('2d');
  for (let n = 0; n < 95; n++) {
    const p = n / 94;
    g.beginPath();
    for (let i = 0; i <= 400; i++) {
      let x = i / 400;
      let y =
        0.56 +
        0.25 * Math.sin(x * 9 + p * 2.8) +
        0.14 * Math.cos(19 * x - p * 2) +
        0.25 * (p - 0.5);
      g.lineTo(w * x, y * h);
    }
    let grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#ddafff25');
    grad.addColorStop(0.53, '#eaaeff09');
    grad.addColorStop(0.84, 'hsla(' + (252 + p * 115) + ',100%,80%,.85)');
    grad.addColorStop(1, '#ffc4b895');
    g.strokeStyle = grad;
    g.lineWidth = 1.45;
    g.stroke();
  }
}
new ResizeObserver(waves).observe($('hero'));
function go(page) {
  ['studio', 'eval', 'info', 'library'].forEach((id) => ($(id).hidden = id !== page));
  document
    .querySelectorAll('nav button,#saved')
    .forEach((b, i) =>
      b.classList.toggle('on', ['studio', 'eval', 'info', 'library'][i] === page),
    );
  if (page === 'library') library();
  window.scrollTo(0, 0);
}
document
  .querySelectorAll('nav button,#saved')
  .forEach((b, i) => (b.onclick = () => go(['studio', 'eval', 'info', 'library'][i])));
function library() {
  $('count').textContent = likes.length;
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
    (d == null ? '' : ' · ' + d.toFixed(3)) +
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
  const stop = ((v - s.min) / (s.max - s.min)) * 100;
  s.style.background = 'linear-gradient(90deg,#bb9aff ' + stop + '%,#373546 ' + stop + '%)';
}
let timer;
function choose(t) {
  seed = t;
  a = profile(t);
  go('studio');
  $('query').value = '';
  $('cover').innerHTML = art(t);
  $('song').textContent = t[1];
  $('artist').textContent = t[2].replaceAll(';', ', ');
  $('spotify').href = 'https://open.spotify.com/track/' + encodeURIComponent(t[0]);
  $('sliders').innerHTML = $('extra').innerHTML = '';
  order.forEach((i, j) => {
    const el = document.createElement('label'),
      step = [0, 3, 5, 12].includes(i) ? 1 : 0.000001;
    el.innerHTML =
      fields[i] +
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
    $(j < 6 ? 'sliders' : 'extra').append(el);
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
          v.toFixed(2) +
          '</span>' +
          fields[i] +
          '</div>',
      )
      .join('') +
    '<p>Ini uji sensitivitas lokal. Selisih tidak menunjukkan hubungan sebab-akibat.</p>';
}
function updateComparison() {
  if (!$('compare').open) return;
  $('comparison').innerHTML =
    lab.models
      .map((model, i) => {
        const score = predict(a, model),
          hi = Math.max(...score);
        return (
          '<button class="compare-row ' +
          (i === $('model').selectedIndex ? 'active' : '') +
          '" data-model="' +
          i +
          '"><b>' +
          model.kind +
          '</b><span>' +
          labels[score.indexOf(hi)] +
          '</span><em>' +
          fmt(hi) +
          '</em></button>'
        );
      })
      .join('') +
    '<p class="hint">Pilih satu baris untuk melihat tiga prediksi teratas dan pengaruh fiturnya.</p>';
}
$('compare').ontoggle = updateComparison;
$('comparison').onclick = (e) => {
  const button = e.target.closest('button[data-model]');
  if (button) {
    $('model').selectedIndex = Number(button.dataset.model);
    render();
  }
};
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
choose(tracks[1]);
