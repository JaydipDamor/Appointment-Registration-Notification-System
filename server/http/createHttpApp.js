/**
 * Builds the Hono application: error handling, the JSON API, the browser
 * assets, and the `/vendor` mount that exposes the installed KeshavSoft
 * browser packages to the pages.
 *
 * Hono is the same HTTP framework KeshavSoft uses in `appointment-notifier-v2`.
 */

import { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";

import config from "../config.js";
import apiRoutes from "./api/routes.js";
import { AppointmentError } from "../store/appointmentRepository.js";

const createHttpApp = () => {
  const app = new Hono();

  /* ---------------------------------------------------------- the API -- */

  app.route("/api", apiRoutes);

  /** Liveness probe - useful on Render and for a quick "is it up?" check. */
  app.get("/healthz", (c) => c.json({ ok: true, uptime: process.uptime() }));

  /* ------------------------------------------- KeshavSoft browser libs -- */

  /**
   * The pages import packages such as `@keshavsoft/json-to-dom` by bare name.
   * An import map in each HTML file points those names here, and this route
   * serves the exact files npm installed - no bundler, no CDN, no drift
   * between `package.json` and what the browser actually runs.
   */
  app.use(
    `${config.vendorPrefix}/*`,
    serveStatic({
      root: config.vendorDir,
      rewriteRequestPath: (path) => path.replace(config.vendorPrefix, "")
    })
  );

  /* ------------------------------------------------------ the two UIs -- */

  app.use("/*", serveStatic({ root: config.publicDir }));

  /* ------------------------------------------------ error translation -- */

  app.notFound((c) => c.json({ ok: false, error: "Not found." }, 404));

  app.onError((error, c) => {
    // Expected, user-facing problems carry their own status code.
    if (error instanceof AppointmentError) {
      return c.json({ ok: false, error: error.message, details: error.details }, error.status);
    }

    // A malformed JSON body throws before our code runs.
    if (error instanceof SyntaxError) {
      return c.json({ ok: false, error: "Request body is not valid JSON." }, 400);
    }

    console.error("[http] unhandled error:", error);
    return c.json({ ok: false, error: "Unexpected server error." }, 500);
  });

  return app;
};

export { createHttpApp };
export default createHttpApp;
