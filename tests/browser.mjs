import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { chromium, firefox, webkit } from "playwright";

/** BROWSER=firefox runs the same checks in Firefox, BROWSER=webkit in the engine of Safari. */
const { BROWSER: chosen = "chromium" } = process.env;
export const browserType = { chromium, firefox, webkit }[chosen];
if (!browserType) throw new Error(`BROWSER is chromium, firefox or webkit, not ${chosen}`);
const local = process.env.PATH.split(delimiter)
  .map((folder) => join(folder, "chromium-browser"))
  .find((path) => existsSync(path));
/** Starts the browser of this run. CHROMIUM_PATH names another Chromium than the one of Playwright. */
export const launch = (options) =>
  browserType.launch({
    executablePath: isChromium
      ? process.env.CHROMIUM_PATH || (process.env.GITHUB_ACTIONS ? undefined : local)
      : undefined,
    ...options,
  });
export const isFirefox = browserType === firefox;
export const isChromium = browserType === chromium;
export const isWebKit = browserType === webkit;
/**
 * Safari has no colours of the system for a whole page. Playwright only lets the question for them answer yes there, and
 * the page keeps its own. So what these colours have to look like is asked in Chromium and Firefox.
 */
export function forces(what) {
  if (isWebKit) console.log(`left out: ${what}, in the colours of the system`);
  return !isWebKit;
}
/** A page under a finger. Playwright shows Firefox as a small window that can be touched, not as a phone. */
export const phone = isFirefox ? { hasTouch: true } : { hasTouch: true, isMobile: true };
/** Only Chromium asks before a page writes to the clipboard. The others ask nobody, and Playwright knows no permission. */
export const permissions = isChromium ? ["clipboard-read", "clipboard-write"] : [];

/**
 * What Firefox says about itself and not about the page. Each text stands here with its cause, so that every other
 * warning still ends a check.
 */
const ownWords = [
  // The reader went on before a font had arrived. This number means that the page was left.
  /downloadable font: download failed .*status=2152398850 /,
  // A player from elsewhere may ask for "autoplay". Firefox has another way to decide about it.
  /Permissions Policy: Skipping unsupported feature name/,
  // Firefox scrolls to the chosen entry of a select with several choices while the page still loads.
  /Layout was forced before the page was fully loaded/,
  // The movement from one page to the next plays on the new page. Firefox ends it on the one that was left
  // and writes that down there.
  /Skipped ViewTransition due to document being hidden/,
  // The reader went on while a script was still on its way. A script that is missing answers with its number,
  // and every answer of that kind ends the check by itself.
  /Loading failed for the <script> with source/,
  // A script marks in the contents where the reader is. Firefox takes every such change for one that places
  // something by the scroll. Nothing is placed by it.
  /This site appears to use a scroll-linked positioning effect/,
  // The guide has a button that breaks its film on purpose, with this one clip. Every other film that can't be
  // read still ends the check.
  /Media resource data:video\/webm;base64,AA== could not be decoded/,
  // The checks go from page to page without a press of a button. On a slow computer Firefox takes their server for
  // one that only passes readers on, and says so about its address. A reader who presses a link never gets there.
  /“127\.0\.0\.1” has been classified as a bounce tracker/,
];
// WebKit hands the address of a film to its player and calls that a failure. A file that is missing answers with its
// number, and that still ends the check.
const handedOver = "Failed to load resource: Plug-in handled load";
export const saysOfItself = (words) =>
  (isFirefox && ownWords.some((own) => own.test(words))) || (isWebKit && words === handedOver);

/** A finger that rests, moves or is called back can be played in Chromium only. Elsewhere the run says what it left out. */
export function plays(what) {
  if (!isChromium) console.log(`left out: ${what}`);
  return isChromium;
}
