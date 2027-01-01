import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { updatePassword } from "@/app/(auth)/actions";
import { Logo } from "@/components/brand/logo";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <Logo className="mx-auto mb-3 block h-11 w-11" />
          <h1 className="text-xl font-bold">Set a new password</h1>
        </div>

        {!user ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-muted">This reset link is invalid or has expired.</p>
            <Link href="/forgot-password" className="btn-primary w-full">
              Request a new link
            </Link>
          </div>
        ) : (
          <form action={updatePassword} className="space-y-4">
            <div>
              <label htmlFor="password" className="label">
                New password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="confirm" className="label">
                Confirm password
              </label>
              <input
                id="confirm"
                name="confirm"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className="field"
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            ) : null}
            <button type="submit" className="btn-primary w-full">
              Update password
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
