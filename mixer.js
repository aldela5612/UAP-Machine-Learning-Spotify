// Komponen Streamlit dua arah. Nilai dikirim saat pengguna melepas penggeser.
export default function ({ parentElement, data, setStateValue }) {
  const panel = parentElement.querySelector(".mixer");
  const colors = ["#da81ff", "#51f0f6", "#ff75bc", "#ffbb54", "#80f97e"];
  if (!panel.childElementCount) {
    for (const [i, field] of data.entries()) {
      const label = document.createElement("label");
      label.style.setProperty("--c", colors[i]);
      const name = document.createElement("span");
      name.textContent = field.label;
      const input = document.createElement("input");
      input.type = "range";
      input.setAttribute("aria-label", field.label);
      input.min = field.min;
      input.max = field.max;
      input.step = "any";
      input.value = field.value;
      label.append(name, input, document.createElement("output"));
      panel.appendChild(label);
    }
  }
  const fields = [...panel.querySelectorAll("input")];
  fields.forEach((input, i) => {
    const paint = () => {
      const percent = (Number(input.value)-Number(input.min))*100/(input.max-input.min);
      input.style.setProperty("--stop", percent+"%");
      const value = Number(input.value).toFixed(i===3 ? 1 : 2).replace(".", ",");
      input.nextElementSibling.textContent = value;
      input.setAttribute("aria-valuetext", value + (i===3 ? " BPM" : ""));
    };
    input.oninput = paint;
    input.onchange = () => setStateValue("levels", fields.map(f=>Number(f.value)));
    paint();
  });
}
