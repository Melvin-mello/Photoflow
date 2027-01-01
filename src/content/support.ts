export interface HelpArticle { slug: string; title: string; summary: string; steps: string[]; tip: string }
export interface HelpCategory { slug: string; title: string; blurb: string; articles: HelpArticle[] }
const a = (slug: string, title: string, summary: string, steps: string[], tip: string): HelpArticle => ({ slug, title, summary, steps, tip });
export const HELP: HelpCategory[] = [
  { slug: "getting-started", title: "Getting started", blurb: "Your first design.", articles: [
    a("create-your-first-design", "Create your first design", "Start from a photo, a template or a blank canvas.", ["Open the dashboard and tap New design.", "Choose a size.", "Add a photo.", "Use the tools to edit, then tap Export."], "The dashboard guide shows every button."),
    a("import-photos", "Add photos", "From your device, a link, the camera or samples.", ["Tap Add in the editor.", "Choose a source.", "Pick your photo."], "Photos can be up to 25 MB."),
    a("install-as-app", "Install on your phone", "Add Lumorama to your home screen.", ["Open the site in Chrome.", "Choose Install app in the browser menu.", "On Android, share a photo from your gallery and pick Lumorama."], "Sharing works after installing, on supported Android browsers."),
  ] },
  { slug: "editing", title: "Editing", blurb: "Photos, collages and video.", articles: [
    a("adjust-light-and-color", "Adjust light and colour", "Exposure, contrast, warmth and more.", ["Select a photo.", "Open Adjust.", "Move the sliders."], "Hold to compare with the original."),
    a("use-filters", "Use filters", "Apply a look and set its strength.", ["Open Filters.", "Tap a look.", "Change Intensity."], "Apply to all works across photos."),
    a("remove-background", "Remove a background", "Cut out a subject.", ["Select a photo.", "Open Backdrop.", "Tap Remove background."], "Plain backgrounds work best."),
    a("make-a-collage", "Make a collage", "Several photos in one layout.", ["Open Collage.", "Pick a layout.", "Add photos."], "Adjust gutter and corners."),
    a("edit-video", "Edit a video", "Trim, split, add text and music.", ["Switch to video mode.", "Import clips.", "Edit, then tap Export video."], "Video exports as WebM. Clips are not saved to your account, so export before you leave."),
    a("ai-studio", "Use AI Studio", "Edit with Google Gemini.", ["Open AI Studio and pick a tool.", "Send your photo to Gemini.", "Save the result and add it back."], "Your photo goes to Google under Google's terms."),
  ] },
  { slug: "account", title: "Account and export", blurb: "Saving, password and deletion.", articles: [
    a("export-your-design", "Export your design", "PNG, JPG or WebP.", ["Tap Export.", "Choose format and scale.", "Tap Download."], "PNG and WebP can be transparent."),
    a("reset-password", "Reset your password", "Get back into your account.", ["Tap Forgot password on the log-in page.", "Open the email link in the same browser.", "Choose a new password."], "Check your spam folder."),
    a("delete-account", "Delete your account", "Remove your account and saved work.", ["Open Settings, Account.", "Tap Delete account.", "Confirm."], "This cannot be undone."),
    a("tips", "Buy me a coffee", "An optional tip.", ["Tap the gold coffee seal.", "Choose KES or USD and an amount.", "Finish on Paystack."], "Tips unlock nothing. Everything is already free."),
  ] },
];
export const ALL_ARTICLES = HELP.flatMap((c) => c.articles.map((art) => ({ ...art, category: c })));
export const FAQ = [
  { q: "Is Lumorama really free?", a: "Yes. There is no subscription. Tips are optional." },
  { q: "Do I need to install anything?", a: "No. It runs in your browser. Installing it is optional." },
  { q: "Are my photos uploaded?", a: "Designs and the photos in them are saved to your account. Video clips stay on your device." },
  { q: "What can I export?", a: "PNG, JPG and WebP images, and WebM video." },
  { q: "Does it work offline?", a: "The app may open offline, but signing in and saving need a connection." },
  { q: "Is there a mobile app?", a: "There is no app store app. You can install the website on your phone." },
];
export const PRICING_FAQ = [
  { q: "Do I need a subscription?", a: "No. Lumorama is free." },
  { q: "Are tips refundable?", a: "If you paid by mistake, email us and we will review it." },
];
