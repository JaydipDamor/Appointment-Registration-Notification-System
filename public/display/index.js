/**
 * Orchestrator for the Display interface.
 *
 * Multiple screens are supported out of the box: open
 * `/display/?screen=lobby` and `/display/?screen=pharmacy` and both receive
 * the same broadcasts, each identifying itself to the server.
 */

import { bindEvents } from "dom-primitive-bindings";

import connectRealtime from "../shared/realtime.js";
import apiClient from "../shared/apiClient.js";
import { renderSnapshot, renderConnection } from "./render.js";

import domBindings from "./dom.bindings.json" with { type: "json" };
import domActions, { paintSoundButton } from "./dom.actions.js";
import wsBindings from "./ws.bindings.json" with { type: "json" };
import wsActions from "./ws.actions.js";

/** Screen label from the query string, e.g. /display/?screen=lobby */
const screen = new URLSearchParams(window.location.search).get("screen") ?? "main";
document.getElementById("screenLabel").textContent = `Screen: ${screen}`;

/* 1 - sound toggle and fullscreen. */
bindEvents("app", domBindings, domActions);
paintSoundButton();

/* 2 - live updates. The server pushes a full snapshot the moment we connect,
       which is what restores the screen after a refresh. */
connectRealtime({
  bindings: wsBindings,
  actions: wsActions,
  role: "display",
  screen,
  onStatus: renderConnection
});

/* 3 - REST fallback for the very first frame. */
apiClient.displayState()
  .then(renderSnapshot)
  .catch((error) => console.error("[display] initial load failed:", error));
