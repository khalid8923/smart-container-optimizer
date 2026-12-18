import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createReportData } from "@/lib/export/report-data";
import { buildRunInsertPayload } from "./payload";

const mocks = vi.hoisted(() => ({
  getSupabaseClient: vi.fn(),
}));

vi.mock("./client", () => ({
  getSupabaseClient: mocks.getSupabaseClient,
}));

import { saveOptimizationRun } from "./save";

const data = createReportData({
  inputValue: 333,
  inputUnit: "cm3",
  normalizedVolumeCm3: 333,
  selectedShapes: ["cube", "cylinder", "sphere"],
});

function fakeClient(insertImpl: (payload: unknown) => Promise<{ error: unknown }>) {
  const insert = vi.fn(insertImpl);
  const from = vi.fn(() => ({ insert }));
  return { client: { from }, from, insert };
}

describe("saveOptimizationRun", () => {
  beforeEach(() => {
    mocks.getSupabaseClient.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("refuses honestly when Supabase is not configured", async () => {
    mocks.getSupabaseClient.mockReturnValue(null);
    const result = await saveOptimizationRun(data);
    expect(result).toEqual({
      ok: false,
      error: "Cloud saving is not configured for this deployment.",
    });
  });

  it("inserts the payload without requesting the row back", async () => {
    const { client, from, insert } = fakeClient(async () => ({ error: null }));
    mocks.getSupabaseClient.mockReturnValue(client);

    const result = await saveOptimizationRun(data);

    expect(result).toEqual({ ok: true });
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("optimization_runs");
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledWith(buildRunInsertPayload(data));
    // The object returned by from() only exposes insert — there is no select().
    expect(Object.keys(from.mock.results[0]?.value ?? {})).toEqual(["insert"]);
  });

  it("surfaces mapped server errors and never reports fake success", async () => {
    const { client } = fakeClient(async () => ({
      error: { code: "42501", message: "new row violates row-level security policy" },
    }));
    mocks.getSupabaseClient.mockReturnValue(client);

    const result = await saveOptimizationRun(data);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("refused by the database");
    }
  });

  it("maps a missing table error", async () => {
    const { client } = fakeClient(async () => ({
      error: { code: "42P01", message: 'relation "public.optimization_runs" does not exist' },
    }));
    mocks.getSupabaseClient.mockReturnValue(client);

    const result = await saveOptimizationRun(data);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("optimization_runs table does not exist");
    }
  });

  it("turns a thrown network failure into an honest error", async () => {
    const { client } = fakeClient(async () => {
      throw new Error("Failed to fetch");
    });
    mocks.getSupabaseClient.mockReturnValue(client);

    const result = await saveOptimizationRun(data);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("could not be saved");
    }
  });

  it("times out after 15 seconds instead of hanging forever", async () => {
    vi.useFakeTimers();
    const { client } = fakeClient(() => new Promise(() => {}));
    mocks.getSupabaseClient.mockReturnValue(client);

    const pending = saveOptimizationRun(data);
    await vi.advanceTimersByTimeAsync(14_999);
    // Still waiting just before the threshold; flush microtasks.
    let settled = false;
    void pending.then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    const result = await pending;
    expect(result).toEqual({
      ok: false,
      error: "The cloud service took too long to respond. Please try again.",
    });
  });
});
