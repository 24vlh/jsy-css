for (const figure of document.querySelectorAll(".jsy-code")) {
  const tools = figure.querySelector(".jsy-code__tools");
  if (!tools) continue;
  const source = figure.querySelector("pre");
  const code = source.querySelector("code");
  const wrap = tools.querySelector("[data-wrap]");
  const message = tools.querySelector("output");
  wrap.addEventListener("click", () => {
    const scrolling = source.classList.toggle("jsy-code__source--scroll");
    wrap.setAttribute("aria-pressed", String(!scrolling));
    message.textContent = "";
  });
  tools.querySelector("[data-copy]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      message.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      message.textContent = "Code selected. Use your device’s Copy command.";
    }
  });
  tools.hidden = false;
}
