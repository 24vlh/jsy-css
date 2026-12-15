// Use the browser's step arithmetic, including fractional steps.
for (const group of document.querySelectorAll("#sample .jsy-quantity")) {
  const input = group.querySelector("input");
  const [less, more] = group.querySelectorAll("button");
  if (!less || !more) continue;
  const message = group.parentElement.querySelector('[role="status"]');
  function refresh() {
    const invalid = !input.validity.valid;
    input.setAttribute("aria-invalid", String(invalid));
    less.setAttribute("aria-disabled", String(invalid || input.valueAsNumber <= Number(input.min)));
    more.setAttribute("aria-disabled", String(invalid || input.valueAsNumber >= Number(input.max)));
  }
  for (const button of [less, more]) {
    button.hidden = false;
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") === "true") return;
      if (button === less) input.stepDown();
      else input.stepUp();
      refresh();
      message.textContent = `${input.labels[0].textContent} ${input.value}`;
    });
  }
  input.addEventListener("input", refresh);
  input.form.addEventListener("reset", () => {
    message.textContent = "";
    requestAnimationFrame(refresh);
  });
  refresh();
}
