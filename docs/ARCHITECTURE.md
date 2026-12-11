# Architecture

## One sentence

Commands travel **in** over REST; state travels **out** over one WebSocket — and
both interfaces render themselves from JSON specifications rather than from
hand-written HTML strings.

---

## The shape of the system

```
┌───────────────────────────┐          ┌──────────────────────────┐
│  A. Registration / Doctor │          │  B. Waiting-room Display │
│     /registration/        │          │     /display/            │
└─────────────┬─────────────┘          └────────────┬─────────────┘
              │                                     │
    POST/PUT/DELETE  (commands)          (no writes — read-only screen)
              │                                     │
              ▼                                     │
┌──────────────────────────────────────┐            │
│  Hono HTTP app                       │            │
│  /api/v1/appointments/...            │            │
└─────────────┬────────────────────────┘            │
              │                                     │
              ▼                                     │
┌──────────────────────────────────────┐            │
│  appointmentRepository               │            │
│  register / call / complete / remove │            │
└─────────────┬────────────────────────┘            │
              │                                     │
              ▼                                     │
┌──────────────────────────────────────┐            │
│  jsonFileStore — serialised, atomic  │            │
│  data/appointments.json              │            │
└─────────────┬────────────────────────┘            │
              │                                     │
              ▼                                     │
┌──────────────────────────────────────┐            │
│  displayHub.broadcast()              │────────────┘
│  {type:"state"} / {type:"called"}    │   WebSocket  /ws
└──────────────────────────────────────┘   (every open screen)
```

The display never writes. It only listens. That is why two browser windows can
never disagree: there is exactly one writer, one file, and one broadcast.

---

## Why REST in, WebSocket out

A single bidirectional channel would have worked, but splitting the directions
buys three things that matter here:

1. **Every command is debuggable with `curl`.** The whole app can be driven from
   a terminal without opening a browser — which is how the test suite works.
2. **Commands get a reply; broadcasts do not need one.** A failed registration
   returns `422` with the list of broken rules, straight back to the form that
   sent it. Push messages carry no such obligation.
3. **A dropped socket degrades, it does not break.** Both pages fetch
   `/api/v1/display/state` on load, so they are correct even before the socket
   opens, and `shared/realtime.js` reconnects with exponential back-off.

---

## The write path, step by step

Doctor presses **Call** on appointment `apt_7`:

| # | Where | What happens |
| --- | --- | --- |
| 1 | `public/registration/dom.bindings.json` | `click` is declared to route to `runControlAction` |
| 2 | `dom-primitive-bindings` | the single listener on `#app` fires that action |
| 3 | `dom-primitive-controller` | walks up from the clicked node to the `[data-action]` button |
| 4 | `dom.actions.js` | reads `data-action="call"`, `data-id="apt_7"`, calls the API client |
| 5 | `POST /api/v1/appointments/apt_7/call` | Hono routes to `handlers/call.js` |
| 6 | `appointmentRepository.call()` | enforces *at most one Called appointment* |
| 7 | `jsonFileStore.update()` | queued read → mutate → atomic write |
| 8 | `displayHub.broadcastCall()` | sends `{type:"called"}` then `{type:"state"}` |
| 9 | `ws-primitive-bindings` (every screen) | routes each message by `type` to a named action |
| 10 | `@keshavsoft/json-to-dom` | compiles the new JSON spec into DOM; the chime plays |

Steps 1–4 and 9–10 contain no `querySelector`, no `innerHTML` and no
`onmessage` switch. That is the whole point of the KeshavSoft primitives.

---

## Two invariants worth knowing

**At most one appointment is `Called`.**
Enforced in `appointmentRepository.call()`: calling a new patient marks the
previously called one `Completed`. A real doctor only moves on when the
previous consultation is over, so the data models the clinic rather than the
UI. This is tested in `test/api.test.js`.

**Appointment numbers are never reused.**
`lastAppointmentNumber` is a monotonic counter stored next to the records.
Deleting appointment 3 does not let the next patient become 3 again — numbers
are called out loud in a waiting room, so re-issuing one would be a real-world
bug.

---

## Why `jsonFileStore` exists

KeshavSoft's own `appointment-notifier-v1` reads and writes its JSON inline in
each handler (`http/v3/api/v1/clinics/handlers/*.js`). That is perfectly clear
for a demo, but two near-simultaneous requests expose two problems:

* **lost updates** — both handlers read the same snapshot, both write, the
  first write vanishes;
* **torn files** — a crash during `writeFile` leaves JSON that will not parse,
  and the app never starts again.

`server/store/jsonFileStore.js` keeps the same "it is just a JSON file" model
and fixes both: every mutation goes through a promise-chained queue, and writes
go to `appointments.json.tmp` before an atomic `rename`. The test *"concurrent
registrations never lose a write"* fires ten registrations at once and asserts
all ten survive with unique numbers.

---

## How the browser loads npm packages without a bundler

Each page carries an **import map**:

```html
<script type="importmap">
{ "imports": { "@keshavsoft/json-to-dom": "/vendor/@keshavsoft/json-to-dom/src/index.js" } }
</script>
```

and `createHttpApp.js` serves `/vendor/*` directly from `node_modules`. So the
browser runs the exact versions pinned in `package.json` — no build step, no
CDN, and no way for the deployed code to drift from the lockfile.

A pleasant side effect: Node resolves those same bare specifiers from
`node_modules` too, which is why `test/ui.test.js` can load the real page
modules under jsdom and exercise the genuine library pipeline.

---

## File map

| Path | Responsibility |
| --- | --- |
| `app.js` | composition root: build app → listen → attach WebSocket |
| `server/config.js` | the only file that reads `process.env` |
| `server/domain/` | pure rules: statuses, validation, record creation |
| `server/store/jsonFileStore.js` | generic safe JSON-file persistence |
| `server/store/appointmentRepository.js` | all CRUD, in the language of the problem |
| `server/realtime/displayHub.js` | who is connected, and the message contract |
| `server/realtime/attachWebSocketServer.js` | upgrade handling, snapshot on connect |
| `server/http/api/v1/**` | `end-points.js` + one file per handler |
| `public/shared/` | API client, reconnecting socket, formatters |
| `public/registration/` | Interface A |
| `public/display/` | Interface B |
| `test/` | 19 tests covering both halves |
