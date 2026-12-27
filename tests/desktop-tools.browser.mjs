import assert from "node:assert/strict";

async function launcher(page, origin) {
  const root = page.locator("#sample");
  const search = root.locator("#find-tool");
  const group = root.locator("#tool-group");
  const links = root.locator("#tools a:visible strong");
  await search.fill("project");
  assert.deepEqual(await links.allTextContents(), ["Project files", "Project disks"]);
  await root.locator('[data-tool="project-disks"] button').press("Space");
  await group.selectOption("pins");
  assert.deepEqual(await links.allTextContents(), ["Project disks"]);
  await root.locator("#list").press("Enter");
  assert.ok(await root.locator(".jsy-launcher--list").isVisible());
  await root.locator("#tools a:visible").press("Enter");
  await page.waitForURL(`${origin}/project-disks.html*`);
  await page.goBack();
  await group.selectOption("recent");
  assert.deepEqual(await links.allTextContents(), ["Project disks"]);
  await group.selectOption("all");
  await search.fill("");
  const arrange = root.locator("#arrange");
  const first = root.locator("[data-visit]").first();
  await arrange.press("Enter");
  await first.locator('[data-move="down"]').press("Enter");
  assert.equal(await first.getAttribute("data-visit"), "project-disks");
  await page.keyboard.press("Escape");
  assert.equal(await links.first().textContent(), "Project files");
  await arrange.press("Enter");
  assert.equal(await first.getAttribute("data-visit"), "project");
  const handle = first.locator(".jsy-reorder__handle");
  await handle.dragTo(root.locator("[data-visit]").nth(1));
  assert.equal(await first.getAttribute("data-visit"), "project-disks");
  await root.locator('[value="save"]').press("Enter");
  await links.first().filter({ hasText: "Project disks" }).waitFor();
  await page.reload();
  await group.selectOption("pins");
  assert.deepEqual(await links.allTextContents(), ["Project disks"]);
  await group.selectOption("all");
  assert.equal(await links.first().textContent(), "Project disks");
  await group.selectOption("recent");
  assert.deepEqual(await links.allTextContents(), ["Project disks"]);
  // With large text the button of a favourite is larger, and the room for the words still ends before it.
  // The room counts and not the words, because it depends on the words where a line ends.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/example-launcher.html?scale=200`);
  await root.locator("#list").press("Enter");
  const room = await root.locator("#tools > li").evaluateAll((tiles) =>
    tiles.map((tile) => {
      const link = tile.querySelector("a");
      const { paddingRight, borderRightWidth } = getComputedStyle(link);
      const end =
        link.getBoundingClientRect().right -
        parseFloat(paddingRight) -
        parseFloat(borderRightWidth);
      return tile.querySelector("button").getBoundingClientRect().left - end;
    }),
  );
  assert.equal(room.length, 6);
  assert.ok(Math.min(...room) >= 0, `Words reach under the button: ${room}`);
  // Later examples compare the original markup in a fresh tab.
  await page.evaluate(() => sessionStorage.removeItem("jsy.example.launcher"));
}

async function records(page) {
  const root = page.locator("#sample");
  const record = (id) => root.locator(`[data-record="${id}"]`);
  await record("B12").locator("input").check();
  await record("B24").locator("input").check();
  await record("P08").locator("button").press("Enter");
  assert.deepEqual(await root.locator("#changes dd").allTextContents(), [
    "Tide falling.",
    "Tide rising.",
  ]);
  await root.locator("#revision").selectOption("part");
  assert.equal(await root.locator("#changes dd").last().innerText(), "Unavailable");
  await root.locator("#revision").selectOption("latest");
  await root.locator("#find-message").fill("tide");
  await root.locator("#next").click();
  await record("R19").locator("button").click();
  await record("P08").locator("button").click();
  assert.equal(await root.locator("#find-message").inputValue(), "tide");
  assert.equal(await root.locator("#changes strong").textContent(), "Message 3");
  await root.locator("#filter-records").fill("pier");
  assert.match(await root.locator("#selection").innerText(), /2 checked · 2 hidden/);
  await root.locator("#excerpt").press("Enter");
  assert.equal(await root.locator("#record-preview ol").getAttribute("start"), "3");
  assert.equal(await root.locator("#record-preview li").count(), 1);
  await page.keyboard.press("Escape");
  await root.locator("#whole").click();
  assert.equal(await root.locator("#record-preview li").count(), 3);
  await page.keyboard.press("Escape");
  const review = root.locator("#review-records");
  const copy = root.locator("#recover");
  const lines = root.locator("#record-review li");
  await review.press("Enter");
  assert.equal(await lines.count(), 2);
  assert.match(await lines.first().innerText(), /B12 \(hidden\)/);
  await copy.click();
  assert.match(await lines.first().innerText(), /Awaiting check/);
  assert.match(await lines.last().innerText(), /Pending/);
  await page.keyboard.press("Escape");
  await review.click();
  assert.equal(await copy.innerText(), "Resume pending only");
  await copy.press("Enter");
  assert.equal(await copy.innerText(), "Verify destination");
  await copy.click();
  assert.ok(await copy.isDisabled());
  await page.keyboard.press("Escape");
  assert.equal(await root.locator("#tray li").count(), 2);
  assert.doesNotMatch(await root.locator("#tray").innerText(), /P08/);
  await root.locator("#filter-records").fill("");
  await page.setViewportSize({ width: 390, height: 820 });
  await record("B12").locator("button").press("Enter");
  assert.ok(await root.locator("#inspected:focus").isVisible());
  await root.locator("#back-to-list").press("Enter");
  assert.ok(await record("B12").locator("button:focus").isVisible());
}

async function setup(page) {
  const root = page.locator("#sample");
  const target = root.locator("#target");
  const action = root.locator("#advance");
  const through = async (...steps) => {
    for (const step of steps) {
      assert.equal(await action.innerText(), step);
      await action.press("Enter");
    }
  };
  await root.locator("#simulate").click();
  assert.equal(await root.locator("#running").innerText(), "Stopped");
  await through("Review start");
  await target.selectOption("workshop");
  await root.locator("#simulate").click();
  assert.match(await root.locator("#observed").innerText(), /X99/);
  await through("Recheck intended target", "Review start", "Simulate start", "Verify access");
  assert.match(await root.locator("#setup-detail").innerText(), /W28/);
  assert.equal(await root.locator("#access").innerText(), "Verified");
  await target.selectOption("harbour");
  assert.equal(await action.innerText(), "Review start");
  await target.selectOption("outpost");
  await through(
    "Check prerequisites",
    "Replace image and recheck",
    "Review registration",
    "Simulate registration and restart",
    "Inspect registration",
    "Review start",
  );
  await root.locator("#cancel-review").click();
  assert.equal(await root.locator("#running").innerText(), "Stopped");
  await through("Review start", "Simulate start", "Verify access");
  assert.match(await root.locator("#setup-detail").innerText(), /O36/);
}

async function disks(page) {
  const root = page.locator("#sample");
  const review = root.locator("#disk-review");
  const details = root.locator("#disk-details");
  const rows = root.locator("#disk-rows");
  const sources = rows.locator("[data-source]");
  const filter = root.locator("#filter-disks");
  assert.ok(await review.isDisabled());
  assert.equal(await root.locator("#disk-count").innerText(), "Storage undecided");
  await root.locator("#empty-plan").press("Space");
  assert.equal(await root.locator("#disk-count").innerText(), "Empty disk list confirmed");
  assert.ok(await review.isDisabled());
  await root.locator("#add-disk").click();
  assert.ok(await details.isEnabled());
  await rows.locator("button").click();
  assert.ok(await review.isDisabled());
  await root.locator("#import-pair").press("Enter");
  await sources.last().selectOption("V82");
  await sources.first().selectOption("V82");
  assert.ok(await review.isDisabled());
  await sources.first().selectOption("new");
  await rows.locator("[data-mount]").last().selectOption("North");
  assert.ok(await review.isDisabled());
  await rows.locator("[data-mount]").last().selectOption("South");
  await filter.fill("Pier");
  assert.ok(await details.isDisabled());
  assert.match(await root.locator("#disk-count").innerText(), /2 checked · 1 hidden/);
  await page.locator(".guide-reset").click();
  assert.equal(await sources.last().inputValue(), "V82");
  await review.click();
  const dialog = root.locator("#disk-dialog");
  const next = root.locator("#disk-action");
  assert.match(await dialog.locator("li").first().innerText(), /Basin.*hidden/);
  for (const step of [
    "Locate existing",
    "Simulate creation",
    "Check creation",
    "Register files",
    "Simulate connection",
    "Recheck identity",
    "Resume pending only",
    "Verify access",
  ]) {
    assert.equal(await next.innerText(), step);
    if (step === "Check creation" || step === "Recheck identity") {
      await page.keyboard.press("Escape");
      await review.press("Enter");
      assert.equal(await next.innerText(), step);
    }
    if (step === "Resume pending only") {
      assert.match(await dialog.locator("li").first().innerText(), /Connected/);
      assert.match(await dialog.locator("output").innerText(), /^V82/);
    }
    await next.press("Enter");
  }
  assert.ok(await next.isHidden());
  assert.match(await dialog.locator("output").innerText(), /0 GiB usable/);
  await page.keyboard.press("Escape");
  await filter.fill("");
  await rows.locator("input").first().uncheck();
  await details.click();
  assert.deepEqual(await dialog.locator("dd").allTextContents(), [
    "16 GiB",
    "16 GiB",
    "25 GiB",
    "0 GiB",
  ]);
  await page.keyboard.press("Escape");
  await root.locator("#reset-disks").click();
  assert.equal(await sources.count(), 0);
}

export async function verifyDesktopTools(page, origin, scripts) {
  const size = page.viewportSize();
  for (const [id, test] of [
    ["launcher", launcher],
    ["record-inspector", records],
    ["setup-manager", setup],
    ["project-disks", disks],
  ]) {
    await page.setViewportSize({ width: 1400, height: 940 });
    await page.goto(`${origin}/${id}.html?appearance=light&theme=blue&scale=100`);
    if (scripts) await test(page, origin);
    else if (id === "launcher") {
      assert.equal(await page.locator("#tools a:visible").count(), 6);
      assert.equal(await page.locator("#sample button:visible").count(), 0);
      await page.locator("#tools a").first().press("Enter");
      await page.waitForURL(`${origin}/project.html*`);
    } else {
      assert.ok(await page.locator("#sample p:visible").first().isVisible());
      assert.equal(await page.locator("#sample :is(input,button,select):visible").count(), 0);
    }
  }
  await page.setViewportSize(size);
}
