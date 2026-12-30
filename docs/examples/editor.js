// The tools write characters into the field, nothing else. Saving is simulated and no server is asked.
(() => {
  // A small Markdown for the preview. It builds elements, so text never becomes HTML.
  const element = (name, words = "", className = "") => {
    const made = document.createElement(name);
    if (className) made.className = className;
    inline(made, words);
    return made;
  };
  // Where a link or a picture may lead. An address on this site begins with a point, a stroke or #. Any other has to
  // name its kind, and the browser reads it, so that none in disguise gets through.
  const kinds = ["http:", "https:", "mailto:"];
  function goal(address) {
    const site = /^(?:\.{0,2}\/|#)/.test(address) ? document.baseURI : undefined;
    if (!URL.canParse(address, site)) return "";
    const url = new URL(address, site);
    return site || kinds.includes(url.protocol) ? url.href : "";
  }
  function inline(target, words) {
    const pattern =
      /`([^`]+)`|(!?)\[([^\]]*)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|(?<!\w)[_*](\S.*?)[_*](?!\w)/g;
    let end = 0;
    for (const match of words.matchAll(pattern)) {
      const [all, code, picture, label, address, bold, italic] = match;
      const leads = address && goal(address);
      target.append(words.slice(end, match.index));
      end = match.index + all.length;
      if (code) {
        const made = document.createElement("code");
        made.textContent = code;
        target.append(made);
      } else if (address && !leads) target.append(all);
      else if (picture) {
        const made = new Image();
        made.src = leads;
        made.alt = label;
        target.append(made);
      } else if (address) {
        const made = element("a", label);
        made.href = leads;
        target.append(made);
      } else target.append(bold ? element("strong", bold) : element("em", italic));
    }
    target.append(words.slice(end));
  }
  function render(source) {
    const page = document.createElement("div");
    page.className = "jsy-prose";
    // Everything between two lines of ``` stays as it is.
    const blocks = source
      .split(/^(```[^\n]*\n[\s\S]*?\n```)$/m)
      .flatMap((part, i) => (i % 2 ? [part] : part.split(/\n{2,}/)));
    for (const block of blocks) {
      if (block.startsWith("```")) {
        const made = document.createElement("pre");
        made.textContent = block.replace(/^```.*\n|\n```$/g, "");
        page.append(made);
        continue;
      }
      const lines = block.split("\n").filter((line) => line.trim());
      if (!lines.length) continue;
      const heading = lines[0].match(/^(#{1,3}) (.*)/);
      if (heading) {
        const look = ["jsy-text-title", "jsy-text-heading", ""][heading[1].length - 1];
        page.append(element("h4", heading[2], look));
        lines.shift();
        if (!lines.length) continue;
      }
      if (/^([-*+]|\d+\.) /.test(lines[0])) {
        const list = document.createElement(/^\d/.test(lines[0]) ? "ol" : "ul");
        for (const line of lines) list.append(element("li", line.replace(/^([-*+]|\d+\.) /, "")));
        page.append(list);
      } else if (lines[0].startsWith(">"))
        page.append(element("blockquote", lines.map((line) => line.replace(/^> ?/, "")).join(" ")));
      else page.append(element("p", lines.join(" ")));
    }
    return page;
  }

  for (const root of document.querySelectorAll("[data-editor]")) {
    const find = (selector) => root.querySelector(selector);
    const text = find("textarea.jsy-editor__text");
    const view = find(".jsy-editor__preview");
    const bar = find('[role="toolbar"]');
    const tools = [...bar.querySelectorAll("button")];
    const state = find("[data-state]");
    const status = find("output");
    const offline = root.parentElement.querySelector("[data-offline]");
    let saving;
    let outside = [];

    // The browser's own command keeps Undo working. The second way is for browsers without it.
    function put(start, end, words, from = start + words.length, to = from) {
      text.focus();
      text.setSelectionRange(start, end);
      const done = words
        ? document.execCommand("insertText", false, words)
        : document.execCommand("delete");
      if (!done) {
        text.setRangeText(words, start, end);
        text.dispatchEvent(new Event("input", { bubbles: true }));
      }
      text.setSelectionRange(from, to);
    }
    function wrap(mark) {
      const { selectionStart: start, selectionEnd: end, value } = text;
      const size = mark.length;
      const words = value.slice(start, end);
      if (value.slice(start - size, start) === mark && value.slice(end, end + size) === mark)
        put(start - size, end + size, words, start - size, end - size);
      else put(start, end, mark + words + mark, start + size, end + size);
    }
    // Put a sign before every chosen line, or take it away when all of them have it.
    function lines(sign, known) {
      const { selectionStart, selectionEnd, value } = text;
      const start = value.lastIndexOf("\n", selectionStart - 1) + 1;
      const stop = value.indexOf("\n", selectionEnd);
      const end = stop < 0 ? value.length : stop;
      const all = value.slice(start, end).split("\n");
      const on = all.every((line) => known.test(line));
      const words = all
        .map((line, i) => (on ? "" : sign(i)) + line.replace(/^(#{1,3}|[-*+]|\d+\.|>) /, ""))
        .join("\n");
      if (all.length > 1) put(start, end, words, start, start + words.length);
      else put(start, end, words);
    }
    function ask(kind) {
      const dialog = find(`[data-ask="${kind}"]`);
      const { words, address } = dialog.querySelector("form").elements;
      const { selectionStart: start, selectionEnd: end, value } = text;
      dialog.querySelector("form").reset();
      const describe = () => {
        words.value = address.selectedOptions[0].dataset.words;
      };
      if (kind === "picture") {
        address.onchange = describe;
        describe();
      } else words.value = value.slice(start, end);
      dialog.returnValue = "";
      dialog.onclose = () => {
        text.focus();
        if (dialog.returnValue !== "insert") return;
        const mark = kind === "picture" ? "!" : "";
        put(start, end, `${mark}[${words.value.trim()}](${address.value.trim()})`);
      };
      dialog.showModal();
      if (words.value) address.focus();
    }
    const actions = {
      bold: () => wrap("**"),
      italic: () => wrap("_"),
      code: () => wrap("`"),
      heading: () => lines(() => "## ", /^#{1,3} /),
      bullets: () => lines(() => "- ", /^[-*+] /),
      numbers: () => lines((i) => `${i + 1}. `, /^\d+\. /),
      quote: () => lines(() => "> ", /^> /),
      link: () => ask("link"),
      picture: () => ask("picture"),
    };
    function use(name) {
      if (!text.checkVisibility()) preview(false);
      actions[name]();
    }

    function preview(on) {
      root.dataset.jsyView = on ? "preview" : "write";
      find("[data-preview]").setAttribute("aria-pressed", String(on));
      if (on) view.replaceChildren(render(text.value));
    }
    // Fill the window without moving the field, so its text, its place and Undo stay. Only Firefox begins
    // a new Undo here, because a field that gets another kind of box loses its history there.
    function fill(on) {
      const place = text.scrollTop;
      if (on) {
        root.popover = "manual";
        root.showPopover();
        for (let part = root; part !== document.body; part = part.parentElement)
          outside.push(
            ...[...part.parentElement.children].filter((el) => el !== part && !el.inert),
          );
      } else {
        root.hidePopover();
        root.removeAttribute("popover");
      }
      for (const el of outside) el.inert = on;
      if (!on) outside = [];
      const button = find("[data-full]");
      const words = on ? "Leave the full window" : "Fill the window";
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute("aria-label", words);
      button.title = words;
      text.focus();
      text.scrollTop = place;
    }

    function tell(words, tone) {
      state.className = `jsy-status${tone ? ` jsy-status--${tone}` : ""}`;
      state.textContent = words;
    }
    function count() {
      const plain = text.value.replaceAll(/\]\([^)]*\)/g, "]");
      const words = plain.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
      const minutes = Math.max(1, Math.round(words / 200));
      find(".jsy-editor__count").textContent =
        `${words} ${words === 1 ? "word" : "words"} · ${minutes} ${minutes === 1 ? "minute" : "minutes"} to read`;
    }
    function save(asked) {
      clearTimeout(saving);
      tell("Saving", "running");
      saving = setTimeout(() => {
        const failed = offline?.querySelector("input").checked ?? false;
        if (failed) tell("Not saved. Your text is still here", "negative");
        else tell("Saved", "positive");
        find('[type="submit"][form]').textContent = failed ? "Try again" : "Save";
        // Say it when somebody asked for it and when it went wrong.
        status.textContent = failed ? "Not saved" : asked ? "Saved" : "";
      }, 700);
    }

    text.addEventListener("input", () => {
      clearTimeout(saving);
      tell("Changed, not saved yet");
      count();
      if (root.dataset.jsyView === "preview") view.replaceChildren(render(text.value));
      saving = setTimeout(() => save(), 1500);
    });
    text.addEventListener("scroll", () => {
      const room = text.scrollHeight - text.clientHeight;
      if (room > 0)
        view.scrollTop = (text.scrollTop / room) * (view.scrollHeight - view.clientHeight);
    });
    text.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
      const { selectionStart: start, selectionEnd: end, value } = text;
      const from = value.lastIndexOf("\n", start - 1) + 1;
      const item = value.slice(from, start).match(/^(\s*)([-*+]|\d+\.|>) (.*)$/);
      if (!item || start !== end) return;
      event.preventDefault();
      const [, space, sign, words] = item;
      if (!words.trim()) put(from, start, "");
      else {
        const next = Number.parseInt(sign, 10) ? `${Number.parseInt(sign, 10) + 1}.` : sign;
        put(start, end, `\n${space}${next} `);
      }
    });
    text.addEventListener("paste", (event) => {
      const address = event.clipboardData.getData("text/plain").trim();
      const { selectionStart: start, selectionEnd: end, value } = text;
      if (start === end || !/^https?:\/\/\S+$/.test(address)) return;
      event.preventDefault();
      put(start, end, `[${value.slice(start, end)}](${address})`);
    });
    root.addEventListener("keydown", (event) => {
      if (event.target.closest("dialog")) return;
      if (event.key === "Escape" && root.matches("[popover]")) fill(false);
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.shiftKey ? event.code : event.key.toLowerCase();
      const name = { b: "bold", i: "italic", k: "link", Digit7: "numbers", Digit8: "bullets" }[key];
      if (!name && key !== "s") return;
      event.preventDefault();
      if (name) use(name);
      else save(true);
    });

    bar.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (button?.dataset.tool) use(button.dataset.tool);
      else if (button?.matches("[data-preview]")) preview(root.dataset.jsyView !== "preview");
      else if (button?.matches("[data-full]")) fill(!root.matches("[popover]"));
    });
    // The tools are one stop for the Tab key.
    const enter = (button) => {
      for (const other of tools) other.tabIndex = other === button ? 0 : -1;
    };
    bar.addEventListener("focusin", (event) => enter(event.target));
    bar.addEventListener("keydown", (event) => {
      const forward = getComputedStyle(bar).direction === "rtl" ? -1 : 1;
      const step = { ArrowRight: forward, ArrowLeft: -forward }[event.key];
      const at = tools.indexOf(event.target);
      const next = step ? at + step : { Home: 0, End: tools.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tools.at(next % tools.length).focus();
    });
    for (const cancel of root.querySelectorAll("[data-cancel]"))
      cancel.addEventListener("click", () => cancel.closest("dialog").close());
    text.form.addEventListener("submit", (event) => {
      event.preventDefault();
      save(true);
    });
    offline?.addEventListener("change", () => {
      if (!offline.querySelector("input").checked) save(true);
    });

    enter(tools[0]);
    bar.hidden = false;
    if (offline) offline.hidden = false;
    preview(false);
    count();
  }
})();
