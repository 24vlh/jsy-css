import assert from "node:assert/strict";
import { fits, scroll } from "../still.mjs";

export default async function (page, origin) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/carousel.html`);
  const track = page.locator(".jsy-carousel__track--dots");
  await track.scrollIntoViewIfNeeded();
  const drawn = await page.evaluate(() => CSS.supports("selector(::scroll-marker)"));
  // The arrow keys move the list in every browser.
  const left = () => track.evaluate((el) => el.scrollLeft);
  await track.focus();
  await scroll(track, () => page.keyboard.press("ArrowRight"));
  assert.ok((await left()) > 100);
  await scroll(track, () => page.keyboard.press("ArrowLeft"));
  assert.ok((await left()) < 2);
  if (!drawn) return;
  // The buttons that the browser draws stand below both ends of the list.
  const box = await track.boundingBox();
  const press = (x) => scroll(track, () => page.mouse.click(x, box.y + box.height + 18));
  await press(box.x + box.width - 26);
  assert.ok((await left()) > 100);
  await press(box.x + 26);
  assert.ok((await left()) < 2);
  await page.setViewportSize({ width: 360, height: 800 });
  await fits(page);
}
