/**
 * End-to-end test of the backend: REST commands in, WebSocket broadcasts out.
 *
 * It boots the real `app.js` as a child process against a throwaway JSON file,
 * so what is tested is exactly what runs in production.
 *
 * Run with:  npm test
 */

import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WebSocket } from "ws";

const PORT = 4321;
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_FILE = join(tmpdir(), `appointments-test-${process.pid}.json`);

let serverProcess;

/** Polls /healthz until the server answers, so the tests never race the boot. */
const waitForServer = async (attempts = 50) => {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(`${BASE}/healthz`);
      if (response.ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Server did not start in time.");
};

const api = async (path, options) => {
  const response = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  return { status: response.status, body: await response.json() };
};

test.before(async () => {
  await rm(DATA_FILE, { force: true });

  serverProcess = spawn(process.execPath, ["app.js"], {
    env: { ...process.env, PORT: String(PORT), APPOINTMENTS_FILE: DATA_FILE },
    stdio: "ignore"
  });

  await waitForServer();
});

test.after(async () => {
  serverProcess?.kill();
  await rm(DATA_FILE, { force: true });
});

test("registration cleans the input and allocates sequential numbers", async () => {
  const first = await api("/api/v1/appointments", {
    method: "POST",
    body: JSON.stringify({ patientName: "  Asha   Rao ", mobile: "+91 98765-43210" })
  });

  assert.equal(first.status, 201);
  assert.equal(first.body.appointment.patientName, "Asha Rao", "whitespace is collapsed");
  assert.equal(first.body.appointment.mobile, "9876543210", "non-digits are stripped");
  assert.equal(first.body.appointment.appointmentCode, "A-001");
  assert.equal(first.body.appointment.status, "Waiting");

  const second = await api("/api/v1/appointments", {
    method: "POST",
    body: JSON.stringify({ patientName: "Rahul Mehta", mobile: "9123456780" })
  });

  assert.equal(second.body.appointment.appointmentNumber, 2);
});

test("invalid registrations are rejected with readable reasons", async () => {
  const { status, body } = await api("/api/v1/appointments", {
    method: "POST",
    body: JSON.stringify({ patientName: "A", mobile: "12345" })
  });

  assert.equal(status, 422);
  assert.equal(body.ok, false);
  assert.equal(body.details.length, 2, "one message per broken rule");
});

test("only one appointment is Called at a time", async () => {
  const { body: firstCall } = await api("/api/v1/appointments/call-next", { method: "POST" });
  assert.equal(firstCall.appointment.appointmentCode, "A-001");

  // Calling the next patient must close the previous consultation.
  const { body: secondCall } = await api("/api/v1/appointments/call-next", { method: "POST" });
  assert.equal(secondCall.appointment.appointmentCode, "A-002");

  const { body: state } = await api("/api/v1/display/state");
  const called = state.appointments.filter((item) => item.status === "Called");

  assert.equal(called.length, 1, "exactly one Called appointment");
  assert.equal(state.current.appointmentCode, "A-002");
  assert.equal(state.counts.completed, 1, "A-001 was completed automatically");
});

test("status can be set directly, and clears the display when it is no longer Called", async () => {
  const { body: state } = await api("/api/v1/display/state");
  const currentId = state.current.id;

  const { body: updated } = await api(`/api/v1/appointments/${currentId}`, {
    method: "PUT",
    body: JSON.stringify({ status: "Completed" })
  });

  assert.equal(updated.appointment.status, "Completed");
  assert.ok(updated.appointment.completedAt, "completedAt is stamped");

  const { body: after } = await api("/api/v1/display/state");
  assert.equal(after.current, null, "the display is cleared");
});

test("choosing Called in the dropdown behaves exactly like the Call button", async () => {
  // Regression: setting the status directly used to change the field without
  // setting currentCallId, so the row read "Called" while the display screen
  // still showed nobody.
  await api("/api/v1/appointments/reset", { method: "POST" });

  const { body: first } = await api("/api/v1/appointments", {
    method: "POST",
    body: JSON.stringify({ patientName: "Dropdown One", mobile: "9876543210" })
  });
  const { body: second } = await api("/api/v1/appointments", {
    method: "POST",
    body: JSON.stringify({ patientName: "Dropdown Two", mobile: "9876543211" })
  });

  await api(`/api/v1/appointments/${first.appointment.id}`, {
    method: "PUT",
    body: JSON.stringify({ status: "Called" })
  });

  const { body: afterFirst } = await api("/api/v1/display/state");
  assert.equal(afterFirst.current?.id, first.appointment.id, "the display now shows this patient");
  assert.ok(afterFirst.current.calledAt, "calledAt is stamped");

  // Calling a second one through the dropdown must close the first.
  await api(`/api/v1/appointments/${second.appointment.id}`, {
    method: "PUT",
    body: JSON.stringify({ status: "Called" })
  });

  const { body: afterSecond } = await api("/api/v1/display/state");
  assert.equal(afterSecond.current?.id, second.appointment.id);
  assert.equal(afterSecond.counts.called, 1, "never two Called rows at once");
  assert.equal(afterSecond.counts.completed, 1, "the first was closed");
});

test("editing a name does not disturb the current call", async () => {
  const { body: before } = await api("/api/v1/display/state");
  const calledId = before.current.id;

  await api(`/api/v1/appointments/${calledId}`, {
    method: "PUT",
    body: JSON.stringify({ patientName: "Renamed Patient" })
  });

  const { body: after } = await api("/api/v1/display/state");
  assert.equal(after.current?.id, calledId, "still the current call");
  assert.equal(after.current.patientName, "Renamed Patient");
  assert.equal(after.current.calledAt, before.current.calledAt, "calledAt was not restamped");
});

test("an unknown status is refused", async () => {
  const { body: state } = await api("/api/v1/display/state");
  const id = state.appointments[0].id;

  const { status } = await api(`/api/v1/appointments/${id}`, {
    method: "PUT",
    body: JSON.stringify({ status: "Complete" })
  });

  assert.equal(status, 422);
});

test("a new socket immediately receives the full state (refresh recovery)", async () => {
  const socket = new WebSocket(`ws://127.0.0.1:${PORT}/ws?role=display&screen=test`);

  const firstMessage = await new Promise((resolve, reject) => {
    socket.once("message", (data) => resolve(JSON.parse(data)));
    socket.once("error", reject);
  });

  assert.equal(firstMessage.type, "state");
  assert.ok(Array.isArray(firstMessage.appointments));
  socket.close();
});

test("calling a patient broadcasts 'called' and then 'state'", async () => {
  const socket = new WebSocket(`ws://127.0.0.1:${PORT}/ws?role=display&screen=test`);
  const received = [];

  await new Promise((resolve) => socket.once("open", resolve));
  socket.on("message", (data) => received.push(JSON.parse(data)));

  const { body: fresh } = await api("/api/v1/appointments", {
    method: "POST",
    body: JSON.stringify({ patientName: "Meera Iyer", mobile: "9988776655" })
  });

  await api(`/api/v1/appointments/${fresh.appointment.id}/call`, { method: "POST" });
  await new Promise((resolve) => setTimeout(resolve, 400));

  const types = received.map((message) => message.type);
  assert.ok(types.includes("called"), "the chime trigger was broadcast");
  assert.ok(types.includes("state"), "a fresh snapshot followed");

  const called = received.find((message) => message.type === "called");
  assert.equal(called.appointment.patientName, "Meera Iyer");

  socket.close();
});

test("appointments can be deleted and the JSON file stays valid", async () => {
  const { body: state } = await api("/api/v1/display/state");
  const target = state.appointments[0];

  const { status } = await api(`/api/v1/appointments/${target.id}`, { method: "DELETE" });
  assert.equal(status, 200);

  const { body: after } = await api("/api/v1/display/state");
  assert.ok(!after.appointments.some((item) => item.id === target.id));

  // The file on disk must still parse - this is what the atomic write protects.
  const onDisk = JSON.parse(await readFile(DATA_FILE, "utf8"));
  assert.equal(onDisk.appointments.length, after.appointments.length);
});

test("concurrent registrations never lose a write", async () => {
  await api("/api/v1/appointments/reset", { method: "POST" });

  // Ten requests fired at once. Without the write queue in jsonFileStore,
  // several of these would read the same snapshot and overwrite each other.
  await Promise.all(
    Array.from({ length: 10 }, (_, index) =>
      api("/api/v1/appointments", {
        method: "POST",
        body: JSON.stringify({ patientName: `Patient ${index}`, mobile: "9000000000" })
      })
    )
  );

  const { body } = await api("/api/v1/display/state");
  assert.equal(body.appointments.length, 10, "every registration survived");

  const numbers = body.appointments.map((item) => item.appointmentNumber).sort((a, b) => a - b);
  assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "no duplicate numbers");
});
