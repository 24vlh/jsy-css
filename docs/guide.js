const form = document.getElementById("options");
const menu = document.querySelector(".sidebar");
const mobile = matchMedia("(max-width: 56rem)");
function setMenu() {
  menu.open = !mobile.matches;
  if (menu.open) {
    const active = menu.querySelector("[aria-current]");
    if (active.offsetTop + active.offsetHeight > menu.clientHeight) {
      menu.scrollTop = active.offsetTop - menu.clientHeight / 2;
      // Start on a full row, even when scrolling stops at the end of the list.
      const top = [...menu.querySelectorAll("nav > *")].findLast(
        (row) => row.offsetTop <= menu.scrollTop,
      );
      if (top) menu.scrollTop = top.offsetTop - 8;
    }
  }
}
setMenu();
mobile.addEventListener("change", setMenu);

const code = document.querySelector(".source code");
const displayedSample = code.querySelector("span");
const status = document.querySelector(".source output");
const sample = document.getElementById("sample");
const initiallyOpen = new Set(sample.querySelectorAll("details[open]"));
// Capture the original markup before the optional example script runs. User files,
// generated rows and script-dependent buttons must never enter copied source.
const original = document.querySelector("script[data-example]") ? sample.cloneNode(true) : null;
function updateSource() {
  if (original) {
    const snapshot = sample.cloneNode(false);
    snapshot.append(...original.cloneNode(true).childNodes);
    displayedSample.textContent = snapshot.outerHTML;
    status.textContent = "";
    return;
  }
  const snapshot = sample.cloneNode(true);
  for (const input of snapshot.querySelectorAll('input[type="radio"],input[type="checkbox"]')) {
    input.toggleAttribute("checked", input.checked);
  }
  // Cloning a select restores its default option. Read the live selections before serialising.
  const options = sample.querySelectorAll("option");
  for (const [index, option] of snapshot.querySelectorAll("option").entries()) {
    option.toggleAttribute("selected", options[index].selected);
  }
  // Leave free text at its example value when copying a form.
  for (const input of snapshot.querySelectorAll('input[type="number"],input[type="range"]')) {
    input.setAttribute("value", input.value);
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
// The appearance radios belong to this form but sit beside the page title.
document.addEventListener("change", ({ target }) => {
  if (target.form !== form) return;
  const changeColours = target.name === "appearance" || target.name === "theme";
  if (
    changeColours &&
    document.startViewTransition &&
    !forced.matches &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
});
form.addEventListener("reset", () => {
  requestAnimationFrame(() => {
    for (const exampleForm of sample.querySelectorAll("form")) exampleForm.reset();
    for (const details of sample.querySelectorAll("details"))
      details.open = initiallyOpen.has(details);
    for (const input of sample.querySelectorAll("input"))
      if (!input.form) input.checked = input.defaultChecked;
    for (const select of sample.querySelectorAll("select"))
      if (!select.form) select.selectedIndex = 0;
    apply();
  });
});
if (!original) sample.addEventListener("change", apply);
sample.addEventListener("reset", () => requestAnimationFrame(updateSource));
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
