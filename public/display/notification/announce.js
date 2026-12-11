/**
 * Spoken announcement using the browser's built-in SpeechSynthesis API
 * ("Audio announcements" from the bonus list).
 *
 * Entirely optional: if the browser has no speech support, or the user has not
 * enabled sound, the screen still updates silently.
 */

const isSupported = () => typeof window.speechSynthesis !== "undefined";

/**
 * Speaks a called appointment, e.g. "Appointment A-003, Asha Rao,
 * please proceed to the doctor."
 */
const announce = (appointment, { enabled = true } = {}) => {
  if (!enabled || !isSupported() || !appointment) return false;

  // Reading the code digit by digit is far clearer over a waiting-room speaker.
  const spokenCode = String(appointment.appointmentCode).split("").join(" ");
  const utterance = new SpeechSynthesisUtterance(
    `Appointment ${spokenCode}. ${appointment.patientName}. Please proceed to the doctor.`
  );

  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.lang = "en-IN";

  // Drop anything still queued, so a rapid second call is never spoken late.
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  return true;
};

export { announce, isSupported };
export default announce;
