"use client";

import { useEffect, useMemo, useRef } from "react";
import type { GlobePin } from "@/lib/types";
import { formatPlace } from "@/lib/format";
import { Copy } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";

export function GlobeView({ pins }: { pins: GlobePin[] }) {
  const { t } = useSiteCopy();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerKey = pins.map((pin) => `${pin.approx_lat}:${pin.approx_lng}:${pin.member_count}`).join("|");
  const markers = useMemo(
    () =>
      pins
        .filter((pin) => pin.approx_lat != null && pin.approx_lng != null)
        .map((pin) => ({
          location: [Number(pin.approx_lat), Number(pin.approx_lng)] as [number, number],
          size: Math.min(0.09, 0.02 + Number(pin.member_count) * 0.01),
        })),
    // markerKey already captures every plotted field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [markerKey],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dead = false;
    let frame = 0;
    let globe: { update: (state: object) => void; destroy: () => void } | null = null;
    const pointer = { down: null as number | null, movement: 0 };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phi = 0;

    const onDown = (event: PointerEvent) => {
      pointer.down = event.clientX;
      canvas.style.cursor = "grabbing";
    };
    const onUp = () => {
      pointer.down = null;
      canvas.style.cursor = "grab";
    };
    const onMove = (event: PointerEvent) => {
      if (pointer.down == null) return;
      pointer.movement = event.clientX - pointer.down;
    };
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointermove", onMove);

    void import("cobe").then(({ default: createGlobe }) => {
      if (dead) return;
      const size = canvas.offsetWidth;
      canvas.width = size * 2;
      canvas.height = size * 2;
      globe = createGlobe(canvas, {
        devicePixelRatio: 2,
        width: size * 2,
        height: size * 2,
        phi: 0,
        theta: 0.25,
        dark: 0,
        diffuse: 1.25,
        mapSamples: 12000,
        mapBrightness: 10,
        baseColor: [1, 0.96, 0.97],
        markerColor: [1, 0.176, 0.47],
        glowColor: [1, 0.72, 0.84],
        markers,
      });
      const spin = () => {
        if (dead || !globe) return;
        if (!reduced && pointer.down == null) phi += 0.003;
        globe.update({ phi: phi + pointer.movement / 220 });
        frame = requestAnimationFrame(spin);
      };
      spin();
    });

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      globe?.destroy();
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointermove", onMove);
    };
  }, [markers]);

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="aspect-square w-full cursor-grab rounded-full" aria-label={t("discover.globe.aria")} />
      <ul className="space-y-2">
        {pins.map((pin) => (
          <li key={`${pin.city}-${pin.region}-${pin.member_count}`} className="flex items-center justify-between rounded-2xl bg-blush px-3 py-2 text-sm">
            <span className="font-semibold">{formatPlace(pin.city, pin.region) || <Copy k="shared.unnamedCity" />}</span>
            <span className="text-muted"><Copy k="discover.globe.count" vars={{ n: pin.member_count, label: t(pin.member_count === 1 ? "discover.globe.member" : "discover.globe.members") }} /></span>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-relaxed text-muted"><Copy k="discover.globe.note" /></p>
    </div>
  );
}
