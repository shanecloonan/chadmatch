import { PublicFeedBoard } from "@/components/public-feed";
import { Copy } from "@/components/copy";
import { Logo } from "@/components/logo";
import { getServerSiteCopy } from "@/lib/site-copy-server";

export const dynamic = "force-dynamic";

export default async function PublicFeedPage() {
  const { t } = await getServerSiteCopy();
  return (
    <div className="app-bg">
      <div className="app-frame">
        <header className="flex shrink-0 items-center gap-3 border-b border-black/5 px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
          <a href="/" className="flex min-w-0 flex-1 items-center gap-3">
            <Logo alt={t("meta.logoAlt")} className="h-9 w-9 rounded-full object-cover" />
            <div className="min-w-0">
              <p className="font-serif text-[22px] leading-none"><Copy k="nav.brand" /></p>
              <p className="mt-1 truncate text-xs text-muted"><Copy k="feed.navTitle" /></p>
            </div>
          </a>
          <a href="/auth?mode=signup" className="rounded-full bg-pink px-3 py-1.5 text-xs font-semibold text-white">
            <Copy k="nav.signUp" />
          </a>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <PublicFeedBoard />
        </main>
      </div>
    </div>
  );
}
