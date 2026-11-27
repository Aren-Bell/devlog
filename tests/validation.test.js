import test from "node:test";
import assert from "node:assert/strict";
import { date, fields, id, monthRange } from "../src/utils/validation.js";
import { elapsedAt } from "../src/services/sessions.js";

test("reject malformed ids, invalid dates, unknown fields and operator injection", () => {
  for (const value of ["abc", {}, null]) assert.throws(() => id(value));
  for (const value of ["2026-02-30", "2026-13-01", "not-a-date", {}])
    assert.throws(() => date(value));
  assert.equal(date("2024-02-29"), "2024-02-29");
  assert.throws(() => fields({ $set: {} }, ["title"]));
  assert.throws(() => fields({}, ["title"]));
  assert.equal(monthRange("2026-12").end, "2027-01-01");
  assert.throws(() => monthRange("2026-99"));
});
test("stopwatch accumulates active seconds and excludes paused time", () => {
  const start = new Date("2026-11-27T00:00:00Z");
  assert.equal(
    elapsedAt(
      { status: "running", elapsedSeconds: 30, runningSince: start },
      new Date(start.getTime() + 7500),
    ),
    37,
  );
  assert.equal(
    elapsedAt(
      { status: "paused", elapsedSeconds: 30, runningSince: start },
      new Date(start.getTime() + 7500),
    ),
    30,
  );
});
