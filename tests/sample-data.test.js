import test from "node:test";
import assert from "node:assert/strict";
import { sampleData } from "../public/js/data/sample-data.js";
import { Tag, Note, LearningPath, CalendarEvent } from "../src/models/index.js";

test("demo data has stable unique ids, valid references and varied filters", async () => {
  const data = sampleData(new Date("2026-11-28T05:00:00Z"));
  assert.deepEqual(Object.fromEntries(Object.entries(data).map(([key, list]) => [key, list.length])), { tags: 6, notes: 18, paths: 3, events: 12 });
  const ids = Object.values(data).flat().map((record) => record.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(sampleData(new Date("2026-11-29T05:00:00Z")).notes.map((record) => record.id), data.notes.map((record) => record.id));
  const tags = new Set(data.tags.map((tag) => tag.id));
  assert.ok(data.notes.every((note) => note.studyDate <= "2026-11-28" && (!note.tagId || tags.has(note.tagId))));
  assert.equal(new Set(data.notes.map((note) => note.understanding)).size, 3);
  assert.ok(data.notes.some((note) => !note.tagId));
  assert.equal(new Set(data.events.map((event) => event.type)).size, 2);
  for (const [key, Model] of [["tags", Tag], ["notes", Note], ["paths", LearningPath], ["events", CalendarEvent]]) {
    for (const record of data[key]) {
      const { id, sample, ...fields } = record;
      if (key === "tags") fields.nameKey = fields.name.toLocaleLowerCase("id");
      if (key === "paths") fields.steps = fields.steps.map(({ id, ...step }) => ({ _id: id, ...step }));
      await new Model({ _id: id, ...fields }).validate();
    }
  }
});
