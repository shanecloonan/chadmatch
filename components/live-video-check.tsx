"use client";

import { useEffect, useRef, useState } from "react";
import { InitialRatingField } from "@/components/initial-rating";
import { prepareInlineVideo } from "@/components/live-video";
import { LiveVideoLockNotice } from "@/components/live-video-lock";
import { Button } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";
import type { CopyFn } from "@/lib/site-copy";
import { errorText } from "@/lib/format";
import {
  FaceModelError,
  getFaceDetector,
  loadFaceDetector,
  readVideoFrame,
  resetFaceDetector,
  sampleClipPresence,
} from "@/lib/face-detector";
import { verdictFromSamples, type FaceSample } from "@/lib/face-presence";
import {
  MAX_VIDEO_BYTES,
  MAX_VIDEO_SECONDS,
  contentTypeFromFile,
  pickRecorderMime,
  videoContentType,
  type VideoContentType,
} from "@/lib/live-video";

const IDEAL_CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: { ideal: "user" }, width: { ideal: 720 }, height: { ideal: 960 } },
};
const FACING_CAMERA: MediaStreamConstraints = { audio: false, video: { facingMode: "user" } };
const ANY_CAMERA: MediaStreamConstraints = { audio: false, video: true };

const STEPS = [
  { title: "scan.step1.title", detail: "scan.step1.detail" },
  { title: "scan.step2.title", detail: "scan.step2.detail" },
  { title: "scan.step3.title", detail: "scan.step3.detail" },
  { title: "scan.step4.title", detail: "scan.step4.detail" },
] as const;

const STEP_MS = 5000;
const TOTAL_MS = STEP_MS * STEPS.length;
const HARD_MS = 30000;
const SAMPLE_MS = 200;
const TRUSTED_SAMPLES = 16;
type FaceStatus = "checking" | "passed" | "rejected" | "unavailable";
type DetectorState = "loading" | "ready" | "error";

export type LiveCapture = {
  video: Blob;
  contentType: VideoContentType;
  poster: Blob | null;
  durationSec: number;
};

type Mode = "ready" | "recording" | "review" | "fallback";

type Review = LiveCapture & { url: string; face: FaceStatus };

export function LiveVideoCheck({
  onCancel,
  onSubmit,
  notice,
  busy = false,
  showInitial = false,
  initialScore = 6.5,
  onInitialScore,
}: {
  onCancel: () => void;
  onSubmit: (capture: LiveCapture) => void;
  notice?: string | null;
  busy?: boolean;
  showInitial?: boolean;
  initialScore?: number;
  onInitialScore?: (value: number) => void;
}) {
  const { t } = useCopyText();
  const videoRef = useRef<HTMLVideoElement>(null);
  const aliveRef = useRef(true);
  const startingRef = useRef(false);
  const stopLock = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const posterRef = useRef<Blob | null>(null);
  const posterStarted = useRef(false);
  const startedRef = useRef(0);
  const timerRef = useRef(0);
  const hardRef = useRef(0);
  const reviewUrlRef = useRef<string | null>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const samplesRef = useRef<FaceSample[]>([]);
  const lastSampleRef = useRef(0);
  const detectorStateRef = useRef<DetectorState>("loading");
  const faceBusyRef = useRef(false);
  const [mode, setMode] = useState<Mode>("ready");
  const [starting, setStarting] = useState(false);
  const [step, setStep] = useState(0);
  const [remaining, setRemaining] = useState(STEP_MS);
  const [progress, setProgress] = useState(0);
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [faceLive, setFaceLive] = useState(false);
  const [detectorState, setDetectorState] = useState<DetectorState>("loading");
  const [faceBusy, setFaceBusy] = useState(false);

  function setDetector(next: DetectorState) {
    detectorStateRef.current = next;
    setDetectorState(next);
  }

  const bindVideo = (node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node) prepareInlineVideo(node);
  };

  function clearReview() {
    if (reviewUrlRef.current) URL.revokeObjectURL(reviewUrlRef.current);
    reviewUrlRef.current = null;
    setReview(null);
  }

  const endRef = useRef<(asFallback?: boolean, message?: string) => void>(() => undefined);
  endRef.current = (asFallback = false, message?: string) => {
    if (stopLock.current) return;
    stopLock.current = true;
    window.clearInterval(timerRef.current);
    window.clearTimeout(hardRef.current);
    timerRef.current = 0;
    hardRef.current = 0;
    const recorder = recorderRef.current;
    const video = videoRef.current;
    const started = startedRef.current || performance.now();
    const durationSec = Math.min(MAX_VIDEO_SECONDS, Math.max(1, Math.round((performance.now() - started) / 1000)));

    const publish = async () => {
      if (video && video.videoWidth && !posterRef.current) {
        try {
          posterRef.current = await capturePoster(video);
        } catch {
          posterRef.current = null;
        }
      }
      const contentType = videoContentType(recorder?.mimeType || pickRecorderMime() || "") ?? "video/webm";
      const blob = new Blob(chunksRef.current, { type: contentType });
      stopStream(video);
      recorderRef.current = null;
      if (!aliveRef.current) return;
      if (asFallback) {
        setMode("fallback");
        if (message) setError(message);
        return;
      }
      if (blob.size < 1000) {
        setMode("ready");
        setError(message || t("scan.err.empty"));
        return;
      }
      if (reviewUrlRef.current) URL.revokeObjectURL(reviewUrlRef.current);
      const url = URL.createObjectURL(blob);
      reviewUrlRef.current = url;
      const face = trustedFaceStatus();
      setReview({ url, video: blob, contentType, poster: posterRef.current, durationSec, face: face === "pending" ? "checking" : face });
      setProgress(1);
      setMode("review");
      if (face === "pending") void settleClip(url);
    };

    if (recorder && recorder.state === "recording") {
      recorder.onstop = () => {
        void publish();
      };
      try {
        recorder.stop();
      } catch {
        void publish();
      }
      return;
    }
    void publish();
  };

  useEffect(() => {
    aliveRef.current = true;
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) setMode("fallback");
    let cancel = false;
    if (getFaceDetector()) setDetector("ready");
    else {
      setDetector("loading");
      void loadFaceDetector()
        .then(() => {
          if (!cancel) setDetector("ready");
        })
        .catch(() => {
          if (!cancel) setDetector("error");
        });
    }
    return () => {
      cancel = true;
      aliveRef.current = false;
      window.clearInterval(timerRef.current);
      window.clearTimeout(hardRef.current);
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        try {
          recorder.stop();
        } catch {
          // The recorder is already closed.
        }
      }
      stopStream(videoRef.current);
      if (reviewUrlRef.current) URL.revokeObjectURL(reviewUrlRef.current);
    };
  }, []);

  function start() {
    const video = videoRef.current;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMode("fallback");
      return;
    }
    if (!video) {
      setError(t("scan.err.view"));
      return;
    }
    if (startingRef.current) return;
    // Request the camera synchronously inside the tap. Face detection loads beside this and must not delay it.
    const first = navigator.mediaDevices.getUserMedia(IDEAL_CAMERA);
    if (!getFaceDetector() && detectorStateRef.current !== "loading") {
      setDetector("loading");
      void loadFaceDetector()
        .then(() => {
          if (aliveRef.current) setDetector("ready");
        })
        .catch(() => {
          if (aliveRef.current) setDetector("error");
        });
    }
    startingRef.current = true;
    setError(null);
    setStarting(true);
    setMode("ready");
    clearReview();
    stopStream(video);
    prepareInlineVideo(video);
    void openAndRecord(video, first);
  }

  async function openAndRecord(video: HTMLVideoElement, first: Promise<MediaStream>) {
    try {
      const stream = await streamFromGesture(first);
      if (!aliveRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      prepareInlineVideo(video);
      video.srcObject = stream;
      await video.play();
      if (!video.videoWidth) {
        await waitFor(video, "loadeddata", 2500).catch(() => undefined);
      }
      if (!aliveRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (!video.videoWidth) {
        stopStream(video);
        setError(t("scan.err.noVideo"));
        return;
      }
      beginRecorder(video, stream);
    } catch (cause) {
      stopStream(video);
      setMode("ready");
      setError(cameraErrorMessage(cause, t));
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }

  function beginRecorder(video: HTMLVideoElement, stream: MediaStream) {
    const mime = pickRecorderMime();
    let recorder: MediaRecorder;
    try {
      recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch {
      stopStream(video);
      setMode("fallback");
      setError(t("scan.err.cannotRecord"));
      return;
    }
    chunksRef.current = [];
    posterRef.current = null;
    posterStarted.current = false;
    samplesRef.current = [];
    lastSampleRef.current = -1000;
    setFaceLive(false);
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onerror = () => {
      endRef.current(true, t("scan.err.stopped"));
    };
    try {
      recorder.start();
    } catch {
      stopStream(video);
      setMode("fallback");
      setError(t("scan.err.cannotRecord"));
      return;
    }
    recorderRef.current = recorder;
    startedRef.current = performance.now();
    stopLock.current = false;
    setMode("recording");
    setStep(0);
    setRemaining(STEP_MS);
    setProgress(0);
    const tick = () => {
      const clock = readClock(startedRef.current);
      setStep(clock.step);
      setRemaining(clock.remainingMs);
      setProgress(clock.progress);
      if (clock.elapsed - lastSampleRef.current >= SAMPLE_MS) {
        lastSampleRef.current = clock.elapsed;
        sampleFace(clock.step);
      }
      if (!posterStarted.current && clock.elapsed >= 1800 && clock.step === 0 && video.videoWidth) {
        posterStarted.current = true;
        void capturePoster(video)
          .then((blob) => {
            posterRef.current = blob;
          })
          .catch(() => {
            posterStarted.current = false;
          });
      }
      if (clock.finished) endRef.current();
    };
    timerRef.current = window.setInterval(tick, 100);
    hardRef.current = window.setTimeout(() => endRef.current(), HARD_MS);
  }

  function rerecord() {
    if (busy || startingRef.current) return;
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      clearReview();
      setError(null);
      setMode("fallback");
      return;
    }
    start();
  }

  function back() {
    if (busy) return;
    window.clearInterval(timerRef.current);
    window.clearTimeout(hardRef.current);
    const recorder = recorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.onstop = null;
      try {
        recorder.stop();
      } catch {
        // Already stopped.
      }
    }
    recorderRef.current = null;
    stopLock.current = true;
    stopStream(videoRef.current);
    clearReview();
    onCancel();
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_VIDEO_BYTES) {
      setError(t("scan.err.tooBig"));
      return;
    }
    const contentType = contentTypeFromFile(file);
    if (!contentType) {
      setError(t("scan.err.type"));
      return;
    }
    setError(null);
    setStarting(true);
    try {
      const sampled = await sampleFile(file).catch(() => ({ poster: null as Blob | null, durationSec: 20 }));
      if (sampled.durationSec > MAX_VIDEO_SECONDS) {
        setError(t("scan.err.tooLong"));
        return;
      }
      if (reviewUrlRef.current) URL.revokeObjectURL(reviewUrlRef.current);
      const url = URL.createObjectURL(file);
      reviewUrlRef.current = url;
      samplesRef.current = [];
      setReview({
        url,
        video: file,
        contentType,
        poster: sampled.poster,
        durationSec: sampled.durationSec,
        face: "checking",
      });
      setMode("review");
      void settleClip(url);
    } finally {
      setStarting(false);
    }
  }

  function sampleFace(stepIndex: number) {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth) return;
    const rect = viewRef.current?.getBoundingClientRect();
    const read = readVideoFrame(video, rect?.width ?? 0, rect?.height ?? 0);
    if (read === "skip") return;
    const present = read === "present";
    samplesRef.current.push({ step: stepIndex, present });
    setFaceLive((current) => (current === present ? current : present));
  }

  function trustedFaceStatus(): FaceStatus | "pending" {
    const samples = samplesRef.current;
    const sawOpening = samples.some((sample) => sample.step === 0);
    if (samples.length >= TRUSTED_SAMPLES && sawOpening) {
      return verdictFromSamples(samples).accepted ? "passed" : "rejected";
    }
    if (detectorStateRef.current === "error" && samples.length === 0) return "unavailable";
    return "pending";
  }

  async function settleClip(url: string) {
    try {
      const samples = await sampleClipPresence(url, () => aliveRef.current && reviewUrlRef.current === url);
      if (!aliveRef.current || reviewUrlRef.current !== url) return;
      setDetector("ready");
      applyFace(url, verdictFromSamples(samples).accepted ? "passed" : "rejected");
    } catch (cause) {
      if (!aliveRef.current || reviewUrlRef.current !== url) return;
      const live = samplesRef.current;
      if (live.length >= TRUSTED_SAMPLES && live.some((sample) => sample.step === 0)) {
        applyFace(url, verdictFromSamples(live).accepted ? "passed" : "rejected");
        return;
      }
      if (cause instanceof FaceModelError && live.length === 0) {
        setDetector("error");
        applyFace(url, "unavailable");
        return;
      }
      applyFace(url, "rejected");
    }
  }

  function applyFace(url: string, face: FaceStatus) {
    setReview((current) => (current && current.url === url ? { ...current, face } : current));
  }

  async function retryFaceCheck() {
    if (faceBusyRef.current) return;
    faceBusyRef.current = true;
    setFaceBusy(true);
    resetFaceDetector();
    setDetector("loading");
    const url = reviewUrlRef.current;
    if (url) applyFace(url, "checking");
    try {
      await loadFaceDetector();
      if (!aliveRef.current) return;
      setDetector("ready");
      if (url && reviewUrlRef.current === url) {
        const samples = await sampleClipPresence(url, () => aliveRef.current && reviewUrlRef.current === url);
        if (aliveRef.current && reviewUrlRef.current === url) {
          applyFace(url, verdictFromSamples(samples).accepted ? "passed" : "rejected");
        }
      }
    } catch {
      if (!aliveRef.current) return;
      setDetector("error");
      if (url && reviewUrlRef.current === url) applyFace(url, "unavailable");
    } finally {
      faceBusyRef.current = false;
      if (aliveRef.current) setFaceBusy(false);
    }
  }

  const message = error ?? notice;
  const secondsLeft = Math.max(1, Math.ceil(remaining / 1000));
  const showCamera = mode !== "review";
  const canSubmit = review?.face === "passed" && !faceBusy;

  return (
    <div className={`flex h-full min-h-0 flex-col ${mode === "review" ? "overflow-y-auto" : "overflow-hidden"}`}>
      <div ref={viewRef} className="relative z-0 min-h-[240px] flex-1 overflow-hidden bg-ink">
        <div className="absolute inset-0" style={{ transform: "scaleX(-1)" }}>
          <video ref={bindVideo} playsInline muted autoPlay controls={false} disablePictureInPicture className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
        </div>
        {mode === "review" && review ? (
          <video key={review.url} ref={(node) => { if (node) prepareInlineVideo(node); }} src={review.url} muted loop playsInline autoPlay controls={false} disablePictureInPicture className="absolute inset-0 z-[1] h-full w-full object-cover" />
        ) : null}
        {showCamera ? (
          <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
            <div className="absolute left-1/2 top-[46%] h-[62%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-white/90 shadow-[0_0_0_2000px_rgba(28,25,27,0.35)]" />
          </div>
        ) : null}
        <div className="pointer-events-none absolute inset-x-0 top-4 z-[3] flex justify-center gap-2">
          {STEPS.map((item, index) => (
            <span key={item.title} className={`h-1.5 w-8 rounded-full ${index <= step && mode !== "fallback" ? "bg-pink" : "bg-white/40"}`} />
          ))}
        </div>
        {mode === "recording" ? (
          <div className="pointer-events-none absolute inset-x-0 top-12 z-[4] flex justify-center px-4">
            <span
              role="status"
              aria-live="polite"
              className={`rounded-full px-3 py-1.5 text-xs font-semibold shadow-md ring-1 ring-white/40 ${faceLive ? "bg-emerald-500 text-white" : "bg-amber-400 text-rose-950"}`}
            >
              {faceLive ? <Copy k="scan.face.yes" /> : <Copy k="scan.face.center" />}
            </span>
          </div>
        ) : null}
        {mode === "recording" ? (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[3]">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/30">
              <div className="h-full rounded-full bg-pink" style={{ width: `${Math.min(100, Math.round(progress * 100))}%` }} />
            </div>
          </div>
        ) : null}
      </div>
      <div
        className={`relative z-20 shrink-0 space-y-3 bg-white px-4 pt-4 ${mode === "review" ? "pb-28" : "pb-4"}`}
        style={mode === "review" ? { paddingBottom: "calc(7rem + env(safe-area-inset-bottom))" } : undefined}
      >
        {mode === "recording" ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted"><Copy k="scan.step" vars={{ step: step + 1 }} /></p>
            <div className="flex items-end justify-between gap-3">
              <h2 className="font-serif text-4xl leading-none"><Copy k={STEPS[step].title} /></h2>
              <p className="font-serif text-5xl leading-none text-pink">{secondsLeft}</p>
            </div>
            <p className="text-sm text-body"><Copy k={STEPS[step].detail} /></p>
          </>
        ) : mode === "review" ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted"><Copy k="scan.preview.kicker" /></p>
            <h2 className="font-serif text-4xl leading-none"><Copy k="scan.preview.title" /></h2>
            <p className="text-sm text-body"><Copy k="scan.preview.body" /></p>
          </>
        ) : mode === "fallback" ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted"><Copy k="scan.fallback.kicker" /></p>
            <h2 className="font-serif text-4xl leading-none"><Copy k="scan.fallback.title" /></h2>
            <p className="text-sm leading-relaxed text-body"><Copy k="scan.fallback.body" /></p>
          </>
        ) : (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted"><Copy k="scan.ready.kicker" /></p>
            <h2 className="font-serif text-4xl leading-none"><Copy k="scan.ready.title" /></h2>
            <p className="text-sm leading-relaxed text-body"><Copy k="scan.ready.body" /></p>
          </>
        )}
        {showInitial && mode !== "recording" && onInitialScore ? (
          <InitialRatingField value={initialScore} onChange={onInitialScore} disabled={busy} />
        ) : null}
        {mode === "review" && review?.face === "rejected" ? (
          <p id="face-check-note" className="text-sm font-medium text-rose-700" role="status"><Copy k="scan.face.rejected" /></p>
        ) : null}
        {mode === "review" && review?.face === "unavailable" ? (
          <p id="face-check-note" className="text-sm font-medium text-rose-700" role="status"><Copy k="scan.face.unavailable" /></p>
        ) : null}
        {mode === "review" && review?.face === "checking" ? (
          <p className="text-sm text-body" role="status"><Copy k="scan.face.checking" /></p>
        ) : null}
        {detectorState === "error" && mode !== "review" ? (
          <p className="text-sm text-rose-700" role="status"><Copy k="scan.face.loadError" /></p>
        ) : null}
        {message ? <p className="text-sm text-rose-700" role="status"><Shown text={message} /></p> : null}
        {mode === "fallback" && !review ? (
          <label className="block space-y-2 text-sm font-semibold">
            <Copy k="scan.fallback.file" />
            <input type="file" accept="video/mp4,video/webm,video/quicktime,video/*" capture="user" className="block w-full text-sm font-normal" onChange={(event) => void onFile(event)} />
          </label>
        ) : null}
        {detectorState === "error" && mode !== "review" ? (
          <Button type="button" variant="soft" className="w-full" disabled={faceBusy} onClick={() => void retryFaceCheck()}>
            {faceBusy ? <Copy k="scan.face.retrying" /> : <Copy k="scan.face.retry" />}
          </Button>
        ) : null}
        {mode === "review" ? (
          <div className="space-y-2">
            {review?.face === "unavailable" ? (
              <Button type="button" className="w-full" disabled={faceBusy || busy} onClick={() => void retryFaceCheck()}>
                {faceBusy ? <Copy k="scan.face.retrying" /> : <Copy k="scan.face.retry" />}
              </Button>
            ) : null}
            <LiveVideoLockNotice />
            <Button
              type="button"
              className="w-full"
              variant={canSubmit ? "primary" : "ghost"}
              disabled={busy || !canSubmit}
              aria-describedby={["live-video-lock-notice", review?.face === "rejected" || review?.face === "unavailable" ? "face-check-note" : null].filter(Boolean).join(" ")}
              onClick={() => {
                if (review && review.face === "passed") onSubmit(review);
              }}
            >
              {busy ? <Copy k="scan.uploading" /> : review?.face === "checking" ? <Copy k="scan.checkingFace" /> : <Copy k="scan.submit" />}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="ghost" onClick={back} disabled={busy}><Copy k="nav.back" /></Button>
              <Button type="button" variant={review?.face === "rejected" ? "primary" : "ghost"} onClick={rerecord} disabled={busy || starting}>
                {typeof MediaRecorder === "undefined" ? <Copy k="scan.chooseAgain" /> : <Copy k="scan.rerecordShort" />}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={back} disabled={busy}>{mode === "recording" ? <Copy k="nav.cancel" /> : <Copy k="nav.back" />}</Button>
            {mode === "ready" ? (
              <Button type="button" className="flex-1" disabled={starting || busy} onClick={start}>
                {starting ? <Copy k="scan.startingCamera" /> : error ? <Copy k="nav.tryAgain" /> : <Copy k="scan.start" />}
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

function readClock(started: number) {
  const elapsed = Math.max(0, performance.now() - started);
  const clamped = Math.min(elapsed, TOTAL_MS);
  const step = Math.min(STEPS.length - 1, Math.floor(Math.min(clamped, TOTAL_MS - 1) / STEP_MS));
  const into = clamped - step * STEP_MS;
  const remainingMs = elapsed >= TOTAL_MS ? 0 : Math.max(0, STEP_MS - into);
  return {
    elapsed,
    step,
    remainingMs,
    progress: Math.min(1, elapsed / TOTAL_MS),
    finished: elapsed >= TOTAL_MS || elapsed >= HARD_MS,
  };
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

function cameraErrorMessage(error: unknown, t: CopyFn) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") return t("scan.camera.blocked");
  if (name === "SecurityError") return t("scan.camera.security");
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return t("scan.camera.missing");
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") return t("scan.camera.busy");
  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") return t("scan.camera.constraints");
  if (error instanceof Error && error.message) return errorText(error, t);
  return t("scan.camera.generic");
}

function waitFor(target: HTMLVideoElement, event: "loadeddata" | "seeked", ms: number) {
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

function capturePoster(video: HTMLVideoElement) {
  const longest = Math.max(video.videoWidth, video.videoHeight);
  if (!longest) return Promise.reject(new Error("Could not capture the poster"));
  const scale = Math.min(1, 1080 / longest);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Could not capture the poster"));
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not capture the poster"))), "image/jpeg", 0.9);
  });
}

async function sampleFile(file: Blob) {
  const url = URL.createObjectURL(file);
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
    await waitFor(video, "loadeddata", 8000);
    const duration = Number.isFinite(video.duration) ? video.duration : 20;
    if (duration > 0.3) {
      video.currentTime = Math.min(1.2, duration * 0.15);
      await waitFor(video, "seeked", 4000);
    }
    const poster = await capturePoster(video).catch(() => null);
    return { poster, durationSec: Math.max(1, Math.round(Number.isFinite(duration) ? duration : 20)) };
  } finally {
    video.remove();
    URL.revokeObjectURL(url);
  }
}
