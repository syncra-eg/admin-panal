import { promises as fs } from "node:fs";
import path from "node:path";
import { createSeed } from "./seed";
import type { DB } from "./types";

/**
 * TEMPORARY storage for the front-end phase: one JSON file on disk.
 *
 *   .data/db.json   (created from the seed on first run, git-ignored)
 *
 * The backend team replaces this file (and only this layer) with MySQL.
 * Pages never touch it directly: they go through the functions in ./repo.ts.
 */
const file = path.join(process.cwd(), ".data", "db.json");

let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<DB> {
  try {
    const db = JSON.parse(await fs.readFile(file, "utf8")) as DB;
    // Fill settings added after the file was created
    db.settings = { ...createSeed().settings, ...db.settings };
    return db;
  } catch {
    const db = createSeed();
    await save(db);
    return db;
  }
}

async function save(db: DB) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, file);
}

/** Read the whole database (a fresh copy). */
export function readDb(): Promise<DB> {
  return (queue = queue.then(load, load)) as Promise<DB>;
}

/** Change the database. Writes are queued, so two actions never overwrite each other. */
export function mutate<T>(change: (db: DB) => T | Promise<T>): Promise<T> {
  const run = async () => {
    const db = await load();
    const result = await change(db);
    await save(db);
    return result;
  };
  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}

/** Put the demo data back. */
export function resetDb(): Promise<void> {
  return mutate((db) => {
    Object.assign(db, createSeed());
  });
}

export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
