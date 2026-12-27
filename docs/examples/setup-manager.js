(() => {
  const root = document.getElementById("target").closest(".jsy");
  const find = (id) => root.querySelector(`#${id}`);
  const target = find("target");
  const next = find("advance");
  const alternative = find("simulate");
  const cancel = find("cancel-review");
  const initial = {
    harbour: { name: "Harbour · H14", state: "stopped" },
    workshop: { name: "Workshop · W28", state: "unknown" },
    outpost: { name: "Outpost · O36", state: "new" },
  };
  let workspaces = structuredClone(initial);
  // A review is temporary. Observed progress belongs to the individual target.
  let review = false;
  function show() {
    const item = workspaces[target.value];
    const { name, state } = item;
    const existing = ["stopped", "running", "verified"].includes(state);
    find("requested").textContent = name;
    find("observed").textContent = existing
      ? name
      : state === "mismatch"
        ? "Other workspace · X99"
        : state === "unknown"
          ? "Unknown after restart"
          : "No registration";
    find("running").textContent = existing
      ? state === "stopped"
        ? "Stopped"
        : "Running"
      : state === "unknown" || state === "mismatch"
        ? "Unknown"
        : "Absent";
    find("access").textContent = state === "verified" ? "Verified" : "Unchecked";
    function stage(step, title, description, label, action, otherLabel, otherAction) {
      for (const [index, li] of root.querySelectorAll(".jsy-steps li").entries()) {
        if (index + 1 === step) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      }
      find("setup-state").textContent = title;
      find("setup-detail").textContent = description;
      next.textContent = label;
      next.onclick = action;
      alternative.hidden = !otherLabel;
      alternative.textContent = otherLabel ?? "";
      alternative.onclick = otherAction ?? null;
      cancel.hidden = !review;
    }
    function observed(value) {
      item.state = value;
      review = false;
      show();
      next.focus();
    }
    function beginReview() {
      review = true;
      show();
    }
    switch (state) {
      case "new":
        stage(
          1,
          "Setup required",
          "Check the sample image and destination before preparing a registration. No project disks are required.",
          "Check prerequisites",
          () => observed("blocked"),
        );
        break;
      case "blocked":
        stage(
          1,
          "Image check failed",
          "The destination is available. Replace the damaged sample image and check it again before registration.",
          "Replace image and recheck",
          () => observed("ready"),
        );
        break;
      case "ready":
        if (!review)
          stage(
            1,
            "Prerequisites passed",
            "Image verified. Destination available. No changes pending.",
            "Review registration",
            beginReview,
          );
        else
          stage(
            2,
            "Registration pending",
            `Register only ${name}. Leave project disks unchanged. The example will restart before confirmation arrives.`,
            "Simulate registration and restart",
            () => observed("unknown"),
          );
        break;
      case "unknown":
        stage(
          1,
          "Confirmation missing",
          "Setup stopped after a restart. Check the registry again before repeating any work.",
          "Inspect registration",
          () => observed("stopped"),
          "Simulate identity conflict",
          () => observed("mismatch"),
        );
        break;
      case "mismatch":
        stage(
          1,
          "Target mismatch",
          `The observed workspace differs from ${name}. Stop here until the intended target is available.`,
          "Recheck intended target",
          () => observed("stopped"),
        );
        break;
      case "stopped":
        if (!review)
          stage(
            1,
            "Already registered",
            "Inspection leaves this workspace stopped. Review a start or check its existing registration.",
            "Review start",
            beginReview,
            "Check registration",
            () => {
              find("setup-detail").textContent =
                `${name} matches. The workspace remains stopped. No repair required.`;
            },
          );
        else
          stage(
            2,
            "Start pending",
            `Start only ${name}. Keep its registration, files and project disks unchanged.`,
            "Simulate start",
            () => observed("running"),
          );
        break;
      case "running":
        stage(
          3,
          "Start acknowledged",
          `Check that the running workspace is ${name} and the sample user can open it.`,
          "Verify access",
          () => observed("verified"),
        );
        break;
      case "verified":
        stage(
          4,
          "Access verified",
          `The sample user opened ${name}. The workspace is ready. Project disks are unchanged.`,
          "Inspect again",
          () => observed("running"),
        );
        break;
    }
  }
  target.addEventListener("change", () => {
    review = false;
    show();
  });
  cancel.addEventListener("click", () => {
    review = false;
    show();
    next.focus();
  });
  find("restart-practice").addEventListener("click", () => {
    workspaces = structuredClone(initial);
    review = false;
    show();
  });
  find("setup-help").hidden = true;
  find("setup-flow").hidden = find("restart-practice").hidden = false;
  show();
})();
