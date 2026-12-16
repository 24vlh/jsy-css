(() => {
  const byId = (id) => document.getElementById(id);
  const dialog = byId("preferences");
  const offer = byId("offer");
  const edition = byId("edition");
  const topic = byId("topic");
  const proposal = byId("proposal");
  const apply = byId("apply-edition");
  const status = byId("edition-status");
  const fail = byId("fail-once");
  let confirmed;
  let pending;
  function reset() {
    pending = null;
    proposal.hidden = true;
    apply.textContent = "Apply to sample";
    status.textContent = confirmed ? `Current sample · ${confirmed.label}` : "";
  }
  offer.hidden = !dialog.showModal;
  offer.addEventListener("click", () => {
    edition.value = confirmed?.edition ?? "letter";
    topic.selectedIndex = confirmed?.topic ?? 0;
    fail.checked = false;
    reset();
    dialog.showModal();
  });
  edition.addEventListener("change", reset);
  topic.addEventListener("change", reset);
  byId("preview-edition").addEventListener("click", () => {
    reset();
    const label = `${edition.selectedOptions[0].textContent} · ${topic.value}`;
    pending = { label, edition: edition.value, topic: topic.selectedIndex };
    const sample =
      topic.selectedIndex === 0
        ? "Look for the fishing boat among the red roofs."
        : "Follow both crests from morning to evening.";
    proposal.querySelector("p").textContent = `${label}. ${sample}`;
    proposal.hidden = false;
  });
  // Only a matching reply from the fictional host can confirm this preview.
  dialog.addEventListener("close", reset);
  apply.addEventListener("click", async () => {
    if (!pending || apply.disabled) return;
    const request = pending;
    const rejected = fail.checked;
    fail.checked = false;
    apply.disabled = true;
    status.textContent = "Waiting for the sample…";
    const reply = await new Promise((resolve) =>
      setTimeout(() => resolve(rejected ? null : request), 250),
    );
    apply.disabled = false;
    if (pending !== request || !dialog.open) return;
    if (!reply) {
      status.textContent = "Sample unchanged. Try again.";
      apply.textContent = "Retry";
      return;
    }
    confirmed = reply;
    reset();
    status.textContent = `Sample updated · ${reply.label}. No subscription or payment.`;
    byId("preview-edition").focus();
  });

  const note = byId("note");
  const lookup = byId("lookup-failure");
  const draft = byId("draft");
  const text = draft.querySelector("textarea");
  const message = byId("note-status");
  byId("feedback").hidden = false;
  function invalidate() {
    draft.hidden = true;
    text.value = "";
    message.textContent = "Nothing is sent.";
  }
  note.addEventListener("input", invalidate);
  lookup.addEventListener("change", invalidate);
  byId("preview-note").addEventListener("click", () => {
    if (!note.value.trim()) {
      message.textContent = "Write a note first.";
      note.focus();
      return;
    }
    const source = lookup.checked ? "Reference unavailable" : "South quay · Sheet 7";
    text.value = `${source}\n${note.value.trim()}`;
    draft.hidden = false;
    message.textContent = "Draft only. Nothing is sent.";
  });
  byId("copy-note").addEventListener("click", async () => {
    const value = text.value;
    try {
      await navigator.clipboard.writeText(value);
      if (text.value === value) message.textContent = "Draft copied. Nothing is sent.";
    } catch {
      if (text.value !== value) return;
      text.focus();
      text.select();
      message.textContent = "Draft selected. Use your device’s Copy command.";
    }
  });
})();
