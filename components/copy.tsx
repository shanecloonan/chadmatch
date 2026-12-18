"use client";

import { useCallback, useMemo } from "react";
import { catalogOutputs, type CopyVars, type SiteCopyKey } from "@/lib/site-copy";
import { errorText } from "@/lib/format";
import { useSiteCopy } from "@/components/SiteCopyProvider";

export function Copy({ k, vars }: { k: SiteCopyKey; vars?: CopyVars }) {
  const { t } = useSiteCopy();
  return (
    <span data-site-copy="" style={{ display: "contents" }}>
      {t(k, vars)}
    </span>
  );
}

/** Marks copy that already passed through resolveCopy so the DOM fallback does not apply rules twice. */
export function Resolved({ children }: { children: React.ReactNode }) {
  return (
    <span data-site-copy="" style={{ display: "contents" }}>
      {children}
    </span>
  );
}

export function useCopyText() {
  const { t } = useSiteCopy();
  const report = useCallback((error: unknown) => errorText(error, t), [t]);
  return { t, report };
}

export function Shown({ text }: { text: string }) {
  const { overrides, replacements } = useSiteCopy();
  const known = useMemo(() => catalogOutputs(overrides, replacements), [overrides, replacements]);
  if (known.has(text)) return <Resolved>{text}</Resolved>;
  return text;
}
