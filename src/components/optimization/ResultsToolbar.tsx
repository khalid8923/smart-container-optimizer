"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, LoaderCircle, Printer } from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { buildCopyText } from "@/lib/export/copy";
import { CloudSaveControl } from "./CloudSaveControl";

function fallbackCopyText(text: string): boolean {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let succeeded = false;
  try {
    succeeded = document.execCommand("copy");
  } catch {
    succeeded = false;
  }
  document.body.removeChild(textarea);
  return succeeded;
}

export function ResultsToolbar() {
  const { reportData, pushToast } = useOptimization();
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    const text = buildCopyText(reportData);
    let ok = false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      } else {
        ok = fallbackCopyText(text);
      }
    } catch {
      ok = fallbackCopyText(text);
    }

    if (ok) {
      setCopied(true);
      pushToast("Results copied to the clipboard.", "success");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2400);
    } else {
      pushToast("Couldn't access the clipboard. Try copying from the printed report instead.", "error");
    }
  };

  const handlePdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    try {
      // jsPDF and fonts load only when the visitor asks for a report.
      const { downloadOptimizationPdf } = await import("@/lib/export/pdf");
      await downloadOptimizationPdf(reportData);
      pushToast("PDF report downloaded with the current results and derivations.", "success");
    } catch {
      pushToast("Couldn't create the PDF report. Please try again.", "error");
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="results-toolbar">
      <div className="toolbar-actions" role="group" aria-label="Export results">
        <button type="button" className="btn btn-tool" onClick={handleCopy} aria-live="polite">
          {copied ? (
            <Check size={17} strokeWidth={2.3} aria-hidden="true" />
          ) : (
            <Copy size={17} strokeWidth={2.1} aria-hidden="true" />
          )}
          {copied ? "Copied!" : "Copy results"}
        </button>
        <button
          type="button"
          className="btn btn-tool"
          onClick={handlePdf}
          disabled={pdfBusy}
          aria-busy={pdfBusy}
        >
          {pdfBusy ? (
            <LoaderCircle size={17} className="spin" aria-hidden="true" />
          ) : (
            <Download size={17} strokeWidth={2.1} aria-hidden="true" />
          )}
          {pdfBusy ? "Preparing…" : "Download PDF"}
        </button>
        <button
          type="button"
          className="btn btn-tool"
          onClick={() => window.print()}
          aria-label="Print report"
        >
          <Printer size={17} strokeWidth={2.1} aria-hidden="true" />
          Print report
        </button>
      </div>

      <div className="toolbar-divider" aria-hidden="true" />

      <CloudSaveControl />
    </div>
  );
}
