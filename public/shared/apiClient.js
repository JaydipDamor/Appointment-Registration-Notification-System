/**
 * Thin wrapper over the REST API.
 *
 * Commands (register, call, complete, delete) travel over HTTP; the resulting
 * state travels back over the WebSocket. Keeping that split in one small file
 * means no page ever builds a URL or parses an error by hand.
 */

const BASE_URL = "/api/v1";

/**
 * Performs the request and unwraps the `{ ok, ... }` envelope every handler
 * returns, turning a failed response into a thrown Error with the server's
 * own message - which is what the form feedback area displays.
 */
const request = async (path, options = {}) => {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.ok === false) {
    const error = new Error(payload.error ?? `Request failed (${response.status}).`);
    error.details = payload.details ?? [];
    throw error;
  }

  return payload;
};

const apiClient = {
  /** CREATE - register a patient and get an appointment number back. */
  register: (patientName, mobile) =>
    request("/appointments", {
      method: "POST",
      body: JSON.stringify({ patientName, mobile })
    }),

  /** READ - every appointment. */
  listAppointments: () => request("/appointments"),

  /** READ - the snapshot a display screen needs (WebSocket fallback). */
  displayState: () => request("/display/state"),

  /** UPDATE - change status, name or mobile. */
  updateAppointment: (id, patch) =>
    request(`/appointments/${id}`, { method: "PUT", body: JSON.stringify(patch) }),

  /** DELETE - drop an appointment from the queue. */
  deleteAppointment: (id) => request(`/appointments/${id}`, { method: "DELETE" }),

  /** The doctor calls a specific patient. */
  call: (id) => request(`/appointments/${id}/call`, { method: "POST" }),

  /** The doctor calls whoever has waited longest. */
  callNext: () => request("/appointments/call-next", { method: "POST" }),

  /** The doctor closes the current consultation. */
  complete: (id) => request(`/appointments/${id}/complete`, { method: "POST" }),

  /** Clears the queue - handy when demonstrating the app. */
  reset: () => request("/appointments/reset", { method: "POST" })
};

export default apiClient;
