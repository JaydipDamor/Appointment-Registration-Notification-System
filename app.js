/**
 * Entry point / composition root.
 *
 * Reading this file top to bottom tells you the whole runtime story:
 *   1. build the Hono HTTP app  (REST API + static pages)
 *   2. start it on the configured port
 *   3. attach the WebSocket server to that same HTTP server
 *
 * Start with:  npm start
 */

import { serve } from "@hono/node-server";

import config from "./server/config.js";
import createHttpApp from "./server/http/createHttpApp.js";
import attachWebSocketServer from "./server/realtime/attachWebSocketServer.js";

const httpServer = serve({
  fetch: createHttpApp().fetch,
  port: config.port,
  hostname: config.host
});

// Commands arrive over REST; every change is pushed back out over this socket.
attachWebSocketServer(httpServer);

httpServer.on("error", (error) => {
  // The usual cause is another copy of this app already running.
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${config.port} is already in use.`);
    console.error("Stop the other process, or start this one on a different port:");
    console.error("  PORT=3001 npm start");
    process.exit(1);
  }
  throw error;
});

httpServer.on("listening", () => {
  const base = `http://localhost:${config.port}`;
  console.log("Appointment Registration & Notification System");
  console.log(`  Registration / Doctor : ${base}/registration/`);
  console.log(`  Display screen        : ${base}/display/`);
  console.log(`  REST API              : ${base}/api/v1/appointments`);
  console.log(`  WebSocket             : ws://localhost:${config.port}${config.webSocketPath}`);
});
