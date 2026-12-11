/**
 * POST /api/v1/appointments - register a patient.
 *
 * Body: { "patientName": "Asha Rao", "mobile": "9876543210" }
 * The appointment number is allocated by the server, never sent by the client.
 */
import { register } from "../../../../../store/appointmentRepository.js";
import displayHub from "../../../../../realtime/displayHub.js";

const createHandler = async (c) => {
  const body = await c.req.json();
  const appointment = await register(body);

  // Every open registration screen sees the new row immediately.
  await displayHub.broadcastState();

  return c.json({ ok: true, appointment }, 201);
};

export default createHandler;
