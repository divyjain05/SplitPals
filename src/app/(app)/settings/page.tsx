import { signOut } from "@/app/(auth)/actions";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/features/settings/profile-form";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email, currency, country, timezone")
    .eq("id", user?.id ?? "")
    .maybeSingle();

  const p = (profile ?? {}) as {
    name?: string;
    email?: string;
    currency?: string;
    country?: string | null;
    timezone?: string | null;
  };
  const name = p.name ?? "";
  const email = p.email ?? user?.email ?? "";
  const currency = p.currency ?? "INR";
  const country = p.country ?? "";
  const timezone = p.timezone ?? "";

  // Full IANA zone list from the runtime; fall back to a small set if unsupported.
  const supported = (Intl as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf;
  const timezones = supported
    ? supported("timeZone")
    : ["Asia/Kolkata", "UTC", "America/New_York", "Europe/London", "Asia/Dubai", "Asia/Singapore"];

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <h1 className="mb-6 text-2xl font-bold">Settings</h1>

      <section className="card mb-6 p-5">
        <div className="mb-5 flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent/30 text-xl font-bold text-primary-dark">
            {(name || email || "?").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{name || "Your name"}</p>
            <p className="truncate text-sm text-muted">{email}</p>
          </div>
        </div>
        <ProfileForm
          initialName={name}
          currency={currency}
          country={country}
          timezone={timezone}
          timezones={timezones}
        />
      </section>

      <form action={signOut}>
        <button
          type="submit"
          className="btn-ghost w-full border-red-200 text-red-600 hover:bg-red-50"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}
