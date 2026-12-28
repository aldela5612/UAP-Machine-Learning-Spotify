"""Tes lokal tanpa GPU, CSV, koneksi internet, atau kredensial."""

import json
from pathlib import Path

import numpy as np
from streamlit.testing.v1 import AppTest

from nadascope import Studio

ROOT = Path(__file__).resolve().parent


def test_model():
    lab = Studio()
    report = json.loads(
        (ROOT / "analysis" / "results.json").read_text(encoding="utf-8")
    )
    assert all(
        lab.lab[key] == value for key, value in report.items() if key != "models"
    )
    assert [
        {k: v for k, v in m.items() if k != "weights"} for m in lab.models
    ] == report["models"]
    assert lab.audio.shape == (62685, 13)
    assert len(lab.labels) == 9 and len(lab.lab["probes"]) == 32
    assert len({row[0] for row in lab.songs}) == len(lab.songs)
    for i, name in enumerate(lab.names):
        errors = []
        for example in lab.lab["probes"]:
            pred = lab.predict(example["x"], i)
            np.testing.assert_allclose(pred.sum(), 1.0, rtol=1e-10)
            errors.append(np.max(np.abs(pred - example["probs"][i])))
        print(name, "selisih maksimum dari PyTorch", max(errors))
        assert max(errors) < 1e-4
    seed = lab.demo
    for genre in range(-1, 9):
        result = lab.nearest(lab.audio[seed], seed, genre)
        assert len(result) == 6 and len({lab.artists[i] for i, d in result}) == 6
        assert all(
            lab.titles[i] != lab.titles[seed] and (genre < 0 or lab.genres[i] == genre)
            for i, d in result
        )
        assert np.all(np.diff([d for i, d in result]) >= 0)
    print("Lulus • 96 prediksi, data katalog, laporan, dan semua filter")


def test_app():
    app = AppTest.from_file(str(ROOT / "app.py"), default_timeout=25).run()

    def check():
        assert not app.exception, [e.message for e in app.exception]

    def click(key):
        app.button(key=key).click().run()
        check()

    check()
    click("start_studio")
    assert len(app.slider) == 8 and len(app.selectbox[0].options) == 62685
    start = app.session_state["audio"].copy()
    click("model_1")
    assert len(app.get("progress")) == 3
    app.slider[0].set_value(0.2).run()
    check()
    assert abs(app.session_state["audio"][1] - 0.2) < 1e-9
    click("reset")
    np.testing.assert_array_equal(app.session_state["audio"], start)
    app.selectbox(key="filter").select("Pop").run()
    check()
    assert app.session_state["genre"] == 3
    click("save")
    click("nav_tersimpan")
    assert len(app.session_state["saved"]) == 1
    click("nav_beranda")
    click("start_koleksi")
    app.text_input[0].set_value("As It Was Harry Styles").run()
    check()
    click("open_lib_1")
    assert app.session_state["song"] == 1
    click("nav_kuis")
    for _ in range(5):
        btn = next(b for b in app.button if str(b.key).startswith("choice_"))
        click(btn.key)
        next(
            b for b in app.button if b.label in ("Soal berikutnya", "Lihat hasil")
        ).click().run()
        check()
    assert len(app.session_state["game"]["answers"]) == 5
    click("nav_evaluasi")
    app.selectbox[0].select("TabNet").run()
    check()
    assert app.selectbox[0].value == "TabNet"
    click("nav_tentang")
    print("Lulus • navigasi, kontrol, pencarian, kuis, evaluasi, dan favorit")


if __name__ == "__main__":
    test_model()
    test_app()
