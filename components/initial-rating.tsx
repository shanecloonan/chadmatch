"use client";

import { Copy } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import { catalogDefault } from "@/lib/site-copy";

export const INITIAL_RATING_COPY = catalogDefault("onboarding.rating.copy");

export function roundScore(value: number) {
  const next = Math.round(Math.min(10, Math.max(1, value)) * 10) / 10;
  return Number.isFinite(next) ? next : 6.5;
}

export function InitialRatingField({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const { t } = useSiteCopy();
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        <p className="text-sm font-semibold"><Copy k="onboarding.rating.label" /></p>
        <p className="font-serif text-4xl leading-none">{value.toFixed(1)}</p>
      </div>
      <input
        aria-label={t("onboarding.rating.aria")}
        type="range"
        min={1}
        max={10}
        step={0.1}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(roundScore(Number(event.target.value)))}
        className="w-full accent-pink"
      />
      <p className="text-sm leading-relaxed text-body"><Copy k="onboarding.rating.copy" /></p>
    </div>
  );
}
