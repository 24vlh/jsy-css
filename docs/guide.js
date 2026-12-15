const form = document.getElementById("options");
const menu = document.querySelector(".sidebar");
const mobile = matchMedia("(max-width: 56rem)");
function setMenu() {
  menu.open = !mobile.matches;
}
setMenu();
mobile.addEventListener("change", setMenu);

const code = document.querySelector(".source code");
const displayedSample = code.querySelector("span");
const status = document.querySelector(".source output");
const sample = document.getElementById("sample");
function updateSource() {
  const snapshot = sample.cloneNode(true);
  for (const input of snapshot.querySelectorAll("input")) {
    input.toggleAttribute("checked", input.checked);
  }
  for (const select of snapshot.querySelectorAll("select")) {
    for (const option of select.options) option.toggleAttribute("selected", option.selected);
  }
  displayedSample.textContent = snapshot.outerHTML;
  status.textContent = "";
}
function syncForm() {
  for (const field of new Set(Array.from(form.elements, (el) => el.name).filter(Boolean))) {
    form.elements.namedItem(field).value = sample.getAttribute(`data-jsy-${field}`);
  }
  updateSource();
}
function apply() {
  const params = new URLSearchParams(new FormData(form));
  const weight = sample.querySelector("[name=weight]:checked");
  if (weight) params.set("weight", weight.value);
  renderPreview(params);
  const url = new URL(location.href);
  url.search = params.toString();
  history.replaceState(null, "", url);
  updateSource();
}
form.addEventListener("change", apply);
form.addEventListener("reset", () => {
  requestAnimationFrame(() => {
    for (const input of sample.querySelectorAll("input")) input.checked = input.defaultChecked;
    for (const select of sample.querySelectorAll("select")) select.selectedIndex = 0;
    apply();
  });
});
sample.addEventListener("change", apply);
sample.addEventListener("toggle", updateSource, true);
systemDark.addEventListener("change", updateSource);
forced.addEventListener("change", updateSource);
window.addEventListener("pageshow", syncForm);
document.querySelector(".copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(code.textContent);
    status.textContent = "Copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = "HTML selected. Use your device’s copy command.";
  }
});
syncForm();
for (const el of document.querySelectorAll("[data-enhance]")) el.hidden = false;
