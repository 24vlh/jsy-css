import assert from "node:assert/strict";
import { drawn, focused } from "../still.mjs";

const height = (button) => button.evaluate((el) => Math.round(el.getBoundingClientRect().height));

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/buttons.html`);
  const root = page.locator("#sample");
  const main = root.locator(".jsy-button--primary");
  const off = root.locator("button:disabled");
  assert.equal(await main.count(), 1, "One button goes on");
  // Somebody who cannot press it reads why, and a screen reader says it with the button.
  const reason = root.locator(`#${await off.getAttribute("aria-describedby")}`);
  assert.ok(await reason.isVisible());
  assert.match(await reason.innerText(), /every station/);
  await main.press("Enter");
  assert.ok(await root.locator("#report").isVisible(), "The main button does its work");
  await page.keyboard.press("Escape");
  await root.locator("#report").waitFor({ state: "hidden" });
  await focused(main);

  // Every button in a row is equally high, also closer together, in large text and with long words.
  for (const [density, scale, least] of [
    ["regular", "100", 44],
    ["compact", "100", 36],
    ["regular", "200", 44],
  ]) {
    await root.evaluate(
      (el, [density, scale]) => Object.assign(el.dataset, { jsyDensity: density, jsyScale: scale }),
      [density, scale],
    );
    await drawn(page);
    const all = await Promise.all([main, off, root.locator(".jsy-button--icon")].map(height));
    assert.equal(new Set(all).size, 1, `${density} ${scale}: ${all}`);
    assert.ok(all[0] >= least, `${density} ${scale}: ${all[0]} pixels`);
  }
  await page.setViewportSize({ width: 320, height: 700 });
  await main.evaluate((el) => {
    el.textContent = "Preview the report about the water levels of all six stations";
  });
  const { fits, inside } = await main.evaluate((el) => {
    const words = document.createRange();
    words.selectNodeContents(el);
    const [text, box] = [words.getBoundingClientRect(), el.getBoundingClientRect()];
    return {
      fits: box.right <= innerWidth,
      inside: text.left >= box.left && text.right <= box.right && text.bottom <= box.bottom,
    };
  });
  assert.deepEqual({ fits, inside }, { fits: true, inside: true });

  if (!scripts) return;
  // A button with a sign stands level with the first line beside it, in every size of text.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/example-buttons.html`);
  await page.addStyleTag({ url: `${origin}/all.css` });
  for (const scale of ["100", "125", "200"]) {
    const away = await root.evaluate((el, scale) => {
      el.dataset.jsyScale = scale;
      const sign = el.querySelector(".jsy-button--icon").innerHTML;
      const close = (name) =>
        `<button type="button" class="jsy-button jsy-button--quiet jsy-button--icon ${name}" aria-label="Close">${sign}</button>`;
      el.querySelector("[data-beside]")?.remove();
      el.insertAdjacentHTML(
        "beforeend",
        `<div data-beside>
          <div class="jsy-notice"><div class="jsy-notice__content"><p data-line>The harbour is closed.</p></div>${close("jsy-notice__close")}</div>
          <dialog open class="jsy-dialog" aria-label="Harbour"><header class="jsy-dialog__header"><h2 class="jsy-dialog__title" data-line>The harbour</h2>${close("")}</header></dialog>
        </div>`,
      );
      return [...el.querySelectorAll("[data-line]")].map((line) => {
        const words = document.createRange();
        words.selectNodeContents(line);
        const middle = ({ top, height }) => top + height / 2;
        const button = line.closest(".jsy-notice, .jsy-dialog").querySelector("button");
        return (middle(words.getClientRects()[0]) - middle(button.getBoundingClientRect())).toFixed(
          1,
        );
      });
    }, scale);
    assert.ok(
      away.every((far) => Math.abs(far) <= 1),
      `${scale} %: notice and dialog are ${away} pixels from the middle of their button`,
    );
  }
}
