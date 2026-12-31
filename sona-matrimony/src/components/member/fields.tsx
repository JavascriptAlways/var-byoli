"use client";

import { useId, useState, type ChangeEvent, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Common = { label: string; error?: string; description?: ReactNode; className?: string };

export function InputField({ label, error, description, className, ...input }: Common & ComponentProps<"input">) {
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} aria-invalid={error ? true : undefined} className="member-input" {...input} />
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

export function SelectField({
  label,
  error,
  description,
  className,
  options,
  placeholder = "Select…",
  ...select
}: Common & ComponentProps<"select"> & { options: { value: string; label: string }[]; placeholder?: string }) {
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <select id={id} aria-invalid={error ? true : undefined} className="member-input member-select" {...select}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

export function TextareaField({ label, error, description, className, ...textarea }: Common & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea id={id} aria-invalid={error ? true : undefined} className="member-input" {...textarea} />
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

/** A list of free-text values (e.g. religions), with one-click suggestions. */
export function ChipsField({
  label,
  description,
  error,
  value,
  onChange,
  suggestions = [],
  placeholder = "Type and press Enter",
  max = 20,
}: Common & {
  value: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  max?: number;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const has = (v: string) => value.some((x) => x.toLowerCase() === v.toLowerCase());

  const add = (raw: string) => {
    const v = raw.trim().slice(0, 60);
    if (!v || has(v) || value.length >= max) return;
    onChange([...value, v]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
      setDraft("");
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  const remaining = suggestions.filter((s) => !has(s));

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="chips-input member-input">
        {value.map((v) => (
          <span key={v} className="chip">
            {v}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`}>
              <X aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            add(draft);
            setDraft("");
          }}
          placeholder={value.length ? "" : placeholder}
          disabled={value.length >= max}
        />
      </div>
      {remaining.length > 0 && (
        <div className="chip-suggestions" aria-label={`Suggestions for ${label}`}>
          {remaining.slice(0, 10).map((s) => (
            <button key={s} type="button" className="chip chip-suggestion" onClick={() => add(s)}>
              + {s}
            </button>
          ))}
        </div>
      )}
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

export function CheckboxGroupField({
  label,
  description,
  options,
  value,
  onChange,
}: Common & { options: { value: string; label: string }[]; value: string[]; onChange: (next: string[]) => void }) {
  const id = useId();
  return (
    <fieldset className="checkbox-group" aria-describedby={description ? `${id}-desc` : undefined}>
      <legend>{label}</legend>
      <div className="checkbox-group-options">
        {options.map((o) => {
          const checked = value.includes(o.value);
          return (
            <label key={o.value} className="checkbox-option">
              <Checkbox
                checked={checked}
                onCheckedChange={(c) => onChange(c ? [...value, o.value] : value.filter((v) => v !== o.value))}
              />
              {o.label}
            </label>
          );
        })}
      </div>
      {description && (
        <p id={`${id}-desc`} className="field-hint">
          {description}
        </p>
      )}
    </fieldset>
  );
}

/** Strips everything but 0-9 (typed or pasted). */
export const onlyDigits = (value: string) => value.replace(/\D/g, "");

/**
 * Wraps a react-hook-form register() result so the input accepts digits only:
 * numeric keyboard on phones, and non-digits removed before the form sees them.
 */
export function digitsOnly<T extends { onChange: (event: { target: unknown; type?: unknown }) => unknown }>(
  registration: T,
  maxLength = 3,
) {
  return {
    ...registration,
    inputMode: "numeric" as const,
    pattern: "[0-9]*",
    maxLength,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      event.target.value = onlyDigits(event.target.value);
      return registration.onChange(event);
    },
  };
}

export const toOptions =<T extends string>(labels: Record<T, string>) =>
  (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));
