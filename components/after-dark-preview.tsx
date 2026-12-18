"use client";

import { useState } from "react";
import { Moon } from "lucide-react";
import { Portrait } from "@/components/portrait";
import { Button } from "@/components/ui";
import { formatScore } from "@/lib/format";
import { defaultCopy, type CopyFn } from "@/lib/site-copy";
import { Copy, Resolved } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import type { DiscoverProfile } from "@/lib/types";

export function peoplesLine(score: number | null | undefined, votes?: number | null, t: CopyFn = defaultCopy) {
  const shown = formatScore(score);
  if (!shown) return t("dark.peoplesEmpty");
  const count = votes ?? 0;
  if (count > 0) return t("dark.peoplesCount", { score: shown, count });
  return t("dark.peoplesScore", { score: shown });
}

export function AfterDarkPill({ person, className = "" }: { person: DiscoverProfile; className?: string }) {
  const { t } = useSiteCopy();
  const [open, setOpen] = useState(false);
  if (!person.after_dark_linked) return null;
  return (
    <>
      <button
        type="button"
        className={`inline-flex items-center gap-1.5 rounded-full bg-black/80 px-3 py-1.5 text-xs font-semibold text-white shadow-sm ${className}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <Moon size={13} /> <Copy k="nav.afterDark" />
      </button>
      {open ? <AfterDarkDrawer person={person} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function AfterDarkDrawer({ person, onClose }: { person: DiscoverProfile; onClose: () => void }) {
  const { t } = useSiteCopy();
  const alias = person.after_dark_alias || t("dark.aliasFallback");
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-0 sm:place-items-center sm:p-6" role="dialog" aria-label={t("popup.darkCard.aria")} onClick={onClose}>
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-[#161317] text-white sm:rounded-[28px]" onClick={(event) => event.stopPropagation()}>
        <Portrait path={person.after_dark_photo_path} alt={alias} className="aspect-[3/4] w-full" />
        <div className="space-y-3 p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/60"><Copy k="popup.darkCard.kicker" /></p>
          <h2 className="font-serif text-4xl leading-none">{person.after_dark_alias || <Copy k="dark.aliasFallback" />}</h2>
          <p className="text-sm leading-relaxed text-white/80">{person.after_dark_headline || <Copy k="popup.darkCard.empty" />}</p>
          <p className="text-sm font-semibold"><Resolved>{peoplesLine(person.after_dark_score, person.after_dark_vote_count, t)}</Resolved></p>
          <p className="text-xs leading-relaxed text-white/55"><Copy k="popup.darkCard.note" /></p>
          <Button type="button" variant="ghost" className="w-full" onClick={onClose}><Copy k="nav.close" /></Button>
        </div>
      </div>
    </div>
  );
}
