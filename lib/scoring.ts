export type Pt = { x: number; y: number };

export const WEIGHTS = {
  canthal_tilt: 0.16,
  gonial_angle: 0.14,
  ipd_ratio: 0.11,
  fwhr: 0.14,
  midface_ratio: 0.13,
  symmetry: 0.12,
  jawline: 0.1,
  skin_clarity: 0.1,
} as const;

export const METRIC_META = [
  { key: "canthal_tilt", label: "Canthal tilt", hint: "Outer eye corner relative to the inner" },
  { key: "gonial_angle", label: "Gonial angle", hint: "Angle of the jaw at the gonion" },
  { key: "ipd_ratio", label: "IPD ratio", hint: "Eye spacing relative to face width" },
  { key: "fwhr", label: "fWHR", hint: "Facial width over upper-face height" },
  { key: "midface_ratio", label: "Midface ratio", hint: "Midface length relative to the eyes" },
  { key: "symmetry", label: "Bilateral symmetry", hint: "Left-right landmark balance" },
  { key: "jawline", label: "Jawline definition", hint: "Mandibular plane and jaw width" },
  { key: "skin_clarity", label: "Skin clarity", hint: "Cheek and forehead evenness, not skin color" },
] as const;

export type MetricKey = (typeof METRIC_META)[number]["key"];

export type SkinSample = { cv: number; evenness: number };

export type LivenessNotes = {
  blink: boolean;
  neutral_expression: boolean;
  turns: string[];
};

export type ScanMetrics = {
  canthal_tilt_deg: number;
  gonial_angle_deg: number;
  ipd_ratio: number;
  fwhr: number;
  midface_ratio: number;
  symmetry: number;
  jawline: number;
  mandibular_plane_deg: number;
  bigonial_ratio: number;
  skin_clarity: number | null;
  skin_luma_cv: number | null;
  skin_evenness: number | null;
  weights: Record<MetricKey, number>;
  subscores: Record<MetricKey, number>;
  composite_z: number;
  liveness: LivenessNotes;
};

const LM = {
  forehead: 10,
  glabella: 9,
  chin: 152,
  leftOuter: 33,
  leftInner: 133,
  rightInner: 362,
  rightOuter: 263,
  leftIris: 468,
  rightIris: 473,
  leftCheek: 234,
  rightCheek: 454,
  leftGonion: 172,
  rightGonion: 397,
  leftTemple: 127,
  rightTemple: 356,
  upperLip: 13,
  nose: 1,
  leftBrow: 105,
  rightBrow: 334,
} as const;

const PAIRS: [number, number][] = [
  [33, 263],
  [133, 362],
  [70, 300],
  [105, 334],
  [61, 291],
  [172, 397],
  [234, 454],
  [58, 288],
  [136, 365],
  [149, 378],
  [93, 323],
  [132, 361],
];

function hypot(a: Pt, b: Pt) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function angleAt(a: Pt, b: Pt, c: Pt) {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const mag = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (mag === 0) return 0;
  const cos = Math.min(1, Math.max(-1, (v1x * v2x + v1y * v2y) / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

function canthal(outer: Pt, inner: Pt) {
  return (Math.atan2(-(outer.y - inner.y), Math.abs(outer.x - inner.x)) * 180) / Math.PI;
}

function planeAngle(gonion: Pt, chin: Pt) {
  return (Math.atan2(Math.abs(chin.y - gonion.y), Math.abs(chin.x - gonion.x)) * 180) / Math.PI;
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

function roundTo(n: number, places: number) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

/** Positive when the measurement moves from the population mean toward the ideal. */
export function attractiveZ(value: number, mean: number, sd: number, ideal: number) {
  const peak = Math.abs(ideal - mean) / sd;
  const towardIdeal = (ideal - mean) * (value - mean) >= 0;
  if (!towardIdeal) return (ideal >= mean ? value - mean : mean - value) / sd;
  const past = (ideal >= mean && value > ideal) || (ideal < mean && value < ideal);
  if (past) return peak - (Math.abs(value - ideal) / sd) * 0.85;
  return Math.abs(value - mean) / sd;
}

export function normalCdf(z: number) {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * x);
  const erf = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

function toPoint(raw: { x: number; y: number }, aspect: number): Pt {
  return { x: raw.x, y: raw.y / Math.max(aspect, 0.2) };
}

export function scoreLandmarks(
  raw: { x: number; y: number }[],
  aspect: number,
  skin: SkinSample | null,
  liveness: LivenessNotes,
) {
  const fallback = raw[1] ?? raw[0] ?? { x: 0.5, y: 0.5 };
  const p = (i: number) => toPoint(raw[i] ?? fallback, aspect);
  const leftOuter = p(LM.leftOuter);
  const leftInner = p(LM.leftInner);
  const rightOuter = p(LM.rightOuter);
  const rightInner = p(LM.rightInner);
  const irisL = raw.length > LM.leftIris ? p(LM.leftIris) : { x: (leftOuter.x + leftInner.x) / 2, y: (leftOuter.y + leftInner.y) / 2 };
  const irisR = raw.length > LM.rightIris ? p(LM.rightIris) : { x: (rightOuter.x + rightInner.x) / 2, y: (rightOuter.y + rightInner.y) / 2 };
  const cheekL = p(LM.leftCheek);
  const cheekR = p(LM.rightCheek);
  const gonionL = p(LM.leftGonion);
  const gonionR = p(LM.rightGonion);
  const chin = p(LM.chin);
  const upperLip = p(LM.upperLip);
  const browY = (p(LM.leftBrow).y + p(LM.rightBrow).y) / 2;
  const forehead = p(LM.forehead);
  const midX = (forehead.x + p(LM.glabella).x + p(LM.nose).x + chin.x) / 4;

  const tilt = (canthal(leftOuter, leftInner) + canthal(rightOuter, rightInner)) / 2;
  const gonial = (angleAt(p(LM.leftTemple), gonionL, chin) + angleAt(p(LM.rightTemple), gonionR, chin)) / 2;
  const faceWidth = Math.max(hypot(cheekL, cheekR), 1e-6);
  const ipd = Math.max(hypot(irisL, irisR), 1e-6);
  const ipdRatio = ipd / faceWidth;
  const fwhr = faceWidth / Math.max(Math.abs(upperLip.y - browY), 1e-6);
  const midface = Math.abs(upperLip.y - (irisL.y + irisR.y) / 2) / ipd;
  const plane = (planeAngle(gonionL, chin) + planeAngle(gonionR, chin)) / 2;
  const bigonial = hypot(gonionL, gonionR) / faceWidth;
  const faceHeight = Math.max(Math.abs(chin.y - forehead.y), 1e-6);

  let symErr = 0;
  let symN = 0;
  for (const [l, r] of PAIRS) {
    if (!raw[l] || !raw[r]) continue;
    const lp = p(l);
    const rp = p(r);
    symErr += Math.abs(Math.abs(lp.x - midX) - Math.abs(rp.x - midX)) / faceWidth + Math.abs(lp.y - rp.y) / faceHeight;
    symN += 1;
  }
  const symmetry = clamp(1 - (symN ? symErr / symN : 0.2), 0, 1);
  const peak = (value: number, ideal: number, sigma: number) => Math.exp(-0.5 * ((value - ideal) / sigma) ** 2);
  const jawline = clamp(0.6 * peak(plane, 24, 7) + 0.4 * peak(bigonial, 0.8, 0.06), 0, 1);

  let skinClarity: number | null = null;
  if (skin && Number.isFinite(skin.cv)) {
    const clarity = clamp(1 - (skin.cv - 0.035) / 0.14, 0, 1);
    const even = clamp(skin.evenness, 0, 1);
    skinClarity = clamp(0.75 * clarity + 0.25 * even, 0, 1);
  }

  const z: Record<MetricKey, number> = {
    canthal_tilt: attractiveZ(tilt, 2.5, 3, 6.5),
    gonial_angle: attractiveZ(gonial, 128, 7, 122),
    ipd_ratio: attractiveZ(ipdRatio, 0.46, 0.03, 0.46),
    fwhr: attractiveZ(fwhr, 1.8, 0.12, 1.95),
    midface_ratio: attractiveZ(midface, 1.08, 0.08, 0.97),
    symmetry: attractiveZ(symmetry, 0.9, 0.04, 0.98),
    jawline: attractiveZ(jawline, 0.48, 0.14, 0.8),
    skin_clarity: skinClarity == null ? 0 : attractiveZ(skinClarity, 0.55, 0.12, 0.84),
  };

  const weights: Record<MetricKey, number> = { ...WEIGHTS };
  if (skinClarity == null) {
    weights.skin_clarity = 0;
    const sum = (Object.values(weights) as number[]).reduce((a, b) => a + b, 0) || 1;
    (Object.keys(weights) as MetricKey[]).forEach((key) => {
      weights[key] = weights[key] / sum;
    });
  }

  const composite = (Object.keys(weights) as MetricKey[]).reduce((sum, key) => sum + weights[key] * z[key], 0);
  const subscore = (key: MetricKey) => roundTo(clamp(5 + z[key] * 1.55, 0.5, 10), 1);
  const subscores = Object.fromEntries((Object.keys(z) as MetricKey[]).map((key) => [key, subscore(key)])) as Record<MetricKey, number>;

  return {
    score: roundTo(clamp(5 + composite * 1.55, 0.1, 10), 1),
    percentile: roundTo(clamp(normalCdf(composite) * 100, 0, 99.9), 2),
    metrics: {
      canthal_tilt_deg: roundTo(tilt, 2),
      gonial_angle_deg: roundTo(gonial, 2),
      ipd_ratio: roundTo(ipdRatio, 3),
      fwhr: roundTo(fwhr, 3),
      midface_ratio: roundTo(midface, 3),
      symmetry: roundTo(symmetry, 3),
      jawline: roundTo(jawline, 3),
      mandibular_plane_deg: roundTo(plane, 2),
      bigonial_ratio: roundTo(bigonial, 3),
      skin_clarity: skinClarity == null ? null : roundTo(skinClarity, 3),
      skin_luma_cv: skin ? roundTo(skin.cv, 3) : null,
      skin_evenness: skin ? roundTo(skin.evenness, 3) : null,
      weights,
      subscores,
      composite_z: roundTo(composite, 3),
      liveness,
    } satisfies ScanMetrics,
  };
}

/** Matches cm_private.effective_score: ramps to 60% People's Rating / 40% Face Scan at 10 votes. */
export function effectiveScore(scan: number | null, peoples: number | null, votes: number | null) {
  const base = scan ?? 0;
  if (peoples == null || !votes || votes <= 0) return roundTo(base, 2);
  const peopleW = (Math.min(votes, 10) / 10) * 0.6;
  return roundTo(base * (1 - peopleW) + Number(peoples) * peopleW, 2);
}

export function sampleSkinClarity(video: HTMLVideoElement, landmarks: { x: number; y: number }[]): SkinSample | null {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  const disk = (index: number, radius: number) => {
    const lm = landmarks[index];
    if (!lm) return [] as number[];
    const cx = lm.x * w;
    const cy = lm.y * h;
    const values: number[] = [];
    for (let dy = -radius; dy <= radius; dy += 2) {
      for (let dx = -radius; dx <= radius; dx += 2) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const x = Math.round(cx + dx);
        const y = Math.round(cy + dy);
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const i = (y * w + x) * 4;
        values.push(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
      }
    }
    return values;
  };

  const mean = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;
  const left = disk(117, 12);
  const right = disk(346, 12);
  const all = [...left, ...right, ...disk(10, 14)];
  if (all.length < 24 || left.length < 8 || right.length < 8) return null;
  const m = mean(all);
  if (m < 8) return null;
  const variance = all.reduce((s, v) => s + (v - m) ** 2, 0) / all.length;
  const lm = mean(left);
  const rm = mean(right);
  const imbalance = Math.abs(lm - rm) / Math.max((lm + rm) / 2, 1);
  return { cv: Math.sqrt(variance) / m, evenness: clamp(1 - imbalance / 0.18, 0, 1) };
}
