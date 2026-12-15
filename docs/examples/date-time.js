// The example treats calendar days and clock readings as separate values.
document.querySelectorAll("form[data-date-time]").forEach((form) => {
  const start = form.elements.namedItem("start");
  const end = form.elements.namedItem("end");
  const time = form.elements.namedItem("time");
  const error = form.querySelector('[role="alert"]');
  const output = form.querySelector("output");
  const check = form.querySelector("[data-check]");
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });
  const clock = new Intl.DateTimeFormat(undefined, { timeStyle: "short", timeZone: "UTC" });

  function clear() {
    for (const input of form.querySelectorAll("input")) input.removeAttribute("aria-invalid");
    error.textContent = "";
    output.textContent = "";
  }
  function fail(input, message) {
    input.setAttribute("aria-invalid", "true");
    error.textContent = message;
    input.focus();
  }
  form.addEventListener("input", clear);
  form.addEventListener("reset", () => {
    clear();
    output.textContent = end ? "Period cleared." : "Departure cleared.";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clear();
    if (!start.validity.valid)
      return fail(start, end ? "Enter a valid first day." : "Enter a valid visit date.");
    if (end && !end.validity.valid) return fail(end, "Enter a valid last day.");
    if (time && !time.validity.valid)
      return fail(time, "Enter a valid start time or leave it blank.");

    // Native date values count from UTC midnight, including across daylight saving changes.
    const first = date.format(start.valueAsNumber);
    if (end) {
      const elapsed = end.valueAsNumber - start.valueAsNumber;
      if (elapsed < 0) return fail(end, "The last day must be on or after the first day.");
      const days = 1 + elapsed / 86400000;
      output.textContent = `${first} – ${date.format(end.valueAsNumber)} · ${days} ${days === 1 ? "day" : "days"}`;
    } else {
      const at = time.value ? clock.format(time.valueAsNumber) : "Time undecided";
      output.textContent = `${first} · ${at}`;
    }
    form.dispatchEvent(new CustomEvent("checked", { detail: { summary: output.textContent } }));
  });
  check.type = "submit";
  check.hidden = false;
  form.noValidate = true;
});
