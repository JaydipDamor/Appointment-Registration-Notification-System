/** Read-only endpoints used by the display screens. */
import { Hono } from "hono";

import stateHandler from "./handlers/state.js";

const routes = new Hono();

routes.get("/state", stateHandler);

export default routes;
