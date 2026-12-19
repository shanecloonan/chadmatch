"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { hardNavigate } from "@/lib/navigate";

export function RatingGate({ children }: { children: React.ReactNode }) {
  const { ready, pendingRating } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    if (!ready || !pendingRating) return;
    const allowed = pathname === `/matches/${pendingRating.match_id}/rate`;
    if (!allowed) hardNavigate(`/matches/${pendingRating.match_id}/rate?call=${pendingRating.call_id}`);
  }, [pathname, pendingRating, ready]);

  if (ready && pendingRating && pathname !== `/matches/${pendingRating.match_id}/rate`) {
    return null;
  }
  return children;
}
