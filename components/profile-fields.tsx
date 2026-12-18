"use client";

import { useState } from "react";
import { LOCATION_NOTE, fuzzCoordinates } from "@/lib/location";
import { Field } from "@/components/ui";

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
  return (
    <div className="grid grid-cols-3 gap-2">
      <Field label="Feet">
        <select required value={feet ?? ""} onChange={(event) => onFeet(Number(event.target.value))}>
          <option value="" disabled>ft</option>
          {[4, 5, 6, 7].map((value) => <option key={value} value={value}>{value} ft</option>)}
        </select>
      </Field>
      <Field label="Inches">
        <select required value={inches ?? ""} onChange={(event) => onInches(Number(event.target.value))}>
          <option value="" disabled>in</option>
          {Array.from({ length: 12 }, (_, value) => <option key={value} value={value}>{value} in</option>)}
        </select>
      </Field>
      <Field label="Weight">
        <input required inputMode="numeric" value={weight} onChange={(event) => onWeight(event.target.value.replace(/[^\d]/g, "").slice(0, 3))} placeholder="lbs" />
      </Field>
    </div>
  );
}

export function LocationButton({ onFix }: { onFix: (coords: { lat: number; lng: number }) => void }) {
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function request() {
    setProblem(null);
    if (!navigator.geolocation) {
      setProblem("This browser has no location service. City and region are enough to continue.");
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
        setProblem("Location timed out or was blocked. You can continue with city and region.");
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
        {locating ? "Finding location…" : "Use My Location"}
      </button>
      {problem ? <p className="mt-2 text-xs leading-relaxed text-rose-700">{problem}</p> : null}
      <p className="mt-2 text-xs leading-relaxed text-body">{LOCATION_NOTE}</p>
    </div>
  );
}
