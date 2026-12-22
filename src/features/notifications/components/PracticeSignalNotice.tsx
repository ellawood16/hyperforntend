import { useI18n, useT } from "@/i18n/I18nProvider";
import { usePracticeOnboarding } from "@/features/guide/useNewUserGuide";
import { SignalImplementAction } from "../templates/SignalImplementAction";

export function PracticeSignalNotice() {
  const t = useT();
  const { language } = useI18n();
  const practice = usePracticeOnboarding();
  const demo = practice.demo;
  if (!practice.active || !demo) return null;
  const href = `/asset/${encodeURIComponent(demo.network)}/${encodeURIComponent(demo.symbol)}?code=${encodeURIComponent(demo.code)}&direction=${encodeURIComponent(demo.direction)}`;
  return (
    <article className="practice-signal-notice py-6">
      <div className="flex min-h-10 w-full items-center gap-2 text-start">
        <span className="min-w-0 flex-1 text-body font-semibold text-app-primary">
          {demo.symbol} · {t(`signal.${demo.direction}`)}
        </span>
        <span className="text-label text-app-secondary">{language === "ar" ? "تجريبية" : "Practice"}</span>
      </div>
      <code dir="ltr" className="my-2 block select-all text-headline font-semibold tracking-wide text-app-primary">{demo.code}</code>
      <p className="text-body text-app-secondary">{t("tour.practiceNotice")}</p>
      <div className="mt-3">
        <SignalImplementAction implemented={false} to={href} tourId="practice-implement" />
      </div>
    </article>
  );
}
