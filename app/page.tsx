import { BellCurve } from "@/components/bell-curve";
import { EnterApp } from "@/components/enter-app";
import { METRIC_META, WEIGHTS } from "@/lib/scoring";

const MEN_AND_WOMEN =
  "Men meet women, women meet men. Matching stays male-female so the product stays simple and clear: no preference menu, no extra onboarding, and nothing extra on screen. Men are matched with women, and women with men, in one scoring pool. The limit is a design choice. It is not a judgment on anyone’s lifestyle.";

export default function HomePage() {
  return (
    <div className="landing">
      <header className="hero">
        <h1>
          <img className="logo" src="/chadmatch-logo.jpg" alt="Chad Match" width={1408} height={1408} />
        </h1>
        <p className="tagline">Looksmatched Dating.</p>
        <EnterApp />
        <ul className="strip">
          <li><strong>Live scan</strong><span>A real-time camera portrait, refreshed every 30 days.</span></li>
          <li><strong>Card #1</strong><span>That scan stays locked as the first photo when you swipe.</span></li>
          <li><strong>Scored /10</strong><span>Face Scan beside a separate People&apos;s Rating.</span></li>
          <li><strong>After Dark</strong><span>An opt-in casual pool, kept non-explicit.</span></li>
        </ul>
      </header>

      <section className="band band-blush" aria-labelledby="scan-title">
        <div className="wrap">
          <p className="kicker"><i aria-hidden="true" /> Live face scan</p>
          <h2 id="scan-title">Scored out of 10.</h2>
          <p className="lede">The portrait is a real-time camera scan. No filters, and no old uploads in the first slot. It stays locked as Card #1 for 30 days, and you can add up to 3 optional profile photos after it.</p>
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
              <figcaption className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted"><span className="live-dot" /> Card #1 · live camera · 30 days</figcaption>
            </figure>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">A point on the curve</p>
              <p className="font-serif text-7xl leading-none">7.4<span className="ml-2 font-sans text-lg text-muted">/10 example</span></p>
              <BellCurve score={7.4} caption="Scores follow a normal curve. Yours is a point on it — not a cutoff." />
              <ul className="claims">
                <li>The scan uses MediaPipe&apos;s 478 landmarks plus blendshapes: a blink and gentle head turns confirm a real person. No government ID.</li>
                <li>It is a live camera frame. No filters, and Card #1 is never a photo from your camera roll.</li>
                <li>Skin clarity samples the cheek and forehead for evenness, normalized for lighting. It does not score skin color.</li>
                <li>The live scan stays locked as Card #1 and expires in 30 days. Re-scan to keep that slot. Up to 3 optional photos can follow it.</li>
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
          <h2 id="pool-title">Public · Private · Symmetrical.</h2>
          <p className="lede">Three rules, same weight. Your own profile always shows your numbers. Everyone else follows the pool you picked.</p>
          <div className="pools pools-3">
            <article className="pool">
              <h3>Public</h3>
              <p>Your Face Scan and People&apos;s Rating /10 are visible on your card, and you see everyone else&apos;s scores too.</p>
            </article>
            <article className="pool">
              <h3>Private</h3>
              <p>Your score stays hidden from other members. It is used only behind the scenes to keep your matches in your looksmatch band.</p>
            </article>
            <article className="pool">
              <h3>Symmetrical</h3>
              <p>Both pools follow the exact same rule on both sides. Public members only see and match with Public members, and Private members only see and match with Private members. Nobody can hide their own score while looking at yours.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="modes-title">
        <div className="wrap">
          <p className="kicker"><i /> How you match</p>
          <h2 id="modes-title">Six ways through the same pool.</h2>
          <div className="modes">
            <article className="mode">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">01 · Looksmatch</p>
              <h3>Auto-Match</h3>
              <p>A confidence-weighted blend of Face Scan and People&apos;s Rating pairs you with nearby, opposite-gender members inside a ±1.0 looksmatch band. Widen it to ±2.0 if you want. The blend moves to 60% People&apos;s Rating once someone has 10 votes.</p>
            </article>
            <article className="mode">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">02 · The deck</p>
              <h3>Classic Swipe</h3>
              <p>Pass or like. The live scan is Card #1, followed by up to 3 optional photos. Distance shows in approximate miles. A mutual like opens the chat.</p>
            </article>
            <article className="mode">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">03 · The crowd</p>
              <h3>People&apos;s Rating</h3>
              <p>Slide a 1.0–10.0 rating on opposite-gender profiles. The average becomes their crowd /10 and, in the Public pool, sits on the card next to the scan.</p>
            </article>
            <article className="mode">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">04 · Weekly</p>
              <h3>Tier Drops</h3>
              <p>Thursday 8:00 p.m., a short list of the highest-rated people in your tier. Twelve hours to lock in. Both people have to lock before Friday 8:00 a.m.</p>
            </article>
            <article className="mode">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">05 · One tap</p>
              <h3>Random Match</h3>
              <p>One tap pairs you with a random admitted member of the opposite gender in your pool and opens the chat.</p>
            </article>
            <article className="mode">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">06 · The map</p>
              <h3>3D Globe View</h3>
              <p>An optional spinning globe plots city clusters rounded to about 7 miles. It never shows a home pin.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="band band-ink" aria-labelledby="dark-title">
        <div className="wrap">
          <p className="kicker"><i /> After Dark</p>
          <h2 id="dark-title">A casual pool, on its own.</h2>
          <p className="lede">After Dark is opt-in and fully separate from the main dating deck. It is non-explicit: vibe and chemistry, no nudity. People&apos;s Rating /10 is the only score. There is no AI score in this pool.</p>
          <div className="pools pools-3">
            <article className="pool">
              <h3>Anonymous</h3>
              <p>You show an alias, a short headline, and an optional non-explicit photo. Your name and live scan stay off the card.</p>
            </article>
            <article className="pool">
              <h3>Mutual reveal</h3>
              <p>A match can tap Reveal Face Card. Nothing from the main profile opens until both of you do. Then the face scan, bio, height, weight, and public scores unlock.</p>
            </article>
            <article className="pool">
              <h3>Link it</h3>
              <p>Turn on the After Dark button and your normal profile card carries a pill. It previews the casual card only — alias, vibe photo, headline, and People&apos;s Rating /10.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="account-title">
        <div className="wrap">
          <p className="kicker"><i /> Accountability & community</p>
          <h2 id="account-title">After you meet, the record stays honest.</h2>
          <p className="lede">{MEN_AND_WOMEN}</p>
          <div className="pools">
            <article className="pool">
              <h3>7-Day Reality Audit</h3>
              <p>Height and weight are required, shown as feet, inches, and pounds. Seven days after a match — long enough to have met — either person can say whether height and weight were accurate, shorter or taller, lighter or heavier. You can audit at most about 60% of your eligible matches, once each. The tally shows up on profile cards.</p>
            </article>
            <article className="pool">
              <h3>Chat & Lounge</h3>
              <p>Realtime 1:1 messages, with replies and photos, and unmatch any time. The site-wide Lounge is a live room for admitted members: names, cities, and a public score pill, with the same hearts and replies as a DM.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="safety-title">
        <div className="wrap">
          <p className="kicker"><i /> Safety & location privacy</p>
          <h2 id="safety-title">Close enough to meet. Never exact.</h2>
          <div className="safety-grid">
            <article className="safety">
              <h3>~1 mile fuzz</h3>
              <p>Browser location is shifted by about a mile — roughly 0.6 to 1.4 miles — before it is saved. The pin on file is never your raw GPS.</p>
            </article>
            <article className="safety">
              <h3>2-mile floor</h3>
              <p>Distance on a card never shows closer than 2 miles. Near or far, the number stays approximate.</p>
            </article>
            <article className="safety">
              <h3>No raw coordinates</h3>
              <p>Other members never receive your coordinates. Globe pins are rounded to about 7 miles, and home is not a dot.</p>
            </article>
            <article className="safety">
              <h3>Signed storage</h3>
              <p>Scan portraits, extra photos, and After Dark vibe photos live in a private bucket. They open only through short-lived signed URLs.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="band closing" aria-labelledby="close-title">
        <div className="wrap">
          <p className="kicker"><i /> Chad Match</p>
          <h2 id="close-title">Looksmatched Dating.</h2>
          <p className="lede">A live scan out of 10, a crowd rating beside it, and a casual pool when you want one.</p>
          <EnterApp />
        </div>
      </section>

      <footer className="wrap foot">
        <p className="font-semibold">Chad Match</p>
        <p className="muted">© {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}
