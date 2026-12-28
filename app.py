"""NadaScope • jalankan dengan python -m streamlit run app.py."""

import base64
import html
import random
from pathlib import Path

import numpy as np
import streamlit as st

from nadascope import EXTRA, FIELDS, MAIN, Studio

ROOT = Path(__file__).resolve().parent
REPO = "https://github.com/aldela5612/UAP-Machine-Learning-Spotify"
SOURCE = "https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset"
st.set_page_config(
    page_title="NadaScope • Studio musik",
    page_icon="🎧",
    layout="wide",
    initial_sidebar_state="collapsed",
)
state = st.session_state
esc = html.escape


@st.cache_resource(show_spinner="Menyiapkan katalog dan tiga model…")
def catalog():
    return Studio()


@st.cache_data(show_spinner=False)
def styles(page, css_mtime):
    css = (ROOT / "streamlit.css").read_text(encoding="utf-8")
    images = {
        "beranda": ["loft"],
        "studio": ["desk", "covers"],
        "koleksi": ["covers"],
        "tersimpan": ["covers"],
        "kuis": ["desk"],
    }.get(page, [])
    for name in images:
        data = base64.b64encode((ROOT / "dist" / f"{name}.webp").read_bytes()).decode()
        css = css.replace(f"__{name}__", "url(data:image/webp;base64," + data + ")")
    for name in ("bold", "regular"):
        data = base64.b64encode((ROOT / "dist" / f"{name}.ttf").read_bytes()).decode()
        css = css.replace(f"__{name}__", "url(data:font/ttf;base64," + data + ")")
    return "<style>" + css + "</style>"


def pct(x):
    return f"{x:.2%}".replace(".", ",")


def number(n):
    return f"{n:,}".replace(",", ".")


def goto(page):
    state.page = page


def choose(idx):
    state.song = int(idx)
    state.audio = lab.audio[idx].copy()
    state.revision += 1
    state.page = "studio"


def toggle(idx):
    if idx in state.saved:
        state.saved.remove(idx)
    else:
        state.saved.insert(0, idx)


def select_model(idx):
    state.detail = None if state.detail == idx else idx


def searchable_names():
    """Tambahkan nomor hanya untuk judul dan artis yang sama persis."""
    names = {}
    for idx, (_, title, artists, _, _) in enumerate(lab.songs):
        label = f"{title} — {artists.replace(';', ', ')}"
        if label in names:
            label += f" · {idx + 1}"
        names[label] = idx
    return names


def init():
    defaults = {
        "page": "beranda",
        "song": lab.demo,
        "revision": 0,
        "audio": lab.audio[lab.demo].copy(),
        "detail": None,
        "saved": [],
        "offset": 0,
        "genre": -1,
        "game": None,
    }
    for key, value in defaults.items():
        state.setdefault(key, value)


def nav():
    with st.container(
        key="menu", horizontal=True, vertical_alignment="center", gap=None
    ):
        st.html(
            '<div class="logo"><svg width="36" height="30" viewBox="0 0 36 30" fill="none"><path d="M1 15H4L7 10L10 21L14 3L18 27L22 6L25 20L29 11L32 15H35" stroke="#f792ff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>NadaScope</div>'
        )
        for key, label in (
            ("beranda", "Beranda"),
            ("studio", "Studio"),
            ("kuis", "Kuis"),
            ("evaluasi", "Evaluasi"),
            ("tersimpan", "Tersimpan"),
            ("tentang", "Panduan"),
        ):
            icon = {
                "tersimpan": ":material/favorite_border:",
                "tentang": ":material/help_outline:",
            }.get(key)
            if key == "tersimpan" and state.saved:
                label += f" ({len(state.saved)})"
            st.button(
                label,
                key="nav_" + key,
                icon=icon,
                type="primary" if state.page == key else "secondary",
                on_click=goto,
                args=(key,),
            )


def home():
    with st.container(key="scene", gap=None):
        st.html('<div class="slogan">Pilih alat untuk mulai menjelajah</div>')
        with st.container(key="stations", horizontal=True, gap=None):
            for name, title, icon in [
                ("koleksi", "Koleksi Lagu", "album"),
                ("studio", "Masuk Studio", "tune"),
                ("kuis", "Kuis Genre", "sports_esports"),
                ("evaluasi", "Evaluasi Model", "equalizer"),
            ]:
                st.button(
                    title,
                    key="start_" + name,
                    icon=f":material/{icon}:",
                    on_click=goto,
                    args=(name,),
                    width="stretch",
                )
        st.html(
            f'<div class="stats">{number(len(lab.songs))} lagu　•　{len(lab.labels)} kelompok genre　•　{len(lab.names)} model AI</div>'
        )


def favorites_button(idx, key):
    saved = idx in state.saved
    st.button(
        "Tersimpan" if saved else "Simpan",
        icon=":material/favorite:" if saved else ":material/favorite_border:",
        key=key,
        on_click=toggle,
        args=(idx,),
    )


def cards(rows, prefix):
    for start in range(0, len(rows), 3):
        cols = st.columns(3)
        for col, (idx, distance) in zip(cols, rows[start : start + 3]):
            _, title, artist, genre, _ = lab.songs[idx]
            key = f"{prefix}_{idx}"
            note = (
                ""
                if distance is None
                else " · Jarak " + f"{distance:.3f}".replace(".", ",")
            )
            with col, st.container(key="card_" + key, gap="small"):
                st.html(
                    f'<div class="cover" style="background-position:{genre % 3 * 50}% {genre // 3 * 50}%"></div>'
                    f'<div class="song"><strong title="{esc(title)}">{esc(title)}</strong>'
                    f"<span>{esc(artist.replace(';', ', '))}</span>"
                    f"<small>{esc(lab.labels[genre])}{note}</small></div>"
                )
                with st.container(horizontal=True, gap="small"):
                    st.button(
                        "Buka Studio", key="open_" + key, on_click=choose, args=(idx,)
                    )
                    favorites_button(idx, "fav_" + key)


def collection():
    st.title("Koleksi lagu")
    search = st.text_input(
        "Cari di koleksi",
        placeholder="Ketik judul atau nama artis, lalu tekan Enter",
        key="search_collection",
        on_change=first_page,
    )
    query = search.casefold().strip()
    matches = (
        [i for i, name in enumerate(lab.search) if query in name]
        if query
        else range(len(lab.songs))
    )
    if not matches:
        st.info("Lagu tidak ditemukan. Coba judul atau nama artis lain.")
        return
    if state.offset >= len(matches):
        first_page()
    with st.container(horizontal=True, vertical_alignment="center"):
        st.button("Sebelumnya", disabled=state.offset == 0, on_click=move, args=(-12,))
        st.write(
            f"{number(len(matches))} lagu · Halaman {number(state.offset // 12 + 1)} dari {number((len(matches) + 11) // 12)}"
        )
        st.button(
            "Berikutnya",
            disabled=state.offset + 12 >= len(matches),
            on_click=move,
            args=(12,),
        )
    cards([(i, None) for i in matches[state.offset : state.offset + 12]], "lib")


def first_page():
    state.offset = 0


def move(step):
    state.offset += step


def saved():
    st.title("Lagu tersimpan")
    if not state.saved:
        st.info(
            "Pilih Simpan pada lagu di Studio atau Koleksi Lagu. Favorit berlaku selama sesi ini."
        )
        st.button("Jelajahi koleksi", on_click=goto, args=("koleksi",))
    else:
        st.caption("Favorit tersimpan selama sesi ini.")
        cards([(i, None) for i in state.saved], "saved")


def shuffle():
    choose(random.randrange(len(lab.songs)))


@st.cache_resource(show_spinner=False)
def search_options():
    return searchable_names()


@st.fragment
def search_studio():
    names = search_options()
    selected = st.selectbox(
        "Cari lagu atau artis",
        names.keys(),
        index=None,
        filter_mode="contains",
        placeholder="Cari lagu atau artis",
        label_visibility="collapsed",
        key=f"lookup_{state.revision}",
    )
    if selected is not None:
        choose(names[selected])
        st.rerun()


def desk():
    idx = state.song
    track_id, title, artists, genre, _ = lab.songs[idx]
    phase = (
        "LAGU ACUAN"
        if np.array_equal(state.audio, lab.audio[idx])
        else "SIMULASI AUDIO"
    )
    with st.container(key="desk", gap="small"):
        with st.container(key="lookup"):
            search_studio()
        st.html(
            f'<div class="track"><b>{phase}</b><h1>{esc(title)}</h1>'
            f"<div>{esc(artists.replace(';', ', '))} <small>{esc(lab.labels[genre])}</small></div></div>"
        )
        with st.container(horizontal=True, gap="small", key="deskbuttons"):
            st.button(
                "Acak lagu", key="shuffle", icon=":material/shuffle:", on_click=shuffle
            )
            favorites_button(idx, "save")
            st.link_button(
                "Spotify",
                "https://open.spotify.com/track/" + track_id,
                icon=":material/open_in_new:",
            )


def extra_changed(i, key):
    state.audio[i] = state[key]


def levels_changed(key):
    values = state[key].get("levels")
    if values is None or len(values) != len(MAIN):
        return
    array = np.asarray(values, dtype=float)
    if array.shape == (len(MAIN),) and np.isfinite(array).all():
        state.audio[list(MAIN)] = np.clip(
            array, lab.lower[list(MAIN)], lab.upper[list(MAIN)]
        )


def controls():
    with st.container(key="mixer_panel", gap="small"):
        with st.container(
            horizontal=True, vertical_alignment="center", key="controltitle"
        ):
            st.html('<h2 class="headline">Karakter audio</h2>')
            st.button(
                "Atur ulang",
                key="reset",
                icon=":material/refresh:",
                on_click=choose,
                args=(state.song,),
            )
        key = f"mixer_{state.revision}"
        data = [
            {
                "label": "Tempo" if i == 11 else FIELDS[i],
                "min": float(lab.lower[i]),
                "max": float(lab.upper[i]),
                "value": float(state.audio[i]),
            }
            for i in MAIN
        ]
        mixer(
            key=key,
            data=data,
            default={"levels": [f["value"] for f in data]},
            on_levels_change=lambda widget_key=key: levels_changed(widget_key),
        )
        with st.expander("8 fitur lainnya"):
            for j, i in enumerate(EXTRA):
                key = f"feature_{state.revision}_{i}"
                cast = int if i in (0, 3, 5, 12) else float
                st.slider(
                    FIELDS[i],
                    min_value=cast(lab.lower[i]),
                    max_value=cast(lab.upper[i]),
                    value=cast(state.audio[i]),
                    step=1 if cast is int else 0.001,
                    key=key,
                    on_change=extra_changed,
                    args=(i, key),
                )
            st.caption(
                "Mode mayor bernilai 1 untuk mayor dan 0 untuk minor. Durasi diukur dalam milidetik."
            )


def compare():
    scores = lab.compare(state.audio)
    top = scores.argmax(axis=1)
    with st.container(key="comparison", gap=None):
        st.html('<h2 class="headline">Perbandingan model</h2>')
        for i, model in enumerate(lab.names):
            label = lab.labels[top[i]]
            score = scores[i, top[i]]
            with st.container(key=f"line_{i}", gap=None):
                st.button(
                    f"{model}　·　{label}　{pct(score)}",
                    key=f"model_{i}",
                    width="stretch",
                    on_click=select_model,
                    args=(i,),
                    help="Tampilkan atau tutup rincian prediksi",
                )
                st.html(
                    f'<div class="meter"><i style="width:{score * 100:.5f}%"></i></div>'
                )
        note = (
            "Ketiga model memprediksi " + lab.labels[top[0]]
            if len(set(top)) == 1
            else "Hasil prediksi ketiga model berbeda"
        )
        st.html(
            f'<div class="agreement">{esc(note)}</div><div class="tip">Pilih baris model untuk melihat rinciannya.</div>'
        )
        if state.detail is not None:
            i = state.detail
            st.subheader("Tiga prediksi teratas · " + lab.names[i])
            for j in np.argsort(-scores[i])[:3]:
                st.progress(
                    float(scores[i, j]), text=f"{lab.labels[j]} · {pct(scores[i, j])}"
                )
            st.write("**Pengaruh fitur terhadap skor " + lab.labels[top[i]] + "**")
            st.caption(
                "Perubahan skor saat satu nilai diganti median data latih, dalam poin persentase."
            )
            table(
                ["Fitur", "Skor asli dikurangi skor pengganti"],
                [
                    [name, f"{v:+.2f}".replace(".", ",")]
                    for name, v in lab.sensitivity(state.audio, i)
                ],
            )
            st.caption("Uji sensitivitas ini tidak membuktikan hubungan sebab akibat.")


def studio():
    desk()
    with st.container(key="work"):
        left, right = st.columns(2, gap="medium")
        with left:
            controls()
        with right:
            compare()
        left, right = st.columns([3, 1], vertical_alignment="center")
        with left:
            st.subheader("Rekomendasi untukmu")
            st.caption("Semakin kecil jarak audio, semakin mirip karakter lagunya.")
        with right:
            options = ["Semua genre", *lab.labels]
            genre = st.selectbox(
                "Filter genre",
                options,
                index=state.genre + 1,
                label_visibility="collapsed",
                key="filter",
            )
            state.genre = options.index(genre) - 1
        cards(lab.nearest(state.audio, state.song, state.genre), "rec")


def table(headers, rows):
    head = "".join(f"<th>{esc(str(v))}</th>" for v in headers)
    body = "".join(
        "<tr>" + "".join(f"<td>{esc(str(value))}</td>" for value in row) + "</tr>"
        for row in rows
    )
    st.html(
        f'<div class="table"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'
    )


def start_quiz():
    questions = []
    for idx in random.sample(range(len(lab.songs)), 5):
        correct = lab.songs[idx][3]
        options = random.sample(
            [i for i in range(len(lab.labels)) if i != correct], 3
        ) + [correct]
        random.shuffle(options)
        questions.append((idx, options))
    state.game = {"questions": questions, "answers": [], "position": 0}


def answer(value):
    game = state.game
    if len(game["answers"]) == game["position"]:
        game["answers"].append(value)


def next_question():
    state.game["position"] += 1


def quiz():
    if state.game is None:
        start_quiz()
    game = state.game
    answers, item = game["answers"], game["position"]
    score = sum(a == lab.songs[q[0]][3] for q, a in zip(game["questions"], answers))
    with st.container(key="quiz", gap="small"):
        st.html(f'<div class="quizhead">Kuis Genre <span>Skor {score} / 5</span></div>')
        if item == 5:
            st.title(f"{score} dari 5 jawaban benar")
            st.write(
                "Coba lima lagu lain atau buka Studio untuk menjelajahi karakter audio."
            )
            st.button("Main lagi", on_click=start_quiz, type="primary")
            st.button("Masuk Studio", on_click=goto, args=("studio",))
            return
        idx, options = game["questions"][item]
        _, title, artist, actual, _ = lab.songs[idx]
        st.html(
            f'<div class="prompt">SOAL {item + 1} DARI 5</div><h2>{esc(title)}</h2>'
            f'<div class="subtitle">{esc(artist.replace(";", ", "))}</div>'
        )
        clues = "".join(
            f"<div>{FIELDS[j]}<strong>{lab.audio[idx, j]:.2f}</strong></div>"
            for j in MAIN[:4]
        )
        st.html('<div class="clues">' + clues.replace(".", ",") + "</div>")
        st.write("Menurutmu, apa kelompok genre lagu ini di katalog?")
        done = len(answers) > item
        for j in range(0, 4, 2):
            for col, value in zip(st.columns(2), options[j : j + 2]):
                with col:
                    st.button(
                        lab.labels[value],
                        key=f"choice_{item}_{value}",
                        width="stretch",
                        type="primary"
                        if done and answers[item] == value
                        else "secondary",
                        on_click=answer,
                        args=(value,),
                        disabled=done,
                    )
        if done:
            if answers[item] == actual:
                st.success("Benar! Genre katalog adalah " + lab.labels[actual] + ".")
            else:
                st.info("Jawaban katalog adalah " + lab.labels[actual] + ".")
            table(
                ["Model", "Prediksi"],
                [
                    [model, lab.labels[p.argmax()]]
                    for model, p in zip(lab.names, lab.compare(lab.audio[idx]))
                ],
            )
            with st.container(horizontal=True):
                st.button(
                    "Lihat hasil" if item == 4 else "Soal berikutnya",
                    type="primary",
                    on_click=next_question,
                )
                st.button("Coba di Studio", on_click=choose, args=(idx,))


def evaluation():
    st.title("Evaluasi model")
    st.write(
        " · ".join(
            f"{number(n)} lagu {title}"
            for n, title in zip(lab.lab["sizes"], ("latih", "validasi", "uji"))
        )
    )
    with st.container(key="report_overview"):
        st.subheader("Perbandingan tiga arsitektur")
        table(
            [
                "Model",
                "Epoch terbaik",
                "F1 makro validasi",
                "Akurasi uji",
                "F1 makro uji",
                "Top 3 uji",
            ],
            [
                [
                    m["kind"],
                    m["epoch"],
                    pct(m["valid"]),
                    pct(m["report"]["accuracy"]),
                    pct(m["report"]["macro avg"]["f1-score"]),
                    pct(m["top3"]),
                ]
                for m in lab.models
            ],
        )
        winner = lab.models[lab.lab["winner"]]
        leader = max(lab.models, key=lambda m: m["report"]["accuracy"])
        st.write(
            f"**{winner['kind']}** dipilih dari F1 makro validasi tertinggi ({pct(winner['valid'])}). "
            f"Model **{leader['kind']}** meraih akurasi uji tertinggi dengan "
            f"{number(int(np.trace(leader['matrix'])))} prediksi benar dari {number(lab.lab['sizes'][2])} lagu."
        )
        with st.expander("Bagaimana eksperimennya dilakukan?"):
            st.write(
                "Ketiga model menggunakan pembagian data yang sama. Standardisasi dan bobot kelas hanya memakai data latih. "
                "F1 makro memberi bobot yang sama pada setiap genre. Top 3 menghitung apakah genre acuan masuk tiga prediksi teratas."
            )
            st.write(
                f"Sebagai pembanding, selalu memilih kelas terbanyak memberikan akurasi uji {pct(lab.lab['baseline'])}. "
                "Kualitas rekomendasi memerlukan penilaian pendengar tersendiri."
            )
            st.image(
                str(ROOT / "analysis" / "validasi.png"),
                caption="Performa selama pelatihan",
            )
    st.subheader("Telusuri hasil uji")
    name = st.selectbox("Pilih model evaluasi", lab.names, index=lab.lab["winner"])
    model = lab.models[lab.names.index(name)]
    rep = model["report"]
    st.write(
        {
            "MLP": "MLP memproses 13 fitur dengan dua lapisan tersembunyi berukuran 128 dan 96 neuron.",
            "TabNet": "TabNet memilih fitur secara bertahap dan menggabungkan tiga keputusan.",
            "FT-Transformer": "FT-Transformer membentuk 13 token numerik dan mempelajari kaitannya melalui dua blok perhatian.",
        }[name]
    )
    table(
        ["Keluarga genre", "Presisi", "Recall", "F1", "Lagu uji"],
        [
            [
                l,
                pct(rep[l]["precision"]),
                pct(rep[l]["recall"]),
                pct(rep[l]["f1-score"]),
                number(int(rep[l]["support"])),
            ]
            for l in lab.labels
        ],
    )
    st.subheader("Matriks kesalahan")
    st.caption(
        "Baris menunjukkan genre acuan dan kolom menunjukkan prediksi. Angka diagonal adalah jumlah prediksi benar."
    )
    matrix = np.asarray(model["matrix"])
    cols = [
        "Elektronik",
        "Rock",
        "Metal",
        "Pop",
        "Folk",
        "Jazz",
        "Latin",
        "Klasik",
        "Hip-hop",
    ]
    cells = ""
    for i, row in enumerate(matrix):
        cells += "<tr><td>" + esc(lab.labels[i]) + "</td>"
        for j, n in enumerate(row):
            label = (
                f"{lab.labels[i]} → {lab.labels[j]} · {n} lagu ({pct(n / row.sum())})"
            )
            cells += f'<td style="background:rgba(160,77,245,{0.09 + 0.9 * n / row.sum():.3f})" title="{esc(label)}">{n}</td>'
        cells += "</tr>"
    st.html(
        '<div class="table"><table><thead><tr><th>Acuan</th>'
        + "".join(f"<th>{name}</th>" for name in cols)
        + "</tr></thead><tbody>"
        + cells
        + "</tbody></table></div>"
    )
    left, right = st.columns(2)
    actual = left.selectbox("Genre acuan", lab.labels, index=5)
    predicted = right.selectbox("Hasil prediksi", lab.labels, index=3)
    i, j = lab.labels.index(actual), lab.labels.index(predicted)
    n = matrix[i, j]
    st.write(
        f"Dari **{number(matrix[i].sum())}** lagu {actual}, **{number(n)}** diprediksi sebagai {predicted} ({pct(n / matrix[i].sum())})."
    )
    st.write(
        f"Sebanyak **{number(matrix[i, i])}** lagu {actual} dikenali dengan benar."
    )


def about():
    st.title("Panduan NadaScope")
    st.subheader(
        "Sistem Klasifikasi Genre dan Rekomendasi Musik Interaktif Berdasarkan Karakteristik Audio Spotify Menggunakan Deep Learning"
    )
    st.write(
        "Pilih lagu dari Koleksi Lagu atau cari di Studio. Geser satu kontrol, lalu lepaskan untuk menghitung ulang skor dan enam rekomendasi. Atur ulang mengembalikan profil asli. Simpan menandai lagu selama sesi aktif."
    )
    st.write(
        "Prediksi genre menggunakan 13 fitur numerik tanpa judul, artis atau popularitas. MLP menggabungkan fitur, TabNet memilih fitur bertahap, sedangkan FT-Transformer mempelajari hubungan antarfitur."
    )
    st.write(
        "Rekomendasi diurutkan berdasarkan jarak 13 fitur terstandardisasi. Satu artis utama hanya muncul sekali. Filter mengikuti genre katalog. Sampul merupakan ilustrasi. Tombol Spotify membuka lagu di layanan asal."
    )
    st.write(
        "Kuis berisi lima lagu. Skor kuis mengukur jawaban pemain dan terpisah dari evaluasi model."
    )
    with st.expander("Pemetaan label genre"):
        for key, labels in lab.lab["groups"].items():
            st.write(f"**{key}** · {labels}")
    st.write(f"[Dataset Hugging Face]({SOURCE})　·　[GitHub]({REPO})")


lab = catalog()
init()
st.html(styles(state.page, (ROOT / "streamlit.css").stat().st_mtime_ns))
mixer = st.components.v2.component(
    "nadascope_mixer",
    html='<div class="mixer"></div>',
    js=(ROOT / "mixer.js").read_text(encoding="utf-8"),
    css=(ROOT / "mixer.css").read_text(encoding="utf-8"),
)
nav()
pages = {
    "beranda": home,
    "studio": studio,
    "tersimpan": saved,
    "koleksi": collection,
    "kuis": quiz,
    "evaluasi": evaluation,
    "tentang": about,
}
with st.container(
    key="page_" + state.page,
    gap=None if state.page in ("beranda", "studio") else "medium",
):
    pages[state.page]()
if state.page != "beranda":
    st.html(
        '<div class="foot">NadaScope　·　62.685 lagu　·　9 kelompok genre　·　UAP Machine Learning</div>'
    )
