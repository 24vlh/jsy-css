(() => {
  const byId = (id) => document.getElementById(id);
  const links = [...document.querySelectorAll(".jsy-contents nav a")];
  const filter = byId("find-passage");
  const contents = filter.closest("details");
  const places = byId("places");
  const dialog = byId("clip");
  const scope = byId("scope");
  const sharing = byId("share-story");
  const group = sharing.querySelector("[data-share]");
  const address = group.querySelector("input");
  const article = address.value;
  const filmOption = scope.querySelector('[value="film"]');
  const momentOption = scope.querySelector('[value="moment"]');
  let passage = links[0];
  let selectedFilm;
  let selectedMoment;

  function previewLink() {
    const targets = {
      article: ["The higher tide", article],
      passage: [`The higher tide · ${passage.textContent}`, article + passage.hash],
      programme: ["Coastal films · Full programme", "https://example.org/films"],
      film: selectedFilm,
      moment: selectedMoment,
    };
    const [title, url] = targets[scope.value];
    group.dataset.share = title;
    byId("link-title").textContent = title;
    address.value = url;
    group.querySelector("[role=status]").textContent = "";
  }
  scope.addEventListener("change", previewLink);
  sharing.hidden = false;
  previewLink();

  function filterHeadings() {
    const term = filter.value.trim().toLowerCase();
    let matches = 0;
    for (const link of links) {
      link.parentElement.hidden = !link.textContent.toLowerCase().includes(term);
      if (!link.parentElement.hidden) matches++;
    }
    filter.nextElementSibling.textContent = term ? `${matches} of ${links.length} headings` : "";
  }
  filter.parentElement.hidden = false;
  filter.addEventListener("input", filterHeadings);
  function selectPassage() {
    const selected = links.find((link) => link.hash === location.hash);
    if (!selected) return;
    passage = selected;
    previewLink();
  }
  selectPassage();
  window.addEventListener("hashchange", selectPassage);

  // The lists, catalogue conditions and copy destination exist only for this visit.
  const saved = new Map();
  const markers = new Map();
  const recent = new Map();
  const club = new Map();
  const availability = byId("availability");
  const remember = byId("remember");
  const plan = byId("copy-plan");
  const report = byId("places-status");
  let proposed;
  function reason(item) {
    if (availability.value === "offline") return "Offline · availability unknown";
    if (!item.station && availability.value === "missing") return "Passage removed";
    if (item.station && availability.value === "revised") return "Film revised · check timing";
    return "";
  }
  function showList(panel, items, empty) {
    const buttons = new Map(
      [...panel.querySelectorAll("[data-place]")].map((node) => [node.dataset.place, node]),
    );
    panel.replaceChildren();
    if (!items.size) panel.textContent = empty;
    for (const [key, item] of items) {
      const problem = reason(item);
      const entry = problem
        ? document.createElement("span")
        : (buttons.get(key) ?? document.createElement(item.station ? "button" : "a"));
      entry.textContent = problem ? `${item.label} · ${problem}` : item.label;
      if (!problem && item.station) {
        entry.type = "button";
        entry.className = "jsy-button";
        entry.dataset.place = key;
        entry.onclick = () => openClip(item.station, item.at, entry);
      } else if (!problem) {
        entry.className = "jsy-link";
        entry.href = item.key;
      }
      panel.append(entry);
      if (items === saved) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "jsy-button jsy-button--quiet";
        remove.textContent = "Remove bookmark";
        remove.setAttribute("aria-label", `Remove bookmark · ${item.label}`);
        remove.addEventListener("click", () => {
          saved.delete(key);
          refreshPlaces();
          places.querySelector("summary").focus();
        });
        entry.after(remove);
      }
    }
  }
  function refreshHistory() {
    showList(
      byId("recent"),
      recent,
      remember.checked ? "No playback recorded." : "History is off.",
    );
    byId("forget").disabled = !recent.size;
  }
  function refreshPlaces() {
    for (const [link, save] of markers) {
      save.textContent = saved.has(link.hash) ? "Saved · Remove" : "Save passage";
      save.setAttribute("aria-label", `${save.textContent} · ${link.textContent}`);
    }
    showList(byId("bookmarks"), saved, "No bookmarks yet.");
    refreshHistory();
    byId("review-copy").disabled = !saved.size;
    byId("club-list").textContent = `Field club · ${club.size} bookmarks`;
    report.textContent = "";
    if (proposed) {
      report.textContent = "The list changed. Preview again.";
      proposed = null;
      plan.hidden = true;
    }
  }
  function bookmark(item) {
    const added = !saved.delete(item.key);
    if (added) saved.set(item.key, item);
    refreshPlaces();
    return added;
  }
  for (const link of links) {
    const heading = byId(link.hash.slice(1));
    const actions = document.createElement("div");
    actions.className = "jsy-document__markers jsy-cluster";
    const save = document.createElement("button");
    save.type = "button";
    save.className = "jsy-button jsy-button--quiet";
    markers.set(link, save);
    save.addEventListener("click", () => {
      bookmark({ key: link.hash, label: link.textContent });
    });
    const back = document.createElement("a");
    back.className = "jsy-link jsy-link--action";
    back.href = "#passages";
    back.textContent = "In this story ↑";
    back.addEventListener("click", (event) => {
      event.preventDefault();
      contents.open = true;
      const target = link.parentElement.hidden ? filter : link;
      target.focus();
      target.scrollIntoView({ block: "center" });
    });
    actions.append(save, back);
    heading.parentElement.append(actions);
  }
  places.hidden = false;
  availability.addEventListener("change", refreshPlaces);
  remember.addEventListener("change", refreshHistory);
  byId("forget").addEventListener("click", () => {
    recent.clear();
    refreshHistory();
    report.textContent = "History cleared. Bookmarks kept.";
  });
  byId("review-copy").addEventListener("click", () => {
    proposed = [...saved.values()].filter((item) => !club.has(item.key));
    plan.hidden = false;
    plan.querySelector("span").textContent =
      `${proposed.length} new · ${saved.size - proposed.length} already there. ${proposed.map((item) => item.label).join(", ")}`;
    byId("confirm-copy").disabled = !proposed.length;
    report.textContent = "";
  });
  function closePlan(message) {
    proposed = null;
    plan.hidden = true;
    report.textContent = message;
    byId("review-copy").focus();
  }
  byId("cancel-copy").addEventListener("click", () => closePlan("Copy cancelled."));
  byId("confirm-copy").addEventListener("click", () => {
    if (!proposed) return;
    for (const item of proposed) club.set(item.key, item);
    const count = proposed.length;
    refreshPlaces();
    closePlan(`Copied ${count} to the sample list.`);
  });
  refreshPlaces();

  // A requested seek does not establish a playback position. Wait for the media clock.
  const screen = byId("screen");
  const saveTime = byId("save-time");
  const linkTime = byId("link-time");
  const clock = byId("clock");
  let opener;
  let observed;
  function clearMoment() {
    observed = null;
    saveTime.disabled = true;
    linkTime.disabled = true;
    saveTime.textContent = "Save moment";
  }
  function updateSave() {
    saveTime.textContent = saved.has(observed.key) ? "Saved · Remove" : "Save moment";
  }
  function openClip(station, at, trigger) {
    const template = [...document.querySelectorAll("template[data-station]")].find(
      (node) => node.dataset.station === station,
    );
    screen.querySelector("video")?.pause();
    screen.replaceChildren(template.content.cloneNode(true));
    const video = screen.querySelector("video");
    clearMoment();
    if (selectedFilm) {
      selectedMoment = null;
      selectedFilm = null;
      filmOption.disabled = true;
      momentOption.disabled = true;
      filmOption.textContent = "Choose a film in the player";
      momentOption.textContent = "Choose a moment in the player";
      if (["film", "moment"].includes(scope.value)) scope.value = "article";
      previewLink();
    }
    clock.textContent = "Loading the clip…";
    if (!dialog.open) {
      opener = trigger;
      dialog.showModal();
    }
    dialog.scrollTop = 0;
    const active = () => dialog.open && screen.contains(video);
    video.addEventListener("error", () => {
      if (!active()) return;
      clearMoment();
      clock.textContent = "Clip unavailable. Read the transcript above.";
    });
    video.addEventListener(
      "loadedmetadata",
      () => {
        if (!active()) return;
        if (at >= video.duration) {
          clock.textContent = "This moment is unavailable.";
          return;
        }
        video.currentTime = at;
        video.addEventListener("seeking", clearMoment);
        function observe() {
          if (!active() || video.error || video.seeking || video.readyState < 2) return;
          const second = Math.floor(video.currentTime);
          if (!Number.isFinite(second) || second >= video.duration || video.ended) {
            clearMoment();
            return;
          }
          const label = `${station} · 0:${String(second).padStart(2, "0")}`;
          observed = { key: `${video.id}-${second}`, label, station, at: second };
          saveTime.disabled = false;
          linkTime.disabled = false;
          updateSave();
          if (remember.checked && recent.get(station)?.key !== observed.key) {
            recent.set(station, observed);
            refreshHistory();
          }
        }
        video.addEventListener("seeked", observe);
        video.addEventListener("timeupdate", observe);
        clock.textContent = "";
        video.play().catch(() => {
          if (active() && !video.error) clock.textContent = "Press Play to start.";
        });
      },
      { once: true },
    );
  }
  saveTime.addEventListener("click", () => {
    if (!observed) return;
    const added = bookmark(observed);
    clock.textContent = `${added ? "Saved" : "Removed"} · ${observed.label}`;
    updateSave();
  });
  linkTime.addEventListener("click", () => {
    if (!observed) return;
    filmOption.disabled = false;
    filmOption.textContent = "Full film";
    momentOption.disabled = false;
    momentOption.textContent = "Selected moment";
    const url = `https://example.org/films/${screen.querySelector("video").id.slice(5)}`;
    selectedFilm = [screen.querySelector(".jsy-video__title").textContent, url];
    selectedMoment = [observed.label, `${url}?t=${observed.at}`];
    scope.value = "moment";
    previewLink();
    sharing.open = true;
    clock.textContent = `${observed.label} ready under Share a link.`;
  });
  for (const trigger of document.querySelectorAll("[data-clip]")) {
    trigger.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog.showModal)
        return;
      event.preventDefault();
      openClip(trigger.dataset.clip, Number(trigger.dataset.at), trigger);
    });
  }
  dialog.addEventListener("close", () => {
    screen.querySelector("video")?.pause();
    screen.replaceChildren();
    clearMoment();
    const target = opener.isConnected ? opener : places.querySelector("summary");
    target.focus({ preventScroll: true });
  });
})();
