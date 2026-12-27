// An in-memory exercise. Receipts describe one submission each. Only an
// independent observation can change the last verified service or backup.
// biome-ignore lint/correctness/noUnusedVariables: The guide assembles this with device-operations.js for offline use.
function practiceGateway() {
  const device = {
    role: "admin",
    connected: true,
    revision: 1,
    observed: "10:30",
    installed: true,
    running: false,
    startup: true,
    publisher: false,
    relayTime: "10:30",
    drive: "D7",
    scope: "relay",
    point: "P10",
    points: [
      { id: "P10", time: "10:00", scope: "core" },
      { id: "P09", time: "09:00", scope: null },
    ],
    receipts: [],
  };
  let minutes = 30;
  const time = () => new Date(Date.UTC(2026, 0, 1, 10, ++minutes)).toISOString().slice(11, 16);
  const scopeName = (scope) =>
    scope === "relay" ? "Configuration and relay" : "Configuration only";
  const point = () => device.points.find((item) => item.id === device.point);
  const active = () => device.receipts.find((entry) => entry.phase !== "verified");
  const relay = () => (!device.installed ? "Removed" : device.running ? "Running" : "Stopped");
  const coverage = (p) =>
    p.copy
      ? `${scopeName(p.scope)} verified on ${p.copy.drive} at ${p.copy.time}`
      : "No external copy verified";
  function blocked(kind) {
    if (device.role !== "admin") return "Administrator access required.";
    if (!device.connected) return "Report stale. Reconnect before making changes.";
    if (active()) return `Resolve receipt ${active().id} before starting another operation.`;
    switch (kind) {
      case "publish":
        if (device.publisher) break;
        if (!device.installed)
          return "Relay is missing. Reinstall it before starting the publisher.";
        if (!device.running)
          return "Relay is installed but stopped. Start it before the publisher.";
        break;
      case "remove":
        if (!device.installed) return "The installation has already been removed.";
        if (device.publisher) return "Publisher is using the relay. Removal is blocked.";
        break;
      case "startup":
        if (!device.installed) return "Reinstall the relay before changing startup.";
        break;
      case "copy":
        if (!point().scope) return "Manifest missing. Select a verified point.";
        if (!device.drive) return "Connect an external destination.";
        if (point().copy) return "This point already has a verified external copy.";
        break;
      case "restore":
        if (!point().scope) return "Manifest missing. Restore unavailable.";
        if (point().scope !== "relay") return "Configuration only. This point excludes the relay.";
        if (!device.installed) return "Reinstall the relay before restoring its settings.";
        if (device.publisher) return "Publisher is using the relay. Restore is blocked.";
        break;
    }
    return "";
  }
  function proposal(kind) {
    const p = point();
    const startup = device.startup ? "Disable" : "Enable";
    const action = !device.installed ? "Reinstall" : device.running ? "Restart" : "Start";
    const intents = {
      relay: [
        `${action} relay`,
        !device.installed
          ? "Install the relay with its retained settings. Leave the process stopped and the publisher unchanged."
          : device.running
            ? "Restart the relay. Delivery may pause for the publisher. Keep files and startup settings."
            : "Start only the relay. The publisher stays stopped. Keep files and startup settings.",
        "Check the process independently before relying on delivery.",
      ],
      publish: device.publisher
        ? [
            "Stop publisher",
            "Pause report publication. Leave the relay running and all reports intact.",
            "Check that publication stopped before changing its provider.",
          ]
        : [
            "Start publisher",
            "Start the report publisher using the running relay. No other services change.",
            "Verify the publisher locally. Delivery outside the device needs a separate check.",
          ],
      startup: [
        `${startup} relay startup`,
        "Change the next boot. The current process and its files stay unchanged.",
        "Verify the saved startup setting separately from the running process.",
      ],
      remove: [
        "Remove relay installation",
        "Stop the relay, remove its installation and disable startup. Keep its configuration and all recovery points. Publisher will be unavailable.",
        "Reinstall from Services to use the retained configuration. No data will be erased.",
      ],
      create: [
        "Create local backup",
        `${scopeName(device.scope)} · New point on Gateway 01. Excludes publisher data and external storage.`,
        "Check the local files before copying or restoring.",
      ],
      copy: [
        "Copy to external storage",
        `${p.id} · ${scopeName(p.scope)} → ${device.drive}. Keep the original local point.`,
        "If the reply is lost, reconnect the same drive and inspect this receipt. Do not repeat the local backup.",
      ],
      restore: [
        "Restore relay",
        `${p.id} · Restore only the relay settings and restart the process. Existing relay settings will be replaced. Host configuration and publisher data stay unchanged.`,
        "Check the restored service and explicitly accept the result. The source point stays available.",
      ],
    };
    const [label, impact, recovery] = intents[kind];
    const source = kind === "copy" || kind === "restore" ? p.id : null;
    return {
      kind,
      label,
      impact,
      recovery,
      revision: device.revision,
      source,
      drive: kind === "copy" ? device.drive : null,
      scope: kind === "create" ? device.scope : p.scope,
      category:
        kind === "restore"
          ? "Restore"
          : kind === "copy" || kind === "create"
            ? "Backup"
            : "Service",
    };
  }
  function valid(review) {
    if (!review || blocked(review.kind) || Date.now() >= review.until) return false;
    const expected = proposal(review.kind);
    return Object.entries(expected).every(([key, value]) => review[key] === value);
  }
  function advance(entry, phase, detail) {
    entry.phase = phase;
    entry.trail.unshift(`${time()} · ${detail}`);
    device.revision++;
  }
  function submit(review) {
    if (!valid(review)) return;
    const entry = { ...review, id: `G${101 + device.receipts.length}`, trail: [] };
    device.receipts.unshift(entry);
    advance(entry, "pending", "Submitted once. Waiting for the device.");
    return entry;
  }
  function contact(connected) {
    device.connected = connected;
    device.revision++;
    if (connected) device.observed = time();
    else if (active()?.phase === "pending")
      advance(active(), "unknown", "Connection lost. Outcome unknown.");
  }
  function finish(entry, lost) {
    if (entry !== active() || entry.phase !== "pending") return;
    if (lost) contact(false);
    else advance(entry, "reported", "Device reports completion. Independent check required.");
  }
  function unavailable(entry) {
    if (entry !== active() || device.role !== "admin") return "No open check.";
    if (entry.phase === "pending") return "Wait for the simulated response.";
    if (!device.connected) return "Reconnect to inspect the original receipt.";
    if (entry.drive && device.drive !== entry.drive)
      return `Connect ${entry.drive} in Backups. A different destination cannot confirm this copy.`;
    return "";
  }
  function check(entry, failed) {
    if (unavailable(entry)) return;
    entry.checkFailed = failed;
    if (failed) {
      advance(entry, entry.phase, "Check unavailable. Last verified values retained.");
      return;
    }
    if (entry.phase === "unknown") {
      advance(entry, "reported", "Matching completion report received. Verification outstanding.");
      return;
    }
    if (entry.phase === "checked") {
      const p = device.points.find((item) => item.id === entry.source);
      p.accepted = entry.id;
      advance(entry, "verified", "Recovery accepted after service check.");
      return;
    }
    const now = time();
    device.observed = now;
    let message;
    switch (entry.kind) {
      case "relay":
        if (device.installed) device.running = true;
        else device.installed = true;
        device.relayTime = now;
        message = `Relay installed · ${relay()}. Retained settings available.`;
        break;
      case "publish":
        device.publisher = !device.publisher;
        message = device.publisher
          ? "Publisher running. Delivery outside the device remains unverified."
          : "Publisher stopped. Relay unchanged.";
        break;
      case "startup":
        device.startup = !device.startup;
        message = `Startup ${device.startup ? "enabled" : "disabled"}. Process unchanged.`;
        break;
      case "remove":
        device.installed = device.running = device.startup = false;
        device.relayTime = now;
        message = "Installation removed. Configuration and recovery points retained.";
        break;
      case "create": {
        const id = `P${9 + device.points.length}`;
        device.points.unshift({ id, time: now, scope: entry.scope });
        device.point = entry.created = id;
        message = `${id} · Local files verified. No external copy yet.`;
        break;
      }
      case "copy": {
        const p = device.points.find((item) => item.id === entry.source);
        p.copy = { drive: entry.drive, time: now };
        message = `${p.id} · ${coverage(p)}.`;
        break;
      }
      case "restore":
        device.relayTime = now;
        device.running = true;
        advance(
          entry,
          "checked",
          `Relay running with settings from ${entry.source}. Acceptance pending.`,
        );
        return;
    }
    advance(entry, "verified", message);
  }
  return {
    device,
    relay,
    point,
    scopeName,
    coverage,
    active,
    blocked,
    proposal,
    submit,
    contact,
    finish,
    unavailable,
    check,
  };
}
