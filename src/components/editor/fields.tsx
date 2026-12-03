import { Minus, Plus } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="space-y-3 border-b border-border px-4 py-4 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
      {children}
    </label>
  );
}

/** Number input that commits on blur / Enter, with large − and + buttons for touch. */
export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 100000,
  step = 5,
  unit = "cm",
  disabled = false,
}: {
  label: string;
  value: number;
  onChange(value: number): void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const commit = (raw: number) => {
    const next = Math.min(Math.max(Number.isFinite(raw) ? raw : value, min), max);
    setText(String(next));
    if (next !== value) onChange(next);
  };
  const stepBtn =
    "flex size-11 shrink-0 items-center justify-center rounded-md border border-input bg-card text-foreground hover:bg-accent disabled:opacity-40";

  return (
    <div className="space-y-1">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className={stepBtn}
          disabled={disabled || value <= min}
          onClick={() => commit(value - step)}
          aria-label={`${label} verlagen`}
        >
          <Minus className="size-4" />
        </button>
        <div className="relative min-w-0 flex-1">
          <Input
            id={id}
            inputMode="decimal"
            className="h-11 bg-card pr-10 text-center text-base font-semibold"
            value={text}
            disabled={disabled}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => commit(Number(text.replace(",", ".")))}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            {unit}
          </span>
        </div>
        <button
          type="button"
          className={stepBtn}
          disabled={disabled || value >= max}
          onClick={() => commit(value + step)}
          aria-label={`${label} verhogen`}
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange(value: string): void;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        className="h-11 bg-card"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange(value: T): void;
}) {
  const id = useId();
  return (
    <div className="space-y-1">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <select
        id={id}
        className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Row of mutually exclusive buttons. */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: { value: T; label: string; swatch?: string }[];
  onChange(value: T): void;
}) {
  return (
    <div className="space-y-1">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-md border px-2 text-sm font-semibold transition-colors",
              o.value === value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground hover:bg-accent",
            )}
          >
            {o.swatch && (
              <span
                className="size-4 shrink-0 rounded-full border border-border"
                style={{ backgroundColor: o.swatch }}
              />
            )}
            <span className="truncate">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
