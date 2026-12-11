/**
 * What the display screen does with each server message.
 *
 * The important detail is which message triggers sound. A `state` message is
 * just a repaint - it also arrives on connect and after a delete - so it must
 * stay silent. Only `called` means "a new patient has been called", so only
 * `called` rings the chime.
 *
 * That is also what makes refresh recovery work: reload the page mid-queue and
 * the first `state` message restores the screen without announcing anything.
 */

import { renderSnapshot, renderCurrentCall, flashCall } from "./render.js";
import chime from "./notification/chime.js";
import announce from "./notification/announce.js";
import soundPreference from "./soundPreference.js";

const actions = {
  /** Full snapshot: repaint, no sound. */
  applyState: (payload) => renderSnapshot(payload),

  /** A new call: repaint the hero immediately, flash it, then notify. */
  announceCall: (payload) => {
    if (!payload.appointment) return;

    // Only the hero changes here; the `state` message that follows refreshes
    // the rest of the screen.
    renderCurrentCall(payload.appointment);
    flashCall();

    if (!soundPreference.isEnabled()) return;

    chime.play();
    // Let the two-note chime finish before the voice starts.
    window.setTimeout(() => announce(payload.appointment), 900);
  },

  showServerError: (payload) => console.error("[display] server error:", payload.message)
};

export { actions };
export default actions;
