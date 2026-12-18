"use client";

import { useEffect, useRef, useState } from "react";
import { sampleSkinClarity, scoreLandmarks, type ScanMetrics } from "@/lib/scoring";
import { Button } from "@/components/ui";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const STEPS = [
  { title: "Look straight", detail: "Then blink once." },
  { title: "Turn slightly left", detail: "A small turn is enough." },
  { title: "Turn slightly right", detail: "Come back through center." },
  { title: "Hold still", detail: "Relaxed face. Neutral expression." },
] as const;

type Landmark = { x: number; y: number };
type DetectResult = {
  faceLandmarks?: Landmark[][];
  faceBlendshapes?: { categories?: { categoryName?: string; score?: number }[] }[];
};

export type ScanCapture = {
  score: number;
  percentile: number;
  metrics: ScanMetrics;
  blob: Blob;
};

export function FaceScanner({ onCancel, onCapture }: { onCancel: () => void; onCapture: (capture: ScanCapture) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hint, setHint] = useState("Tap start and center your face in the oval.");
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stepRef = useRef(0);
  const holdRef = useRef(0);
  const blinkRef = useRef(false);
  const blendsRef = useRef(true);
  const seenFaceRef = useRef(0);
  const doneRef = useRef(false);
  const onCaptureRef = useRef(onCapture);
  onCaptureRef.current = onCapture;

  useEffect(() => {
    return () => {
      const video = videoRef.current;
      const stream = video?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } },
      });
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      setRunning(true);
    } catch {
      setError("Camera permission is needed for a live scan. Chad Match never accepts an uploaded portrait.");
    }
  }

  useEffect(() => {
    if (!running) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    let frame = 0;
    let dead = false;
    let landmarker: { detectForVideo: (source: HTMLVideoElement, timestamp: number) => DetectResult; close?: () => void } | null = null;

    const paint = (landmarks: Landmark[] | null) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth * dpr;
      const height = canvas.clientHeight * dpr;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      if (!landmarks || !video.videoWidth) return;
      const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
      const dw = video.videoWidth * scale;
      const dh = video.videoHeight * scale;
      const ox = (width - dw) / 2;
      const oy = (height - dh) / 2;
      ctx.fillStyle = "rgba(255,45,120,0.85)";
      for (const point of landmarks) {
        ctx.beginPath();
        ctx.arc(ox + point.x * dw, oy + point.y * dh, 1.6 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      if (dead) return;
      frame = requestAnimationFrame(loop);
      if (!landmarker || video.readyState < 2 || doneRef.current) return;
      const result = landmarker.detectForVideo(video, performance.now());
      const landmarks = result.faceLandmarks?.[0];
      paint(landmarks ?? null);
      if (!landmarks || landmarks.length < 400) {
        holdRef.current = 0;
        setHint("Step into the light and fill the oval.");
        return;
      }
      if (!seenFaceRef.current) seenFaceRef.current = performance.now();
      const blends = Object.fromEntries((result.faceBlendshapes?.[0]?.categories ?? []).map((item) => [item.categoryName ?? "", item.score ?? 0]));
      if (performance.now() - seenFaceRef.current > 1800 && !result.faceBlendshapes?.[0]?.categories?.length) blendsRef.current = false;
      const smile = Math.max(blends.mouthSmileLeft ?? 0, blends.mouthSmileRight ?? 0);
      const jaw = blends.jawOpen ?? 0;
      const neutral = !blendsRef.current || (smile < 0.4 && jaw < 0.3);
      const blink = (blends.eyeBlinkLeft ?? 0) > 0.5 || (blends.eyeBlinkRight ?? 0) > 0.5;
      if (blink) blinkRef.current = true;
      const width = Math.abs(landmarks[454].x - landmarks[234].x);
      const mid = (landmarks[454].x + landmarks[234].x) / 2;
      const yaw = (landmarks[1].x - mid) / (width || 1);
      const centered = width > 0.18 && width < 0.75 && Math.abs(mid - 0.5) < 0.18;
      const current = stepRef.current;
      const satisfied =
        centered &&
        (current === 0 ? Math.abs(yaw) < 0.045 && (blinkRef.current || !blendsRef.current) :
          current === 1 ? yaw > 0.07 :
          current === 2 ? yaw < -0.07 :
          Math.abs(yaw) < 0.04 && neutral);
      if (!satisfied) {
        holdRef.current = 0;
        if (!centered) setHint("Center your face in the oval.");
        else if (current === 0 && !blinkRef.current) setHint("Look straight, then blink.");
        else if (current === 3 && !neutral) setHint("Relax your mouth and brow.");
        else setHint(STEPS[current].detail);
        return;
      }
      if (!holdRef.current) holdRef.current = performance.now();
      if (performance.now() - holdRef.current < 700) return;
      holdRef.current = 0;
      if (current < 3) {
        stepRef.current = current + 1;
        setStep(current + 1);
        setHint(STEPS[current + 1].detail);
        return;
      }
      doneRef.current = true;
      const aspect = video.videoWidth / video.videoHeight;
      const skin = sampleSkinClarity(video, landmarks);
      const scored = scoreLandmarks(landmarks, aspect, skin, {
        blink: blinkRef.current || !blendsRef.current,
        neutral_expression: neutral,
        turns: ["center", "left", "right"],
      });
      void captureFrame(video).then((blob) => {
        const stream = video.srcObject as MediaStream | null;
        stream?.getTracks().forEach((track) => track.stop());
        onCaptureRef.current({ ...scored, blob });
      });
    };

    void (async () => {
      const vision = await import("@mediapipe/tasks-vision");
      const files = await vision.FilesetResolver.forVisionTasks(WASM);
      const create = async (delegate: "GPU" | "CPU") =>
        vision.FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL, delegate },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: false,
        });
      try {
        landmarker = await create("GPU");
      } catch {
        landmarker = await create("CPU");
      }
      if (!dead) loop();
    })().catch(() => setError("The face model could not load. Check your connection and try again."));

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      landmarker?.close?.();
    };
  }, [running]);

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1 bg-ink">
        <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover [transform:scaleX(-1)]" />
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full [transform:scaleX(-1)]" />
        <div className="pointer-events-none absolute left-1/2 top-[46%] h-[62%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-white/90 shadow-[0_0_0_2000px_rgba(28,25,27,0.35)]" />
        <div className="absolute inset-x-0 top-4 flex justify-center gap-2">
          {STEPS.map((item, index) => (
            <span key={item.title} className={`h-1.5 w-8 rounded-full ${index <= step ? "bg-pink" : "bg-white/40"}`} />
          ))}
        </div>
      </div>
      <div className="space-y-3 bg-white px-4 py-4">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Step {Math.min(step + 1, 4)} of 4</p>
        <h2 className="font-serif text-4xl leading-none">{STEPS[step].title}</h2>
        <p className="text-sm text-body">{error ?? hint}</p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>Back</Button>
          {!running ? <Button type="button" className="flex-1" onClick={() => void start()}>Start live scan</Button> : null}
        </div>
      </div>
    </div>
  );
}

function captureFrame(video: HTMLVideoElement) {
  const scale = Math.min(1, 1080 / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Could not capture the frame"));
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not capture the frame"))), "image/jpeg", 0.9);
  });
}
