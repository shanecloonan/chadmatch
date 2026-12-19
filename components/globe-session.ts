"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  coerceFaceCard,
  coerceSeeker,
  makeRoomId,
  partnerToInvite,
  seekerFromPrefs,
  shouldAcceptInvite,
  filtersMatch,
  type GlobeFaceCard,
  type GlobeSeeker,
} from "@/lib/globe-match";
import type { GlobePreferences } from "@/lib/globe-prefs";

export type GlobeChatMessage = { id: string; from: string; body: string; at: number };
export type GlobeProblem = "realtime" | "profile" | "match" | null;
export type GlobeNotice = "left" | "next" | null;
export type GlobeRoomPhase = "idle" | "searching" | "chat";

type Invite = { roomId: string; to: string; from: string };

const LOBBY = "globe-lobby-v1";

function isInvite(value: unknown): value is Invite {
  if (!value || typeof value !== "object") return false;
  const row = value as Invite;
  return typeof row.roomId === "string" && typeof row.to === "string" && typeof row.from === "string";
}

export function useGlobeSession({
  selfId,
  signedIn,
  hasProfile,
  prefs,
  enabled,
}: {
  selfId: string;
  signedIn: boolean;
  hasProfile: boolean;
  prefs: GlobePreferences;
  enabled: boolean;
}) {
  const [phase, setPhase] = useState<GlobeRoomPhase>("idle");
  const [online, setOnline] = useState(0);
  const [partner, setPartner] = useState<GlobeSeeker | null>(null);
  const [messages, setMessages] = useState<GlobeChatMessage[]>([]);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [selfAsked, setSelfAsked] = useState(false);
  const [partnerAsked, setPartnerAsked] = useState(false);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [partnerCard, setPartnerCard] = useState<GlobeFaceCard | null>(null);
  const [partnerCardStatus, setPartnerCardStatus] = useState<"idle" | "loading" | "ready" | "missing">("idle");
  const [selfCard, setSelfCard] = useState<GlobeFaceCard | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const [problem, setProblem] = useState<GlobeProblem>(null);
  const [notice, setNotice] = useState<GlobeNotice>(null);

  const prefsRef = useRef(prefs);
  const phaseRef = useRef<GlobeRoomPhase>("idle");
  const signedInRef = useRef(signedIn);
  const hasProfileRef = useRef(hasProfile);
  const selfIdRef = useRef(selfId);
  const skippedRef = useRef<string[]>([]);
  const waitingSinceRef = useRef(0);
  const inviteRef = useRef<Invite | null>(null);
  const inboundRef = useRef<Invite | null>(null);
  const ignoreRef = useRef<Map<string, number>>(new Map());
  const relaxedRef = useRef(false);
  const readyRef = useRef(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const roomRef = useRef<RealtimeChannel | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const partnerRef = useRef<GlobeSeeker | null>(null);
  const selfAskedRef = useRef(false);
  const relaxTimer = useRef<number | undefined>(undefined);
  const skipTimer = useRef<number | undefined>(undefined);
  const inviteTimer = useRef<number | undefined>(undefined);
  prefsRef.current = prefs;
  signedInRef.current = signedIn;
  hasProfileRef.current = hasProfile;
  selfIdRef.current = selfId;

  const localSeeker = useCallback((): GlobeSeeker => {
    const current = phaseRef.current === "searching" ? "waiting" : phaseRef.current === "chat" ? "busy" : "idle";
    return seekerFromPrefs(selfIdRef.current, prefsRef.current, {
      phase: current,
      waitingSince: waitingSinceRef.current,
      skipped: skippedRef.current,
      signedIn: signedInRef.current,
      hasProfile: hasProfileRef.current,
    });
  }, []);

  const readPool = useCallback(() => {
    const channel = channelRef.current;
    const list: GlobeSeeker[] = [];
    if (channel) {
      const state = channel.presenceState() as Record<string, unknown[]>;
      for (const [key, metas] of Object.entries(state)) {
        const seeker = coerceSeeker(key, Array.isArray(metas) ? metas[0] : null);
        if (seeker) list.push(seeker);
      }
    }
    const mine = localSeeker();
    const index = list.findIndex((person) => person.id === mine.id);
    if (index >= 0) list[index] = mine;
    else if (mine.id) list.push(mine);
    const now = Date.now();
    return list.filter((person) => person.id === mine.id || (ignoreRef.current.get(person.id) ?? 0) <= now);
  }, [localSeeker]);

  const track = useCallback(() => {
    const channel = channelRef.current;
    if (!channel || !readyRef.current || !selfIdRef.current) return;
    const mine = localSeeker();
    void channel.track({
      mode: mine.mode,
      gender: mine.gender,
      age: mine.age,
      prefGender: mine.prefGender,
      ageMin: mine.ageMin,
      ageMax: mine.ageMax,
      locMode: mine.locMode,
      region: mine.region,
      countries: mine.countries,
      interests: mine.interests,
      waitingSince: mine.waitingSince,
      skipped: mine.skipped,
      phase: mine.phase,
      signedIn: mine.signedIn,
      hasProfile: mine.hasProfile,
    });
  }, [localSeeker]);

  const sendLobby = useCallback((event: string, payload: Invite) => {
    const channel = channelRef.current;
    if (!channel) return;
    void channel.send({ type: "broadcast", event, payload }).catch(() => setProblem("realtime"));
  }, []);

  const sendRoom = useCallback((event: string, payload: object) => {
    const room = roomRef.current;
    if (!room) return;
    void room.send({ type: "broadcast", event, payload }).catch(() => setProblem("realtime"));
  }, []);

  const fetchCard = useCallback(async (userId: string) => {
    if (!/^[0-9a-f-]{36}$/i.test(userId)) return null;
    const { data, error } = await createBrowserSupabase().rpc("cm_globe_face_card", { p_user_id: userId });
    if (error) return null;
    return coerceFaceCard(data);
  }, []);

  const pullMatch = useCallback(async () => {
    const currentPartner = partnerRef.current;
    const roomId = roomIdRef.current;
    if (!currentPartner || !roomId || !signedInRef.current) return;
    const { data, error } = await createBrowserSupabase().rpc("cm_globe_request_match", {
      p_room_id: roomId,
      p_partner_id: currentPartner.id,
    });
    if (error) {
      selfAskedRef.current = false;
      setSelfAsked(false);
      setProblem("profile");
      return;
    }
    const result = (data ?? null) as { mutual?: boolean; match_id?: string | null; partner?: unknown } | null;
    if (result?.mutual && result.match_id && roomIdRef.current === roomId) {
      setMatchId(result.match_id);
      const card = coerceFaceCard(result.partner);
      setPartnerCard(card);
      setPartnerCardStatus(card ? "ready" : "missing");
      const mine = await fetchCard(selfIdRef.current);
      if (roomIdRef.current === roomId) setSelfCard(mine);
      setShowPopup(true);
    }
  }, [fetchCard]);

  const openRoom = useCallback((roomId: string) => {
    const supabase = createBrowserSupabase();
    if (roomRef.current) void supabase.removeChannel(roomRef.current);
    const room = supabase.channel(`globe-room:${roomId}`, { config: { broadcast: { self: false } } });
    roomRef.current = room;
    roomIdRef.current = roomId;
    room
      .on("broadcast", { event: "message" }, ({ payload }) => {
        const row = payload as Partial<GlobeChatMessage> | undefined;
        if (!row || row.from === selfIdRef.current || typeof row.id !== "string" || typeof row.body !== "string") return;
        const message = { id: row.id, from: row.from ?? "", body: row.body.slice(0, 1000), at: typeof row.at === "number" ? row.at : Date.now() };
        setMessages((current) => (current.some((item) => item.id === message.id) ? current : [...current, message]));
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const row = payload as { from?: string; on?: boolean } | undefined;
        if (!row || row.from === selfIdRef.current) return;
        setPartnerTyping(Boolean(row.on));
      })
      .on("broadcast", { event: "reveal" }, ({ payload }) => {
        const row = payload as { from?: string } | undefined;
        if (!row?.from || row.from === selfIdRef.current) return;
        setPartnerAsked(true);
        if (selfAskedRef.current) void pullMatch();
      })
      .on("broadcast", { event: "left" }, ({ payload }) => {
        const row = payload as { from?: string } | undefined;
        if (!row?.from || row.from === selfIdRef.current || phaseRef.current !== "chat") return;
        const previous = partnerRef.current;
        if (previous) skippedRef.current = [previous.id];
        dropRoom();
        setNotice("left");
        beginSearch();
      })
      .subscribe();
  }, [pullMatch]);

  const dropRoom = useCallback(() => {
    const room = roomRef.current;
    roomRef.current = null;
    roomIdRef.current = null;
    partnerRef.current = null;
    if (room) void createBrowserSupabase().removeChannel(room);
    setPartner(null);
    setPartnerTyping(false);
    setMessages([]);
    selfAskedRef.current = false;
    setSelfAsked(false);
    setPartnerAsked(false);
    setMatchId(null);
    setPartnerCard(null);
    setPartnerCardStatus("idle");
    setSelfCard(null);
    setShowPopup(false);
  }, []);

  const joinRoom = useCallback((roomId: string, nextPartner: GlobeSeeker) => {
    if (phaseRef.current === "chat" && roomIdRef.current === roomId) return;
    window.clearTimeout(inviteTimer.current);
    window.clearTimeout(relaxTimer.current);
    window.clearTimeout(skipTimer.current);
    inviteRef.current = null;
    inboundRef.current = null;
    skippedRef.current = [];
    phaseRef.current = "chat";
    setPhase("chat");
    setNotice(null);
    setProblem(null);
    partnerRef.current = nextPartner;
    setPartner(nextPartner);
    setMessages([]);
    selfAskedRef.current = false;
    setSelfAsked(false);
    setPartnerAsked(false);
    setMatchId(null);
    setPartnerCard(null);
    setPartnerCardStatus("idle");
    setSelfCard(null);
    setShowPopup(false);
    setPartnerTyping(false);
    openRoom(roomId);
    track();
    if (prefsRef.current.mode === "verified" && nextPartner.signedIn && nextPartner.hasProfile) {
      setPartnerCardStatus("loading");
      void fetchCard(nextPartner.id).then((card) => {
        if (roomIdRef.current !== roomId) return;
        setPartnerCard(card);
        setPartnerCardStatus(card ? "ready" : "missing");
      });
    }
  }, [fetchCard, openRoom, track]);

  const considerInbound = useCallback(() => {
    const inbound = inboundRef.current;
    if (!inbound || phaseRef.current !== "searching") return;
    const people = readPool();
    const inviter = people.find((person) => person.id === inbound.from);
    if (!inviter) return;
    const self = localSeeker();
    if (!filtersMatch(self, inviter)) {
      sendLobby("decline", { roomId: inbound.roomId, to: inviter.id, from: self.id });
      inboundRef.current = null;
      return;
    }
    if (inviter.phase !== "waiting") return;
    if (!shouldAcceptInvite(self, inviter, people, relaxedRef.current)) {
      if (relaxedRef.current) {
        sendLobby("decline", { roomId: inbound.roomId, to: inviter.id, from: self.id });
        inboundRef.current = null;
      }
      return;
    }
    inboundRef.current = null;
    if (inviteRef.current && inviteRef.current.to !== inviter.id) {
      sendLobby("decline", { roomId: inviteRef.current.roomId, to: inviteRef.current.to, from: self.id });
    }
    inviteRef.current = null;
    sendLobby("accept", { roomId: inbound.roomId, to: inviter.id, from: self.id });
    joinRoom(inbound.roomId, inviter);
  }, [joinRoom, localSeeker, readPool, sendLobby]);

  const evaluate = useCallback(() => {
    considerInbound();
    if (phaseRef.current !== "searching" || inviteRef.current) return;
    const people = readPool();
    const self = localSeeker();
    const choice = partnerToInvite(self, people, relaxedRef.current);
    if (!choice) return;
    const roomId = makeRoomId(self.id, choice.id, self.waitingSince);
    const invite = { roomId, to: choice.id, from: self.id };
    inviteRef.current = invite;
    sendLobby("invite", invite);
    window.clearTimeout(inviteTimer.current);
    inviteTimer.current = window.setTimeout(() => {
      if (inviteRef.current?.to === choice.id && phaseRef.current === "searching") {
        ignoreRef.current.set(choice.id, Date.now() + 8000);
        inviteRef.current = null;
        evaluate();
      }
    }, 4000);
  }, [considerInbound, localSeeker, readPool, sendLobby]);

  const beginSearch = useCallback(() => {
    phaseRef.current = "searching";
    setPhase("searching");
    waitingSinceRef.current = Date.now();
    inviteRef.current = null;
    inboundRef.current = null;
    relaxedRef.current = false;
    partnerRef.current = null;
    setPartner(null);
    setMessages([]);
    setPartnerTyping(false);
    track();
    window.clearTimeout(relaxTimer.current);
    window.clearTimeout(skipTimer.current);
    relaxTimer.current = window.setTimeout(() => {
      relaxedRef.current = true;
      evaluate();
    }, 1600);
    if (skippedRef.current.length) {
      skipTimer.current = window.setTimeout(() => {
        if (phaseRef.current !== "searching" || inviteRef.current) return;
        skippedRef.current = [];
        track();
        evaluate();
      }, 2500);
    }
    evaluate();
  }, [evaluate, track]);

  const start = useCallback(() => {
    skippedRef.current = [];
    setProblem(null);
    setNotice(null);
    beginSearch();
  }, [beginSearch]);

  const cancel = useCallback(() => {
    if (phaseRef.current === "chat") sendRoom("left", { from: selfIdRef.current });
    window.clearTimeout(relaxTimer.current);
    window.clearTimeout(skipTimer.current);
    window.clearTimeout(inviteTimer.current);
    if (inviteRef.current) sendLobby("decline", { roomId: inviteRef.current.roomId, to: inviteRef.current.to, from: selfIdRef.current });
    inviteRef.current = null;
    inboundRef.current = null;
    dropRoom();
    phaseRef.current = "idle";
    setPhase("idle");
    setNotice(null);
    track();
  }, [dropRoom, sendLobby, sendRoom, track]);

  const next = useCallback(() => {
    const previous = partnerRef.current;
    if (previous) skippedRef.current = [previous.id];
    sendRoom("left", { from: selfIdRef.current });
    dropRoom();
    setNotice("next");
    beginSearch();
  }, [beginSearch, dropRoom, sendRoom]);

  const send = useCallback((body: string) => {
    const text = body.trim();
    if (!text || phaseRef.current !== "chat") return "empty" as const;
    if (text.length > 1000) return "length" as const;
    const message: GlobeChatMessage = { id: crypto.randomUUID(), from: selfIdRef.current, body: text, at: Date.now() };
    setMessages((current) => [...current, message]);
    sendRoom("message", message);
    sendRoom("typing", { from: selfIdRef.current, on: false });
    return "ok" as const;
  }, [sendRoom]);

  const typing = useCallback((on: boolean) => {
    if (phaseRef.current !== "chat") return;
    sendRoom("typing", { from: selfIdRef.current, on });
  }, [sendRoom]);

  const requestReveal = useCallback(async () => {
    const currentPartner = partnerRef.current;
    if (!currentPartner || !signedInRef.current || !currentPartner.signedIn) return;
    if (!hasProfileRef.current || !currentPartner.hasProfile) {
      setProblem("profile");
      return;
    }
    selfAskedRef.current = true;
    setSelfAsked(true);
    setProblem(null);
    sendRoom("reveal", { from: selfIdRef.current });
    await pullMatch();
  }, [pullMatch, sendRoom]);

  useEffect(() => {
    track();
  }, [prefs, signedIn, hasProfile, track]);

  useEffect(() => {
    if (!enabled || !selfId || !isSupabaseConfigured()) return;
    const supabase = createBrowserSupabase();
    const channel = supabase.channel(LOBBY, {
      config: { presence: { key: selfId }, broadcast: { self: false } },
    });
    channelRef.current = channel;
    const publishOnline = () => setOnline(Object.keys(channel.presenceState()).length);
    channel
      .on("presence", { event: "sync" }, () => {
        publishOnline();
        evaluate();
      })
      .on("broadcast", { event: "invite" }, ({ payload }) => {
        if (!isInvite(payload) || payload.to !== selfIdRef.current) return;
        if (phaseRef.current !== "searching") {
          sendLobby("decline", payload);
          return;
        }
        inboundRef.current = payload;
        evaluate();
      })
      .on("broadcast", { event: "accept" }, ({ payload }) => {
        if (!isInvite(payload) || payload.to !== selfIdRef.current) return;
        const pending = inviteRef.current;
        if (!pending || pending.roomId !== payload.roomId || pending.to !== payload.from || phaseRef.current !== "searching") return;
        const nextPartner = readPool().find((person) => person.id === payload.from);
        if (!nextPartner) return;
        joinRoom(pending.roomId, nextPartner);
      })
      .on("broadcast", { event: "decline" }, ({ payload }) => {
        if (!isInvite(payload) || payload.to !== selfIdRef.current) return;
        if (inviteRef.current?.to !== payload.from) return;
        ignoreRef.current.set(payload.from, Date.now() + 8000);
        inviteRef.current = null;
        evaluate();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          readyRef.current = true;
          track();
          publishOnline();
        }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setProblem("realtime");
      });

    return () => {
      readyRef.current = false;
      window.clearTimeout(relaxTimer.current);
      window.clearTimeout(skipTimer.current);
      window.clearTimeout(inviteTimer.current);
      const room = roomRef.current;
      roomRef.current = null;
      if (phaseRef.current === "chat" && room) {
        void room.send({ type: "broadcast", event: "left", payload: { from: selfId } });
      }
      if (room) void supabase.removeChannel(room);
      void supabase.removeChannel(channel);
      if (channelRef.current === channel) channelRef.current = null;
      phaseRef.current = "idle";
      setPhase("idle");
    };
  }, [enabled, evaluate, joinRoom, readPool, selfId, sendLobby, track]);

  return {
    phase,
    online,
    partner,
    messages,
    partnerTyping,
    selfAsked,
    partnerAsked,
    matchId,
    partnerCard,
    partnerCardStatus,
    selfCard,
    showPopup,
    setShowPopup,
    problem,
    clearProblem: () => setProblem(null),
    notice,
    start,
    cancel,
    next,
    send,
    typing,
    requestReveal,
  };
}
