/**
 * A tiny, generic "JSON file as a database" helper.
 *
 * Why this file exists
 * --------------------
 * KeshavSoft's own `appointment-notifier-v1` reads and writes its JSON data
 * inline inside each route handler (see `http/v3/api/v1/clinics/handlers/*.js`).
 * That is fine for a demo, but it has two problems once two buttons are pressed
 * at nearly the same moment:
 *
 *   1. Lost updates - two handlers read the same snapshot, both write, and the
 *      first write silently disappears.
 *   2. Torn files - a crash halfway through `writeFile` leaves invalid JSON and
 *      the app can never start again.
 *
 * This module fixes both while keeping the same "it's just a JSON file" model:
 *
 *   - every mutation runs through `update()`, which serialises callers on a
 *     promise chain, so reads and writes can never interleave;
 *   - writes go to a temporary file first and are then renamed over the real
 *     one, which is atomic on every mainstream file system.
 */

import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const createJsonFileStore = ({ filePath, defaultValue }) => {
  /**
   * The tail of the mutation queue. Each `update()` call appends itself here,
   * so operation N+1 only starts after operation N has finished writing.
   */
  let queue = Promise.resolve();

  /** Reads the file, recreating it from `defaultValue` if it is missing. */
  const read = async () => {
    try {
      const raw = await readFile(filePath, "utf8");
      return JSON.parse(raw);
    } catch (error) {
      if (error.code === "ENOENT") {
        await write(defaultValue);
        return structuredClone(defaultValue);
      }
      throw error;
    }
  };

  /** Atomic write: temp file -> rename. A reader never sees a half-written file. */
  const write = async (value) => {
    const temporaryPath = `${filePath}.tmp`;
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
    await rename(temporaryPath, filePath);
    return value;
  };

  /**
   * The only safe way to change the file.
   *
   * @param {(current: object) => object | Promise<object>} mutator
   *        Receives the current contents and returns the new contents.
   * @returns the value returned by the mutator, after it has been persisted.
   */
  const update = (mutator) => {
    const run = async () => {
      const current = await read();
      const next = await mutator(current);
      await write(next);
      return next;
    };

    // Chain onto the queue, and keep the queue alive even if this call throws.
    const result = queue.then(run, run);
    queue = result.catch(() => {});
    return result;
  };

  return { read, write, update };
};

export { createJsonFileStore };
export default createJsonFileStore;
