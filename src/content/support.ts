export interface HelpArticle { slug: string; title: string; summary: string; steps: string[]; tip: string }
export interface HelpCategory { slug: string; title: string; blurb: string; articles: HelpArticle[] }

const a = (slug: string, title: string, summary: string, steps: string[], tip: string): HelpArticle => ({ slug, title, summary, steps, tip });

export const HELP: HelpCategory[] = [
  {
    slug: "getting-started", title: "Getting started", blurb: "Your first design, from import to export.",
    articles: [
      a("create-your-first-design", "Create your first design", "Start from a photo, a template or a blank canvas.", ["Click New design in the app.", "Choose a size preset or enter a custom size.", "Drag a photo onto the canvas or pick a sample.", "Use the tool rail on the left to edit."], "Press ⌘/Ctrl + K to open the command palette and search every action."),
      a("import-photos", "Import photos from anywhere", "Drag-and-drop, file picker, clipboard, URL or camera.", ["Open the Import dialog from the top bar.", "Choose a source: device, URL, camera or sample.", "Photos over 25 MB are rejected; very large images are downscaled to 4096 px."], "You can paste an image straight from your clipboard with ⌘/Ctrl + V."),
      a("keyboard-shortcuts", "Keyboard shortcuts", "Work faster with a keyboard-first workflow.", ["Press ? inside the editor to open the cheatsheet.", "Undo with ⌘/Ctrl + Z, redo with Shift + ⌘/Ctrl + Z.", "Nudge selected layers with the arrow keys; hold Shift for bigger steps."], "Power users can toggle Power mode in Settings."),
      a("install-as-app", "Install Lumora as an app", "Use the PWA for offline editing.", ["Open the Download page.", "Click Install app (Chrome, Edge) or Share → Add to Home Screen (Safari).", "Local projects keep working offline."], "Offline projects sync the next time you connect."),
    ],
  },
  {
    slug: "editing", title: "Editing photos", blurb: "Adjustments, filters, retouching and more.",
    articles: [
      a("adjust-light-and-color", "Adjust light and colour", "Use exposure, contrast, highlights and warmth.", ["Select your photo and open Adjust.", "Start with Exposure, then Highlights and Shadows.", "Use Warmth and Tint to correct colour casts.", "Double-click any slider to reset it."], "Hold the compare button to check progress against the original."),
      a("use-filters", "Apply and tune filters", "48 filters across six categories.", ["Open Filters and pick a category.", "Tap a thumbnail to preview.", "Use the Intensity slider to blend the look."], "Use Apply to all images to unify a collage."),
      a("retouch-portraits", "Retouch portraits", "Skin smoothing, blemishes, teeth and eyes.", ["Open Retouch with a portrait selected.", "Raise Skin smooth gently.", "Choose a brush, size it slightly above the target, and tap."], "Keep skin smoothing under 35% for a natural look."),
      a("remove-background", "Remove a background", "Cut out a subject in one click.", ["Select the photo and open Background.", "Click Remove background.", "Use Feather to soften the edge, then choose a new backdrop."], "Plain backdrops cut out best with the built-in model."),
      a("curves-and-hsl", "Curves and the HSL mixer", "Advanced colour control.", ["In Adjust, scroll to Curves.", "Lift shadows, mids or highlights independently.", "Use the HSL mixer to shift a single colour band."], "Subtle moves look best: keep each slider within ±30."),
    ],
  },
  {
    slug: "collage-and-design", title: "Collage & design", blurb: "Layouts, text, stickers and layers.",
    articles: [
      a("make-a-collage", "Make a collage", "Pick a layout and fill the cells.", ["Open Collage and choose a layout.", "Click a cell to add a photo, or drag photos between cells.", "Adjust gutter, padding and corner radius."], "Pinch or use the Zoom slider to reposition a photo inside its cell."),
      a("add-and-style-text", "Add and style text", "30+ fonts, curves, outlines and pills.", ["Open Text and click Add text.", "Double-click the text on the canvas to edit.", "Use the panel for font, spacing, curve, outline and shadow."], "Text presets give you ready-made lockups."),
      a("stickers-shapes-overlays", "Stickers, shapes and overlays", "Decorate with original artwork.", ["Open Stickers.", "Pick a sticker, shape, emoji or overlay.", "Use blend modes to mix overlays like light leaks."], "Overlays work best in Screen or Soft light blend modes."),
      a("work-with-layers", "Work with layers and masks", "Reorder, group, lock and mask.", ["Open Layers from the rail.", "Drag to reorder, or use the arrow buttons.", "Choose a mask shape or clip a layer to the one below."], "Shift-click to select several layers and group them."),
      a("brand-kit", "Use your Brand Kit", "Auto-apply logos, colours and fonts.", ["Open Brand Kit in the app and add your assets.", "In the editor, open AI → Brand kit.", "Click Auto-apply to restyle the design."], "Team plans can lock brand kits for everyone."),
    ],
  },
  {
    slug: "export-and-share", title: "Export & share", blurb: "Formats, sizes, resizing and publishing.",
    articles: [
      a("export-your-design", "Export your design", "PNG, JPG and WebP at up to 4×.", ["Click Export in the top bar.", "Choose format, quality and scale.", "Toggle Transparent background for PNG/WebP."], "JPG at 85% is the best balance of size and quality for social."),
      a("magic-resize", "Magic Resize for multiple platforms", "Convert one design to many sizes.", ["Open Crop & Resize.", "Tick the platforms you need under Magic Resize.", "Click Export all to download a ZIP."], "Check safe-zone overlays for Stories and Reels first."),
      a("schedule-posts", "Schedule posts on the calendar", "Plan content and drag between days.", ["Open Schedule in the app.", "Click a day to add a post.", "Drag a card to another day to reschedule."], "Publishing is mocked in the demo; connect your scheduler adapter to go live."),
      a("share-and-remix", "Share a design and allow remixes", "Public share pages with a remix button.", ["Click Share in the editor.", "Copy the share link.", "Viewers can open the page and click Remix."], "You can disable remixing in share settings."),
    ],
  },
  {
    slug: "account-and-billing", title: "Account & billing", blurb: "Plans, invoices and security.",
    articles: [
      a("change-your-plan", "Change or cancel your plan", "Upgrade, downgrade or cancel any time.", ["Open Settings → Billing.", "Choose a plan, or select Cancel subscription.", "Access continues until the end of the billing period."], "Switching to yearly saves 33%."),
      a("download-invoices", "Download invoices", "Find receipts for every payment.", ["Open Settings → Billing.", "Scroll to Invoices.", "Click Download beside an invoice."], "Add your VAT ID in the billing details to include it on invoices."),
      a("reset-password", "Reset your password", "Regain access to your account.", ["Click Forgot password on the log-in page.", "Enter your email and check your inbox.", "Open the link and choose a new password."], "Links expire after 60 minutes."),
      a("invite-teammates", "Invite teammates", "Roles for owners, admins, editors and viewers.", ["Open Team.", "Click Invite and enter an email.", "Pick a role; you can change it later."], "Viewers can comment but not edit."),
    ],
  },
  {
    slug: "troubleshooting", title: "Troubleshooting", blurb: "Fix common problems fast.",
    articles: [
      a("editor-is-slow", "The editor feels slow", "Speed up large projects.", ["Close other heavy tabs.", "Reduce canvas zoom while editing.", "Try images under 4000 px on the longest side."], "Preview quality is lower than export quality by design."),
      a("export-failed", "My export failed", "Why large exports can fail.", ["Try a lower scale (2× instead of 4×).", "Make sure you have free memory.", "Use JPG instead of PNG for huge canvases."], "Browsers cap canvas size; 8000 px is a safe maximum."),
    ],
  },
];

export const ALL_ARTICLES = HELP.flatMap((c) => c.articles.map((art) => ({ ...art, category: c })));

export const FAQ = [
  { q: "Is Lumora really free?", a: "Yes. The free plan includes the full photo editor, collage maker and 48 filters. Pro unlocks premium templates, retouching, background removal and 4× export." },
  { q: "Do I need to install anything?", a: "No. Lumora runs in your browser, and you can install it as a PWA for offline editing." },
  { q: "Are my photos uploaded to a server?", a: "Editing happens on your device. Photos are only stored in the cloud if you save a project to your account." },
  { q: "What file formats can I export?", a: "PNG, JPG and WebP at 1×, 2× or 4×, with optional transparency. Video exports as MP4/WebM." },
  { q: "Can I use designs commercially?", a: "Yes. Everything you create is yours, including on the free plan. Premium assets can be used in your own designs but not resold as-is." },
  { q: "Is there a mobile app?", a: "The web app is fully responsive and installable. Native iOS and Android apps are on our roadmap." },
  { q: "How does the Team plan work?", a: "Teams share a brand kit, templates and projects, with roles and commenting. Five seats are included; extra seats are billed per month." },
  { q: "Can I cancel anytime?", a: "Absolutely. Cancel in two clicks from Billing and keep Pro until the end of your period." },
];

export const PRICING_FAQ = [
  { q: "Can I switch plans later?", a: "Yes, upgrade or downgrade at any time. Changes are prorated." },
  { q: "Do you offer student or non-profit discounts?", a: "Yes — 50% off for verified students, teachers and registered non-profits. Contact us." },
  { q: "What payment methods do you accept?", a: "All major credit and debit cards, plus Apple Pay and Google Pay." },
  { q: "Is there a refund policy?", a: "Annual plans can be refunded within 14 days of purchase." },
];
