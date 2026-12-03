import { Button } from "@/components/shared/Button";
import { useT } from "@/i18n/I18nProvider";

const ANDROID_APK_URL = import.meta.env.VITE_ANDROID_APK_URL?.trim() || "/downloads/app.apk";

export function RegistrationChoice({ onWeb }: { onWeb: () => void }) {
  const t = useT();

  return (
    <div className="flex flex-col gap-5 text-center">
      <div className="text-headline text-app-success">✓</div>
      <h1 className="text-title text-app-primary">{t("referral.readyTitle")}</h1>
      <p className="text-body text-app-secondary">{t("referral.readyBody")}</p>

      <a href={ANDROID_APK_URL} download="app.apk"
        className="inline-flex w-full items-center justify-center gap-2 rounded-chip bg-app-surface-soft px-6 py-3 text-body font-semibold text-app-primary hover:bg-app-surface-muted">
        {t("referral.installWebApp")}
      </a>
      <p className="text-label text-app-secondary">{t("referral.installInstructions")}</p>

      <Button fullWidth variant="ghost" onClick={onWeb}>{t("referral.continueWeb")}</Button>
    </div>
  );
}
