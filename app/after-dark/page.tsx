"use client";

import { RequireProfile } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { AfterDarkBoard } from "@/components/after-dark-board";
import { useSiteCopy } from "@/components/SiteCopyProvider";

export default function AfterDarkPage() {
  const { t } = useSiteCopy();
  return (
    <RequireProfile admitted>
      <AppShell title={t("dark.title")}>
        <AfterDarkBoard />
      </AppShell>
    </RequireProfile>
  );
}
