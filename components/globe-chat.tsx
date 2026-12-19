"use client";

import { useEffect, useRef, useState } from "react";
import { GlobeSelector } from "@/components/globe-selector";
import { useGlobeSession } from "@/components/globe-session";
import { Portrait } from "@/components/portrait";
import { ThreeRatings, VerifiedBadge } from "@/components/scores";
import { useAuth } from "@/components/auth-provider";
import { Button, Loader, Notice } from "@/components/ui";
import { Copy, Resolved, useCopyText } from "@/components/copy";
import { useSiteCopy } from "@/components/SiteCopyProvider";
import { ageFromYear, formatPlace } from "@/lib/format";
import { firstName, type GlobeFaceCard } from "@/lib/globe-match";
import { GLOBE_INTERESTS, regionById, type GlobeRegionId } from "@/lib/globe-regions";
import {
  addInterest,
  DEFAULT_GLOBE_PREFS,
  guestSessionId,
  loadLocalPrefs,
  orderedAges,
  prefsFromProfile,
  prefsFromRow,
  rowFromPrefs,
  saveLocalPrefs,
  type GlobePreferenceRow,
  type GlobePreferences,
} from "@/lib/globe-prefs";
import { createBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { SiteCopyKey } from "@/lib/site-copy";

export function GlobeChat() {
  const auth = useAuth();
  const { t } = useSiteCopy();
  const [prefs, setPrefs] = useState<GlobePreferences>(DEFAULT_GLOBE_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [guest, setGuest] = useState("");
  const [draft, setDraft] = useState("");
  const [interestDraft, setInterestDraft] = useState("");
  const [formError, setFormError] = useState<SiteCopyKey | null>(null);
  const profileStamp = `${auth.profile?.gender ?? ""}:${auth.profile?.birth_year ?? ""}`;

  useEffect(() => {
    if (!auth.ready) return;
    let cancel = false;
    const local = loadLocalPrefs();
    if (!auth.userId) setGuest(guestSessionId());
    void (async () => {
      let next = local;
      if (auth.userId && auth.configured) {
        const { data } = await createBrowserSupabase()
          .from("cm_globe_preferences")
          .select("mode, pref_gender, age_min, age_max, loc_mode, selected_region, selected_countries, interests")
          .eq("user_id", auth.userId)
          .maybeSingle();
        if (!cancel && data) next = prefsFromRow(data as GlobePreferenceRow, next);
      }
      if (cancel) return;
      setPrefs(prefsFromProfile(auth.profile, next));
      setHydrated(true);
    })();
    return () => {
      cancel = true;
    };
    // Profile gender is applied again when it arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.ready, auth.configured, auth.userId]);

  const profileRef = useRef(auth.profile);
  profileRef.current = auth.profile;
  useEffect(() => {
    if (!hydrated) return;
    setPrefs((current) => prefsFromProfile(profileRef.current, current));
  }, [hydrated, profileStamp]);

  useEffect(() => {
    if (!hydrated) return;
    saveLocalPrefs(prefs);
    if (!auth.userId || !auth.configured) return;
    const timer = window.setTimeout(() => {
      void createBrowserSupabase().from("cm_globe_preferences").upsert(rowFromPrefs(auth.userId as string, prefs));
    }, 450);
    return () => window.clearTimeout(timer);
  }, [auth.configured, auth.userId, hydrated, prefs]);

  const selfId = auth.userId ?? guest;
  const session = useGlobeSession({
    selfId,
    signedIn: Boolean(auth.userId),
    hasProfile: Boolean(auth.profile),
    prefs,
    enabled: auth.ready && hydrated && Boolean(selfId) && isSupabaseConfigured(),
  });

  function update(patch: Partial<GlobePreferences>) {
    setFormError(null);
    setPrefs((current) => ({ ...current, ...patch }));
  }

  function start() {
    const ages = orderedAges(prefs.ageMin, prefs.ageMax);
    const next = { ...prefs, ...ages };
    if (next.locMode === "region" && !next.region) {
      setFormError("globe.err.region");
      return;
    }
    if (next.locMode === "countries" && next.countries.length === 0) {
      setFormError("globe.err.countries");
      return;
    }
    if (next.mode === "verified" && !auth.userId) return;
    setPrefs(next);
    setFormError(null);
    session.start();
  }

  if (!auth.ready || !hydrated) return <Loader />;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {session.phase === "chat" && session.partner ? (
        <Room
          prefs={prefs}
          session={session}
          draft={draft}
          setDraft={setDraft}
          signedIn={Boolean(auth.userId)}
          hasProfile={Boolean(auth.profile)}
        />
      ) : (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted"><Copy k="globe.kicker" /></p>
              <h1 className="font-serif text-4xl leading-none"><Copy k="globe.headline" /></h1>
            </div>
            <p className="inline-flex items-center gap-2 rounded-full bg-blush px-3 py-1.5 text-xs font-semibold">
              <span className="live-dot" aria-hidden="true" />
              <Copy k={session.online === 1 ? "globe.onlineOne" : "globe.online"} vars={{ count: session.online }} />
            </p>
          </div>
          <p className="text-sm leading-relaxed text-body"><Copy k="globe.lede" /></p>
          {!auth.configured ? <Notice><Copy k="globe.err.config" /></Notice> : null}
          {session.problem ? <Problem problem={session.problem} /> : null}
          {session.notice ? <Notice tone="ok"><Copy k={session.notice === "left" ? "globe.partnerLeft" : "globe.youLeft"} /></Notice> : null}
          {formError ? <Notice><Copy k={formError} /></Notice> : null}

          <div className="grid grid-cols-2 gap-2" role="tablist" aria-label={t("globe.aria.mode")}>
            <button type="button" aria-pressed={prefs.mode === "anonymous"} onClick={() => update({ mode: "anonymous" })} className={`rounded-3xl px-3 py-3 text-left ${prefs.mode === "anonymous" ? "bg-ink text-white" : "bg-blush text-ink"}`}>
              <span className="block text-sm font-semibold"><Copy k="globe.mode.anonymous" /></span>
              <span className={`mt-1 block text-xs leading-relaxed ${prefs.mode === "anonymous" ? "text-white/75" : "text-muted"}`}><Copy k="globe.mode.anonymous.body" /></span>
            </button>
            <button type="button" aria-pressed={prefs.mode === "verified"} onClick={() => update({ mode: "verified" })} className={`rounded-3xl px-3 py-3 text-left ${prefs.mode === "verified" ? "bg-ink text-white" : "bg-blush text-ink"}`}>
              <span className="block text-sm font-semibold"><Copy k="globe.mode.verified" /></span>
              <span className={`mt-1 block text-xs leading-relaxed ${prefs.mode === "verified" ? "text-white/75" : "text-muted"}`}><Copy k="globe.mode.verified.body" /></span>
            </button>
          </div>

          {prefs.mode === "verified" && !auth.userId ? (
            <div className="rounded-3xl bg-blush px-4 py-4">
              <h2 className="font-serif text-3xl"><Copy k="globe.mode.signin.title" /></h2>
              <p className="mt-1 text-sm leading-relaxed text-body"><Copy k="globe.mode.signin.body" /></p>
              <a className="btn btn-primary mt-3" href="/login?next=/globe"><Copy k="globe.mode.signin.cta" /></a>
            </div>
          ) : null}
          {prefs.mode === "verified" && auth.userId && !auth.profile ? (
            <p className="text-sm leading-relaxed text-muted"><Copy k="globe.profileNote" /> <a className="font-semibold text-pink" href="/onboarding"><Copy k="globe.profileLink" /></a></p>
          ) : null}

          <GlobeSelector
            locMode={prefs.locMode}
            region={prefs.region}
            countries={prefs.countries}
            onWorldwide={() => update({ locMode: "worldwide" })}
            onRegion={(id) => update({ locMode: "region", region: id })}
            onCountries={() => update({ locMode: "countries" })}
            onToggleCountry={(iso) => {
              setPrefs((current) => {
                const exists = current.countries.includes(iso);
                return {
                  ...current,
                  locMode: "countries",
                  countries: exists ? current.countries.filter((item) => item !== iso) : [...current.countries, iso],
                };
              });
            }}
          />

          <Filters prefs={prefs} lockAge={ageFromYear(auth.profile?.birth_year) != null} onChange={update} interestDraft={interestDraft} setInterestDraft={setInterestDraft} />

          {session.phase === "searching" ? (
            <div className="rounded-3xl bg-blush px-4 py-4 text-center">
              <p className="font-serif text-3xl"><Copy k="globe.searching" /></p>
              <p className="mt-1 text-sm leading-relaxed text-body"><Copy k="globe.searching.body" /></p>
              <Button type="button" variant="ghost" className="mt-3" onClick={session.cancel}><Copy k="globe.cancel" /></Button>
            </div>
          ) : (
            <Button type="button" className="w-full" onClick={start} disabled={!auth.configured || (prefs.mode === "verified" && !auth.userId)}>
              <Copy k="globe.start" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Filters({
  prefs,
  lockAge,
  onChange,
  interestDraft,
  setInterestDraft,
}: {
  prefs: GlobePreferences;
  lockAge: boolean;
  onChange: (patch: Partial<GlobePreferences>) => void;
  interestDraft: string;
  setInterestDraft: (value: string) => void;
}) {
  const { t } = useSiteCopy();
  const [interestError, setInterestError] = useState<SiteCopyKey | null>(null);
  const quick = new Set<string>(GLOBE_INTERESTS.map((item) => item.id));

  function commitInterest() {
    const result = addInterest(prefs.interests, interestDraft);
    if (result.status === "added") {
      onChange({ interests: result.interests });
      setInterestDraft("");
      setInterestError(null);
      return;
    }
    setInterestError(result.status === "empty" ? "globe.err.emptyInterest" : "globe.err.interest");
  }

  return (
    <section className="space-y-3" aria-label={t("globe.aria.filters")}>
      <FilterLabel k="globe.filter.iAm" />
      <div className="grid grid-cols-2 gap-2">
        <Choice on={prefs.selfGender === "male"} onClick={() => onChange({ selfGender: "male" })}><Copy k="globe.filter.man" /></Choice>
        <Choice on={prefs.selfGender === "female"} onClick={() => onChange({ selfGender: "female" })}><Copy k="globe.filter.woman" /></Choice>
      </div>
      <FilterLabel k="globe.filter.match" />
      <div className="grid grid-cols-3 gap-2">
        <Choice on={prefs.prefGender === "any"} onClick={() => onChange({ prefGender: "any" })}><Copy k="globe.filter.everyone" /></Choice>
        <Choice on={prefs.prefGender === "female"} onClick={() => onChange({ prefGender: "female" })}><Copy k="globe.filter.women" /></Choice>
        <Choice on={prefs.prefGender === "male"} onClick={() => onChange({ prefGender: "male" })}><Copy k="globe.filter.men" /></Choice>
      </div>
      <FilterLabel k="globe.filter.age" />
      <div className="grid grid-cols-2 gap-2">
        <AgeField label={t("globe.filter.ageMin")} value={prefs.ageMin} onChange={(ageMin) => onChange(orderedAges(ageMin, prefs.ageMax))} />
        <AgeField label={t("globe.filter.ageMax")} value={prefs.ageMax} onChange={(ageMax) => onChange(orderedAges(prefs.ageMin, ageMax))} />
      </div>
      {lockAge ? null : (
        <>
          <FilterLabel k="globe.filter.yourAge" />
          <AgeField label={t("globe.filter.yourAge")} value={prefs.selfAge} onChange={(selfAge) => onChange({ selfAge })} />
        </>
      )}
      <FilterLabel k="globe.filter.interests" />
      <p className="text-xs leading-relaxed text-muted"><Copy k="globe.filter.interestHint" /></p>
      <div className="flex flex-wrap gap-2">
        {GLOBE_INTERESTS.map((item) => {
          const on = prefs.interests.includes(item.id);
          return (
            <button key={item.id} type="button" aria-pressed={on} onClick={() => onChange({ interests: on ? prefs.interests.filter((tag) => tag !== item.id) : addInterest(prefs.interests, item.id).interests })} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${on ? "bg-pink text-white" : "bg-blush text-ink"}`}>
              <Copy k={item.copyKey} />
            </button>
          );
        })}
        {prefs.interests.filter((tag) => !quick.has(tag)).map((tag) => (
          <button key={tag} type="button" aria-label={t("globe.filter.removeInterest", { tag })} onClick={() => onChange({ interests: prefs.interests.filter((item) => item !== tag) })} className="rounded-full bg-ink px-3 py-1.5 text-sm font-semibold text-white">
            {tag}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={interestDraft} onChange={(event) => setInterestDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); commitInterest(); } }} placeholder={t("globe.filter.interestPlaceholder")} aria-label={t("globe.filter.interestPlaceholder")} className="h-11 flex-1 rounded-full border border-line px-4 outline-none" />
        <Button type="button" variant="soft" onClick={commitInterest}><Copy k="globe.filter.addInterest" /></Button>
      </div>
      {interestError ? <p className="text-xs text-rose-700"><Copy k={interestError} /></p> : null}
    </section>
  );
}

function Room({
  prefs,
  session,
  draft,
  setDraft,
  signedIn,
  hasProfile,
}: {
  prefs: GlobePreferences;
  session: ReturnType<typeof useGlobeSession>;
  draft: string;
  setDraft: (value: string) => void;
  signedIn: boolean;
  hasProfile: boolean;
}) {
  const { t } = useCopyText();
  const scroller = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<number | undefined>(undefined);
  const partner = session.partner;
  const bothMembers = signedIn && hasProfile && Boolean(partner?.signedIn && partner?.hasProfile);
  const showCards = prefs.mode === "verified" || Boolean(session.matchId);
  const placeLabel = partner ? whereLabel(partner, t) : "";

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [session.messages.length, session.partnerTyping]);

  function onDraft(value: string) {
    setDraft(value);
    session.typing(true);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => session.typing(false), 900);
  }

  function submit() {
    const result = session.send(draft);
    if (result === "ok") setDraft("");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 border-b border-black/5 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-2xl leading-none">
              {session.partnerCard ? firstName(session.partnerCard.display_name, t("globe.card.member")) : prefs.mode === "verified" ? <Copy k="globe.card.member" /> : <Copy k="globe.anon.name" />}
            </p>
            <p className="mt-1 text-xs text-muted">
              {session.partnerCard ? null : <Copy k="globe.anon.subtitle" />}
              {!session.partnerCard && placeLabel ? <> · <Resolved>{placeLabel}</Resolved></> : null}
            </p>
          </div>
          <Button type="button" variant="ghost" onClick={session.next}><Copy k="globe.next" /></Button>
        </div>
        {showCards ? (
          <div className="space-y-2">
            {session.partnerCard ? <FaceCardView card={session.partnerCard} /> : session.partnerCardStatus === "loading" ? <p className="rounded-3xl bg-blush px-3 py-3 text-sm text-muted"><Copy k="globe.card.loading" /></p> : <FaceCardView card={null} />}
            {session.matchId && session.selfCard ? <FaceCardView card={session.selfCard} /> : null}
          </div>
        ) : null}
        {prefs.mode === "anonymous" && bothMembers ? (
          <div className="space-y-2">
            {session.partnerAsked && !session.selfAsked ? <Notice tone="ok"><Copy k="globe.reveal.theyAsked" /></Notice> : null}
            {session.matchId ? (
              <a className="btn btn-primary w-full" href={`/matches/${session.matchId}`}><Copy k="globe.openMatch" /></a>
            ) : (
              <Button type="button" className="w-full" onClick={() => void session.requestReveal()} disabled={session.selfAsked}>
                <Copy k={session.selfAsked ? "globe.reveal.waiting" : "globe.reveal"} />
              </Button>
            )}
          </div>
        ) : null}
        {prefs.mode === "verified" && bothMembers ? (
          <div className="space-y-2">
            {session.partnerAsked && !session.selfAsked ? <Notice tone="ok"><Copy k="globe.add.theyAsked" /></Notice> : null}
            {session.matchId ? (
              <a className="btn btn-primary w-full" href={`/matches/${session.matchId}`}><Copy k="globe.openMatch" /></a>
            ) : (
              <Button type="button" className="w-full" onClick={() => void session.requestReveal()} disabled={session.selfAsked}>
                <Copy k={session.selfAsked ? "globe.add.waiting" : "globe.add"} />
              </Button>
            )}
          </div>
        ) : null}
        {session.problem ? <Problem problem={session.problem} /> : null}
      </div>
      <div ref={scroller} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3" role="log" aria-label={t("globe.aria.chat")}>
        <p className="text-center text-xs text-muted"><Copy k="globe.sayHello" /></p>
        {session.messages.map((message) => {
          const own = partner ? message.from !== partner.id : false;
          return (
            <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}>
              <p className={`max-w-[80%] whitespace-pre-wrap rounded-3xl px-3 py-2 text-sm ${own ? "rounded-br-md bg-pink text-white" : "rounded-bl-md bg-blush text-ink"}`}>{message.body}</p>
            </div>
          );
        })}
        {session.partnerTyping ? <p className="text-xs text-muted"><Copy k="globe.typing" /></p> : null}
      </div>
      <div className="border-t border-black/5 px-3 py-3">
        <div className="flex items-center gap-2">
          <input value={draft} onChange={(event) => onDraft(event.target.value)} maxLength={1000} placeholder={t("globe.placeholder")} aria-label={t("globe.placeholder")} className="h-12 flex-1 rounded-full border border-line px-4 outline-none" onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); submit(); } }} />
          <Button type="button" onClick={submit} disabled={!draft.trim()}><Copy k="nav.send" /></Button>
        </div>
      </div>
      {session.showPopup && session.matchId ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center" role="dialog" aria-label={t("globe.match.title")}>
          <div className="w-full max-w-md space-y-3 rounded-t-[28px] bg-white p-5 sm:rounded-[28px]">
            <h2 className="font-serif text-4xl"><Copy k="globe.match.title" /></h2>
            <p className="text-sm leading-relaxed text-body"><Copy k="globe.match.body" /></p>
            <a className="btn btn-primary w-full" href={`/matches/${session.matchId}`}><Copy k="globe.openMatch" /></a>
            <Button type="button" variant="ghost" className="w-full" onClick={() => session.setShowPopup(false)}><Copy k="globe.match.close" /></Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FaceCardView({ card }: { card: GlobeFaceCard | null }) {
  const { t } = useSiteCopy();
  if (!card) return <p className="rounded-3xl bg-blush px-3 py-3 text-sm text-muted"><Copy k="globe.card.missing" /></p>;
  const age = ageFromYear(card.birth_year);
  const place = formatPlace(card.city, card.region) || t("globe.card.noCity");
  const name = firstName(card.display_name, t("globe.card.member"));
  return (
    <div className="flex items-start gap-3 rounded-3xl bg-blush p-3">
      <Portrait path={card.avatar_path} alt={name} className="h-14 w-14 rounded-full" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-serif text-2xl leading-none">{name}</p>
        <p className="mt-1 text-xs text-muted">
          {age != null ? <Copy k="globe.card.meta" vars={{ age, place }} /> : <Resolved>{place}</Resolved>}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {card.scan_verified ? <VerifiedBadge /> : null}
        </div>
        <div className="mt-2">
          <ThreeRatings
            membersScore={card.peoples_score}
            membersCount={card.peoples_vote_count}
            publicScore={card.public_score}
            publicCount={card.public_vote_count}
            publicOptIn={card.public_feed_opt_in}
            postCallScore={card.post_call_score}
            postCallCount={card.post_call_vote_count}
            visibility={card.score_visibility}
          />
        </div>
      </div>
    </div>
  );
}

function whereLabel(partner: { locMode: GlobePreferences["locMode"]; region: GlobeRegionId | null; countries: string[] }, t: (key: SiteCopyKey, vars?: Record<string, string | number | null | undefined>) => string) {
  if (partner.locMode === "worldwide") return t("globe.where.worldwide");
  if (partner.locMode === "region" && partner.region) {
    const region = regionById(partner.region);
    return region ? t(region.copyKey) : "";
  }
  if (partner.countries.length === 1) {
    const iso = partner.countries[0];
    return t(`globe.country.${iso}` as SiteCopyKey);
  }
  if (partner.countries.length > 1) return t("globe.countries.selected", { count: partner.countries.length });
  return "";
}

function Problem({ problem }: { problem: "realtime" | "profile" | "match" }) {
  if (problem === "realtime") return <Notice><Copy k="globe.err.realtime" /></Notice>;
  if (problem === "profile") return <Notice><Copy k="globe.err.profile" /></Notice>;
  return <Notice><Copy k="shared.errorGeneric" /></Notice>;
}

function FilterLabel({ k }: { k: SiteCopyKey }) {
  return <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted"><Copy k={k} /></p>;
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`rounded-full px-2 py-2 text-sm font-semibold ${on ? "bg-pink text-white" : "bg-blush text-ink"}`}>
      {children}
    </button>
  );
}

function AgeField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="field">
      <span><Resolved>{label}</Resolved></span>
      <input
        type="number"
        min={18}
        max={99}
        inputMode="numeric"
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isFinite(next)) return;
          onChange(Math.min(99, Math.max(18, Math.round(next))));
        }}
      />
    </label>
  );
}
