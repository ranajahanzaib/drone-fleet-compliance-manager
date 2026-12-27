import assert from "node:assert/strict";
import { test } from "node:test";
import {
  evaluate,
  recencyDeadline,
  verdict,
  type Aircraft,
  type Context,
} from "./readiness.ts";
const aircraft: Aircraft = {
  id: "1",
  name: "Test",
  model: "Test",
  serial: "",
  weight: 249,
  registration: "",
  expires: "",
  category: "recreational",
  remote: "unknown",
  damage: false,
  checked: true,
};
const context: Context = {
  date: "2026-12-19",
  category: "recreational",
  credential: true,
  airspace: true,
  weather: true,
  remoteConfirmed: false,
  batterySafe: true,
  maintenanceCurrent: true,
  documentation: true,
};
test("lightweight recreational checklist", () =>
  assert.equal(verdict(evaluate(aircraft, context)), "Checklist complete"));
test("commercial registration needs review", () =>
  assert.equal(
    verdict(evaluate(aircraft, { ...context, category: "part107" })),
    "Review required",
  ));
test("damage blocks flight", () =>
  assert.equal(
    verdict(evaluate({ ...aircraft, damage: true }, context)),
    "Do not fly",
  ));
test("calendar month recency", () =>
  assert.equal(recencyDeadline("2024-02-10"), "2026-02-28"));
