"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  applyReplacements,
  resolveCopy,
  type CopyFn,
  type CopyVars,
  type SiteCopyKey,
  type SiteReplacementRule,
} from "@/lib/site-copy";

type SiteCopyValue = {
  t: CopyFn;
  overrides: Record<string, string>;
  replacements: SiteReplacementRule[];
  refreshCopy: () => Promise<void>;
};

const SiteCopyContext = createContext<SiteCopyValue | null>(null);

function normalizeRules(rows: unknown): SiteReplacementRule[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((row, index) => {
    const item = row as Partial<SiteReplacementRule>;
    return {
      id: typeof item.id === "string" ? item.id : undefined,
      find_text: item.find_text ?? "",
      replace_text: item.replace_text ?? "",
      case_sensitive: Boolean(item.case_sensitive),
      sort_order: Number.isFinite(Number(item.sort_order)) ? Number(item.sort_order) : index,
    };
  });
}

async function loadCopy() {
  const supabase = createBrowserSupabase();
  const [copyResult, ruleResult] = await Promise.all([
    supabase.from("cm_site_copy").select("key, value"),
    supabase.from("cm_site_replacements").select("id, find_text, replace_text, case_sensitive, sort_order").order("sort_order", { ascending: true }),
  ]);
  if (copyResult.error) throw copyResult.error;
  if (ruleResult.error) throw ruleResult.error;
  const overrides: Record<string, string> = {};
  for (const row of copyResult.data ?? []) {
    if (row.key) overrides[row.key] = row.value ?? "";
  }
  return { overrides, replacements: normalizeRules(ruleResult.data) };
}

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "INPUT", "TEXTAREA", "NOSCRIPT"]);
const sourceText = new WeakMap<Text, string>();
const appliedText = new WeakMap<Text, string>();

function applyText(node: Text, rules: readonly SiteReplacementRule[]) {
  const current = node.nodeValue ?? "";
  if (!current) return;
  const previous = appliedText.get(node);
  const base = previous != null && current === previous ? sourceText.get(node) ?? current : current;
  sourceText.set(node, base);
  const next = applyReplacements(base, rules);
  appliedText.set(node, next);
  if (next !== current) node.nodeValue = next;
}

function replaceTree(root: Node, rules: readonly SiteReplacementRule[]) {
  if (root instanceof Element) {
    if (SKIP_TAGS.has(root.tagName)) return;
    if (root.hasAttribute("data-no-site-replace") || root.hasAttribute("data-site-copy")) return;
  }
  const children = root.childNodes;
  for (let index = 0; index < children.length; index += 1) {
    const child = children[index];
    if (child.nodeType === Node.TEXT_NODE) applyText(child as Text, rules);
    else replaceTree(child, rules);
  }
}

export function SiteCopyProvider({
  initialOverrides,
  initialReplacements,
  children,
}: {
  initialOverrides: Record<string, string>;
  initialReplacements: SiteReplacementRule[];
  children: React.ReactNode;
}) {
  const [overrides, setOverrides] = useState(initialOverrides);
  const [replacements, setReplacements] = useState(initialReplacements);

  useEffect(() => {
    setOverrides(initialOverrides);
    setReplacements(initialReplacements);
  }, [initialOverrides, initialReplacements]);

  const refreshCopy = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    const next = await loadCopy();
    setOverrides(next.overrides);
    setReplacements(next.replacements);
  }, []);

  const t = useCallback<CopyFn>((key: SiteCopyKey, vars?: CopyVars) => resolveCopy(key, overrides, replacements, vars), [overrides, replacements]);

  useEffect(() => {
    let frame = 0;
    const run = () => {
      frame = 0;
      replaceTree(document.body, replacements);
    };
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(run);
    };
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [replacements]);

  const value = useMemo(() => ({ t, overrides, replacements, refreshCopy }), [t, overrides, replacements, refreshCopy]);
  return <SiteCopyContext.Provider value={value}>{children}</SiteCopyContext.Provider>;
}

export function useSiteCopy() {
  const value = useContext(SiteCopyContext);
  if (!value) throw new Error("useSiteCopy must be used inside SiteCopyProvider");
  return value;
}
