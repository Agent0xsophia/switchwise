import { useEffect, useId, useState, type ReactNode } from "react";
import { isStale, type TariffSource, type FuelSource } from "./reference";

export function NumericField({ id, label, value, onChange, min = 0.01, max = 2000, step = 1, integer = false, unit, disabled = false }: {
  id: string; label: string; value: number; onChange: (value: number) => void;
  min?: number; max?: number; step?: number; integer?: boolean; unit?: string; disabled?: boolean;
}) {
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState("");
  const errorId = useId();
  useEffect(() => setDraft(String(value)), [value]);
  const change = (raw: string) => {
    setDraft(raw);
    const number = Number(raw);
    const invalid = !raw.trim() || !Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number));
    setError(invalid ? `Enter a${integer ? " whole number" : " number"} from ${min} to ${max.toLocaleString("en-NG")}.` : "");
    if (!invalid) onChange(number);
  };
  return <div className="field numeric-field"><label htmlFor={id}>{label}{unit && <span className="field-unit"> / {unit}</span>}</label><input id={id} type="number" inputMode="decimal" value={draft} min={min} max={max} step={step} disabled={disabled} aria-invalid={!!error} aria-describedby={error ? errorId : undefined} onChange={event => change(event.target.value)} onBlur={() => { if (!draft) { setDraft(String(value)); setError(""); } }} />{error && <small id={errorId} className="field-error" role="alert">{error}</small>}</div>;
}
export function SourceChip({ source }: { source?: TariffSource | FuelSource }) {

  if (!source) return <span className="source-chip user-source">Your input · verify on your bill or at your pump</span>;
  const note = "note" in source ? source.note : "national reference, not station price";
  return <div className={`source-chip ${isStale(source.sourceDate) ? "stale" : ""}`}><div><b>Reference price</b> · dated <time dateTime={source.sourceDate}>{source.sourceDate}</time>{isStale(source.sourceDate) && <span className="stale-badge">Older figure · replace with yours</span>}</div><small>{note}</small></div>;
}
export function Metric({ label, value, explanation, className = "" }: { label: string; value: ReactNode; explanation: { formula: string; inputs: string; source: string }; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div className={`metric ${className}`}><span className="result-label">{label}</span><button className="metric-value" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{value}<small>How we got this {open ? "−" : "+"}</small></button>{open && <div className="evidence" id={id}><p><b>Formula:</b> {explanation.formula}</p><p><b>Inputs:</b> {explanation.inputs}</p><p><b>Source:</b> {explanation.source}</p></div>}</div>;
}
export function SectionTitle({ label, title }: { label: string; title: string }) {
  return <><span className="section-label">{label}</span><h2>{title}</h2></>;
}
