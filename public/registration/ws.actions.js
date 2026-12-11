/**
 * What the doctor screen does with each server message.
 *
 * `ws.bindings.json` says which message `type` reaches which key below;
 * `ws-primitive-bindings` does the routing and the JSON decoding, so these
 * functions receive an already-parsed payload.
 */

import { renderSnapshot, renderFeedback } from "./render.js";

const actions = {
  /** Full snapshot - arrives on connect and after every change. */
  applyState: (payload) => renderSnapshot(payload),

  /** A patient was just called; the queue panel highlights the row. */
  announceCall: (payload) => {
    const element = document.getElementById("nowServing");
    if (!element || !payload.appointment) return;

    element.textContent =
      `Now serving ${payload.appointment.appointmentCode} - ${payload.appointment.patientName}`;
  },

  /** Server-side problems surface in the same place as form errors. */
  showServerError: (payload) =>
    renderFeedback({ tone: "error", message: payload.message ?? "Server error." })
};

export { actions };
export default actions;
