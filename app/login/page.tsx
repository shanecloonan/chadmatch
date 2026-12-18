import { redirect } from "next/navigation";
import { safeInternalPath } from "@/lib/navigate";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeInternalPath(typeof params.next === "string" ? params.next : undefined);
  const query = new URLSearchParams({ mode: "signin" });
  if (next) query.set("next", next);
  redirect(`/auth?${query.toString()}`);
}
