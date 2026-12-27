// The player loads after a press or a stored consent. Here a small local page plays the other site.
(() => {
  for (const root of document.querySelectorAll("[data-embeds]")) {
    const select = root.querySelector("select");
    const status = root.querySelector("output");
    const embed = root.querySelector(".jsy-embed");
    const frame = embed.querySelector(".jsy-embed__frame");
    const poster = embed.querySelector(".jsy-poster");
    const always = embed.querySelector("[data-always] input");
    const title = embed.querySelector(".jsy-embed__title").textContent;
    const words = {
      poster: "",
      loading: "Loading the player",
      playing: "The player is ready",
      blocked: "The player did not start",
      missing: "This film is no longer available",
    };
    let player;
    let patience;
    let wanted;

    function show(state) {
      embed.dataset.jsyState = state;
      status.textContent = words[state];
      frame.setAttribute("aria-busy", String(state === "loading"));
      if (select) select.value = state;
    }
    function unload() {
      clearTimeout(patience);
      player?.remove();
      player = null;
    }
    // Only a press starts the film and moves the focus into the player.
    function load(pressed) {
      unload();
      wanted = pressed;
      show("loading");
      player = document.createElement("iframe");
      player.title = `${title}, player of Harbour Films`;
      player.allow = "autoplay; fullscreen; picture-in-picture";
      player.referrerPolicy = "strict-origin-when-cross-origin";
      const settings = new URLSearchParams(location.search);
      settings.set("start", pressed ? "now" : "later");
      player.src = `${embed.dataset.player}?${settings}`;
      frame.append(player);
      // A blocked frame says nothing, so silence for some seconds means no.
      patience = setTimeout(() => {
        unload();
        show("blocked");
      }, 8000);
    }
    // A real player reports in its own words. An adapter for each site turns them into these.
    addEventListener("message", (event) => {
      if (!player || event.source !== player.contentWindow) return;
      if (event.data?.player === "missing") {
        unload();
        show("missing");
      }
      if (event.data?.player !== "ready") return;
      clearTimeout(patience);
      show("playing");
      if (wanted) player.focus();
    });

    // The link opens the other site. With this script the same press plays the film here.
    poster.setAttribute("role", "button");
    poster.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (embed.dataset.jsyState === "poster") load(true);
    });
    poster.addEventListener("keydown", (event) => {
      if (event.key !== " ") return;
      event.preventDefault();
      poster.click();
    });
    embed.querySelector("[data-again]")?.addEventListener("click", () => {
      load(true);
      poster.focus();
    });
    if (always) {
      // Your site stores the answer. With it the player loads without a press and waits for Play.
      always.addEventListener("change", () => {
        if (always.checked) load(false);
        else {
          unload();
          show("poster");
        }
      });
      always.closest("label").hidden = false;
    }
    if (select) {
      select.addEventListener("change", () => {
        const state = select.value;
        if (state === "playing") {
          load(false);
          return;
        }
        unload();
        show(state);
      });
      select.closest("label").hidden = false;
    }
  }
})();
