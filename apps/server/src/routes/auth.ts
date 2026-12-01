import { Hono } from "hono";
import { auth } from "../lib/auth";

export const authHandler = new Hono().all("/*", (c) => auth.handler(c.req.raw));
