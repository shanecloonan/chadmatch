"use client";

import { RequireProfile } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { DiscoverBoard } from "@/components/discover-board";

export default function DiscoverPage() {
  return (
    <RequireProfile admitted>
      <AppShell title="Discover">
        <DiscoverBoard />
      </AppShell>
    </RequireProfile>
  );
}
