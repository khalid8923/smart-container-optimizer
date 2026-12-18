import { describe, expect, it } from "vitest";
import {
  classifySupabaseKey,
  getCloudSaveStatusMessage,
  getSupabaseConfig,
  parseSupabaseConfig,
} from "./config";
import { buildRunInsertPayload, type OptimizationRunInsert } from "./payload";
import { describeSaveError } from "./save";
import { createReportData } from "@/lib/export/report-data";
import type { ShapeId } from "@/types/optimization";

function base64Url(value: string): string {
  return Buffer.from(value, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function makeJwt(payload: Record<string, unknown>): string {
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64Url(JSON.stringify(payload));
  return `${header}.${body}.signature-part`;
}

const ANON_JWT = makeJwt({ role: "anon", iss: "supabase", ref: "demo" });
const SERVICE_JWT = makeJwt({ role: "service_role", iss: "supabase" });
const AUTH_JWT = makeJwt({ role: "authenticated" });
const PUBLISHABLE_KEY = "sb_publishable_abcdefghijklmnopqrstuvwxyz012345";
const VALID_URL = "https://demo-project.supabase.co";

describe("classifySupabaseKey", () => {
  it("treats empty values as missing", () => {
    expect(classifySupabaseKey(undefined)).toBe("missing");
    expect(classifySupabaseKey("")).toBe("missing");
    expect(classifySupabaseKey("   ")).toBe("missing");
  });

  it("accepts publishable keys of a sensible length and rejects short ones", () => {
    expect(classifySupabaseKey(PUBLISHABLE_KEY)).toBe("publishable");
    expect(classifySupabaseKey("sb_publishable_short")).toBe("invalid");
    expect(classifySupabaseKey(`  ${PUBLISHABLE_KEY}  `)).toBe("publishable");
  });

  it("accepts only anon-role JWTs", () => {
    expect(classifySupabaseKey(ANON_JWT)).toBe("anon-jwt");
    expect(classifySupabaseKey(SERVICE_JWT)).toBe("unsafe");
    expect(classifySupabaseKey(AUTH_JWT)).toBe("unsafe");
  });

  it("flags secret keys and service-role references as unsafe", () => {
    expect(classifySupabaseKey("sb_secret_abcdefghijklmnopqrstuvwxyz")).toBe("unsafe");
    expect(classifySupabaseKey("my-service_role-key")).toBe("unsafe");
    expect(classifySupabaseKey("SERVICE-ROLE")).toBe("unsafe");
  });

  it("rejects arbitrary strings and malformed three-part tokens", () => {
    expect(classifySupabaseKey("not-a-real-key")).toBe("invalid");
    expect(classifySupabaseKey("a.b.c")).toBe("invalid");
    expect(classifySupabaseKey("only.two")).toBe("invalid");
    const badJson = `${base64Url("{}")}.${base64Url("not json")}.sig`;
    expect(classifySupabaseKey(badJson)).toBe("invalid");
  });
});

describe("parseSupabaseConfig", () => {
  it("reports missing when neither variable is set", () => {
    expect(parseSupabaseConfig(undefined, undefined)).toEqual({
      configured: false,
      reason: "missing",
    });
    expect(parseSupabaseConfig("", "  ")).toEqual({ configured: false, reason: "missing" });
  });

  it("reports incomplete when only one variable is set", () => {
    expect(parseSupabaseConfig(VALID_URL, "")).toEqual({
      configured: false,
      reason: "incomplete",
    });
    expect(parseSupabaseConfig("", PUBLISHABLE_KEY)).toEqual({
      configured: false,
      reason: "incomplete",
    });
  });

  it("accepts a valid https project URL with an anon JWT or publishable key", () => {
    expect(parseSupabaseConfig(VALID_URL, ANON_JWT)).toEqual({
      configured: true,
      url: VALID_URL,
      anonKey: ANON_JWT,
    });
    expect(parseSupabaseConfig(`${VALID_URL}/rest/v1/?x=1`, PUBLISHABLE_KEY)).toEqual({
      configured: true,
      url: VALID_URL,
      anonKey: PUBLISHABLE_KEY,
    });
  });

  it("allows http only for local Supabase development hosts", () => {
    expect(parseSupabaseConfig("http://localhost:54321", ANON_JWT).configured).toBe(true);
    expect(parseSupabaseConfig("http://127.0.0.1:54321/", ANON_JWT).configured).toBe(true);
    expect(parseSupabaseConfig("http://[::1]:54321", ANON_JWT).configured).toBe(true);
    expect(parseSupabaseConfig("http://demo-project.supabase.co", ANON_JWT)).toEqual({
      configured: false,
      reason: "invalid-url",
    });
  });

  it("rejects malformed URLs, non-http protocols, and embedded credentials", () => {
    expect(parseSupabaseConfig("not a url", ANON_JWT)).toEqual({
      configured: false,
      reason: "invalid-url",
    });
    expect(parseSupabaseConfig("ftp://demo-project.supabase.co", ANON_JWT)).toEqual({
      configured: false,
      reason: "invalid-url",
    });
    expect(parseSupabaseConfig("https://user:pass@demo-project.supabase.co", ANON_JWT)).toEqual({
      configured: false,
      reason: "invalid-url",
    });
    expect(parseSupabaseConfig("javascript:alert(1)", ANON_JWT)).toEqual({
      configured: false,
      reason: "invalid-url",
    });
  });

  it("rejects unsafe keys before validating the URL", () => {
    expect(parseSupabaseConfig(VALID_URL, SERVICE_JWT)).toEqual({
      configured: false,
      reason: "unsafe-key",
    });
    expect(parseSupabaseConfig("not a url", "sb_secret_abcdefghijklmnopqrstuvwxyz")).toEqual({
      configured: false,
      reason: "unsafe-key",
    });
  });

  it("rejects invalid keys with a valid URL", () => {
    expect(parseSupabaseConfig(VALID_URL, "garbage")).toEqual({
      configured: false,
      reason: "invalid-key",
    });
    expect(parseSupabaseConfig(VALID_URL, "sb_publishable_short")).toEqual({
      configured: false,
      reason: "invalid-key",
    });
  });

  it("reads the runtime environment without throwing", () => {
    const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    try {
      expect(getSupabaseConfig()).toEqual({ configured: false, reason: "missing" });
      process.env.NEXT_PUBLIC_SUPABASE_URL = `${VALID_URL}/`;
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ANON_JWT;
      expect(getSupabaseConfig()).toEqual({
        configured: true,
        url: VALID_URL,
        anonKey: ANON_JWT,
      });
    } finally {
      if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
      if (originalKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
    }
  });
});

describe("getCloudSaveStatusMessage", () => {
  it("is honest for every configuration outcome", () => {
    expect(getCloudSaveStatusMessage({ configured: true, url: VALID_URL, anonKey: "x" })).toContain(
      "connected",
    );
    expect(getCloudSaveStatusMessage({ configured: false, reason: "missing" })).toContain(
      "not configured",
    );
    expect(getCloudSaveStatusMessage({ configured: false, reason: "missing" })).toContain(
      "stay in your browser",
    );
    expect(getCloudSaveStatusMessage({ configured: false, reason: "incomplete" })).toContain(
      "partially configured",
    );
    expect(getCloudSaveStatusMessage({ configured: false, reason: "unsafe-key" })).toContain(
      "not a public anon or publishable key",
    );
    expect(getCloudSaveStatusMessage({ configured: false, reason: "invalid-url" })).toContain(
      "URL is invalid",
    );
    expect(getCloudSaveStatusMessage({ configured: false, reason: "invalid-key" })).toContain(
      "key is invalid",
    );
  });
});

describe("buildRunInsertPayload", () => {
  const ALL: ShapeId[] = ["cube", "cylinder", "sphere"];
  const data = createReportData({
    inputValue: 333,
    inputUnit: "cm3",
    normalizedVolumeCm3: 333,
    selectedShapes: ALL,
  });
  const payload = buildRunInsertPayload(data);

  it("only writes columns granted to the anonymous role", () => {
    expect(Object.keys(payload).sort()).toEqual([
      "calculated_results",
      "input_volume",
      "normalized_volume_cm3",
      "selected_shapes",
      "volume_unit",
      "winning_shape",
    ]);
    expect(payload).not.toHaveProperty("id");
    expect(payload).not.toHaveProperty("created_at");
    expect(payload).not.toHaveProperty("engine_version");
    expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
  });

  it("captures the actual computed run", () => {
    expect(payload.input_volume).toBe(333);
    expect(payload.volume_unit).toBe("cm3");
    expect(payload.normalized_volume_cm3).toBe(333);
    expect(payload.selected_shapes).toEqual(ALL);
    expect(payload.winning_shape).toBe("sphere");

    const details = payload.calculated_results;
    expect(details.engineVersion).toBe("1.0.0");
    expect(details.volumeCm3).toBe(333);
    expect(details.comparedShapes).toEqual(ALL);
    expect(details.ranking.map((entry) => entry.shape)).toEqual(["sphere", "cylinder", "cube"]);
    expect(details.ranking.map((entry) => entry.rank)).toEqual([1, 2, 3]);
    expect(details.ranking[0]).toMatchObject({
      shape: "sphere",
      name: "Sphere",
      isWinner: true,
      vsBestPercent: 0,
    });
    expect(details.ranking[2].vsBestPercent).toBeCloseTo(24.07, 2);
    expect(details.shapes).toHaveLength(3);
    for (const shape of details.shapes) {
      expect(shape.volumeVerified).toBe(true);
      expect(shape.relativeVolumeError).toBeLessThan(1e-9);
      expect(shape.verifiedVolumeCm3).toBeCloseTo(333, 9);
    }
    expect(details.insight).toBe(
      "Sphere has the lowest surface area among the 3 selected shapes.",
    );
  });

  it("keeps the input unit and value while normalizing volume", () => {
    const liters = buildRunInsertPayload(
      createReportData({
        inputValue: 0.5,
        inputUnit: "l",
        normalizedVolumeCm3: 500,
        selectedShapes: ["cylinder", "sphere"],
      }),
    );
    expect(liters.input_volume).toBe(0.5);
    expect(liters.volume_unit).toBe("l");
    expect(liters.normalized_volume_cm3).toBe(500);
    expect(liters.selected_shapes).toEqual(["cylinder", "sphere"]);
    expect(liters.calculated_results.ranking.map((entry) => entry.shape)).toEqual([
      "sphere",
      "cylinder",
    ]);
    const cylinder = liters.calculated_results.shapes.find((s) => s.shape === "cylinder");
    expect(cylinder?.vsBestPercent).toBeCloseTo(14.471424, 4);
  });

  it("describes a single-shape run honestly", () => {
    const single = buildRunInsertPayload(
      createReportData({
        inputValue: 100,
        inputUnit: "ml",
        normalizedVolumeCm3: 100,
        selectedShapes: ["cube"],
      }),
    );
    expect(single.winning_shape).toBe("cube");
    expect(single.calculated_results.ranking).toHaveLength(1);
    expect(single.calculated_results.ranking[0].vsBestPercent).toBe(0);
    expect(single.calculated_results.insight).toBe("Only Cube was selected.");
  });
});

describe("describeSaveError", () => {
  it("maps RLS and permission failures", () => {
    expect(describeSaveError({ code: "42501", message: "permission denied" })).toContain(
      "refused by the database",
    );
    expect(
      describeSaveError({ message: "new row violates row-level security policy" }),
    ).toContain("refused by the database");
    expect(describeSaveError({ code: "42501" })).toContain("Check the table grants");
  });

  it("maps constraint and data-validation failures", () => {
    for (const code of ["23514", "23502", "22P02"]) {
      expect(describeSaveError({ code, message: "bad data" })).toContain(
        "failed validation",
      );
    }
  });

  it("maps missing-table failures from Postgres and PostgREST", () => {
    expect(describeSaveError({ code: "42P01" })).toContain("Apply the Supabase migration first");
    expect(describeSaveError({ code: "PGRST205", message: "Could not find the table" })).toContain(
      "was not found",
    );
    expect(describeSaveError({ message: "Could not find the table 'public.optimization_runs'" })).toContain(
      "Apply the Supabase migration first",
    );
  });

  it("maps network failures", () => {
    for (const message of [
      "TypeError: Failed to fetch",
      "NetworkError when attempting to fetch resource",
      "Load failed",
    ]) {
      expect(describeSaveError({ message })).toContain("Could not reach the cloud service");
    }
  });

  it("falls back to a generic, non-leaking message", () => {
    const generic = "The run could not be saved to the cloud. Please try again.";
    expect(describeSaveError(null)).toBe(generic);
    expect(describeSaveError(undefined)).toBe(generic);
    expect(describeSaveError({ code: "XX000", message: "internal secret detail" })).toBe(generic);
  });
});

// Compile-time check that the payload type stays explicitly shaped.
const _typeCheck: OptimizationRunInsert | null = null;
void _typeCheck;
