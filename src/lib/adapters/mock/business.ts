import { avatar } from "@/config/media";
import type {
  AdminOverview, AnalyticsAdapter, AnalyticsSummary, BillingAdapter, ContactAdapter, Invoice, Notification, NotificationAdapter, NotificationPrefs,
  PaymentMethod, Plan, ScheduledPost, SchedulerAdapter, Subscription, TeamAdapter, TeamInvite, TeamMember, Ticket,
} from "../types";
import { daysAgo, delay, load, makeId, nowIso, rng, save } from "./store";

export const PLANS: Plan[] = [
  { id: "free", name: "Free", monthly: 0, yearly: 0, tagline: "Everything you need to start creating.", cta: "Start free", features: ["Full photo editor & collage maker", "40+ filters, all adjustments", "Export PNG/JPG up to 2x", "5 projects in the cloud", "Community templates"] },
  { id: "pro", name: "Pro", monthly: 12, yearly: 96, tagline: "For creators who post every week.", cta: "Go Pro", highlight: true, features: ["Everything in Free", "Unlimited projects & storage", "Premium templates & stickers", "Background remover & retouch tools", "Magic Resize & batch export", "4x export, no watermark", "Content calendar & feed planner", "AI assistant & upscaler"] },
  { id: "team", name: "Team", monthly: 29, yearly: 240, tagline: "Brand-consistent design for teams.", cta: "Start team trial", features: ["Everything in Pro", "5 seats included", "Shared brand kit & locked templates", "Comments & approvals", "Roles & permissions", "Priority support", "SSO-ready (add-on)"] },
];

const sub = (): Subscription => load<Subscription>("subscription", () => ({ planId: "pro", interval: "year", renewsAt: new Date(Date.now() + 86_400_000 * 142).toISOString(), cancelAtPeriodEnd: false }));

export const mockBilling: BillingAdapter = {
  async listPlans() {
    return PLANS;
  },
  async getSubscription() {
    return sub();
  },
  async createCheckoutSession(planId, interval) {
    await delay(500);
    save("subscription", { planId, interval, renewsAt: new Date(Date.now() + 86_400_000 * (interval === "year" ? 365 : 30)).toISOString(), cancelAtPeriodEnd: false });
    return { url: "#/app/settings/billing", sessionId: makeId("cs"), completed: true };
  },
  async listInvoices() {
    return load<Invoice[]>("invoices", () => [
      { id: "INV-1043", date: daysAgo(223), amount: 96, status: "paid", description: "Pro · annual" },
      { id: "INV-0871", date: daysAgo(588), amount: 12, status: "paid", description: "Pro · monthly" },
      { id: "INV-0802", date: daysAgo(618), amount: 12, status: "refunded", description: "Pro · monthly" },
    ]);
  },
  async getPaymentMethod() {
    return load<PaymentMethod | null>("paymentMethod", () => ({ brand: "Visa", last4: "4242", expMonth: 8, expYear: 2028 }));
  },
  async updatePaymentMethod(pm) {
    await delay(300);
    save("paymentMethod", pm);
  },
  async cancel() {
    const s = { ...sub(), cancelAtPeriodEnd: true };
    save("subscription", s);
    return s;
  },
  async resume() {
    const s = { ...sub(), cancelAtPeriodEnd: false };
    save("subscription", s);
    return s;
  },
};

const members = (): TeamMember[] =>
  load<TeamMember[]>("team.members", () => [
    { id: "u_demo", name: "Alex Rivera", email: "demo@lumora.example", role: "owner", joinedAt: daysAgo(210) },
    { id: "u_1", name: "Sam Patel", email: "sam@example.com", role: "admin", joinedAt: daysAgo(120) },
    { id: "u_2", name: "Jordan Lee", email: "jordan@example.com", role: "editor", joinedAt: daysAgo(80) },
    { id: "u_3", name: "Noor Hassan", email: "noor@example.com", role: "viewer", joinedAt: daysAgo(14) },
  ]);

export const mockTeam: TeamAdapter = {
  async listMembers() {
    return members();
  },
  async listInvites() {
    return load<TeamInvite[]>("team.invites", () => [{ id: "i_1", email: "casey@example.com", role: "editor", sentAt: daysAgo(2) }]);
  },
  async invite(email, role) {
    const i: TeamInvite = { id: makeId("i"), email, role, sentAt: nowIso() };
    save("team.invites", [i, ...load<TeamInvite[]>("team.invites", () => [])]);
    return i;
  },
  async revokeInvite(id) {
    save("team.invites", load<TeamInvite[]>("team.invites", () => []).filter((i) => i.id !== id));
  },
  async setRole(id, role) {
    save("team.members", members().map((m) => (m.id === id ? { ...m, role } : m)));
  },
  async removeMember(id) {
    save("team.members", members().filter((m) => m.id !== id));
  },
};

export const memberAvatar = (name: string): string => avatar(name);

export const mockAnalytics: AnalyticsAdapter = {
  async getSummary(days) {
    await delay(150);
    const r = rng(days);
    const n = days === 7 ? 7 : days === 30 ? 15 : 18;
    const step = days / n;
    const series = Array.from({ length: n }, (_, i) => {
      const d = new Date(Date.now() - (n - 1 - i) * step * 86_400_000);
      return { label: d.toLocaleDateString("en", { month: "short", day: "numeric" }), exports: Math.round(10 + r() * 40 + i), projects: Math.round(3 + r() * 14), shares: Math.round(2 + r() * 20) };
    });
    const sum = (k: "exports" | "projects" | "shares") => series.reduce((a, s) => a + s[k], 0);
    const out: AnalyticsSummary = {
      totals: { exports: sum("exports"), projects: sum("projects"), shares: sum("shares"), storageMb: 812 },
      series,
      byFormat: [{ name: "PNG", value: 46 }, { name: "JPG", value: 38 }, { name: "WebP", value: 12 }, { name: "MP4", value: 4 }],
      byPlatform: [{ name: "Instagram", value: 54 }, { name: "Pinterest", value: 18 }, { name: "YouTube", value: 12 }, { name: "LinkedIn", value: 9 }, { name: "Other", value: 7 }],
    };
    return out;
  },
  async getAdminOverview() {
    await delay(150);
    const r = rng(7);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const o: AdminOverview = {
      users: 48210, paying: 6120, mrr: 71840, exportsToday: 12934,
      signups: months.map((label, i) => ({ label, value: Math.round(2200 + i * 160 + r() * 500) })),
      revenue: months.map((label, i) => ({ label, value: Math.round(41000 + i * 2600 + r() * 3000) })),
    };
    return o;
  },
  track() {
    /* no-op in mock mode; forward to your analytics provider here */
  },
};

const notes = (): Notification[] =>
  load<Notification[]>("notifications", () => [
    { id: "n_1", title: "Sam commented on “Summer launch story”", body: "Love this crop — can we try a warmer filter?", read: false, createdAt: daysAgo(0.1) },
    { id: "n_2", title: "Your export is ready", body: "Autumn sale post · PNG 2x", read: false, createdAt: daysAgo(0.6) },
    { id: "n_3", title: "New templates for you", body: "12 fresh story templates in Celebrations.", read: true, createdAt: daysAgo(3) },
  ]);

export const mockNotifications: NotificationAdapter = {
  async list() {
    return notes();
  },
  async markRead(id) {
    save("notifications", notes().map((n) => (id === "all" || n.id === id ? { ...n, read: true } : n)));
  },
  async getPreferences() {
    return load<NotificationPrefs>("notif.prefs", () => ({
      email: { comments: true, exports: true, product: false, weekly: true },
      push: { comments: true, exports: false, product: false, weekly: false },
    }));
  },
  async setPreferences(p) {
    save("notif.prefs", p);
  },
};

const posts = (): ScheduledPost[] => {
  const d = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  return load<ScheduledPost[]>("schedule", () => [
    { id: "s_1", title: "Summer launch story", platform: "Instagram", date: d(1), time: "09:00", status: "scheduled", caption: "Summer is here ☀️" },
    { id: "s_2", title: "Recipe pin", platform: "Pinterest", date: d(2), time: "12:30", status: "scheduled" },
    { id: "s_3", title: "Podcast ep. 24", platform: "LinkedIn", date: d(4), time: "08:15", status: "draft" },
    { id: "s_4", title: "Birthday invite", platform: "Facebook", date: d(-2), time: "18:00", status: "published" },
  ]);
};

export const mockScheduler: SchedulerAdapter = {
  async list() {
    return posts();
  },
  async create(p) {
    const n = { ...p, id: makeId("s") };
    save("schedule", [...posts(), n]);
    return n;
  },
  async update(id, patch) {
    const next = posts().map((p) => (p.id === id ? { ...p, ...patch } : p));
    save("schedule", next);
    const u = next.find((p) => p.id === id);
    if (!u) throw new Error("Post not found");
    return u;
  },
  async remove(id) {
    save("schedule", posts().filter((p) => p.id !== id));
  },
};

const tickets = (): Ticket[] =>
  load<Ticket[]>("tickets", () => [
    { id: "T-1021", subject: "Export stuck at 90%", email: "sam@example.com", message: "My 4x export never finishes.", status: "open", priority: "high", createdAt: daysAgo(0.2), kind: "support" },
    { id: "T-1020", subject: "Invoice for March", email: "chloe@example.com", message: "Need a PDF invoice with VAT ID.", status: "pending", priority: "normal", createdAt: daysAgo(1), kind: "billing" },
    { id: "T-1019", subject: "Feature request: batch rename", email: "ravi@example.com", message: "Would love to rename assets in bulk.", status: "open", priority: "low", createdAt: daysAgo(2), kind: "feedback" },
    { id: "T-1018", subject: "Can't verify email", email: "omar@example.com", message: "Verification email never arrived.", status: "solved", priority: "normal", createdAt: daysAgo(4), kind: "support" },
  ]);

function addTicket(subject: string, email: string, message: string, kind: string): string {
  const id = `T-${1022 + tickets().length}`;
  save("tickets", [{ id, subject, email, message, status: "open", priority: "normal", createdAt: nowIso(), kind } satisfies Ticket, ...tickets()]);
  return id;
}

export const mockContact: ContactAdapter = {
  async submit({ name, email, topic, message }) {
    await delay(500);
    return { ticketId: addTicket(`${topic} — ${name}`, email, message, "support") };
  },
  async submitDemoRequest({ name, email, company, seats, message }) {
    await delay(500);
    addTicket(`Demo request: ${company} (${seats} seats)`, email, `${name}: ${message}`, "sales");
  },
  async submitAffiliate({ name, email, website, audience }) {
    await delay(500);
    addTicket(`Affiliate application: ${name}`, email, `${website} · ${audience}`, "affiliate");
  },
  async submitFeedback({ score, message, kind }) {
    await delay(300);
    addTicket(`${kind.toUpperCase()} ${score}`, "anonymous@example.com", message || "(no message)", "feedback");
  },
  async listTickets() {
    return tickets();
  },
  async updateTicket(id, status) {
    save("tickets", tickets().map((t) => (t.id === id ? { ...t, status } : t)));
  },
};
