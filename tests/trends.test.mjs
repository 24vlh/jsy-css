import assert from "node:assert/strict";
import test from "node:test";
import { describeSeries, trend } from "../scripts/trends.mjs";

test("missing periods preserve time and do not enter the mean", () => {
  const series = describeSeries([0, 2, null, 4, 2], 4);
  assert.equal(series.count, 4);
  assert.equal(series.mean, 2);
  assert.equal(series.peak, 3);
  assert.deepEqual(series.segments, [
    [
      { x: 0, y: 100 },
      { x: 25, y: 50 },
    ],
    [
      { x: 75, y: 0 },
      { x: 100, y: 50 },
    ],
  ]);
  assert.deepEqual(series.points[2], { x: 50, y: null });
});

test("zero and isolated readings remain distinct from an absent report", () => {
  const report = { name: "Cache", unit: "GB", scale: 8 };
  const empty = trend({ ...report, values: [null, null] });
  assert.match(empty, /No readings/);
  assert.doesNotMatch(empty, /svg|Mean|Peak/);
  const single = trend({ ...report, values: [null, 0, null] });
  assert.match(single, /Mean <strong>0.0 GB/);
  assert.match(single, /cx="50%" cy="100%"/);
  assert.doesNotMatch(single, /jsy-trend__line/);
  assert.match(single, /1 of 3 readings/);
});

test("reject invalid samples before rendering a misleading graph", () => {
  for (const bad of [NaN, Infinity, -1, 65, undefined])
    assert.throws(() => describeSeries([1, bad], 64), RangeError);
  for (const scale of [0, NaN, -1]) assert.throws(() => describeSeries([0, 0], scale), RangeError);
  assert.throws(() => describeSeries([1], 2), RangeError);
});
