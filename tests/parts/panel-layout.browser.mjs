import assert from "node:assert/strict";
import { fits } from "../still.mjs";

// A title keeps its distance to the list below, also with a link at the end of its line.
async function checkTitle(page, origin) {
  await page.goto(`${origin}/panel-layout.html`);
  await page.addStyleTag({ url: `${origin}/all.css` });
  const [plain, linked] = await page.evaluate(() => {
    const mark = '<span class="base" style="display:inline-block"></span>';
    const list = '<ul class="list" style="margin:0"><li>North basin</li></ul>';
    document.body.className = "jsy";
    document.body.innerHTML = `<section class="jsy-stack"><h2>Stations</h2>${list}</section>
      <section class="jsy-stack"><div class="jsy-list-tools"><h2>Stations${mark}</h2>
      <a class="jsy-link jsy-link--action" href="#all"><span>All stations${mark}</span></a></div>${list}</section>`;
    return [...document.querySelectorAll("section")].map((part) => {
      const rect = (el) => el.getBoundingClientRect();
      const lines = [...part.querySelectorAll(".base")].map((el) => rect(el).bottom);
      return {
        gap: rect(part.querySelector(".list")).top - rect(part.querySelector("h2")).bottom,
        apart: lines.length ? Math.abs(lines[0] - lines[1]) : 0,
      };
    });
  });
  assert.ok(Math.abs(plain.gap - linked.gap) <= 2, `Distance ${plain.gap} and ${linked.gap}`);
  assert.ok(linked.apart < 1, `The words stand ${linked.apart} apart`);
}

// A row that cannot go on by itself offers the way on, in the list and in its panel.
async function checkWayOn(page, origin) {
  const url = `${origin}/example-panel-layout.html`;
  const row = page.locator('#sample .jsy-record[data-name="Water level charts"]');
  await page.goto(url);
  await row.getByRole("button", { name: "Look again" }).click();
  await row.getByRole("button", { name: "Copy now" }).click();
  await row.getByRole("button", { name: "Stop copying" }).waitFor();
  await page.goto(url);
  await row.getByRole("button", { name: "Water level charts", exact: true }).click();
  const panel = page.locator("#sample .jsy-side-panel:visible");
  await panel.getByRole("button", { name: "Look again" }).click();
  await panel.getByRole("button", { name: "Copy now" }).waitFor();
  assert.equal(await panel.locator("[data-reason]").isVisible(), false);
}

export default async function (page, origin, scripts) {
  if (!scripts) return;
  await page.setViewportSize({ width: 1300, height: 700 });
  await page.goto(`${origin}/example-panel-layout.html`);
  const panel = page.locator("#sample .jsy-side-panel:visible");
  await page
    .locator("#sample .jsy-record")
    .first()
    .click({ position: { x: 60, y: 20 } });
  await panel.waitFor();
  // Beside a long list the panel stays in view, with its title and its actions.
  await page
    .locator("#sample .jsy-panel-layout__list")
    .evaluate((el) => (el.style.minBlockSize = "3000px"));
  await page.evaluate(() => scrollTo(0, 1200));
  const box = await panel.boundingBox();
  assert.ok(box.y >= -1 && box.y < 10, `The panel stands at ${box.y}`);
  assert.ok(box.y + box.height <= 701);
  // Large text moves the panel over the list earlier.
  await page.goto(`${origin}/example-panel-layout.html?scale=200`);
  await fits(page);
  await checkWayOn(page, origin);
  await checkTitle(page, origin);
}
