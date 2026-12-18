"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CircleAlert,
  CloudOff,
  CloudUpload,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import {
  getCloudSaveStatusMessage,
  getSupabaseConfig,
} from "@/lib/supabase/config";

type SavePhase = "idle" | "saving";

export function CloudSaveControl() {
  const { reportData, pushToast } = useOptimization();
  const config = useMemo(() => getSupabaseConfig(), []);
  const configured = config.configured;
  const baseMessage = useMemo(() => getCloudSaveStatusMessage(config), [config]);

  const payloadKey = `${reportData.inputValue}|${reportData.inputUnit}|${reportData.normalizedVolumeCm3}|${reportData.selectedShapes.join(",")}`;
  const [phase, setPhase] = useState<SavePhase>("idle");
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{ key: string; message: string } | null>(null);

  const saved = savedKey === payloadKey;
  const error = errorState && errorState.key === payloadKey ? errorState.message : null;
  const saving = phase === "saving";

  const handleSave = async () => {
    if (!configured || saving || saved) return;

    const keyForRequest = payloadKey;
    setPhase("saving");
    if (errorState && errorState.key === payloadKey) setErrorState(null);

    try {
      // Keep the Supabase client out of the initial bundle; load it on demand.
      const { saveOptimizationRun } = await import("@/lib/supabase/save");
      const result = await saveOptimizationRun(reportData);
      if (result.ok) {
        setSavedKey(keyForRequest);
        pushToast("Run saved to the cloud (anonymous insert).", "success");
      } else {
        setErrorState({ key: keyForRequest, message: result.error });
        pushToast(result.error, "error");
      }
    } catch {
      const message = "The run could not be saved to the cloud. Please try again.";
      setErrorState({ key: keyForRequest, message });
      pushToast(message, "error");
    } finally {
      setPhase("idle");
    }
  };

  const statusLabel = !configured
    ? "Cloud saving · Local-only"
    : saved
      ? "Cloud saving · Run saved"
      : "Cloud saving · Connected";

  const buttonLabel = !configured
    ? "Save run"
    : saving
      ? "Saving…"
      : saved
        ? "Run saved"
        : error
          ? "Try saving again"
          : "Save run";

  const note = error ?? (configured ? (saved ? "This run is stored. Saving again unlocks when the volume or selected shapes change." : "Anonymous insert-only access — the browser cannot read, update, or delete saved runs.") : baseMessage);
  const noteId = "cloud-save-note";

  return (
    <div className={`cloud-save ${configured ? "is-connected" : "is-local"}`.trim()}>
      <div className="cloud-status-row">
        <span
          className={`cloud-pill ${configured ? "is-connected" : "is-local"} ${saved ? "is-saved" : ""} ${error ? "is-error" : ""}`.trim()}
        >
          {!configured ? (
            <CloudOff size={15} strokeWidth={2.2} aria-hidden="true" />
          ) : saved ? (
            <Check size={15} strokeWidth={2.5} aria-hidden="true" />
          ) : error ? (
            <CircleAlert size={15} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <CloudUpload size={15} strokeWidth={2.2} aria-hidden="true" />
          )}
          <span>{statusLabel}</span>
        </span>
        {configured ? (
          <span className="cloud-safety" title="Insert-only access enforced by grants and RLS">
            <ShieldCheck size={14} aria-hidden="true" />
            Insert-only
          </span>
        ) : null}
      </div>

      <p
        id={noteId}
        className={`cloud-note ${error ? "is-error" : ""}`.trim()}
        role={error ? "alert" : undefined}
      >
        {note}
      </p>

      <button
        type="button"
        className={`btn btn-cloud ${saved ? "is-saved" : ""}`.trim()}
        onClick={handleSave}
        disabled={!configured || saving || saved}
        aria-describedby={noteId}
      >
        {saving ? (
          <LoaderCircle size={17} className="spin" aria-hidden="true" />
        ) : saved ? (
          <Check size={17} strokeWidth={2.4} aria-hidden="true" />
        ) : (
          <CloudUpload size={17} strokeWidth={2.2} aria-hidden="true" />
        )}
        {buttonLabel}
      </button>
    </div>
  );
}
