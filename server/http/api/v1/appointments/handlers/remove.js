/** DELETE /api/v1/appointments/:id - remove an appointment from the queue. */
import { remove } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";

const removeHandler = async (c) => {
  const appointment = await remove(c.req.param("id"));

  await displayHub.broadcastState();

  return c.json({ ok: true, appointment });
};

export default removeHandler;
