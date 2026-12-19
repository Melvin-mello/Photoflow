import { useState } from "react";
import { Link } from "react-router-dom";
import { Cookie } from "lucide-react";
import { storageKey } from "@/config/brand";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { Switch } from "@/components/ui/form";

interface Consent { necessary: true; analytics: boolean; marketing: boolean }
const KEY = storageKey("consent");
const read = (): Consent | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Consent | null;
  } catch {
    return null;
  }
};

export function CookieBanner() {
  const { t } = useI18n();
  const [consent, setConsent] = useState<Consent | null>(read);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState({ analytics: false, marketing: false });

  const save = (c: Consent) => {
    localStorage.setItem(KEY, JSON.stringify(c));
    setConsent(c);
    setCustom(false);
  };
  if (consent && !custom) return null;

  return (
    <>
      {!consent && (
        <div role="region" aria-label="Cookie consent" className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-3xl rounded-2xl border-[3px] border-line bg-surface p-4 shadow-lift sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Cookie className="hidden h-8 w-8 shrink-0 text-fg sm:block" aria-hidden />
            <div className="flex-1">
              <p className="font-display font-normal uppercase leading-[1.1] tracking-[-1px]">{t("cookie.title")}</p>
              <p className="text-sm font-semibold leading-[1.6] text-fg">
                We use essential cookies to run the app and optional ones to improve it. Read our <Link className="font-bold underline decoration-ref-purple decoration-[3px] underline-offset-[5px]" to="/legal/cookies">cookie policy</Link>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setCustom(true)}>{t("cookie.custom")}</Button>
              <Button size="sm" variant="secondary" onClick={() => save({ necessary: true, analytics: false, marketing: false })}>{t("cookie.reject")}</Button>
              <Button size="sm" onClick={() => save({ necessary: true, analytics: true, marketing: true })}>{t("cookie.accept")}</Button>
            </div>
          </div>
        </div>
      )}
      <Modal open={custom} onClose={() => setCustom(false)} title="Cookie preferences" description="Choose which cookies we may use."
        footer={<Button onClick={() => save({ necessary: true, ...draft })}>Save preferences</Button>}>
        <div className="space-y-5">
          <Switch checked label="Strictly necessary" description="Sign-in, security and saving your preferences. Always on." onChange={() => undefined} />
          <Switch checked={draft.analytics} onChange={(v) => setDraft({ ...draft, analytics: v })} label="Analytics" description="Anonymous usage statistics that help us improve the product." />
          <Switch checked={draft.marketing} onChange={(v) => setDraft({ ...draft, marketing: v })} label="Marketing" description="Measure campaigns and show relevant offers." />
        </div>
      </Modal>
    </>
  );
}
