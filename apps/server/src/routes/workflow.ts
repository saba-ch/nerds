import { Hono } from "hono";
import { flow } from "../lib/workflow";

export const workflow = new Hono().post("/flow", (c) => flow(c.req.raw));
