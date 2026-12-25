import { describe, expect, it } from "vitest";
import { resolveDatabaseUrl, type WorkerEnv } from "../src/env.js";

describe("resolveDatabaseUrl", () => {
  it("prefers Hyperdrive in production", () => {
    const env = {
      ENVIRONMENT: "production",
      HYPERDRIVE: { connectionString: "postgres://hyperdrive" },
      DATABASE_URL: "postgres://direct",
    } as unknown as WorkerEnv;

    expect(resolveDatabaseUrl(env)).toBe("postgres://hyperdrive");
  });

  it("prefers DATABASE_URL in local development", () => {
    const env = {
      ENVIRONMENT: "local",
      HYPERDRIVE: { connectionString: "postgres://hyperdrive" },
      DATABASE_URL: "postgres://direct",
    } as unknown as WorkerEnv;

    expect(resolveDatabaseUrl(env)).toBe("postgres://direct");
  });

  it("falls back to DATABASE_URL", () => {
    const env = { DATABASE_URL: "postgres://direct" } as WorkerEnv;
    expect(resolveDatabaseUrl(env)).toBe("postgres://direct");
  });

  it("returns undefined when unset", () => {
    expect(
      resolveDatabaseUrl({ DATABASE_URL: "" } as WorkerEnv),
    ).toBeUndefined();
  });
});