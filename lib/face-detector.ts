"use client";

import { prepareInlineVideo } from "@/components/live-video";
import {
  faceFrameAccepted,
  type FaceBox,
  type FaceSample,
} from "@/lib/face-presence";
import type { FaceDetector } from "@mediapipe/tasks-vision";

/** Keep this aligned with the installed `@mediapipe/tasks-vision` version. */
const VISION_VERSION = "0.10.32";
const WASM_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/wasm`;
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

export class FaceModelError extends Error {
  constructor(message = "Face check couldn't load") {
    super(message);
    this.name = "FaceModelError";
  }
}

type FrameRead = "present" | "missing" | "skip";

let generation = 0;
let detector: FaceDetector | null = null;
let loading: Promise<FaceDetector> | null = null;
let preferCpu = false;
let gpuActive = false;
let stamp = 0;
let brightnessCanvas: HTMLCanvasElement | null = null;
let detectCanvas: HTMLCanvasElement | null = null;

export function getFaceDetector() {
  return detector;
}

export function preloadFaceDetector() {
  void loadFaceDetector().catch(() => undefined);
}

export function resetFaceDetector() {
  generation += 1;
  preferCpu = false;
  gpuActive = false;
  try {
    detector?.close();
  } catch {
    // The runtime was already released.
  }
  detector = null;
  loading = null;
}

export function loadFaceDetector(): Promise<FaceDetector> {
  if (detector) return Promise.resolve(detector);
  if (!loading) {
    const gen = generation;
    loading = createDetector(gen).catch((error: unknown) => {
      if (generation === gen) loading = null;
      throw error instanceof FaceModelError ? error : new FaceModelError(errorText(error));
    });
  }
  return loading;
}

export function readVideoFrame(video: HTMLVideoElement, viewWidth: number, viewHeight: number): FrameRead {
  const active = detector;
  if (!active || !video.videoWidth || !video.videoHeight) return "skip";
  const brightness = frameBrightness(video);
  try {
    const boxes = boxesFrom(active.detectForVideo(video, nextStamp()));
    return faceFrameAccepted(boxes, video.videoWidth, video.videoHeight, viewWidth, viewHeight, brightness)
      ? "present"
      : "missing";
  } catch {
    if (gpuActive) {
      fallbackToCpu();
      return "skip";
    }
    try {
      const canvas = frameCanvas(video);
      if (!canvas) return "missing";
      const boxes = boxesFrom(active.detectForVideo(canvas, nextStamp()));
      return faceFrameAccepted(boxes, canvas.width, canvas.height, viewWidth, viewHeight, brightness) ? "present" : "missing";
    } catch {
      return "missing";
    }
  }
}

export async function sampleClipPresence(url: string, alive: () => boolean): Promise<FaceSample[]> {
  await loadFaceDetector();
  if (!detector) throw new FaceModelError();
  const video = document.createElement("video");
  prepareInlineVideo(video);
  video.preload = "auto";
  video.src = url;
  video.style.position = "fixed";
  video.style.left = "-9999px";
  video.style.width = "8px";
  video.style.height = "8px";
  document.body.appendChild(video);
  try {
    await waitForMedia(video, "loadeddata", 8000);
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    if (!alive() || duration < 0.2 || !video.videoWidth) return [];
    const samples: FaceSample[] = [];
    const target = Math.min(120, Math.max(12, Math.round(duration * 4.5)));
    const start = Math.min(0.12, duration / 2);
    const end = Math.max(start, duration - 0.08);
    const span = Math.max(0.001, end - start);
    for (let index = 0; index < target; index += 1) {
      if (!alive()) return samples;
      const time = start + (span * index) / Math.max(1, target - 1);
      if (Math.abs(video.currentTime - time) > 0.03) {
        video.currentTime = time;
        await waitForMedia(video, "seeked", 4000);
      }
      if (Math.abs(video.currentTime - time) > 0.45) continue;
      await nextPaint();
      const step = Math.min(3, Math.floor((video.currentTime / duration) * 4));
      const read = readVideoFrame(video, video.videoWidth, video.videoHeight);
      if (read === "skip") continue;
      samples.push({ step, present: read === "present" });
    }
    return samples;
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
  }
}

function fallbackToCpu() {
  if (preferCpu) return;
  preferCpu = true;
  gpuActive = false;
  generation += 1;
  try {
    detector?.close();
  } catch {
    // The GPU runtime was already released.
  }
  detector = null;
  loading = null;
  void loadFaceDetector().catch(() => undefined);
}

async function createDetector(gen: number) {
  const { FaceDetector, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const fileset = await withTimeout(FilesetResolver.forVisionTasks(WASM_BASE), 15000, "Face check timed out");
  if (gen !== generation) throw new FaceModelError("Face check was reset");
  if (!preferCpu) {
    const gpuPromise = FaceDetector.createFromOptions(fileset, detectorOptions("GPU"));
    try {
      const created = await withTimeout(gpuPromise, 8000, "GPU face check timed out");
      if (gen !== generation) {
        closeQuiet(created);
        throw new FaceModelError("Face check was reset");
      }
      gpuActive = true;
      detector = created;
      return created;
    } catch (error) {
      preferCpu = true;
      gpuActive = false;
      void gpuPromise.then((late) => closeQuiet(late)).catch(() => undefined);
      if (gen !== generation) throw error instanceof FaceModelError ? error : new FaceModelError(errorText(error));
    }
  }
  const created = await withTimeout(
    FaceDetector.createFromOptions(fileset, detectorOptions("CPU")),
    15000,
    "Face check timed out",
  );
  if (gen !== generation) {
    closeQuiet(created);
    throw new FaceModelError("Face check was reset");
  }
  gpuActive = false;
  detector = created;
  return created;
}

function detectorOptions(delegate: "GPU" | "CPU") {
  return {
    baseOptions: {
      modelAssetPath: MODEL_URL,
      delegate,
    },
    runningMode: "VIDEO" as const,
    minDetectionConfidence: 0.5,
    canvas: delegate === "GPU" ? gpuCanvas() : undefined,
  };
}

function gpuCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  return canvas;
}

function boxesFrom(result: {
  detections: { categories: { score: number }[]; boundingBox?: { originX: number; originY: number; width: number; height: number } }[];
}): FaceBox[] {
  const boxes: FaceBox[] = [];
  for (const detection of result.detections) {
    const box = detection.boundingBox;
    if (!box) continue;
    boxes.push({
      originX: box.originX,
      originY: box.originY,
      width: box.width,
      height: box.height,
      score: detection.categories[0]?.score ?? 0,
    });
  }
  return boxes;
}

function frameBrightness(video: HTMLVideoElement) {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return null;
  const canvas = brightnessCanvas ?? document.createElement("canvas");
  brightnessCanvas = canvas;
  const targetWidth = 48;
  const targetHeight = Math.max(1, Math.round((height / width) * targetWidth));
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  try {
    context.drawImage(video, 0, 0, targetWidth, targetHeight);
    const data = context.getImageData(0, 0, targetWidth, targetHeight).data;
    let sum = 0;
    const pixels = targetWidth * targetHeight;
    for (let index = 0; index < data.length; index += 4) {
      sum += data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
    }
    return sum / pixels;
  } catch {
    return null;
  }
}

function frameCanvas(video: HTMLVideoElement) {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return null;
  const canvas = detectCanvas ?? document.createElement("canvas");
  detectCanvas = canvas;
  const scale = Math.min(1, 480 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function nextStamp() {
  const now = Math.round(performance.now());
  stamp = now <= stamp ? stamp + 1 : now;
  return stamp;
}

function closeQuiet(instance: FaceDetector) {
  try {
    instance.close();
  } catch {
    // Already closed.
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new FaceModelError(message)), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function waitForMedia(target: HTMLVideoElement, event: "loadeddata" | "seeked", ms: number) {
  return new Promise<void>((resolve, reject) => {
    if (event === "loadeddata" && target.readyState >= 2) {
      resolve();
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("The clip took too long to load."));
    }, ms);
    const done = () => {
      cleanup();
      resolve();
    };
    const fail = () => {
      cleanup();
      reject(new Error("Could not read that clip."));
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      target.removeEventListener(event, done);
      target.removeEventListener("error", fail);
    };
    target.addEventListener(event, done);
    target.addEventListener("error", fail);
  });
}

function nextPaint() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function errorText(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "Face check couldn't load";
}
