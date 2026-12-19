"use client";

import { useEffect, useRef, useState } from "react";
import { PhoneOff } from "lucide-react";
import { Button, Notice } from "@/components/ui";
import { Copy, Shown, useCopyText } from "@/components/copy";
import { createBrowserSupabase } from "@/lib/supabase";
import { hardNavigate } from "@/lib/navigate";
import type { MatchCallRow } from "@/lib/types";

type Signal =
  | { type: "join"; from: string }
  | { type: "offer"; from: string; sdp: RTCSessionDescriptionInit }
  | { type: "answer"; from: string; sdp: RTCSessionDescriptionInit }
  | { type: "ice"; from: string; candidate: RTCIceCandidateInit }
  | { type: "hangup"; from: string };

const ICE: RTCConfiguration = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

export function MatchVideoCall({
  matchId,
  userId,
  partnerName,
}: {
  matchId: string;
  userId: string;
  partnerName: string;
}) {
  const { t, report } = useCopyText();
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof createBrowserSupabase>["channel"]> | null>(null);
  const callRef = useRef<MatchCallRow | null>(null);
  const connectedRef = useRef(false);
  const endingRef = useRef(false);
  const makingOffer = useRef(false);
  const [status, setStatus] = useState(t("matches.call.connecting"));
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const supabase = createBrowserSupabase();
    const channel = supabase.channel(`match-call-${matchId}`, { config: { broadcast: { self: false } } });
    channelRef.current = channel;

    async function send(payload: Signal) {
      await channel.send({ type: "broadcast", event: "signal", payload });
    }

    async function ensurePeer() {
      if (pcRef.current) return pcRef.current;
      const pc = new RTCPeerConnection(ICE);
      pcRef.current = pc;
      const local = streamRef.current;
      if (local) local.getTracks().forEach((track) => pc.addTrack(track, local));
      pc.onicecandidate = (event) => {
        if (event.candidate) void send({ type: "ice", from: userId, candidate: event.candidate.toJSON() });
      };
      pc.ontrack = (event) => {
        const remote = remoteRef.current;
        if (remote) remote.srcObject = event.streams[0] ?? null;
        connectedRef.current = true;
        setStatus(partnerName);
        const call = callRef.current;
        if (call) void supabase.rpc("cm_mark_match_video_connected", { p_call_id: call.id });
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          connectedRef.current = true;
          setStatus(partnerName);
        }
      };
      return pc;
    }

    async function hangUp(notify: boolean) {
      if (endingRef.current) return;
      endingRef.current = true;
      if (notify) void send({ type: "hangup", from: userId });
      const call = callRef.current;
      const connected = connectedRef.current || Boolean(call?.connected_at);
      try {
        if (call) {
          await supabase.rpc("cm_end_match_video_call", { p_call_id: call.id, p_connected: connected });
        }
      } catch {
        // The rating gate still checks pending ratings on the next screen.
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      pcRef.current?.close();
      pcRef.current = null;
      if (connected) hardNavigate(`/matches/${matchId}/rate?call=${call?.id ?? ""}`);
      else hardNavigate(`/matches/${matchId}`);
    }

    async function start() {
      try {
        const { data, error: startError } = await supabase.rpc("cm_start_match_video_call", { p_match_id: matchId });
        if (startError) throw startError;
        const call = (Array.isArray(data) ? data[0] : data) as MatchCallRow;
        callRef.current = call;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { facingMode: { ideal: "user" }, width: { ideal: 720 }, height: { ideal: 960 } },
        });
        if (!alive) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (localRef.current) {
          localRef.current.srcObject = stream;
          void localRef.current.play().catch(() => undefined);
        }
        await ensurePeer();
        setReady(true);
        setStatus(t("matches.call.waiting"));
        await send({ type: "join", from: userId });
      } catch (cause) {
        setError(cause instanceof Error && /Permission|NotAllowed|NotFound|getUserMedia/i.test(cause.message) ? t("matches.call.camera") : report(cause));
      }
    }

    channel.on("broadcast", { event: "signal" }, ({ payload }) => {
      const signal = payload as Signal;
      if (!signal || signal.from === userId) return;
      void (async () => {
        const pc = await ensurePeer();
        if (signal.type === "join") {
          if (userId < signal.from && !makingOffer.current) {
            makingOffer.current = true;
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await send({ type: "offer", from: userId, sdp: offer });
          }
          return;
        }
        if (signal.type === "offer") {
          await pc.setRemoteDescription(signal.sdp);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await send({ type: "answer", from: userId, sdp: answer });
          return;
        }
        if (signal.type === "answer") {
          if (!pc.currentRemoteDescription) await pc.setRemoteDescription(signal.sdp);
          return;
        }
        if (signal.type === "ice" && signal.candidate) {
          try {
            await pc.addIceCandidate(signal.candidate);
          } catch {
            // Late candidates can arrive after hangup.
          }
          return;
        }
        if (signal.type === "hangup") void hangUp(false);
      })();
    });

    void channel.subscribe((state) => {
      if (state === "SUBSCRIBED") void start();
    });

    return () => {
      alive = false;
      const call = callRef.current;
      if (!endingRef.current && call && (connectedRef.current || call.connected_at)) {
        endingRef.current = true;
        void supabase.rpc("cm_end_match_video_call", { p_call_id: call.id, p_connected: true });
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      pcRef.current?.close();
      void supabase.removeChannel(channel);
    };
  }, [matchId, partnerName, report, t, userId]);

  async function onHangUp() {
    const supabase = createBrowserSupabase();
    const call = callRef.current;
    const connected = connectedRef.current || Boolean(call?.connected_at);
    endingRef.current = true;
    try {
      await channelRef.current?.send({ type: "broadcast", event: "signal", payload: { type: "hangup", from: userId } });
    } catch {
      // Hangup still ends locally.
    }
    try {
      if (call) await supabase.rpc("cm_end_match_video_call", { p_call_id: call.id, p_connected: connected });
    } catch (cause) {
      setError(report(cause));
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    pcRef.current?.close();
    if (connected) hardNavigate(`/matches/${matchId}/rate?call=${call?.id ?? ""}`);
    else hardNavigate(`/matches/${matchId}`);
  }

  return (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="relative min-h-0 flex-1 bg-black">
        <video ref={remoteRef} autoPlay playsInline className="h-full w-full object-cover" />
        <video ref={localRef} autoPlay muted playsInline className="absolute bottom-4 right-4 h-36 w-28 rounded-2xl object-cover ring-2 ring-white/40" />
        <p className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold">{status}</p>
      </div>
      <div className="space-y-3 p-4">
        {error ? <Notice><Shown text={error} /></Notice> : null}
        <Button type="button" variant="danger" className="w-full" disabled={!ready && !error} onClick={() => void onHangUp()}>
          <PhoneOff size={18} /> <Copy k="matches.call.hangup" />
        </Button>
      </div>
    </div>
  );
}
