import { Hono } from "hono";
import { health } from "./routes/health";

// Keep these calls chained: a typed client reads the routes from the type of `app`.
export const app = new Hono().route("/health", health);
