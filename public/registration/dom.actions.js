/**
 * What happens when the doctor interacts with the page.
 *
 * The event wiring itself lives in `dom.bindings.json`; this file only holds
 * behaviour. Between the two sit the KeshavSoft primitives:
 *
 *   dom-primitive-bindings   one listener on #app, routes to a named action
 *   dom-primitive-controller given an event, finds the [data-action] element
 *   dom-primitive-engine     given an element, extracts data from the DOM
 *
 * So no handler here ever calls `querySelector` to find out what was clicked.
 */

import { control } from "dom-primitive-controller";
import { runInstructions } from "dom-primitive-engine";

import apiClient from "../shared/apiClient.js";
import { renderFeedback, clearFeedback } from "./render.js";
import findControlInstructions from "./instructions/findControl.json" with { type: "json" };
import readFormInstructions from "./instructions/readForm.json" with { type: "json" };

/** Shows the thrown error from `apiClient` in the feedback area. */
const reportFailure = (error) =>
  renderFeedback({ tone: "error", message: error.message, details: error.details ?? [] });

/**
 * Maps a `data-action` value to the API call it performs.
 * Adding a button later means adding one entry here and one spec in
 * `specs/queueSpecs.js` - nothing else changes.
 */
const CONTROL_ACTIONS = {
  call:     (id) => apiClient.call(id),
  complete: (id) => apiClient.complete(id),
  delete:   (id) => apiClient.deleteAppointment(id),
  callNext: () => apiClient.callNext(),
  reset:    () => apiClient.reset()
};

const actions = {
  /**
   * Registration form submit.
   * `dom-primitive-engine` reads the form into `{ patientName, mobile }` by
   * following `instructions/readForm.json` - the field list lives in JSON,
   * not in this function.
   */
  submitRegistration: async (event) => {
    event.preventDefault();
    clearFeedback();

    const form = event.target;
    const values = runInstructions(form, readFormInstructions);

    try {
      const { appointment } = await apiClient.register(values.patientName, values.mobile);

      renderFeedback({
        tone: "success",
        message: `${appointment.patientName} registered as ${appointment.appointmentCode}.`
      });

      form.reset();
      form.querySelector("input[name='patientName']")?.focus();
    } catch (error) {
      reportFailure(error);
    }
  },

  /**
   * Every button on the page, including the ones inside freshly rendered table
   * rows. `control()` identifies which `[data-action]` element was clicked;
   * rows that were re-rendered a moment ago work without any re-binding.
   */
  runControlAction: async (event) => {
    const element = control(event, findControlInstructions);
    if (!element) return;

    const { action, id } = element.dataset;
    const run = CONTROL_ACTIONS[action];
    if (!run) return;

    if (action === "delete" && !window.confirm("Remove this appointment from the queue?")) return;

    element.disabled = true;

    try {
      await run(id);
      clearFeedback();
    } catch (error) {
      reportFailure(error);
    } finally {
      element.disabled = false;
    }
  },

  /** The per-row status dropdown (Waiting / Called / Completed). */
  changeStatus: async (event) => {
    const element = control(event, findControlInstructions);
    if (!element || element.dataset.action !== "status") return;

    try {
      await apiClient.updateAppointment(element.dataset.id, { status: element.value });
      clearFeedback();
    } catch (error) {
      reportFailure(error);
    }
  }
};

export { actions };
export default actions;
