/** Mounts every v1 resource. Adding v2 later means adding one sibling folder. */
import { Hono } from "hono";

import appointmentRoutes from "./appointments/end-points.js";
import displayRoutes from "./display/end-points.js";

const routes = new Hono();

routes.route("/appointments", appointmentRoutes);
routes.route("/display", displayRoutes);

export default routes;
