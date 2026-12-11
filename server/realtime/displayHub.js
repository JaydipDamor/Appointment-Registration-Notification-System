/**
 * The broadcast hub: one place that knows every connected browser.
 *
 * Message contract (server -> browser). Every message is a JSON object whose
 * `type` field names it, because that is exactly what KeshavSoft's
 * `ws-primitive-bindings` routes on in the browser:
 *
 *   { "type": "state",  appointments, current, counts, updatedAt }
 *       A full snapshot. Sent on connect (so a refreshed display instantly
 *       recovers) and after every change.
 *
 *   { "type": "called", appointment, announcedAt }
 *       A new patient has just been called. Only this message makes the
 *       display play its chime, so re-rendering never produces a false alarm.
 *
 *   { "type": "error",  message }
 *       Something went wrong server-side.
 */

import { getSnapshot } from "../store/appointmentRepository.js";

const createDisplayHub = () => {
  /** Every open socket, with the role/screen label it announced on connect. */
  const clients = new Set();

  const isOpen = (socket) => socket.readyState === socket.OPEN;

  const sendTo = (socket, message) => {
    if (!isOpen(socket)) return false;
    socket.send(JSON.stringify(message));
    return true;
  };

  /** Sends one message to every live socket and prunes the dead ones. */
  const broadcast = (message) => {
    let delivered = 0;

    for (const client of clients) {
      if (isOpen(client.socket)) {
        sendTo(client.socket, message);
        delivered += 1;
      } else {
        clients.delete(client);
      }
    }

    return delivered;
  };

  const add = (socket, meta = {}) => {
    const client = { socket, ...meta, connectedAt: new Date().toISOString() };
    clients.add(client);
    return client;
  };

  const remove = (client) => clients.delete(client);

  /** Reads the current snapshot once and pushes it to everybody. */
  const broadcastState = async () => broadcast({ type: "state", ...(await getSnapshot()) });

  /** Announces a newly called appointment, then follows with a fresh snapshot. */
  const broadcastCall = async (appointment) => {
    broadcast({ type: "called", appointment, announcedAt: new Date().toISOString() });
    return broadcastState();
  };

  const stats = () => ({
    connected: clients.size,
    screens: [...clients].map(({ role, screen, connectedAt }) => ({ role, screen, connectedAt }))
  });

  return { add, remove, sendTo, broadcast, broadcastState, broadcastCall, stats };
};

/**
 * One hub per process. Exported as a ready-made instance because the HTTP
 * handlers and the WebSocket server must share the same client list.
 */
const displayHub = createDisplayHub();

export { createDisplayHub };
export default displayHub;
