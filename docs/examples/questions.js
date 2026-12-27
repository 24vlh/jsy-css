// These answers are public practice material. The CSS has no answer key or scoring rules.
(() => {
  const exercises = document.querySelectorAll("form[data-question]");
  const checkedQuestions = new Set();
  const practiceProgress = document.querySelector("[data-practice-progress]");
  function updateProgress() {
    if (!practiceProgress) return;
    const progress = practiceProgress.querySelector("progress");
    progress.max = exercises.length;
    progress.value = checkedQuestions.size;
    practiceProgress.querySelector("label").textContent =
      `${checkedQuestions.size} of ${exercises.length} checked`;
    practiceProgress.hidden = false;
  }

  const outcomes = { correct: "Correct", incorrect: "Incorrect", missed: "Missed answer" };
  function showOutcome(input, result) {
    const option = input.closest("label");
    const text = option.querySelector(".jsy-question__result");
    for (const name of Object.keys(outcomes)) {
      option.classList.toggle(`jsy-question__option--${name}`, result === name);
    }
    text.textContent = outcomes[result] ?? "";
    text.hidden = !result;
  }

  for (const form of exercises) {
    const inputs = [...form.querySelectorAll("input")];
    const check = form.querySelector('[type="submit"]');
    const retry = form.querySelector('[type="reset"]');
    const explanation = form.querySelector("[data-explanation]");
    const message = explanation.querySelector(".jsy-disclosure__body").textContent;
    const notice = form.querySelector(".jsy-notice");
    function clearCheck() {
      for (const input of inputs) showOutcome(input, null);
      checkedQuestions.delete(form);
      updateProgress();
      notice.hidden = true;
      notice.querySelector(".jsy-notice__title").textContent = "";
      notice.querySelector(".jsy-notice__message").textContent = "";
      retry.textContent = "Clear choices";
    }
    function feedback(kind, title, detail) {
      notice.className = `jsy-notice jsy-notice--${kind}`;
      notice.querySelector(".jsy-notice__title").textContent = title;
      notice.querySelector(".jsy-notice__message").textContent = detail;
      notice.hidden = false;
      notice.scrollIntoView({ block: "nearest" });
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!inputs.some((input) => input.checked)) {
        feedback("warning", "Choose an answer first.", "Select an option, then check your answer.");
        return;
      }
      let complete = true;
      for (const input of inputs) {
        const expected = input.hasAttribute("data-answer");
        if (input.checked !== expected) complete = false;
        const result = input.checked
          ? expected
            ? "correct"
            : "incorrect"
          : expected
            ? "missed"
            : null;
        showOutcome(input, result);
      }
      checkedQuestions.add(form);
      updateProgress();
      retry.textContent = "Try again";
      feedback(complete ? "success" : "error", complete ? "Correct" : "Not quite", message);
    });
    form.addEventListener("change", clearCheck);
    form.addEventListener("reset", () => {
      clearCheck();
      if (document.activeElement === retry) inputs[0].focus();
    });
    explanation.hidden = true;
    check.disabled = false;
    check.hidden = false;
  }
  updateProgress();
  const restart = document.querySelector("[data-restart]");
  if (restart) {
    restart.addEventListener("click", () => {
      for (const form of exercises) form.reset();
      for (const group of document.querySelectorAll("form[data-card-set]")) group.reset();
      for (const card of document.querySelectorAll(".jsy-question details, .jsy-answer-card"))
        card.open = false;
      exercises[0].closest(".jsy-question").focus();
    });
    restart.hidden = false;
  }
})();
