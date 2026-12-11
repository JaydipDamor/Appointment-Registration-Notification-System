/**
 * Display-only helpers shared by both interfaces.
 * Kept separate from the spec builders so formatting can be changed in one place.
 */

/** "2026-12-11T18:38:22.926Z" -> "12:08 pm" (the viewer's local time). */
const formatTime = (isoString) => {
  if (!isoString) return "--";
  return new Date(isoString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

/** "9876543210" -> "98765 43210", easier to read on screen. */
const formatMobile = (mobile) => String(mobile ?? "").replace(/(\d{5})(\d{5})/, "$1 $2");

/** Maps a status to the CSS modifier class that colours its pill. */
const statusModifier = (status) => `is-${String(status).toLowerCase()}`;

export { formatTime, formatMobile, statusModifier };
