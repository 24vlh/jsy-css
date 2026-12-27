for (const group of document.querySelectorAll("[data-share]")) {
  const address = group.querySelector("input");
  // Only the supplied public address goes to the device.
  address.value = new URL(`https://${address.defaultValue}`).href;
  const actions = group.querySelector(".jsy-actions");
  const share = actions.querySelector("[data-send]");
  const copy = actions.querySelector("[data-copy-link]");
  const message = actions.querySelector("[role=status]");
  async function run(action) {
    if (actions.hasAttribute("aria-busy")) return;
    actions.setAttribute("aria-busy", "true");
    message.textContent = "";
    const url = address.value;
    try {
      if (action === share) {
        await navigator.share({ title: group.dataset.share, url });
        if (address.value === url) message.textContent = "Share request handed to your device.";
      } else {
        await navigator.clipboard.writeText(url);
        if (address.value === url) message.textContent = "Link copied.";
      }
    } catch (error) {
      if (address.value !== url) return;
      if (action === share) {
        message.textContent =
          error.name === "AbortError"
            ? "Sharing cancelled."
            : "Sharing unavailable. Use Copy link.";
      } else {
        address.focus();
        address.select();
        message.textContent = "Link selected. Use your device’s Copy command.";
      }
    } finally {
      actions.removeAttribute("aria-busy");
    }
  }
  share.addEventListener("click", () => run(share));
  copy.addEventListener("click", () => run(copy));
  share.hidden = typeof navigator.share !== "function";
  actions.hidden = false;
}
