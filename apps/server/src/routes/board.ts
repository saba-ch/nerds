import { Hono } from "hono";
import { team } from "../lib/board";

export const boardApi = new Hono().all("/*", (c) => team.fetch(c.req.raw));
