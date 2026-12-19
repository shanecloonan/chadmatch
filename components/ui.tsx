"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Copy, Resolved } from "@/components/copy";
import { Logo } from "@/components/logo";
import { useSiteCopy } from "@/components/SiteCopyProvider";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "soft" | "ghost" | "danger" }) {
  return <button className={`btn btn-${variant} ${className}`} {...props} />;
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="field">
      <span><Resolved>{label}</Resolved></span>
      {children}
      {hint ? <em className="text-xs not-italic text-muted"><Resolved>{hint}</Resolved></em> : null}
    </label>
  );
}

export function Notice({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "ok" }) {
  return (
    <p className={`rounded-2xl px-3 py-2 text-sm ${tone === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-800"}`} role="status">
      {children}
    </p>
  );
}

export function Loader({ label }: { label?: string }) {
  const { t } = useSiteCopy();
  return (
    <div className="grid flex-1 place-items-center gap-3 p-8 text-center">
      <Logo alt={t("meta.logoAlt")} className="h-16 w-16 rounded-full object-cover" />
      <p className="text-sm text-muted">{label ? <Resolved>{label}</Resolved> : <Copy k="nav.loading" />}</p>
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl bg-blush px-5 py-8 text-center">
      <h2 className="font-serif text-3xl"><Resolved>{title}</Resolved></h2>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-body"><Resolved>{body}</Resolved></p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
