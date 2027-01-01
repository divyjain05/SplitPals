"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPasswordResetEmail } from "@/lib/email";

export async function login(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function signup(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
    options: { data: { name: String(formData.get("name")) } },
  });
  if (error) redirect(`/signup?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=/` },
  });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  // Server-side signInWithOAuth returns the provider URL (and sets the PKCE
  // verifier cookie); send the user there to continue with Google.
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) redirect("/forgot-password?error=Enter+your+email+address");

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;

  // generateLink succeeds only for a real account, so nothing is sent for an
  // unknown email. We always show the same neutral confirmation (below) either
  // way, so the page never reveals who is registered. The link goes via our own
  // Gmail SMTP — Supabase's Auth SMTP isn't configured.
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
    const tokenHash = data?.properties?.hashed_token;
    if (!error && tokenHash) {
      const link = `${origin}/auth/callback?token_hash=${tokenHash}&type=recovery&next=/reset-password`;
      await sendPasswordResetEmail({ to: email, link });
    }
  } catch (err) {
    console.error("[auth] password reset request failed", err);
  }

  redirect("/forgot-password?sent=1");
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 6) redirect("/reset-password?error=Password+must+be+at+least+6+characters");
  if (password !== confirm) redirect("/reset-password?error=Passwords+do+not+match");

  // Requires the recovery session set by /auth/callback; updateUser fails without it.
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect(`/reset-password?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/", "layout");
  redirect("/login?reset=1");
}
