/**
 * Orchestrator for the Registration / Doctor interface.
 *
 * It does three things and nothing else:
 *   1. bind DOM events   - dom.bindings.json   + dom.actions.js
 *   2. bind WS messages  - ws.bindings.json    + ws.actions.js
 *   3. paint a first frame from REST, so the page is useful even if the
 *      socket is slow to open
 *
 * This "blueprint JSON + actions module + one orchestrator" shape is the
 * 3-file standard documented by KeshavSoft's primitive-binding packages.
 */

import { bindEvents } from "dom-primitive-bindings";

import connectRealtime from "../shared/realtime.js";
import apiClient from "../shared/apiClient.js";
import { renderSnapshot, renderConnection } from "./render.js";

import domBindings from "./dom.bindings.json" with { type: "json" };
import domActions from "./dom.actions.js";
import wsBindings from "./ws.bindings.json" with { type: "json" };
import wsActions from "./ws.actions.js";

/* 1 - one listener per event type on #app, delegated to named actions. */
bindEvents("app", domBindings, domActions);

/* 2 - live updates, with automatic reconnection. */
connectRealtime({
  bindings: wsBindings,
  actions: wsActions,
  role: "doctor",
  screen: "registration",
  onStatus: renderConnection
});

/* 3 - first paint from REST; the socket's own snapshot replaces it moments later. */
apiClient.displayState()
  .then(renderSnapshot)
  .catch((error) => console.error("[registration] initial load failed:", error));
