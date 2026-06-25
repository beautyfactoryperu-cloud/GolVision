"use client";

import { useActionState } from "react";
import type { FormActionState } from "@/types";
import { EMPTY_FORM_STATE } from "@/types";

interface FormMessageProps {
  state: FormActionState;
}

export function FormMessage({ state }: FormMessageProps) {
  if (!state.message) return null;
  return (
    <p className={state.ok ? "gv-success-text" : "gv-error-text"}
      style={{ padding: "0.5rem 0.75rem", borderRadius: "0.375rem",
               background: state.ok ? "rgba(52,211,153,0.06)" : "rgba(248,113,113,0.06)",
               border: `1px solid ${state.ok ? "rgba(52,211,153,0.2)" : "rgba(248,113,113,0.2)"}` }}>
      {state.message}
    </p>
  );
}

export function FieldError({ name, errors }: { name: string; errors: Readonly<Record<string, string>> }) {
  const message = errors[name];
  if (!message) return null;
  return <p className="gv-error-text">{message}</p>;
}

export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="gv-form-section">
      <div className="gv-form-section__header">
        <h2 className="gv-form-section__title">{title}</h2>
        {description && <p className="gv-form-section__desc">{description}</p>}
      </div>
      <div className="gv-form-section__body" style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
        {children}
      </div>
    </div>
  );
}

export function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="gv-label">
      {children}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`gv-input ${props.className ?? ""}`}
    />
  );
}

export function SelectInput(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`gv-input gv-select ${props.className ?? ""}`}
    />
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`gv-input gv-textarea ${props.className ?? ""}`}
    />
  );
}

export function SubmitButton({ label }: { label: string }) {
  return (
    <button type="submit" className="gv-btn gv-btn--primary">
      {label}
    </button>
  );
}

export function useManualForm(
  action: (prev: FormActionState, formData: FormData) => Promise<FormActionState>,
) {
  return useActionState(action, EMPTY_FORM_STATE);
}
