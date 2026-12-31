"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Extra content beside the label, e.g. a "Forgot password?" link. */
  labelAside?: ReactNode;
  /** Content inside the input's right edge, e.g. a show/hide button. */
  trailing?: ReactNode;
};

/** A labelled input in the site's .form-field style, with an accessible inline error. */
export function TextField({ label, error, hint, labelAside, trailing, className, ...input }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`form-field${error ? " form-field-invalid" : ""}${className ? ` ${className}` : ""}`}>
      <div className="form-field-label-row">
        <label htmlFor={id}>{label}</label>
        {labelAside}
      </div>
      <div className={trailing ? "input-wrap input-wrap-trailing" : "input-wrap"}>
        <input id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
        {trailing}
      </div>
      {hint && !error && (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

/** TextField for passwords, with a show/hide toggle. */
export function PasswordField(props: Omit<TextFieldProps, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? "Hide" : "Show"}
        </button>
      }
    />
  );
}

/** Form-level error (from the server), announced to screen readers. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" className="form-alert">
      <AlertCircle aria-hidden="true" />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

export function FormNotice({ children }: { children: ReactNode }) {
  return (
    <Alert className="form-alert form-alert-info" role="status">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
