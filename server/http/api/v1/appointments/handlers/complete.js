/** POST /api/v1/appointments/:id/complete - close the consultation. */
import { complete } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";

const completeHandler = async (c) => {
  const appointment = await complete(c.req.param("id"));

  await displayHub.broadcastState();

  return c.json({ ok: true, appointment });
};

export default completeHandler;
