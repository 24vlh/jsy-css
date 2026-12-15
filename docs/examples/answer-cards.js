(() => {
  for (const card of document.querySelectorAll("form.jsy-answer-card--pick")) {
    const choices = [...card.querySelectorAll('input[type="radio"]')];
    const answer = card.querySelector("[data-answer]");
    const status = card.querySelector('[role="status"]');
    const prompt = status.textContent;
    const fallback = card.querySelector("[data-explanation]");
    const explanation = fallback.querySelector(".jsy-disclosure__body").textContent;
    const retry = card.querySelector('[type="reset"]');
    let turn;

    function feedback(selected) {
      for (const input of choices) {
        const label = input.closest("label");
        const result = label.querySelector(".jsy-question__result");
        const correct = !!selected && input === answer;
        const incorrect = input === selected && input !== answer;
        label.classList.toggle("jsy-question__option--correct", correct);
        label.classList.toggle("jsy-question__option--incorrect", incorrect);
        result.textContent = correct ? "Correct" : incorrect ? "Incorrect" : "";
        result.hidden = !result.textContent;
      }
      status.textContent = selected
        ? `${selected === answer ? "Correct" : "Incorrect"}. ${explanation}`
        : prompt;
    }

    async function check() {
      // If the choice changes during the turn, reveal only the latest selection.
      if (turn) return;
      retry.disabled = false;
      if (card.dataset.cardSet === "flip") {
        feedback(null);
        card.classList.add("jsy-answer-card--flipping");
        const animation = card
          .getAnimations()
          .find((item) => item.animationName === "jsy-answer-flip");
        if (animation) {
          turn = animation;
          // A change to reduced motion can also cancel the animation.
          await animation.finished.catch(() => {});
          if (turn !== animation) return;
          turn = null;
        }
        card.classList.remove("jsy-answer-card--flipping");
      }
      feedback(choices.find((input) => input.checked));
    }

    card.addEventListener("change", check);
    card.addEventListener("reset", () => {
      turn?.cancel();
      turn = null;
      card.classList.remove("jsy-answer-card--flipping");
      if (document.activeElement === retry) choices[0].focus();
      retry.disabled = true;
      feedback(null);
    });
    status.hidden = false;
    fallback.hidden = true;
    retry.textContent = "Try again";
    retry.disabled = true;
  }

  // The self-assessment card has two distinct faces on one focusable button.
  for (const group of document.querySelectorAll('form[data-card-set="recall"]')) {
    const ticket = group.querySelector("details");
    const button = document.createElement("button");
    button.type = "button";
    button.className = ticket.className;
    const front = ticket.querySelector(".jsy-answer-card__front");
    const back = ticket.querySelector(".jsy-answer-card__back");
    const turn = document.createElement("span");
    turn.className = "jsy-answer-card__turn";
    turn.append(front, back);
    button.append(turn);
    ticket.replaceWith(button);
    const status = group.querySelector('[role="status"]');
    const message = [
      back.querySelector("strong").textContent,
      back.querySelector("span").textContent,
    ].join(". ");
    function reveal(open) {
      button.setAttribute("aria-expanded", String(open));
      front.setAttribute("aria-hidden", String(open));
      back.setAttribute("aria-hidden", String(!open));
      status.textContent = open ? message : "";
    }
    button.addEventListener("click", () => reveal(button.getAttribute("aria-expanded") !== "true"));
    group.addEventListener("reset", () => reveal(false));
    reveal(false);
  }
})();
