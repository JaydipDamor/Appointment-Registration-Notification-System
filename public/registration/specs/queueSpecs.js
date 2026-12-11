/**
 * JSON specifications for everything the doctor screen renders.
 *
 * These functions return plain JSON objects - no DOM calls, no template
 * strings, no `innerHTML`. `@keshavsoft/json-to-dom` compiles them into real
 * elements, which means markup is data here: it can be logged, diffed and
 * unit-tested without a browser.
 *
 * Spec grammar (from `@keshavsoft/json-to-tag`):
 *   { tagName, textContent, classList, attributes, properties, children }
 */

import { STATUS_OPTIONS } from "../statusOptions.js";
import { formatTime, formatMobile, statusModifier } from "../../shared/formatters.js";

/* ------------------------------------------------------------ counters -- */

const tileSpec = ({ label, value, modifier }) => ({
  tagName: "div",
  classList: ["tile", modifier].filter(Boolean),
  children: [
    { tagName: "div", classList: "tile__value", textContent: String(value) },
    { tagName: "div", classList: "tile__label", textContent: label }
  ]
});

/** The four summary tiles above the table. */
const countsSpec = (counts = {}) => ({
  tagName: "div",
  classList: "tiles",
  children: [
    tileSpec({ label: "Total",     value: counts.total ?? 0 }),
    tileSpec({ label: "Waiting",   value: counts.waiting ?? 0,   modifier: "is-waiting" }),
    tileSpec({ label: "Called",    value: counts.called ?? 0,    modifier: "is-called" }),
    tileSpec({ label: "Completed", value: counts.completed ?? 0, modifier: "is-completed" })
  ]
});

/* --------------------------------------------------------------- table -- */

const COLUMNS = ["#", "Patient", "Mobile", "Registered", "Status", "Actions"];

/**
 * The status dropdown. `data-action` / `data-id` are what the click and change
 * handlers read back, so the row carries its own identity - no array indexes.
 */
const statusSelectSpec = (appointment) => ({
  tagName: "select",
  classList: "status-select",
  attributes: {
    "data-action": "status",
    "data-id": appointment.id,
    "aria-label": `Status for ${appointment.appointmentCode}`
  },
  children: STATUS_OPTIONS.map((status) => ({
    tagName: "option",
    textContent: status,
    properties: { value: status, selected: status === appointment.status }
  }))
});

const actionButtonSpec = ({ label, action, id, variant }) => ({
  tagName: "button",
  classList: ["btn", "btn--sm", variant],
  textContent: label,
  attributes: { type: "button", "data-action": action, "data-id": id }
});

const rowSpec = (appointment, currentId) => ({
  tagName: "tr",
  classList: appointment.id === currentId ? "is-current" : null,
  attributes: { "data-id": appointment.id },
  children: [
    { tagName: "td", children: [{ tagName: "span", classList: "token", textContent: appointment.appointmentCode }] },
    { tagName: "td", textContent: appointment.patientName },
    { tagName: "td", classList: "muted", textContent: formatMobile(appointment.mobile) },
    { tagName: "td", classList: "muted", textContent: formatTime(appointment.registeredAt) },
    {
      tagName: "td",
      children: [
        { tagName: "span", classList: ["pill", statusModifier(appointment.status)], textContent: appointment.status },
        { tagName: "div", classList: "muted", textContent: appointment.calledAt ? `called ${formatTime(appointment.calledAt)}` : "" }
      ]
    },
    {
      tagName: "td",
      children: [{
        tagName: "div",
        classList: "row-actions",
        children: [
          actionButtonSpec({ label: "Call",     action: "call",     id: appointment.id, variant: "btn--primary" }),
          actionButtonSpec({ label: "Done",     action: "complete", id: appointment.id, variant: "btn--ghost" }),
          actionButtonSpec({ label: "Delete",   action: "delete",   id: appointment.id, variant: "btn--danger" }),
          statusSelectSpec(appointment)
        ]
      }]
    }
  ]
});

const emptyRowSpec = () => ({
  tagName: "tr",
  children: [{
    tagName: "td",
    classList: "table__empty",
    attributes: { colspan: String(COLUMNS.length) },
    textContent: "No appointments yet. Register a patient to start the queue."
  }]
});

/** The whole table, newest registration first. */
const appointmentsTableSpec = ({ appointments = [], currentId = null }) => ({
  tagName: "div",
  classList: "table-scroll",
  children: [{
    tagName: "table",
    classList: "table",
    children: [
      {
        tagName: "thead",
        children: [{
          tagName: "tr",
          children: COLUMNS.map((label) => ({ tagName: "th", textContent: label }))
        }]
      },
      {
        tagName: "tbody",
        children: appointments.length
          ? [...appointments].reverse().map((appointment) => rowSpec(appointment, currentId))
          : [emptyRowSpec()]
      }
    ]
  }]
});

export { countsSpec, appointmentsTableSpec, COLUMNS };
