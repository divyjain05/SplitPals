import Link from "next/link";
import { signup } from "@/app/(auth)/actions";
import { Logo } from "@/components/brand/logo";
import { GoogleButton } from "@/features/auth/google-button";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <Logo className="mx-auto mb-3 block h-11 w-11" />
          <h1 className="text-xl font-bold">Create your account</h1>
          <p className="mt-1 text-sm text-muted">Start splitting with friends</p>
        </div>

        <GoogleButton label="Sign up with Google" />
        <div className="my-5 flex items-center gap-3 text-xs text-muted">
          <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
        </div>

        <form action={signup} className="space-y-4">
          <div>
            <label htmlFor="name" className="label">
              Name
            </label>
            <input id="name" name="name" type="text" required autoComplete="name" className="field" />
          </div>
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input id="email" name="email" type="email" required autoComplete="email" className="field" />
          </div>
          <div>
            <label htmlFor="password" className="label">
              Password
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
          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}
          <button type="submit" className="btn-primary w-full">
            Sign up
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
