import assert from "node:assert/strict";
import { isFirefox } from "../browser.mjs";
import { focused, held, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/editor.html`);
  const editor = page.locator("#sample [data-editor]");
  const text = editor.locator("textarea.jsy-editor__text");
  const bar = editor.getByRole("toolbar");
  assert.match(await text.inputValue(), /^## Before you start/);
  assert.ok(await editor.getByRole("button", { name: "Save" }).isVisible());
  if (!scripts) {
    assert.equal(await editor.locator('[role="toolbar"]').isVisible(), false);
    return;
  }
  const value = () => text.inputValue();
  const write = async (words) => {
    await text.fill(words);
    await text.press("Control+End");
  };

  // Bold goes on and off, and the browser's Undo takes back each step.
  await write("The high water");
  await text.evaluate((el) => el.setSelectionRange(4, 8));
  await text.press("Control+b");
  assert.equal(await value(), "The **high** water");
  await text.press("Control+z");
  assert.equal(await value(), "The high water");
  await text.evaluate((el) => el.setSelectionRange(4, 8));
  await bar.getByRole("button", { name: "Bold" }).click();
  await bar.getByRole("button", { name: "Bold" }).click();
  assert.equal(await value(), "The high water");
  await focused(text);

  // Lists continue. An empty item ends the list.
  await write("Pack");
  await text.press("Enter");
  await page.keyboard.type("1. Watch");
  await text.press("Enter");
  await page.keyboard.type("Chart");
  assert.equal(await value(), "Pack\n1. Watch\n2. Chart");
  await text.press("Enter");
  await text.press("Enter");
  assert.equal(await value(), "Pack\n1. Watch\n2. Chart\n");
  await text.press("Control+z");
  assert.match(await value(), /2\. Chart\n3\. $/);

  await write("One\nTwo");
  await text.press("Control+a");
  await bar.getByRole("button", { name: "List", exact: true }).click();
  assert.equal(await value(), "- One\n- Two");

  // A link and a picture come from small dialogs, and the text takes the focus back.
  await write("Read the guide");
  await text.evaluate((el) => el.setSelectionRange(9, 14));
  await text.press("Control+k");
  const link = editor.locator('[data-ask="link"]');
  assert.equal(await link.getByLabel("Words").inputValue(), "guide");
  await link.getByLabel("Address").fill("./technical.html");
  await page.keyboard.press("Enter");
  // The page writes when the browser tells it that the dialog has closed, in a task of its own.
  await until(value, "Read the [guide](./technical.html)");
  await focused(text);
  await text.press("Control+End");
  await text.press("Enter");
  await bar.getByRole("button", { name: "Picture" }).click();
  await editor.locator('[data-ask="picture"] select').selectOption("South quay");
  await editor.locator('[data-ask="picture"]').getByRole("button", { name: "Insert" }).click();
  const boat = /!\[A fishing boat .*\]\(\.\/images\/south-quay\.svg\)$/;
  await until(value, (seen) => boat.test(seen));

  // Text stays text in the preview.
  await text.press("Control+End");
  await page.keyboard.type("\n\n<img src=x onerror=alert(1)> [bad](javascript:alert)");
  await bar.getByRole("button", { name: "Preview" }).click();
  const view = editor.getByRole("region", { name: "Preview" });
  assert.equal(await view.locator("img").count(), 1);
  assert.equal(await view.locator("a").count(), 1);
  assert.ok(await text.isVisible(), "Both have room side by side");
  const stay = [
    "javascript:alert(1",
    "JaVaScRiPt:alert",
    "\u0001javascript:alert",
    "javascript&colon;alert",
    "data:text/html,low",
    "vbscript:low",
    "blob:https://example.org/low",
    "ftp://example.org/low",
    "https://",
  ];
  const mail = `mailto:${["harbour", "example.invalid"].join("@")}`;
  const lead = {
    "https://example.org/tides?a=1#low": "https://example.org/tides?a=1#low",
    [mail]: mail,
    "./technical.html": `${origin}/technical.html`,
    "/technical.html": `${origin}/technical.html`,
    "#low": `${origin}/editor.html#low`,
  };
  const before = await value();
  // As a saved text comes in, because Firefox drops a control character that somebody types.
  await text.evaluate(
    (el, saved) => {
      el.value = saved;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    [...stay, ...Object.keys(lead)].map((to) => `[tide](${to})`).join("\n\n"),
  );
  const links = () => view.locator("a").evaluateAll((all) => all.map((el) => el.href));
  await until(async () => (await links()).join("\n"), Object.values(lead).join("\n"));
  assert.equal(await view.locator("img, script").count(), 0);
  for (const to of stay) assert.ok((await view.textContent()).includes(`[tide](${to})`), to);
  await text.fill(before);

  // Saving follows the last change. A failure stays visible and can be repeated.
  const state = editor.locator("[data-state]");
  // The words from before save themselves first. Their timer would go on while the clock stands still.
  await until(() => state.textContent(), "Saved");
  await held(page, async () => {
    await text.press("Control+End");
    await text.press("Space");
    assert.equal(await state.textContent(), "Changed, not saved yet");
  });
  await editor.getByText("Saved", { exact: true }).first().waitFor();
  const offline = page.locator("#sample [data-offline] input");
  await offline.check();
  await text.press("Control+s");
  await editor.getByText("Not saved. Your text is still here").waitFor();
  assert.equal(await editor.locator("output").textContent(), "Not saved");
  await offline.uncheck();
  await editor.locator("output").getByText("Saved").waitFor({ state: "attached" });

  // The full window keeps the text, its Undo and the focus.
  await write("Low tide");
  await text.press("Control+End");
  await page.keyboard.type(" today");
  await bar.getByRole("button", { name: "Fill the window" }).click();
  const box = await editor.boundingBox();
  assert.deepEqual([box.x, box.y, box.width], [0, 0, page.viewportSize().width]);
  await focused(text);
  assert.ok(await page.locator("body > .masthead").evaluate((el) => el.inert));
  // Firefox begins a new Undo here. It takes back what is written from now on.
  if (isFirefox) await page.keyboard.type(" and tomorrow");
  const written = await value();
  await text.press("Control+z");
  assert.notEqual(await value(), written, "Undo works in the full window");
  assert.ok((await value()).startsWith("Low tide"), "The text itself stays");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("[inert]").count(), 0);
  await focused(text);

  // The tools are one stop, and the Tab key leaves the field.
  await bar.locator("button").first().focus();
  await page.keyboard.press("ArrowRight");
  await focused(bar.getByRole("button", { name: "Bold" }));
  await text.focus();
  await page.keyboard.press("Tab");
  await text.and(page.locator(":not(:focus)")).waitFor();

  for (const [width, scale] of [
    [360, "100"],
    [320, "200"],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${origin}/editor.html?scale=${scale}`);
    const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(sizes[0] <= sizes[1], `${width} at ${scale}`);
    await bar.getByRole("button", { name: "Preview" }).click();
    assert.ok(await text.isHidden(), "The preview takes the place of the text");
    await bar.getByRole("button", { name: "Bold" }).click();
    assert.ok(await text.isVisible());
  }
}
