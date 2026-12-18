/** On-device check that one face is clearly in the oval. People's Rating stays the only score. */

export const MIN_FACE_SCORE = 0.5;
/** Smallest face that still counts, relative to the viewfinder. Rejects distant posters. */
export const MIN_FACE_WIDTH = 0.16;
export const MIN_FACE_HEIGHT = 0.16;
/** Mean luma (0–255). Pitch-black and covered lenses sit under this. */
export const MIN_BRIGHTNESS = 20;
export const MIN_PRESENT_RATIO = 0.6;
export const MIN_STEPS_WITH_FACE = 3;
/** Matches the on-screen oval: 72% wide, 62% tall, centered at 50% / 46%. */
export const OVAL = { cx: 0.5, cy: 0.46, rx: 0.36, ry: 0.31 };
/** Allow a slight turn to stay inside the oval without letting a corner face pass. */
export const OVAL_LIMIT = 1.15;

export type FaceBox = {
  originX: number;
  originY: number;
  width: number;
  height: number;
  score: number;
};

export type FaceSample = {
  step: number;
  present: boolean;
};

export type FaceVerdict = {
  accepted: boolean;
  ratio: number;
  sampled: number;
  presentCount: number;
  stepsWithFace: number;
  sawStep1: boolean;
};

export function faceFrameAccepted(
  boxes: FaceBox[],
  sourceWidth: number,
  sourceHeight: number,
  viewWidth: number,
  viewHeight: number,
  brightness: number | null,
): boolean {
  if (brightness == null || !(brightness >= MIN_BRIGHTNESS)) return false;
  return qualifyingFaces(boxes, sourceWidth, sourceHeight, viewWidth, viewHeight) === 1;
}

export function qualifyingFaces(
  boxes: FaceBox[],
  sourceWidth: number,
  sourceHeight: number,
  viewWidth: number,
  viewHeight: number,
): number {
  if (!(sourceWidth > 0) || !(sourceHeight > 0)) return 0;
  const viewW = viewWidth > 0 ? viewWidth : sourceWidth;
  const viewH = viewHeight > 0 ? viewHeight : sourceHeight;
  const scale = Math.max(viewW / sourceWidth, viewH / sourceHeight);
  const offsetX = (viewW - sourceWidth * scale) / 2;
  const offsetY = (viewH - sourceHeight * scale) / 2;
  let count = 0;
  for (const box of boxes) {
    if (!(box.score >= MIN_FACE_SCORE)) continue;
    if (!(box.width > 0) || !(box.height > 0)) continue;
    const width = box.width * scale;
    const height = box.height * scale;
    if (width < viewW * MIN_FACE_WIDTH || height < viewH * MIN_FACE_HEIGHT) continue;
    const centerX = box.originX * scale + offsetX + width / 2;
    const centerY = box.originY * scale + offsetY + height / 2;
    const dx = (centerX - viewW * OVAL.cx) / (viewW * OVAL.rx);
    const dy = (centerY - viewH * OVAL.cy) / (viewH * OVAL.ry);
    if (dx * dx + dy * dy > OVAL_LIMIT) continue;
    count += 1;
  }
  return count;
}

export function verdictFromSamples(samples: FaceSample[]): FaceVerdict {
  const sampled = samples.length;
  let presentCount = 0;
  const steps = new Set<number>();
  let sawStep1 = false;
  for (const sample of samples) {
    if (!sample.present) continue;
    presentCount += 1;
    if (sample.step === 0) sawStep1 = true;
    if (sample.step >= 0 && sample.step <= 3) steps.add(sample.step);
  }
  const ratio = sampled === 0 ? 0 : presentCount / sampled;
  const stepsWithFace = steps.size;
  const accepted =
    sampled > 0 && ratio >= MIN_PRESENT_RATIO && sawStep1 && stepsWithFace >= MIN_STEPS_WITH_FACE;
  return { accepted, ratio, sampled, presentCount, stepsWithFace, sawStep1 };
}
