"use client";

import Link from "next/link";
import { RequireProfile } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { DiscoverBoard } from "@/components/discover-board";

export default function DiscoverPage() {
  return (
    <RequireProfile admitted>
      <AppShell
        title="Discover"
        header={<Link href="/after-dark" className="rounded-full bg-[#161317] px-3 py-1.5 text-xs font-semibold text-white">After Dark</Link>}
      >
        <DiscoverBoard />
      </AppShell>
    </RequireProfile>
  );
}
