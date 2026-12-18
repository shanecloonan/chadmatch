import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument" });

export const metadata: Metadata = {
  metadataBase: new URL("https://ratingmatch.com"),
  title: { default: "Rating Match", template: "%s · Rating Match" },
  description:
    "Rating Match is looksmatched dating. A People's Rating out of 10, a 20-second live video check, and looksmatch within ±1.0. Men meet women. Public or Private pools, approximate distance, a 7-day height and weight reality audit, and an opt-in non-explicit After Dark pool.",
  applicationName: "Rating Match",
  icons: {
    icon: [{ url: "/chadmatch-logo.jpg", type: "image/jpeg" }],
    apple: [{ url: "/chadmatch-logo.jpg" }],
  },
  openGraph: {
    title: "Rating Match",
    description: "A People's Rating out of 10. Looksmatch with people who rate next to you.",
    url: "https://ratingmatch.com/",
    siteName: "Rating Match",
    images: [{ url: "/chadmatch-logo.jpg", alt: "Rating Match" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rating Match",
    description: "A People's Rating out of 10. Looksmatch with people who rate next to you.",
    images: ["/chadmatch-logo.jpg"],
  },
};

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${serif.variable} ${sans.className}`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
