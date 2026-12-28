"""Eksperimen klasifikasi NadaScope. Lihat README untuk cara menjalankan."""

import argparse
import copy
import hashlib
import json
import math
from pathlib import Path
from urllib.request import urlopen

import numpy as np
import pandas as pd
import torch
from torch import nn
import torch.nn.functional as F
from sklearn.metrics import classification_report, confusion_matrix, f1_score, log_loss
from sklearn.model_selection import train_test_split
from pytorch_tabnet.tab_network import TabNetNoEmbeddings

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "analysis" / "__pycache__" / "checkpoints"
URL = "https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset/resolve/main/dataset.csv"
HASH = "b202fa49909b2d5cef71a04b1d21243cfeb36414535f2ca9272aa646721177bd"
SEED = 42
groups = {
    "Elektronik": "ambient breakbeat chicago-house club dance deep-house detroit-techno drum-and-bass dubstep edm electro electronic hardstyle house idm j-dance minimal-techno progressive-house synth-pop techno trance trip-hop industrial",
    "Rock": "alt-rock alternative emo garage goth grunge hard-rock indie j-rock psych-rock punk-rock punk rock-n-roll rock rockabilly",
    "Metal": "black-metal death-metal grindcore hardcore heavy-metal metal metalcore",
    "Pop": "cantopop indie-pop j-idol j-pop k-pop mandopop pop-film pop power-pop anime disney show-tunes",
    "Folk / Country": "acoustic bluegrass country folk guitar honky-tonk singer-songwriter songwriter",
    "Jazz / Soul": "blues disco funk gospel groove jazz r-n-b soul",
    "Latin": "brazil forro latin latino mpb pagode reggaeton salsa samba sertanejo tango",
    "Klasik / Instrumental": "classical new-age opera piano sleep study",
    "Hip-hop / Reggae": "afrobeat dancehall dub hip-hop reggae ska",
}
features = "duration_ms danceability energy key loudness mode speechiness acousticness instrumentalness liveness valence tempo time_signature".split()


# Indeks data identik untuk ketiga model. ID lagu tidak masuk jaringan.
def dataset():
    path = ROOT / "dataset.csv"
    if not path.exists():
        with urlopen(URL, timeout=120) as source:
            raw_bytes = source.read()
        if hashlib.sha256(raw_bytes).hexdigest() != HASH:
            raise ValueError("Versi CSV berbeda. Lihat sumber data pada README.")
        path.write_bytes(raw_bytes)
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASH:
        raise ValueError("dataset.csv tidak cocok dengan versi eksperimen.")
    raw = pd.read_csv(path)
    lookup = {v: k for k, g in groups.items() for v in g.split()}
    d = raw.dropna(subset=features + ["track_id", "track_name", "artists"]).copy()
    d["group"] = d.track_genre.map(lookup)
    d = d.dropna(subset=["group"])
    n = len(d)
    d = d[d.groupby("track_id").group.transform("nunique") == 1].drop_duplicates("track_id")
    d = d.drop_duplicates(features).reset_index(drop=True)
    assert len(d) == 62685 and d.track_id.is_unique
    y = d.group.map(list(groups).index).to_numpy()
    tr, tmp = train_test_split(np.arange(len(y)), stratify=y, test_size=0.30, random_state=SEED)
    va, te = train_test_split(tmp, stratify=y[tmp], test_size=0.50, random_state=SEED)
    a = d[features].values.astype(float)
    x = a.copy()
    x[:, 0] = np.log1p(x[:, 0])
    x[:, [6, 8, 9]] = np.sqrt(x[:, [6, 8, 9]])
    mu, sd = x[tr].mean(0), x[tr].std(0)
    x = np.clip((x - mu) / sd, -5, 5).astype("float32")
    weight = (len(tr) / (len(groups) * np.bincount(y[tr]))) ** 0.5
    meta = dict(
        groups=groups,
        features=features,
        mean=mu.tolist(),
        std=sd.tolist(),
        med=np.median(a[tr], axis=0).tolist(),
        sizes=list(map(len, [tr, va, te])),
        counts=d.group.value_counts().to_dict(),
        raw=len(raw),
        mapped=n,
        sourceHash=HASH,
        sourceURL=URL,
        seed=SEED,
        classWeights=weight.tolist(),
        splitHash=[hashlib.sha256(i.astype("<i8").tobytes()).hexdigest() for i in (tr, va, te)],
    )
    return d, a, torch.from_numpy(x), torch.from_numpy(y), tr, va, te, meta


class Block(nn.Module):
    """Blok Transformer dengan ReGLU dan normalisasi sebelum sublapisan."""

    def __init__(self, first, dim=32):
        super().__init__()
        self.pre = nn.Identity() if first else nn.LayerNorm(dim)
        self.qkv = nn.Linear(dim, 3 * dim)
        self.project = nn.Linear(dim, dim)
        self.norm = nn.LayerNorm(dim)
        self.up = nn.Linear(dim, 96)
        self.down = nn.Linear(48, dim)
        self.drop = nn.Dropout(0.12)

    def forward(self, x, last):
        b, t, d = x.shape
        q, k, v = self.qkv(self.pre(x)).reshape(b, t, 3, 4, 8).permute(2, 0, 3, 1, 4)
        if last:  # Hanya token CLS yang masuk ke klasifikator.
            x, q = x[:, :1], q[:, :, :1]
        ctx = F.scaled_dot_product_attention(q, k, v)
        x = x + self.project(ctx.transpose(1, 2).reshape(b, -1, d))
        left, right = self.up(self.norm(x)).chunk(2, -1)
        return x + self.down(self.drop(left * F.relu(right)))


class FTTransformer(nn.Module):
    """Satu token linier per fitur numerik, ditambah token CLS terpelajar."""

    def __init__(self):
        super().__init__()
        self.scale = nn.Parameter(torch.empty(13, 32))
        self.bias = nn.Parameter(torch.empty(13, 32))
        self.cls = nn.Parameter(torch.empty(1, 1, 32))
        for p in (self.scale, self.bias, self.cls):
            nn.init.uniform_(p, -1 / math.sqrt(32), 1 / math.sqrt(32))
        self.blocks = nn.ModuleList([Block(True), Block(False)])
        self.head = nn.Sequential(nn.LayerNorm(32), nn.ReLU(), nn.Linear(32, 9))

    def forward(self, x):
        z = x.unsqueeze(-1) * self.scale + self.bias
        z = torch.cat([self.cls.expand(len(x), -1, -1), z], 1)
        for i, block in enumerate(self.blocks):
            z = block(z, i == len(self.blocks) - 1)
        return self.head(z[:, 0])


def build(kind):
    if kind == "MLP":
        return nn.Sequential(
            nn.Linear(13, 128),
            nn.BatchNorm1d(128),
            nn.SiLU(),
            nn.Dropout(0.15),
            nn.Linear(128, 96),
            nn.BatchNorm1d(96),
            nn.SiLU(),
            nn.Dropout(0.12),
            nn.Linear(96, 9),
        )
    if kind == "TabNet":
        return TabNetNoEmbeddings(
            13,
            9,
            n_d=16,
            n_a=16,
            n_steps=3,
            gamma=1.5,
            n_shared=1,
            n_independent=2,
            virtual_batch_size=256,
            mask_type="sparsemax",
        )
    if kind == "FT-Transformer":
        return FTTransformer()
    raise ValueError(kind)


# Dua laju belajar diuji untuk MLP. Semua model dipilih pada validasi saja.
CONFIG = {
    "mlp1": ("MLP", 0.001, 55, 512),
    "mlp2": ("MLP", 0.003, 55, 512),
    "tabnet": ("TabNet", 0.015, 60, 1024),
    "ft": ("FT-Transformer", 0.0015, 32, 512),
}


def forward(net, x):
    out = net(x)
    if isinstance(out, tuple):
        logits, neg_entropy = out
        return logits, -0.001 * neg_entropy
    return out, 0.0


@torch.inference_mode()
def probabilities(net, x):
    net.eval()
    return torch.cat([forward(net, batch)[0].softmax(1) for batch in x.split(512)]).numpy()


def train(run, data):
    _, _, x, y, tr, va, _, meta = data
    kind, lr, epochs, batch = CONFIG[run]
    torch.manual_seed(SEED)
    rng = np.random.default_rng(SEED)
    net = build(kind)
    opt = torch.optim.AdamW(net.parameters(), lr=lr, weight_decay=1e-4)
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(opt, epochs, eta_min=lr * 0.1)
    weights = torch.tensor(meta["classWeights"], dtype=torch.float32)
    best, epoch, hist = -1.0, 0, []
    for ep in range(1, epochs + 1):
        net.train()
        order = rng.permutation(tr)
        for start in range(0, len(tr), batch):
            idx = order[start : start + batch]
            opt.zero_grad(set_to_none=True)
            logits, penalty = forward(net, x[idx])
            loss = F.cross_entropy(logits, y[idx], weight=weights) + penalty
            loss.backward()
            nn.utils.clip_grad_norm_(net.parameters(), 1.0)
            opt.step()
        schedule.step()
        p = probabilities(net, x[va]).astype(float)
        p /= p.sum(1, keepdims=True)
        score = float(f1_score(y[va].numpy(), p.argmax(1), average="macro"))
        hist.append([ep, score, float(log_loss(y[va].numpy(), p))])
        if score > best:
            best, epoch, state = score, ep, copy.deepcopy(net.state_dict())
        print(run, ep, round(score, 5), "terbaik", epoch, round(best, 5), flush=True)
        if ep - epoch >= 9:
            break
    CACHE.mkdir(parents=True, exist_ok=True)
    torch.save(
        dict(
            kind=kind,
            valid=best,
            epoch=epoch,
            history=hist,
            state=state,
            config=list(CONFIG[run]),
            splitHash=meta["splitHash"],
        ),
        CACHE / (run + ".pt"),
    )


def export(data):
    """Bekukan pilihan berdasarkan validasi, kemudian hitung metrik data uji."""
    d, a, x, y, tr, va, te, meta = data
    runs = {}
    for name in CONFIG:
        r = torch.load(CACHE / (name + ".pt"), map_location="cpu", weights_only=True)
        assert r["splitHash"] == meta["splitHash"] and r["config"] == list(CONFIG[name])
        runs[name] = r
    best_mlp = max(["mlp1", "mlp2"], key=lambda k: runs[k]["valid"])
    chosen = [runs[name] for name in (best_mlp, "tabnet", "ft")]
    meta["winner"] = int(np.argmax([c["valid"] for c in chosen]))
    meta["tuning"] = {
        k: dict(valid=r["valid"], epoch=r["epoch"], lr=r["config"][1])
        for k, r in runs.items()
        if r["kind"] == "MLP"
    }
    meta["models"] = []
    weights = []
    trial = a[te[:32]]
    probes = [dict(x=row.tolist(), probs=[]) for row in trial]
    test_y = y[te].numpy()
    meta["baseline"] = float((test_y == np.bincount(y[tr]).argmax()).mean())

    for item in chosen:
        net = build(item["kind"])
        net.load_state_dict(item["state"])
        p = probabilities(net, x[te])
        pred = p.argmax(1)
        model = {k: item[k] for k in ("kind", "valid", "epoch", "history", "config")}
        model.update(
            report=classification_report(
                test_y, pred, target_names=list(groups), output_dict=True, zero_division=0
            ),
            matrix=confusion_matrix(test_y, pred).tolist(),
            top3=float((np.argsort(p)[:, -3:] == test_y[:, None]).any(1).mean()),
        )
        for probe, row in zip(probes, p):
            probe["probs"].append(row.tolist())
        meta["models"].append(model)
        weights.append(
            {
                k: t.tolist()
                for k, t in net.state_dict().items()
                if "num_batches_tracked" not in k and ".shared_layers." not in k
            }
        )
        print(
            item["kind"],
            model["epoch"],
            model["valid"],
            model["report"]["accuracy"],
            model["report"]["macro avg"]["f1-score"],
            model["top3"],
        )

    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    (ROOT / "analysis/results.json").write_text(
        json.dumps(meta, indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )
    for model, params in zip(meta["models"], weights):
        model["weights"] = params
    meta["probes"] = probes
    (dist / "models.js").write_text(
        "const lab=" + json.dumps(meta, separators=(",", ":"), allow_nan=False) + ";",
        encoding="utf-8",
    )
    catalog = [
        [r.track_id, r.track_name, r.artists, int(y[i]), int(r.popularity), *a[i].tolist()]
        for i, r in enumerate(d.itertuples())
    ]
    catalog.sort(key=lambda t: -t[4])
    (dist / "tracks.js").write_text(
        "const tracks="
        + json.dumps(catalog, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        + ";",
        encoding="utf-8",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--fit",
        nargs="+",
        choices=CONFIG,
        help="Latih konfigurasi tertentu tanpa membuka data uji.",
    )
    mode.add_argument(
        "--export",
        action="store_true",
        help="Evaluasi dan ekspor setelah semua konfigurasi selesai.",
    )
    args = parser.parse_args()
    torch.set_num_threads(1)
    data = dataset()
    if not args.export:
        for run in args.fit or CONFIG:
            train(run, data)
    if not args.fit:
        export(data)
