import { useT } from "@/i18n/I18nProvider";
import type { GuideStep, NewUserGuideController } from "../useNewUserGuide";
import "./apple-new-user-guide.css";

const STEPS: GuideStep[] = ["welcome", "deposit", "signal", "profit"];

export function AppleNewUserGuide({ guide }: { guide: NewUserGuideController }) {
  const t = useT();
  return (
    <section className="apple-new-user-guide" role="dialog" aria-labelledby="apple-guide-title">
      <div className="apple-new-user-guide-dots" aria-hidden="true">
        {STEPS.map(item => <span key={item} data-on={item === guide.step ? "true" : "false"} />)}
      </div>
      <p className="apple-new-user-guide-kicker">{t(`tour.${guide.step}Kicker`)}</p>
      <h2 id="apple-guide-title">{t(`tour.${guide.step}Title`)}</h2>
      <p>{t(`tour.${guide.step}Body`)}</p>
      {guide.step === "signal" && <p className="apple-new-user-guide-code" dir="ltr">{guide.demoCode}</p>}
      {guide.error && <p role="alert" className="apple-new-user-guide-error">{t(guide.error)}</p>}
      <div className="apple-new-user-guide-actions">
        {guide.step === "welcome" && <button type="button" className="apple-new-user-guide-primary" onClick={guide.showDeposit}>{t("tour.nextDeposit")}</button>}
        {guide.step === "deposit" && <button type="button" className="apple-new-user-guide-primary" onClick={guide.showSignal}>{t("tour.nextSignal")}</button>}
        {guide.step === "signal" && <button type="button" className="apple-new-user-guide-primary" disabled={guide.busy} onClick={() => void guide.implement()}>{t(guide.busy ? "tour.working" : "tour.implement")}</button>}
        {guide.step === "profit" && <button type="button" className="apple-new-user-guide-primary" disabled={guide.busy} onClick={() => void guide.finish()}>{t("tour.done")}</button>}
        {guide.step !== "profit" && <button type="button" className="apple-new-user-guide-skip" disabled={guide.busy} onClick={() => void guide.skip()}>{t("tour.skip")}</button>}
      </div>
    </section>
  );
}
