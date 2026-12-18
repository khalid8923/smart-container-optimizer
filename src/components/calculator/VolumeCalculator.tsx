"use client";

import { useEffect, useId, useRef } from "react";
import {
  Calculator,
  CircleAlert,
  CircleCheck,
  Info,
  RotateCcw,
} from "lucide-react";
import { useOptimization } from "@/components/providers/OptimizationProvider";
import { convertFromCm3, VOLUME_UNIT_OPTIONS, VOLUME_UNITS } from "@/lib/math/units";
import { getVolumeBounds } from "@/lib/validation/volume";
import { formatFlexible } from "@/lib/optimization/format";

export function VolumeCalculator() {
  const {
    rawInput,
    unit,
    validation,
    applied,
    setRawInput,
    setUnit,
    calculate,
    reset,
    focusSignal,
  } = useOptimization();

  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const inputId = `${baseId}-volume`;
  const feedbackId = `${baseId}-feedback`;
  const rangeId = `${baseId}-range`;
  const unitLabelId = `${baseId}-unit-label`;

  useEffect(() => {
    if (focusSignal === 0) return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, [focusSignal]);

  const bounds = getVolumeBounds(unit);
  const currentMeta = VOLUME_UNITS[unit];
  const valid = validation.ok;
  // `applied.normalizedCm3` is always stored in cm³, so convert it back to the
  // unit that was active when the value was accepted (333 cm³ → 0.333 liters).
  const appliedDisplayValue = convertFromCm3(applied.normalizedCm3, applied.unit);
  const normalizedLabel = formatFlexible(appliedDisplayValue, 6);
  const appliedUnitLabel = VOLUME_UNITS[applied.unit].label;

  return (
    <form
      className="calculator-panel"
      onSubmit={(event) => {
        event.preventDefault();
        calculate();
      }}
      noValidate
      aria-labelledby={`${baseId}-title`}
    >
      <div className="panel-heading">
        <span className="panel-icon panel-icon--blue" aria-hidden="true">
          <Calculator size={20} strokeWidth={2.1} />
        </span>
        <div>
          <h3 id={`${baseId}-title`} className="panel-title">
            Fixed volume
          </h3>
          <p className="panel-subtitle">Set the volume constraint for every shape.</p>
        </div>
      </div>

      <div className="field-group">
        <div className="field-label-row">
          <label htmlFor={inputId} className="field-label">
            Volume
          </label>
          <span id={rangeId} className="field-range">
            Allowed: {bounds.label}
          </span>
        </div>

        <div className={`volume-input-wrap ${valid ? "" : "is-invalid"}`.trim()}>
          <input
            ref={inputRef}
            id={inputId}
            name="volume"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            className="volume-input"
            value={rawInput}
            onChange={(event) => setRawInput(event.target.value)}
            aria-invalid={!valid}
            aria-describedby={`${feedbackId} ${rangeId}`}
            placeholder="Enter volume"
          />
          <span className="volume-input-suffix" aria-hidden="true">
            {currentMeta.label}
          </span>
        </div>

        <div
          id={feedbackId}
          className={`input-feedback ${valid ? "is-valid" : "is-error"}`.trim()}
          role={valid ? undefined : "alert"}
        >
          {valid ? (
            <>
              <CircleCheck size={15} strokeWidth={2.3} aria-hidden="true" />
              <span>Looks good — results update live as you type.</span>
            </>
          ) : (
            <>
              <CircleAlert size={15} strokeWidth={2.3} aria-hidden="true" />
              <span>{validation.error.message}</span>
            </>
          )}
        </div>

        <div className="input-meta">
          <span className="input-meta-valid">
            {valid ? (
              <>
                Normalized: <strong>{formatFlexible(validation.normalizedCm3, 6)} cm³</strong>
              </>
            ) : (
              <>
                <Info size={14} aria-hidden="true" />
                Still using the last valid results for{" "}
                <strong>
                  {normalizedLabel} {appliedUnitLabel}.
                </strong>
              </>
            )}
          </span>
        </div>
      </div>

      <div className="field-group">
        <span id={unitLabelId} className="field-label">
          Unit
        </span>
        <div className="segmented-control" role="group" aria-labelledby={unitLabelId}>
          {VOLUME_UNIT_OPTIONS.map((option) => {
            const isActive = unit === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`segment-btn ${isActive ? "is-active" : ""}`.trim()}
                aria-pressed={isActive}
                onClick={() => setUnit(option.id)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="unit-note">
          Switching units converts the current value, keeping the physical volume the same.
        </p>
      </div>

      <div className="calculator-actions">
        <button type="submit" className="btn btn-primary btn-calculate">
          <Calculator size={18} strokeWidth={2.2} aria-hidden="true" />
          Calculate
        </button>
        <button type="button" className="btn btn-secondary btn-reset" onClick={reset}>
          <RotateCcw size={17} strokeWidth={2.2} aria-hidden="true" />
          Reset
        </button>
      </div>

      <p className="calculator-footnote">
        Volume is held constant while each shape minimizes its own surface area. All
        calculations run locally in your browser.
      </p>
    </form>
  );
}
