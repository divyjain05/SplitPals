import Link from "next/link";
import { requestPasswordReset } from "@/app/(auth)/actions";
import { Logo } from "@/components/brand/logo";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; sent?: string }>;
}) {
  const { error, sent } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <Logo className="mx-auto mb-3 block h-11 w-11" />
          <h1 className="text-xl font-bold">Reset your password</h1>
          <p className="mt-1 text-sm text-muted">We&apos;ll email you a link to set a new one.</p>
        </div>

        {sent ? (
          <div className="rounded-xl border border-line bg-canvas p-4 text-sm text-ink">
            If an account exists for that email, a reset link is on its way. Check your inbox (and spam).
          </div>
        ) : (
          <form action={requestPasswordReset} className="space-y-4">
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input id="email" name="email" type="email" required autoComplete="email" className="field" />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            ) : null}
            <button type="submit" className="btn-primary w-full">
              Send reset link
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          <Link href="/login" className="font-medium text-primary-dark hover:underline">
            Back to log in
          </Link>
        </p>
      </div>
    </main>
  );
}
