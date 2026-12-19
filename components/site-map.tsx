import { Copy } from "@/components/copy";
import type { SiteCopyKey } from "@/lib/site-copy";

const NODES: { id: string; kicker: SiteCopyKey; title: SiteCopyKey; line: SiteCopyKey; x: number; y: number }[] = [
  { id: "scan", kicker: "home.map.node.scan.kicker", title: "home.map.node.scan.title", line: "home.map.node.scan.line", x: 50, y: 10 },
  { id: "card", kicker: "home.map.node.card.kicker", title: "home.map.node.card.title", line: "home.map.node.card.line", x: 50, y: 28 },
  { id: "pools", kicker: "home.map.node.pools.kicker", title: "home.map.node.pools.title", line: "home.map.node.pools.line", x: 18, y: 50 },
  { id: "swipe", kicker: "home.map.node.swipe.kicker", title: "home.map.node.swipe.title", line: "home.map.node.swipe.line", x: 50, y: 50 },
  { id: "feed", kicker: "home.map.node.feed.kicker", title: "home.map.node.feed.title", line: "home.map.node.feed.line", x: 82, y: 50 },
  { id: "globe", kicker: "home.map.node.globe.kicker", title: "home.map.node.globe.title", line: "home.map.node.globe.line", x: 18, y: 74 },
  { id: "dark", kicker: "home.map.node.dark.kicker", title: "home.map.node.dark.title", line: "home.map.node.dark.line", x: 50, y: 74 },
  { id: "matches", kicker: "home.map.node.matches.kicker", title: "home.map.node.matches.title", line: "home.map.node.matches.line", x: 82, y: 74 },
];

export function SiteMap() {
  return (
    <section className="band band-ink site-map" aria-labelledby="map-title">
      <div className="wrap">
        <p className="kicker"><i /> <Copy k="home.map.kicker" /></p>
        <h2 id="map-title"><Copy k="home.map.title" /></h2>
        <p className="lede"><Copy k="home.map.lede" /></p>
        <div className="site-map-board">
          <svg className="site-map-svg" viewBox="0 0 100 100" role="img" aria-labelledby="map-title">
            <defs>
              <linearGradient id="map-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF3B77" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FF3B77" stopOpacity="0.25" />
              </linearGradient>
              <filter id="map-soft" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="0.7" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path d="M50 16 V22" className="site-map-path" />
            <path d="M50 34 V40 H18 V44" className="site-map-path" />
            <path d="M50 34 V44" className="site-map-path" />
            <path d="M50 34 V40 H82 V44" className="site-map-path" />
            <path d="M18 56 V68" className="site-map-path" />
            <path d="M50 56 V68" className="site-map-path" />
            <path d="M82 56 V68" className="site-map-path" />
            <path d="M18 80 V86 H82" className="site-map-path" />
            <path d="M50 80 V86" className="site-map-path" />
          </svg>
          <ol className="site-map-nodes">
            {NODES.map((node) => (
              <li key={node.id} className={`site-map-card site-map-card-${node.id}`} style={{ ["--x" as string]: `${node.x}%`, ["--y" as string]: `${node.y}%` }}>
                <p className="site-map-kicker"><Copy k={node.kicker} /></p>
                <strong><Copy k={node.title} /></strong>
                <span><Copy k={node.line} /></span>
              </li>
            ))}
          </ol>
        </div>
        <ul className="site-map-legend">
          <li><Copy k="home.map.legend.rate" /></li>
          <li><Copy k="home.map.legend.pools" /></li>
          <li><Copy k="home.map.legend.lounge" /></li>
        </ul>
      </div>
    </section>
  );
}
