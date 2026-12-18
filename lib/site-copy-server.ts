import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  resolveCopy,
  type CopyFn,
  type CopyVars,
  type SiteCopyKey,
  type SiteReplacementRule,
} from "@/lib/site-copy";

export type ServerSiteCopy = {
  overrides: Record<string, string>;
  replacements: SiteReplacementRule[];
  t: CopyFn;
};

const empty: ServerSiteCopy = {
  overrides: {},
  replacements: [],
  t: (key, vars) => resolveCopy(key, {}, [], vars),
};

function noStoreFetch(input: RequestInfo | URL, init?: RequestInit) {
  return fetch(input, { ...init, cache: "no-store" });
}

async function createReader() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot always write cookies. The proxy refreshes the session.
        }
      },
    },
    global: { fetch: noStoreFetch },
  });
}

export const getServerSiteCopy = cache(async (): Promise<ServerSiteCopy> => {
  try {
    const supabase = await createReader();
    if (!supabase) return empty;
    const [copyResult, ruleResult] = await Promise.all([
      supabase.from("cm_site_copy").select("key, value"),
      supabase.from("cm_site_replacements").select("id, find_text, replace_text, case_sensitive, sort_order").order("sort_order", { ascending: true }),
    ]);
    if (copyResult.error || ruleResult.error) return empty;
    const overrides: Record<string, string> = {};
    for (const row of copyResult.data ?? []) {
      if (row.key) overrides[row.key] = row.value ?? "";
    }
    const replacements: SiteReplacementRule[] = (ruleResult.data ?? []).map((row, index) => ({
      id: row.id,
      find_text: row.find_text ?? "",
      replace_text: row.replace_text ?? "",
      case_sensitive: Boolean(row.case_sensitive),
      sort_order: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : index,
    }));
    const t: CopyFn = (key: SiteCopyKey, vars?: CopyVars) => resolveCopy(key, overrides, replacements, vars);
    return { overrides, replacements, t };
  } catch {
    return empty;
  }
});
