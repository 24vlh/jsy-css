// biome-ignore lint/correctness/noUnusedVariables: Shared with the theatre in the offline example.
function filmShelf() {
  const get = (id) => document.getElementById(`film-${id}`);
  const form = get("search");
  const track = get("shelf");
  const query = get("query");
  const length = get("length");
  const cards = Array.from(track.children);
  const byId = (id) => cards.find((card) => card.dataset.film === id);
  const title = (card) => card.querySelector("[data-page]").textContent;
  let displayed = { cards, label: "Tide studies", text: "", limit: "0" };
  let pending;

  function message(text) {
    get("message").textContent = text;
    get("message").hidden = !text;
  }

  function cancel(failed = false) {
    pending = null;
    get("pending").hidden = true;
    query.value = displayed.text;
    length.value = displayed.limit;
    message(failed ? "Search unavailable. Previous results retained." : "");
    query.focus();
  }

  function show({ text, limit }) {
    const term = text.toLowerCase();
    const matches = [];
    for (const card of cards) {
      const excerpt = card.querySelector("[data-excerpt]");
      const chapters = Array.from(card.querySelectorAll("[data-at]"));
      const hits = term
        ? chapters.filter((link) => link.textContent.toLowerCase().includes(term))
        : [];
      const passage =
        term &&
        Array.from(
          card.querySelector("template").content.querySelectorAll(".jsy-video__cue span"),
        ).find((span) => span.textContent.toLowerCase().includes(term));
      const info = `${title(card)} ${card.querySelector("p").textContent}`;
      const match = info.toLowerCase().includes(term) || hits.length || passage;
      card.hidden = !match || (limit !== "0" && Number(card.dataset.duration) > Number(limit));
      if (!card.hidden) matches.push(card);
      excerpt.textContent = hits.length
        ? hits.map((link) => link.textContent).join(" · ")
        : (passage?.textContent ?? "");
      excerpt.hidden = !excerpt.textContent;
    }
    const label =
      [text && `“${text}”`, limit !== "0" && `Up to ${limit}s`].filter(Boolean).join(" · ") ||
      "Tide studies";
    displayed = { cards: matches, text, limit, label };
    get("results").textContent = label;
    track.hidden = !matches.length;
    track.scrollLeft = 0;
    pending = null;
    get("pending").hidden = true;
    message(
      matches.length
        ? text || limit !== "0"
          ? `${matches.length} of ${cards.length} films`
          : ""
        : "No matching films. Change the words or clear the duration.",
    );
  }

  form.hidden = get("practice").hidden = false;
  form.onsubmit = (event) => {
    event.preventDefault();
    pending = { text: query.value.trim(), limit: length.value };
    if (!get("hold").checked) return show(pending);
    get("hold").checked = false;
    get("pending").hidden = false;
    message(`Search pending. Showing ${displayed.label}. Finish or cancel the search below.`);
  };
  form.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.isComposing && pending) {
      event.preventDefault();
      cancel();
    }
  });
  get("clear").onclick = () => {
    query.value = "";
    length.value = "0";
    get("hold").checked = false;
    show({ text: "", limit: "0" });
    query.focus();
  };
  get("finish").onclick = () => {
    if (!pending) return;
    query.value = pending.text;
    length.value = pending.limit;
    show(pending);
    get("results").focus();
  };
  get("fail").onclick = () => cancel(true);
  get("cancel").onclick = () => cancel();

  // An illustration can fail independently of its recording.
  function artwork(card, missing) {
    const image = card.querySelector(".jsy-poster img");
    image.hidden = missing;
    card.querySelector("[data-art-error]").hidden = !missing;
    if (card === byId("south-quay")) get("missing").disabled = missing;
    if (!missing) image.src = image.getAttribute("src");
  }
  for (const card of cards) {
    const image = card.querySelector(".jsy-poster img");
    image.onerror = () => artwork(card, true);
    if (image.complete && !image.naturalWidth) artwork(card, true);
    card.querySelector("[data-art-retry]").onclick = () => {
      artwork(card, false);
      card.querySelector(".jsy-poster").focus();
    };
  }
  get("missing").onclick = () => {
    const card = byId("south-quay");
    if (card.hidden) {
      message("Clear the search to see South quay.");
      query.focus();
      return;
    }
    artwork(card, true);
    card.querySelector(".jsy-poster").focus();
  };
  return {
    byId,
    title,
    artwork,
    message,
    selection: (opener) =>
      opener?.closest("#film-shelf") ? displayed : { cards, label: "Tide studies" },
  };
}
