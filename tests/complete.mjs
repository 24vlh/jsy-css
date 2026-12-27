/**
 * An example with the complete stylesheet alone, so a fault in it can't hide behind a second copy of the same
 * rule. Everything appears at once, because movement has checks of its own.
 */
export async function completeOnly(page, origin, name) {
  await page.goto(`${origin}/${name}`);
  await page.addStyleTag({ url: `${origin}/all.css` });
  await page.evaluate(() => {
    for (const link of document.querySelectorAll('head link[rel="stylesheet"]'))
      if (!link.href.endsWith("/all.css")) link.remove();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
}
