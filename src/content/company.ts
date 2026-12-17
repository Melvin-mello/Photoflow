import { avatar } from "@/config/media";

// NOTE: All testimonials, people and statistics below are fictional SAMPLE content.
export const TESTIMONIALS = [
  { name: "Imani Brooks", role: "Travel creator · 212k followers", quote: "I used to bounce between four apps. Now my entire feed — edit, resize, schedule — lives in one tab.", avatar: avatar("imani") },
  { name: "Luca Ferrari", role: "Owner, Café Brio", quote: "The templates reflow to every size. Our weekly specials take ten minutes instead of two hours.", avatar: avatar("luca") },
  { name: "Hana Takeda", role: "Brand designer", quote: "Curves, HSL, masks — it feels like a real editor, but it loads instantly and runs in the browser.", avatar: avatar("hana") },
  { name: "Marcus Webb", role: "Real-estate agent", quote: "Background remover and Magic Resize alone paid for Pro in the first week.", avatar: avatar("marcus") },
  { name: "Sofia Alvarez", role: "Social lead, Northwind", quote: "Our whole team uses the shared brand kit. Everything finally looks like us.", avatar: avatar("sofia") },
  { name: "Tariq Aziz", role: "Podcaster", quote: "Episode covers, clips, captions. I batch a month of content on Sunday afternoons.", avatar: avatar("tariq") },
];

export const LOGOS = ["Northwind", "Brightside", "Paperplane", "Halcyon", "Foxglove", "Marlow & Co", "Tidewater", "Kinfolk Labs"];

export const CHANGELOG = [
  { version: "3.4", date: "2025-10-02", tag: "New", title: "Magic Resize 2.0", items: ["Convert one design into up to 12 sizes in one go.", "Safe-zone overlays for every Story and Reel format.", "ZIP export with sensible file names."] },
  { version: "3.3", date: "2025-09-10", tag: "New", title: "Feed planner", items: ["Preview your Instagram grid before posting.", "Drag tiles to reorder.", "Calendar and planner now share one scheduling queue."] },
  { version: "3.2", date: "2025-08-18", tag: "Improved", title: "Smarter auto-enhance", items: ["Uses histogram percentiles for better exposure.", "Vibrance protects skin tones.", "Auto-enhance is now undoable in a single step."] },
  { version: "3.1", date: "2025-07-29", tag: "New", title: "Accessibility checker", items: ["Flags low-contrast text and tiny type.", "Suggests alt text for every photo.", "One-click contrast fixes."] },
  { version: "3.0", date: "2025-07-01", tag: "Major", title: "A new editor engine", items: ["Preview and export now share one renderer.", "50% faster filter processing.", "Layer masks and clipping masks."] },
  { version: "2.9", date: "2025-06-06", tag: "New", title: "Real-time collaboration", items: ["See teammates' cursors on the canvas.", "Pin comments to specific spots.", "Share view-only links."] },
  { version: "2.8", date: "2025-05-14", tag: "Improved", title: "Retouch brushes", items: ["Blemish, teeth, eyes and red-eye brushes.", "Skin smoothing limited to skin tones.", "Strokes are editable and undoable."] },
  { version: "2.7", date: "2025-04-22", tag: "New", title: "Brand kits", items: ["Store logos, palettes and fonts.", "Auto-apply to any design.", "Lock kits for team members."] },
  { version: "2.6", date: "2025-03-30", tag: "Fixed", title: "Stability release", items: ["Fixed text curving on Safari.", "Improved export memory use at 4×.", "Fixed crop handles on touch devices."] },
  { version: "2.5", date: "2025-03-04", tag: "New", title: "Video mode (beta)", items: ["Trim, split and change speed.", "Timed text overlays and music.", "Export from the browser."] },
  { version: "2.4", date: "2025-02-11", tag: "New", title: "Command palette", items: ["Press ⌘/Ctrl + K to run any action.", "Customisable shortcuts.", "Power mode for keyboard-first editing."] },
  { version: "2.3", date: "2025-01-20", tag: "Improved", title: "Dark and high-contrast themes", items: ["Three themes across the whole product.", "WCAG 2.2 AA contrast throughout.", "Respects reduced-motion preferences."] },
];

export const JOBS = [
  { id: "sr-frontend", title: "Senior Frontend Engineer, Editor", team: "Engineering", location: "Remote (Americas / EU)", type: "Full-time", blurb: "Own the canvas engine: rendering, filters and performance." },
  { id: "imaging", title: "Imaging Engineer", team: "Engineering", location: "Remote", type: "Full-time", blurb: "Build colour pipelines, retouching and on-device ML." },
  { id: "product-designer", title: "Product Designer", team: "Design", location: "Portland, OR / Hybrid", type: "Full-time", blurb: "Design delightful, accessible creative tools." },
  { id: "content-lead", title: "Content & Education Lead", team: "Marketing", location: "Remote", type: "Full-time", blurb: "Teach millions of creators how to make their best work." },
  { id: "community", title: "Community Manager", team: "Community", location: "Remote (Europe)", type: "Contract", blurb: "Grow our creator programme and community gallery." },
  { id: "support", title: "Customer Support Specialist", team: "Support", location: "Remote", type: "Full-time", blurb: "Help creators get unstuck, fast." },
];

export const ROADMAP: { id: string; title: string; body: string; stage: "Planned" | "In progress" | "Shipped"; votes: number }[] = [
  { id: "r1", title: "Native iOS & Android apps", body: "Full editor with offline support and camera-roll sync.", stage: "Planned", votes: 842 },
  { id: "r2", title: "Animated stickers & GIF export", body: "Short looping animations for stories.", stage: "Planned", votes: 611 },
  { id: "r3", title: "Brand kit font upload", body: "Upload custom font files and use them everywhere.", stage: "In progress", votes: 574 },
  { id: "r4", title: "AI generative fill", body: "Extend or edit parts of a photo with a prompt.", stage: "In progress", votes: 933 },
  { id: "r5", title: "Multi-page designs", body: "Carousels and decks in one project.", stage: "In progress", votes: 702 },
  { id: "r6", title: "Magic Resize 2.0", body: "Convert a design to many sizes at once.", stage: "Shipped", votes: 498 },
  { id: "r7", title: "Feed planner", body: "Preview and reorder your grid.", stage: "Shipped", votes: 455 },
  { id: "r8", title: "Accessibility checker", body: "Contrast, text size and alt-text suggestions.", stage: "Shipped", votes: 390 },
];

export const STATUS_COMPONENTS = [
  { name: "Web app", status: "Operational" }, { name: "Editor & rendering", status: "Operational" }, { name: "Export service", status: "Operational" },
  { name: "Template library", status: "Operational" }, { name: "AI tools", status: "Degraded performance" }, { name: "Authentication", status: "Operational" },
  { name: "Billing", status: "Operational" }, { name: "Scheduling", status: "Operational" },
];

export const STATUS_INCIDENTS = [
  { date: "2025-10-01", title: "Elevated AI tool latency", body: "A provider issue slowed background removal. We're monitoring a fix.", resolved: false },
  { date: "2025-09-22", title: "Delayed export emails", body: "Export notification emails were delayed by up to 20 minutes.", resolved: true },
  { date: "2025-09-03", title: "Template search unavailable", body: "Search returned empty results for 14 minutes.", resolved: true },
];

export interface LegalDoc { slug: string; title: string; updated: string; intro: string; sections: { h: string; p: string }[] }
const p = (s: string) => s;
export const LEGAL: LegalDoc[] = [
  {
    slug: "privacy", title: "Privacy Policy", updated: "September 1, 2025", intro: "We build tools for creators and we treat your photos and data with care. This policy explains what we collect, why, and the choices you have. (Sample text — have counsel review before launch.)",
    sections: [
      { h: "Information we collect", p: p("Account details (name, email), projects and assets you save to the cloud, usage analytics (if you consent), and billing metadata from our payment processor. Photos you edit locally never leave your device unless you save them.") },
      { h: "How we use it", p: p("To provide and improve the service, process payments, prevent abuse, and communicate with you about your account. We do not sell personal information.") },
      { h: "Cookies", p: p("Essential cookies keep you signed in. Analytics and marketing cookies are off until you opt in. Manage choices any time in our cookie preferences.") },
      { h: "Your rights", p: p("You may access, export, correct or delete your data. Visit Settings → Account or contact privacy@lumora.example. Residents of the EEA, UK and California have additional rights.") },
      { h: "Retention & security", p: p("We keep data while your account is active and delete it within 30 days of account deletion. Data is encrypted in transit and at rest.") },
    ],
  },
  {
    slug: "terms", title: "Terms of Service", updated: "September 1, 2025", intro: "By using the service you agree to these terms. (Sample text — have counsel review before launch.)",
    sections: [
      { h: "Your account", p: p("You are responsible for your account credentials and for all activity under it. You must be at least 13 years old.") },
      { h: "Your content", p: p("You own what you create. You grant us a limited licence to host and process your content solely to provide the service. You confirm you have the rights to anything you upload.") },
      { h: "Acceptable use", p: p("Do not upload unlawful, infringing or harmful content, attempt to disrupt the service, or reverse engineer our software.") },
      { h: "Plans and billing", p: p("Paid plans renew automatically until cancelled. Annual plans may be refunded within 14 days. Prices may change with 30 days' notice.") },
      { h: "Termination & liability", p: p("We may suspend accounts that violate these terms. To the fullest extent permitted by law, our liability is limited to fees paid in the prior 12 months.") },
    ],
  },
  {
    slug: "cookies", title: "Cookie Policy", updated: "September 1, 2025", intro: "This page lists the cookies and local storage we use and how to control them.",
    sections: [
      { h: "Strictly necessary", p: p("Session, theme, language and cookie-consent preferences. These cannot be switched off as the service depends on them.") },
      { h: "Analytics", p: p("If you opt in, we use anonymised usage analytics to understand which features are helpful.") },
      { h: "Marketing", p: p("If you opt in, we measure the effectiveness of our campaigns. We never share your photos with advertisers.") },
      { h: "Managing cookies", p: p("Use the cookie banner to change your choices, or clear site data in your browser settings.") },
    ],
  },
  {
    slug: "dmca", title: "DMCA & Copyright", updated: "September 1, 2025", intro: "We respect intellectual property. If you believe content on the service infringes your copyright, tell us.",
    sections: [
      { h: "Submitting a notice", p: p("Email dmca@lumora.example with: your contact details, a description of the work, the URL of the infringing content, a statement of good-faith belief, and a statement under penalty of perjury that you are authorised to act.") },
      { h: "Counter-notices", p: p("If your content was removed by mistake, you may submit a counter-notice with the same level of detail.") },
      { h: "Repeat infringers", p: p("We terminate accounts of repeat infringers in appropriate circumstances.") },
    ],
  },
  {
    slug: "accessibility", title: "Accessibility Statement", updated: "September 1, 2025", intro: "We aim to meet WCAG 2.2 Level AA across the marketing site and the editor.",
    sections: [
      { h: "What we do", p: p("Keyboard navigation, visible focus rings, ARIA labels, reduced-motion support and a high-contrast theme. The editor includes an accessibility checker for your own designs.") },
      { h: "Known limitations", p: p("Freehand canvas editing is inherently pointer-oriented. We provide keyboard alternatives for moving, resizing and layering objects, and continue to improve them.") },
      { h: "Feedback", p: p("Email accessibility@lumora.example. We respond within 3 business days.") },
    ],
  },
];

export const PRESS_FACTS = [["Founded", "2021"], ["Headquarters", "Portland, Oregon"], ["Team", "64 people in 14 countries"], ["Creators", "4.2 million (sample figure)"]];
export const PRESS_COVERAGE = [
  { outlet: "The Daily Pixel", title: "The browser photo editor that finally feels professional", date: "Sep 2025" },
  { outlet: "Creator Weekly", title: "Why small brands are switching to one-tab design", date: "Aug 2025" },
  { outlet: "Studio Notes", title: "Inside Lumora's new render engine", date: "Jul 2025" },
];

export const COMMUNITY_WORKS = Array.from({ length: 18 }, (_, i) => ({
  id: `w${i}`,
  title: ["Golden hour postcard", "Neon night story", "Minimal quote", "Autumn menu", "Podcast cover", "Beach polaroid", "Birthday bash", "Fitness plan", "Plant shop sale", "Wedding date", "Cosy reading nook", "Vinyl night", "Coffee special", "Roadtrip diary", "Poster type", "Yoga flow", "Pasta recipe", "City lights"][i],
  author: ["Imani B.", "Luca F.", "Hana T.", "Marcus W.", "Sofia A.", "Tariq A."][i % 6],
  likes: 120 + ((i * 97) % 880),
  remixes: 8 + ((i * 13) % 120),
  seed: `community-${i}`,
  ratio: i % 3 === 0 ? 1.25 : i % 3 === 1 ? 1 : 1.5,
}));
