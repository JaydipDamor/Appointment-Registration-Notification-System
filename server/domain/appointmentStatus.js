/**
 * The three appointment statuses required by the assessment, plus the rules
 * that keep them consistent.
 *
 * Keeping the statuses in one module means a typo like "Complete" can never
 * silently reach the JSON file: everything validates against `STATUSES`.
 */

const STATUS = Object.freeze({
  WAITING: "Waiting",
  CALLED: "Called",
  COMPLETED: "Completed"
});

/** Every legal status value, in the order a patient moves through them. */
const STATUSES = Object.freeze([STATUS.WAITING, STATUS.CALLED, STATUS.COMPLETED]);

const isValidStatus = (value) => STATUSES.includes(value);

/**
 * Counts how many appointments sit in each status.
 * Used by both interfaces to render their summary tiles.
 */
const countByStatus = (appointments = []) => ({
  total: appointments.length,
  waiting: appointments.filter((item) => item.status === STATUS.WAITING).length,
  called: appointments.filter((item) => item.status === STATUS.CALLED).length,
  completed: appointments.filter((item) => item.status === STATUS.COMPLETED).length
});

export { STATUS, STATUSES, isValidStatus, countByStatus };
export default STATUS;
