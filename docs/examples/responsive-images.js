// Add data-jsy-state to a frame while its picture loads. A picture that is there already is ready at once.
(() => {
  function follow(image) {
    const frame = image.closest(".jsy-media");
    if (image.complete && image.naturalWidth) {
      frame.dataset.jsyState = "ready";
      return;
    }
    frame.dataset.jsyState = "loading";
    image.addEventListener(
      "load",
      () => {
        frame.dataset.jsyState = "ready";
      },
      { once: true },
    );
    image.addEventListener("error", () => {
      // Try one other address before giving up.
      const other = image.dataset.jsyOther;
      if (other) {
        delete image.dataset.jsyOther;
        image.src = other;
        return;
      }
      frame.dataset.jsyState = "failed";
    });
  }
  const images = [...document.querySelectorAll(".jsy-media img")];
  images.forEach(follow);

  // Only the preview needs the rest. It shows the frames before the pictures arrive.
  const reload = document.querySelector("[data-reload]");
  if (!reload) return;
  const status = reload.closest(".jsy").querySelector("output");
  reload.addEventListener("click", () => {
    status.textContent = "Loading three pictures";
    for (const image of images) image.closest(".jsy-media").dataset.jsyState = "loading";
    setTimeout(() => {
      for (const image of images) {
        const frame = image.closest(".jsy-media");
        frame.dataset.jsyState = "missing" in frame.dataset ? "failed" : "ready";
      }
      status.textContent = "Two pictures loaded, one failed";
    }, 1200);
  });
  reload.form.hidden = false;
})();
