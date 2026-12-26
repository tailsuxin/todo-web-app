import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { open } from "sqlite";

const backendDirectory = fileURLToPath(new URL("../", import.meta.url));
const defaultDatabasePath = resolve(backendDirectory, ".data/todos.sqlite");

function normalizeParams(args) {
  return args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
}

class NodeSqliteDriver {
  constructor(filename, callback) {
    try {
      this.db = new DatabaseSync(filename);
      queueMicrotask(() => callback(null));
    } catch (error) {
      queueMicrotask(() => callback(error));
    }
  }

  run(sql, ...args) {
    const callback = args.pop();
    try {
      const result = this.db.prepare(sql).run(...normalizeParams(args));
      callback.call(
        {
          lastID: Number(result.lastInsertRowid),
          changes: Number(result.changes),
        },
        null,
      );
    } catch (error) {
      callback(error);
    }
    return this;
  }

  get(sql, ...args) {
    const callback = args.pop();
    try {
      callback(null, this.db.prepare(sql).get(...normalizeParams(args)));
    } catch (error) {
      callback(error);
    }
    return this;
  }

  all(sql, ...args) {
    const callback = args.pop();
    try {
      callback(null, this.db.prepare(sql).all(...normalizeParams(args)));
    } catch (error) {
      callback(error);
    }
    return this;
  }

  exec(sql, callback) {
    try {
      this.db.exec(sql);
      callback(null);
    } catch (error) {
      callback(error);
    }
    return this;
  }

  close(callback) {
    try {
      this.db.close();
      callback(null);
    } catch (error) {
      callback(error);
    }
  }
}

export async function initializeDatabase(db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1))
    )
  `);
}

export async function openDatabase(
  filename = process.env.TODO_DB_PATH || defaultDatabasePath,
) {
  if (filename !== ":memory:") {
    await mkdir(dirname(resolve(filename)), { recursive: true });
  }

  const db = await open({ filename, driver: NodeSqliteDriver });
  await initializeDatabase(db);
  return db;
}
