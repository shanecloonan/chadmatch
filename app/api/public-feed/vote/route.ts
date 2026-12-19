import { NextResponse, type NextRequest } from "next/server";
import { applyDeviceCookie, hashDeviceId, readDeviceId } from "@/lib/public-feed";
import { clampRating } from "@/lib/watch-gate";
import { createServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  }

  const { deviceId, issued } = readDeviceId(request);
  const deviceHash = hashDeviceId(deviceId, request.headers.get("user-agent"));

  let body: { targetId?: unknown; score?: unknown };
  try {
    body = await request.json();
  } catch {
    return applyDeviceCookie(NextResponse.json({ error: "Send a target and a score." }, { status: 400 }), deviceId, issued);
  }

  const targetId = typeof body.targetId === "string" ? body.targetId : "";
  const score = typeof body.score === "number" ? body.score : Number(body.score);
  if (!UUID_RE.test(targetId) || !Number.isFinite(score)) {
    return applyDeviceCookie(NextResponse.json({ error: "Send a target and a score from 1.0 to 10.0." }, { status: 400 }), deviceId, issued);
  }

  const { data, error } = await supabase.rpc("cm_cast_public_rating", {
    p_target_id: targetId,
    p_device_hash: deviceHash,
    p_score: clampRating(score),
  });
  if (error) {
    const status = /already rated/i.test(error.message) ? 409 : 400;
    return applyDeviceCookie(NextResponse.json({ error: error.message }, { status }), deviceId, issued);
  }

  const row = (data ?? {}) as {
    target_id?: string;
    score?: number | string;
    public_score?: number | string;
    public_vote_count?: number | string;
  };

  return applyDeviceCookie(NextResponse.json({
    target_id: row.target_id ?? targetId,
    score: Number(row.score ?? clampRating(score)),
    public_score: row.public_score == null ? null : Number(row.public_score),
    public_vote_count: Number(row.public_vote_count ?? 0),
  }), deviceId, issued);
}
