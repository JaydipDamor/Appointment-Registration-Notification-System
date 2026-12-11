/**
 * The status values offered by the dropdown.
 *
 * The server validates against its own copy in
 * `server/domain/appointmentStatus.js` - this list only decides what the UI
 * offers, so an outdated browser tab can never write an invalid status.
 */
const STATUS_OPTIONS = ["Waiting", "Called", "Completed"];

export { STATUS_OPTIONS };
export default STATUS_OPTIONS;
