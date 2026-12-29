import { avatar } from "@/config/media";
import type { AuthAdapter, OAuthProvider, Session, User, UserAdapter } from "../types";
import { daysAgo, delay, load, makeId, nowIso, save } from "./store";

const emptyPrefs = { goals: [], platforms: [], styles: [], completed: false };

const seedUsers = (): User[] => [
  { id: "u_demo", email: "demo@lumora.example", name: "Alex Rivera", avatarUrl: avatar("alex"), plan: "pro", emailVerified: true, role: "admin", createdAt: daysAgo(210), onboarding: { goals: ["Social posts"], platforms: ["Instagram"], styles: ["Minimal"], completed: true }, credits: 12, referralCode: "ALEX-7F3K", status: "active" },
  ...["Sam Patel", "Jordan Lee", "Noor Hassan", "Chloe Martin", "Ravi Singh", "Elena Petrova", "Tomás Silva", "Mia Chen", "Omar Farouk", "Lucy Brown"].map<User>((name, i) => ({
    id: `u_${i + 1}`, email: `${name.split(" ")[0].toLowerCase()}@example.com`, name, avatarUrl: avatar(name), plan: i % 3 === 0 ? "pro" : i % 5 === 0 ? "team" : "free",
    emailVerified: i % 4 !== 3, role: "user", createdAt: daysAgo(10 + i * 21), onboarding: emptyPrefs, credits: i, referralCode: `REF-${1000 + i}`, status: i === 8 ? "suspended" : "active",
  })),
];

const users = (): User[] => load<User[]>("users", seedUsers);
const SESSION_KEY = "session";
const PASSWORDS_KEY = "passwords";

function makeSession(user: User): Session {
  const s = { user, token: makeId("tok") };
  save(SESSION_KEY, s);
  return s;
}

export const mockAuth: AuthAdapter = {
  async changePassword() { throw new Error("Changing your password needs a connected account service."); },
  async signUp({ name, email, password }) {
    await delay(350);
    const all = users();
    if (all.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new Error("An account with that email already exists.");
    const user: User = { id: makeId("u"), email, name, plan: "free", emailVerified: false, role: "user", createdAt: nowIso(), onboarding: emptyPrefs, credits: 0, referralCode: `${name.slice(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`, status: "active" };
    save("users", [...all, user]);
    save(PASSWORDS_KEY, { ...load<Record<string, string>>(PASSWORDS_KEY, () => ({})), [email.toLowerCase()]: password });
    return makeSession(user);
  },
  async signIn({ email, password }) {
    await delay(350);
    const user = users().find((u) => u.email.toLowerCase() === email.toLowerCase());
    const pw = load<Record<string, string>>(PASSWORDS_KEY, () => ({}))[email.toLowerCase()];
    // Demo account accepts any password; created accounts must match.
    if (!user || (pw !== undefined && pw !== password)) throw new Error("Incorrect email or password.");
    if (user.status === "suspended") throw new Error("This account is suspended. Contact support.");
    return makeSession(user);
  },
  async signInWithOAuth(provider: OAuthProvider) {
    await delay(500);
    const email = `${provider}.user@example.com`;
    const all = users();
    let user = all.find((u) => u.email === email);
    if (!user) {
      user = { id: makeId("u"), email, name: `${provider[0].toUpperCase()}${provider.slice(1)} User`, plan: "free", emailVerified: true, role: "user", createdAt: nowIso(), onboarding: emptyPrefs, credits: 0, referralCode: `OA-${Math.floor(1000 + Math.random() * 9000)}`, status: "active" };
      save("users", [...all, user]);
    }
    return makeSession(user);
  },
  async signOut() {
    localStorage.removeItem(`lumora.${SESSION_KEY}`);
  },
  async getSession() {
    const raw = localStorage.getItem(`lumora.${SESSION_KEY}`);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    const fresh = users().find((u) => u.id === s.user.id);
    return fresh ? { ...s, user: fresh } : null;
  },
  async requestPasswordReset() {
    await delay(400);
  },
  async resetPassword(token, newPassword) {
    await delay(400);
    if (token.length < 4) throw new Error("This reset link is invalid or has expired.");
    if (newPassword.length < 8) throw new Error("Password must be at least 8 characters.");
  },
  async verifyEmail(token) {
    await delay(500);
    if (token === "invalid") throw new Error("This verification link is invalid or has expired.");
    const raw = localStorage.getItem(`lumora.${SESSION_KEY}`);
    if (raw) {
      const s = JSON.parse(raw) as Session;
      save("users", users().map((u) => (u.id === s.user.id ? { ...u, emailVerified: true } : u)));
    }
  },
  async resendVerification() {
    await delay(300);
  },
};

export const mockUsers: UserAdapter = {
  async getById(id) {
    return users().find((u) => u.id === id) ?? null;
  },
  async update(id, patch) {
    await delay(150);
    const next = users().map((u) => (u.id === id ? { ...u, ...patch } : u));
    save("users", next);
    const updated = next.find((u) => u.id === id);
    if (!updated) throw new Error("User not found");
    const raw = localStorage.getItem(`lumora.${SESSION_KEY}`);
    if (raw) {
      const s = JSON.parse(raw) as Session;
      if (s.user.id === id) save(SESSION_KEY, { ...s, user: updated });
    }
    return updated;
  },
  async list() {
    await delay(100);
    return users();
  },
  async deleteAccount(id) {
    save("users", users().filter((u) => u.id !== id));
    localStorage.removeItem(`lumora.${SESSION_KEY}`);
  },
};
