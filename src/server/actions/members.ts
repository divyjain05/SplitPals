"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type FormState = { ok?: boolean; error?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parse(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const emailRaw = String(formData.get("email") ?? "").trim();
  const email = emailRaw === "" ? null : emailRaw.toLowerCase();
  return { name, email };
}

// Every action re-verifies the user: Server Actions are reachable by direct
// POST, not just through the UI (Next.js docs). RLS is the backstop.
async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function addContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "You are not signed in." };

  const { name, email } = parse(formData);
  if (!name) return { error: "Name is required." };
  if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

  const { error } = await supabase.from("contacts").insert({ owner_id: user.id, name, email });
  if (error) {
    if (error.code === "23505") return { error: "You already have someone with that email." };
    return { error: error.message };
  }

  revalidatePath("/members");
  return { ok: true };
}

export async function updateContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: "You are not signed in." };

  const id = String(formData.get("id") ?? "");
  const { name, email } = parse(formData);
  if (!id) return { error: "Missing contact id." };
  if (!name) return { error: "Name is required." };
  if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

  const { error } = await supabase
    .from("contacts")
    .update({ name, email })
    .eq("id", id)
    .eq("owner_id", user.id);
  if (error) {
    if (error.code === "23505") return { error: "You already have someone with that email." };
    return { error: error.message };
  }

  revalidatePath("/members");
  return { ok: true };
}

export async function deleteContact(formData: FormData): Promise<void> {
  const { supabase, user } = await requireUser();
  if (!user) return;

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await supabase.from("contacts").delete().eq("id", id).eq("owner_id", user.id);
  revalidatePath("/members");
}
