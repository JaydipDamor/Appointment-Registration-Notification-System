/**
 * PUT /api/v1/appointments/:id - update details or status.
 *
 * Body may contain any of: { patientName, mobile, status }
 * `status` must be one of "Waiting" | "Called" | "Completed".
 */
import { update } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";
import { STATUS } from "../../../../../domain/appointmentStatus.js";

const updateHandler = async (c) => {
  const appointment = await update(c.req.param("id"), await c.req.json());

  // Choosing "Called" in the dropdown is a real call, so it announces itself
  // exactly like the Call button - chime included. Any other edit is a quiet
  // repaint.
  if (appointment.status === STATUS.CALLED) {
    await displayHub.broadcastCall(appointment);
  } else {
    await displayHub.broadcastState();
  }

  return c.json({ ok: true, appointment });
};

export default updateHandler;
