/** POST /api/v1/appointments/call-next - call the longest-waiting patient. */
import { callNext } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";

const callNextHandler = async (c) => {
  const appointment = await callNext();

  await displayHub.broadcastCall(appointment);

  return c.json({ ok: true, appointment });
};

export default callNextHandler;
