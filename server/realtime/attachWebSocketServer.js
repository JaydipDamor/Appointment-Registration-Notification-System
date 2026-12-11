/**
 * Attaches a plain WebSocket server to the already-running Node HTTP server.
 *
 * We use the native WebSocket protocol (via the `ws` package) rather than
 * Socket.IO because the browser side is wired with KeshavSoft's
 * `ws-primitive-bindings`, which binds to a standard `WebSocket` object.
 * One protocol, no client-side shim.
 */

import { WebSocketServer } from "ws";

import config from "../config.js";
import displayHub from "./displayHub.js";
import { getSnapshot } from "../store/appointmentRepository.js";

const attachWebSocketServer = (httpServer) => {
  // `noServer: true` lets Hono keep serving normal HTTP on the same port; we
  // only hijack requests whose path matches our WebSocket endpoint.
  const webSocketServer = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request, socket, head) => {
    const { pathname, searchParams } = new URL(request.url, `http://${request.headers.host}`);

    if (pathname !== config.webSocketPath) {
      socket.destroy();
      return;
    }

    webSocketServer.handleUpgrade(request, socket, head, (ws) => {
      webSocketServer.emit("connection", ws, {
        // Optional labels so several display screens can identify themselves:
        //   ws://host/ws?role=display&screen=lobby
        role: searchParams.get("role") ?? "unknown",
        screen: searchParams.get("screen") ?? "main"
      });
    });
  });

  webSocketServer.on("connection", async (socket, meta) => {
    const client = displayHub.add(socket, meta);

    // Recovery after a browser refresh: the very first thing a new socket
    // receives is the complete current state, so the screen is never blank.
    try {
      displayHub.sendTo(socket, { type: "state", ...(await getSnapshot()) });
    } catch (error) {
      displayHub.sendTo(socket, { type: "error", message: error.message });
    }

    socket.on("close", () => displayHub.remove(client));
    socket.on("error", () => displayHub.remove(client));
  });

  return webSocketServer;
};

export { attachWebSocketServer };
export default attachWebSocketServer;
