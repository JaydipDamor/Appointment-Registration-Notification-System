# Appointment Registration & Notification System

A two-screen clinic queue built on KeshavSoft libraries.

**Interface A — Registration / Doctor Desk** registers patients, issues
appointment numbers, calls a patient and moves each appointment through
*Waiting → Called → Completed*.
**Interface B — Waiting Room Display** shows the number being called right now,
who is up next, and plays a chime plus a spoken announcement on every new call.

Both screens share one JSON file and one WebSocket, so a call made at the desk
reaches every display in the building instantly.

> KeshavSoft Practical Developer Assessment · submitted by **Jaydip Damor**

| | |
| --- | --- |
| **Live URL** | **https://appointment-notifier-hxhf.onrender.com** |
| **Repository** | https://github.com/JaydipDamor/Appointment-Registration-Notification-System |
| **Stack** | Node.js · Hono · native WebSocket · HTML/CSS/JS · JSON file storage |

---

## Quick start

```bash
git clone https://github.com/JaydipDamor/Appointment-Registration-Notification-System.git
cd Appointment-Registration-Notification-System
npm install
npm start
```

Then open:

| Interface | URL |
| --- | --- |
| Registration / Doctor | <http://localhost:3000/registration/> |
| Waiting room display | <http://localhost:3000/display/> |
| Landing page | <http://localhost:3000/> |

**Try it in 30 seconds.** Open the two interfaces side by side. Register a
patient on the left — it appears in the queue instantly. Press **Call next
patient**: the right-hand screen flashes the token, plays a chime and speaks
the announcement. Refresh the display: the current call is still there.

> Sound starts muted because browsers block audio until a real click. Press
> **Enable sound** once on the display; the choice is remembered.

Requires **Node.js 20.6+** (22 recommended). No build step, no database.

```bash
npm test     # 19 tests covering the API, the WebSocket and the UI
npm run dev  # restart automatically on file changes
```

---

## KeshavSoft libraries used

Everything below comes from <https://github.com/keshavsoft>. The first three
are the ones doing real work on every interaction.

| Library | Where it is used | What it does here |
| --- | --- | --- |
| **[`ws-primitive-bindings`](https://github.com/keshavsoft/ws-primitive-bindings)** | `public/shared/realtime.js`, both `ws.bindings.json` | Declarative WebSocket routing. `bindWs(socket, bindings, actions)` decodes each message and dispatches it by its `type` field. There is no `onmessage` switch statement anywhere in this project. |
| **[`@keshavsoft/json-to-dom`](https://github.com/keshavsoft/json-to-dom)** | `public/*/render.js`, `public/*/specs/*.js` | Compiles JSON specifications into live DOM. Every table row, tile, token and list item on both screens is a JSON object, never an HTML string. Pulls in **[`@keshavsoft/json-to-tag`](https://github.com/keshavsoft/json-to-tag)** (validated node synthesis) and **[`spec-to-dom`](https://github.com/keshavsoft/spec-to-dom)** (safe mounting — no `innerHTML`). |
| **[`dom-primitive-bindings`](https://github.com/keshavsoft/dom-primitive-bindings)** | `public/*/dom.bindings.json` | One delegated listener per event type on `#app`. Table rows rendered later need no re-binding. |
| **[`dom-primitive-controller`](https://github.com/keshavsoft/dom-primitive-controller)** | `public/*/instructions/findControl.json` | Given a click, walks up to the owning `[data-action]` element — so clicking the text inside a button still resolves to the button. |
| **[`dom-primitive-engine`](https://github.com/keshavsoft/dom-primitive-engine)** | `public/registration/instructions/readForm.json` | Reads the registration form into `{ patientName, mobile }` by following JSON instructions. The field list lives in JSON, not in JavaScript. |

### Repositories studied before building

| Repository | What I took from it |
| --- | --- |
| [`appointment-notifier-v1`](https://github.com/keshavsoft/appointment-notifier-v1) | The `end-points.js` + `handlers/<verb>.js` API layout, mirrored in `server/http/api/v1/`. Also the JSON-file-per-resource storage model. |
| [`appointment-notifier-v2`](https://github.com/keshavsoft/appointment-notifier-v2) | Confirmed Hono + `@hono/node-server` as KeshavSoft's server stack, and the pattern of attaching a realtime server to the running HTTP server. |
| [`appointment-notifier-display`](https://github.com/keshavsoft/appointment-notifier-display), [`-screens`](https://github.com/keshavsoft/appointment-notifier-screens) | Multi-screen display behaviour and audio announcements. |
| [`appointment-booking`](https://github.com/keshavsoft/appointment-booking) | Public-facing booking and token UI conventions. |
| [`json-api-builder`](https://github.com/keshavsoft/json-api-builder), [`json-crud-fs`](https://github.com/keshavsoft/json-crud-fs), [`json-crud-ui-table`](https://github.com/keshavsoft/json-crud-ui-table) | Evaluated for the CRUD requirement — see the note below. |

### A note on the CRUD libraries

The assessment asks to *"use suitable KeshavSoft libraries wherever available"*
for CRUD, so I examined them before writing any persistence code.

`json-api-builder`, `json-crud-fs`, `json-crud-cli` and `json-crud-ui-table`
turned out to be **scaffolding generators**, not runtime libraries — they are
CLI tools that write starter files into a new project (`json-api-builder`'s
README states its V7 pipeline "does not yet generate CRUD handlers"). Running
a generator would have produced boilerplate I would then have had to rewrite
anyway, and would not have been code I could explain line by line.

So I followed KeshavSoft's **JSON-file CRUD pattern** from
`appointment-notifier-v1` instead, and used their *runtime* libraries where
they genuinely are runtime libraries — the DOM and WebSocket primitives above,
which carry every interaction in the app. `server/store/jsonFileStore.js`
documents the one deliberate improvement I made over the pattern
(see [Architecture](docs/ARCHITECTURE.md#why-jsonfilestore-exists)).

---

## Dependencies outside the KeshavSoft org

The assessment asks for these to be listed and justified. There are three, and
each matches what KeshavSoft themselves use.

| Package | Why it is needed |
| --- | --- |
| `hono` + `@hono/node-server` | The HTTP framework. Chosen because `appointment-notifier-v2` uses exactly this pair — rule 5 says not to replace suitable KeshavSoft choices with competing frameworks, so Express would have been the wrong call. |
| `ws` | The WebSocket **server**. Node has a WebSocket client built in but no server. KeshavSoft's `ws-primitive-bindings` binds to a standard `WebSocket` on the browser side, so a native-protocol server is the matching choice (Socket.IO would have needed a client shim). |
| `jsdom` *(dev only)* | Runs the real browser modules in `npm test`. Not shipped. |

No CSS framework, no bundler, no front-end framework. The browser loads the
KeshavSoft packages straight from `node_modules` through an import map.

---

## Features

### Required

- [x] Register a patient by name and mobile number
- [x] Server-generated appointment numbers (`A-001`, `A-002`, …)
- [x] All data saved in a JSON file (`data/appointments.json`)
- [x] Registered appointments listed live
- [x] Call an appointment with a button
- [x] Status management: Waiting · Called · Completed
- [x] Display shows the currently called appointment
- [x] Display shows patient name and appointment number
- [x] Display updates the moment the doctor calls
- [x] Notification sound on a new call

### Bonus

- [x] **WebSocket real-time updates** — no polling anywhere
- [x] **Audio announcements** — a synthesised chime plus a spoken announcement
- [x] **Multiple display screens** — `/display/?screen=lobby`, `/display/?screen=pharmacy`
- [x] **Refresh recovery** — a new socket is sent the full state immediately
- [x] Automatic reconnection with exponential back-off
- [x] Input cleaning (`"+91 98765-43210"` → `9876543210`)
- [x] Full CRUD, including edit and delete
- [x] 19 automated tests

---

## How it works

Commands travel **in** over REST. State travels **out** over one WebSocket.

```
Doctor clicks "Call"
  → POST /api/v1/appointments/:id/call
  → repository enforces "at most one Called appointment"
  → jsonFileStore writes data/appointments.json atomically
  → displayHub broadcasts {type:"called"} then {type:"state"}
  → every screen re-renders; the display plays its chime
```

The display never writes — it only listens. One writer, one file, one
broadcast, so two screens can never disagree.

Full walkthrough, diagrams and design decisions: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

### Project layout

```
app.js                    entry point: HTTP app → listen → attach WebSocket
server/
  config.js               the only file that reads process.env
  domain/                 pure rules (statuses, validation, record creation)
  store/                  jsonFileStore (safe writes) + appointmentRepository (CRUD)
  realtime/               displayHub (broadcast) + attachWebSocketServer
  http/api/v1/            end-points.js + one file per handler
public/
  registration/           Interface A
  display/                Interface B
  shared/                 API client, reconnecting socket, formatters
data/appointments.json    the database
test/                     19 tests
```

Each page folder follows KeshavSoft's **3-file standard**: a `*.bindings.json`
blueprint, an `*.actions.js` behaviour module, and an `index.js` orchestrator.

---

## REST API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/appointments` | List all appointments |
| `POST` | `/api/v1/appointments` | Register a patient |
| `GET` | `/api/v1/appointments/:id` | Read one appointment |
| `PUT` | `/api/v1/appointments/:id` | Update name, mobile or status |
| `DELETE` | `/api/v1/appointments/:id` | Remove an appointment |
| `POST` | `/api/v1/appointments/:id/call` | Call this patient |
| `POST` | `/api/v1/appointments/:id/complete` | Complete this consultation |
| `POST` | `/api/v1/appointments/call-next` | Call whoever has waited longest |
| `POST` | `/api/v1/appointments/reset` | Clear the queue |
| `GET` | `/api/v1/display/state` | Full snapshot (WebSocket fallback) |
| `GET` | `/healthz` | Liveness probe |

```bash
curl -X POST http://localhost:3000/api/v1/appointments \
  -H "Content-Type: application/json" \
  -d '{"patientName":"Asha Rao","mobile":"9876543210"}'

curl -X POST http://localhost:3000/api/v1/appointments/call-next
```

### Stored record

```json
{
  "id": "apt_1797014302926_sz3kug",
  "appointmentNumber": 1,
  "appointmentCode": "A-001",
  "patientName": "Asha Rao",
  "mobile": "9876543210",
  "status": "Waiting",
  "registeredAt": "2026-12-11T18:38:22.926Z",
  "calledAt": null,
  "completedAt": null
}
```

### WebSocket messages

Connect to `/ws?role=display&screen=lobby`.

| `type` | When | Effect on the display |
| --- | --- | --- |
| `state` | on connect, and after every change | Repaint. **Silent** — this is what makes refresh recovery work. |
| `called` | a patient was just called | Flash, chime, spoken announcement. |
| `error` | a server-side failure | Logged / shown. |

---

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Injected by Render |
| `HOST` | `0.0.0.0` | Must stay `0.0.0.0` on a host |
| `APPOINTMENTS_FILE` | `data/appointments.json` | Override the data file (the tests use this) |

---

## Deployment (Render, free tier)

1. Push this repository to GitHub.
2. On <https://render.com> → **New** → **Blueprint** → select the repository.
3. Render reads [`render.yaml`](render.yaml) and builds. First deploy takes
   two or three minutes.
4. Add the resulting `https://<name>.onrender.com` URL to the table at the top.

This project is deployed at
**<https://appointment-notifier-hxhf.onrender.com>** — the hostname carries a
suffix because the service name in `render.yaml` was already taken by another
Render user, and Render subdomains are globally unique.

The free plan supports WebSocket connections, so the live site behaves exactly
like the local one.

Two honest caveats about free hosting:

* **The disk is ephemeral.** `data/appointments.json` resets on every redeploy,
  which is fine for a demo queue. For real use, point `APPOINTMENTS_FILE` at a
  mounted disk or swap `jsonFileStore` for a database — the repository layer is
  the only file that would change.
* **Free services sleep after inactivity.** The first request after a quiet
  spell takes ~30 seconds to wake the container.

---

## Testing

```bash
npm test
```

19 tests, no browser required:

**Backend** (`test/api.test.js`) boots the real `app.js` against a throwaway
JSON file and checks input cleaning, validation messages, the *one Called at a
time* invariant, status transitions, deletion, the snapshot-on-connect, the
`called` → `state` broadcast order, and — the interesting one — that **ten
simultaneous registrations all survive with unique numbers**, which is what the
write queue in `jsonFileStore` exists to guarantee.

**Frontend** (`test/ui.test.js`) loads the *real* page modules under jsdom.
Because the browser's import map and Node's `node_modules` resolution land on
the same files, this exercises the genuine KeshavSoft pipeline: JSON specs
compiled by `json-to-dom`, a click on a nested `<span>` resolved to its button
by `dom-primitive-controller`, and the registration form read by
`dom-primitive-engine` following `readForm.json`.

---

## Screenshots

See [`docs/screenshots/`](docs/screenshots/).

| Interface | Image |
| --- | --- |
| Registration / Doctor Desk | ![Registration interface](docs/screenshots/registration.png) |
| Waiting Room Display | ![Display interface](docs/screenshots/display.png) |

---

## Licence

MIT
