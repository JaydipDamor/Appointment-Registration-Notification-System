/**
 * Browser-side test.
 *
 * The browser resolves `@keshavsoft/json-to-dom` through the page's import
 * map; Node resolves the same name through node_modules. Both land on the
 * identical files, so loading the real page modules under jsdom exercises the
 * genuine KeshavSoft pipeline:
 *
 *   JSON spec -> json-to-tag -> spec-to-dom -> DOM
 *   click     -> dom-primitive-bindings -> controller -> engine -> action
 *
 * Run with:  npm test
 */

import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

/* ------------------------------------------------- jsdom as the browser -- */

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { url: "http://localhost:3000/" });

globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.NodeList = dom.window.NodeList;
globalThis.HTMLCollection = dom.window.HTMLCollection;
globalThis.SVGElement = dom.window.SVGElement;
globalThis.Event = dom.window.Event;
globalThis.localStorage = dom.window.localStorage;

// Imported after the globals exist, because the libraries touch `document`.
const { countsSpec, appointmentsTableSpec } =
  await import("../public/registration/specs/queueSpecs.js");
const { currentCallSpec, upNextSpec } =
  await import("../public/display/specs/displaySpecs.js");
const { default: jsonToDom } = await import("@keshavsoft/json-to-dom");
const { bindEvents } = await import("dom-primitive-bindings");
const { runInstructions } = await import("dom-primitive-engine");
const { control } = await import("dom-primitive-controller");

const readFormInstructions =
  (await import("../public/registration/instructions/readForm.json", { with: { type: "json" } })).default;
const findControlInstructions =
  (await import("../public/registration/instructions/findControl.json", { with: { type: "json" } })).default;
const domBindings =
  (await import("../public/registration/dom.bindings.json", { with: { type: "json" } })).default;

/* ------------------------------------------------------------- fixtures -- */

const sampleAppointments = [
  {
    id: "apt_1", appointmentNumber: 1, appointmentCode: "A-001",
    patientName: "Asha Rao", mobile: "9876543210", status: "Called",
    registeredAt: "2026-12-11T09:00:00.000Z", calledAt: "2026-12-11T09:05:00.000Z", completedAt: null
  },
  {
    id: "apt_2", appointmentNumber: 2, appointmentCode: "A-002",
    patientName: "Rahul Mehta", mobile: "9123456780", status: "Waiting",
    registeredAt: "2026-12-11T09:02:00.000Z", calledAt: null, completedAt: null
  }
];

/** Fresh mount point for each render assertion. */
const mountTarget = (id) => {
  document.body.innerHTML = `<div id="${id}"></div>`;
  return document.getElementById(id);
};

/* ------------------------------------------------ json-to-dom rendering -- */

test("the queue table is compiled from JSON specs into real DOM", () => {
  const target = mountTarget("appointmentsTable");

  jsonToDom({
    jsonSpec: appointmentsTableSpec({ appointments: sampleAppointments, currentId: "apt_1" }),
    targetHtmlId: "appointmentsTable"
  });

  const rows = target.querySelectorAll("tbody tr");
  assert.equal(rows.length, 2);

  // Newest registration is shown first.
  assert.match(rows[0].textContent, /A-002/);
  assert.match(rows[1].textContent, /A-001/);

  // The appointment being called is highlighted.
  const currentRow = target.querySelector("tr.is-current");
  assert.equal(currentRow.dataset.id, "apt_1");

  // Every row carries its own identity on the buttons, so no index lookups.
  const callButton = target.querySelector('button[data-action="call"][data-id="apt_2"]');
  assert.ok(callButton, "each row has a Call button bound to its own id");

  // The status dropdown preselects the stored status.
  const select = target.querySelector('select[data-id="apt_1"]');
  assert.equal(select.value, "Called");
  assert.equal(select.options.length, 3);
});

test("re-rendering replaces the table instead of appending to it", () => {
  const target = mountTarget("appointmentsTable");

  const render = (appointments) => jsonToDom({
    jsonSpec: appointmentsTableSpec({ appointments, currentId: null }),
    targetHtmlId: "appointmentsTable"
  });

  render(sampleAppointments);
  render(sampleAppointments);

  assert.equal(target.querySelectorAll("table").length, 1, "one table, not two");
  assert.equal(target.querySelectorAll("tbody tr").length, 2);
});

test("an empty queue renders a friendly message, not a blank table", () => {
  mountTarget("appointmentsTable");

  jsonToDom({
    jsonSpec: appointmentsTableSpec({ appointments: [], currentId: null }),
    targetHtmlId: "appointmentsTable"
  });

  assert.match(document.querySelector(".table__empty").textContent, /No appointments yet/);
});

test("the counters render each status", () => {
  const target = mountTarget("queueCounts");

  jsonToDom({
    jsonSpec: countsSpec({ total: 7, waiting: 4, called: 1, completed: 2 }),
    targetHtmlId: "queueCounts"
  });

  const values = [...target.querySelectorAll(".tile__value")].map((node) => node.textContent);
  assert.deepEqual(values, ["7", "4", "1", "2"]);
});

test("the display shows the called token, and an idle message when nobody is called", () => {
  mountTarget("currentCall");
  jsonToDom({ jsonSpec: currentCallSpec(sampleAppointments[0]), targetHtmlId: "currentCall" });
  assert.equal(document.querySelector(".hero__token").textContent, "A-001");
  assert.equal(document.querySelector(".hero__name").textContent, "Asha Rao");

  mountTarget("currentCall");
  jsonToDom({ jsonSpec: currentCallSpec(null), targetHtmlId: "currentCall" });
  assert.match(document.querySelector(".hero__idle").textContent, /No appointment is being called/);
});

test("'up next' lists only waiting patients, in queue order", () => {
  mountTarget("upNext");
  jsonToDom({ jsonSpec: upNextSpec(sampleAppointments), targetHtmlId: "upNext" });

  const items = document.querySelectorAll(".upnext__item");
  assert.equal(items.length, 1, "the Called patient is not in the waiting list");
  assert.match(items[0].textContent, /A-002/);
});

/* ------------------------------------------ dom-primitive-engine reading -- */

test("readForm.json extracts the form into { patientName, mobile }", () => {
  document.body.innerHTML = `
    <form id="registrationForm">
      <input name="patientName" value="Asha Rao">
      <input name="mobile" value="9876543210">
      <button type="submit">Register</button>
    </form>`;

  const form = document.getElementById("registrationForm");
  const values = runInstructions(form, readFormInstructions);

  assert.deepEqual(values, { patientName: "Asha Rao", mobile: "9876543210" });
});

test("findControl.json resolves a click on a nested node to its [data-action] owner", () => {
  document.body.innerHTML = `
    <div id="app">
      <button data-action="call" data-id="apt_9"><span id="label">Call</span></button>
    </div>`;

  let identified = null;

  bindEvents("app", [{ event: "click", action: "capture" }], {
    capture: (event) => { identified = control(event, findControlInstructions); }
  });

  // Click the inner <span>, not the button itself.
  document.getElementById("label").dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));

  assert.ok(identified, "the button was found by walking up from the span");
  assert.equal(identified.dataset.action, "call");
  assert.equal(identified.dataset.id, "apt_9");
});

/* ---------------------------------------- full click -> API round trip -- */

test("clicking Call on a freshly rendered row sends the right request", async () => {
  document.body.innerHTML = `<div id="app"><div id="appointmentsTable"></div></div>`;

  const requests = [];
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url, method: options.method ?? "GET" });
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };

  const { default: domActions } = await import("../public/registration/dom.actions.js");
  bindEvents("app", domBindings, domActions);

  // Rows are rendered AFTER the listener was attached - the point of delegation.
  jsonToDom({
    jsonSpec: appointmentsTableSpec({ appointments: sampleAppointments, currentId: null }),
    targetHtmlId: "appointmentsTable"
  });

  document
    .querySelector('button[data-action="call"][data-id="apt_2"]')
    .dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));

  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.deepEqual(requests, [{ url: "/api/v1/appointments/apt_2/call", method: "POST" }]);
});

test("submitting the registration form posts the extracted values", async () => {
  document.body.innerHTML = `
    <div id="app">
      <form id="registrationForm">
        <input name="patientName" value="Meera Iyer">
        <input name="mobile" value="9988776655">
        <button type="submit">Register</button>
      </form>
      <div id="formFeedback"></div>
    </div>`;

  const requests = [];
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url, method: options.method, body: JSON.parse(options.body) });
    return {
      ok: true,
      status: 201,
      json: async () => ({
        ok: true,
        appointment: { patientName: "Meera Iyer", appointmentCode: "A-003" }
      })
    };
  };

  const { default: domActions } = await import("../public/registration/dom.actions.js");
  bindEvents("app", domBindings, domActions);

  document
    .getElementById("registrationForm")
    .dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));

  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "/api/v1/appointments");
  assert.equal(requests[0].method, "POST");
  assert.deepEqual(requests[0].body, { patientName: "Meera Iyer", mobile: "9988776655" });

  assert.match(document.getElementById("formFeedback").textContent, /A-003/);
});
