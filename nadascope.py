"""Inferensi untuk NadaScope. Tidak memerlukan unduhan, GPU, atau pelatihan ulang."""

import json
from pathlib import Path

import numpy as np

BASE = Path(__file__).resolve().parent
FIELDS = (
    "Durasi (ms)",
    "Danceability",
    "Energi",
    "Nada dasar",
    "Loudness (dB)",
    "Mode mayor",
    "Speechiness",
    "Akustik",
    "Instrumental",
    "Live",
    "Valensi",
    "Tempo (BPM)",
    "Birama",
)
MAIN = (2, 7, 10, 11, 9)
EXTRA = (1, 8, 0, 3, 4, 5, 6, 12)


def read_export(filename, variable):
    """Baca JSON hasil analysis/train.py tanpa mengeksekusi JavaScript."""
    raw = (BASE / "dist" / filename).read_text(encoding="utf-8").strip()
    prefix = f"const {variable}="
    if not raw.startswith(prefix) or not raw.endswith(";"):
        raise ValueError(f"Format ekspor {filename} tidak dikenali")
    return json.loads(raw[len(prefix) : -1])


def linear(x, w, key):
    return x @ w[key + ".weight"].T + w.get(key + ".bias", 0)


def batch_norm(x, w, key):
    z = (x - w[key + ".running_mean"]) / np.sqrt(w[key + ".running_var"] + 1e-5)
    return z * w[key + ".weight"] + w[key + ".bias"]


def layer_norm(x, w, key):
    centered = x - x.mean(axis=-1, keepdims=True)
    z = centered / np.sqrt(np.mean(centered**2, axis=-1, keepdims=True) + 1e-5)
    return z * w[key + ".weight"] + w[key + ".bias"]


def softmax(x):
    exp = np.exp(x - x.max(axis=-1, keepdims=True))
    return exp / exp.sum(axis=-1, keepdims=True)


def mlp(x, w):
    for fc, bn in (("0", "1"), ("4", "5")):
        z = batch_norm(linear(x, w, fc), w, bn)
        x = z / (1 + np.exp(-z))  # SiLU
    return linear(x, w, "8")


def sparsemax(x):
    ordered = np.sort(x)[::-1]
    sums = np.cumsum(ordered)
    count = np.count_nonzero(1 + np.arange(1, len(x) + 1) * ordered > sums)
    threshold = (sums[count - 1] - 1) / count
    return np.maximum(0, x - threshold)


def tabnet(x, w):
    def transform(state, prefix):
        for layer in (
            "shared.glu_layers.0",
            "specifics.glu_layers.0",
            "specifics.glu_layers.1",
        ):
            k = "encoder." + prefix + "." + layer
            z = batch_norm(linear(state, w, k + ".fc"), w, k + ".bn.bn")
            value, gate = np.split(z, 2)
            h = value / (1 + np.exp(-gate))
            state = h if layer.startswith("shared") else (state + h) / np.sqrt(2)
        return state

    x = batch_norm(x, w, "encoder.initial_bn")
    att = transform(x, "initial_splitter")[16:]
    prior, decision = np.ones_like(x), np.zeros(16)
    for step in range(3):
        k = f"encoder.att_transformers.{step}"
        logits = batch_norm(linear(att, w, k + ".fc"), w, k + ".bn.bn")
        mask = sparsemax(logits * prior)
        prior *= 1.5 - mask
        h = transform(x * mask, f"feat_transformers.{step}")
        decision += np.maximum(h[:16], 0)
        att = h[16:]
    return linear(decision, w, "final_mapping")


def ft_transformer(x, w):
    tokens = np.vstack((w["cls"][0, 0], x[:, None] * w["scale"] + w["bias"]))
    for block in range(2):
        k = f"blocks.{block}."
        pre = layer_norm(tokens, w, k + "pre") if block else tokens
        # 4 kepala perhatian, masing-masing memiliki 8 dimensi.
        qkv = linear(pre, w, k + "qkv").reshape(len(tokens), 3, 4, 8)
        query, key, value = qkv.transpose(1, 2, 0, 3)
        if block:
            query, tokens = query[:, :1], tokens[:1]
        att = softmax(query @ key.transpose(0, 2, 1) / np.sqrt(8))
        ctx = (att @ value).transpose(1, 0, 2).reshape(-1, 32)
        h = tokens + linear(ctx, w, k + "project")
        z = linear(layer_norm(h, w, k + "norm"), w, k + "up")
        tokens = h + linear(z[:, :48] * np.maximum(z[:, 48:], 0), w, k + "down")
    return linear(np.maximum(layer_norm(tokens[0], w, "head.0"), 0), w, "head.2")


NETWORKS = {"MLP": mlp, "TabNet": tabnet, "FT-Transformer": ft_transformer}


class Studio:
    """Data bersama bersifat hanya-baca. Setelan tiap pengguna disimpan di sesi Streamlit."""

    def __init__(self):
        self.lab = read_export("models.js", "lab")
        self.labels = tuple(self.lab["groups"])
        self.models = self.lab["models"]
        self.names = tuple(m["kind"] for m in self.models)
        self.weights = [
            {k: np.asarray(v, dtype=float) for k, v in model["weights"].items()}
            for model in self.models
        ]
        raw = read_export("tracks.js", "tracks")
        self.songs = [tuple(row[:5]) for row in raw]
        self.audio = np.array([row[5:] for row in raw], dtype=float)
        self.lower, self.upper = self.audio.min(axis=0), self.audio.max(axis=0)
        self.genres = np.asarray([t[3] for t in self.songs])
        self.titles = [t[1].lower() for t in self.songs]
        self.artists = [t[2].split(";")[0].lower() for t in self.songs]
        self.search = [(t[1] + " " + t[2]).casefold() for t in self.songs]
        self.demo = self.search.index("glimpse of us joji")
        self.vectors = self.normalize(self.audio)

    def normalize(self, audio):
        x = np.array(audio, dtype=float, copy=True)
        x[..., 0] = np.log1p(x[..., 0])
        x[..., [6, 8, 9]] = np.sqrt(x[..., [6, 8, 9]])
        return np.clip((x - self.lab["mean"]) / self.lab["std"], -5, 5)

    def predict(self, audio, model_index):
        network = NETWORKS[self.names[model_index]]
        return softmax(network(self.normalize(audio), self.weights[model_index]))

    def compare(self, audio):
        return np.array([self.predict(audio, i) for i in range(len(self.names))])

    def sensitivity(self, audio, model_index):
        base = self.predict(audio, model_index)
        best = base.argmax()
        diffs = []
        for j, median in enumerate(self.lab["med"]):
            changed = np.array(audio, dtype=float, copy=True)
            changed[j] = median
            delta = base[best] - self.predict(changed, model_index)[best]
            diffs.append((FIELDS[j], 100 * delta))
        return sorted(diffs, key=lambda pair: -abs(pair[1]))[:4]

    def nearest(self, audio, seed, genre=-1):
        """Enam lagu terdekat dengan judul berbeda dari acuan dan artis utama unik."""
        delta = self.vectors - self.normalize(audio)
        distances = np.sqrt(np.mean(delta**2, axis=1))
        ids = (
            np.arange(len(self.songs))
            if genre < 0
            else np.flatnonzero(self.genres == genre)
        )
        used, matches = set(), []
        for idx in ids[np.argsort(distances[ids], kind="stable")]:
            if self.titles[idx] == self.titles[seed] or self.artists[idx] in used:
                continue
            used.add(self.artists[idx])
            matches.append((int(idx), float(distances[idx])))
            if len(matches) == 6:
                break
        return matches
