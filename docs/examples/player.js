// This page plays the part of a film site. It tells the page around it that the player is there.
addEventListener("load", () => {
  if (parent === window) return;
  setTimeout(() => {
    parent.postMessage({ player: "ready" }, "*");
    if (new URLSearchParams(location.search).get("start") !== "now") return;
    // Somebody pressed Play, so the film starts. A browser that forbids it shows the controls.
    document
      .querySelector("video")
      .play()
      .catch(() => {});
  }, 600);
});
