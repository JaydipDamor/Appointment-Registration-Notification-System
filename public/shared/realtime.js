/**
 * WebSocket connection helper, built on KeshavSoft's `ws-primitive-bindings`.
 *
 * `bindWs(socket, bindings, actions)` is the whole wiring step: a JSON array
 * declares which message types matter, a plain object supplies the behaviour,
 * and the library routes `{"type": "..."}` messages to the right action. No
 * `onmessage` switch statement anywhere in this project.
 *
 * This module adds the one thing a kiosk screen also needs: it reconnects
 * automatically, because a waiting-room display may run unattended for hours
 * and free hosting tiers drop idle sockets.
 */

import { bindWs } from "ws-primitive-bindings";

/** Builds ws:// or wss:// from the page's own origin, so it works anywhere. */
const buildSocketUrl = ({ role = "client", screen = "main" } = {}) => {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const query = new URLSearchParams({ role, screen });
  return `${protocol}//${window.location.host}/ws?${query}`;
};

const RECONNECT_MIN_MS = 1000;
const RECONNECT_MAX_MS = 15000;

/**
 * Connects and keeps the connection alive.
 *
 * @param {object}   options
 * @param {Array}    options.bindings  the bindings.json contents
 * @param {object}   options.actions   the actions.js exports
 * @param {string}   options.role      label sent to the server (doctor/display)
 * @param {string}   options.screen    label for multi-screen setups
 * @param {Function} options.onStatus  called with "connecting"|"online"|"offline"
 */
const connectRealtime = ({ bindings, actions, role, screen, onStatus = () => {} }) => {
  const url = buildSocketUrl({ role, screen });
  let socket = null;
  let retryDelay = RECONNECT_MIN_MS;
  let closedByUs = false;

  const open = () => {
    onStatus("connecting");
    socket = new WebSocket(url);

    // Our own lifecycle hooks sit alongside the declarative bindings; the
    // library attaches listeners rather than overwriting onopen/onclose.
    socket.addEventListener("open", () => {
      retryDelay = RECONNECT_MIN_MS;
      onStatus("online");
    });

    socket.addEventListener("close", () => {
      onStatus("offline");
      if (!closedByUs) scheduleReconnect();
    });

    // Hand the socket to KeshavSoft's binder: bindings.json decides what runs.
    bindWs(socket, bindings, actions);
  };

  /** Exponential back-off, capped, so a long outage does not hammer the server. */
  const scheduleReconnect = () => {
    setTimeout(open, retryDelay);
    retryDelay = Math.min(retryDelay * 2, RECONNECT_MAX_MS);
  };

  open();

  return {
    get socket() { return socket; },
    close: () => { closedByUs = true; socket?.close(); }
  };
};

export { connectRealtime, buildSocketUrl };
export default connectRealtime;
