/** GET /api/v1/appointments/:id - read one appointment. */
import { findById, AppointmentError } from "../../../../../store/appointmentRepository.js";

const readHandler = async (c) => {
  const id = c.req.param("id");
  const appointment = await findById(id);

  if (!appointment) throw new AppointmentError(`No appointment found with id "${id}".`, 404);

  return c.json({ ok: true, appointment });
};

export default readHandler;
