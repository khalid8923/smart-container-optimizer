"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";

const TOAST_ICONS = {
  success: CircleCheck,
  info: Info,
  error: CircleAlert,
} as const;

export function Toast() {
  const { toast, dismissToast } = useOptimization();

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      {toast ? (
        <div key={toast.id} className={`toast toast--${toast.tone}`} role="status">
          {(() => {
            const Icon = TOAST_ICONS[toast.tone];
            return <Icon size={20} aria-hidden="true" className="toast-icon" />;
          })()}
          <p className="toast-message">{toast.message}</p>
          <button
            type="button"
            className="toast-close"
            onClick={dismissToast}
            aria-label="Dismiss notification"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
