import assert from "node:assert/strict";
import { once } from "node:events";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { previewServer } from "../scripts/serve.mjs";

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

// Firefox jumps only within what it has loaded when a film does not show its index first. On a slow connection
// the chapter at 0:13 then opened at 0:04.
test("each film of the guide shows its index before its first picture", () => {
  const folder = new URL("../docs/films/", import.meta.url);
  const films = readdirSync(folder).filter((name) => name.endsWith(".webm"));
  assert.ok(films.length);
  for (const name of films) {
    const bytes = readFileSync(new URL(name, folder));
    const segment = parts(bytes).find(({ id }) => id === "18538067");
    const inside = parts(bytes, segment.start, segment.end);
    const [index, cluster] = ["1c53bb6b", "1f43b675"].map((id) =>
      inside.findIndex((one) => one.id === id),
    );
    assert.ok(
      index >= 0 && index < cluster,
      `${name}: the index is part ${index}, a picture part ${cluster}`,
    );
    // Every place in the index is a distance from the start of the segment, and pictures begin there.
    const within = (list, id) =>
      list.filter((one) => one.id === id).flatMap(({ start, end }) => parts(bytes, start, end));
    const places = within(within(within(inside, "1c53bb6b"), "bb"), "b7").filter(
      ({ id }) => id === "f1",
    );
    const begins = inside.filter(({ id }) => id === "1f43b675").map(({ at }) => at - segment.start);
    assert.deepEqual(
      places.map(({ start, end }) => bytes.readUIntBE(start, end - start)),
      begins,
      name,
    );
  }
});

/** The parts of a film, each with its kind and where its content begins and ends. */
function parts(bytes, from = 0, to = bytes.length) {
  const found = [];
  for (let at = from; at < to; at = found.at(-1).end) {
    const kind = Math.clz32(bytes[at]) - 23;
    const size = at + kind;
    const length = Math.clz32(bytes[size]) - 23;
    const start = size + length;
    const end = start + (bytes.readUIntBE(size, length) - 2 ** (7 * length));
    assert.ok(length <= 6 && end <= to, `The part at ${at} does not fit`);
    found.push({ id: bytes.toString("hex", at, size), at, start, end });
  }
  return found;
}

test("the guide sends a file of a kind that it does not know, and goes on", async (t) => {
  const files = new Map([
    ["letters.ttf", Buffer.from("letters")],
    ["index.html", Buffer.from("<p>Page</p>")],
  ]);
  const server = previewServer(() => files);
  t.after(() => server.close());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const file = await fetch(`${origin}/letters.ttf`, { signal: AbortSignal.timeout(5000) });
  assert.equal(file.headers.get("content-type"), "application/octet-stream");
  assert.equal(await file.text(), "letters");
  assert.equal(await (await fetch(origin)).text(), "<p>Page</p>");
});
