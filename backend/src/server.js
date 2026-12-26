import { createApp } from "./app.js";
import { openDatabase } from "./database.js";

const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

const db = await openDatabase();
const server = createApp(db).listen(port, () => {
  console.log(`Todo API listening at http://localhost:${port}`);
});

async function shutdown() {
  server.close(async (error) => {
    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
    await db.close();
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
