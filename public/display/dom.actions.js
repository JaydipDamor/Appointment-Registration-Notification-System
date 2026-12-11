/**
 * The display screen's only interactive controls: the sound toggle and
 * fullscreen. Wired through the same KeshavSoft primitives as the doctor page.
 */

import { control } from "dom-primitive-controller";

import chime from "./notification/chime.js";
import soundPreference from "./soundPreference.js";
import findControlInstructions from "./instructions/findControl.json" with { type: "json" };

/** Keeps the toggle button's label in step with the stored preference. */
const paintSoundButton = () => {
  const button = document.getElementById("soundToggle");
  if (!button) return;

  const enabled = soundPreference.isEnabled();
  button.textContent = enabled ? "Sound on" : "Enable sound";
  button.className = `btn btn--sm ${enabled ? "btn--primary" : "btn--ghost"}`;
};

const CONTROL_ACTIONS = {
  /** Must run inside this click, because that is the gesture that unlocks audio. */
  toggleSound: async () => {
    if (soundPreference.isEnabled()) {
      soundPreference.disable();
    } else {
      const unlocked = await chime.unlock();
      if (!unlocked) return;
      soundPreference.enable();
      chime.play();
    }

    paintSoundButton();
  },

  fullscreen: () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }
};

const actions = {
  runControlAction: (event) => {
    const element = control(event, findControlInstructions);
    if (!element) return;

    CONTROL_ACTIONS[element.dataset.action]?.();
  }
};

export { actions, paintSoundButton };
export default actions;
