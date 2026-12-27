export const RULESET = "us-2026-12-19.2";
export type Check = {
  name: string;
  state: "pass" | "fail" | "review";
  reason: string;
  source: string;
};
export type Aircraft = {
  id: string;
  name: string;
  model: string;
  serial: string;
  weight: number;
  registration: string;
  expires: string;
  category: "recreational" | "part107";
  damage: boolean;
  remote: "standard" | "module" | "fria" | "unknown";
  checked: boolean;
};
export type Context = {
  date: string;
  category: "recreational" | "part107";
  credential: boolean;
  airspace: boolean;
  weather: boolean;
  remoteConfirmed: boolean;
  batterySafe: boolean;
  batteryDamaged?: boolean;
  maintenanceCurrent?: boolean;
  documentation?: boolean;
  friaConfirmed?: boolean;
};
export function evaluate(a: Aircraft, c: Context): Check[] {
  const faa = "https://www.faa.gov/uas/getting_started/register_drone";
  const checks: Check[] = [];
  const add = (
    name: string,
    state: Check["state"],
    reason: string,
    source: string,
  ) => checks.push({ name, state, reason, source });
  add(
    "Pilot requirements",
    c.credential ? "pass" : "review",
    c.credential
      ? "Pilot confirmed applicable credentials."
      : "Confirm TRUST or Part 107 certificate and knowledge recency as applicable.",
    c.category === "part107"
      ? "https://www.faa.gov/uas/commercial_operators/become_a_drone_pilot"
      : "https://www.faa.gov/uas/recreational_flyers",
  );
  const required =
    c.category === "part107" || a.weight >= 250 || !!a.registration;
  if (!Number.isFinite(a.weight) || a.weight <= 0)
    add(
      "Operating weight",
      "review",
      "Enter the actual operating weight.",
      faa,
    );
  if (!required)
    add(
      "Registration",
      "pass",
      "Recreational aircraft below 250 g without recorded registration.",
      faa,
    );
  else if (!a.registration || !a.expires)
    add(
      "Registration",
      "review",
      "Record applicable registration and expiration.",
      faa,
    );
  else if (a.category !== c.category || a.expires < c.date)
    add(
      "Registration",
      "fail",
      "Registration category does not match or registration has expired.",
      faa,
    );
  else
    add(
      "Registration",
      "pass",
      "Recorded registration matches operation and date.",
      faa,
    );
  const remoteSource = "https://www.faa.gov/uas/getting_started/remote_id";
  if (!required)
    add("Remote ID", "pass", "Registration exemption may apply.", remoteSource);
  else if (
    a.remote === "unknown" ||
    !c.remoteConfirmed ||
    (a.remote === "fria" && !c.friaConfirmed)
  )
    add(
      "Remote ID",
      "review",
      "Confirm applicable operating mode, registration association and limitations. FRIA operations require visual line of sight within the area.",
      remoteSource,
    );
  else
    add(
      "Remote ID",
      "pass",
      "User confirmed applicable mode and limitations; broadcasting is not independently verified.",
      remoteSource,
    );
  add(
    "Aircraft condition",
    a.damage ? "fail" : a.checked ? "pass" : "review",
    a.damage
      ? "Damage reported. Resolve before flight."
      : "Confirm aircraft inspection.",
    "https://www.ecfr.gov/current/title-14/section-107.15",
  );
  add(
    "Battery condition",
    c.batteryDamaged ? "fail" : c.batterySafe ? "pass" : "review",
    c.batteryDamaged
      ? "Damage or swelling reported. Remove battery from service."
      : "Confirm inspection and absence of swelling or damage.",
    "https://www.ecfr.gov/current/title-14/section-107.49",
  );
  add(
    "Maintenance",
    c.maintenanceCurrent ? "pass" : "review",
    "Confirm applicable maintenance is current.",
    "https://www.ecfr.gov/current/title-14/section-107.15",
  );
  add(
    "Documentation",
    c.documentation ? "pass" : "review",
    "Confirm required documents are available.",
    "https://www.faa.gov/uas/getting_started",
  );
  add(
    "Airspace",
    c.airspace ? "pass" : "review",
    "Manually verify airspace and any required authorization.",
    "https://www.faa.gov/uas/getting_started",
  );
  add(
    "Weather",
    c.weather ? "pass" : "review",
    "Confirm current weather and operating conditions.",
    "https://www.ecfr.gov/current/title-14/section-107.49",
  );
  return checks;
}
export function verdict(checks: Check[]) {
  return checks.some((c) => c.state === "fail")
    ? "Do not fly"
    : checks.some((c) => c.state === "review")
      ? "Review required"
      : "Checklist complete";
}
export function recencyDeadline(date: string) {
  const d = new Date(date + "T00:00:00Z");
  if (!Number.isFinite(d.getTime())) throw new Error("Invalid date");
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 25, 0))
    .toISOString()
    .slice(0, 10);
}
