import { NextResponse, type NextRequest } from "next/server";
import {
  applyDeviceCookie,
  hashDeviceId,
  normalizePublicFeedRow,
  readDeviceId,
  type PublicFeedRow,
} from "@/lib/public-feed";
import { createServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

async function signScan(supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabase>>>, path: string | null | undefined) {
  if (!path) return null;
  const { data, error } = await supabase.storage.from("cm-scans").createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  }

  const { deviceId, issued } = readDeviceId(request);
  const deviceHash = hashDeviceId(deviceId, request.headers.get("user-agent"));
  const limitRaw = Number(request.nextUrl.searchParams.get("limit") ?? 40);
  const limit = Number.isFinite(limitRaw) ? Math.min(100, Math.max(1, Math.round(limitRaw))) : 40;

  const { data, error } = await supabase.rpc("cm_public_feed_profiles", {
    p_device_hash: deviceHash,
    p_limit: limit,
  });
  if (error) {
    return applyDeviceCookie(NextResponse.json({ error: error.message }, { status: 400 }), deviceId, issued);
  }

  const rows = (Array.isArray(data) ? data : []) as PublicFeedRow[];
  const profiles = await Promise.all(rows.map(async (row) => {
    const [video_url, poster_url] = await Promise.all([
      signScan(supabase, row.scan_video_path),
      signScan(supabase, row.avatar_path),
    ]);
    return normalizePublicFeedRow(row, { video_url, poster_url });
  }));

  return applyDeviceCookie(NextResponse.json({ profiles }), deviceId, issued);
}
