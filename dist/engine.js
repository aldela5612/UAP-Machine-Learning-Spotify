const labels = Object.keys(lab.groups);
function norm(a) {
  return a.map((v, i) =>
    Math.max(
      -5,
      Math.min(
        5,
        ((i === 0 ? Math.log1p(v) : [6, 8, 9].includes(i) ? Math.sqrt(v) : v) - lab.mean[i]) /
          lab.std[i],
      ),
    ),
  );
}
// Bobot linear mengikuti tata letak PyTorch [keluaran, masukan].
function linear(x, w, key) {
  const rows = w[key + '.weight'],
    bias = w[key + '.bias'];
  return rows.map((row, i) => {
    let y = bias ? bias[i] : 0;
    for (let j = 0; j < row.length; j++) y += row[j] * x[j];
    return y;
  });
}
function batchNorm(x, w, key) {
  const mu = w[key + '.running_mean'],
    v = w[key + '.running_var'];
  const scale = w[key + '.weight'],
    b = w[key + '.bias'];
  return x.map((t, i) => ((t - mu[i]) / Math.sqrt(v[i] + 1e-5)) * scale[i] + b[i]);
}
function layerNorm(x, w, key) {
  const mu = x.reduce((a, b) => a + b, 0) / x.length;
  const v = x.reduce((s, t) => s + (t - mu) ** 2, 0) / x.length;
  const scale = w[key + '.weight'],
    b = w[key + '.bias'];
  return x.map((t, i) => ((t - mu) / Math.sqrt(v + 1e-5)) * scale[i] + b[i]);
}
function softmax(logits) {
  const max = Math.max(...logits),
    e = logits.map((x) => Math.exp(x - max));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}
function mlp(x, w) {
  const silu = (t) => t / (1 + Math.exp(-t));
  const h = batchNorm(linear(x, w, '0'), w, '1').map(silu);
  const u = batchNorm(linear(h, w, '4'), w, '5').map(silu);
  return linear(u, w, '8');
}
function sparsemax(z) {
  const sorted = z.slice().sort((a, b) => b - a);
  let total = 0,
    tau = 0;
  for (let i = 0; i < sorted.length; i++) {
    total += sorted[i];
    if (1 + (i + 1) * sorted[i] > total) tau = (total - 1) / (i + 1);
  }
  return z.map((t) => Math.max(t - tau, 0));
}
function tabnet(x, w) {
  // GLU bersama dan dua GLU spesifik di setiap tahap.
  function transform(input, prefix) {
    let state = input;
    for (const layer of [
      'shared.glu_layers.0',
      'specifics.glu_layers.0',
      'specifics.glu_layers.1',
    ]) {
      const k = 'encoder.' + prefix + '.' + layer;
      const z = batchNorm(linear(state, w, k + '.fc'), w, k + '.bn.bn');
      const h = z.slice(0, 32).map((t, i) => t / (1 + Math.exp(-z[i + 32])));
      state = layer.startsWith('shared') ? h : h.map((t, i) => (t + state[i]) * Math.SQRT1_2);
    }
    return state;
  }
  const input = batchNorm(x, w, 'encoder.initial_bn');
  let att = transform(input, 'initial_splitter').slice(16);
  const prior = Array(13).fill(1),
    decision = Array(16).fill(0);
  for (let step = 0; step < 3; step++) {
    const k = 'encoder.att_transformers.' + step;
    const logits = batchNorm(linear(att, w, k + '.fc'), w, k + '.bn.bn');
    const mask = sparsemax(logits.map((t, i) => t * prior[i]));
    mask.forEach((t, i) => {
      prior[i] *= 1.5 - t;
    });
    const h = transform(
      input.map((v, i) => v * mask[i]),
      'feat_transformers.' + step,
    );
    for (let j = 0; j < 16; j++) decision[j] += Math.max(h[j], 0);
    att = h.slice(16);
  }
  return linear(decision, w, 'final_mapping');
}
function ftTransformer(x, w) {
  // Ciri numerik menjadi 13 token dengan embedding tersendiri.
  let tokens = [
    w.cls[0][0],
    ...x.map((v, i) => w.scale[i].map((s, j) => s * v + w.bias[i][j])),
  ];
  for (let block = 0; block < 2; block++) {
    const k = 'blocks.' + block + '.';
    const qkv = tokens.map((t) => linear(block ? layerNorm(t, w, k + 'pre') : t, w, k + 'qkv'));
    const active = block ? tokens.slice(0, 1) : tokens;
    tokens = active.map((t, i) => {
      const ctx = Array(32).fill(0);
      for (let start = 0; start < 32; start += 8) {
        const scores = qkv.map((key) => {
          let z = 0;
          for (let j = start; j < start + 8; j++) z += qkv[i][j] * key[32 + j];
          return z / Math.sqrt(8);
        });
        softmax(scores).forEach((p, n) => {
          for (let j = start; j < start + 8; j++) ctx[j] += p * qkv[n][64 + j];
        });
      }
      const h = linear(ctx, w, k + 'project').map((v, j) => v + t[j]);
      const z = linear(layerNorm(h, w, k + 'norm'), w, k + 'up');
      const gate = z.slice(0, 48).map((v, j) => v * Math.max(0, z[48 + j]));
      return linear(gate, w, k + 'down').map((v, j) => v + h[j]);
    });
  }
  return linear(
    layerNorm(tokens[0], w, 'head.0').map((t) => Math.max(t, 0)),
    w,
    'head.2',
  );
}
function predict(a, m) {
  const models = { MLP: mlp, TabNet: tabnet, 'FT-Transformer': ftTransformer };
  return softmax(models[m.kind](norm(a), m.weights));
}
const profile = (t) => t.slice(5),
  vectors = tracks.map((t) => norm(profile(t)));
function nearest(a, seed, filter = -1) {
  const q = norm(a),
    list = [];
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    if (
      t[0] === seed[0] ||
      t[1].toLowerCase() === seed[1].toLowerCase() ||
      (filter >= 0 && t[3] !== filter)
    )
      continue;
    let d = 0;
    for (let j = 0; j < 13; j++) d += (vectors[i][j] - q[j]) ** 2;
    list.push([i, Math.sqrt(d / 13)]);
  }
  list.sort((a, b) => a[1] - b[1]);
  const found = new Set(),
    result = [];
  for (const [i, d] of list) {
    const name = tracks[i][2].split(';')[0].toLowerCase();
    if (found.has(name)) continue;
    found.add(name);
    result.push([tracks[i], d]);
    if (result.length === 6) break;
  }
  return result;
}
