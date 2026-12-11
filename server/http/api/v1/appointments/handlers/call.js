/**
 * POST /api/v1/appointments/:id/call - the doctor calls this patient.
 *
 * This is the one action that makes the display screens play their chime,
 * because it is the only one that broadcasts a `called` message.
 */
import { call } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";

const callHandler = async (c) => {
  const appointment = await call(c.req.param("id"));

  await displayHub.broadcastCall(appointment);

  return c.json({ ok: true, appointment });
};

export default callHandler;
