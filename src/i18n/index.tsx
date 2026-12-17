import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { storageKey } from "@/config/brand";

export type Locale = "en" | "es" | "fr";
export const LOCALES: { id: Locale; label: string }[] = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
  { id: "fr", label: "Français" },
];

const en = {
  "nav.features": "Features", "nav.templates": "Templates", "nav.pricing": "Pricing", "nav.blog": "Blog", "nav.help": "Help",
  "nav.login": "Log in", "nav.start": "Start free", "nav.openApp": "Open app",
  "hero.eyebrow": "Photo editor · Collage maker · Social studio",
  "hero.title": "Make every photo feel finished.",
  "hero.body": "Edit, retouch, collage and resize for every platform — in one beautifully fast studio that works right in your browser.",
  "hero.cta": "Start editing — it's free", "hero.cta2": "Browse templates",
  "footer.tagline": "The friendly studio for photos worth posting.", "footer.rights": "All rights reserved.",
  "cookie.title": "Your privacy, your choice", "cookie.accept": "Accept all", "cookie.reject": "Necessary only", "cookie.custom": "Customize",
  "common.language": "Language", "common.theme": "Theme",
} as const;
export type MessageKey = keyof typeof en;

const es: Record<MessageKey, string> = {
  "nav.features": "Funciones", "nav.templates": "Plantillas", "nav.pricing": "Precios", "nav.blog": "Blog", "nav.help": "Ayuda",
  "nav.login": "Iniciar sesión", "nav.start": "Empieza gratis", "nav.openApp": "Abrir app",
  "hero.eyebrow": "Editor de fotos · Collages · Estudio social",
  "hero.title": "Que cada foto luzca terminada.",
  "hero.body": "Edita, retoca, crea collages y ajusta tamaños para cada plataforma, en un estudio rápido que funciona en tu navegador.",
  "hero.cta": "Empieza a editar: es gratis", "hero.cta2": "Ver plantillas",
  "footer.tagline": "El estudio amigable para fotos que merecen publicarse.", "footer.rights": "Todos los derechos reservados.",
  "cookie.title": "Tu privacidad, tu decisión", "cookie.accept": "Aceptar todo", "cookie.reject": "Solo necesarias", "cookie.custom": "Personalizar",
  "common.language": "Idioma", "common.theme": "Tema",
};

const fr: Record<MessageKey, string> = {
  "nav.features": "Fonctionnalités", "nav.templates": "Modèles", "nav.pricing": "Tarifs", "nav.blog": "Blog", "nav.help": "Aide",
  "nav.login": "Se connecter", "nav.start": "Commencer", "nav.openApp": "Ouvrir l'app",
  "hero.eyebrow": "Éditeur photo · Collages · Studio social",
  "hero.title": "Chaque photo, enfin terminée.",
  "hero.body": "Retouchez, composez des collages et redimensionnez pour chaque plateforme, dans un studio ultra rapide, directement dans votre navigateur.",
  "hero.cta": "Commencer — c'est gratuit", "hero.cta2": "Parcourir les modèles",
  "footer.tagline": "Le studio convivial pour des photos qui méritent d'être publiées.", "footer.rights": "Tous droits réservés.",
  "cookie.title": "Votre vie privée, votre choix", "cookie.accept": "Tout accepter", "cookie.reject": "Nécessaires uniquement", "cookie.custom": "Personnaliser",
  "common.language": "Langue", "common.theme": "Thème",
};

const DICTS: Record<Locale, Record<MessageKey, string>> = { en, es, fr };
interface I18nCtx { locale: Locale; setLocale: (l: Locale) => void; t: (k: MessageKey) => string }
const Ctx = createContext<I18nCtx>({ locale: "en", setLocale: () => undefined, t: (k) => en[k] });
const KEY = storageKey("locale");

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem(KEY) as Locale | null;
    return saved && saved in DICTS ? saved : "en";
  });
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const value = useMemo<I18nCtx>(
    () => ({
      locale,
      setLocale: (l) => {
        localStorage.setItem(KEY, l);
        setLocaleState(l);
      },
      t: (k) => DICTS[locale][k] ?? en[k],
    }),
    [locale],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useI18n = (): I18nCtx => useContext(Ctx);
