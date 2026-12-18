import { BellCurve } from "@/components/bell-curve";
import { EnterApp } from "@/components/enter-app";
import { METRIC_META, WEIGHTS } from "@/lib/scoring";

export default function HomePage() {
  return (
    <div className="landing">
      <header className="hero">
        <h1>
          <img className="logo" src="/chadmatch-logo.jpg" alt="Chad Match" width={1408} height={1408} />
        </h1>
        <p className="tagline">Looksmatched Dating.</p>
        <EnterApp />
      </header>

      <section className="band band-blush" aria-labelledby="scan-title">
        <div className="wrap">
          <p className="kicker"><i aria-hidden="true" /> The face scan</p>
          <h2 id="scan-title">Scored out of 10.</h2>
          <p className="lede">The live face scan is always the first card people see, and after scanning you can optionally add up to 3 extra photos to your profile.</p>
          <p className="lede">Men meet women, women meet men. Matching stays male-female so the product stays simple and clear: no preference menu, no extra onboarding, and nothing extra on screen. Men are matched with women, and women with men, in one scoring pool. The limit is a design choice. It is not a judgment on anyone’s lifestyle.</p>
          <div className="grid-2">
            <figure className="card overflow-hidden">
              <svg viewBox="20 28 360 416" role="img" aria-label="Portrait with facial landmark points.">
                <path d="M200 78C145 80 112 128 110 186C108 240 118 292 142 334C158 362 176 384 200 396C224 384 242 362 258 334C282 292 292 240 290 186C288 128 255 80 200 78Z" fill="none" stroke="#1c191b" strokeWidth="1.4" />
                <g fill="#ff2d78">
                  <circle cx="200" cy="78" r="3.2" /><circle cx="110" cy="186" r="3" /><circle cx="290" cy="186" r="3" />
                  <circle cx="166" cy="228" r="3.2" /><circle cx="234" cy="228" r="3.2" /><circle cx="200" cy="286" r="3" />
                  <circle cx="172" cy="334" r="3" /><circle cx="228" cy="334" r="3" /><circle cx="200" cy="396" r="3.4" />
                </g>
              </svg>
              <figcaption className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted"><span className="live-dot" /> 478 landmarks · live only</figcaption>
            </figure>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">A point on the curve</p>
              <p className="font-serif text-7xl leading-none">7.4<span className="ml-2 font-sans text-lg text-muted">/10 example</span></p>
              <BellCurve score={7.4} caption="Scores follow a normal curve. Yours is a point on it — not a cutoff." />
              <ul className="claims">
                <li>The scan uses MediaPipe&apos;s 478 landmarks plus blendshapes: a blink and gentle head turns confirm a real person. No government ID.</li>
                <li>Skin clarity samples the cheek and forehead for evenness, normalized for lighting. It does not score skin color.</li>
                <li>The live scan expires in 30 days. Re-scan to stay on the first card. Up to 3 extra photos can follow it.</li>
                <li>People&apos;s Rating is a separate crowd /10. It sits beside the scan and, after enough votes, blends into Looksmatch.</li>
              </ul>
              <div className="weights">
                {METRIC_META.map((metric) => (
                  <div key={metric.key}><span>{metric.label}</span><strong>{Math.round(WEIGHTS[metric.key] * 100)}%</strong></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="pool-title">
        <div className="wrap">
          <p className="kicker"><i /> Score pools</p>
          <h2 id="pool-title">Public or private, and symmetrical.</h2>
          <p className="lede">You only meet people in the same pool. Private scores are hidden on the server, including People&apos;s Rating. Your own profile always shows your numbers.</p>
          <div className="pools">
            <article className="pool"><h3>Public</h3><p>Your scan /10 and People&apos;s Rating are visible. You match with Public members.</p></article>
            <article className="pool"><h3>Private</h3><p>Others see “Private Pool · Verified.” The score still ranks Looksmatch behind the scenes, only with Private members.</p></article>
          </div>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="modes-title">
        <div className="wrap">
          <p className="kicker"><i /> How you meet</p>
          <h2 id="modes-title">Four ways through the same pool.</h2>
          <div className="modes">
            <article className="mode"><p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">01 · Looksmatch</p><h3>Auto-Match</h3><p>A blended score — face scan, ramping to 60% People&apos;s Rating at 10 votes — pairs you with nearby, opposite-gender members inside ±1.0 points. Widen it to ±2.0 if you want.</p></article>
            <article className="mode"><p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">02 · The deck</p><h3>Classic Swipe</h3><p>Pass or like. The live scan is the first photo, followed by up to 3 extras. Distance shows in approximate miles. A mutual like opens the chat.</p></article>
            <article className="mode"><p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">03 · Weekly</p><h3>Tier Drops</h3><p>Thursday 8:00 p.m., a short list. Twelve hours to lock in. Both people have to lock before Friday 8:00 a.m.</p></article>
          </div>
          <div className="modes mt-4">
            <article className="mode"><h3>People&apos;s Rating</h3><p>Slide a 1.0–10.0 rating on opposite-gender profiles. The average becomes their crowd score in the Public pool.</p></article>
            <article className="mode"><h3>Random Match</h3><p>One tap pairs you with a random admitted member of the opposite gender in your pool and opens the chat.</p></article>
            <article className="mode"><h3>Globe</h3><p>An optional spinning globe plots city clusters rounded to about 7 miles. It never shows a home pin.</p></article>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="talk-title">
        <div className="wrap">
          <p className="kicker"><i /> After the match</p>
          <h2 id="talk-title">Texts, and the lounge.</h2>
          <div className="pools">
            <article className="pool"><h3>1:1 chat</h3><p>Realtime messages, double-tap hearts, replies, and photos. Unmatch any time.</p></article>
            <article className="pool"><h3>Lounge</h3><p>A live group room for admitted members. Names, cities, and a public score pill. Hearts and replies, same as a DM.</p></article>
          </div>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="audit-title">
        <div className="wrap">
          <p className="kicker"><i /> After you meet</p>
          <h2 id="audit-title">A 7-day reality audit.</h2>
          <p className="lede">Height and weight are required, shown as feet, inches, and pounds. Seven days after a match — long enough to have met — either person can say whether height and weight were accurate, shorter or taller, lighter or heavier. You can audit at most about 60% of your eligible matches, once each. The tally shows up on profile cards.</p>
        </div>
      </section>

      <section className="band" aria-labelledby="safety-title">
        <div className="wrap">
          <p className="kicker"><i /> Safety & location privacy</p>
          <h2 id="safety-title">Close enough to meet. Never exact.</h2>
          <div className="safety-grid">
            <article className="safety"><h3>Offset pins</h3><p>Browser location is shifted by about 0.6 to 1.4 miles before it is saved. Raw GPS is never stored. Distances use a 2-mile floor, and globe pins are rounded to 0.1°.</p></article>
            <article className="safety"><h3>Live liveness</h3><p>The camera checks a real face with a blink and small head turns. That live scan is always the first photo, and it refreshes every 30 days. There is no ID upload. Up to 3 extra photos are optional.</p></article>
            <article className="safety"><h3>Symmetrical pools</h3><p>Public stays with Public. Private stays with Private. Hidden scores are masked in the database, not just in the interface.</p></article>
          </div>
        </div>
      </section>

      <footer className="wrap foot">
        <p className="font-semibold">Chad Match</p>
        <p className="muted">© {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}
