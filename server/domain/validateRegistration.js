/**
 * Pure validation for the registration form.
 *
 * Pure means: no file access, no HTTP objects, no side effects. That makes the
 * rules trivial to read, to unit-test, and to reuse from any handler.
 */

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 60;

/** Indian mobile numbers: 10 digits, first digit 6-9. */
const MOBILE_PATTERN = /^[6-9]\d{9}$/;

/** Collapses stray whitespace so " Asha   Rao " is stored as "Asha Rao". */
const normaliseName = (value) => String(value ?? "").trim().replace(/\s+/g, " ");

/** Keeps digits only, so "+91 98765-43210" is accepted and stored as 9876543210. */
const normaliseMobile = (value) => String(value ?? "").replace(/\D/g, "").slice(-10);

/**
 * @returns {{ valid: boolean, errors: string[], value: { patientName: string, mobile: string } }}
 */
const validateRegistration = (input = {}) => {
  const patientName = normaliseName(input.patientName);
  const mobile = normaliseMobile(input.mobile);
  const errors = [];

  if (patientName.length < NAME_MIN_LENGTH) {
    errors.push(`Patient name must be at least ${NAME_MIN_LENGTH} characters.`);
  }

  if (patientName.length > NAME_MAX_LENGTH) {
    errors.push(`Patient name must be at most ${NAME_MAX_LENGTH} characters.`);
  }

  if (!MOBILE_PATTERN.test(mobile)) {
    errors.push("Mobile number must be 10 digits and start with 6, 7, 8 or 9.");
  }

  return { valid: errors.length === 0, errors, value: { patientName, mobile } };
};

export { validateRegistration, normaliseName, normaliseMobile, MOBILE_PATTERN };
export default validateRegistration;
