/**
 * Turns a server snapshot into screen pixels.
 *
 * Every visual update on this page goes through `renderSnapshot`, so there is
 * exactly one path from data to DOM. `@keshavsoft/json-to-dom` does the
 * compiling: spec JSON -> validated nodes -> mounted into the target id.
 */

import jsonToDom from "@keshavsoft/json-to-dom";

import { countsSpec, appointmentsTableSpec } from "./specs/queueSpecs.js";

/**
 * `json-to-dom` clears the target container when it is handed a single spec
 * object, so each call is a clean re-render rather than an append.
 *
 * The `getElementById` guard keeps rendering independent of the page: if a
 * container is absent, that one region is skipped instead of throwing and
 * taking an unrelated click handler down with it.
 */
const mount = (jsonSpec, targetHtmlId) => {
  if (!document.getElementById(targetHtmlId)) return null;
  return jsonToDom({ jsonSpec, targetHtmlId });
};

const renderSnapshot = (snapshot) => {
  mount(countsSpec(snapshot.counts), "queueCounts");

  mount(
    appointmentsTableSpec({
      appointments: snapshot.appointments ?? [],
      currentId: snapshot.current?.id ?? null
    }),
    "appointmentsTable"
  );

  renderNowServing(snapshot.current);
};

/** The "now serving" strip at the top of the queue panel. */
const renderNowServing = (current) => {
  mount(
    {
      tagName: "div",
      classList: "muted",
      textContent: current
        ? `Now serving ${current.appointmentCode} - ${current.patientName}`
        : "No appointment is currently called."
    },
    "nowServing"
  );
};

/** Success / error messages under the registration form. */
const renderFeedback = ({ tone, message, details = [] }) => {
  const box = document.getElementById("formFeedback");
  if (!box) return;

  box.className = `feedback is-${tone}`;

  mount(
    {
      tagName: "div",
      children: [
        { tagName: "strong", textContent: message },
        details.length
          ? { tagName: "ul", classList: "feedback__list", children: details.map((text) => ({ tagName: "li", textContent: text })) }
          : null
      ].filter(Boolean)
    },
    "formFeedback"
  );
};

const clearFeedback = () => {
  const box = document.getElementById("formFeedback");
  if (!box) return;

  box.className = "feedback";
  box.textContent = "";
};

/** Reflects the WebSocket lifecycle in the header badge. */
const renderConnection = (status) => {
  const badge = document.getElementById("connectionBadge");
  if (!badge) return;

  badge.className = `conn is-${status}`;
  badge.textContent = { connecting: "Connecting", online: "Live", offline: "Reconnecting" }[status] ?? status;
};

export { renderSnapshot, renderFeedback, clearFeedback, renderConnection };
