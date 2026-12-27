import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
type Reminder = {
  id: string;
  message: string;
  due: string;
  readAt: number | null;
  snoozedUntil: string | null;
};
export function Reminders() {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["reminders"],
    enabled: open,
    queryFn: async () => {
      const r = await fetch("/api/reminders");
      if (!r.ok)
        throw Error("Sign in through Settings to view account reminders.");
      return ((await r.json()) as { reminders: Reminder[] }).reminders;
    },
  });
  const update = useMutation({
    mutationFn: async ({ id, snooze }: { id: string; snooze: boolean }) => {
      const date = new Date(Date.now() + 7 * 86400000)
        .toISOString()
        .slice(0, 10);
      const r = await fetch("/api/reminders/" + encodeURIComponent(id), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          read: !snooze,
          snoozedUntil: snooze ? date : null,
        }),
      });
      if (!r.ok) throw Error("Update failed");
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["reminders"] }),
  });
  return (
    <div style={{ position: "relative" }}>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        Alerts
      </button>
      {open && (
        <div
          className="panel"
          style={{
            position: "absolute",
            right: 0,
            top: 25,
            width: 290,
            zIndex: 2,
            margin: 0,
          }}
        >
          <h2>Reminders</h2>
          {query.isLoading && <p>Loading…</p>}
          {query.error && <p role="alert">{query.error.message}</p>}
          {query.data?.length === 0 && <p>No reminders yet.</p>}
          {query.data?.map((r) => (
            <div className="row" key={r.id}>
              <span>
                {r.message}
                <small>
                  {r.due} · {r.readAt ? "Read" : "Unread"}{" "}
                  {r.snoozedUntil && "· Snoozed until " + r.snoozedUntil}
                </small>
                <button
                  onClick={() => update.mutate({ id: r.id, snooze: false })}
                >
                  Mark read
                </button>
                <button
                  onClick={() => update.mutate({ id: r.id, snooze: true })}
                >
                  Snooze 7 days
                </button>
              </span>
            </div>
          ))}
          {update.error && <p role="alert">{update.error.message}</p>}
        </div>
      )}
    </div>
  );
}
