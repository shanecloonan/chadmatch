"use client";

import { RequireProfile } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { AfterDarkBoard } from "@/components/after-dark-board";

export default function AfterDarkPage() {
  return (
    <RequireProfile admitted>
      <AppShell title="Casual pool · non-explicit">
        <AfterDarkBoard />
      </AppShell>
    </RequireProfile>
  );
}
