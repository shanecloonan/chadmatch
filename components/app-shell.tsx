"use client";

import { usePathname } from "next/navigation";
import { CircleUser, Compass, Globe, MessageCircleHeart, Moon, Video } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Copy, Resolved } from "@/components/copy";
import { Logo } from "@/components/logo";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import type { SiteCopyKey } from "@/lib/site-copy";

const tabs: { href: string; label: SiteCopyKey; icon: typeof Compass }[] = [
  { href: "/discover", label: "nav.discover", icon: Compass },
  { href: "/after-dark", label: "nav.afterDark", icon: Moon },
  { href: "/scan", label: "nav.video", icon: Video },
  { href: "/matches", label: "nav.matches", icon: MessageCircleHeart },
  { href: "/profile", label: "nav.profile", icon: CircleUser },
];

export function AppShell({ children, title, header }: { children: React.ReactNode; title?: string; header?: React.ReactNode }) {
  const pathname = usePathname();
  const { matchCount } = useAuth();
  const { t } = useSiteCopy();
  return (
    <div className="app-bg">
      <div className="app-frame">
        <header className="flex shrink-0 items-center gap-3 border-b border-black/5 px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
          <Logo alt={t("meta.logoAlt")} className="h-9 w-9 rounded-full object-cover" />
          <div className="min-w-0 flex-1">
            <p className="font-serif text-[22px] leading-none"><Copy k="nav.brand" /></p>
            {title ? <p className="mt-1 truncate text-xs text-muted"><Resolved>{title}</Resolved></p> : null}
          </div>
          <a href="/rate" className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${pathname.startsWith("/rate") ? "bg-pink text-white" : "bg-blush text-ink"}`}>
            <Copy k="nav.publicFeed" />
          </a>
          <a href="/globe" className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${pathname.startsWith("/globe") ? "bg-pink text-white" : "bg-blush text-ink"}`}>
            <Globe size={14} strokeWidth={1.75} />
            <Copy k="nav.globeChat" />
          </a>
          {header}
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
        <nav className="grid shrink-0 grid-cols-5 border-t border-black/5 bg-white pb-[max(8px,env(safe-area-inset-bottom))]" aria-label={t("nav.aria")}>
          {tabs.map((tab) => {
            const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            const Icon = tab.icon;
            return (
              <a key={tab.href} href={tab.href} className={`relative flex min-h-14 flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-semibold leading-tight ${active ? "text-pink" : "text-muted"}`}>
                <Icon size={20} strokeWidth={1.75} />
                <span className="max-w-full text-center"><Copy k={tab.label} /></span>
                {tab.href === "/matches" && matchCount > 0 ? (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-pink px-1 text-[10px] text-white">{matchCount > 9 ? "9+" : matchCount}</span>
                ) : null}
              </a>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-bg">
      <div className="app-frame">
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
