// Native disclosures keep each answer available when the example runs without scripts.
(() => {
  for (const group of document.querySelectorAll("form[data-card-set]")) {
    const flip = group.dataset.cardSet === "flip";
    const status = group.querySelector('[role="status"]');
    const cards = [...group.querySelectorAll("details")].map((ticket) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = ticket.className;
      const front = ticket.querySelector(".jsy-answer-card__front");
      const back = ticket.lastElementChild;
      const label = front.querySelector("small");
      const prompt = label.textContent;
      const correct = ticket.hasAttribute("data-answer");
      if (flip) {
        const turn = document.createElement("span");
        turn.className = "jsy-answer-card__turn";
        turn.append(front, back);
        button.append(turn);
      } else {
        button.append(front);
      }
      ticket.replaceWith(button);
      button.addEventListener("click", () => select(selected === button ? null : button));
      const message = flip
        ? [back.querySelector("strong").textContent, back.querySelector("span").textContent].join(
            ". ",
          )
        : back.textContent;
      return { button, front, back, label, prompt, correct, message };
    });

    let selected;
    function select(choice) {
      selected = choice;
      status.textContent = "";
      for (const { button, front, back, label, prompt, correct, message } of cards) {
        const active = button === choice;
        if (flip) {
          button.setAttribute("aria-expanded", String(active));
          front.setAttribute("aria-hidden", String(active));
          back.setAttribute("aria-hidden", String(!active));
        } else {
          button.setAttribute("aria-pressed", String(active));
          button.classList.toggle("jsy-answer-card--correct", !!choice && correct);
          button.classList.toggle("jsy-answer-card--incorrect", active && !correct);
          label.textContent = choice && correct ? "Correct" : active ? "Incorrect" : prompt;
        }
        if (active) status.textContent = message;
      }
    }
    group.addEventListener("reset", () => select(null));
    select(null);
  }
})();
