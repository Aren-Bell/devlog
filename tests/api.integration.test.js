import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { app } from "../src/app.js";
import { models, StudySession, Note } from "../src/models/index.js";
import { seedPath } from "../src/scripts/seed-path.js";
import { today } from "../src/utils/validation.js";

const dbName = `devlog_test_${Date.now()}`;
let connected = false;
const api = request(app);
let checks = 0;
async function call(method, url, body, status = 200) {
  const response = await api[method]("/api" + url).send(body);
  assert.equal(
    response.status,
    status,
    `${method} ${url}: ${JSON.stringify(response.body)}`,
  );
  checks++;
  return response.body.data;
}
try {
  await connectDatabase({ dbName });
  connected = true;
  await Promise.all(models.map((model) => model.init()));
  const template = await seedPath();
  await seedPath();
  assert.equal((await call("get", "/paths?type=template")).length, 1);
  await call("get", "/health");
  const tag = await call("post", "/tags", { name: "Test tag" }, 201);
  await call("post", "/tags", { name: "TEST TAG" }, 409);
  const input = {
    title: "Test note",
    tagId: tag.id,
    studyDate: today(),
    durationSeconds: 180,
    content: "Test",
    understanding: "perlu_latihan",
  };
  const note = await call("post", "/notes", input, 201);
  assert.equal((await call("get", `/notes?tagId=${tag.id}`)).length, 1);
  assert.equal((await call("get", "/notes?untagged=true")).length, 0);
  await call("get", "/notes?understanding=perlu_latihan");
  await call("patch", `/notes/${note.id}`, { durationSeconds: 240 });
  assert.equal((await call("get", `/notes/${note.id}`)).durationSeconds, 240);
  await call("post", "/notes", { ...input, durationSeconds: -1 }, 400);
  await call("post", "/notes", { ...input, title: " " }, 400);
  await call("post", "/notes", { ...input, title: { $ne: null } }, 400);
  await call("patch", `/notes/${note.id}`, {}, 400);
  await call("get", "/notes/abc", undefined, 400);
  await call("get", "/notes/000000000000000000000099", undefined, 404);
  await call("get", `/notes?tagId=${tag.id}&untagged=true`, undefined, 400);
  await call("patch", `/notes/${note.id}`, { _id: note.id }, 400);
  await call("delete", `/tags/${tag.id}`);
  assert.equal((await call("get", `/notes/${note.id}`)).tagId, null);

  const path = await call(
    "post",
    "/paths",
    {
      title: "Custom path",
      deadline: today(),
      steps: [{ title: "First", goal: "Understand basics" }],
    },
    201,
  );
  await call("patch", `/paths/${path.id}`, {
    steps: [{ title: "Replaced", goal: "New goal" }],
  });
  const currentPath = await call("get", `/paths/${path.id}`);
  const stepId = currentPath.steps[0].id;
  const session = await call(
    "post",
    "/sessions",
    { pathId: path.id, stepId },
    201,
  );
  await call("post", "/sessions", { title: "Second" }, 409);
  await call(
    "patch",
    `/paths/${path.id}`,
    { steps: [{ title: "Changed", goal: "No" }] },
    409,
  );
  await call("patch", `/paths/${path.id}/steps/${stepId}`, {
    title: "Renamed",
    goal: "New goal",
  });
  await call("patch", `/sessions/${session.id}/heartbeat`, {});
  await call("patch", `/sessions/${session.id}/pause`, {});
  await call("patch", `/sessions/${session.id}/pause`, {});
  await call("patch", `/sessions/${session.id}/resume`, {});
  await call("delete", `/paths/${path.id}`, undefined, 409);
  await call("patch", `/sessions/${session.id}/pause`, {});
  await StudySession.updateOne(
    { _id: session.id },
    { $set: { elapsedSeconds: 90 } },
  );
  const finished = await call("post", `/sessions/${session.id}/finish`, {
    understanding: "sudah_paham",
    content: "Finished",
  });
  assert.equal(finished.title, "Replaced");
  assert.equal(finished.durationSeconds, 90);
  const [again, concurrent] = await Promise.all([
    call("post", `/sessions/${session.id}/finish`, {
      understanding: "sudah_paham",
    }),
    call("post", `/sessions/${session.id}/finish`, {
      understanding: "sudah_paham",
    }),
  ]);
  assert.equal(again.id, finished.id);
  assert.equal(concurrent.id, finished.id);
  assert.equal(await Note.countDocuments({ sessionId: session.id }), 1);
  assert.equal(
    (await call("get", `/paths/${path.id}`)).steps[0].completed,
    false,
  );
  await call("patch", `/paths/${path.id}/steps/${stepId}`, { completed: true });
  await call("patch", `/notes/${finished.id}`, { tagId: null }, 409);

  const followed = await call("post", `/paths/${template.id}/start`, {}, 201);
  assert.equal(
    (await call("post", `/paths/${template.id}/start`, {})).id,
    followed.id,
  );
  await call("patch", `/paths/${followed.id}`, { description: "No" }, 409);
  await call("delete", `/paths/${template.id}`, undefined, 409);
  const event = await call(
    "post",
    "/events",
    { title: "Test event", date: today(), type: "deadline" },
    201,
  );
  await call("get", `/events?month=${today().slice(0, 7)}&type=deadline`);
  await call("get", `/events/${event.id}`);
  await call("patch", `/events/${event.id}`, { title: "Updated event" });
  const calendar = await call("get", `/calendar?month=${today().slice(0, 7)}`);
  for (const type of ["study", "path_deadline", "deadline"])
    assert.ok(calendar.some((e) => e.type === type));
  const dashboard = await call("get", "/dashboard");
  assert.ok(
    !dashboard.upcomingDeadlines.some((e) => e.id === path.id),
    "Completed path must not appear as upcoming",
  );
  await call("get", "/calendar?month=2026-99", undefined, 400);

  const free = await call("post", "/sessions", { title: "Free" }, 201);
  const at = new Date(Date.now() - 10 * 60 * 1000);
  await StudySession.updateOne(
    { _id: free.id },
    { $set: { runningSince: new Date(at - 120000), lastHeartbeatAt: at } },
  );
  const recovered = await call("get", "/sessions/active");
  assert.equal(recovered.status, "paused");
  assert.equal(recovered.elapsedSeconds, 120);
  await call("patch", `/sessions/${free.id}/heartbeat`, {});
  assert.equal((await call("get", "/sessions/active")).status, "paused");
  await call("delete", `/sessions/${free.id}`);
  await call("delete", `/paths/${path.id}`);
  const preserved = await call("get", `/notes/${finished.id}`);
  assert.equal(preserved.tagId, null);
  assert.equal(preserved.pathId, null);
  await mongoose.disconnect();
  connected = false;
  await connectDatabase({ dbName });
  connected = true;
  assert.equal(
    (await call("get", `/notes/${note.id}`)).durationSeconds,
    240,
    "Data must persist across reconnect",
  );
  await mongoose.disconnect();connected=false;
  await call('get','/notes',undefined,500);
  await connectDatabase({dbName});connected=true;
  const malformed = await api
    .post("/api/notes")
    .set("Content-Type", "application/json")
    .send("{");
  assert.equal(malformed.status, 400);
  checks++;
  await call("delete", `/events/${event.id}`);
  await call("delete", `/notes/${note.id}`);
  await call("get", `/notes/${note.id}`, undefined, 404);
  console.log(
    `PASS: ${checks} API requests; CRUD, parameters, validation, transactions, sessions, calendar, persistence.`,
  );
} finally {
  if (connected) {
    assert.ok(
      mongoose.connection.name === dbName && dbName.startsWith("devlog_test_"),
    );
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
}
