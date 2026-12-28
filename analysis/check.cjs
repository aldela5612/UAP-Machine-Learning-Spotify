// Jalankan dengan node analysis/check.cjs. Tidak perlu Python atau jaringan.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const load = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');
const run = vm.compileFunction(
  ['models', 'tracks', 'engine'].map((file) => load('../dist/' + file + '.js')).join('\n') +
    '\nreturn {lab, tracks, predict, nearest, profile, labels}',
  [],
);
const { lab, tracks, predict, nearest, profile, labels } = run();
const report = JSON.parse(load('results.json'));
const compact = JSON.parse(JSON.stringify(lab));
delete compact.probes;
compact.models.forEach((m) => delete m.weights);
assert.deepEqual(compact, report, 'Laporan dan model web tidak sinkron');
assert.equal(tracks.length, 62685);
assert.equal(new Set(tracks.map((t) => t[0])).size, tracks.length);
assert.equal(new Set(tracks.map((t) => profile(t).join(','))).size, tracks.length);
assert.deepEqual(
  lab.models.map((m) => m.kind),
  ['MLP', 'TabNet', 'FT-Transformer'],
);
assert.equal(lab.models[lab.winner].valid, Math.max(...lab.models.map((m) => m.valid)));
assert.equal(lab.probes.length, 32);
assert.deepEqual(lab.sizes, [43879, 9403, 9403]);
lab.models.forEach((m, i) => {
  let error = 0;
  assert.equal(
    m.matrix.flat().reduce((s, n) => s + n, 0),
    lab.sizes[2],
  );
  for (const probe of lab.probes) {
    const p = predict(probe.x, m);
    assert.equal(p.length, 9);
    assert.ok(Math.abs(p.reduce((s, t) => s + t, 0) - 1) < 1e-7);
    p.forEach((v, j) => {
      error = Math.max(error, Math.abs(v - probe.probs[i][j]));
    });
  }
  console.log(m.kind, '| selisih maksimum JS vs. PyTorch:', error);
  assert.ok(error < 0.0001, m.kind + ' melampaui toleransi');
});
for (let k = -1; k < labels.length; k++) {
  const seed = tracks[k + 1],
    rows = nearest(profile(seed), seed, k);
  assert.equal(rows.length, 6);
  assert.equal(new Set(rows.map(([u]) => u[2].split(';')[0].toLowerCase())).size, 6);
  rows.forEach(([u, d], j) => {
    assert.notEqual(u[0], seed[0]);
    assert.notEqual(u[1].toLowerCase(), seed[1].toLowerCase());
    if (k >= 0) assert.equal(u[3], k);
    assert.ok(Number.isFinite(d) && d >= 0 && (!j || d >= rows[j - 1][1]));
  });
}
console.log('Lulus | 96 prediksi, katalog, laporan, semua genre dan 9 filter.');

// Opsional. Rekonstruksi indeks uji dari CSV dengan prosedur split yang sama.
if (process.argv.includes('--full')) {
  const { execFileSync } = require('node:child_process');
  const script = [
    'from analysis.train import dataset',
    'import json',
    'd, _, _, y, _, _, te, _ = dataset()',
    'print(json.dumps(list(zip(d.iloc[te].track_id.tolist(),y[te].tolist()))))',
  ].join('\n');
  const test = JSON.parse(
    execFileSync(process.env.PYTHON || 'python', ['-c', script], {
      cwd: path.join(__dirname, '..'),
      encoding: 'utf8',
      maxBuffer: 4 * 1024 * 1024,
    }),
  );
  assert.equal(test.length, lab.sizes[2]);
  const byId = new Map(tracks.map((t) => [t[0], t]));
  for (const model of lab.models) {
    const matrix = labels.map(() => Array(labels.length).fill(0));
    let top = 0;
    for (const [id, actual] of test) {
      const t = byId.get(id);
      assert.equal(t[3], actual);
      const p = predict(profile(t), model);
      const rank = p.map((_, i) => i).sort((a, b) => p[b] - p[a]);
      matrix[actual][rank[0]]++;
      if (rank.slice(0, 3).includes(actual)) top++;
    }
    assert.deepEqual(matrix, model.matrix);
    assert.equal(top / test.length, model.top3);
    console.log(model.kind, '| matriks dan Top-3 cocok pada', test.length, 'lagu.');
  }
}
