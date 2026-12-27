import assert from "node:assert/strict";
import { isFirefox } from "../browser.mjs";
import { fonts, until } from "../still.mjs";

// A Mac writes the accents in a file name as characters of their own. The name looks the same as when somebody
// types it, in every weight, and no letter comes from another font.
const names = {
  French: "Été à la plage",
  German: "Größe Übung",
  Romanian: "știință țara înălțime",
  Polish: "źródło żółć",
  Czech: "příliš žluťoučký",
  Greek: "Αθήνα ώρα",
  Russian: "Йод и ёлка",
};
// Here a letter has two accents, which only the complete files hold together.
const complete = { ...names, Vietnamese: "Tiếng Việt ở phố" };

// These letters stand in another part of the font than the same letters without an accent. Firefox takes the
// letter from the one and the accent from the system, whatever the parts say they have.
const apartInFirefox = ["Romanian", "Polish", "Czech"];

export default async function (page, origin) {
  await page.goto(`${origin}/example-typography.html`);
  await page.locator("#sample").evaluate((el) => {
    el.style.cssText = "display:inline-block;padding:8px;font-size:32px";
  });
  const inParts = { ...names };
  if (isFirefox) for (const language of apartInFirefox) delete inParts[language];
  await looksTheSame(page, "fonts.css", inParts);
  // A page without scripts never says that a stylesheet has arrived, so this asks for it.
  const link = page.locator('link[href*="/fonts"]');
  await link.evaluate((el) => {
    el.href = "./fonts-complete.css";
  });
  await until(
    () => link.evaluate((el) => Boolean(el.sheet?.href?.endsWith("/fonts-complete.css"))),
    true,
    "fonts-complete.css never arrives",
  );
  await looksTheSame(page, "fonts-complete.css", complete);
}

async function looksTheSame(page, sheet, languages) {
  const name = page.locator("#sample");
  const picture = async (text, weight, family = "") => {
    await name.evaluate(
      (el, { text, weight, family }) => {
        el.textContent = text;
        el.style.fontWeight = weight;
        el.style.fontFamily = family;
      },
      { text, weight, family },
    );
    await fonts(page);
    return (await name.screenshot({ animations: "disabled" })).toString("base64");
  };
  for (const weight of ["400", "600", "700"])
    for (const [language, text] of Object.entries(languages)) {
      const where = `${sheet}, ${language}, ${weight}`;
      const [whole, apart] = [text.normalize("NFC"), text.normalize("NFD")];
      assert.notEqual(whole, apart, `${where}: no accent stands alone`);
      const typed = await picture(whole, weight);
      // Whatever our font lacks looks different with another font behind it.
      for (const behind of ["serif", "monospace"])
        assert.ok(
          (await picture(whole, weight, `"JSY Plex", ${behind}`)) === typed,
          `${where}: a letter comes from another font`,
        );
      await until(
        async () => (await picture(apart, weight)) === typed,
        true,
        `${where}: a letter whose accent stands alone looks different`,
      );
    }
}
