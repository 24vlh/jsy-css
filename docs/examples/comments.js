// The preview plays the part of a server. Drafts stay in this browser, nothing is sent.
(() => {
  const store = {
    read(key) {
      try {
        return localStorage.getItem(key) ?? "";
      } catch {
        return "";
      }
    },
    write(key, text) {
      try {
        if (text) localStorage.setItem(key, text);
        else localStorage.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },
  };

  for (const root of document.querySelectorAll("[data-comments]")) {
    const find = (selector) => root.querySelector(selector);
    const list = find(".jsy-comments__list");
    const menu = find("[role=menu]");
    const report = find("dialog");
    const status = find("output");
    const rest = find("[data-rest]");
    const order = find("[data-order]");
    const preview = root.parentElement.querySelector("[data-demo]");
    const step = 4;
    const actionsOf = (comment) => comment.querySelector(".jsy-comment__actions");
    let shown = step;
    let next = 100;
    let chosen;

    function say(text) {
      status.textContent = "";
      requestAnimationFrame(() => {
        status.textContent = text;
      });
    }

    // Count, keep a draft and send. The same rules serve a comment, a reply and an edit.
    function compose(form, { key, text = "", send }) {
      const field = form.elements.comment;
      const count = form.querySelector("[data-count]");
      const failed = form.querySelector("[data-failed]");
      const button = form.querySelector(".jsy-composer__foot [type=submit]");
      const limit = Number(field.dataset.limit);
      let saving;
      let kept = "";
      function measure() {
        const used = field.value.length;
        const over = used > limit;
        const words = over ? `${used - limit} characters too many` : `${used} of ${limit}`;
        count.textContent = used ? `${words}${kept}` : "";
        if (over && !form.hasAttribute("data-jsy-over")) say(words);
        form.toggleAttribute("data-jsy-over", over);
        field.setAttribute("aria-invalid", String(over));
      }
      field.addEventListener("input", () => {
        failed.hidden = true;
        kept = "";
        measure();
        clearTimeout(saving);
        saving = setTimeout(() => {
          if (store.write(key, field.value) && field.value) kept = " · Draft saved";
          measure();
        }, 500);
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (button.ariaBusy === "true") return;
        if (!field.value.trim() || field.value.length > limit) {
          field.focus();
          return;
        }
        button.ariaBusy = "true";
        field.readOnly = true;
        failed.hidden = true;
        say("Sending");
        setTimeout(() => {
          button.removeAttribute("aria-busy");
          field.readOnly = false;
          const answer = preview?.querySelector("select").value ?? "published";
          clearTimeout(saving);
          if (answer === "failed") {
            store.write(key, field.value);
            failed.hidden = false;
            say("Your comment was not sent. Your words are kept.");
            // The words and the button are still there, so the next press tries again.
            button.focus();
            return;
          }
          store.write(key, "");
          send(field.value.trim(), answer);
          field.value = "";
          kept = "";
          measure();
        }, 900);
      });
      const draft = store.read(key);
      field.value = draft || text;
      kept = draft ? " · Your draft" : "";
      measure();
    }

    function create(text, answer, small) {
      const comment = find("template[data-new]").content.cloneNode(true).firstElementChild;
      const id = `comment-${next++}`;
      comment.id = id;
      const name = comment.querySelector(".jsy-comment__name");
      name.id = `${id}-by`;
      comment.setAttribute("aria-labelledby", name.id);
      comment.querySelector(".jsy-comment__time").hash = id;
      comment.querySelector("time").dateTime = new Date().toISOString();
      comment.querySelector(".jsy-comment__text").textContent = text;
      comment.querySelector("[data-waiting]").hidden = answer !== "waiting";
      actionsOf(comment).hidden = answer === "waiting";
      comment.querySelector(".jsy-avatar").classList.toggle("jsy-avatar--small", small);
      say(answer === "waiting" ? "Your comment waits for approval." : "Your comment is published.");
      return comment;
    }

    // A composer for a reply or an edit, opened at its place. Cancel gives the focus back.
    function open(place, options, back) {
      const form = find("template[data-composer]").content.cloneNode(true).firstElementChild;
      const field = form.elements.comment;
      field.setAttribute("aria-label", options.label);
      form.querySelector(".jsy-composer__foot [type=submit]").textContent = options.button;
      const close = () => {
        form.remove();
        options.closed?.();
        back.focus();
      };
      compose(form, {
        ...options,
        send(text, answer) {
          close();
          options.send(text, answer);
        },
      });
      form.querySelector("[data-cancel]").addEventListener("click", () => {
        store.write(options.key, "");
        close();
      });
      form.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || event.isComposing) return;
        event.preventDefault();
        close();
      });
      place(form);
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    }

    function thread(item) {
      let details = item.querySelector(".jsy-comment__thread");
      if (!details) {
        details = document.createElement("details");
        details.className = "jsy-comment__thread jsy-disclosure jsy-disclosure--quiet";
        details.innerHTML = '<summary></summary><ol class="jsy-comment__replies"></ol>';
        item.append(details);
      }
      details.open = true;
      return details;
    }

    function reply(comment, button) {
      const item = comment.closest(".jsy-comments__list > li");
      if (item.querySelector(".jsy-composer")) {
        item.querySelector("textarea").focus();
        return;
      }
      const name = comment.querySelector(".jsy-comment__name").textContent;
      open(
        (form) => comment.append(form),
        {
          key: `jsy-draft-${comment.id}`,
          label: `Reply to ${name}`,
          button: "Reply",
          send(text, answer) {
            const details = thread(item);
            const line = document.createElement("li");
            line.append(create(text, answer, true));
            const replies = details.querySelector("ol");
            replies.append(line);
            const number = replies.children.length;
            details.querySelector("summary").textContent =
              number === 1 ? "1 reply" : `${number} replies`;
            total();
          },
        },
        button,
      );
    }

    function edit(comment) {
      const text = comment.querySelector(".jsy-comment__text");
      if (text.hidden) return;
      text.hidden = true;
      open(
        (form) => text.after(form),
        {
          key: `jsy-edit-${comment.id}`,
          text: text.textContent,
          label: "Edit your comment",
          button: "Save",
          closed() {
            text.hidden = false;
          },
          send(words) {
            text.textContent = words;
            comment.querySelector("[data-edited]").hidden = false;
            say("Your comment is changed.");
          },
        },
        comment.querySelector(".jsy-comment__more"),
      );
    }

    // One quiet line stands in for the comment and can bring it back.
    function replace(comment, words, back) {
      const parts = [...comment.children].filter((part) => !part.hidden);
      for (const part of parts) part.hidden = true;
      const line = document.createElement("p");
      line.className = "jsy-comment__head";
      line.textContent = words;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "jsy-button jsy-button--quiet";
      button.textContent = back;
      line.append(button);
      comment.append(line);
      button.focus();
      button.addEventListener("click", () => {
        line.remove();
        for (const part of parts) part.hidden = false;
        comment.querySelector(".jsy-comment__more").focus();
        total();
      });
      say(words);
      total();
    }

    function total() {
      find("[data-total]").textContent = list.querySelectorAll(
        ".jsy-comment__text:not([hidden])",
      ).length;
      const items = [...list.children];
      items.forEach((item, index) => {
        item.hidden = index >= shown;
      });
      rest.hidden = shown >= items.length;
      find("[data-shown]").textContent =
        `${Math.min(shown, items.length)} of ${items.length} conversations`;
    }

    root.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      const comment = button?.closest(".jsy-comment");
      if (button?.matches("[data-helpful]")) {
        const on = button.getAttribute("aria-pressed") !== "true";
        const number = button.querySelector("span");
        button.setAttribute("aria-pressed", String(on));
        number.textContent = Number(number.textContent) + (on ? 1 : -1);
      } else if (button?.matches("[data-reply]")) reply(comment, button);
      else if (button?.matches("[data-long]")) {
        const text = comment.querySelector(".jsy-comment__text");
        const all = text.classList.toggle("jsy-clip");
        text.classList.toggle("jsy-clip--lines", all);
        button.setAttribute("aria-expanded", String(!all));
        button.textContent = all ? "Read all" : "Show less";
      }
    });

    // One menu serves every comment. It opens at the button that was pressed.
    menu.addEventListener("beforetoggle", (event) => {
      if (event.newState !== "open") return;
      const own = chosen.hasAttribute("data-own");
      for (const item of menu.children) {
        const use = { edit: own, delete: own, hide: !own, report: !own }[item.dataset.do] ?? true;
        item.hidden = !use;
      }
    });
    menu.addEventListener("toggle", (event) => {
      if (event.newState === "open") menu.querySelector("button").focus();
    });
    root.addEventListener(
      "click",
      (event) => {
        const more = event.target.closest(".jsy-comment__more");
        if (more) chosen = more.closest(".jsy-comment");
      },
      true,
    );
    menu.addEventListener("keydown", (event) => {
      const items = [...menu.children].filter((item) => !item.hidden);
      const at = items.indexOf(event.target);
      const to = {
        ArrowDown: at + 1,
        ArrowUp: at - 1 + items.length,
        Home: 0,
        End: items.length - 1,
      }[event.key];
      if (to !== undefined) items[to % items.length].focus();
      else if (event.key === "Tab") menu.hidePopover();
      else return;
      event.preventDefault();
    });
    menu.addEventListener("click", (event) => {
      const action = event.target.closest("[data-do]")?.dataset.do;
      if (!action) return;
      const comment = chosen;
      menu.hidePopover();
      if (action === "edit") edit(comment);
      else if (action === "hide") replace(comment, "You no longer see this comment.", "Show it");
      else if (action === "delete") replace(comment, "Your comment is deleted.", "Undo");
      else if (action === "report") {
        report.returnValue = "";
        report.showModal();
      } else {
        const link = comment.querySelector(".jsy-comment__time").href;
        navigator.clipboard?.writeText(link).then(
          () => say("The link is copied."),
          () => say("The browser did not allow it. Copy the link from the time instead."),
        );
      }
    });
    report.addEventListener("close", () => {
      if (report.returnValue !== "report") return;
      const line = document.createElement("p");
      line.className = "jsy-status jsy-status--positive";
      line.textContent = "Reported. The harbour team will look at it.";
      if (!chosen.querySelector(":scope > .jsy-status")) chosen.append(line);
      say(line.textContent);
    });

    compose(find(".jsy-composer"), {
      key: `jsy-draft-${root.dataset.comments}`,
      send(text, answer) {
        const item = document.createElement("li");
        item.dataset.time = Date.now();
        item.append(create(text, answer, false));
        list.prepend(item);
        shown += 1;
        total();
      },
    });

    for (const item of list.children)
      item.dataset.time = Date.parse(item.querySelector("time").dateTime);
    order.addEventListener("change", () => {
      const helpful = (item) =>
        Number(item.querySelector(".jsy-comment [data-helpful] span")?.textContent ?? 0);
      const rank = {
        newest: (item) => -item.dataset.time,
        oldest: (item) => Number(item.dataset.time),
        helpful: (item) => -helpful(item),
      }[order.querySelector("select").value];
      list.append(...[...list.children].sort((a, b) => rank(a) - rank(b)));
      total();
      say("The order has changed.");
    });
    rest.querySelector("button").addEventListener("click", () => {
      const first = list.children[shown];
      shown += step;
      total();
      const comment = first.querySelector(".jsy-comment");
      comment.tabIndex = -1;
      comment.focus();
      say(
        `${Math.min(shown, list.children.length)} of ${list.children.length} conversations shown`,
      );
    });
    // A long comment starts with its first lines.
    for (const text of list.querySelectorAll(".jsy-comment__text")) {
      if (text.textContent.length < 420) continue;
      text.classList.add("jsy-clip", "jsy-clip--lines");
      text.style.setProperty("--jsy-lines", "4");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "jsy-button jsy-button--quiet";
      button.dataset.long = "";
      button.setAttribute("aria-expanded", "false");
      button.textContent = "Read all";
      actionsOf(text.closest(".jsy-comment")).prepend(button);
    }
    for (const button of root.querySelectorAll(
      ".jsy-comment__more, [data-helpful], [data-reply], [data-order]",
    ))
      button.hidden = false;
    if (preview) preview.hidden = false;
    // Open the conversation that the address names, even if it stands further down.
    const named = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (list.contains(named)) {
      const item = named.closest(".jsy-comments__list > li");
      shown = Math.max(shown, [...list.children].indexOf(item) + 1);
    }
    total();
    if (list.contains(named)) named.scrollIntoView();
  }
})();
