import type { User as SbUser } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import type { AuthAdapter, OAuthProvider, Session, User, UserAdapter } from "../types";

interface ProfileRow {
  id: string; email: string; name: string; avatar_url: string | null; plan: User["plan"]; role: User["role"];
  status: User["status"]; credits: number; referral_code: string; onboarding: User["onboarding"]; created_at: string;
}

function toUser(p: ProfileRow, emailVerified: boolean): User {
  return {
    id: p.id, email: p.email, name: p.name, avatarUrl: p.avatar_url ?? undefined, plan: p.plan,
    emailVerified, role: p.role, createdAt: p.created_at, onboarding: p.onboarding, credits: p.credits,
    referralCode: p.referral_code, status: p.status,
  };
}

function readable(e: { message: string }): Error {
  const m = e.message.toLowerCase();
  if (m.includes("invalid login credentials")) return new Error("Incorrect email or password.");
  if (m.includes("already registered")) return new Error("An account with that email already exists.");
  if (m.includes("email not confirmed")) return new Error("Please confirm your email first, then sign in.");
  return new Error(e.message);
}

function needConfig(): void {
  if (!supabaseConfigured) throw new Error("The app is not connected to its database yet.");
}

async function getProfile(id: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load your profile. Please try again.");
  return (data as ProfileRow | null) ?? null;
}

async function loadUser(u: SbUser): Promise<User> {
  const p = await getProfile(u.id);
  if (!p) throw new Error("Could not load your profile. Please try again.");
  return toUser(p, Boolean(u.email_confirmed_at));
}

const origin = (): string => window.location.origin + "/";

export const supabaseAuth: AuthAdapter = {
  async changePassword(current, next) {
    needConfig();
    if (next.length < 8) throw new Error("Password must be at least 8 characters.");
    const { data: u } = await supabase.auth.getUser();
    const email = u.user?.email;
    if (!email) throw new Error("Please sign in again to change your password.");
    const { error: e1 } = await supabase.auth.signInWithPassword({ email, password: current });
    if (e1) throw new Error("Your current password is incorrect.");
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) throw readable(error);
  },
  async signUp({ name, email, password }) {
    try { localStorage.setItem("lumorama-after-auth", String(Date.now())); } catch { /* storage unavailable */ }
    needConfig();
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { data: { name }, emailRedirectTo: origin() },
    });
    if (error) throw readable(error);
    if (!data.session || !data.user) throw new Error("Check your email to confirm your account, then sign in.");
    return { user: await loadUser(data.user), token: data.session.access_token };
  },
  async signIn({ email, password }) {
    needConfig();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw readable(error);
    const user = await loadUser(data.user);
    if (user.status === "suspended") {
      await supabase.auth.signOut();
      throw new Error("This account is suspended. Contact support.");
    }
    return { user, token: data.session.access_token };
  },
  async signInWithOAuth(provider: OAuthProvider) {
    try { localStorage.setItem("lumorama-after-auth", String(Date.now())); } catch { /* storage unavailable */ }
    needConfig();
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: origin() } });
    if (error) throw new Error("Sign-in with " + provider + " is not set up yet.");
    return new Promise<Session>(() => {});
  },
  async signOut() {
    await supabase.auth.signOut();
  },
  async getSession() {
    if (!supabaseConfigured) return null;
    const { data } = await supabase.auth.getSession();
    if (!data.session) return null;
    try {
      return { user: await loadUser(data.session.user), token: data.session.access_token };
    } catch {
      return null;
    }
  },
  async requestPasswordReset(email) {
    if (!supabaseConfigured) return;
    try { localStorage.setItem("lumorama-reset", String(Date.now())); } catch { /* storage unavailable */ }
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: origin() });
  },
  async resetPassword(_token, newPassword) {
    needConfig();
    if (newPassword.length < 8) throw new Error("Password must be at least 8 characters.");
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new Error("This reset link is invalid or has expired.");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw readable(error);
  },
  async verifyEmail() {
    needConfig();
    const { data } = await supabase.auth.getUser();
    if (!data.user?.email_confirmed_at) throw new Error("This verification link is invalid or has expired.");
  },
  async resendVerification() {
    needConfig();
    const { data } = await supabase.auth.getSession();
    const email = data.session?.user.email;
    if (!email) throw new Error("Sign in first, then resend the verification email.");
    const { error } = await supabase.auth.resend({ type: "signup", email });
    if (error) throw readable(error);
  },
};

export const supabaseUsers: UserAdapter = {
  async getById(id) {
    needConfig();
    const p = await getProfile(id);
    return p ? toUser(p, true) : null;
  },
  async update(id, patch) {
    needConfig();
    const blocked = (["email", "credits", "status", "plan"] as const).filter((k) => patch[k] !== undefined);
    if (blocked.length) throw new Error("Changing " + blocked.join(", ") + " needs the server and is not available yet.");
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.avatarUrl !== undefined) row.avatar_url = patch.avatarUrl;
    if (patch.onboarding !== undefined) row.onboarding = patch.onboarding;
    if (Object.keys(row).length === 0) {
      const p = await getProfile(id);
      if (!p) throw new Error("User not found");
      return toUser(p, true);
    }
    const { data, error } = await supabase.from("profiles").update(row).eq("id", id).select("*").single();
    if (error || !data) throw new Error(error?.message ?? "Could not save your changes.");
    return toUser(data as ProfileRow, true);
  },
  async list() {
    needConfig();
    const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data as ProfileRow[]).map((p) => toUser(p, true));
  },
  async deleteAccount() {
    needConfig();
    const { data: auth } = await supabase.auth.getSession();
    const uid = auth.session?.user.id;
    if (!uid) throw new Error("Please log in again, then delete your account.");
    // Make sure the account can be deleted before any file is removed.
    const check = await supabase.rpc("delete_my_account", { dry_run: true });
    if (check.error) throw new Error(`Nothing was deleted: ${check.error.message}`);
    const files = supabase.storage.from("assets");
    for (;;) {
      const list = await files.list(uid, { limit: 100 });
      if (list.error) throw new Error(`Could not read your files: ${list.error.message}`);
      if (!list.data.length) break;
      const removed = await files.remove(list.data.map((f) => `${uid}/${f.name}`));
      if (removed.error || !removed.data.length) throw new Error("Could not remove your files. Your account was not deleted.");
    }
    const done = await supabase.rpc("delete_my_account", { dry_run: false });
    if (done.error) throw new Error(`Your files were removed but the account was not: ${done.error.message}`);
    await supabase.auth.signOut({ scope: "local" });
  },
};
