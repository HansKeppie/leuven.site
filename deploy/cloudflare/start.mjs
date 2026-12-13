import { spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { rename, rm, stat } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import Database from "better-sqlite3";

const remote = "http://history.internal/living.db";
const dbPath = "data/living.db";
const snapshot = dbPath + ".backup";
const response = await fetch(remote, { signal: AbortSignal.timeout(60000) });
let etag = response.headers.get("etag");
if (response.ok) {
  await pipeline(response.body, createWriteStream(snapshot));
  await rename(snapshot, dbPath);
} else if (response.status !== 404) {
  throw new Error("Could not restore city history: HTTP " + response.status);
}

const app = spawn(process.execPath, ["--import", "tsx", "server/src/main.ts"], { stdio: "inherit" });
let pending;
async function save() {
  const db = new Database(dbPath, { readonly: true, fileMustExist: true });
  try {
    await db.backup(snapshot);
    const upload = await fetch(remote, {
      method: "PUT",
      body: createReadStream(snapshot),
      duplex: "half",
      headers: {
        "content-length": String((await stat(snapshot)).size),
        ...(etag ? { "if-match": etag } : { "if-none-match": "*" }),
      },
      signal: AbortSignal.timeout(60000),
    });
    if (!upload.ok) throw new Error("City history backup: HTTP " + upload.status);
    etag = upload.headers.get("etag");
  } finally {
    db.close();
    await rm(snapshot, { force: true });
  }
}

const timer = setInterval(() => {
  pending ??= save().catch(console.error).finally(() => { pending = undefined; });
}, 60000);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => app.kill(signal));
app.once("exit", async (code, signal) => {
  clearInterval(timer);
  await pending;
  if (code === 0) await save();
  process.exitCode = code ?? (signal ? 1 : 0);
});
