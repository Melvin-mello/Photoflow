export interface LegalDoc { slug: string; title: string; updated: string; intro: string; sections: { h: string; p: string }[] }
const updated = "02 January 2027";
const MAIL = "mainamelvin18@gmail.com";
const doc = (slug: string, title: string, intro: string, s: [string, string][]): LegalDoc => ({ slug, title, updated, intro, sections: s.map(([h, p]) => ({ h, p })) });
export const LEGAL: LegalDoc[] = [
  doc("privacy", "Privacy Policy", `Lumorama is run by Melvin Nderitu Maina in Kenya (${MAIL}), who is responsible for your personal data. This policy follows Kenya's Data Protection Act, 2019.`, [
    ["What we collect", "Account details: your name, email address and sign-in data. If you use Google sign-in, Google shares basic profile details with us. We also store your setup choices and what you save: designs, including the photos placed in them, versions, comments, saved templates, brand kit and uploaded files."],
    ["What stays on your device", "Photo effects are processed in your browser, but a design and the photos in it are saved automatically to your account. Video clips and music in the video editor are processed on your device and are not uploaded by the editor. Theme, language, presets and similar settings are kept in your browser."],
    ["Why we use it", "To create and secure your account, save your work, send account emails and answer you. We rely on our agreement with you to provide the service, on your consent where you choose an optional feature, and on our legitimate interest in keeping the service secure. We do not sell your data, and we do not use advertising or analytics trackers."],
    ["Who processes it", "Supabase (accounts, database and file storage), Cloudflare (website hosting and network security), Google (sign-in, fonts and account email delivery) and picsum.photos (sample images). These services receive technical data such as your IP address."],
    ["Gemini", "AI Studio and the guide can hand over to Google Gemini. Your photo or question goes to Google only when you send it there, under Google's own terms and privacy policy."],
    ["Arena", "The AI video page copies your prompt and links to Arena (arena.ai). It goes to Arena only when you paste and send it there, under Arena's own terms and privacy policy. Do not include private information."],
    ["Prompt drafts", "Drafts and saved prompts from the AI image and video pages are kept in your browser on your device."],
    ["Tips through Paystack", "Tips are optional. You pay on Paystack's page, and Paystack handles your card or mobile money details. Lumorama does not see your full payment details. The owner can see transaction records such as amount, date and payer contact details in Paystack."],
    ["Transfers outside Kenya", "These providers may process data outside Kenya. By using the service you understand that your data may be transferred, subject to the safeguards the law requires."],
    ["How long we keep it", "We keep account data until you delete it or your account. You can delete your account in Settings, Account. Providers may keep backups or logs for a limited time, and payment records may be kept where the law requires."],
    ["Your rights", `You may ask to access, correct, export or delete your data, or object to its use. Email ${MAIL}. You may also complain to the Office of the Data Protection Commissioner (odpc.go.ke).`],
    ["Children", "You must be at least 13. If you are under 18, a parent or guardian must agree before you use Lumorama. A parent or guardian can email us to have a child's data removed."],
  ]),
  doc("terms", "Terms of Service", "These terms are an agreement between you and Melvin Nderitu Maina, who runs Lumorama. By using it you accept them.", [
    ["Who can use it", "You must be at least 13. If you are under 18, you need a parent's or guardian's consent."],
    ["Your account", "Keep your sign-in details safe and tell us if you think someone else is using your account."],
    ["Your content", "You keep your rights in what you upload and create. You allow us to store and process it only to run the service for you. Only upload content you have the right to use."],
    ["Acceptable use", "Do not use Lumorama for anything unlawful, harmful, abusive or infringing, and do not try to break or overload it."],
    ["Free service and tips", "Lumorama is free. A tip is a voluntary one-time gift in KES or USD through Paystack. It buys no goods, features or priority. If you paid by mistake, email us and we will review a refund."],
    ["Other services", "Gemini, Arena, Google sign-in and Paystack have their own terms. AI results can be wrong, so check them before you use them."],
    ["Availability and liability", "The service is provided as it is and may change or stop. Keep your own copy of important work. As far as the law allows, we are not liable for indirect loss or lost data. Nothing here limits rights you have under the Consumer Protection Act, 2012 or other law."],
    ["Law and contact", `These terms are governed by the laws of Kenya. Contact ${MAIL}.`],
  ]),
  doc("cookies", "Cookies and Storage", "What Lumorama keeps in your browser.", [
    ["Necessary storage", "Browser storage keeps you signed in and remembers your theme, language, shortcuts, presets and notices. An offline cache holds the app and photos you share to it from your phone."],
    ["No tracking", "We do not set analytics or advertising cookies."],
    ["Other sites", "Google, Paystack and Cloudflare may set their own cookies for sign-in, payment or security."],
    ["Control", "You can clear site data in your browser settings. This signs you out and removes settings stored on the device."],
  ]),
  doc("dmca", "Copyright", "Tell us if something on Lumorama infringes your copyright, including under the Copyright Act of Kenya.", [
    ["Send a notice", `Email ${MAIL} with your contact details, the work you own, where the copy is, and a statement that your notice is accurate and that you are the owner or authorised to act.`],
    ["Response", "We may remove content or close accounts that infringe. If your content was removed by mistake, reply with your explanation."],
  ]),
  doc("accessibility", "Accessibility", "We want Lumorama to work for as many people as possible. It has not had a formal accessibility audit.", [
    ["What is included", "Light, dark and high-contrast themes, keyboard shortcuts, labelled controls and reduced-motion support in many places."],
    ["Known limits", "Drawing and editing on the canvas mostly needs touch or a pointer."],
    ["Feedback", `Email ${MAIL} and tell us what was hard to use.`],
  ]),
];
