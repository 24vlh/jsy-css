for (const group of document.querySelectorAll("[data-images]")) {
  const viewer = group.querySelector("dialog.jsy-viewer");
  if (!viewer?.showModal) continue;

  const links = Array.from(group.querySelectorAll(".jsy-gallery a.jsy-media__expand"));
  const thumbnailFor = (link) => link.closest(".jsy-media").querySelector("img");
  const stage = viewer.querySelector(".jsy-viewer__stage");
  const caption = viewer.querySelector("figcaption");
  const position = viewer.querySelector("output");
  const previous = viewer.querySelector("[data-previous]");
  const next = viewer.querySelector("[data-next]");
  const close = viewer.querySelector("[data-close]");
  const zoom = viewer.querySelector("[data-detail]");
  let index;
  let detail = false;
  let swipe;

  function setDetail(enabled) {
    detail = enabled;
    swipe = null;
    stage.classList.toggle("jsy-viewer__stage--detail", detail);
    stage.tabIndex = detail ? 0 : -1;
    zoom.title = detail ? "Fit image" : "Full detail";
    zoom.setAttribute("aria-label", zoom.title);
    zoom.querySelector("[data-plus]").toggleAttribute("hidden", detail);
    if (detail) {
      // Start on the subject the thumbnail frames, including in an RTL scroll area.
      const thumbnail = thumbnailFor(links[index]);
      const position = getComputedStyle(thumbnail).objectPosition.split(" ")[0];
      const centre = position.endsWith("%") ? Number.parseFloat(position) / 100 : 0.5;
      const start = stage.matches(":dir(rtl)") ? stage.scrollWidth - stage.clientWidth : 0;
      stage.scrollLeft = stage.scrollWidth * centre - stage.clientWidth / 2 - start;
      stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
      stage.focus();
    } else stage.scrollTo(0, 0);
  }

  function show(target) {
    const link = links[target];
    if (!link) return;
    index = target;
    setDetail(false);
    previous.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === links.length - 1));
    const source = link.closest("figure").querySelector("figcaption");
    caption.replaceChildren(...source.cloneNode(true).childNodes);
    const name = document.createElement("span");
    name.className = "jsy-sr-only";
    name.textContent = `, ${source.querySelector("strong").textContent}`;
    position.replaceChildren(`${index + 1} of ${links.length}`, name);

    const image = new Image();
    image.alt = thumbnailFor(link).alt;
    zoom.setAttribute("aria-disabled", "true");
    stage.setAttribute("aria-busy", "true");
    image.onload = () => {
      if (!stage.contains(image)) return;
      stage.removeAttribute("aria-busy");
      zoom.removeAttribute("aria-disabled");
    };
    image.onerror = () => {
      if (!stage.contains(image)) return;
      const message = document.createElement("p");
      message.setAttribute("role", "status");
      message.textContent = `Image unavailable. ${image.alt}`;
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "jsy-button";
      retry.textContent = "Retry image";
      retry.onclick = () => {
        close.focus();
        show(index);
      };
      stage.replaceChildren(message, retry);
      stage.removeAttribute("aria-busy");
    };
    stage.replaceChildren(image);
    image.src = link.href;
  }

  for (const [i, link] of links.entries()) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.button || event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return;
      event.preventDefault();
      // Let the dialog restore focus synchronously, including after a touch activation.
      link.focus({ preventScroll: true });
      show(i);
      viewer.showModal();
      close.focus();
    });
  }
  close.addEventListener("click", () => viewer.close());
  viewer.addEventListener("close", () => {
    // A queued close event can arrive after another image has already opened.
    if (!viewer.open) stage.replaceChildren();
  });
  previous.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", () => show(index + 1));
  zoom.addEventListener("click", () => {
    if (!zoom.hasAttribute("aria-disabled")) setDetail(!detail);
  });

  function move(direction) {
    show(index + (viewer.matches(":dir(rtl)") ? -direction : direction));
  }
  viewer.addEventListener("keydown", (event) => {
    if (detail || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowRight") move(1);
    else if (event.key === "ArrowLeft") move(-1);
    else if (event.key === "Home") show(0);
    else if (event.key === "End") show(links.length - 1);
    else return;
    event.preventDefault();
  });

  // Leave vertical scrolling, pinch zoom and native panning to the browser.
  stage.addEventListener("pointerdown", (event) => {
    swipe = !detail && event.isPrimary && event.pointerType === "touch" ? event : null;
  });
  stage.addEventListener("pointercancel", () => {
    swipe = null;
  });
  stage.addEventListener("pointerup", (event) => {
    if (swipe?.pointerId !== event.pointerId) return;
    const dx = event.clientX - swipe.clientX;
    const dy = event.clientY - swipe.clientY;
    swipe = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  });
}
