(() => {
  const meter = document.getElementById("processed");
  const count = document.getElementById("processed-count");
  const next = document.querySelector("#sample form button");
  const pause = document.getElementById("pause-indicators");
  const sample = document.getElementById("sample");
  function show(value) {
    meter.value = value;
    meter.textContent = `${value} of ${meter.max}`;
    count.textContent = `${meter.textContent} ready`;
    next.setAttribute("aria-disabled", String(value === meter.max));
  }
  next.addEventListener("click", () => {
    if (meter.value < meter.max) show(meter.value + 1);
  });
  const initial = meter.value;
  document.getElementById("start-over").addEventListener("click", () => show(0));
  next.form.hidden = false;
  function setPaused(paused) {
    sample.querySelector(".jsy-spinner").classList.toggle("jsy-spinner--paused", paused);
    document.getElementById("summary-line").classList.toggle("jsy-skeleton--pulse", !paused);
    pause.textContent = paused ? "Resume indicators" : "Pause indicators";
  }
  pause.addEventListener("click", () => {
    setPaused(!sample.querySelector(".jsy-spinner--paused"));
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  function syncMotion() {
    pause.hidden = reduced.matches;
  }
  reduced.addEventListener("change", syncMotion);
  syncMotion();
  setPaused(false);
  next.form.addEventListener("reset", () => {
    show(initial);
    setPaused(false);
  });
})();
