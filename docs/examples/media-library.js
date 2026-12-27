// Every tile is a link to its file. The script adds the selection, the keyboard and the details.
(() => {
  const link = (item) => item.querySelector("a");
  const box = (item) => item.querySelector("input");
  const name = (item) => item.querySelector(".jsy-tile__name").textContent.trim();

  // Tick one, a range or all, in one list or across several groups. The tiles are one stop for Tab.
  function selection(root, { one, many, moved = () => {} }) {
    const find = (selector) => root.querySelector(selector);
    const status = find("output");
    const items = () => [...root.querySelectorAll(".jsy-tile")];
    const chosen = () => items().filter((item) => box(item).checked);
    const amount = (count) => `${count} ${count === 1 ? one : many}`;
    let current;
    // A range starts at the last tile that was ticked by itself.
    let anchor;

    function stop(item, index) {
      link(item).tabIndex = index;
      box(item).tabIndex = index;
    }
    function enter(item) {
      if (current) stop(current, -1);
      current = item;
      if (item) stop(item, 0);
    }
    function count(say = true) {
      const some = chosen().length;
      find("[data-chosen]").hidden = some === 0;
      find("[data-count]").textContent = `${amount(some)} selected`;
      if (say) status.textContent = some ? `${amount(some)} selected` : "Nothing is selected";
    }
    function tick(item, on, range) {
      if (range) {
        const all = items();
        const ends = [all.indexOf(anchor), all.indexOf(item)].sort((a, b) => a - b);
        for (const other of all.slice(ends[0], ends[1] + 1)) box(other).checked = on;
      } else {
        box(item).checked = on;
        anchor = item;
      }
      count();
    }
    // The nearest tile in the next row. Rows of two groups may have different lengths.
    function beside(down) {
      const from = current.getBoundingClientRect();
      let best;
      let least = Number.POSITIVE_INFINITY;
      for (const item of items()) {
        const to = item.getBoundingClientRect();
        const away = down ? to.top - from.bottom : from.top - to.bottom;
        const distance = away * 1e4 + Math.abs(to.left - from.left);
        if (away < -1 || distance >= least) continue;
        best = item;
        least = distance;
      }
      return best;
    }
    function clear() {
      for (const item of chosen()) box(item).checked = false;
      count();
      link(current).focus();
    }

    // The frame keeps its place and says so when a picture does not arrive.
    const missing = (image) => {
      image.closest(".jsy-media").dataset.jsyState = "failed";
    };
    for (const image of root.querySelectorAll(".jsy-tile img"))
      if (image.complete && !image.naturalWidth) missing(image);
    root.addEventListener(
      "error",
      (event) => event.target.matches(".jsy-tile img") && missing(event.target),
      {
        capture: true,
      },
    );
    root.addEventListener("click", (event) => {
      if (event.target.closest("[data-clear]")) clear();
      const item = event.target.closest(".jsy-tile");
      if (!item) return;
      if (event.target.matches("input")) {
        enter(item);
        tick(item, event.target.checked, event.shiftKey);
      } else if (event.target.closest("a") && (event.ctrlKey || event.metaKey || event.shiftKey)) {
        event.preventDefault();
        enter(item);
        tick(item, event.shiftKey || !box(item).checked, event.shiftKey);
      }
    });
    // The arrow keys start from the tile that has the focus, however it got there.
    root.addEventListener("focusin", (event) => {
      const item = event.target.closest(".jsy-tile");
      if (item && item !== current) enter(item);
    });
    root.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !event.defaultPrevented && chosen().length) clear();
      if (!event.target.closest(".jsy-tile")) return;
      const all = items();
      const at = all.indexOf(current);
      const forward = getComputedStyle(root).direction === "rtl" ? -1 : 1;
      const moves = {
        ArrowRight: () => all[at + forward],
        ArrowLeft: () => all[at - forward],
        ArrowDown: () => beside(true),
        ArrowUp: () => beside(false),
        Home: () => all[0],
        End: () => all.at(-1),
      };
      if (Object.hasOwn(moves, event.key)) {
        event.preventDefault();
        const next = moves[event.key]();
        if (!next) return;
        enter(next);
        link(next).focus();
        if (event.shiftKey) tick(next, true, true);
        moved(next);
      } else if (event.key === " " && event.target.matches("a")) {
        event.preventDefault();
        tick(current, event.shiftKey || !box(current).checked, event.shiftKey);
      } else if (event.key === "a" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        for (const item of all) box(item).checked = true;
        count();
      }
    });

    // Call it again when tiles come or go.
    function render(item = items()[0]) {
      for (const other of items()) {
        other.querySelector("label").hidden = false;
        stop(other, -1);
      }
      enter(item);
      anchor = item;
      count(false);
    }
    render();
    return { items, chosen, amount, enter, render, current: () => current };
  }

  // Many pictures in groups, in three sizes.
  for (const root of document.querySelectorAll("[data-tiles]")) {
    selection(root, { one: "picture", many: "pictures" });
    const sizes = root.querySelector("[data-sizes]");
    sizes.addEventListener("change", (event) => {
      root.querySelector("[data-lists]").dataset.jsyTileSize = event.target.value;
    });
    sizes.hidden = false;
  }

  // One list with the details of a file beside it.
  for (const root of document.querySelectorAll("[data-library]")) {
    const find = (selector) => root.querySelector(selector);
    const list = find(".jsy-tiles");
    const details = find("[data-details]");
    const preview = find("[data-preview]");
    const status = find("output");
    const question = find("dialog");
    const original = [...list.children];
    let opened;

    const files = selection(root, {
      one: "file",
      many: "files",
      moved: (item) => opened && show(item),
    });

    function show(item) {
      if (opened) link(opened).removeAttribute("aria-current");
      opened = item;
      details.hidden = !item;
      preview.replaceChildren();
      if (!item) return;
      link(item).setAttribute("aria-current", "true");
      const small = item.querySelector("img");
      const address = link(item).href;
      const file = new URL(address).pathname.split("/").pop();
      const film = file.endsWith(".webm");
      const large = document.createElement(film ? "video" : "img");
      large.src = address;
      if (film) {
        large.controls = true;
        large.poster = small.src;
        large.preload = "none";
        large.setAttribute("aria-label", small.alt || name(item));
      } else large.alt = small.alt;
      preview.append(large);
      find("#media-title").textContent = name(item);
      find("[data-file]").textContent = file;
      for (const key of ["size", "pixels", "date"])
        details.querySelector(`dd[data-${key}]`).textContent = item.dataset[key];
      find("[data-download]").href = address;
      details.elements.description.value = small.alt;
    }
    function close() {
      const item = opened;
      show();
      (item?.isConnected ? link(item) : find("#library-title")).focus();
    }
    function render(item) {
      find("[data-empty]").hidden = list.children.length > 0;
      list.hidden = !list.children.length;
      files.render(item);
    }

    list.addEventListener("click", (event) => {
      if (event.defaultPrevented || !event.target.closest("a")) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const item = event.target.closest(".jsy-tile");
      files.enter(item);
      show(item);
      find("#media-title").focus({ preventScroll: true });
    });
    // Escape closes the details first. The next one clears the selection.
    root.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape" || question.open || !opened) return;
        event.preventDefault();
        close();
      },
      { capture: true },
    );
    root.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (button?.matches("[data-close]")) close();
      else if (button?.matches("[data-delete]")) {
        find("#media-delete-title").textContent = `Delete ${files.amount(files.chosen().length)}?`;
        question.returnValue = "";
        question.showModal();
      } else if (button?.matches("[data-restore]")) {
        list.replaceChildren(...original);
        render();
        link(original[0]).focus();
      }
    });
    question.addEventListener("close", () => {
      if (question.returnValue !== "delete") return;
      const all = files.items();
      const gone = files.chosen();
      const rest = all.filter((item) => !gone.includes(item));
      const next = rest.find((item) => all.indexOf(item) > all.indexOf(gone[0])) ?? rest.at(-1);
      if (gone.includes(opened)) show();
      for (const item of gone) {
        box(item).checked = false;
        item.remove();
      }
      render(next);
      status.textContent = `${files.amount(gone.length)} deleted`;
      (next ? link(next) : find("[data-restore]")).focus();
    });
    details.addEventListener("submit", (event) => {
      event.preventDefault();
      opened.querySelector("img").alt = details.elements.description.value.trim();
      status.textContent = "Description saved";
      close();
    });
    find("#library-keys").hidden = matchMedia("(hover: none)").matches;
  }
})();
