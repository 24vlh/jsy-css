// Use the browser's step arithmetic, including fractional steps.
for (const group of document.querySelectorAll(".jsy-quantity")) {
  const input = group.querySelector("input");
  const [less, more] = group.querySelectorAll("button");
  if (!less || !more) continue;
  const message = group.parentElement.querySelector('[role="status"]');
  const name = input.labels[0]?.textContent ?? input.ariaLabel;
  function refresh() {
    const invalid = !input.validity.valid;
    input.setAttribute("aria-invalid", String(invalid));
    // A field without a limit has an empty one, and that is not zero.
    const atMin = input.min !== "" && input.valueAsNumber <= Number(input.min);
    const atMax = input.max !== "" && input.valueAsNumber >= Number(input.max);
    less.setAttribute("aria-disabled", String(invalid || atMin));
    more.setAttribute("aria-disabled", String(invalid || atMax));
  }
  for (const button of [less, more]) {
    button.hidden = false;
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") === "true") return;
      if (button === less) input.stepDown();
      else input.stepUp();
      // A step made by script is silent. Tell the page the same as after typing.
      for (const type of ["input", "change"])
        input.dispatchEvent(new Event(type, { bubbles: true }));
      if (message) message.textContent = `${name} ${input.value}`;
    });
  }
  input.addEventListener("input", refresh);
  input.form?.addEventListener("reset", () => {
    if (message) message.textContent = "";
    requestAnimationFrame(refresh);
  });
  refresh();
}
