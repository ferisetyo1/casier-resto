"use client";

import { useActionState, useState } from "react";
import { login } from "@/app/actions/auth";
import { cx } from "@/components/ui";

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Pemilik",
  CASHIER: "Kasir",
  KITCHEN: "Dapur",
};

export function LoginForm({
  staff,
}: {
  staff: { id: string; name: string; role: string }[];
}) {
  const [state, formAction, pending] = useActionState(login, {});
  const [selected, setSelected] = useState(staff[0]?.id ?? "");

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="staffId" value={selected} />
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink">Pilih nama</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {staff.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setSelected(person.id)}
              aria-pressed={selected === person.id}
              className={cx(
                "flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                selected === person.id
                  ? "border-brand bg-brand-soft text-brand-strong"
                  : "border-line bg-surface hover:bg-paper",
              )}
            >
              <span className="font-medium">{person.name}</span>
              <span className="text-xs text-muted">{ROLE_LABEL[person.role] ?? person.role}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="pin" className="mb-1.5 block text-sm font-medium">
          PIN
        </label>
        <input
          id="pin"
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{4,6}"
          maxLength={6}
          required
          aria-describedby={state.error ? "pin-error" : undefined}
          className="h-12 w-full rounded-lg border border-line bg-surface px-3 text-center font-mono text-xl tracking-[0.4em]"
          placeholder="••••"
        />
        <p className="mt-1 text-xs text-muted">4–6 digit. Hubungi Pemilik jika lupa PIN.</p>
      </div>

      {state.error ? (
        <p id="pin-error" role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm font-medium text-danger">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || !selected}
        className="h-12 w-full rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand-strong disabled:bg-brand/50"
      >
        {pending ? "Masuk…" : "Masuk"}
      </button>
    </form>
  );
}
