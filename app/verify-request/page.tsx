import { getI18n } from "@/lib/i18n/server";
import Link from "next/link";
import AuthNavigationForm from "@/components/auth-navigation-form";
import { EMAIL_PROVIDER_ID } from "@/lib/auth";

export async function generateMetadata() {
  const { t } = await getI18n();
  return {
    title: t("Check your email - OpenReply"),
    description: t("A sign-in code was sent to your email."),
  };
}

async function verifyCode(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const token = String(formData.get("code") ?? "").trim().toLowerCase();
  if (!email || !/^[a-f0-9]{32}$/.test(token)) return "/verify-request?invalid=1";

  const params = new URLSearchParams({ email, token });
  return `/api/auth/callback/${EMAIL_PROVIDER_ID}?${params}`;
}

export default async function VerifyRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ invalid?: string }>;
}) {
  const { invalid } = await searchParams;
  const { t } = await getI18n();
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-foreground">
            OpenReply
          </h1>
        </div>

        <div className="panel rounded p-8 text-center">
          <h2 className="text-lg font-semibold mb-2">{t("Check your email")}</h2>
          <p className="text-sm text-muted">
            {t("Copy the sign-in code from your email, then return here to paste it.")}
          </p>
          <AuthNavigationForm submit={verifyCode} className="mt-6 space-y-4 text-left">
            <label className="block text-sm">
              {t("Work email")}
              <input name="email" type="email" autoComplete="email" required className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-base" />
            </label>
            <label className="block text-sm">
              {t("Sign-in code")}
              <input name="code" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} required className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-base" />
            </label>
            {invalid === "1" && <p role="alert" className="text-sm">{t("Enter your email and the full code.")}</p>}
            <button type="submit" className="w-full rounded bg-foreground px-3 py-2 font-semibold text-background">
              {t("Sign in")}
            </button>
          </AuthNavigationForm>
          <p className="mt-6 text-sm">
            <Link href="/login" className="text-accent hover:underline">
              {t("Back to sign in")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
