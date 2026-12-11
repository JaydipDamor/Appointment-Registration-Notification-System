/**
 * PUT /api/v1/appointments/:id - update details or status.
 *
 * Body may contain any of: { patientName, mobile, status }
 * `status` must be one of "Waiting" | "Called" | "Completed".
 */
import { update } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";

const updateHandler = async (c) => {
  const appointment = await update(c.req.param("id"), await c.req.json());

  await displayHub.broadcastState();

  return c.json({ ok: true, appointment });
};

export default updateHandler;
