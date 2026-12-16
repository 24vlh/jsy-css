(() => {
  const shelf = filmShelf();
  const dialog = document.getElementById("cinema");
  const get = (id) => document.getElementById(`cinema-${id}`);
  const queue = get("queue");
  const chapters = get("chapters");
  const clock = (at) => `0:${String(Math.floor(at)).padStart(2, "0")}`;
  let session;
  let playing;

  function feedback(text) {
    get("feedback").textContent = text;
    get("feedback").hidden = !text;
  }
  function posterState() {
    const card = playing.card;
    const missing = card.querySelector(".jsy-poster img").hidden;
    get("art").textContent = missing ? "Retry poster" : "Hide poster";
    const thumb = queue.querySelector(`[data-id="${card.dataset.film}"] img`);
    thumb.hidden = missing;
  }
  get("art").onclick = () => {
    const card = playing.card;
    shelf.artwork(card, !card.querySelector(".jsy-poster img").hidden);
    posterState();
  };
  get("size").onclick = () => {
    const full = dialog.classList.toggle("jsy-dialog--full");
    get("size").setAttribute("aria-pressed", String(full));
  };

  function updateQueue() {
    const { cards, first, last } = session;
    get("earlier").disabled = first === 0;
    get("later").disabled = last === cards.length - 1;
    get("position").textContent = `${cards.indexOf(playing.card) + 1} of ${cards.length}`;
    for (const button of queue.querySelectorAll("button")) {
      if (button.dataset.id === playing.card.dataset.film)
        button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
  }

  function insert(card, direction) {
    const id = card.dataset.film;
    if (queue.querySelector(`[data-id="${id}"]`)) return;
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jsy-playlist__entry";
    button.dataset.id = id;
    const thumb = document.createElement("span");
    thumb.className = "jsy-playlist__thumb";
    thumb.append(card.querySelector(".jsy-poster img").cloneNode());
    const time = card.querySelector(".jsy-poster__duration").cloneNode(true);
    time.className = "jsy-playlist__duration";
    thumb.append(time);
    const label = document.createElement("span");
    label.className = "jsy-playlist__label";
    label.textContent = shelf.title(card);
    const subject = document.createElement("small");
    subject.textContent = card.querySelector("p").textContent;
    label.append(subject);
    button.append(thumb, label);
    button.onclick = () => {
      if (card !== playing.card) mount(card, 0, true);
      playing.video.focus();
    };
    row.append(button);
    if (direction < 0) queue.prepend(row);
    else queue.append(row);
  }

  function extend(direction) {
    const current = session;
    const earlier = direction < 0;
    const control = get(earlier ? "earlier" : "later");
    const index = earlier ? current.first - 1 : current.last + 1;
    if (!current.cards[index] || control.hasAttribute("aria-busy")) return;
    const fail = !earlier && get("delay").checked;
    if (fail) get("delay").checked = false;
    control.setAttribute("aria-busy", "true");
    control.textContent = "Loading…";
    setTimeout(() => {
      if (current !== session) return;
      control.removeAttribute("aria-busy");
      if (fail) {
        control.textContent = "Retry later film";
        get("status").textContent = "Later film unavailable. Your selection is unchanged.";
        return;
      }
      const card = current.cards[index];
      insert(card, direction);
      if (earlier) current.first = index;
      else current.last = index;
      control.textContent = earlier ? "Load earlier film" : "Load later film";
      const focused = document.activeElement === control;
      updateQueue();
      get("status").textContent = `${shelf.title(card)} added. Choose a film to play it.`;
      if (focused && control.disabled)
        queue.querySelector(`[data-id="${card.dataset.film}"]`).focus({ preventScroll: true });
    }, 350);
  }
  get("earlier").onclick = () => extend(-1);
  get("later").onclick = () => extend(1);

  function stop() {
    if (!playing) return;
    const { video, events } = playing;
    playing = null;
    events.abort();
    video.pause();
    video.removeAttribute("src");
    video.load();
    get("player").replaceChildren();
  }

  function mount(card, at, play) {
    stop();
    get("address").hidden = true;
    feedback("");
    const player = get("player");
    player.append(card.querySelector("template").content.cloneNode(true));
    const video = player.querySelector("video");
    const state = player.querySelector(".jsy-video__state");
    const captions = video.querySelector("track");
    const error = player.querySelector("[data-failure]");
    const events = new AbortController();
    const current = { card, video, events, observed: at };
    playing = current;
    const on = (event, fn) => video.addEventListener(event, fn, { signal: events.signal });
    const report = (text) => {
      if (current.blocked && video.paused) text = "Paused · Use Play to start";
      if (!current.failed && state.textContent !== text) state.textContent = text;
    };
    const name = shelf.title(card);
    get("title").textContent = name;
    player.querySelector(".jsy-video__title").textContent = card.querySelector("p").textContent;
    video.setAttribute("aria-labelledby", `cinema-title ${card.dataset.film}-title`);
    get("page").href = card.querySelector("[data-page]").href;
    get("page").textContent = `Read ${name}`;
    get("interrupt").disabled = get("share").disabled = get("replay").disabled = true;
    updateQueue();
    posterState();
    const list = chapters.querySelector("ol");
    list.replaceChildren();
    const links = Array.from(card.querySelectorAll("[data-at]"));
    chapters.hidden = !links.length;
    const buttons = [];
    function seekButton(time, label) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "jsy-button jsy-button--quiet";
      button.textContent = label;
      button.dataset.at = time;
      button.disabled = true;
      button.onclick = () => {
        if (time >= video.duration) return feedback("This moment is outside the film.");
        video.currentTime = time;
        video.focus();
      };
      buttons.push(button);
      return button;
    }
    for (const link of links) {
      const li = document.createElement("li");
      li.append(seekButton(Number(link.dataset.at), link.textContent));
      list.append(li);
    }
    for (const time of player.querySelectorAll("time[data-at]")) {
      const button = seekButton(Number(time.dataset.at), time.textContent);
      button.className = "jsy-video__time";
      button.setAttribute("aria-label", `Seek to ${time.textContent}`);
      time.replaceWith(button);
    }
    function observe() {
      if (current.failed || video.seeking || video.readyState < 1) return;
      current.observed = video.currentTime;
      const active = buttons
        .slice(0, links.length)
        .findLast((button) => Number(button.dataset.at) <= video.currentTime);
      if (current.active === active) return;
      current.active?.removeAttribute("aria-current");
      active?.setAttribute("aria-current", "true");
      current.active = active;
    }
    get("locate").onclick = () => current.active?.focus();
    function unavailable() {
      if (current.failed) return;
      current.failed = true;
      state.textContent = "";
      video.parentElement.hidden = true;
      error.hidden = false;
      const retry = error.querySelector("[data-retry]");
      retry.textContent = `Retry at ${clock(current.observed)}`;
      for (const button of buttons) button.disabled = true;
      get("interrupt").disabled = get("share").disabled = get("replay").disabled = true;
      retry.onclick = () => {
        mount(card, current.observed, true);
        playing.video.focus();
      };
      retry.focus();
    }
    function captionFailure() {
      if (playing === current) player.querySelector("[data-caption-error]").hidden = false;
    }
    captions.onerror = captionFailure;
    if (captions.readyState === HTMLTrackElement.ERROR) captionFailure();
    function start() {
      video.play().catch((error) => {
        if (playing !== current || !video.paused || video.error || current.failed) return;
        current.blocked = error.name === "NotAllowedError";
        report("Paused");
      });
    }
    report("Loading…");
    on("error", unavailable);
    on("waiting", () => report("Loading…"));
    on("playing", () => {
      current.blocked = false;
      report("Playing");
    });
    on("pause", () => {
      if (!video.ended) report("Paused");
    });
    on("ended", () => report("Finished · Replay or choose another film"));
    on("timeupdate", observe);
    on("seeked", () => {
      observe();
      if (video.paused && !video.ended) report("Paused");
    });
    on("loadedmetadata", () => {
      if (current.failed) return;
      get("interrupt").disabled = get("share").disabled = get("replay").disabled = false;
      for (const button of buttons) button.disabled = false;
      if (at >= video.duration) {
        feedback("This moment is outside the film. Start from the beginning.");
        report("Ready");
        return;
      }
      video.currentTime = at;
      if (play) start();
      else report("Paused");
    });
    get("replay").onclick = () => {
      video.currentTime = 0;
      start();
    };
    get("interrupt").onclick = () => {
      observe();
      video.pause();
      video.src = "data:video/webm;base64,AA==";
      video.load();
    };
    video.preload = "auto";
    video.load();
  }

  get("share").onclick = async () => {
    const current = playing;
    const second = Math.min(
      Number(current.card.dataset.duration) - 1,
      Math.floor(current.video.currentTime),
    );
    const hash = `#watch-${current.card.dataset.film}-${second}`;
    const address = new URL(location.href);
    address.search = "";
    address.hash = hash;
    const file = location.protocol === "file:";
    const link = file ? `theatre.html${hash}` : address.href;
    const field = get("address").querySelector("input");
    field.value = link;
    try {
      await navigator.clipboard.writeText(link);
      if (playing === current && field.value === link)
        feedback(`${file ? "Relative link" : "Moment"} copied · ${clock(second)}`);
    } catch {
      if (playing !== current || field.value !== link) return;
      get("address").hidden = false;
      field.select();
      feedback("Select and copy the moment link.");
    }
  };

  function open(card, at, opener) {
    if (dialog.open || session) return;
    if (!card || !Number.isInteger(at) || at < 0 || at >= Number(card.dataset.duration)) {
      shelf.message("This moment is unavailable. Choose a film or another chapter.");
      return;
    }
    const { cards, label } = shelf.selection(opener);
    const index = cards.indexOf(card);
    if (index < 0) return;
    session = { cards, first: index, last: index, opener };
    get("filter").textContent = label;
    get("status").textContent = "";
    get("delay").checked = false;
    for (const id of ["earlier", "later"]) {
      get(id).textContent = `Load ${id} film`;
      get(id).removeAttribute("aria-busy");
    }
    insert(card, 1);
    dialog.showModal();
    dialog.scrollTop = 0;
    get("close").focus();
    mount(card, at, !!opener);
  }
  dialog.addEventListener("close", () => {
    const { opener } = session;
    stop();
    session = null;
    queue.replaceChildren();
    dialog.classList.remove("jsy-dialog--full");
    get("size").setAttribute("aria-pressed", "false");
    dialog.querySelector("details").open = false;
    (opener ?? document.getElementById("film-results")).focus();
  });
  for (const link of document.querySelectorAll("a[data-watch]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey || event.button) return;
      event.preventDefault();
      open(shelf.byId(link.dataset.watch), Number(link.dataset.at || 0), link);
    });
  }
  function followMoment() {
    const match = /^#watch-([a-z-]+)-(\d+)$/.exec(location.hash);
    if (match) open(shelf.byId(match[1]), Number(match[2]), null);
  }
  window.addEventListener("hashchange", followMoment);
  window.addEventListener("pagehide", () => playing?.video.pause());
  followMoment();
})();
