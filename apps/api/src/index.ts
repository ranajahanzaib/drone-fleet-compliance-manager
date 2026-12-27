import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { z } from "zod";
import { monitor } from "./monitor";
import * as schema from "./schema";
type Bindings = Env & { BETTER_AUTH_SECRET: string; BETTER_AUTH_URL: string };
const app = new Hono<{ Bindings: Bindings; Variables: { userId: string } }>();
function auth(env: Bindings) {
  return betterAuth({
    database: drizzleAdapter(drizzle(env.DB, { schema }), {
      provider: "sqlite",
      schema,
    }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.BETTER_AUTH_URL],
    emailAndPassword: { enabled: true },
    rateLimit: { enabled: true },
  });
}
app.all("/api/auth/*", (c) => auth(c.env).handler(c.req.raw));
app.use("/api/workspace", async (c, next) => {
  const session = await auth(c.env).api.getSession({
    headers: c.req.raw.headers,
  });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  c.set("userId", session.user.id);
  await next();
});
const payload = z.object({
  aircraft: z.array(z.unknown()).max(1000),
  records: z.record(z.string(), z.array(z.unknown()).max(10000)),
});
app.get("/api/workspace", async (c) => {
  const db = drizzle(c.env.DB);
  const row = await db
    .select()
    .from(schema.records)
    .where(
      and(
        eq(schema.records.userId, c.get("userId")),
        eq(schema.records.kind, "workspace"),
      ),
    )
    .get();
  return c.json({ workspace: row ? JSON.parse(row.payload) : null });
});
app.put("/api/workspace", async (c) => {
  const parsed = payload.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid workspace" }, 400);
  const owner = c.get("userId");
  await drizzle(c.env.DB)
    .insert(schema.records)
    .values({
      id: owner + ":workspace",
      userId: owner,
      kind: "workspace",
      payload: JSON.stringify(parsed.data),
      updatedAt: Date.now(),
    })
    .onConflictDoUpdate({
      target: schema.records.id,
      set: { payload: JSON.stringify(parsed.data), updatedAt: Date.now() },
    });
  return c.json({ ok: true });
});
app.get("/api/reminders", async (c) => {
  const session = await auth(c.env).api.getSession({
    headers: c.req.raw.headers,
  });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const rows = await drizzle(c.env.DB)
    .select()
    .from(schema.reminders)
    .where(eq(schema.reminders.userId, session.user.id));
  return c.json({ reminders: rows });
});
app.patch("/api/reminders/:id", async (c) => {
  const session = await auth(c.env).api.getSession({
    headers: c.req.raw.headers,
  });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const parsed = z
    .object({
      read: z.boolean(),
      snoozedUntil: z.string().date().nullable().optional(),
    })
    .safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid reminder" }, 400);
  await drizzle(c.env.DB)
    .update(schema.reminders)
    .set({
      readAt: parsed.data.read ? Date.now() : null,
      snoozedUntil: parsed.data.snoozedUntil,
    })
    .where(
      and(
        eq(schema.reminders.id, c.req.param("id")),
        eq(schema.reminders.userId, session.user.id),
      ),
    );
  return c.json({ ok: true });
});
app.onError(
  () =>
    new Response(JSON.stringify({ error: "Request failed" }), {
      status: 500,
      headers: { "content-type": "application/json" },
    }),
);
export default {
  fetch: app.fetch,
  scheduled: async (_event: ScheduledController, env: Bindings) => {
    await monitor(env);
  },
};
