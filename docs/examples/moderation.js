// One comment after the other. The answer can be taken back, and the focus goes on to the next one.
// Without this script each comment is a form that a server answers.
for (const root of document.querySelectorAll("[data-queue]")) {
  const list = root.querySelector("ol");
  const title = root.querySelector("[data-title]");
  const last = root.querySelector("[data-last]");
  const undo = last.querySelector("button");
  const empty = root.querySelector("[data-empty]");
  const dialog = root.querySelector("[data-refuse]");
  const questions = dialog.querySelector("form");
  const badge = root.closest(".jsy-shell").querySelector('[href*="moderation"] .jsy-count');
  const numbers = [
    "No comment waits",
    "One comment waits",
    "Two comments wait",
    "Three comments wait",
  ];
  let answered;
  let asked;

  function count() {
    const left = list.children.length;
    title.textContent = `${numbers[left] ?? "Four comments wait"} for you`;
    badge.firstChild.data = left;
    badge.hidden = !left;
    list.hidden = !left;
    empty.hidden = Boolean(left);
  }
  function answer(row, words) {
    const next = row.nextElementSibling;
    answered = { row, next };
    row.remove();
    last.querySelector("strong").textContent = words;
    last.hidden = false;
    count();
    ((next ?? list.lastElementChild)?.querySelector("button") ?? title).focus();
  }

  list.addEventListener("submit", (event) => {
    event.preventDefault();
    const row = event.target.closest("li");
    if (event.submitter.value === "publish")
      return answer(row, `The comment by ${event.target.dataset.comment} is published`);
    asked = row;
    questions.reset();
    dialog.returnValue = "";
    dialog.showModal();
  });
  dialog.addEventListener("close", () => {
    if (dialog.returnValue !== "refuse") return;
    const reason = new FormData(questions).get("reason");
    answer(asked, `${asked.querySelector("form").dataset.comment} gets the reason: ${reason}`);
  });
  undo.addEventListener("click", () => {
    const { row, next } = answered;
    if (next?.isConnected) next.before(row);
    else list.append(row);
    last.hidden = true;
    count();
    row.querySelector("button").focus();
  });
}
