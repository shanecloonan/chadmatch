export function BellCurve({ score, caption }: { score?: number | null; caption?: string }) {
  const mean = 5;
  const sd = 1.55;
  const points: string[] = [];
  const samples: { x: number; y: number }[] = [];
  for (let i = 0; i <= 80; i += 1) {
    const value = (i / 80) * 10;
    const z = (value - mean) / sd;
    const y = Math.exp(-0.5 * z * z);
    samples.push({ x: 16 + (value / 10) * 528, y: 118 - y * 96 });
  }
  points.push(`M${samples[0].x.toFixed(1)} ${samples[0].y.toFixed(1)}`);
  for (const point of samples.slice(1)) points.push(`L${point.x.toFixed(1)} ${point.y.toFixed(1)}`);
  const marker = score == null ? null : samples[Math.max(0, Math.min(80, Math.round((score / 10) * 80)))];
  const area = `${points.join(" ")} L${samples[samples.length - 1].x} 118 L${samples[0].x} 118 Z`;

  return (
    <figure className="mt-2">
      <svg viewBox="0 0 560 150" role="img" aria-label={caption ?? "Normal distribution of face-scan scores from 0 to 10."} className="w-full">
        <path d={area} fill="#ff2d78" fillOpacity="0.12" />
        <path d={points.join(" ")} fill="none" stroke="#1c191b" strokeWidth="1.7" />
        <line x1="16" y1="118" x2="544" y2="118" stroke="#1c191b" strokeOpacity="0.2" />
        {marker ? (
          <>
            <line x1={marker.x} y1={marker.y} x2={marker.x} y2="118" stroke="#ff2d78" strokeWidth="1.4" />
            <circle cx={marker.x} cy={marker.y} r="5" fill="#ff2d78" stroke="#fff5f8" strokeWidth="2" />
          </>
        ) : null}
      </svg>
      <div className="flex justify-between text-[11px] font-medium text-muted">
        <span>0</span>
        <span>{score != null ? score.toFixed(1) : "Your score"}</span>
        <span>10</span>
      </div>
      {caption ? <figcaption className="mt-2 text-sm text-body">{caption}</figcaption> : null}
    </figure>
  );
}
