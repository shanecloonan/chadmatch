"use client";

import { useEffect, useRef, useState } from "react";
import { sampleSkinClarity, scoreLandmarks, type ScanMetrics } from "@/lib/scoring";
import { Button } from "@/components/ui";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const IDEAL_CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: { ideal: "user" }, width: { ideal: 720 }, height: { ideal: 960 } },
};
const FACING_CAMERA: MediaStreamConstraints = { audio: false, video: { facingMode: "user" } };
const ANY_CAMERA: MediaStreamConstraints = { audio: false, video: true };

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
type Landmarker = {
  detectForVideo: (source: HTMLVideoElement, timestamp: number) => DetectResult;
  close: () => void;
};

export type ScanCapture = {
  score: number;
  percentile: number;
  metrics: ScanMetrics;
  blob: Blob;
};

export function FaceScanner({
  onCancel,
  onCapture,
  notice,
}: {
  onCancel: () => void;
  onCapture: (capture: ScanCapture) => void;
  notice?: string | null;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const aliveRef = useRef(true);
  const [hint, setHint] = useState("Tap start and center your face in the oval.");
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [detectorStatus, setDetectorStatus] = useState<string | null>(null);
  const [detectorFailed, setDetectorFailed] = useState(false);
  const [detectorAttempt, setDetectorAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const stepRef = useRef(0);
  const holdRef = useRef(0);
  const blinkRef = useRef(false);
  const blendsRef = useRef(true);
  const seenFaceRef = useRef(0);
  const doneRef = useRef(false);
  const onCaptureRef = useRef(onCapture);
  onCaptureRef.current = onCapture;

  const bindVideo = (node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node) prepareVideoElement(node);
  };

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      stopStream(videoRef.current);
    };
  }, []);

  function start() {
    const video = videoRef.current;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser cannot open the camera. Use Safari and allow camera access for chadmatch.com.");
      return;
    }
    if (!video) {
      setError("The camera view is not ready. Tap Try again.");
      return;
    }
    // Created in the tap, before setState or any await, so iOS Safari keeps the user gesture.
    const first = navigator.mediaDevices.getUserMedia(IDEAL_CAMERA);
    setError(null);
    setDetectorFailed(false);
    setDetectorStatus(null);
    setStarting(true);
    stopStream(video);
    prepareVideoElement(video);
    void openStream(video, first);
  }

  async function openStream(video: HTMLVideoElement, first: Promise<MediaStream>) {
    try {
      const stream = await streamFromGesture(first);
      if (!aliveRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      prepareVideoElement(video);
      video.srcObject = stream;
      if (video.readyState < 1) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          video.addEventListener("loadedmetadata", done, { once: true });
          window.setTimeout(done, 1200);
        });
      }
      if (!aliveRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      await video.play();
      setRunning(true);
      setDetectorStatus("Loading face detector…");
      window.setTimeout(() => {
        if (!aliveRef.current || video.videoWidth > 0) return;
        stopStream(video);
        setRunning(false);
        setDetectorStatus(null);
        setError("Safari opened the camera but sent no video. Tap Try again.");
      }, 2500);
    } catch (cause) {
      stopStream(video);
      setRunning(false);
      setDetectorStatus(null);
      setError(cameraErrorMessage(cause));
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => {
    if (!running) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    let frame = 0;
    let dead = false;
    let landmarker: Landmarker | null = null;
    let delegate: "GPU" | "CPU" = "GPU";
    let switching = false;
    let detectFailures = 0;

    const filesetPromise = (async () => {
      const vision = await withTimeout(
        import("@mediapipe/tasks-vision"),
        15000,
        "The face detector could not download. Check your connection and tap Retry.",
      );
      return withTimeout(
        vision.FilesetResolver.forVisionTasks(WASM),
        15000,
        "The face detector could not download. Check your connection and tap Retry.",
      );
    })();

    const loop = () => {
      if (dead) return;
      frame = requestAnimationFrame(loop);
      if (!landmarker || video.readyState < 2 || doneRef.current) return;
      let result: DetectResult;
      try {
        result = landmarker.detectForVideo(video, performance.now());
        detectFailures = 0;
      } catch {
        detectFailures += 1;
        if (delegate === "GPU" && !switching) {
          switching = true;
          delegate = "CPU";
          const failed = landmarker;
          landmarker = null;
          setDetectorStatus("Switching face detector to CPU…");
          void createLandmarker(filesetPromise, "CPU", 20000)
            .then((next) => {
              failed.close();
              if (dead) {
                next.close();
                return;
              }
              landmarker = next;
              setDetectorStatus(null);
              setDetectorFailed(false);
            })
            .catch(() => {
              if (dead) return;
              setDetectorStatus(null);
              setDetectorFailed(true);
              setError("The face detector failed on this phone. Tap Retry. The camera stays on.");
            });
        } else if (delegate === "CPU" && detectFailures === 20) {
          setDetectorFailed(true);
          setError("The face detector stalled. Tap Retry. The camera stays on.");
          try {
            landmarker.close();
          } catch {
            // The detector is already unusable.
          }
          landmarker = null;
        }
        return;
      }
      const landmarks = result.faceLandmarks?.[0];
      paintLandmarks(video, canvas, landmarks ?? null);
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
        stopStream(video);
        onCaptureRef.current({ ...scored, blob });
      }).catch(() => {
        doneRef.current = false;
        setError("Could not capture that frame. Hold still and it will try again.");
      });
    };

    void (async () => {
      setDetectorStatus("Loading face detector…");
      setDetectorFailed(false);
      setError(null);
      try {
        landmarker = await createLandmarker(filesetPromise, "GPU", 8000);
      } catch {
        if (dead) return;
        delegate = "CPU";
        setDetectorStatus("Switching face detector to CPU…");
        landmarker = await createLandmarker(filesetPromise, "CPU", 20000);
      }
      if (dead) {
        landmarker.close();
        return;
      }
      setDetectorStatus(null);
      loop();
    })().catch((cause) => {
      if (dead) return;
      setDetectorStatus(null);
      setDetectorFailed(true);
      setError(cause instanceof Error && cause.message ? cause.message : "The face detector could not load. Tap Retry.");
    });

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      landmarker?.close();
    };
  }, [running, detectorAttempt]);

  const message = error ?? notice ?? detectorStatus ?? hint;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative z-0 min-h-[240px] flex-1 bg-ink">
        <div className="absolute inset-0" style={{ transform: "scaleX(-1)" }}>
          <video ref={bindVideo} playsInline muted autoPlay controls={false} disablePictureInPicture className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
        </div>
        <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
          <div className="absolute left-1/2 top-[46%] h-[62%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-white/90 shadow-[0_0_0_2000px_rgba(28,25,27,0.35)]" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-4 z-[3] flex justify-center gap-2">
          {STEPS.map((item, index) => (
            <span key={item.title} className={`h-1.5 w-8 rounded-full ${index <= step ? "bg-pink" : "bg-white/40"}`} />
          ))}
        </div>
        {detectorStatus ? (
          <p className="pointer-events-none absolute inset-x-4 top-10 z-[3] rounded-full bg-white px-3 py-2 text-center text-xs font-semibold text-ink shadow-sm">
            {detectorStatus}
          </p>
        ) : null}
      </div>
      <div className="relative z-20 shrink-0 space-y-3 bg-white px-4 py-4">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Step {Math.min(step + 1, 4)} of 4</p>
        <h2 className="font-serif text-4xl leading-none">{STEPS[step].title}</h2>
        <p className={`text-sm ${error || notice ? "text-rose-700" : "text-body"}`} role="status">{message}</p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>Back</Button>
          {!running ? (
            <Button type="button" className="flex-1" disabled={starting} onClick={start}>
              {starting ? "Starting camera…" : error ? "Try again" : "Start live scan"}
            </Button>
          ) : detectorFailed ? (
            <Button type="button" className="flex-1" onClick={() => setDetectorAttempt((value) => value + 1)}>
              Retry face detector
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function prepareVideoElement(video: HTMLVideoElement) {
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.setAttribute("muted", "");
  video.setAttribute("autoplay", "");
  video.setAttribute("playsinline", "true");
  video.setAttribute("webkit-playsinline", "true");
}

function stopStream(video: HTMLVideoElement | null) {
  const stream = video?.srcObject as MediaStream | null;
  stream?.getTracks().forEach((track) => track.stop());
  if (video) video.srcObject = null;
}

function isConstraintFailure(error: unknown) {
  if (!(error instanceof DOMException)) return false;
  return error.name === "OverconstrainedError" || error.name === "ConstraintNotSatisfiedError" || error.name === "NotFoundError";
}

async function streamFromGesture(first: Promise<MediaStream>) {
  try {
    return await first;
  } catch (error) {
    if (!isConstraintFailure(error)) throw error;
  }
  try {
    return await navigator.mediaDevices.getUserMedia(FACING_CAMERA);
  } catch (error) {
    if (!isConstraintFailure(error)) throw error;
  }
  return navigator.mediaDevices.getUserMedia(ANY_CAMERA);
}

function cameraErrorMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera access was blocked. In Safari, allow the camera for chadmatch.com, then tap Try again.";
  }
  if (name === "SecurityError") {
    return "Safari blocked the camera. Open https://chadmatch.com in Safari and allow camera access.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was found on this device.";
  }
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return "The camera is busy in another app. Close it, then tap Try again.";
  }
  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
    return "This camera rejected the scan settings. Tap Try again.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "The camera could not start. Tap Try again.";
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (cause) => {
        window.clearTimeout(timer);
        reject(cause);
      },
    );
  });
}

async function createLandmarker(filesPromise: Promise<unknown>, delegate: "GPU" | "CPU", ms: number) {
  const vision = await import("@mediapipe/tasks-vision");
  const files = await filesPromise;
  const pending = vision.FaceLandmarker.createFromOptions(files as never, {
    baseOptions: { modelAssetPath: MODEL, delegate },
    runningMode: "VIDEO",
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: false,
  }).then((marker) => marker as Landmarker);
  try {
    return await withTimeout(pending, ms, "The face detector took too long. Tap Retry.");
  } catch (error) {
    pending.then((marker) => marker.close()).catch(() => undefined);
    throw error;
  }
}

function paintLandmarks(video: HTMLVideoElement, canvas: HTMLCanvasElement, landmarks: Landmark[] | null) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.clearRect(0, 0, width, height);
  if (!landmarks || !video.videoWidth || !video.videoHeight) return;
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
