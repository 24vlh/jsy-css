import assert from "node:assert/strict";
import { focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/comments.html`);
  const root = page.locator("#sample .jsy-comments");
  const talks = root.locator(".jsy-comments__list > li");
  const visible = () => talks.evaluateAll((items) => items.filter((li) => !li.hidden).length);
  const form = root.locator("#comment-form");
  const field = form.locator("textarea");
  const count = form.locator(".jsy-composer__count");
  const send = form.getByRole("button", { name: "Comment", exact: true });
  if (!scripts) {
    assert.equal(await visible(), 8, "Every comment is readable without a script");
    assert.equal(await root.locator(".jsy-comment__more:visible, [data-reply]:visible").count(), 0);
    assert.ok(await field.isVisible());
    const replies = root.locator("details").first();
    await replies.locator("summary").click();
    await replies.locator("ol").waitFor({ state: "hidden" });
    return;
  }
  const preview = page.locator("#sample [data-demo] select");
  const status = root.locator("output");
  assert.equal(await visible(), 4);

  // The field grows, counts and keeps a draft over a new visit.
  const height = () => field.evaluate((el) => el.offsetHeight);
  const low = await height();
  await field.fill("One\nTwo\nThree\nFour\nFive");
  assert.ok((await height()) > low);
  await count.getByText("Draft saved").waitFor();
  assert.match(await count.textContent(), /23 of 600/);
  await page.reload();
  assert.match(await field.inputValue(), /Five$/);
  await field.fill("x".repeat(603));
  assert.match(await count.textContent(), /3 characters too many/);
  await send.click();
  await focused(field);

  // A failed send keeps the words. The next press sends them.
  await preview.selectOption("failed");
  await field.fill("The gauge at the Outer pier is quiet today.");
  await send.click();
  const failed = form.locator("[data-failed]");
  await failed.waitFor();
  assert.match(await field.inputValue(), /Outer pier/);
  await preview.selectOption("published");
  await failed.getByRole("button", { name: "Try again" }).click();
  await talks.first().getByText("The gauge at the Outer pier is quiet today.").waitFor();
  assert.equal(await field.inputValue(), "");
  assert.equal(await root.locator("[data-total]").textContent(), "14");

  // A reply opens at its place. Escape and Cancel give the focus back.
  const first = page.locator("#comment-1");
  const reply = first.getByRole("button", { name: "Reply" });
  await reply.click();
  const small = first.locator(".jsy-composer textarea");
  await focused(small);
  assert.equal(await small.getAttribute("aria-label"), "Reply to Oona Kask");
  await page.keyboard.press("Escape");
  assert.equal(await small.count(), 0);
  await focused(reply);
  await reply.press("Enter");
  await small.fill("I will tell my class.");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await talks.filter({ has: first }).getByText("3 replies").waitFor();
  await focused(reply);

  // The menu differs for an own comment and the one of somebody else.
  const menu = root.getByRole("menu");
  const more = first.locator(".jsy-comment__more");
  await more.click();
  assert.deepEqual(await menu.getByRole("menuitem").allTextContents(), [
    " Copy the link",
    " Hide for me",
    " Report",
  ]);
  // The menu takes the focus a moment after it opens. A key before that still belongs to the button.
  const entry = (name) => menu.getByRole("menuitem", { name });
  await focused(entry("Copy the link"));
  await page.keyboard.press("ArrowDown");
  await focused(entry("Hide for me"));
  await page.keyboard.press("Enter");
  await first.locator(".jsy-comment__text").waitFor({ state: "hidden" });
  await page.keyboard.press("Enter");
  assert.ok(await first.locator(".jsy-comment__text").isVisible());
  await focused(more);

  await more.click();
  await menu.getByRole("menuitem", { name: "Report" }).click();
  await page.getByRole("button", { name: "Send the report" }).click();
  await first.getByText("Reported.").waitFor();

  const own = page.locator("#comment-4");
  await own.locator(".jsy-comment__more").click();
  await menu.getByRole("menuitem", { name: "Edit" }).click();
  await own.locator("textarea").fill("The stick said 1.6 m.");
  await own.getByRole("button", { name: "Save" }).click();
  await own.locator(".jsy-comment__text").waitFor();
  assert.equal(await own.locator(".jsy-comment__text").textContent(), "The stick said 1.6 m.");

  const helpful = first.getByRole("button", { name: /Helpful/ });
  await helpful.click();
  assert.equal(await helpful.getAttribute("aria-pressed"), "true");
  assert.match(await helpful.textContent(), /19/);

  await root.getByRole("button", { name: "Show older comments" }).click();
  await status.getByText("9 of 9 conversations shown").waitFor({ state: "attached" });
  assert.ok(
    await page.evaluate(() => document.activeElement.matches(".jsy-comments__list > li > article")),
  );

  // Two hundred conversations on a phone with large text and one endless word.
  await page.setViewportSize({ width: 360, height: 800 });
  for (const query of ["", "?scale=200"]) {
    await page.goto(`${origin}/example-comments.html${query}`);
    const fits = await root.evaluate((el) => {
      const list = el.querySelector(".jsy-comments__list");
      list.querySelector(".jsy-comment__text").textContent = "Tide".repeat(60);
      const items = [...list.children];
      for (let i = 0; list.children.length < 200; i++)
        list.append(items[i % items.length].cloneNode(true));
      for (const li of list.children) li.hidden = false;
      return document.documentElement.scrollWidth <= innerWidth;
    });
    assert.ok(fits, `Fits a phone ${query}`);
  }
}
