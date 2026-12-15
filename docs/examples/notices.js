(() => {
  const notice = document.getElementById("schedule");
  const restore = document.getElementById("restore");
  const dismiss = notice.querySelector("button");
  const show = restore.querySelector("button");
  function setVisible(visible) {
    notice.hidden = !visible;
    restore.hidden = visible;
  }
  dismiss.parentElement.hidden = false;
  dismiss.addEventListener("click", () => {
    setVisible(false);
    show.focus();
  });
  show.addEventListener("click", () => {
    setVisible(true);
    dismiss.focus();
  });
  notice.addEventListener("reset", () => setVisible(true));
})();
