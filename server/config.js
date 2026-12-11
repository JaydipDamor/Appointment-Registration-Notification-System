/**
 * Single place where every environment-dependent value is resolved.
 *
 * Nothing else in the codebase reads `process.env` directly, so a reviewer can
 * answer "what can I configure?" by reading this one file.
 */

import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

/** Absolute path of the repository root (this file lives in `<root>/server/`). */
const projectRoot = fileURLToPath(new URL("..", import.meta.url));

const config = {
  projectRoot,

  /** Hosts like Render inject PORT; 3000 is the local default. */
  port: Number(process.env.PORT) || 3000,

  /** Render needs 0.0.0.0, otherwise the container is unreachable from outside. */
  host: process.env.HOST || "0.0.0.0",

  /**
   * The JSON file that acts as our database (assessment requirement).
   * `APPOINTMENTS_FILE` overrides it, which is how the test suite runs against
   * a throwaway file instead of your real queue.
   */
  dataFile: process.env.APPOINTMENTS_FILE
    ? resolve(process.env.APPOINTMENTS_FILE)
    : fileURLToPath(new URL("../data/appointments.json", import.meta.url)),

  /** Browser assets. */
  publicDir: "./public",

  /**
   * Browser-side KeshavSoft packages are served straight out of node_modules
   * under this URL prefix, so the pages import the exact installed versions.
   */
  vendorDir: "./node_modules",
  vendorPrefix: "/vendor",

  /** WebSocket endpoint used by both interfaces. */
  webSocketPath: "/ws"
};

export default config;
