import assert from "node:assert/strict";
import { drawn, still, until } from "../still.mjs";

export default async function (page, origin) {
  // The surface opens at its button on every screen.
  for (const [width, scale] of [
    [360, "100"],
    [360, "200"],
    [1280, "100"],
  ]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto(`${origin}/popovers.html?scale=${scale}`);
    const trigger = page.locator('[popovertarget="map-key"]');
    const surface = page.locator("#map-key");
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    await still(surface);
    // WebKit ends the movement one drawing later than it says.
    await until(() => surface.evaluate((el) => getComputedStyle(el).opacity), "1");
    const box = await surface.boundingBox();
    const button = await trigger.boundingBox();
    const gap = Math.max(box.y - button.y - button.height, button.y - box.y - box.height);
    assert.ok(gap >= 0 && gap <= 24, `${gap}px away at ${width} and ${scale}%`);
    assert.ok(box.x >= 0 && box.x + box.width <= width);
    await page.keyboard.press("Escape");
    await surface.waitFor({ state: "hidden" });
    // Without room above and below the button a long one opens in the middle, all of it in view. Here the
    // button stands far down a long page.
    await trigger.evaluate((el) => {
      const room = () =>
        Object.assign(document.createElement("div"), { style: "block-size: 1000px" });
      document.body.prepend(room());
      document.body.append(room());
      el.scrollIntoView({ block: "center" });
    });
    await surface.evaluate((el) => {
      const words = document.createElement("p");
      words.append(
        ...Array.from({ length: 40 }, () => ["A line", document.createElement("br")]).flat(),
      );
      el.append(words);
    });
    await trigger.click();
    await still(surface);
    const long = await surface.boundingBox();
    assert.ok(long.y >= 0 && long.y + long.height <= 740, `${long.y} and ${long.height}px high`);
    assert.ok(long.x >= 0 && long.x + long.width <= width);
    // It stays there when its content changes.
    assert.ok(await page.evaluate(() => scrollY > 500), "The page is not far down");
    await surface.evaluate((el) => el.lastElementChild.prepend("One more line"));
    await drawn(page);
    const later = await surface.boundingBox();
    assert.ok(
      later.y >= 0 && later.y + later.height <= 740,
      `After a change it stands at ${later.y} and is ${later.height}px high`,
    );
  }
}
