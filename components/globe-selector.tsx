"use client";

import { useMemo, useState } from "react";
import { GlobeView, type GlobeMarker } from "@/components/globe-view";
import { Copy } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import { countriesInRegion, countryByIso, flagEmoji, GLOBE_COUNTRIES, GLOBE_REGIONS, regionById, type GlobeRegionId } from "@/lib/globe-regions";
import type { GlobeLocMode } from "@/lib/globe-match";

const SOFT: [number, number, number] = [1, 0.62, 0.78];
const PINK: [number, number, number] = [1, 0.176, 0.47];

export function GlobeSelector({
  locMode,
  region,
  countries,
  onWorldwide,
  onRegion,
  onCountries,
  onToggleCountry,
}: {
  locMode: GlobeLocMode;
  region: GlobeRegionId | null;
  countries: string[];
  onWorldwide: () => void;
  onRegion: (id: GlobeRegionId) => void;
  onCountries: () => void;
  onToggleCountry: (iso: string) => void;
}) {
  const { t } = useSiteCopy();
  const [query, setQuery] = useState("");
  const selected = useMemo(() => new Set(countries), [countries]);
  const focus = useMemo(() => {
    if (locMode === "region" && region) {
      const place = regionById(region);
      return place ? ([place.center[0], place.center[1]] as [number, number]) : null;
    }
    if (locMode === "countries" && countries.length) {
      const place = countryByIso(countries[countries.length - 1]);
      return place ? place.center : null;
    }
    return null;
  }, [countries, locMode, region]);

  const markers = useMemo<GlobeMarker[]>(() => {
    if (locMode === "region" && region) {
      return countriesInRegion(region).map((item) => ({ location: item.center, size: 0.045, color: PINK }));
    }
    if (locMode === "countries") {
      return GLOBE_COUNTRIES.map((item) => ({
        location: item.center,
        size: selected.has(item.iso) ? 0.07 : 0.02,
        color: selected.has(item.iso) ? PINK : SOFT,
      }));
    }
    return GLOBE_COUNTRIES.map((item) => ({ location: item.center, size: 0.025, color: SOFT }));
  }, [locMode, region, selected]);

  const needle = query.trim().toLowerCase();
  const visible = GLOBE_COUNTRIES.filter((item) => {
    if (!needle) return true;
    return item.name.toLowerCase().includes(needle) || item.iso.toLowerCase().includes(needle) || t(item.copyKey).toLowerCase().includes(needle);
  });

  return (
    <div className="space-y-3">
      <GlobeView
        markers={markers}
        focus={focus}
        showPinList={false}
        ariaLabel={t("globe.aria.selector")}
        canvasClassName="mx-auto aspect-square w-full max-w-[280px] cursor-grab rounded-full"
      />
      <div className="flex gap-2" role="tablist" aria-label={t("globe.where")}>
        <ModePill on={locMode === "worldwide"} onClick={onWorldwide}><Copy k="globe.where.worldwide" /></ModePill>
        <ModePill on={locMode === "region"} onClick={() => onRegion(region ?? "europe")}><Copy k="globe.where.region" /></ModePill>
        <ModePill on={locMode === "countries"} onClick={onCountries}><Copy k="globe.where.countries" /></ModePill>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        <Copy k={locMode === "region" ? "globe.where.region.body" : locMode === "countries" ? "globe.where.countries.body" : "globe.where.worldwide.body"} />
      </p>
      {locMode === "region" ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {GLOBE_REGIONS.map((item) => (
            <button key={item.id} type="button" aria-pressed={region === item.id} onClick={() => onRegion(item.id)} className={`shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${region === item.id ? "bg-pink text-white" : "bg-blush text-ink"}`}>
              <Copy k={item.copyKey} />
            </button>
          ))}
        </div>
      ) : null}
      {locMode === "countries" ? (
        <div className="space-y-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("globe.countries.search")}
            aria-label={t("globe.countries.search")}
            className="h-11 w-full rounded-full border border-line px-4 outline-none"
          />
          <p className="text-xs font-semibold text-muted"><Copy k="globe.countries.selected" vars={{ count: countries.length }} /></p>
          {visible.length ? (
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
              {visible.map((item) => {
                const on = selected.has(item.iso);
                return (
                  <button key={item.iso} type="button" aria-pressed={on} onClick={() => onToggleCountry(item.iso)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${on ? "bg-ink text-white" : "bg-blush text-ink"}`}>
                    <span aria-hidden="true">{flagEmoji(item.iso)} </span>
                    <Copy k={item.copyKey} />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted"><Copy k="globe.countries.empty" /></p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ModePill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold ${on ? "bg-ink text-white" : "bg-blush text-ink"}`}>
      {children}
    </button>
  );
}
