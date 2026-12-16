const form = document.getElementById("options");
for (const source of document.querySelectorAll(".source, .snippet")) {
  const code = source.querySelector("code");
  const displayedSample = code.querySelector("span");
  const status = source.querySelector("output");
  const sample = source.previousElementSibling;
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
    if (source.classList.contains("guide-code")) {
      // Drop transient validation feedback and the guide's navigation settings.
      for (const output of snapshot.querySelectorAll("output")) output.textContent = "";
      for (const link of snapshot.querySelectorAll('a[href^="./"]')) {
        link.setAttribute("href", link.getAttribute("href").replace(/\?[^#]*/, ""));
      }
    }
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
    // Resetting presentation must leave a live project draft and its controls in sync.
    if (sample.hasAttribute("data-keep-state") || sample.querySelector(".jsy-project")) return;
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
  source.querySelector(".copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = "Copied";
    } catch {
      source.querySelector("details").open = true;
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "HTML selected. Use your device’s copy command.";
    }
  });
  updateSource();
  source.querySelector(".copy").hidden = false;
}
