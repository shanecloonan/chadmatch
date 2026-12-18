"use client";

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
  return (
    <div className="rounded-2xl bg-blush p-3">
      <button
        type="button"
        className="btn btn-ghost w-full"
        onClick={() => {
          navigator.geolocation.getCurrentPosition(
            (position) => onFix(fuzzCoordinates(position.coords.latitude, position.coords.longitude)),
            () => onFix({ lat: Number.NaN, lng: Number.NaN }),
          );
        }}
      >
        Use My Location
      </button>
      <p className="mt-2 text-xs leading-relaxed text-body">{LOCATION_NOTE}</p>
    </div>
  );
}
