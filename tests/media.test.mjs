import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { previewServer } from "../scripts/dev.mjs";

test("the guide serves native video metadata and byte ranges for seeking", async (t) => {
  const bytes = Buffer.from("0123456789");
  const files = new Map([["clip.webm", bytes]]);
  const server = previewServer(() => files);
  t.after(() => server.close());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}/clip.webm`;
  const meta = await fetch(url, { method: "HEAD" });
  assert.equal(meta.headers.get("content-type"), "video/webm");
  assert.equal(meta.headers.get("content-length"), "10");
  assert.equal(meta.headers.get("accept-ranges"), "bytes");
  assert.equal(await meta.text(), "");
  for (const [range, status, header, body] of [
    ["0-", 206, "0-9", "0123456789"],
    ["2-4", 206, "2-4", "234"],
    ["-3", 206, "7-9", "789"],
    ["8-30", 206, "8-9", "89"],
    ["10-", 416, "*", ""],
    ["-0", 416, "*", ""],
    ["0-1,4-5", 200, null, "0123456789"],
  ]) {
    const res = await fetch(url, { headers: { Range: `bytes=${range}` } });
    assert.equal(res.status, status);
    assert.equal(res.headers.get("content-range"), header && `bytes ${header}/10`);
    assert.equal(await res.text(), body);
  }
});
