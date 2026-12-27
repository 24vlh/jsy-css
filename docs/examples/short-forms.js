// The preview plays the part of a server. Nothing that you type leaves this page.
(() => {
  const words = {
    valueMissing: "Fill in this field first.",
    typeMismatch: "That is no complete email address. It needs an @ and a name after it.",
    failed: "Not sent, because the server did not answer. What you typed is still here. Try again.",
  };
  for (const root of document.querySelectorAll("[data-short-form]")) {
    const form = root.querySelector("form");
    const button = form.querySelector("[type=submit]");
    const fields = [...form.querySelectorAll("input")];
    const note = form.querySelector(".jsy-short-form__note");
    const error = form.querySelector(".jsy-field__error");
    const status = root.querySelector("output");
    const preview = document.querySelector(`[data-preview="${root.id}"]`);

    // Show one child and take the others out of reach.
    function show(child) {
      for (const other of root.children) {
        if (other !== status) other.inert = other !== child;
      }
    }
    function complain(text, field) {
      note.hidden = Boolean(text);
      error.hidden = !text;
      error.textContent = text;
      for (const input of fields) {
        if (input === field) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      }
    }
    function receive(answer) {
      button.removeAttribute("aria-busy");
      for (const input of fields) input.readOnly = false;
      status.textContent = "";
      if (answer === "failed") {
        complain(words.failed);
        status.textContent = words.failed;
        return;
      }
      const place = root.querySelector(`[data-answer="${answer}"]`);
      for (const address of place.querySelectorAll("[data-address]"))
        address.textContent = fields[0].value;
      show(place);
      // The pressed button is gone. The answer takes the focus and is read out.
      place.focus({ preventScroll: true });
    }

    form.noValidate = true;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (button.ariaBusy === "true") return;
      const wrong = fields.find((input) => !input.validity.valid);
      if (wrong) {
        const text = wrong.validity.valueMissing ? words.valueMissing : words.typeMismatch;
        complain(wrong.dataset.error ?? text, wrong);
        wrong.focus();
        return;
      }
      complain("");
      button.ariaBusy = "true";
      status.textContent = "Sending";
      for (const input of fields) input.readOnly = true;
      const answer = preview?.querySelector("select").value ?? root.dataset.shortForm;
      setTimeout(receive, 900, answer);
    });
    // A complaint goes away as soon as somebody works on the field.
    form.addEventListener("input", () => complain(""));
    for (const again of root.querySelectorAll("[data-again]")) {
      again.addEventListener("click", () => {
        show(form);
        fields[0].focus();
        fields[0].select();
      });
    }
    if (preview) {
      preview.hidden = false;
      preview.addEventListener("change", () => show(form));
    }
  }
})();
