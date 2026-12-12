import type { ReactNode } from "react";

interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  required = false,
  error,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block font-ui-heading text-sm font-semibold text-forest-950"
      >
        {label}
        {required && (
          <span className="ml-1 text-[#7F231E]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && <p className="text-xs text-earth-600">{hint}</p>}
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-[#7F231E]">
          {error}
        </p>
      )}
    </div>
  );
}
