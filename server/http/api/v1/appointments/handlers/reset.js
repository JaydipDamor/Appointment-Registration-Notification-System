/** POST /api/v1/appointments/reset - empty the queue (demo / screenshot helper). */
import { reset } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";

const resetHandler = async (c) => {
  const snapshot = await reset();

  await displayHub.broadcastState();

  return c.json({ ok: true, ...snapshot });
};

export default resetHandler;
