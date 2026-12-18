"use client";

export const INITIAL_RATING_COPY =
  "Set your starting rating out of 10. It counts as 1 normal vote — weighted no more than anyone else's — and adjusts over time as other members vote.";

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
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        <p className="text-sm font-semibold">Initial Rating /10</p>
        <p className="font-serif text-4xl leading-none">{value.toFixed(1)}</p>
      </div>
      <input
        aria-label="Initial Rating"
        type="range"
        min={1}
        max={10}
        step={0.1}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(roundScore(Number(event.target.value)))}
        className="w-full accent-pink"
      />
      <p className="text-sm leading-relaxed text-body">{INITIAL_RATING_COPY}</p>
    </div>
  );
}
