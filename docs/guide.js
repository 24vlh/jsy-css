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
form.addEventListener("previewchange", updateSource);
form.addEventListener("reset", () => {
  for (const exampleForm of sample.querySelectorAll("form")) exampleForm.reset();
  for (const details of sample.querySelectorAll("details"))
    details.open = initiallyOpen.has(details);
  for (const input of sample.querySelectorAll("input"))
    if (!input.form) input.checked = input.defaultChecked;
  for (const select of sample.querySelectorAll("select"))
    if (!select.form) select.selectedIndex = 0;
});
if (!original) sample.addEventListener("change", updateSource);
sample.addEventListener("reset", () => requestAnimationFrame(updateSource));
sample.addEventListener("toggle", updateSource, true);
systemDark.addEventListener("change", updateSource);
forced.addEventListener("change", updateSource);
window.addEventListener("pageshow", updateSource);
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
updateSource();
document.querySelector(".copy").hidden = false;
