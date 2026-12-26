import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";
import { openDatabase } from "../src/database.js";

let db;
let server;
let baseUrl;

before(async () => {
  db = await openDatabase(":memory:");
  server = createApp(db).listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await db?.close();
});

async function request(path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);
  return { response, body: await response.json() };
}

test("health and todo CRUD API", async () => {
  const health = await request("/api/health");
  assert.equal(health.response.status, 200);
  assert.deepEqual(health.body, { status: "ok" });

  const initialList = await request("/api/todos");
  assert.equal(initialList.response.status, 200);
  assert.deepEqual(initialList.body, []);

  const emptyTitle = await request("/api/todos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: " \t " }),
  });
  assert.equal(emptyTitle.response.status, 400);
  assert.equal(typeof emptyTitle.body.error, "string");

  const created = await request("/api/todos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: "  Buy milk  " }),
  });
  assert.equal(created.response.status, 201);
  assert.deepEqual(created.body, {
    id: 1,
    title: "Buy milk",
    completed: false,
  });

  const listed = await request("/api/todos");
  assert.deepEqual(listed.body, [created.body]);

  const invalidCompleted = await request(`/api/todos/${created.body.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ completed: "true" }),
  });
  assert.equal(invalidCompleted.response.status, 400);

  const updated = await request(`/api/todos/${created.body.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: "  Buy oat milk ", completed: true }),
  });
  assert.equal(updated.response.status, 200);
  assert.deepEqual(updated.body, {
    id: created.body.id,
    title: "Buy oat milk",
    completed: true,
  });

  const missingUpdate = await request("/api/todos/999", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ completed: false }),
  });
  assert.equal(missingUpdate.response.status, 404);
  assert.equal(typeof missingUpdate.body.error, "string");

  const deleted = await request(`/api/todos/${created.body.id}`, {
    method: "DELETE",
  });
  assert.equal(deleted.response.status, 200);
  assert.deepEqual(deleted.body, { id: created.body.id, deleted: true });

  const missingDelete = await request(`/api/todos/${created.body.id}`, {
    method: "DELETE",
  });
  assert.equal(missingDelete.response.status, 404);
  assert.equal(typeof missingDelete.body.error, "string");

  const missingRoute = await request("/api/unknown");
  assert.equal(missingRoute.response.status, 404);
  assert.equal(typeof missingRoute.body.error, "string");
});
