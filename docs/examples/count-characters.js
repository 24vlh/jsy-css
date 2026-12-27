// Count while somebody types. Longer text stays in the field, so nobody loses a pasted sentence.
for (const count of document.querySelectorAll("[data-count]")) {
  const field = count.closest(".jsy-field");
  const input = field.querySelector("input, textarea");
  const error = field.querySelector(".jsy-field__error");
  const status = field.querySelector("output");
  const limit = Number(count.dataset.count);
  let timer;
  function update() {
    const length = Array.from(input.value).length;
    const over = length - limit;
    count.textContent = over > 0 ? `${over} too many` : `${length} of ${limit}`;
    count.toggleAttribute("data-jsy-over", over > 0);
    input.setAttribute("aria-invalid", String(over > 0));
    error.textContent = over > 0 ? `Shorten the text to ${limit} characters.` : "";
    // A screen reader hears the number after a pause, and only when little room is left.
    clearTimeout(timer);
    timer = setTimeout(() => {
      status.textContent = over > -20 && length ? count.textContent : "";
    }, 1000);
  }
  input.addEventListener("input", update);
  input.form?.addEventListener("reset", () => requestAnimationFrame(update));
  update();
}
