/**
 * The notification sound, synthesised with the Web Audio API.
 *
 * Why generate it instead of shipping an .mp3:
 *   - nothing to download, so the chime is never late or missing;
 *   - no binary blobs in the repository;
 *   - the two-note motif is readable as code.
 *
 * Browsers refuse to start audio until the user has interacted with the page,
 * so `unlock()` must be called from a real click. That is what the
 * "Enable sound" button on the display screen is for.
 */

/** A simple two-note "ding-dong": a perfect fourth, E5 then A5. */
const NOTES = [
  { frequency: 659.25, startAt: 0.00, duration: 0.45 },
  { frequency: 880.00, startAt: 0.22, duration: 0.55 }
];

let audioContext = null;

const createChime = () => {
  /** Lazily creates the single AudioContext this page uses. */
  const getContext = () => {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext ??= new AudioContextClass();
    return audioContext;
  };

  /** Must run inside a user gesture. Returns true once audio is allowed. */
  const unlock = async () => {
    const context = getContext();
    if (!context) return false;
    if (context.state === "suspended") await context.resume();
    return context.state === "running";
  };

  const isReady = () => audioContext?.state === "running";

  /** Plays one note as a sine tone with a soft attack and decay. */
  const playNote = (context, { frequency, startAt, duration }) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    const begin = context.currentTime + startAt;
    // Ramping the gain avoids the click an abrupt start/stop would produce.
    gain.gain.setValueAtTime(0.0001, begin);
    gain.gain.exponentialRampToValueAtTime(0.35, begin + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, begin + duration);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start(begin);
    oscillator.stop(begin + duration + 0.05);
  };

  const play = () => {
    const context = getContext();
    if (!context || context.state !== "running") return false;
    NOTES.forEach((note) => playNote(context, note));
    return true;
  };

  return { unlock, play, isReady };
};

const chime = createChime();

export { chime, createChime };
export default chime;
