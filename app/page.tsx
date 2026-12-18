import { BellCurve } from "@/components/bell-curve";
import { EnterApp } from "@/components/enter-app";

const MEN_AND_WOMEN =
  "Men meet women, women meet men. Matching stays male-female so the product stays simple and clear: no preference menu, no extra onboarding, and nothing extra on screen. Men are matched with women, and women with men, in one scoring pool. The limit is a design choice. It is not a judgment on anyone’s lifestyle.";

const VIDEO_STEPS = [
  ["01", "Look straight", "Five seconds, facing the camera."],
  ["02", "Turn left", "A slight turn is enough."],
  ["03", "Turn right", "Come back through center."],
  ["04", "Smile", "A natural smile and a slight nod."],
] as const;

export default function HomePage() {
  return (
    <div className="landing">
      <header className="hero">
        <h1>
          <img className="logo" src="/chadmatch-logo.jpg" alt="Rating Match" width={1408} height={1408} />
        </h1>
        <p className="tagline">Looksmatched Dating.</p>
        <EnterApp />
        <ul className="strip">
          <li><strong>Live video</strong><span>A guided 20-second camera clip, refreshed every 30 days.</span></li>
          <li><strong>Card #1</strong><span>That clip stays locked as the first card when you swipe.</span></li>
          <li><strong>Rated /10</strong><span>People&apos;s Rating, starting from one equal-weight vote.</span></li>
          <li><strong>After Dark</strong><span>An opt-in casual pool, kept non-explicit.</span></li>
        </ul>
      </header>

      <section className="band band-blush" aria-labelledby="scan-title">
        <div className="wrap">
          <p className="kicker"><i aria-hidden="true" /> Standardized live video check</p>
          <h2 id="scan-title">People&apos;s Rating, out of 10.</h2>
          <p className="lede">A guided 20-second structured camera clip — look straight, turn left, turn right, smile — stays locked as Card #1. Refresh it every 30 days. No old uploads, and no filters.</p>
          <div className="grid-2">
            <figure className="card overflow-hidden">
              <ol className="space-y-4 p-6">
                {VIDEO_STEPS.map(([index, title, detail]) => (
                  <li key={index} className="flex gap-3">
                    <span className="font-serif text-2xl leading-none text-pink">{index}</span>
                    <span>
                      <strong className="block text-sm">{title}</strong>
                      <span className="mt-1 block text-sm text-body">{detail}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <figcaption className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted"><span className="live-dot" /> Card #1 · 20 seconds · 30 days</figcaption>
            </figure>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">A point on the curve</p>
              <p className="font-serif text-7xl leading-none">7.4<span className="ml-2 font-sans text-lg text-muted">/10 example</span></p>
              <BellCurve score={7.4} caption="People's Ratings follow a normal curve." />
              <ul className="claims">
                <li>Set your starting rating out of 10 when you create your profile (counts as 1 normal vote).</li>
                <li>Real community votes out of 10 continuously refine your score over time.</li>
                <li>Shown publicly or kept hidden in symmetrical Public and Private pools.</li>
                <li>Powers your looksmatch band automatically — no AI guesswork.</li>
              </ul>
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
              <p>Your People&apos;s Rating /10 is visible on your card, and you see everyone else&apos;s rating too. Public cards also show a public Yes / No count of how many people liked or passed.</p>
            </article>
            <article className="pool">
              <h3>Private</h3>
              <p>Your rating stays hidden from other members, and Yes / No counts stay hidden too. It is used only behind the scenes to keep your matches in your looksmatch band.</p>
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
              <p>People&apos;s Rating /10 pairs you with nearby, opposite-gender members inside a ±1.0 looksmatch band. Widen it to ±2.0 if you want. Your starting rating counts as one vote, and later votes keep the same weight.</p>
            </article>
            <article className="mode">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">02 · The deck</p>
              <h3>Classic Swipe</h3>
              <p>Pass or like. The live video is Card #1, followed by up to 3 optional photos. Distance shows in approximate miles. A mutual like opens the chat.</p>
            </article>
            <article className="mode">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">03 · The crowd</p>
              <h3>People&apos;s Rating</h3>
              <p>Slide a 1.0–10.0 rating on opposite-gender profiles. Each vote, including their starting rating, has equal weight. In the Public pool the average sits on the card.</p>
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
          <p className="lede">After Dark is opt-in and fully separate from the main dating deck. It is non-explicit: vibe and chemistry, no nudity. People&apos;s Rating /10 is the score in this pool.</p>
          <div className="pools pools-3">
            <article className="pool">
              <h3>Anonymous</h3>
              <p>You show an alias, a short headline, and an optional non-explicit photo. Your name and live video stay off the card.</p>
            </article>
            <article className="pool">
              <h3>Mutual reveal</h3>
              <p>A match can tap Reveal Face Card. Nothing from the main profile opens until both of you do. Then the live video, bio, height, weight, and People&apos;s Rating unlock.</p>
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
              <p>Realtime 1:1 messages, with replies and photos, and unmatch any time. The site-wide Lounge is a live room for admitted members: names and cities, with the same hearts and replies as a DM.</p>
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
              <p>Live videos, extra photos, and After Dark vibe photos live in a private bucket. They open only through short-lived signed URLs.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="band closing" aria-labelledby="close-title">
        <div className="wrap">
          <p className="kicker"><i /> Rating Match</p>
          <h2 id="close-title">Looksmatched Dating.</h2>
          <p className="lede">A People&apos;s Rating out of 10, a 20-second live video, and a casual pool when you want one.</p>
          <EnterApp />
        </div>
      </section>

      <footer className="wrap foot">
        <p className="font-semibold">Rating Match</p>
        <p className="muted">© {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}
