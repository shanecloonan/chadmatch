import { createBrowserSupabase } from "@/lib/supabase";

const cache = new Map<string, { url: string; exp: number }>();

export async function signedUrl(bucket: "cm-scans" | "cm-chat-media", path: string | null | undefined) {
  if (!path) return null;
  const key = `${bucket}:${path}`;
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now() + 60_000) return hit.url;
  const { data, error } = await createBrowserSupabase().storage.from(bucket).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  cache.set(key, { url: data.signedUrl, exp: Date.now() + 3_500_000 });
  return data.signedUrl;
}
