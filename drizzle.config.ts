import { defineConfig } from "drizzle-kit";
export default defineConfig({
  dialect: "sqlite",
  schema: "./apps/api/src/schema.ts",
  out: "./migrations",
});
