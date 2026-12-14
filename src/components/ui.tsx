import type { ComponentProps, ReactNode } from "react";
import { formatIDR } from "@/lib/pricing";
import { STATUS_LABEL, type OrderStatus } from "@/lib/order-status";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const BUTTON_VARIANTS = {
  primary:
    "bg-brand text-white shadow-[0_1px_2px_rgba(26,23,19,0.18)] hover:bg-brand-strong disabled:bg-brand/50",
  secondary:
    "bg-surface text-ink border border-line hover:border-ink/25 hover:bg-paper disabled:text-muted",
  ghost: "text-ink hover:bg-neutral-soft disabled:text-muted",
  danger: "bg-danger text-white hover:bg-danger/90 disabled:bg-danger/50",
} as const;

const BUTTON_SIZES = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
} as const;

export function Button({
  variant = "primary",
  size = "md",
  block,
  className,
  ...props
}: ComponentProps<"button"> & {
  variant?: keyof typeof BUTTON_VARIANTS;
  size?: keyof typeof BUTTON_SIZES;
  block?: boolean;
}) {
  return (
    <button
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors",
        "disabled:cursor-not-allowed",
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        block && "w-full",
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(26,23,19,0.04),0_12px_28px_-26px_rgba(26,23,19,0.6)]",
        className,
      )}
      {...props}
    />
  );
}

/** Page heading: serif display line with an optional caption and action. */
export function PageTitle({
  title,
  caption,
  action,
  className,
}: {
  title: string;
  caption?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("mb-5 flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        <h1 className="display text-2xl text-ink sm:text-[28px]">{title}</h1>
        {caption ? <p className="mt-1 text-sm text-muted">{caption}</p> : null}
      </div>
      {action}
    </div>
  );
}

const PILL_TONES: Record<OrderStatus, string> = {
  OPEN: "bg-neutral-soft text-ink ring-ink/10",
  QUEUED: "bg-warn-soft text-warn ring-warn/20",
  PREPARING: "bg-warn-soft text-warn ring-warn/30",
  READY: "bg-ok-soft text-ok ring-ok/20",
  SERVED: "bg-brand-soft text-brand-strong ring-brand/20",
  PAID: "bg-ok text-white ring-ok",
  VOID: "bg-danger-soft text-danger ring-danger/20",
};

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        PILL_TONES[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-70" />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Money({
  value,
  className,
  muted,
}: {
  value: number;
  className?: string;
  muted?: boolean;
}) {
  return (
    <span className={cx("money", muted ? "text-muted" : "font-medium", className)}>
      {formatIDR(value)}
    </span>
  );
}

export function Field({
  label,
  name,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  children?: ReactNode;
  className?: string;
}) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;
  return (
    <div className={cx("space-y-1.5", className)}>
      <label htmlFor={name} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${name}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${name}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
      {!children ? <input id={name} name={name} aria-describedby={describedBy} /> : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-12 text-center">
      <p className="display text-lg text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Card className="p-4">
      <p className="eyebrow">{label}</p>
      <p className="money mt-2 text-[26px] leading-tight font-semibold tracking-tight text-ink">
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}

export function SectionTitle({
  title,
  count,
  action,
}: {
  title: string;
  count?: number;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="flex items-baseline gap-2 text-[13px] font-semibold tracking-[0.08em] text-ink/70 uppercase">
        {title}
        {typeof count === "number" ? (
          <span className="rounded-full bg-neutral-soft px-2 py-0.5 text-xs font-medium tracking-normal text-ink normal-case">
            {count}
          </span>
        ) : null}
      </h2>
      {action}
    </div>
  );
}
