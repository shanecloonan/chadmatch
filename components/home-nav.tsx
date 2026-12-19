"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Copy } from "@/components/copy";
import { Logo } from "@/components/logo";
import { useSiteCopy } from "@/components/SiteCopyProvider";

const LINKS = [
  { href: "/rate", label: "home.nav.feed" },
  { href: "/globe", label: "home.nav.globe" },
  { href: "/auth?mode=signin", label: "nav.signIn" },
] as const;

export function HomeNav() {
  const { t } = useSiteCopy();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };

    const onPointer = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <nav ref={rootRef} className="home-nav" aria-label={t("nav.aria")}>
      <div className="wrap home-nav-inner">
        <a href="/" className="home-nav-brand">
          <Logo alt={t("meta.logoAlt")} width={36} height={36} />
          <Copy k="nav.brand" />
        </a>
        <div className="home-nav-menu">
          <button
            ref={buttonRef}
            type="button"
            className="home-nav-toggle"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? t("home.nav.close") : t("home.nav.menu")}
            onClick={() => setOpen((value) => !value)}
          >
            <span className="home-nav-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </button>
          <div id={panelId} className="home-nav-panel" hidden={!open}>
            {LINKS.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
                <Copy k={link.label} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
