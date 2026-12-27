// A press plays the film in its place. The words leave the picture and come back at the end. Without this
// script, or when the film can't play here, the link opens the film by itself.
for (const scene of document.querySelectorAll(".jsy-scene[data-film]")) {
  const film = scene.querySelector("video");
  const start = scene.querySelector("[data-start]");

  function back() {
    const inside = document.activeElement === film;
    delete scene.dataset.jsyState;
    film.controls = false;
    // The first picture again.
    film.load();
    if (inside) start.focus({ preventScroll: true });
  }

  start.addEventListener("click", async (event) => {
    // Another key or button of the mouse opens the link as usual.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    film.controls = true;
    scene.dataset.jsyState = "playing";
    film.focus({ preventScroll: true });
    try {
      await film.play();
    } catch {
      back();
      location.assign(start.href);
    }
  });
  film.addEventListener("ended", back);
}
