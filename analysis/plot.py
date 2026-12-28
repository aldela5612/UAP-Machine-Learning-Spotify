"""Buat grafik dari laporan eksperimen tersimpan tanpa pelatihan ulang."""

from pathlib import Path
import json
import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.ticker import PercentFormatter

here = Path(__file__).resolve().parent
lab = json.loads((here / "results.json").read_text(encoding="utf-8"))
winner = lab["models"][lab["winner"]]
names = [model["kind"] for model in lab["models"]]
colors = ["#8664f4", "#1c847d", "#d65547"]
ink = "#201a32"
plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "text.color": ink,
        "axes.labelcolor": ink,
        "xtick.color": ink,
        "ytick.color": ink,
        "axes.edgecolor": "#b6b4c0",
    }
)
fig, axes = plt.subplots(1, 2, figsize=(12, 4.6))
fig.subplots_adjust(left=0.065, right=0.98, top=0.73, bottom=0.16, wspace=0.18)
fig.text(0.065, 0.91, "Perkembangan kinerja pada data validasi", fontsize=18, weight="bold")
fig.text(
    0.065,
    0.835,
    "Titik menandai epoch dengan F1 makro validasi tertinggi pada setiap model.",
    color="#5a5470",
)
for m, model in enumerate(lab["models"]):
    h = np.asarray(model["history"])
    n = model["epoch"] - 1
    for k, ax in enumerate(axes, 1):
        ax.plot(h[:, 0], h[:, k], color=colors[m], lw=1.9, label=names[m])
        ax.scatter(h[n, 0], h[n, k], c=colors[m], s=65, edgecolors="white", zorder=6)
for ax, title in zip(
    axes, ["F1 makro  ·  lebih tinggi lebih baik", "Log loss  ·  lebih rendah lebih baik"]
):
    ax.set_title(title, loc="left", fontsize=11, weight="bold", pad=9)
    ax.set_xlabel("Epoch")
    ax.set_xticks([1] + list(range(5, max(len(m["history"]) for m in lab["models"]) + 1, 5)))
    ax.set_axisbelow(True)
    ax.grid(axis="y", color="#e8e6ef")
axes[0].yaxis.set_major_formatter(PercentFormatter(1, 0))
axes[0].legend(loc="lower right", frameon=False)
fig.savefig(here / "validasi.png", dpi=160)
plt.close(fig)

classes = list(lab["groups"])
cm = np.asarray(winner["matrix"])
ratio = cm / cm.sum(axis=1, keepdims=True)
fig, ax = plt.subplots(figsize=(11.2, 7.8))
fig.subplots_adjust(left=0.22, right=0.97, top=0.82, bottom=0.13)
fig.text(0.035, 0.935, "Prediksi genre pada 9.403 lagu uji", fontsize=20, weight="bold")
fig.text(
    0.035,
    0.887,
    names[lab["winner"]]
    + "   /   Angka menunjukkan jumlah lagu. Warna semakin gelap jika proporsi dalam baris semakin tinggi.",
    fontsize=10,
)
ax.imshow(
    ratio,
    cmap=LinearSegmentedColormap.from_list(
        "nada", ["#f6f4ff", "#c6b4ff", "#835edc", "#3e2187"]
    ),
    vmin=0,
    vmax=1,
    aspect="auto",
)
ax.set_xticks(range(len(classes)), [str(i + 1) for i in range(len(classes))])
ax.set_yticks(range(len(classes)), [f"{i + 1}   {x}" for i, x in enumerate(classes)])
ax.xaxis.tick_top()
ax.tick_params(length=0, pad=7)
for i, j in np.ndindex(cm.shape):
    ax.text(
        j,
        i,
        str(cm[i, j]),
        ha="center",
        va="center",
        weight="bold" if i == j else "normal",
        color="white" if ratio[i, j] > 0.54 else ink,
        fontsize=11,
    )
for spine in ax.spines.values():
    spine.set_visible(False)
fig.text(
    0.035,
    0.055,
    "Baris = genre acuan. Kolom = genre prediksi, dengan nomor yang sama seperti di kiri. Diagonal = prediksi benar.",
    fontsize=10,
)
fig.savefig(here / "matriks.png", dpi=160)
