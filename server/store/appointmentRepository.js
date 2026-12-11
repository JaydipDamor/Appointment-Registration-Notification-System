/**
 * All appointment CRUD, expressed in the language of the problem statement.
 *
 * The HTTP handlers call these functions and nothing else - they never touch
 * `fs` and never reshape the JSON themselves. That separation is what lets the
 * same logic be driven from a test, a CLI or a different transport later on.
 *
 * Shape of the JSON file (`data/appointments.json`):
 *
 *   {
 *     "lastAppointmentNumber": 3,       // monotonic counter, never reused
 *     "currentCallId": "apt_...",       // the one appointment on the display
 *     "appointments": [ { ...record } ] // registration order
 *   }
 */

import config from "../config.js";
import createJsonFileStore from "./jsonFileStore.js";
import createAppointment from "../domain/createAppointment.js";
import validateRegistration from "../domain/validateRegistration.js";
import { STATUS, isValidStatus, countByStatus } from "../domain/appointmentStatus.js";

const EMPTY_DATABASE = {
  lastAppointmentNumber: 0,
  currentCallId: null,
  appointments: []
};

const store = createJsonFileStore({
  filePath: config.dataFile,
  defaultValue: EMPTY_DATABASE
});

/** Thrown for expected, user-facing failures so handlers can map them to 4xx. */
class AppointmentError extends Error {
  constructor(message, status = 400, details = []) {
    super(message);
    this.name = "AppointmentError";
    this.status = status;
    this.details = details;
  }
}

const findIndexOrThrow = (database, id) => {
  const index = database.appointments.findIndex((item) => item.id === id);
  if (index === -1) throw new AppointmentError(`No appointment found with id "${id}".`, 404);
  return index;
};

/* ------------------------------------------------------------------ read -- */

/**
 * The single snapshot both interfaces render.
 *
 * Returning one object (instead of making the browser call three endpoints)
 * means the registration table, the display screen and the counters can never
 * disagree with each other.
 */
const getSnapshot = async () => {
  const database = await store.read();
  const current = database.appointments.find((item) => item.id === database.currentCallId) ?? null;

  return {
    appointments: database.appointments,
    current,
    counts: countByStatus(database.appointments),
    lastAppointmentNumber: database.lastAppointmentNumber,
    updatedAt: new Date().toISOString()
  };
};

const list = async () => (await store.read()).appointments;

const findById = async (id) => {
  const database = await store.read();
  return database.appointments.find((item) => item.id === id) ?? null;
};

/* ----------------------------------------------------------------- write -- */

/** CREATE - registers a patient and allocates the next appointment number. */
const register = async (input) => {
  const { valid, errors, value } = validateRegistration(input);
  if (!valid) throw new AppointmentError("Registration details are not valid.", 422, errors);

  let created = null;

  await store.update((database) => {
    const appointmentNumber = database.lastAppointmentNumber + 1;
    created = createAppointment({ ...value, appointmentNumber });

    return {
      ...database,
      lastAppointmentNumber: appointmentNumber,
      appointments: [...database.appointments, created]
    };
  });

  return created;
};

/**
 * UPDATE - generic patch, used by the status dropdown and the edit form.
 *
 * Setting the status to "Called" here must do everything the Call button does,
 * not just change a field. Otherwise a row can read "Called" while
 * `currentCallId` still points elsewhere, and the display screen shows nobody
 * even though the queue says somebody was called. So this path reuses the same
 * rule as `call()`: the appointment becomes the current call, and any other
 * appointment that was "Called" is closed.
 */
const update = async (id, patch = {}) => {
  if (patch.status !== undefined && !isValidStatus(patch.status)) {
    throw new AppointmentError(`"${patch.status}" is not a valid status.`, 422);
  }

  let updated = null;

  await store.update((database) => {
    const index = findIndexOrThrow(database, id);
    const previous = database.appointments[index];
    const now = new Date().toISOString();

    const nextStatus = patch.status ?? previous.status;
    const becomesCalled = nextStatus === STATUS.CALLED;

    // Only these fields may ever be changed from outside; `id`,
    // `appointmentNumber` and `registeredAt` are immutable by design.
    updated = {
      ...previous,
      patientName: patch.patientName ?? previous.patientName,
      mobile: patch.mobile ?? previous.mobile,
      status: nextStatus,
      // Stamp only on the transition, so editing a name does not restamp it.
      calledAt: becomesCalled && previous.status !== STATUS.CALLED ? now : previous.calledAt,
      completedAt: nextStatus === STATUS.COMPLETED ? now : previous.completedAt
    };

    const appointments = database.appointments.map((item, itemIndex) => {
      if (itemIndex === index) return updated;

      // Keep the one-Called invariant: anybody else still Called is closed.
      if (becomesCalled && item.status === STATUS.CALLED) {
        return { ...item, status: STATUS.COMPLETED, completedAt: now };
      }

      return item;
    });

    const currentCallId = becomesCalled
      ? id
      : (database.currentCallId === id ? null : database.currentCallId);

    return { ...database, appointments, currentCallId };
  });

  return updated;
};

/** DELETE - removes an appointment and clears the display if it was showing. */
const remove = async (id) => {
  let removed = null;

  await store.update((database) => {
    const index = findIndexOrThrow(database, id);
    removed = database.appointments[index];

    return {
      ...database,
      appointments: database.appointments.filter((item) => item.id !== id),
      currentCallId: database.currentCallId === id ? null : database.currentCallId
    };
  });

  return removed;
};

/* ----------------------------------------------------------- call / queue -- */

/**
 * CALL - the doctor's main action.
 *
 * Invariant enforced here: **at most one appointment is "Called" at any time.**
 * Calling a new patient therefore marks the previously called patient as
 * "Completed", which is exactly what happens in a real clinic - the doctor only
 * moves on once the previous consultation is over.
 */
const call = async (id) => {
  let called = null;

  await store.update((database) => {
    const index = findIndexOrThrow(database, id);
    const now = new Date().toISOString();

    const appointments = database.appointments.map((item, itemIndex) => {
      if (itemIndex === index) {
        called = { ...item, status: STATUS.CALLED, calledAt: now };
        return called;
      }

      if (item.status === STATUS.CALLED) {
        return { ...item, status: STATUS.COMPLETED, completedAt: now };
      }

      return item;
    });

    return { ...database, appointments, currentCallId: id };
  });

  return called;
};

/** CALL NEXT - convenience action: call the lowest-numbered waiting patient. */
const callNext = async () => {
  const database = await store.read();

  const next = database.appointments
    .filter((item) => item.status === STATUS.WAITING)
    .sort((a, b) => a.appointmentNumber - b.appointmentNumber)[0];

  if (!next) throw new AppointmentError("There is no waiting appointment to call.", 409);

  return call(next.id);
};

/** COMPLETE - closes a consultation without calling anybody new. */
const complete = async (id) => update(id, { status: STATUS.COMPLETED });

/** RESET - clears the queue. Handy for demos and for a fresh screenshot run. */
const reset = async () => {
  await store.update(() => structuredClone(EMPTY_DATABASE));
  return getSnapshot();
};

export {
  AppointmentError,
  getSnapshot,
  list,
  findById,
  register,
  update,
  remove,
  call,
  callNext,
  complete,
  reset
};
