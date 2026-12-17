# Backend integration guide

The whole UI talks to the outside world through **one object**: `adapters` in
[`src/lib/adapters/index.ts`](../src/lib/adapters/index.ts). Every adapter is a TypeScript
interface in [`src/lib/adapters/types.ts`](../src/lib/adapters/types.ts) with a localStorage /
IndexedDB mock under `src/lib/adapters/mock/`.

**To go live, implement the interfaces and swap the imports in `index.ts`. No other folder
needs to change.** (Two tiny exceptions are listed at the end.)

```ts
// src/lib/adapters/index.ts
import { httpAuth } from "./http/auth";
export const adapters: Adapters = { auth: httpAuth, users: mockUsers, /* swap one at a time */ ... };
```

You can migrate adapter-by-adapter: the container accepts any mix of mock and real ones.

Conventions
- All methods are async and should **throw `Error` with a user-readable message** on failure
  (the UI shows `error.message` directly).
- Dates are ISO-8601 strings. IDs are opaque strings.
- Never put secrets in `VITE_*` variables — see `.env.example`. Secret keys live on your server.
- The editor document (`Doc`) is plain JSON (`src/lib/editor/types.ts`). Store it as a JSON/JSONB column.
- Images inside a `Doc` are `src` strings: data URLs in the mock. In production, upload to object
  storage and store the URL (the renderer loads any CORS-enabled URL; set
  `Access-Control-Allow-Origin` so canvas export isn't tainted).

---

## 1. AuthAdapter

| Method | Notes |
|---|---|
| `signUp({name,email,password}) → Session` | Create user, send verification email, return session. |
| `signIn({email,password}) → Session` | Reject suspended users with a clear message. |
| `signInWithOAuth('google'\|'apple'\|'facebook') → Session` | Open your provider popup / redirect flow here. |
| `signOut()` | Clear cookie / token. |
| `getSession() → Session \| null` | Called on every app load (hydrates `AuthContext`). |
| `requestPasswordReset(email)` | Always resolve (don't leak which emails exist). |
| `resetPassword(token,newPassword)` | Throw if the token is invalid/expired. |
| `verifyEmail(token)` / `resendVerification()` | |

```ts
type Session = { user: User; token: string };
```

## 2. UserAdapter
`getById`, `update(id, patch)` (name, avatarUrl, email, onboarding, credits, status, plan),
`list()` (admin), `deleteAccount(id)`.

```ts
type UserRow = {
  id: string; email: string; name: string; avatarUrl?: string;
  plan: "free" | "pro" | "team"; emailVerified: boolean; role: "user" | "admin";
  status: "active" | "suspended"; credits: number; referralCode: string;
  onboarding: { goals: string[]; platforms: string[]; styles: string[]; completed: boolean };
  passwordHash?: string; createdAt: string;
};
```

## 3. ProjectAdapter
`list({folderId?, trashed?, search?, sort?})`, `get`, `create({name,doc,kind?,folderId?})`,
`update(id,{name?,doc?,thumbnail?,starred?,folderId?})`, `duplicate`, `trash` (soft-delete),
`restore`, `remove` (permanent), folders (`listFolders/createFolder/deleteFolder`),
versions (`listVersions/saveVersion`).

`update` is called every ~3 s while editing (auto-save) with the full `Doc`. Debounce/patch server-side if needed.

```ts
type ProjectRow = {
  id: string; ownerId: string; name: string; folderId: string | null;
  kind: "image" | "collage" | "video"; doc: Doc /* JSONB */; thumbnailUrl?: string;
  starred: boolean; createdAt: string; updatedAt: string; trashedAt: string | null;
};
type FolderRow = { id: string; ownerId: string; name: string };
type VersionRow = { id: string; projectId: string; label: string; doc: Doc; createdAt: string };
```

## 4. AssetAdapter
`upload(file, tags?)`, `list({search?,tag?})`, `getUrl(id)` (return a signed/public URL),
`remove(id)`, `setTags(id,tags)`. The UI validates type and size (≤25 MB) first; **validate again
server-side**. Allowed: png, jpeg, webp, gif, mp4, mpeg audio.

```ts
type AssetRow = { id: string; ownerId: string; name: string; mime: string; size: number;
  tags: string[]; storageKey: string; width?: number; height?: number; createdAt: string };
```

## 5. TemplateAdapter
`list({category?,search?,sort?,offset?,limit?}) → {items,total}`, `getBySlug`, `categories()`,
saved templates (`listSaved/toggleSaved/isSaved`), admin `upsert/remove`.

The mock implements text-to-template search with `scoreTemplate()` (tag overlap). In production use
full-text / vector search but keep the same signature.

```ts
type TemplateRow = { slug: string; name: string; category: string; tags: string[]; platform: string;
  width: number; height: number; palette: string[]; premium: boolean; popularity: number;
  doc: { width: number; height: number; background: Background; layers: Layer[]; frame: Frame };
  createdAt: string };
type SavedTemplateRow = { userId: string; slug: string };
```

## 6. BlogAdapter · CommentAdapter · TeamAdapter
- **Blog**: `list({category?,search?,page?,pageSize?,includeDrafts?})`, `get(slug)`, `categories()`, `upsert`, `remove`.
  Posts are structured blocks (`h2|h3|p|quote|ul`) — map from MDX/CMS to `BlogBlock[]`.
- **Comments**: `list(projectId)`, `add`, `setResolved`, `remove`. `x`,`y` are 0–1 canvas coordinates.
- **Team**: `listMembers`, `listInvites`, `invite(email,role)`, `revokeInvite`, `setRole`, `removeMember`.
  Roles: `owner | admin | editor | viewer`.

```ts
type BlogPostRow = { slug: string; title: string; excerpt: string; category: string; author: string;
  authorRole: string; date: string; readMinutes: number; cover: string; body: BlogBlock[]; published: boolean };
type CommentRow = { id: string; projectId: string; author: string; text: string; x: number; y: number; resolved: boolean; createdAt: string };
type TeamMemberRow = { id: string; teamId: string; userId: string; role: TeamRole; joinedAt: string };
type InviteRow = { id: string; teamId: string; email: string; role: TeamRole; token: string; sentAt: string };
```

## 7. BillingAdapter
`listPlans()`, `getSubscription()`, `createCheckoutSession(planId, interval)`, `listInvoices()`,
`getPaymentMethod()`, `updatePaymentMethod(pm)`, `cancel()`, `resume()`.

Real flow: `createCheckoutSession` returns `{ url, sessionId, completed:false }`; the UI should
redirect to `url` (Stripe Checkout) and your webhook flips the plan. In the mock it completes
immediately (`completed: true`). Card entry in the UI is a placeholder — use hosted fields.

```ts
type SubscriptionRow = { userId: string; planId: PlanId; interval: "month" | "year";
  stripeCustomerId: string; stripeSubscriptionId: string; renewsAt: string | null; cancelAtPeriodEnd: boolean };
type InvoiceRow = { id: string; userId: string; amountCents: number; currency: string; status: "paid" | "open" | "refunded"; pdfUrl: string; createdAt: string };
```

## 8. AnalyticsAdapter · NotificationAdapter · SchedulerAdapter · ContactAdapter
- **Analytics**: `getSummary(7|30|90)`, `getAdminOverview()`, `track(event, props)` (fire-and-forget; the export dialog calls `track("export")`).
- **Notifications**: `list`, `markRead(id|"all")`, `getPreferences`, `setPreferences`.
- **Scheduler**: `list`, `create`, `update`, `remove`. The mock only stores posts; "publishing" is up to your worker.
- **Contact**: `submit`, `submitDemoRequest`, `submitAffiliate`, `submitFeedback` (NPS), admin `listTickets/updateTicket`.

```ts
type EventRow = { id: string; userId?: string; name: string; props: Record<string, string | number | boolean>; at: string };
type ScheduledPostRow = { id: string; userId: string; title: string; platform: string; date: string; time: string;
  status: "scheduled" | "published" | "draft"; projectId?: string; caption?: string };
type TicketRow = { id: string; subject: string; email: string; message: string; status: "open" | "pending" | "solved";
  priority: "low" | "normal" | "high"; kind: string; createdAt: string };
```

## 9. AIAdapter
Everything runs locally in the mock using canvas heuristics. Replace per method:

| Method | Mock behaviour | Production idea |
|---|---|---|
| `autoEnhance(url)` | Histogram percentiles → adjustments | Your model, or keep it (it's decent) |
| `suggestFilter(url)` | Mean colour/brightness rules | Classifier |
| `generateCaption({topic,tone,platform})` | Template strings | LLM call |
| `suggestCrops(url)` | Edge-weighted centroid | Saliency / face detection |
| `removeBackground(url)` | Border-colour flood fill (plain backdrops only) | ONNX Runtime Web (U²-Net / MODNet) or server |
| `upscale / denoise` | Canvas resample / blur blend | Real-ESRGAN, etc. |
| `slimFace(url, amount)` | Returns `supported:false` | Landmark model + mesh warp |

Image arguments/returns are URLs or data URLs. `removeBackground` must return a PNG with alpha.

## 10. Outside the container (small, intentional)
1. **Brand kit** — `src/lib/adapters/brandKit.ts` (`getBrandKit/saveBrandKit`) is a two-function localStorage store. Replace the bodies with API calls.
2. **Video export** — `components/editor/VideoMode.tsx` records WebM via `MediaRecorder`. For MP4, add `@ffmpeg/ffmpeg` and replace `exportVideo()`; it's the only place that needs to change.
3. **Collaboration transport** — `components/editor/useCollab.ts` uses `BroadcastChannel` (same-browser tabs). Swap its body for your WebSocket/CRDT provider (`VITE_REALTIME_URL`).
4. **API keys UI** — generated locally for the demo (`pages/app/Settings.tsx`). Create/hash keys server-side.

## Auth & routing checklist
- `RequireAuth` redirects unauthenticated users to `/login` and users who have not completed onboarding to `/onboarding`.
- Admin routes require `user.role === "admin"`. **Enforce roles server-side too.**
- The app uses `HashRouter` so the single-file build works from any static host. To use clean URLs, switch to `BrowserRouter` in `src/App.tsx` and add an SPA fallback (`/* → /index.html`). `public/sitemap.xml` already lists clean paths.
