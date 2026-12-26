import express from "express";

function toTodo(row) {
  return { id: row.id, title: row.title, completed: row.completed === 1 };
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function createApp(db) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", async (_req, res) => {
    await db.get("SELECT 1");
    res.json({ status: "ok" });
  });

  app.get("/api/todos", async (_req, res) => {
    const rows = await db.all(
      "SELECT id, title, completed FROM todos ORDER BY id",
    );
    res.json(rows.map(toTodo));
  });

  app.post("/api/todos", async (req, res) => {
    if (!isObject(req.body) || typeof req.body.title !== "string") {
      return res.status(400).json({ error: "title must be a string" });
    }

    const title = req.body.title.trim();
    if (!title) {
      return res.status(400).json({ error: "title must not be empty" });
    }

    const result = await db.run("INSERT INTO todos (title) VALUES (?)", title);
    const row = await db.get(
      "SELECT id, title, completed FROM todos WHERE id = ?",
      result.lastID,
    );
    res.status(201).json(toTodo(row));
  });

  app.patch("/api/todos/:id", async (req, res) => {
    if (!isObject(req.body)) {
      return res.status(400).json({ error: "request body must be an object" });
    }

    const fields = Object.keys(req.body);
    if (
      fields.length === 0 ||
      fields.some((field) => !["title", "completed"].includes(field))
    ) {
      return res.status(400).json({ error: "provide title and/or completed" });
    }

    const updates = [];
    const values = [];
    if (Object.hasOwn(req.body, "title")) {
      if (typeof req.body.title !== "string" || !req.body.title.trim()) {
        return res.status(400).json({ error: "title must not be empty" });
      }
      updates.push("title = ?");
      values.push(req.body.title.trim());
    }
    if (Object.hasOwn(req.body, "completed")) {
      if (typeof req.body.completed !== "boolean") {
        return res.status(400).json({ error: "completed must be a boolean" });
      }
      updates.push("completed = ?");
      values.push(req.body.completed ? 1 : 0);
    }

    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(404).json({ error: "todo not found" });
    }

    values.push(id);
    const result = await db.run(
      `UPDATE todos SET ${updates.join(", ")} WHERE id = ?`,
      values,
    );
    if (result.changes === 0) {
      return res.status(404).json({ error: "todo not found" });
    }

    const row = await db.get(
      "SELECT id, title, completed FROM todos WHERE id = ?",
      id,
    );
    res.json(toTodo(row));
  });

  app.delete("/api/todos/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(404).json({ error: "todo not found" });
    }

    const result = await db.run("DELETE FROM todos WHERE id = ?", id);
    if (result.changes === 0) {
      return res.status(404).json({ error: "todo not found" });
    }
    res.json({ id, deleted: true });
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
  });

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use((error, _req, res, _next) => {
    if (error.type === "entity.parse.failed") {
      return res.status(400).json({ error: "invalid JSON body" });
    }
    if (error.status === 413) {
      return res.status(413).json({ error: "request body is too large" });
    }

    console.error(error);
    res.status(500).json({ error: "internal server error" });
  });

  return app;
}
