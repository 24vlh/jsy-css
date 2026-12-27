import assert from "node:assert/strict";
import { still, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/motion.html`);
  const sample = page.locator("#sample");
  // The first example needs no script. The note leaves with a movement and is then really gone.
  await page.getByRole("button", { name: "What is slack water?" }).click();
  const slack = page.locator("#tide-note");
  await slack.waitFor();
  await still(slack);
  await slack.getByRole("button", { name: "Close" }).click();
  await slack.waitFor({ state: "hidden" });

  const note = sample.locator("#motion-note");
  assert.ok(await note.isVisible());
  assert.equal(await sample.locator("#motion-readings > li").count(), 6);
  if (!scripts) {
    assert.equal(await sample.locator("button:visible").count(), 0);
    assert.equal(await sample.locator("[data-pages] > li:visible").count(), 3);
    return;
  }
  await sample.getByRole("button", { name: "Take the note away" }).click();
  await note.waitFor({ state: "hidden" });
  await sample.getByRole("button", { name: "Bring the note back" }).click();
  await note.waitFor();
  await sample.getByRole("button", { name: "Build it again" }).click();
  assert.equal(await sample.locator("#motion-readings > li").count(), 6);
  await still(sample.locator("#motion-readings"));

  // The focus goes into the opened page and back to the link.
  await sample.getByRole("link", { name: "South quay" }).press("Enter");
  await sample.locator("#motion-south-quay h4:focus").waitFor();
  await sample.locator("[data-cards]").waitFor({ state: "hidden" });
  await sample.locator("#motion-south-quay [data-back]").click();
  await sample.locator('[data-open="motion-south-quay"]:focus').waitFor();

  const next = sample.getByRole("button", { name: "Next" });
  await next.click();
  await next.click();
  await sample.getByText("Page 3 of 3").waitFor();
  await next.press("Enter");
  assert.equal(await next.getAttribute("aria-disabled"), "true");
  assert.equal(await sample.locator("[data-pages] > li:visible").count(), 1);

  // A page that somebody leaves in the middle of a movement ends it early. Wait for its end here. A
  // page that has just arrived begins its movement with the first frame that it draws.
  const settled = () =>
    page.evaluate(async () => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      await document.activeViewTransition?.finished;
    });

  // A press lands while a view moves, on the new view and beside it. The movement takes longer here than
  // any check waits, so a press that only counts after its end never arrives.
  const pace = (time) =>
    sample.evaluate((el, value) => {
      for (const part of [el, document.documentElement])
        part.style.setProperty("--jsy-motion-duration-page", value);
    }, time);
  const press = async (part) => {
    const { x, y, width, height } = await part.boundingBox();
    await page.mouse.click(x + width / 2, y + height / 2);
  };
  const moving = () =>
    sample.evaluate(
      (el) =>
        el
          .getAnimations({ subtree: true })
          .filter(({ effect }) => effect.target.matches(".jsy-motion-view")).length,
    );
  await settled();
  await pace("120s");
  const previous = sample.getByRole("button", { name: "Previous" });
  await previous.scrollIntoViewIfNeeded();
  await press(previous);
  await sample.getByText("Page 2 of 3").waitFor();
  await until(moving, Boolean, "The step fades in");
  await press(previous);
  await sample.getByText("Page 1 of 3").waitFor();
  await sample.getByRole("link", { name: "South quay" }).press("Enter");
  const back = sample.locator("#motion-south-quay [data-back]");
  await back.waitFor();
  await until(moving, Boolean, "The opened page fades in");
  await press(back);
  await sample.locator("[data-cards]").waitFor();
  await pace("");
  await page.evaluate(() => {
    for (const move of document.getAnimations()) move.finish();
  });
  await settled();
  await page.reload();
  assert.equal(await moving(), 0, "The first view stands still");

  // Two documents. The picture has the same name in both and grows into the next page, also when the
  // style sheets of that page arrive after its content.
  await page.addInitScript(() =>
    addEventListener("pagereveal", (event) => {
      window.moves = Boolean(event.viewTransition);
    }),
  );
  for (const late of [0, 400]) {
    await page.route("**/*.css", async (route) => {
      await new Promise((done) => setTimeout(done, late));
      await route.fallback();
    });
    await page.goto(`${origin}/frame-stations.html`);
    await page.getByRole("link", { name: "North basin" }).click();
    await page.waitForURL("**/frame-station-north.html*");
    await settled();
    assert.ok(await page.evaluate(() => window.moves), `Style sheets ${late} milliseconds late`);
    await page.unroute("**/*.css");
  }
  assert.equal(
    await page.locator("#sample img").evaluate((el) => getComputedStyle(el).viewTransitionName),
    "station-north-basin",
  );
  assert.equal(
    await page.evaluate(() => getComputedStyle(document.documentElement).viewTransitionName),
    "none",
    "The page itself is not drawn as a picture",
  );

  // With reduced motion everything still works, only at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${origin}/motion.html`);
  await sample.getByRole("button", { name: "Take the note away" }).click();
  await note.waitFor({ state: "hidden" });
  await sample.getByRole("link", { name: "East channel" }).press("Enter");
  await sample.locator("#motion-east-channel h4:focus").waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
}
