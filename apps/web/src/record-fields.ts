export type Field = {
  key: string;
  label: string;
  type?: "date" | "number" | "select";
  options?: string[];
  required?: boolean;
};
export const fields: Record<string, Field[]> = {
  Batteries: [
    { key: "manufacturer", label: "Manufacturer" },
    { key: "serial", label: "Serial number" },
    { key: "aircraft", label: "Assigned aircraft" },
    { key: "capacity", label: "Capacity (mAh)", type: "number" },
    { key: "cycles", label: "Cycles", type: "number" },
    { key: "inspection", label: "Last inspection", type: "date" },
    { key: "due", label: "Next inspection", type: "date" },
    {
      key: "condition",
      label: "Condition",
      type: "select",
      options: [
        "Unknown",
        "Inspected",
        "Damage reported",
        "Swelling reported",
        "Retired",
      ],
    },
  ],
  Maintenance: [
    { key: "aircraft", label: "Aircraft", required: true },
    {
      key: "category",
      label: "Category",
      type: "select",
      options: [
        "General inspection",
        "Propellers",
        "Motor",
        "Firmware",
        "Structural damage",
        "Gimbal",
        "Battery inspection",
        "Post-incident",
        "Custom",
      ],
    },
    { key: "completed", label: "Completion date", type: "date" },
    { key: "due", label: "Next due", type: "date" },
    { key: "cost", label: "Cost ($)", type: "number" },
  ],
  "Flight Log": [
    { key: "aircraft", label: "Aircraft", required: true },
    { key: "date", label: "Flight date", type: "date", required: true },
    {
      key: "minutes",
      label: "Duration (minutes)",
      type: "number",
      required: true,
    },
    { key: "pilot", label: "Pilot" },
    { key: "location", label: "General location" },
    {
      key: "category",
      label: "Operation",
      type: "select",
      options: ["Recreational", "Part 107"],
    },
    { key: "battery", label: "Battery used" },
    { key: "incident", label: "Incident notes" },
  ],
  "Pilot Credentials": [
    {
      key: "category",
      label: "Credential type",
      type: "select",
      options: [
        "TRUST",
        "Remote Pilot Certificate",
        "Recurrent training",
        "Waiver",
      ],
    },
    {
      key: "completed",
      label: "Completion date",
      type: "date",
      required: true,
    },
    {
      key: "proof",
      label: "Proof available",
      type: "select",
      options: ["Unknown", "Yes", "No"],
    },
  ],
  Documents: [
    { key: "reference", label: "Private file reference or location" },
    {
      key: "category",
      label: "Document type",
      type: "select",
      options: ["Registration", "Credential", "Maintenance", "Other"],
    },
    { key: "due", label: "Expiration, if applicable", type: "date" },
  ],
};
