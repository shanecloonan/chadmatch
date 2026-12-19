import { HomeExampleScore } from "@/components/bell-curve";
import { Copy } from "@/components/copy";
import { EnterApp } from "@/components/enter-app";
import { HomeNav } from "@/components/home-nav";
import { Logo } from "@/components/logo";
import { SiteMap } from "@/components/site-map";
import { getServerSiteCopy } from "@/lib/site-copy-server";
import type { SiteCopyKey } from "@/lib/site-copy";

const VIDEO_STEPS: { index: SiteCopyKey; title: SiteCopyKey; detail: SiteCopyKey }[] = [
  { index: "home.video.1.index", title: "home.video.1.title", detail: "home.video.1.detail" },
  { index: "home.video.2.index", title: "home.video.2.title", detail: "home.video.2.detail" },
  { index: "home.video.3.index", title: "home.video.3.title", detail: "home.video.3.detail" },
  { index: "home.video.4.index", title: "home.video.4.title", detail: "home.video.4.detail" },
];

const CLAIMS: SiteCopyKey[] = ["home.claim.1", "home.claim.2", "home.claim.3", "home.claim.4"];

const HERO_MODES: { num: SiteCopyKey; title: SiteCopyKey; line: SiteCopyKey }[] = [
  { num: "home.hero.mode.1.num", title: "home.hero.mode.1.title", line: "home.hero.mode.1.line" },
  { num: "home.hero.mode.2.num", title: "home.hero.mode.2.title", line: "home.hero.mode.2.line" },
  { num: "home.hero.mode.3.num", title: "home.hero.mode.3.title", line: "home.hero.mode.3.line" },
  { num: "home.hero.mode.4.num", title: "home.hero.mode.4.title", line: "home.hero.mode.4.line" },
  { num: "home.hero.mode.5.num", title: "home.hero.mode.5.title", line: "home.hero.mode.5.line" },
  { num: "home.hero.mode.6.num", title: "home.hero.mode.6.title", line: "home.hero.mode.6.line" },
  { num: "home.hero.mode.7.num", title: "home.hero.mode.7.title", line: "home.hero.mode.7.line" },
];

const HERO_POINTS: { title: SiteCopyKey; line: SiteCopyKey; lead?: boolean }[] = [
  { title: "home.hero.point.1.title", line: "home.hero.point.1.line", lead: true },
  { title: "home.hero.point.2.title", line: "home.hero.point.2.line", lead: true },
  { title: "home.hero.point.3.title", line: "home.hero.point.3.line", lead: true },
  { title: "home.hero.point.4.title", line: "home.hero.point.4.line", lead: true },
  { title: "home.hero.point.5.title", line: "home.hero.point.5.line" },
  { title: "home.hero.point.6.title", line: "home.hero.point.6.line" },
  { title: "home.hero.point.7.title", line: "home.hero.point.7.line" },
  { title: "home.hero.point.8.title", line: "home.hero.point.8.line" },
];

const MATCH_MODES: { kicker: SiteCopyKey; title: SiteCopyKey; body: SiteCopyKey }[] = [
  { kicker: "home.mode.1.kicker", title: "home.mode.1.title", body: "home.mode.1.body" },
  { kicker: "home.mode.2.kicker", title: "home.mode.2.title", body: "home.mode.2.body" },
  { kicker: "home.mode.3.kicker", title: "home.mode.3.title", body: "home.mode.3.body" },
  { kicker: "home.mode.4.kicker", title: "home.mode.4.title", body: "home.mode.4.body" },
];

export default async function HomePage() {
  const year = new Date().getFullYear();
  const { t } = await getServerSiteCopy();
  return (
    <div className="landing">
      <HomeNav />
      <header className="hero">
        <h1>
          <Logo className="logo" alt={t("meta.logoAlt")} width={1408} height={1408} />
        </h1>
        <p className="tagline"><Copy k="home.hero.tagline" /></p>
        <EnterApp />
      </header>

      <section className="statement-band" aria-labelledby="hero-point-1">
        <div className="wrap">
          <ol className="statement-lead">
            {HERO_POINTS.filter((point) => point.lead).map((point, index) => (
              <li key={point.title}>
                <strong id={index === 0 ? "hero-point-1" : undefined}><Copy k={point.title} /></strong>
                <span><Copy k={point.line} /></span>
              </li>
            ))}
          </ol>
          <ul className="statement-rows">
            {HERO_POINTS.filter((point) => !point.lead).map((point) => (
              <li key={point.title}>
                <strong><Copy k={point.title} /></strong>
                <span><Copy k={point.line} /></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mode-showcase" aria-labelledby="hero-modes">
        <div className="wrap mode-showcase-inner">
          <p className="mode-showcase-kicker" id="hero-modes"><Copy k="home.hero.modes.kicker" /></p>
          <ol className="mode-list">
            {HERO_MODES.map((mode) => (
              <li key={mode.title}>
                <span className="num"><Copy k={mode.num} /></span>
                <strong><Copy k={mode.title} /></strong>
                <span><Copy k={mode.line} /></span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="scan-title">
        <div className="wrap">
          <p className="kicker"><i aria-hidden="true" /> <Copy k="home.scan.kicker" /></p>
          <h2 id="scan-title"><Copy k="home.scan.title" /></h2>
          <p className="lede"><Copy k="home.scan.lede" /></p>
          <p className="card scan-lock"><Copy k="home.scan.lock" /></p>
          <div className="grid-2">
            <figure className="card overflow-hidden">
              <ol className="space-y-4 p-6">
                {VIDEO_STEPS.map((step) => (
                  <li key={step.index} className="flex gap-3">
                    <span className="font-serif text-2xl leading-none text-pink"><Copy k={step.index} /></span>
                    <span>
                      <strong className="block text-sm"><Copy k={step.title} /></strong>
                      <span className="mt-1 block text-sm text-body"><Copy k={step.detail} /></span>
                    </span>
                  </li>
                ))}
              </ol>
              <figcaption className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted"><span className="live-dot" /> <Copy k="home.video.caption" /></figcaption>
            </figure>
            <div>
              <HomeExampleScore />
              <ul className="claims">
                {CLAIMS.map((key) => <li key={key}><Copy k={key} /></li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="pool-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.pools.kicker" /></p>
          <h2 id="pool-title"><Copy k="home.pools.title" /></h2>
          <p className="lede"><Copy k="home.pools.lede" /></p>
          <p className="lede"><Copy k="home.pools.feedNote" /></p>
          <div className="pools pools-3">
            <article className="pool">
              <h3><Copy k="home.pools.public.title" /></h3>
              <p><Copy k="home.pools.public.body" /></p>
            </article>
            <article className="pool">
              <h3><Copy k="home.pools.private.title" /></h3>
              <p><Copy k="home.pools.private.body" /></p>
            </article>
            <article className="pool">
              <h3><Copy k="home.pools.sym.title" /></h3>
              <p><Copy k="home.pools.sym.body" /></p>
            </article>
          </div>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="modes-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.modes.kicker" /></p>
          <h2 id="modes-title"><Copy k="home.modes.title" /></h2>
          <div className="modes">
            {MATCH_MODES.map((mode) => (
              <article key={mode.title} className="mode">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted"><Copy k={mode.kicker} /></p>
                <h3><Copy k={mode.title} /></h3>
                <p><Copy k={mode.body} /></p>
              </article>
            ))}
          </div>
          <p className="lede"><Copy k="home.mode.2.gate" /></p>
        </div>
      </section>

      <section className="band" aria-labelledby="globe-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.globe.kicker" /></p>
          <h2 id="globe-title"><Copy k="home.globe.title" /></h2>
          <p className="lede"><Copy k="home.globe.lede" /></p>
          <div className="pools">
            <article className="pool">
              <h3><Copy k="home.globe.anon.title" /></h3>
              <p><Copy k="home.globe.anon.body" /></p>
            </article>
            <article className="pool">
              <h3><Copy k="home.globe.face.title" /></h3>
              <p><Copy k="home.globe.face.body" /></p>
            </article>
          </div>
          <div className="cta-row cta-start">
            <a className="btn btn-primary cta" href="/globe"><Copy k="home.globe.cta" /></a>
          </div>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="feed-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.feed.kicker" /></p>
          <h2 id="feed-title"><Copy k="home.feed.title" /></h2>
          <p className="lede"><Copy k="home.feed.lede" /></p>
          <p className="lede"><Copy k="home.feed.distinct" /></p>
          <div className="cta-row cta-start">
            <a className="btn btn-primary cta" href="/rate"><Copy k="home.feed.cta" /></a>
          </div>
        </div>
      </section>

      <section className="band band-ink" aria-labelledby="dark-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.dark.kicker" /></p>
          <h2 id="dark-title"><Copy k="home.dark.title" /></h2>
          <p className="lede"><Copy k="home.dark.lede" /></p>
          <div className="pools pools-3">
            <article className="pool">
              <h3><Copy k="home.dark.anon.title" /></h3>
              <p><Copy k="home.dark.anon.body" /></p>
            </article>
            <article className="pool">
              <h3><Copy k="home.dark.reveal.title" /></h3>
              <p><Copy k="home.dark.reveal.body" /></p>
            </article>
            <article className="pool">
              <h3><Copy k="home.dark.link.title" /></h3>
              <p><Copy k="home.dark.link.body" /></p>
            </article>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="account-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.account.kicker" /></p>
          <h2 id="account-title"><Copy k="home.account.title" /></h2>
          <p className="lede"><Copy k="home.account.lede" /></p>
          <div className="pools">
            <article className="pool">
              <h3><Copy k="home.audit.title" /></h3>
              <p><Copy k="home.audit.body" /></p>
            </article>
            <article className="pool">
              <h3><Copy k="home.chat.title" /></h3>
              <p><Copy k="home.chat.body" /></p>
            </article>
          </div>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="ratings-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.ratings.kicker" /></p>
          <h2 id="ratings-title"><Copy k="home.ratings.title" /></h2>
          <p className="lede"><Copy k="home.ratings.lede" /></p>
          <div className="pools pools-3">
            <article className="pool">
              <h3><Copy k="home.ratings.members.title" /></h3>
              <p><Copy k="home.ratings.members.body" /></p>
            </article>
            <article className="pool">
              <h3><Copy k="home.ratings.public.title" /></h3>
              <p><Copy k="home.ratings.public.body" /></p>
            </article>
            <article className="pool">
              <h3><Copy k="home.ratings.post.title" /></h3>
              <p><Copy k="home.ratings.post.body" /></p>
            </article>
          </div>
        </div>
      </section>

      <section className="band band-blush" aria-labelledby="safety-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.safety.kicker" /></p>
          <h2 id="safety-title"><Copy k="home.safety.title" /></h2>
          <div className="safety-grid">
            <article className="safety">
              <h3><Copy k="home.safety.fuzz.title" /></h3>
              <p><Copy k="home.safety.fuzz.body" /></p>
            </article>
            <article className="safety">
              <h3><Copy k="home.safety.floor.title" /></h3>
              <p><Copy k="home.safety.floor.body" /></p>
            </article>
            <article className="safety">
              <h3><Copy k="home.safety.coords.title" /></h3>
              <p><Copy k="home.safety.coords.body" /></p>
            </article>
            <article className="safety">
              <h3><Copy k="home.safety.storage.title" /></h3>
              <p><Copy k="home.safety.storage.body" /></p>
            </article>
          </div>
        </div>
      </section>

      <section className="quote-callout" aria-labelledby="quote-callout">
        <div className="wrap">
          <p id="quote-callout" className="hero-quote"><Copy k="home.hero.quote" /></p>
        </div>
      </section>

      <SiteMap />

      <section className="band closing" aria-labelledby="close-title">
        <div className="wrap">
          <p className="kicker"><i /> <Copy k="home.close.kicker" /></p>
          <h2 id="close-title"><Copy k="home.close.title" /></h2>
          <p className="lede"><Copy k="home.close.lede" /></p>
          <EnterApp />
        </div>
      </section>

      <footer className="wrap foot">
        <p className="font-semibold"><Copy k="home.footer.brand" /></p>
        <p className="muted"><Copy k="home.footer.rights" vars={{ year }} /></p>
      </footer>
      <section className="wrap disclosures" aria-labelledby="disclosures-title">
        <h2 id="disclosures-title"><Copy k="home.disclosures.title" /></h2>
        <p><Copy k="home.disclosures.independent" /></p>
        <p><Copy k="home.disclosures.affiliation" /></p>
        <p><Copy k="home.disclosures.liability" /></p>
        <p><Copy k="home.disclosures.age" /></p>
      </section>
    </div>
  );
}
