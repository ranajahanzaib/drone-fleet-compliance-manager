import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { records, reminders, sourceSnapshots } from "./schema";
const urls = [
  "https://www.faa.gov/uas/getting_started/register_drone",
  "https://www.faa.gov/uas/getting_started/remote_id",
  "https://www.faa.gov/uas/recreational_flyers",
  "https://www.faa.gov/uas/commercial_operators/become_a_drone_pilot",
];
export async function monitor(env: Env) {
  const db = drizzle(env.DB);
  for (const url of urls) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) continue;
      const reader = response.body?.getReader();
      if (!reader) continue;
      const chunks: Uint8Array[] = [];
      let size = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 4_000_000) {
          await reader.cancel();
          throw Error("Source too large");
        }
        chunks.push(value);
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.length;
      }
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      )
        .map((x) => x.toString(16).padStart(2, "0"))
        .join("");
      const previous = await db
        .select()
        .from(sourceSnapshots)
        .where(eq(sourceSnapshots.url, url))
        .orderBy(desc(sourceSnapshots.retrievedAt))
        .get();
      if (previous?.hash !== hash)
        await db.insert(sourceSnapshots).values({
          id: crypto.randomUUID(),
          url,
          hash,
          retrievedAt: Date.now(),
          status: previous ? "Requires review" : "Baseline",
        });
    } catch {
      console.warn(JSON.stringify({ event: "source_monitor_failed", url }));
    }
  }
  const workspaces = await db
    .select()
    .from(records)
    .where(eq(records.kind, "workspace"));
  const today = new Date().toISOString().slice(0, 10),
    limit = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  for (const row of workspaces) {
    let data: { aircraft?: { id: string; name: string; expires: string }[] };
    try {
      data = JSON.parse(row.payload);
    } catch {
      continue;
    }
    for (const aircraft of data.aircraft || []) {
      if (!aircraft.expires || aircraft.expires > limit) continue;
      const id =
        row.userId + ":registration:" + aircraft.id + ":" + aircraft.expires;
      await db
        .insert(reminders)
        .values({
          id,
          userId: row.userId,
          message: "Registration renewal: " + aircraft.name,
          due: aircraft.expires,
        })
        .onConflictDoNothing();
    }
  }
  return today;
}
