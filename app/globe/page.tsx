"use client";

import { AppShell } from "@/components/app-shell";
import { GlobeChat } from "@/components/globe-chat";
import { useSiteCopy } from "@/components/SiteCopyProvider";

export default function GlobePage() {
  const { t } = useSiteCopy();
  return (
    <AppShell title={t("globe.title")}>
      <GlobeChat />
    </AppShell>
  );
}
