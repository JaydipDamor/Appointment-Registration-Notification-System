/**
 * Factory that turns validated registration input into a stored appointment
 * record. Pure: the caller supplies the next number, so this function never
 * has to know how numbering works or touch the file system.
 */

import { STATUS } from "./appointmentStatus.js";

/**
 * Appointment numbers are shown to patients, so they are padded for display
 * ("A-001") while the raw integer stays available for sorting and comparison.
 */
const formatAppointmentNumber = (appointmentNumber) =>
  `A-${String(appointmentNumber).padStart(3, "0")}`;

const createAppointment = ({ patientName, mobile, appointmentNumber, now = new Date() }) => ({
  /** Stable primary key used by every REST route and every DOM data attribute. */
  id: `apt_${now.getTime()}_${Math.random().toString(36).slice(2, 8)}`,
  appointmentNumber,
  appointmentCode: formatAppointmentNumber(appointmentNumber),
  patientName,
  mobile,
  status: STATUS.WAITING,
  registeredAt: now.toISOString(),
  calledAt: null,
  completedAt: null
});

export { createAppointment, formatAppointmentNumber };
export default createAppointment;
