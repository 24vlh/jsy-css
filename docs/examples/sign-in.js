// The preview plays the part of a server and of a device with passkeys. Nothing that you type
// leaves this page. A real page asks window.PublicKeyCredential whether passkeys are possible.
(() => {
  // One field for a code. It keeps the numbers and drops the spaces and lines of a pasted code.
  for (const field of document.querySelectorAll("[data-code]")) {
    field.addEventListener("input", () => {
      // Asked here and not at the start, because Safari starts a script before the styles are there.
      const place = getComputedStyle(field).getPropertyValue("--jsy-code-length");
      const length = Number(place) || 6;
      const numbers = field.value.replaceAll(/\D/g, "").slice(0, length);
      if (numbers !== field.value) field.value = numbers;
      // The last number sends the form, so nobody has to look for the button.
      if (numbers.length === length && field.form) field.form.requestSubmit();
    });
  }

  // The rules tick off while somebody types.
  for (const form of document.querySelectorAll("[data-new-word]")) {
    const field = form.querySelector("input");
    const rules = [...form.querySelectorAll("[data-rule]")];
    const status = form.querySelector("output");
    const done = form.querySelector("[data-done]");
    const known = /^(?:.*(?:123456|qwerty|password|letmein|harbour).*|(.)\1*)$/i;
    const met = {
      length: (text) => text.length >= 12,
      name: (text) => !/ines|roy/i.test(text),
      known: (text) => !known.test(text),
    };
    let telling;
    function check(pressed) {
      const text = field.value;
      let open = 0;
      for (const rule of rules) {
        const good = text !== "" && met[rule.dataset.rule](text);
        if (good) rule.dataset.jsyRule = "met";
        else if (pressed) rule.dataset.jsyRule = "open";
        else delete rule.dataset.jsyRule;
        if (!good) open += 1;
      }
      clearTimeout(telling);
      telling = setTimeout(() => {
        const left = rules.filter((rule) => rule.dataset.jsyRule !== "met");
        status.textContent = left.length
          ? `Still open: ${left.map((rule) => rule.textContent).join(", ")}`
          : "The password meets every rule";
      }, 600);
      return open === 0;
    }
    field.addEventListener("input", () => {
      done.hidden = true;
      field.removeAttribute("aria-invalid");
      check(false);
    });
    form.noValidate = true;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const good = check(true);
      done.hidden = !good;
      field.setAttribute("aria-invalid", String(!good));
      if (!good) field.focus();
    });
  }

  for (const root of document.querySelectorAll("[data-sign-in]")) {
    const find = (selector) => root.querySelector(selector);
    const steps = [...root.querySelectorAll("[data-step]")];
    const [entry, second] = steps;
    const preview = root.parentElement.querySelector("[data-preview]");
    const choice = preview.querySelector("select");
    const problem = find("[data-problem]");
    const passkeys = find("[data-passkeys]");
    const passkey = find("[data-passkey]");
    const stop = find("[data-stop]");
    const status = find("output");
    const code = second.elements.code;
    const codeError = second.querySelector(".jsy-field__error");
    const resend = find("[data-resend]");
    const words = {
      wrong: [
        "That did not work",
        "The address and the password do not belong together. Check both, or let us send you a link.",
        "error",
      ],
      many: [
        "Please wait five minutes",
        "There were too many attempts. A link by email works right away.",
        "warning",
      ],
      stopped: ["You stopped it", "Nothing was sent. Try again or use your password."],
      unknown: [
        "This passkey no longer works here",
        "Sign in with your password and create a new passkey in your account.",
        "error",
      ],
      missing: [
        "No passkeys in this browser",
        "Sign in with your password. A passkey works in a current browser on your phone.",
      ],
    };
    let waiting;

    function go(name) {
      for (const step of steps) {
        step.hidden = step.dataset.step !== name;
        step.toggleAttribute("data-jsy-arrived", !step.hidden);
        if (!step.hidden) step.querySelector("h3").focus();
      }
    }
    function tell(name, focus = true) {
      const [title, message, tone] = words[name];
      problem.className = `jsy-notice${tone ? ` jsy-notice--${tone}` : ""}`;
      problem.querySelector("strong").textContent = title;
      problem.querySelector("p").textContent = message;
      problem.hidden = false;
      if (focus) problem.focus();
    }
    // Never say which of the two was wrong, and never whether an account exists.
    entry.addEventListener("submit", (event) => {
      event.preventDefault();
      const button = entry.querySelector("[type=submit]");
      if (button.ariaBusy === "true") return;
      problem.hidden = true;
      button.ariaBusy = "true";
      status.textContent = "Signing in";
      setTimeout(() => {
        button.removeAttribute("aria-busy");
        status.textContent = "";
        if (["wrong", "many"].includes(choice.value)) {
          tell(choice.value);
          return;
        }
        second.reset();
        go("code");
      }, 900);
    });

    function rest() {
      clearTimeout(waiting);
      passkey.removeAttribute("aria-busy");
      passkey.querySelector("span").textContent = "Sign in with a passkey";
      stop.hidden = true;
    }
    passkey.addEventListener("click", () => {
      if (passkey.ariaBusy === "true") return;
      problem.hidden = true;
      passkey.ariaBusy = "true";
      passkey.querySelector("span").textContent = "Waiting for your device";
      stop.hidden = false;
      status.textContent = "Waiting for your device. Follow the steps there.";
      waiting = setTimeout(() => {
        rest();
        status.textContent = "";
        // A passkey is the device and the person in one, so it needs no code.
        if (["stopped", "unknown"].includes(choice.value)) tell(choice.value);
        else go("done");
      }, 2500);
    });
    stop.addEventListener("click", () => {
      rest();
      tell("stopped", false);
      status.textContent = "Stopped";
      passkey.focus();
    });
    choice.addEventListener("change", () => {
      rest();
      problem.hidden = true;
      passkeys.hidden = choice.value === "missing";
      if (passkeys.hidden) tell("missing", false);
    });

    function complain(text) {
      codeError.textContent = text;
      codeError.hidden = !text;
      code.setAttribute("aria-invalid", String(Boolean(text)));
    }
    second.addEventListener("submit", (event) => {
      event.preventDefault();
      const button = second.querySelector("[type=submit]");
      if (button.ariaBusy === "true") return;
      button.ariaBusy = "true";
      code.readOnly = true;
      setTimeout(() => {
        button.removeAttribute("aria-busy");
        code.readOnly = false;
        if (code.value === "246810") {
          complain("");
          go("done");
          return;
        }
        complain("That is not the code. Look at the newest message and type it again.");
        code.focus();
        code.select();
      }, 700);
    });
    code.addEventListener("input", () => {
      if (code.value.length < 6) complain("");
    });
    resend.addEventListener("click", () => {
      if (resend.ariaDisabled === "true") return;
      let left = 30;
      resend.ariaDisabled = "true";
      status.textContent = "A new code is on its way. The old one no longer works.";
      code.focus();
      const tick = () => {
        resend.textContent = left ? `Next code in ${left} s` : "Send a new code";
        if (!left) {
          clearInterval(clock);
          resend.removeAttribute("aria-disabled");
        }
        left -= 1;
      };
      const clock = setInterval(tick, 1000);
      tick();
    });
    for (const back of root.querySelectorAll("[data-back]"))
      back.addEventListener("click", () => {
        problem.hidden = true;
        complain("");
        go("entry");
      });
    passkeys.hidden = false;
    preview.hidden = false;
  }
})();
