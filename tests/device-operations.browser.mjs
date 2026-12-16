import assert from "node:assert/strict";

export async function verifyDeviceOperations(page, origin, scripts) {
  await page.goto(`${origin}/panel.html`);
  const root = page.locator("#gateway");
  const field = (id) => root.locator(`#${id}`);
  const click = (id) => field(id).click();
  const text = (id) => field(id).innerText();
  const select = (id, value) => field(id).selectOption(value);
  const tab = (name) => root.locator(`#device-sections [data-screen="${name}"]`).click();
  const action = (name) => root.locator(`[data-operation="${name}"]:visible`);
  const phase = (value) => field("receipt-phase").filter({ hasText: value }).waitFor();
  const activity = page.locator("#events [data-device-id]");
  const confirm = async (lost = false) => {
    if (lost) await field("device-interrupt").check();
    await click("device-submit");
    await phase(lost ? "Outcome unknown" : "Reported complete");
  };
  if (!scripts) {
    assert.ok(await field("public-report").isVisible());
    assert.ok(await page.locator("#stations-title").isVisible());
    assert.ok(await field("device-admin").isHidden());
    await page.goto(`${origin}/device-operations.html`);
    assert.match(await text("public-report"), /Observer report/);
    return;
  }

  // Different measures can have a zero, an unknown and a stale value.
  assert.match(await root.innerText(), /Open connections\s+0\s+At 10:30/);
  assert.match(await root.innerText(), /Outside access\s+Unknown/);
  assert.ok(await action("publish").isDisabled());
  await click("follow-finding");
  assert.ok(await action("publish").isDisabled());
  assert.match(await text("publisher-reason"), /installed but stopped/);
  await field("provider-help").press("Enter");
  await page.keyboard.press("Escape");
  assert.ok(await field("provider-help").evaluate((el) => el === document.activeElement));
  await click("return-finding");
  assert.ok(await field("follow-finding").evaluate((el) => el === document.activeElement));
  await click("device-drop");
  assert.match(await text("device-time"), /10:30/);
  assert.equal(
    await page.locator("[data-simulation] [data-context]").getAttribute("data-allowed"),
    "false",
  );
  await select("practice-role", "expired");
  assert.ok(await field("device-expired").isVisible());
  for (const role of ["observer", "expired"]) {
    await select("practice-role", role);
    assert.equal(
      await page
        .locator(
          "#station-console, #device-admin, #device-review, #events, #sample .jsy-shell__sidebar",
        )
        .count(),
      0,
    );
    assert.equal(await field("public-report").isVisible(), role === "observer");
  }
  await select("practice-role", "admin");
  assert.match(await text("device-contact"), /Stale/);
  await click("device-refresh");
  await click("follow-finding");

  // A review is bound to the exact impact shown and to a live deadline.
  await action("remove").click();
  assert.match(await text("device-impact"), /remove its installation.*Keep its configuration/);
  await field("device-impact").evaluate((el) => {
    el.textContent = "Keep configuration.";
  });
  await click("device-submit");
  assert.ok(await field("device-submit").isDisabled());
  await click("device-cancel");
  await action("relay").click();
  await click("device-expire");
  assert.ok(await field("device-submit").isDisabled());
  await click("device-cancel");
  await action("relay").click();
  // Simulate a suspended tab where the timeout has not run yet.
  await field("device-submit").evaluate((button) => {
    const now = Date.now;
    try {
      Date.now = () => now() + 121000;
      button.click();
    } finally {
      Date.now = now;
    }
  });
  assert.ok(await field("device-submit").isDisabled());
  await click("device-cancel");
  assert.equal(await activity.count(), 0);

  await action("relay").click();
  await field("device-interrupt").check();
  await field("device-submit").evaluate((button) => {
    button.click();
    button.click();
  });
  assert.equal(await activity.count(), 1);
  await phase("Outcome unknown");
  assert.ok(await field("receipt-check").isDisabled());
  await tab("overview");
  assert.equal(await text("relay-state"), "Stopped");
  assert.match(await text("device-progress"), /G101.*Outcome unknown/);
  await click("device-refresh");
  assert.match(await activity.innerText(), /G101.*Outcome unknown/);
  await click("follow-finding");
  assert.ok(await action("relay").isDisabled());
  await activity.locator("button").click();
  await click("receipt-check");
  await click("receipt-fail");
  assert.match(await text("receipt-next"), /Check unavailable/);
  await click("device-return");
  assert.equal(await text("service-readback"), "Stopped · 10:30");
  await click("device-resume");
  await click("receipt-check");
  assert.match(await activity.innerText(), /G101.*Verified/);
  await click("device-return");
  assert.match(await text("service-readback"), /Running/);
  assert.ok(await action("publish").isEnabled());
  await tab("overview");
  assert.equal(await text("relay-state"), "Running");
  await click("device-latest");
  assert.match(await text("device-receipt"), /G101/);
  assert.equal(await activity.count(), 1);

  // The local point, off-device copy and restore have independent evidence.
  await tab("backups");
  await select("point-id", "P09");
  assert.ok(await action("copy").isDisabled());
  assert.ok(await action("restore").isDisabled());
  await select("point-id", "P10");
  assert.ok(await action("restore").isDisabled());
  await action("create").click();
  await confirm();
  await click("receipt-check");
  await click("device-return");
  assert.match(await text("local-status"), /P11.*relay verified/);
  await action("copy").click();
  await confirm(true);
  await click("device-return");
  await select("point-drive", "");
  await click("device-refresh");
  for (const drive of ["", "D8"]) {
    await select("point-drive", drive);
    await click("device-resume");
    assert.ok(await field("receipt-check").isDisabled());
    assert.match(await text("receipt-next"), /Connect D7/);
    await click("device-return");
  }
  await select("point-drive", "D7");
  await click("device-resume");
  await click("receipt-check");
  await phase("Unverified");
  await click("receipt-check");
  await click("device-return");
  assert.match(await text("external-status"), /relay verified on D7/);
  await select("point-id", "P10");
  assert.match(await text("external-status"), /No external copy verified/);
  await select("point-id", "P11");
  await action("restore").click();
  await confirm();
  await click("receipt-check");
  await phase("Acceptance pending");
  await tab("overview");
  await click("follow-finding");
  await click("receipt-finding");
  assert.ok(await field("follow-finding").evaluate((el) => el === document.activeElement));
  await click("follow-finding");
  await click("receipt-check");
  await click("device-return");
  assert.match(await text("restore-status"), /Accepted · G104/);
  assert.equal(await activity.count(), 4);
  assert.equal(await activity.filter({ hasText: "Verified" }).count(), 4);

  await page.goto(`${origin}/device-operations.html#public-report`);
  assert.equal(await field("device-admin").count(), 0);
  await select("practice-role", "admin");
  await tab("services");
  for (const kind of ["remove", "relay", "relay", "publish"]) {
    await action(kind).click();
    await confirm();
    await click("receipt-check");
    await click("device-return");
    if (kind === "remove") {
      assert.match(await text("service-status"), /Removed.*retained/);
      assert.ok(await action("startup").isDisabled());
    }
  }
  assert.ok(await action("remove").isDisabled());
  assert.match(await text("service-block"), /Stop the publisher/);
}
