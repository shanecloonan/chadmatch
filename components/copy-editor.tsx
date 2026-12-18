"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import { createBrowserSupabase } from "@/lib/supabase";
import { COPY_SECTIONS, SITE_COPY_CATALOG, type SiteCopyEntry } from "@/lib/site-copy";

const FILTERS = ["All", ...COPY_SECTIONS, "Global Find & Replace"] as const;
type Filter = (typeof FILTERS)[number];

type DraftRule = {
  id: string;
  find_text: string;
  replace_text: string;
  case_sensitive: boolean;
};

const SAVED_TOAST = "Saved — live on ratingmatch.com!";

function seedDraft(overrides: Record<string, string>) {
  const draft: Record<string, string> = {};
  for (const item of SITE_COPY_CATALOG) {
    draft[item.key] = Object.prototype.hasOwnProperty.call(overrides, item.key) ? overrides[item.key] : item.defaultValue;
  }
  return draft;
}

function seedRules(rules: { find_text: string; replace_text: string; case_sensitive: boolean; sort_order: number }[]): DraftRule[] {
  return [...rules]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((rule) => ({
      id: crypto.randomUUID(),
      find_text: rule.find_text,
      replace_text: rule.replace_text,
      case_sensitive: rule.case_sensitive,
    }));
}

function ruleSignature(rules: Pick<DraftRule, "find_text" | "replace_text" | "case_sensitive">[]) {
  return JSON.stringify(rules.map((rule) => [rule.find_text, rule.replace_text, rule.case_sensitive]));
}

export function EditGate() {
  const auth = useAuth();
  const [access, setAccess] = useState<"checking" | "editor" | "denied" | "error">("checking");
  const [gateError, setGateError] = useState("");

  useEffect(() => {
    if (!auth.ready || !auth.configured || !auth.userId) return;
    let cancelled = false;
    void (async () => {
      const { data, error } = await createBrowserSupabase().rpc("cm_is_site_editor");
      if (cancelled) return;
      if (error) {
        setGateError(error.message);
        setAccess("error");
        return;
      }
      setAccess(data === true ? "editor" : "denied");
    })();
    return () => {
      cancelled = true;
    };
  }, [auth.ready, auth.configured, auth.userId]);

  if (!auth.configured) {
    return (
      <GateCard title="Supabase is not configured" body="Site copy can be edited once the Supabase URL and publishable key are available." />
    );
  }
  if (!auth.ready || (auth.userId && access === "checking")) {
    return <GateCard title="Edit site copy" body="Checking access…" />;
  }
  if (!auth.userId) {
    return (
      <GateCard
        title="Edit site copy"
        body="Sign in with the owner account to change any word on Rating Match. Updates go live as soon as you save."
        action={<a href="/login?next=/edit" className="btn btn-primary">Sign in</a>}
      />
    );
  }
  if (access === "error") {
    return <GateCard title="Could not verify owner access" body={gateError || "The owner check did not complete."} />;
  }
  if (access === "denied") {
    return (
      <GateCard
        title="Owner access required"
        body={`Signed in as ${auth.email || "this account"}. Only the site owner can edit live copy.`}
        action={<button type="button" className="btn btn-ghost" onClick={() => void auth.signOut()}>Sign out</button>}
      />
    );
  }
  return <CopyEditor />;
}

function GateCard({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <main data-no-site-replace="" className="grid min-h-dvh place-items-center bg-blush px-4 py-16">
      <section className="w-full max-w-md rounded-[28px] bg-white px-6 py-8 text-center shadow-[0_24px_70px_rgba(255,45,120,0.12)]">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-pink">Rating Match</p>
        <h1 className="mt-2 font-serif text-4xl leading-none">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-body">{body}</p>
        {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
      </section>
    </main>
  );
}

function CopyEditor() {
  const router = useRouter();
  const { overrides, replacements, refreshCopy } = useSiteCopy();
  const [draft, setDraft] = useState(() => seedDraft(overrides));
  const [baseline, setBaseline] = useState(() => seedDraft(overrides));
  const [rules, setRules] = useState(() => seedRules(replacements));
  const [savedRules, setSavedRules] = useState(() => ruleSignature(seedRules(replacements)));
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [modifiedOnly, setModifiedOnly] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const dirtyKeys = useMemo(
    () => SITE_COPY_CATALOG.filter((item) => draft[item.key] !== baseline[item.key]).map((item) => item.key),
    [baseline, draft],
  );
  const rulesDirty = ruleSignature(rules) !== savedRules;
  const unsaved = dirtyKeys.length + (rulesDirty ? 1 : 0);

  const needle = query.trim().toLowerCase();
  const visible = useMemo(() => {
    return SITE_COPY_CATALOG.filter((item) => {
      if (filter !== "All" && filter !== "Global Find & Replace" && item.section !== filter) return false;
      if (modifiedOnly && draft[item.key] === item.defaultValue) return false;
      if (!needle) return true;
      const haystack = `${item.key} ${item.label} ${item.defaultValue} ${draft[item.key]}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [draft, filter, modifiedOnly, needle]);

  const visibleRules = useMemo(() => {
    return rules
      .map((rule, index) => ({ rule, index }))
      .filter(({ rule, index }) => {
        if (modifiedOnly) {
          const saved = JSON.parse(savedRules) as [string, string, boolean][];
          const current = saved[index];
          if (current && current[0] === rule.find_text && current[1] === rule.replace_text && current[2] === rule.case_sensitive) return false;
        }
        if (!needle) return true;
        return `${rule.find_text} ${rule.replace_text}`.toLowerCase().includes(needle);
      });
  }, [modifiedOnly, needle, rules, savedRules]);

  async function publish(message = SAVED_TOAST) {
    await refreshCopy();
    router.refresh();
    setToast(message);
    window.setTimeout(() => setToast(""), 4200);
  }

  async function save() {
    if (saving || unsaved === 0) return;
    if (rules.some((rule) => !rule.find_text.trim())) {
      setError("Add the text to find, or delete the empty rule.");
      setFilter("Global Find & Replace");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const supabase = createBrowserSupabase();
      if (dirtyKeys.length) {
        const entries = dirtyKeys.map((key) => {
          const item = SITE_COPY_CATALOG.find((entry) => entry.key === key)!;
          return { key, value: draft[key] === item.defaultValue ? null : draft[key] };
        });
        const { error: saveError } = await supabase.rpc("cm_save_site_copy", { p_entries: entries });
        if (saveError) throw saveError;
        setBaseline({ ...draft });
      }
      if (rulesDirty) {
        const payload = rules.map((rule) => ({
          find_text: rule.find_text,
          replace_text: rule.replace_text,
          case_sensitive: rule.case_sensitive,
        }));
        const { error: ruleError } = await supabase.rpc("cm_save_site_replacements", { p_rules: payload });
        if (ruleError) throw ruleError;
        setSavedRules(ruleSignature(rules));
      }
      await publish();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function resetAll() {
    if (saving) return;
    if (!window.confirm("Reset every edited line back to its original wording? Global find-and-replace rules stay as they are.")) return;
    setSaving(true);
    setError("");
    try {
      const { error: resetError } = await createBrowserSupabase().rpc("cm_reset_site_copy", { p_keys: null });
      if (resetError) throw resetError;
      const cleared = seedDraft({});
      setDraft(cleared);
      setBaseline(cleared);
      await publish();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reset failed.");
    } finally {
      setSaving(false);
    }
  }

  function moveRule(index: number, direction: -1 | 1) {
    setRules((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  return (
    <div data-no-site-replace="" className="min-h-dvh bg-blush text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-3">
          <div className="min-w-40 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-pink">Rating Match</p>
            <h1 className="font-serif text-3xl leading-none">Edit copy</h1>
          </div>
          <p className="text-sm font-semibold text-muted">{unsaved === 0 ? "All changes saved" : `${unsaved} unsaved`}</p>
          <a href="/" className="btn btn-ghost h-10 min-h-10 px-3 text-sm">View Live Site</a>
          <button type="button" className="btn btn-ghost h-10 min-h-10 px-3 text-sm" onClick={() => void resetAll()} disabled={saving}>Reset All</button>
          <button type="button" className="btn btn-primary h-10 min-h-10 px-4 text-sm" onClick={() => void save()} disabled={saving || unsaved === 0}>
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 pb-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search key, label, or text"
            className="h-11 min-w-52 flex-1 rounded-full border border-line bg-white px-4 text-sm outline-none focus:border-pink"
          />
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={modifiedOnly} onChange={(event) => setModifiedOnly(event.target.checked)} />
            Show modified only
          </label>
        </div>
        <div className="mx-auto flex max-w-3xl gap-2 overflow-x-auto px-4 pb-3">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${filter === item ? "bg-pink text-white" : "bg-white ring-1 ring-black/10"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-3 px-4 py-5">
        {error ? <p className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="status">{error}</p> : null}
        {filter === "Global Find & Replace" ? (
          <section className="space-y-3">
            <p className="rounded-3xl bg-white px-4 py-4 text-sm leading-relaxed text-body ring-1 ring-black/5">
              These rules swap any matching word or phrase anywhere on the site, including text that is not in the dictionary. Rules run in order. The editor itself is left alone.
            </p>
            {visibleRules.map(({ rule, index }) => (
              <article key={rule.id} className="space-y-3 rounded-3xl bg-white p-4 ring-1 ring-black/5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Rule {index + 1}</p>
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-ghost h-9 min-h-9 px-3 text-xs" onClick={() => moveRule(index, -1)} disabled={index === 0}>Up</button>
                    <button type="button" className="btn btn-ghost h-9 min-h-9 px-3 text-xs" onClick={() => moveRule(index, 1)} disabled={index === rules.length - 1}>Down</button>
                    <button type="button" className="btn btn-danger h-9 min-h-9 px-3 text-xs" onClick={() => setRules((current) => current.filter((item) => item.id !== rule.id))}>Delete</button>
                  </div>
                </div>
                <label className="block text-sm font-semibold">
                  Find
                  <input
                    value={rule.find_text}
                    onChange={(event) => setRules((current) => current.map((item) => item.id === rule.id ? { ...item, find_text: event.target.value } : item))}
                    className="mt-1 h-11 w-full rounded-2xl border border-line px-3 text-sm font-normal outline-none focus:border-pink"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Replace with
                  <input
                    value={rule.replace_text}
                    onChange={(event) => setRules((current) => current.map((item) => item.id === rule.id ? { ...item, replace_text: event.target.value } : item))}
                    className="mt-1 h-11 w-full rounded-2xl border border-line px-3 text-sm font-normal outline-none focus:border-pink"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={rule.case_sensitive}
                    onChange={(event) => setRules((current) => current.map((item) => item.id === rule.id ? { ...item, case_sensitive: event.target.checked } : item))}
                  />
                  Case sensitive
                </label>
              </article>
            ))}
            {visibleRules.length === 0 ? <p className="text-sm text-muted">No replacement rules match this view.</p> : null}
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => setRules((current) => [...current, { id: crypto.randomUUID(), find_text: "", replace_text: "", case_sensitive: false }])}
            >
              Add rule
            </button>
          </section>
        ) : (
          <section className="space-y-3">
            {visible.map((item) => (
              <CopyRow
                key={item.key}
                item={item}
                value={draft[item.key] ?? item.defaultValue}
                onChange={(value) => setDraft((current) => ({ ...current, [item.key]: value }))}
                onReset={() => setDraft((current) => ({ ...current, [item.key]: item.defaultValue }))}
              />
            ))}
            {visible.length === 0 ? <p className="text-sm text-muted">No copy matches this view.</p> : null}
          </section>
        )}
      </main>
      {toast ? (
        <p className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white shadow-lg" role="status">
          {toast}
        </p>
      ) : null}
    </div>
  );
}

function CopyRow({
  item,
  value,
  onChange,
  onReset,
}: {
  item: SiteCopyEntry;
  value: string;
  onChange: (value: string) => void;
  onReset: () => void;
}) {
  const modified = value !== item.defaultValue;
  return (
    <article className="rounded-3xl bg-white p-4 ring-1 ring-black/5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold">{item.label}</h2>
            <span className="rounded-full bg-blush px-2 py-0.5 text-[11px] font-bold text-pink">{item.section}</span>
            {modified ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-950">Modified</span> : null}
          </div>
          <p className="mt-1 font-mono text-[11px] text-muted">{item.key}</p>
        </div>
        <button type="button" className="btn btn-ghost h-9 min-h-9 px-3 text-xs" onClick={onReset} disabled={!modified}>Reset</button>
      </div>
      <CopyField value={value} multiline={item.multiline} onChange={onChange} />
    </article>
  );
}

function CopyField({ value, multiline, onChange }: { value: string; multiline: boolean; onChange: (value: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const area = multiline || value.includes("\n");
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [value, area]);
  if (!area) {
    return (
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-3 h-11 w-full rounded-2xl border border-line px-3 text-sm outline-none focus:border-pink"
      />
    );
  }
  return (
    <textarea
      ref={ref}
      value={value}
      rows={1}
      onChange={(event) => onChange(event.target.value)}
      className="mt-3 w-full resize-none overflow-hidden rounded-2xl border border-line px-3 py-3 text-sm leading-relaxed outline-none focus:border-pink"
    />
  );
}
