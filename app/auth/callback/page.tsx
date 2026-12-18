import type { Metadata } from "next";
import { EmailConfirmation } from "@/components/email-confirmation";
import { searchHasAuthError } from "@/lib/email-confirm";
import { getServerSiteCopy } from "@/lib/site-copy-server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerSiteCopy();
  return {
    title: t("auth.meta.confirming"),
    robots: { index: false, follow: false },
  };
}

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const initialError = searchHasAuthError(await searchParams);
  return <EmailConfirmation initialError={initialError} />;
}
