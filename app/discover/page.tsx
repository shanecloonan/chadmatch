"use client";

import { RequireProfile } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { DiscoverBoard } from "@/components/discover-board";
import { Copy } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";

export default function DiscoverPage() {
  const { t } = useSiteCopy();
  return (
    <RequireProfile admitted>
      <AppShell
        title={t("discover.title")}
        header={<a href="/after-dark" className="rounded-full bg-[#161317] px-3 py-1.5 text-xs font-semibold text-white"><Copy k="nav.afterDark" /></a>}
      >
        <DiscoverBoard />
      </AppShell>
    </RequireProfile>
  );
}
