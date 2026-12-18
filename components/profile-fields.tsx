"use client";

import { useState } from "react";
import { fuzzCoordinates } from "@/lib/location";
import { Field } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";

export function StatureFields({
  feet,
  inches,
  weight,
  onFeet,
  onInches,
  onWeight,
}: {
  feet: number | null;
  inches: number | null;
  weight: string;
  onFeet: (value: number) => void;
  onInches: (value: number) => void;
  onWeight: (value: string) => void;
}) {
  const { t } = useCopyText();
  return (
    <div className="grid grid-cols-3 gap-2">
      <Field label={t("onboarding.feet")}>
        <select data-site-copy="" required value={feet ?? ""} onChange={(event) => onFeet(Number(event.target.value))}>
          <option value="" disabled>{t("onboarding.feetPlaceholder")}</option>
          {[4, 5, 6, 7].map((value) => <option key={value} value={value}>{t("onboarding.feetOption", { n: value })}</option>)}
        </select>
      </Field>
      <Field label={t("onboarding.inches")}>
        <select data-site-copy="" required value={inches ?? ""} onChange={(event) => onInches(Number(event.target.value))}>
          <option value="" disabled>{t("onboarding.inchesPlaceholder")}</option>
          {Array.from({ length: 12 }, (_, value) => <option key={value} value={value}>{t("onboarding.inchesOption", { n: value })}</option>)}
        </select>
      </Field>
      <Field label={t("onboarding.weight")}>
        <input required inputMode="numeric" value={weight} onChange={(event) => onWeight(event.target.value.replace(/[^\d]/g, "").slice(0, 3))} placeholder={t("onboarding.weightPlaceholder")} />
      </Field>
    </div>
  );
}

export function LocationButton({ onFix }: { onFix: (coords: { lat: number; lng: number }) => void }) {
  const { t } = useCopyText();
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function request() {
    setProblem(null);
    if (!navigator.geolocation) {
      setProblem(t("onboarding.location.none"));
      return;
    }
    setLocating(true);
    let settled = false;
    const finish = (coords: { lat: number; lng: number } | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      setLocating(false);
      if (!coords) {
        setProblem(t("onboarding.location.blocked"));
        return;
      }
      onFix(coords);
    };
    const timer = window.setTimeout(() => finish(null), 8000);
    navigator.geolocation.getCurrentPosition(
      (position) => finish(fuzzCoordinates(position.coords.latitude, position.coords.longitude)),
      () => finish(null),
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 60_000 },
    );
  }

  return (
    <div className="rounded-2xl bg-blush p-3">
      <button type="button" className="btn btn-ghost w-full" disabled={locating} onClick={request}>
        {locating ? <Copy k="onboarding.location.finding" /> : <Copy k="onboarding.location.use" />}
      </button>
      {problem ? <p className="mt-2 text-xs leading-relaxed text-rose-700"><Shown text={problem} /></p> : null}
      <p className="mt-2 text-xs leading-relaxed text-body"><Copy k="onboarding.location.note" /></p>
    </div>
  );
}
