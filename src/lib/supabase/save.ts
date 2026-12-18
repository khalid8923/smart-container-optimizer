import type { ReportData } from "@/lib/export/report-data";
import { getSupabaseClient } from "./client";
import { buildRunInsertPayload } from "./payload";

export type SaveRunResult = { ok: true } | { ok: false; error: string };

const SAVE_TIMEOUT_MS = 15_000;

interface SupabaseErrorLike {
  code?: string | null;
  message?: string | null;
}

/** Maps server errors to honest, human-readable messages without leaking details. */
export function describeSaveError(error: SupabaseErrorLike | null | undefined): string {
  const code = error?.code ?? "";
  const message = error?.message ?? "";

  if (code === "42501" || /row-level security|permission denied/i.test(message)) {
    return "Cloud saving was refused by the database. Check the table grants and insert policy.";
  }
  if (code === "23514" || code === "23502" || code === "22P02") {
    return "The cloud database rejected this run because its data failed validation.";
  }
  if (code === "42P01") {
    return "The optimization_runs table does not exist yet. Apply the Supabase migration first.";
  }
  if (code === "PGRST205" || /could not find the table/i.test(message)) {
    return "The optimization_runs table was not found. Apply the Supabase migration first.";
  }
  if (/failed to fetch|network|load failed|fetch/i.test(message)) {
    return "Could not reach the cloud service. Check your connection and try again.";
  }
  return "The run could not be saved to the cloud. Please try again.";
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("SAVE_TIMEOUT")), ms);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Inserts one anonymous optimization run. Uses `.insert(payload)` with NO
 * `.select()`: the anonymous role has INSERT privileges only and cannot read
 * rows back. Resolves to `{ ok: false }` on every failure — never fake success.
 */
export async function saveOptimizationRun(data: ReportData): Promise<SaveRunResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error: "Cloud saving is not configured for this deployment.",
    };
  }

  const payload = buildRunInsertPayload(data);

  try {
    const response = await withTimeout(
      client.from("optimization_runs").insert(payload),
      SAVE_TIMEOUT_MS,
    );

    if (response.error) {
      return { ok: false, error: describeSaveError(response.error) };
    }
    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message === "SAVE_TIMEOUT") {
      return {
        ok: false,
        error: "The cloud service took too long to respond. Please try again.",
      };
    }
    return { ok: false, error: describeSaveError(null) };
  }
}
