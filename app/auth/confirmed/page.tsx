import type { Metadata } from "next";
import { EmailConfirmation } from "@/components/email-confirmation";
import { searchHasAuthError } from "@/lib/email-confirm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Email confirmed",
  robots: { index: false, follow: false },
};

export default async function AuthConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const initialError = searchHasAuthError(await searchParams);
  return <EmailConfirmation initialError={initialError} />;
}
