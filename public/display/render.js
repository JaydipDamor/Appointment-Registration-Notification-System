/**
 * Painting the waiting-room screen.
 *
 * Exactly as on the doctor screen, every pixel comes from a JSON spec compiled
 * by `@keshavsoft/json-to-dom`.
 */

import jsonToDom from "@keshavsoft/json-to-dom";

import { currentCallSpec, upNextSpec, summarySpec } from "./specs/displaySpecs.js";

/** Skips any region whose container is not on this page. */
const mount = (jsonSpec, targetHtmlId) => {
  if (!document.getElementById(targetHtmlId)) return null;
  return jsonToDom({ jsonSpec, targetHtmlId });
};

/** Repaints the hero only. Used when a `called` message arrives, so the
 *  "up next" list and the counters keep their last known values instead of
 *  blinking empty for the few milliseconds before the `state` message lands. */
const renderCurrentCall = (current) => mount(currentCallSpec(current ?? null), "currentCall");

/** Repaints the whole screen from a full server snapshot. */
const renderSnapshot = (snapshot) => {
  renderCurrentCall(snapshot.current ?? null);
  mount(upNextSpec(snapshot.appointments ?? []), "upNext");
  mount(summarySpec(snapshot.counts ?? {}), "summary");
};

/** Briefly flashes the hero panel so a new call is impossible to miss. */
const flashCall = () => {
  const stage = document.getElementById("currentCall");
  if (!stage) return;

  stage.classList.remove("is-flashing");
  // Reading offsetWidth forces a reflow, which restarts the CSS animation
  // even when two patients are called within a second of each other.
  void stage.offsetWidth;
  stage.classList.add("is-flashing");
};

const renderConnection = (status) => {
  const badge = document.getElementById("connectionBadge");
  if (!badge) return;

  badge.className = `conn is-${status}`;
  badge.textContent = { connecting: "Connecting", online: "Live", offline: "Reconnecting" }[status] ?? status;
};

export { renderSnapshot, renderCurrentCall, flashCall, renderConnection };
