import assert from "node:assert/strict";

/**
 * Opens a page of the guide as somebody else would write it: the same address, with a change in its HTML.
 * The scripts of an example read the page once, at the start, so a change afterwards would come too late.
 */
export async function rewritten(page, url, change) {
  const serve = async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const body = change(before);
    assert.notEqual(body, before, "The change finds its place in the page");
    const headers = { ...response.headers(), "content-length": String(Buffer.byteLength(body)) };
    await route.fulfill({ response, headers, body });
  };
  await page.route(url, serve);
  await page.goto(url);
  await page.unroute(url, serve);
}
