"use client";

import { useEffect, useRef } from "react";

const PINK: [number, number, number] = [1, 0.176, 0.47];

export type GlobeMarker = {
  location: [number, number];
  size: number;
  color?: [number, number, number];
};

function focusAngles(lat: number, lng: number) {
  return {
    phi: Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2),
    theta: (lat * Math.PI) / 180,
  };
}

export function GlobeView({
  markers,
  focus = null,
  canvasClassName = "aspect-square w-full cursor-grab rounded-full",
  ariaLabel,
}: {
  markers: GlobeMarker[];
  focus?: [number, number] | null;
  canvasClassName?: string;
  ariaLabel: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markersRef = useRef<GlobeMarker[]>(markers);
  const focusRef = useRef<[number, number] | null>(focus);
  markersRef.current = markers;
  focusRef.current = focus;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dead = false;
    let frame = 0;
    let globe: { update: (state: object) => void; destroy: () => void } | null = null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phi = 0;
    let theta = 0.25;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const resize = () => {
      const size = Math.max(canvas.offsetWidth, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixels = Math.round(size * dpr);
      canvas.width = pixels;
      canvas.height = pixels;
      globe?.update({ width: pixels, height: pixels, devicePixelRatio: dpr });
    };

    const onDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(event.pointerId);
    };
    const onUp = (event: PointerEvent) => {
      dragging = false;
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      phi += dx / 180;
      theta = Math.max(-1.05, Math.min(1.05, theta - dy / 240));
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointermove", onMove);
    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas);

    void import("cobe").then(({ default: createGlobe }) => {
      if (dead) return;
      resize();
      globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        width: canvas.width || 2,
        height: canvas.height || 2,
        phi: 0,
        theta: 0.25,
        dark: 0,
        diffuse: 1.25,
        mapSamples: 12000,
        mapBrightness: 10,
        baseColor: [1, 0.96, 0.97],
        markerColor: PINK,
        glowColor: [1, 0.72, 0.84],
        markers: markersRef.current,
      });
      const spin = () => {
        if (dead || !globe) return;
        const nextFocus = focusRef.current;
        if (!dragging && nextFocus) {
          const target = focusAngles(nextFocus[0], nextFocus[1]);
          if (reduced) {
            phi = target.phi;
            theta = target.theta;
          } else {
            const turn = Math.atan2(Math.sin(target.phi - phi), Math.cos(target.phi - phi));
            phi += turn * 0.12;
            theta += (target.theta - theta) * 0.12;
          }
        } else if (!dragging && !reduced && !nextFocus) {
          phi += 0.003;
        }
        globe.update({
          phi,
          theta,
          markers: markersRef.current.map((marker) => ({
            location: marker.location,
            size: marker.size,
            color: marker.color ?? PINK,
          })),
        });
        frame = requestAnimationFrame(spin);
      };
      spin();
    });

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      globe?.destroy();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className={canvasClassName} aria-label={ariaLabel} />;
}
