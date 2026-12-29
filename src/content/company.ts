







export interface LegalDoc { slug: string; title: string; updated: string; intro: string; sections: { h: string; p: string }[] }
const p = (s: string) => s;
export const LEGAL: LegalDoc[] = [
  {
    slug: "privacy", title: "Privacy Policy", updated: "September 1, 2025", intro: "We build tools for creators and we treat your photos and data with care. This policy explains what we collect, why, and the choices you have. (Sample text — have counsel review before launch.)",
    sections: [
      { h: "Information we collect", p: p("Account details (name, email), projects and assets you save to the cloud, usage analytics (if you consent), and billing metadata from our payment processor. Photos you edit locally never leave your device unless you save them.") },
      { h: "How we use it", p: p("To provide and improve the service, prevent abuse, and communicate with you about your account. We do not sell personal information.") },
      { h: "Cookies", p: p("Essential cookies keep you signed in. Analytics and marketing cookies are off until you opt in. Manage choices any time in our cookie preferences.") },
      { h: "Your rights", p: p("You may access, export, correct or delete your data. Visit Settings → Account or contact mainamelvin18@gmail.com. Residents of the EEA, UK and California have additional rights.") },
      { h: "Retention & security", p: p("We keep data while your account is active and delete it within 30 days of account deletion. Data is encrypted in transit and at rest.") },
    ],
  },
  {
    slug: "terms", title: "Terms of Service", updated: "September 1, 2025", intro: "By using the service you agree to these terms. (Sample text — have counsel review before launch.)",
    sections: [
      { h: "Your account", p: p("You are responsible for your account credentials and for all activity under it. You must be at least 13 years old.") },
      { h: "Your content", p: p("You own what you create. You grant us a limited licence to host and process your content solely to provide the service. You confirm you have the rights to anything you upload.") },
      { h: "Acceptable use", p: p("Do not upload unlawful, infringing or harmful content, attempt to disrupt the service, or reverse engineer our software.") },
      { h: "Plans", p: p("Lumorama currently offers one free plan and does not take payments.") },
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
      { h: "Submitting a notice", p: p("Email mainamelvin18@gmail.com with: your contact details, a description of the work, the URL of the infringing content, a statement of good-faith belief, and a statement under penalty of perjury that you are authorised to act.") },
      { h: "Counter-notices", p: p("If your content was removed by mistake, you may submit a counter-notice with the same level of detail.") },
      { h: "Repeat infringers", p: p("We terminate accounts of repeat infringers in appropriate circumstances.") },
    ],
  },
  {
    slug: "accessibility", title: "Accessibility Statement", updated: "September 1, 2025", intro: "We aim to meet WCAG 2.2 Level AA across the marketing site and the editor.",
    sections: [
      { h: "What we do", p: p("Keyboard navigation, visible focus rings, ARIA labels, reduced-motion support and a high-contrast theme. The editor includes an accessibility checker for your own designs.") },
      { h: "Known limitations", p: p("Freehand canvas editing is inherently pointer-oriented. We provide keyboard alternatives for moving, resizing and layering objects, and continue to improve them.") },
      { h: "Feedback", p: p("Email mainamelvin18@gmail.com. We respond within 3 business days.") },
    ],
  },
];


