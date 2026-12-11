/**
 * Remembers whether the viewer has enabled sound on this screen.
 *
 * Browsers block audio until a real user gesture, so the screen shows an
 * "Enable sound" button once. Storing the answer in localStorage means an
 * unattended waiting-room display survives a refresh or a power cycle with
 * only one extra click.
 */

const STORAGE_KEY = "appointment-display-sound";

const soundPreference = {
  isEnabled: () => window.localStorage.getItem(STORAGE_KEY) === "on",
  enable: () => window.localStorage.setItem(STORAGE_KEY, "on"),
  disable: () => window.localStorage.setItem(STORAGE_KEY, "off"),
  /** True until the viewer has answered either way. */
  isUnset: () => window.localStorage.getItem(STORAGE_KEY) === null
};

export default soundPreference;
