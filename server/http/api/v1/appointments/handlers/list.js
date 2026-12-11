/** GET /api/v1/appointments - read every registered appointment. */
import { list } from "../../../../../store/appointmentRepository.js";

const listHandler = async (c) => c.json({ ok: true, appointments: await list() });

export default listHandler;
