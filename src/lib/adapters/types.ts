/**
 * ADAPTER CONTRACTS
 * Implement these interfaces against your real backend and register them in ./index.ts.
 * See docs/BACKEND_INTEGRATION.md for the full guide.
 */
import type { Adjustments, Doc } from "../editor/types";

export type PlanId = "free" | "pro" | "team";
export type OAuthProvider = "google" | "apple" | "facebook";

export interface OnboardingPrefs { goals: string[]; platforms: string[]; styles: string[]; completed: boolean }
export interface User {
  id: string; email: string; name: string; avatarUrl?: string; plan: PlanId; emailVerified: boolean;
  role: "user" | "admin"; createdAt: string; onboarding: OnboardingPrefs; credits: number; referralCode: string;
  status: "active" | "suspended";
}
export interface Session { user: User; token: string }

export interface AuthAdapter {
  signUp(input: { name: string; email: string; password: string }): Promise<Session>;
  signIn(input: { email: string; password: string }): Promise<Session>;
  signInWithOAuth(provider: OAuthProvider): Promise<Session>;
  signOut(): Promise<void>;
  getSession(): Promise<Session | null>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  verifyEmail(token: string): Promise<void>;
  resendVerification(): Promise<void>;
}

export interface UserAdapter {
  getById(id: string): Promise<User | null>;
  update(id: string, patch: Partial<Pick<User, "name" | "avatarUrl" | "email" | "onboarding" | "credits" | "status" | "plan">>): Promise<User>;
  list(): Promise<User[]>;
  deleteAccount(id: string): Promise<void>;
}

export interface Project {
  id: string; name: string; ownerId: string; folderId: string | null; doc: Doc; thumbnail?: string;
  starred: boolean; createdAt: string; updatedAt: string; trashedAt: string | null; kind: "image" | "collage" | "video";
}
export interface Folder { id: string; name: string }
export interface ProjectVersion { id: string; projectId: string; label: string; createdAt: string; doc: Doc }
export interface ProjectQuery { folderId?: string | null; trashed?: boolean; search?: string; sort?: "recent" | "name" | "created" }

export interface ProjectAdapter {
  list(query?: ProjectQuery): Promise<Project[]>;
  get(id: string): Promise<Project | null>;
  create(input: { name: string; doc: Doc; kind?: Project["kind"]; folderId?: string | null }): Promise<Project>;
  update(id: string, patch: Partial<Pick<Project, "name" | "doc" | "thumbnail" | "starred" | "folderId">>): Promise<Project>;
  duplicate(id: string): Promise<Project>;
  trash(id: string): Promise<void>;
  restore(id: string): Promise<void>;
  remove(id: string): Promise<void>;
  listFolders(): Promise<Folder[]>;
  createFolder(name: string): Promise<Folder>;
  deleteFolder(id: string): Promise<void>;
  listVersions(projectId: string): Promise<ProjectVersion[]>;
  saveVersion(projectId: string, label: string, doc: Doc): Promise<ProjectVersion>;
}

export interface Asset { id: string; name: string; mime: string; size: number; tags: string[]; createdAt: string; width?: number; height?: number }
export interface AssetAdapter {
  upload(file: File, tags?: string[]): Promise<Asset>;
  list(query?: { search?: string; tag?: string }): Promise<Asset[]>;
  getUrl(id: string): Promise<string | null>;
  remove(id: string): Promise<void>;
  setTags(id: string, tags: string[]): Promise<Asset>;
}

export interface Template {
  slug: string; name: string; category: string; tags: string[]; platform: string; width: number; height: number;
  palette: string[]; premium: boolean; popularity: number; createdAt: string; doc: Pick<Doc, "width" | "height" | "background" | "layers" | "frame">;
}
export interface TemplateQuery { category?: string; search?: string; sort?: "popular" | "new" | "name"; offset?: number; limit?: number }
export interface TemplateAdapter {
  list(query?: TemplateQuery): Promise<{ items: Template[]; total: number }>;
  getBySlug(slug: string): Promise<Template | null>;
  categories(): Promise<string[]>;
  listSaved(): Promise<Template[]>;
  toggleSaved(slug: string): Promise<boolean>;
  isSaved(slug: string): Promise<boolean>;
  upsert(t: Template): Promise<void>;
  remove(slug: string): Promise<void>;
}

export interface BlogPost {
  slug: string; title: string; excerpt: string; category: string; author: string; authorRole: string; date: string;
  readMinutes: number; cover: string; body: BlogBlock[]; published: boolean;
}
export type BlogBlock = { type: "h2" | "h3" | "p" | "quote"; text: string } | { type: "ul"; items: string[] };
export interface BlogAdapter {
  list(query?: { category?: string; search?: string; page?: number; pageSize?: number; includeDrafts?: boolean }): Promise<{ items: BlogPost[]; total: number }>;
  get(slug: string): Promise<BlogPost | null>;
  categories(): Promise<string[]>;
  upsert(post: BlogPost): Promise<void>;
  remove(slug: string): Promise<void>;
}

export interface Comment { id: string; projectId: string; author: string; text: string; x: number; y: number; resolved: boolean; createdAt: string }
export interface CommentAdapter {
  list(projectId: string): Promise<Comment[]>;
  add(c: Omit<Comment, "id" | "createdAt" | "resolved">): Promise<Comment>;
  setResolved(id: string, resolved: boolean): Promise<void>;
  remove(id: string): Promise<void>;
}

export type TeamRole = "owner" | "admin" | "editor" | "viewer";
export interface TeamMember { id: string; name: string; email: string; role: TeamRole; joinedAt: string }
export interface TeamInvite { id: string; email: string; role: TeamRole; sentAt: string }
export interface TeamAdapter {
  listMembers(): Promise<TeamMember[]>;
  listInvites(): Promise<TeamInvite[]>;
  invite(email: string, role: TeamRole): Promise<TeamInvite>;
  revokeInvite(id: string): Promise<void>;
  setRole(memberId: string, role: TeamRole): Promise<void>;
  removeMember(memberId: string): Promise<void>;
}

export interface Plan {
  id: PlanId; name: string; monthly: number; yearly: number; tagline: string; features: string[]; cta: string; highlight?: boolean;
}
export interface Invoice { id: string; date: string; amount: number; status: "paid" | "open" | "refunded"; description: string }
export interface PaymentMethod { brand: string; last4: string; expMonth: number; expYear: number }
export interface Subscription { planId: PlanId; interval: "month" | "year"; renewsAt: string | null; cancelAtPeriodEnd: boolean }
export interface BillingAdapter {
  listPlans(): Promise<Plan[]>;
  getSubscription(): Promise<Subscription>;
  createCheckoutSession(planId: PlanId, interval: "month" | "year"): Promise<{ url: string; sessionId: string; completed: boolean }>;
  listInvoices(): Promise<Invoice[]>;
  getPaymentMethod(): Promise<PaymentMethod | null>;
  updatePaymentMethod(pm: PaymentMethod): Promise<void>;
  cancel(): Promise<Subscription>;
  resume(): Promise<Subscription>;
}

export interface SeriesPoint { label: string; exports: number; projects: number; shares: number }
export interface AnalyticsSummary { totals: { exports: number; projects: number; shares: number; storageMb: number }; series: SeriesPoint[]; byFormat: { name: string; value: number }[]; byPlatform: { name: string; value: number }[] }
export interface AdminOverview { users: number; paying: number; mrr: number; exportsToday: number; signups: { label: string; value: number }[]; revenue: { label: string; value: number }[] }
export interface AnalyticsAdapter {
  getSummary(rangeDays: 7 | 30 | 90): Promise<AnalyticsSummary>;
  getAdminOverview(): Promise<AdminOverview>;
  track(event: string, props?: Record<string, string | number | boolean>): void;
}

export interface Notification { id: string; title: string; body: string; read: boolean; createdAt: string }
export interface NotificationPrefs { email: Record<string, boolean>; push: Record<string, boolean> }
export interface NotificationAdapter {
  list(): Promise<Notification[]>;
  markRead(id: string | "all"): Promise<void>;
  getPreferences(): Promise<NotificationPrefs>;
  setPreferences(p: NotificationPrefs): Promise<void>;
}

export interface CaptionResult { caption: string; hashtags: string[] }
export interface CropSuggestion { presetId: string; focusX: number; focusY: number; note: string }
export interface AIAdapter {
  autoEnhance(imageUrl: string): Promise<Partial<Adjustments>>;
  suggestFilter(imageUrl: string): Promise<{ filterId: string; reason: string }>;
  generateCaption(input: { topic: string; tone: string; platform: string }): Promise<CaptionResult>;
  suggestCrops(imageUrl: string): Promise<CropSuggestion[]>;
  removeBackground(imageUrl: string): Promise<string>;
  upscale(imageUrl: string, factor: 2 | 4): Promise<string>;
  denoise(imageUrl: string, strength: number): Promise<string>;
  slimFace(imageUrl: string, amount: number): Promise<{ url: string; supported: boolean; note: string }>;
}

export interface ScheduledPost { id: string; title: string; platform: string; date: string; time: string; status: "scheduled" | "published" | "draft"; projectId?: string; caption?: string; thumb?: string }
export interface SchedulerAdapter {
  list(): Promise<ScheduledPost[]>;
  create(p: Omit<ScheduledPost, "id">): Promise<ScheduledPost>;
  update(id: string, patch: Partial<ScheduledPost>): Promise<ScheduledPost>;
  remove(id: string): Promise<void>;
}

export interface Ticket { id: string; subject: string; email: string; message: string; status: "open" | "pending" | "solved"; priority: "low" | "normal" | "high"; createdAt: string; kind: string }
export interface ContactAdapter {
  submit(input: { name: string; email: string; topic: string; message: string }): Promise<{ ticketId: string }>;
  submitDemoRequest(input: { name: string; email: string; company: string; seats: string; message: string }): Promise<void>;
  submitAffiliate(input: { name: string; email: string; website: string; audience: string }): Promise<void>;
  submitFeedback(input: { score: number; message: string; kind: "nps" | "feedback" }): Promise<void>;
  listTickets(): Promise<Ticket[]>;
  updateTicket(id: string, status: Ticket["status"]): Promise<void>;
}

export interface Adapters {
  auth: AuthAdapter; users: UserAdapter; projects: ProjectAdapter; assets: AssetAdapter; templates: TemplateAdapter; blog: BlogAdapter;
  comments: CommentAdapter; team: TeamAdapter; billing: BillingAdapter; analytics: AnalyticsAdapter; notifications: NotificationAdapter;
  ai: AIAdapter; scheduler: SchedulerAdapter; contact: ContactAdapter;
}
