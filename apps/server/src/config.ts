import dotenv from "dotenv";
import { resolve } from "node:path";

// npm workspaces execute this package from apps/server; secrets intentionally live at the repo root.
dotenv.config({ path: resolve(process.cwd(), "../../.env") });

function integer(name: string, fallback: number): number {
  const value = Number(process.env[name] ?? fallback);
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

const defaults = {
  nebius: { base: "https://api.tokenfactory.nebius.com/v1", key: () => process.env.NEBIUS_API_KEY ?? "" },
  gateway: { base: "https://api.thesys.dev/v1", key: () => process.env.THESYS_API_KEY ?? "" },
} as const;
const provider = (process.env.MODEL_PROVIDER ?? "gateway") === "nebius" ? "nebius" : "gateway";

export const config = {
  port: integer("PORT", 8787),
  appOrigin: process.env.APP_ORIGIN ?? "http://localhost:5173",
  provider,
  thesysApiKey: defaults.gateway.key(),
  modelApiKey: defaults[provider].key(),
  modelBaseUrl: (process.env.MODEL_BASE_URL || defaults[provider].base).replace(/\/$/, ""),
  modelName: process.env.MODEL_NAME ?? "",
  monidApiKey: process.env.MONID_API_KEY ?? "",
  modelMaxCostKobo: integer("MODEL_MAX_COST_KOBO", 20),
  monidMaxCostUsd: Number(process.env.MONID_MAX_COST_USD ?? "0.01"),
} as const;
