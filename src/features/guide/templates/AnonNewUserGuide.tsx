import { useT } from "@/i18n/I18nProvider";
import type { NewUserGuideController } from "../useNewUserGuide";
import "./anon-new-user-guide.css";

export function AnonNewUserGuide({ guide }: { guide: NewUserGuideController }) {
  const t = useT();
  return (
    <section className="anon-new-user-guide" role="dialog" aria-labelledby="anon-guide-title">
      <p className="anon-new-user-guide-kicker">{t(`tour.${guide.step}Kicker`)}</p>
      <h2 id="anon-guide-title">{t(`tour.${guide.step}Title`)}</h2>
      <p>{t(`tour.${guide.step}Body`)}</p>
      {guide.step === "signal" && <code dir="ltr">{guide.demoCode} · {t("signal.buy")}</code>}
      {guide.error && <p role="alert" className="anon-new-user-guide-error">{t(guide.error)}</p>}
      <div className="anon-new-user-guide-actions">
        {guide.step === "welcome" && <button type="button" className="anon-new-user-guide-primary" onClick={guide.showDeposit}>{t("tour.nextDeposit")}</button>}
        {guide.step === "deposit" && <button type="button" className="anon-new-user-guide-primary" onClick={guide.showSignal}>{t("tour.nextSignal")}</button>}
        {guide.step === "signal" && <button type="button" className="anon-new-user-guide-primary" disabled={guide.busy} onClick={() => void guide.implement()}>{t(guide.busy ? "tour.working" : "tour.implement")}</button>}
        {guide.step === "profit" && <button type="button" className="anon-new-user-guide-primary" disabled={guide.busy} onClick={() => void guide.finish()}>{t("tour.done")}</button>}
        {guide.step !== "profit" && <button type="button" className="anon-new-user-guide-skip" disabled={guide.busy} onClick={() => void guide.skip()}>{t("tour.skip")}</button>}
      </div>
    </section>
  );
}
