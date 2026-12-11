/**
 * The appointment resource's route table.
 *
 * Layout note: this `end-points.js` + `handlers/<verb>.js` split follows the
 * convention used in KeshavSoft's own `appointment-notifier-v1`
 * (`http/v3/api/v1/clinics/`). One file lists the URLs, one file per handler
 * holds the behaviour - so a route is easy to find and easy to change.
 */

import { Hono } from "hono";

import listHandler from "./handlers/list.js";
import createHandler from "./handlers/create.js";
import readHandler from "./handlers/read.js";
import updateHandler from "./handlers/update.js";
import removeHandler from "./handlers/remove.js";
import callHandler from "./handlers/call.js";
import callNextHandler from "./handlers/call-next.js";
import completeHandler from "./handlers/complete.js";
import resetHandler from "./handlers/reset.js";

const routes = new Hono();

// Literal paths must be registered before "/:id", otherwise "call-next"
// would be captured as an appointment id.
routes.post("/call-next", callNextHandler);
routes.post("/reset", resetHandler);

routes.get("/", listHandler);
routes.post("/", createHandler);

routes.get("/:id", readHandler);
routes.put("/:id", updateHandler);
routes.delete("/:id", removeHandler);

routes.post("/:id/call", callHandler);
routes.post("/:id/complete", completeHandler);

export default routes;
