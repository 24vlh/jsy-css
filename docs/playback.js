for (const group of document.querySelectorAll("[data-playback-group]")) {
  let current;
  // A paused player can get another play request before the next play event arrives.
  group.addEventListener(
    "pause",
    ({ target }) => {
      if (current === target) current = undefined;
    },
    { capture: true },
  );
  group.addEventListener(
    "play",
    ({ target }) => {
      if (!(target instanceof HTMLVideoElement) || target.paused || target.error) return;
      if (target.closest("[data-playback-group]") !== group) return;

      if (current && current !== target && current.closest("[data-playback-group]") === group) {
        current.pause();
      }
      current = target;
    },
    { capture: true },
  );
}
