import type { ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/i18n/I18nProvider";

export function AuthShell({ children }: { children: ReactNode }) {
  const { t, language, setLanguage } = useI18n();
  return (
    <main className="auth-page">
      <header className="auth-page-header">
        <div className="auth-page-brand">{siteConfig.name}</div>
        <div className="auth-page-language" role="group" aria-label={t("profile.language")}>
          <button
            type="button"
            lang="en"
            aria-pressed={language === "en"}
            onClick={() => setLanguage("en")}
          >
            {t("profile.languageEnglish")}
          </button>
          <button
            type="button"
            lang="ar"
            aria-pressed={language === "ar"}
            onClick={() => setLanguage("ar")}
          >
            {t("profile.languageArabic")}
          </button>
        </div>
      </header>
      <div className="auth-page-main">{children}</div>
    </main>
  );
}
