"use client";

import { useEffect, useRef } from "react";
import type { GlobePin } from "@/lib/types";
import { formatPlace } from "@/lib/format";
import { Copy } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";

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
  pins = [],
  markers,
  focus = null,
  showPinList = true,
  canvasClassName = "aspect-square w-full cursor-grab rounded-full",
  ariaLabel,
}: {
  pins?: GlobePin[];
  markers?: GlobeMarker[];
  focus?: [number, number] | null;
  showPinList?: boolean;
  canvasClassName?: string;
  ariaLabel?: string;
}) {
  const { t } = useSiteCopy();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markersRef = useRef<GlobeMarker[]>([]);
  const focusRef = useRef<[number, number] | null>(focus);
  const label = ariaLabel ?? t("discover.globe.aria");

  const pinMarkers: GlobeMarker[] = pins
    .filter((pin) => pin.approx_lat != null && pin.approx_lng != null)
    .map((pin) => ({
      location: [Number(pin.approx_lat), Number(pin.approx_lng)] as [number, number],
      size: Math.min(0.09, 0.02 + Number(pin.member_count) * 0.01),
      color: PINK,
    }));
  markersRef.current = markers ?? pinMarkers;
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

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className={canvasClassName} aria-label={label} />
      {showPinList ? (
        <>
          <ul className="space-y-2">
            {pins.map((pin) => (
              <li key={`${pin.city}-${pin.region}-${pin.member_count}`} className="flex items-center justify-between rounded-2xl bg-blush px-3 py-2 text-sm">
                <span className="font-semibold">{formatPlace(pin.city, pin.region) || <Copy k="shared.unnamedCity" />}</span>
                <span className="text-muted"><Copy k="discover.globe.count" vars={{ n: pin.member_count, label: t(pin.member_count === 1 ? "discover.globe.member" : "discover.globe.members") }} /></span>
              </li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed text-muted"><Copy k="discover.globe.note" /></p>
        </>
      ) : null}
    </div>
  );
}
