/**
 * GET /api/v1/display/state - the same snapshot the WebSocket pushes.
 *
 * The display screen uses this as a fallback: if the socket is still
 * connecting, or a proxy has dropped it, the screen can still show the truth.
 */
import { getSnapshot } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";

const stateHandler = async (c) => c.json({
  ok: true,
  ...(await getSnapshot()),
  displays: displayHub.stats()
});

export default stateHandler;
