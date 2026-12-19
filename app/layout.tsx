import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import { RatingGate } from "@/components/rating-gate";
import { SiteCopyProvider } from "@/components/SiteCopyProvider";
import { getServerSiteCopy } from "@/lib/site-copy-server";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument" });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerSiteCopy();
  const title = t("meta.title");
  const description = t("meta.description");
  const socialTitle = t("meta.socialTitle");
  const socialDescription = t("meta.socialDescription");
  return {
    metadataBase: new URL("https://ratingmatch.com"),
    title: { default: title, template: t("meta.titleTemplate") },
    description,
    applicationName: title,
    icons: {
      icon: [{ url: "/x10-logo.svg", type: "image/svg+xml" }],
      apple: [{ url: "/x10-logo.jpg" }],
    },
    openGraph: {
      title: socialTitle,
      description: socialDescription,
      url: "https://ratingmatch.com/",
      siteName: title,
      images: [{ url: "/x10-logo.jpg", alt: t("meta.logoAlt") }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: socialDescription,
      images: ["/x10-logo.jpg"],
    },
  };
}

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const copy = await getServerSiteCopy();
  return (
    <html lang="en">
      <body className={`${sans.variable} ${serif.variable} ${sans.className}`}>
        <SiteCopyProvider initialOverrides={copy.overrides} initialReplacements={copy.replacements}>
          <AuthProvider>
            <RatingGate>{children}</RatingGate>
          </AuthProvider>
        </SiteCopyProvider>
      </body>
    </html>
  );
}
