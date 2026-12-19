import type { Metadata } from "next";
import { getServerSiteCopy } from "@/lib/site-copy-server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerSiteCopy();
  return { title: t("globe.title") };
}

export default function GlobeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
