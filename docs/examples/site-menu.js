for (const menu of document.querySelectorAll("[data-site-menu]")) {
  const dialog = menu.querySelector("dialog");
  if (!dialog.showModal) continue;
  const opener = menu.querySelector("[aria-haspopup]");
  const image = dialog.querySelector("img[data-src]");
  const message = dialog.querySelector("[role=status]");
  const retry = dialog.querySelector("[data-retry]");
  function loadArt() {
    message.textContent = "Loading illustration…";
    retry.setAttribute("aria-disabled", "true");
    image.src = image.dataset.src;
  }
  image.addEventListener("load", () => {
    image.hidden = false;
    message.textContent = "";
    if (document.activeElement === retry) image.closest("a").focus();
    retry.hidden = true;
  });
  image.addEventListener("error", () => {
    message.textContent = "Illustration unavailable.";
    retry.removeAttribute("aria-disabled");
    retry.hidden = false;
  });
  retry.addEventListener("click", () => {
    if (!retry.hasAttribute("aria-disabled")) loadArt();
  });
  opener.addEventListener("click", () => {
    dialog.showModal();
    dialog.scrollTop = 0;
    if (!image.hasAttribute("src")) loadArt();
  });
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest("a[href]")) dialog.close();
  });
  menu.querySelector("[data-menu-directory]").hidden = true;
  opener.hidden = false;
}
