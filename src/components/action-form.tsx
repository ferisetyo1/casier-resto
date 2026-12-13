"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { Button, cx } from "@/components/ui";
import type { ActionState } from "@/app/actions/types";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function ActionForm({
  action,
  children,
  className,
  hideError,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  hideError?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      {state.error && !hideError ? <FormError message={state.error} /> : null}
      {state.success ? (
        <p role="status" className="mt-2 text-xs font-medium text-ok">
          {state.success === "ok" ? "Tersimpan" : state.success}
        </p>
      ) : null}
    </form>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="mt-2 rounded-lg border border-danger/20 bg-danger-soft px-3 py-2 text-sm font-medium text-danger"
    >
      {message}
    </p>
  );
}

export function SubmitButton({
  children,
  pendingLabel = "Memproses…",
  variant = "primary",
  size = "md",
  block,
  className,
  name,
  value,
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  block?: boolean;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      block={block}
      className={cx(className)}
      disabled={pending}
      name={name}
      value={value}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}
