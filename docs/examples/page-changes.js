// Three pages inside one document, as in an application with a router. No server is asked: a timer
// plays the wait. Without this file the links open ordinary pages.
(() => {
  const root = document.querySelector("[data-page-changes]");
  const line = root.querySelector(".jsy-page-progress");
  const status = root.querySelector("output");
  const answer = root.querySelector("select");
  const list = root.querySelector("[data-list]");
  const failed = root.querySelector("[data-failed]");
  const page = root.querySelector("[data-page]");
  const links = Array.from(list.querySelectorAll("h4 a"));
  const siteTitle = document.title;
  let waiting;
  let place = 0;

  function show(link, focus) {
    page.hidden = !link;
    list.hidden = Boolean(link);
    document.title = link ? `${link.textContent} · Field notes` : siteTitle;
    if (!link) return;
    page.querySelector("h3").textContent = link.textContent;
    page.querySelector("p").textContent = link.closest("article").querySelector("p").textContent;
    // The new title takes the focus. A screen reader reads it, and Tab goes on from there.
    if (focus) page.querySelector("h3").focus();
  }
  function open(link) {
    clearTimeout(waiting);
    failed.hidden = true;
    // The style keeps the line away for a moment, so a quick answer never shows it.
    line.hidden = false;
    status.textContent = `Loading ${link.textContent}`;
    waiting = setTimeout(
      () => {
        line.hidden = true;
        if (answer.value === "fail") {
          status.textContent = "The page did not load";
          failed.hidden = false;
          failed.querySelector("button").onclick = () => {
            link.focus();
            open(link);
          };
          return;
        }
        status.textContent = "";
        place = scrollY;
        history.pushState({ ...history.state, note: links.indexOf(link) }, "");
        show(link, true);
      },
      answer.value === "fail" ? 1200 : Number(answer.value),
    );
  }
  for (const link of links) {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(link);
    });
  }
  page.querySelector("[data-back]").addEventListener("click", () => history.back());
  addEventListener("popstate", ({ state }) => {
    clearTimeout(waiting);
    line.hidden = true;
    const from = links.find((link) => link.textContent === page.querySelector("h3").textContent);
    const back = !page.hidden;
    show(links[state?.note], true);
    // Back means back: the same link, at the same height as before.
    if (back && !page.checkVisibility() && from) {
      from.focus({ preventScroll: true });
      scrollTo({ top: place, behavior: "instant" });
    }
  });
  show(links[history.state?.note]);
  answer.closest("label").hidden = false;
})();
