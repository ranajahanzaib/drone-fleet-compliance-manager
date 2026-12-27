import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { flexRender, tableFeatures, useTable } from "@tanstack/react-table";
import {
  AlertTriangle,
  BadgeCheck,
  BatteryCharging,
  Boxes,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Files,
  LayoutDashboard,
  Menu,
  Plane,
  Plus,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Wrench,
  X,
} from "lucide-react";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useForm } from "react-hook-form";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import dji from "../../../data/drone-models/dji.json";
import other from "../../../data/drone-models/other.json";
import {
  evaluate,
  RULESET,
  verdict,
  type Aircraft,
  type Context,
} from "../../../packages/domain/src/readiness";
import { Account } from "./account";
import { Purchase } from "./purchase";
import { fields } from "./record-fields";
import { Reminders } from "./reminders";
import "./style.css";
import { Button, Modal } from "./ui";
const catalog = [...dji, ...other];
const sections = [
  ["Overview", LayoutDashboard],
  ["My Fleet", Plane],
  ["Model Registry", Boxes],
  ["Pre-Flight", ClipboardCheck],
  ["Flight Log", Plane],
  ["Batteries", BatteryCharging],
  ["Maintenance", Wrench],
  ["Pilot Credentials", BadgeCheck],
  ["Documents", Files],
  ["Regulatory Watch", Radio],
  ["Settings", Settings],
] as const;
const initial: Aircraft[] = [
  "Survey One",
  "Field Scout",
  "Pocket Flyer",
  "North Star",
  "Airframe Five",
  "Travel Mini",
].map((name, i) => ({
  id: String(i),
  name,
  model: [
    "DJI Air 3",
    "Autel EVO II",
    "DJI Mini 3",
    "DJI Mavic 3",
    "Parrot ANAFI",
    "DJI Mini 4 Pro",
  ][i],
  serial: "DEMO" + (12000 + i),
  weight: i === 2 || i === 5 ? 249 : 720,
  registration: "DEMO-" + i,
  expires: "2028-12-31",
  category: "recreational",
  damage: i === 1,
  remote: i === 2 ? "unknown" : "standard",
  checked: i === 0 || i === 3,
}));
type RecordItem = { id: string; [key: string]: string };
type Store = { aircraft: Aircraft[]; records: Record<string, RecordItem[]> };
const seed: Store = {
  aircraft: initial,
  records: {
    Batteries: [
      { id: "b1", name: "Pack 01", detail: "Inspection due" },
      { id: "b2", name: "Pack 02", detail: "Inspected" },
    ],
    Maintenance: [
      { id: "m1", name: "Propeller inspection", detail: "Survey One" },
    ],
    "Flight Log": [{ id: "f1", name: "Survey One", detail: "25 minutes" }],
  },
};
function App() {
  const [store, setStore] = useState<Store>(() => {
    try {
      return JSON.parse(localStorage.getItem("hangarlog") || "null") || seed;
    } catch {
      return seed;
    }
  });
  const [editingRecord, setEditingRecord] = useState<RecordItem | null>(null);
  const [section, nav] = useState("Overview"),
    [query, search] = useState(""),
    [dialog, modal] = useState(""),
    [selected, select] = useState(""),
    [light, theme] = useState(false),
    [collapsed, collapse] = useState(false),
    [result, setResult] = useState("");
  const save = (s: Store) => {
    setStore(s);
    localStorage.setItem("hangarlog", JSON.stringify(s));
  };
  const go = (s: string) => {
    nav(s);
    search("");
    select("");
    setResult("");
  };
  const [purchaseModel, setPurchaseModel] = useState("");
  const [brand, setBrand] = useState("All"),
    [shortlist, setShortlist] = useState<string[]>(() =>
      JSON.parse(localStorage.getItem("hangarlog-shortlist") || "[]"),
    );
  const form = useForm();
  const aircraft = store.aircraft.find((a) => a.id === selected);
  const submit = (f: FormData) => {
    const v = (k: string) => String(f.get(k) || "");
    if (dialog === "Aircraft") {
      const a: Aircraft = {
        id: aircraft?.id || crypto.randomUUID(),
        name: v("name"),
        model: v("model"),
        serial: v("serial"),
        weight: Number(v("weight")),
        registration: v("registration"),
        expires: v("expires"),
        category: v("category") as Aircraft["category"],
        remote: v("remote") as Aircraft["remote"],
        damage: f.has("damage"),
        checked: f.has("checked"),
      };
      save({
        ...store,
        aircraft: aircraft
          ? store.aircraft.map((x) => (x.id === a.id ? a : x))
          : [...store.aircraft, a],
      });
      select("");
    } else if (dialog === "Record") {
      save({
        ...store,
        records: {
          ...store.records,
          [section]: [
            ...(store.records[section] || []).filter(
              (r) => r.id !== editingRecord?.id,
            ),
            {
              id: editingRecord?.id || crypto.randomUUID(),
              name: v("name"),
              detail: v("detail"),
              ...Object.fromEntries(
                (fields[section] || []).map((f) => [f.key, v(f.key)]),
              ),
            },
          ],
        },
      });
    } else if (dialog === "Evaluate") {
      const a = store.aircraft.find((x) => x.id === v("aircraft"));
      if (a) {
        const c: Context = {
          date: v("date"),
          category: v("category") as Context["category"],
          credential: f.has("credential"),
          airspace: f.has("airspace"),
          weather: f.has("weather"),
          remoteConfirmed: f.has("remoteConfirmed"),
          batterySafe: f.has("batterySafe"),
          batteryDamaged: f.has("batteryDamaged"),
          maintenanceCurrent: f.has("maintenanceCurrent"),
          documentation: f.has("documentation"),
          friaConfirmed: f.has("friaConfirmed"),
        };
        const checks = evaluate(a, c);
        const evaluation = {
          id: crypto.randomUUID(),
          name: a.name,
          detail: verdict(checks),
          aircraftId: a.id,
          date: c.date,
          evaluatedAt: new Date().toISOString(),
          ruleset: RULESET,
          snapshot: JSON.stringify({ checks, context: c, aircraft: a }),
        };
        save({
          ...store,
          records: {
            ...store.records,
            "Pre-Flight": [...(store.records["Pre-Flight"] || []), evaluation],
          },
        });
        setResult(
          verdict(checks) +
            " · " +
            RULESET +
            "\n" +
            checks
              .map(
                (x) =>
                  x.state + " · " + x.name + " — " + x.reason + "\n" + x.source,
              )
              .join("\n"),
        );
      }
    }
    modal("");
  };
  const edit = (a: Aircraft) => {
    select(a.id);
    modal("Aircraft");
  };
  return (
    <div className={light ? "shell light" : "shell"}>
      <aside className={collapsed ? "collapsed" : ""}>
        <div className="brand">
          <span className="mark">
            <Plane size={23} />
          </span>
          {!collapsed && <b>HangarLog</b>}
        </div>
        <div className="navlabel">{!collapsed && "WORKSPACE"}</div>
        <nav>
          {sections.map(([s, I]) => (
            <button
              title={s}
              className={section === s ? "active" : ""}
              key={s}
              onClick={() => go(s)}
            >
              <I size={19} />
              {!collapsed && s}
            </button>
          ))}
        </nav>
        <div className="asidefoot">
          <ShieldCheck size={20} />
          {!collapsed && (
            <span>
              Demo workspace<small>Local browser storage</small>
            </span>
          )}
        </div>
      </aside>
      <main>
        <header>
          <button
            aria-label="Toggle navigation"
            onClick={() => collapse(!collapsed)}
          >
            <Menu size={20} />
          </button>
          <div className="search">
            <Search size={18} />
            <input
              placeholder="Search workspace..."
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <button aria-label="Toggle theme" onClick={() => theme(!light)}>
            <Sun size={19} />
          </button>
          <Reminders />
          <span className="avatar">DL</span>
        </header>
        <article>
          {query ? (
            <>
              <h1>Search results</h1>
              {store.aircraft
                .filter((a) =>
                  (a.name + a.model + a.serial)
                    .toLowerCase()
                    .includes(query.toLowerCase()),
                )
                .map((a) => (
                  <button className="row" key={a.id} onClick={() => edit(a)}>
                    {a.name} · {a.model}
                  </button>
                ))}
              {Object.entries(store.records).flatMap(([s, rs]) =>
                rs
                  .filter((r) =>
                    (r.name + r.detail)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  )
                  .map((r) => (
                    <button className="row" key={r.id} onClick={() => go(s)}>
                      {s} · {r.name}
                    </button>
                  )),
              )}
            </>
          ) : (
            <>
              <div className="eyebrow">
                <span className="dot" /> FLIGHT OPERATIONS
              </div>
              <div className="heading">
                <div>
                  <h1>{section}</h1>
                  <p>
                    {section === "Overview"
                      ? "Your fleet readiness and operational priorities at a glance."
                      : "Manage your " + section.toLowerCase() + " workspace."}
                  </p>
                </div>
                {!["Model Registry", "Regulatory Watch", "Settings"].includes(
                  section,
                ) && (
                  <Button
                    onClick={() => {
                      select("");
                      setEditingRecord(null);
                      modal(
                        section === "Overview" || section === "My Fleet"
                          ? "Aircraft"
                          : section === "Pre-Flight"
                            ? "Evaluate"
                            : "Record",
                      );
                    }}
                  >
                    <Plus size={18} />
                    {section === "Overview" || section === "My Fleet"
                      ? "Add aircraft"
                      : section === "Pre-Flight"
                        ? "New checklist"
                        : "Add record"}
                  </Button>
                )}
              </div>
              {section === "Overview" && (
                <>
                  <div className="metrics">
                    {[
                      ["Fleet aircraft", store.aircraft.length, Plane],
                      [
                        "Inspected",
                        store.aircraft.filter((a) => a.checked && !a.damage)
                          .length,
                        ShieldCheck,
                      ],
                      [
                        "Damage reported",
                        store.aircraft.filter((a) => a.damage).length,
                        AlertTriangle,
                      ],
                      [
                        "Renewals due",
                        store.aircraft.filter(
                          (a) =>
                            a.expires &&
                            a.expires <=
                              new Date(Date.now() + 30 * 86400000)
                                .toISOString()
                                .slice(0, 10),
                        ).length,
                        Clock,
                      ],
                    ].map(([label, n, I]) => {
                      const Icon = I as typeof Plane;
                      return (
                        <div className="metric" key={String(label)}>
                          <Icon size={20} />
                          <strong>{String(n)}</strong>
                          <span>{String(label)}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="sectionhead">
                    <h2>Fleet overview</h2>
                    <button onClick={() => go("My Fleet")}>
                      View fleet <ChevronRight size={16} />
                    </button>
                  </div>
                </>
              )}
              {(section === "Overview" || section === "My Fleet") && (
                <div className="fleet">
                  {store.aircraft.map((a, i) => (
                    <button className="card" key={a.id} onClick={() => edit(a)}>
                      <div className="art">
                        <Drone />
                        <span> AIRFRAME / 0{i + 1}</span>
                      </div>
                      <div className="cardbody">
                        <h3>{a.name}</h3>
                        <p>{a.model}</p>
                        <div className="cardfoot">
                          <code>••••{a.serial.slice(-4)}</code>
                          <span
                            className={
                              "badge " +
                              (a.damage ? "bad" : a.checked ? "good" : "warn")
                            }
                          >
                            {a.damage
                              ? "Damage reported"
                              : a.checked
                                ? "Inspected"
                                : "Review needed"}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {section === "Pre-Flight" && (
                <>
                  <p>
                    Evaluate recorded checks manually. Results do not grant
                    permission to fly.
                  </p>
                  {result && (
                    <>
                      <pre>{result}</pre>
                      <button onClick={() => window.print()}>
                        Print checklist
                      </button>
                    </>
                  )}
                  {(store.records["Pre-Flight"] || []).map((r) => (
                    <div className="row" key={r.id}>
                      {r.name} · {r.detail}
                      <button
                        onClick={() => setResult(JSON.stringify(r, null, 2))}
                      >
                        View saved evaluation
                      </button>
                    </div>
                  ))}
                </>
              )}
              {section === "Model Registry" && (
                <div className="panel">
                  <h2>Model research</h2>
                  <p>
                    Manufacturer references are product evidence only. FCC
                    authorization requires an exact aircraft variant and grant.
                  </p>
                  <label>
                    Manufacturer{" "}
                    <select
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                    >
                      {[
                        "All",
                        ...new Set(catalog.map((m) => m.manufacturer)),
                        "Saved",
                      ].map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </select>
                  </label>
                  <table>
                    <thead>
                      <tr>
                        <th>Model</th>
                        <th>Weight</th>
                        <th>Authorization</th>
                        <th>Source</th>
                        <th>Shortlist</th>
                      </tr>
                    </thead>
                    <tbody>
                      {catalog
                        .filter(
                          (m) =>
                            brand === "All" ||
                            m.manufacturer === brand ||
                            (brand === "Saved" && shortlist.includes(m.id)),
                        )
                        .map((m) => (
                          <tr key={m.id}>
                            <td>
                              {m.name}
                              <button onClick={() => setPurchaseModel(m.name)}>
                                Evaluate purchase
                              </button>
                            </td>
                            <td>
                              {m.weightGrams ? m.weightGrams + " g" : "Unknown"}
                            </td>
                            <td>Requires review</td>
                            <td>
                              <a
                                href={m.source}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Manufacturer ↗
                              </a>
                            </td>
                            <td>
                              <button
                                onClick={() => {
                                  const next = shortlist.includes(m.id)
                                    ? shortlist.filter((id) => id !== m.id)
                                    : [...shortlist, m.id];
                                  setShortlist(next);
                                  localStorage.setItem(
                                    "hangarlog-shortlist",
                                    JSON.stringify(next),
                                  );
                                }}
                              >
                                {shortlist.includes(m.id) ? "Remove" : "Save"}
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  <button
                    onClick={() => {
                      const csv = [
                        "Model,Manufacturer,Authorization,Source",
                        ...catalog
                          .filter(
                            (m) =>
                              brand === "All" ||
                              m.manufacturer === brand ||
                              (brand === "Saved" && shortlist.includes(m.id)),
                          )
                          .map((m) =>
                            [m.name, m.manufacturer, m.authorization, m.source]
                              .map((v) => '"' + v.replaceAll('"', '""') + '"')
                              .join(","),
                          ),
                      ].join("\n");
                      const url = URL.createObjectURL(
                        new Blob([csv], { type: "text/csv" }),
                      );
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "models.csv";
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    Export CSV
                  </button>
                  {purchaseModel && (
                    <Purchase key={purchaseModel} model={purchaseModel} />
                  )}
                </div>
              )}
              {section === "Regulatory Watch" && (
                <div className="panel">
                  <h2>Official resources</h2>
                  {[
                    [
                      "FAA registration",
                      "https://www.faa.gov/uas/getting_started/register_drone",
                    ],
                    [
                      "FAA Remote ID",
                      "https://www.faa.gov/uas/getting_started/remote_id",
                    ],
                    [
                      "Remote pilot requirements",
                      "https://www.faa.gov/uas/commercial_operators/become_a_drone_pilot",
                    ],
                    [
                      "FCC equipment authorization",
                      "https://www.fcc.gov/oet/ea",
                    ],
                  ].map(([n, u]) => (
                    <p key={u}>
                      <a href={u} target="_blank">
                        {n} ↗
                      </a>
                    </p>
                  ))}
                </div>
              )}
              {section === "Settings" && (
                <Account
                  getWorkspace={() => store}
                  loadWorkspace={(x) => save(x as Store)}
                />
              )}
              {section === "Settings" && (
                <div className="panel">
                  <button onClick={() => theme(!light)}>
                    Toggle appearance
                  </button>
                  <button
                    onClick={() => {
                      const url = URL.createObjectURL(
                        new Blob([JSON.stringify(store, null, 2)], {
                          type: "application/json",
                        }),
                      );
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "hangarlog.json";
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    Export workspace
                  </button>
                </div>
              )}
              {[
                "Flight Log",
                "Batteries",
                "Maintenance",
                "Pilot Credentials",
                "Documents",
              ].includes(section) && (
                <div className="panel">
                  {(store.records[section] || []).map((r) => (
                    <div className="row" key={r.id}>
                      <span>
                        {r.name} · {r.detail}
                        <small>
                          {(fields[section] || [])
                            .filter((f) => r[f.key])
                            .map((f) => f.label + ": " + r[f.key])
                            .join(" · ")}
                        </small>
                      </span>
                      <div>
                        <button
                          onClick={() => {
                            setEditingRecord(r);
                            modal("Record");
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() =>
                            save({
                              ...store,
                              records: {
                                ...store.records,
                                [section]: store.records[section].filter(
                                  (x) => x.id !== r.id,
                                ),
                              },
                            })
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                  {!store.records[section]?.length && (
                    <p>No records yet. Add a record to begin.</p>
                  )}
                </div>
              )}
              {section === "My Fleet" && (
                <FleetTable aircraft={store.aircraft} onEdit={edit} />
              )}
              {section === "Overview" && (
                <div className="panel">
                  <div className="sectionhead">
                    <h2>Operational priorities</h2>
                  </div>
                  <p>
                    {store.aircraft.filter((a) => a.damage).length} aircraft
                    with reported damage
                  </p>
                  <FleetChart aircraft={store.aircraft} />
                  <button onClick={() => go("Pre-Flight")}>
                    Open pre-flight <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </article>
      </main>
      <Modal open={!!dialog} onClose={() => modal("")}>
        <form
          onSubmit={(e) => {
            const data = new FormData(e.currentTarget);
            void form.handleSubmit(() => submit(data))(e);
          }}
        >
          <div className="sectionhead">
            <h2>{dialog}</h2>
            <button type="button" aria-label="Close" onClick={() => modal("")}>
              <X />
            </button>
          </div>
          {dialog === "Aircraft" ? (
            <>
              {[
                ["name", "Nickname"],
                ["model", "Model"],
                ["serial", "Serial number"],
                ["weight", "Operating weight (g)"],
                ["registration", "Registration number"],
                ["expires", "Expiration date"],
              ].map(([k, l]) => (
                <label key={k}>
                  {l}
                  <input
                    {...form.register(k)}
                    required={["name", "model", "weight"].includes(k)}
                    type={
                      k === "weight"
                        ? "number"
                        : k === "expires"
                          ? "date"
                          : "text"
                    }
                    defaultValue={String(aircraft?.[k as keyof Aircraft] ?? "")}
                  />
                </label>
              ))}
              <label>
                Category
                <select name="category" defaultValue={aircraft?.category}>
                  <option value="recreational">Recreational</option>
                  <option value="part107">Part 107</option>
                </select>
              </label>
              <label>
                Remote ID
                <select
                  name="remote"
                  defaultValue={aircraft?.remote || "unknown"}
                >
                  {["unknown", "standard", "module", "fria"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  name="damage"
                  defaultChecked={aircraft?.damage}
                />{" "}
                Damage reported
              </label>
              <label>
                <input
                  type="checkbox"
                  name="checked"
                  defaultChecked={aircraft?.checked}
                />{" "}
                Inspection completed
              </label>
            </>
          ) : dialog === "Evaluate" ? (
            <>
              <label>
                Aircraft
                <select name="aircraft">
                  {store.aircraft.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input
                  name="date"
                  type="date"
                  required
                  defaultValue={new Date().toISOString().slice(0, 10)}
                />
              </label>
              <label>
                Operation
                <select name="category">
                  <option value="recreational">Recreational</option>
                  <option value="part107">Part 107</option>
                </select>
              </label>
              {[
                ["credential", "Credentials confirmed"],
                ["airspace", "Airspace verified"],
                ["weather", "Weather checked"],
                ["remoteConfirmed", "Remote ID mode verified"],
                ["batterySafe", "Battery inspected"],
                ["batteryDamaged", "Battery damage or swelling reported"],
                ["maintenanceCurrent", "Maintenance current"],
                ["documentation", "Required documents available"],
                ["friaConfirmed", "Within FRIA and visual line of sight"],
              ].map(([n, l]) => (
                <label key={n}>
                  <input type="checkbox" name={n} /> {l}
                </label>
              ))}
            </>
          ) : (
            <>
              <label>
                Name
                <input
                  name="name"
                  required
                  defaultValue={editingRecord?.name}
                />
              </label>
              <label>
                Notes
                <input name="detail" defaultValue={editingRecord?.detail} />
              </label>
              {(fields[section] || []).map((f) => (
                <label key={f.key}>
                  {f.label}
                  {f.type === "select" ? (
                    <select name={f.key} defaultValue={editingRecord?.[f.key]}>
                      {f.options?.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      name={f.key}
                      type={f.type || "text"}
                      required={f.required}
                      min={f.type === "number" ? 0 : undefined}
                      defaultValue={editingRecord?.[f.key]}
                    />
                  )}
                </label>
              ))}
            </>
          )}
          <button className="primary" type="submit">
            {dialog === "Evaluate" ? "Evaluate" : "Save"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
function FleetTable({
  aircraft,
  onEdit,
}: {
  aircraft: Aircraft[];
  onEdit: (a: Aircraft) => void;
}) {
  const table = useTable({
    features: tableFeatures({}),
    data: aircraft,
    columns: [
      { accessorKey: "name", header: "Aircraft" },
      { accessorKey: "model", header: "Model" },
      { accessorKey: "category", header: "Operation" },
    ],
  });
  return (
    <div className="panel">
      <h2>Fleet records</h2>
      <table>
        <thead>
          {table.getHeaderGroups().map((g) => (
            <tr key={g.id}>
              {g.headers.map((h) => (
                <th key={h.id}>
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
              <th>Details</th>
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((r) => (
            <tr key={r.id}>
              {r.getAllCells().map((c) => (
                <td key={c.id}>
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
              <td>
                <button onClick={() => onEdit(r.original)}>Edit</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function FleetChart({ aircraft }: { aircraft: Aircraft[] }) {
  const data = [
    {
      name: "Inspected",
      count: aircraft.filter((a) => a.checked && !a.damage).length,
    },
    {
      name: "Review",
      count: aircraft.filter((a) => !a.checked && !a.damage).length,
    },
    { name: "Damage", count: aircraft.filter((a) => a.damage).length },
  ];
  return (
    <div
      role="img"
      aria-label={data.map((d) => d.name + ": " + d.count).join(", ")}
      style={{ height: 150, maxWidth: 520 }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="name" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="count" fill="#80bce5" radius={4} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
function Drone() {
  return (
    <svg viewBox="0 0 240 110" aria-hidden="true">
      <g fill="none" stroke="#8ca9bd" strokeWidth="5" strokeLinecap="round">
        <path d="M95 54 54 29 M145 54 186 29 M95 66 52 86 M145 66 188 86" />
        <path d="M25 27h58 M157 27h58 M20 86h63 M157 86h63" strokeWidth="3" />
      </g>
      <path
        d="M91 42 Q120 31 149 42 L156 68 Q120 88 84 68Z"
        fill="#607d92"
        stroke="#abc5d6"
        strokeWidth="2"
      />
      <rect x="108" y="65" width="24" height="17" rx="5" fill="#263e52" />
      <circle cx="120" cy="74" r="5" fill="#93c7e0" />
    </svg>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={new QueryClient()}>
    <App />
  </QueryClientProvider>,
);
