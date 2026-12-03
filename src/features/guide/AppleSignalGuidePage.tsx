import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { brandConfig } from "@/config/site";
import { useI18n, useT } from "@/i18n/I18nProvider";
import { Button } from "@/components/shared/Button";
import { mountSignalSimulation, type GuideCopy, type SignalSimulation } from "./signalSimulation";
import "./apple-signal-guide.css";

const LINES = [1, 2, 3, 4, 5, 6] as const;

export function AppleSignalGuidePage() {
  const t = useT();
  const { language } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simulation = useRef<SignalSimulation | null>(null);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const copy = useMemo<GuideCopy>(() => ({
    dir: language === "ar" ? "rtl" : "ltr",
    notifications: t("nav.notifications"),
    buy: t("signal.buy"),
    sell: t("signal.sell"),
    code: t("signal.code"),
    entry: t("signal.entry"),
    submit: t("signal.submit"),
    cancel: t("common.cancel"),
    implement: t("notif.implement"),
    implemented: t("notif.implemented"),
    opened: t("guide.opened"),
    balance: t("signal.balance"),
    minimum: t("signal.minimum"),
    activity: t("wallet.activity"),
    signals: t("signal.signals"),
    other: t("signal.other"),
    all: t("signal.all"),
    pending: t("tx.pending"),
    working: t("guide.working"),
    done: t("common.done"),
    brand: brandConfig.name,
    expiresOn: t("guide.expiresOn"),
    balanceValue: "1,250.00 USDT",
    minimumValue: "50.00 USDT",
  }), [language, t]);
  const copyRef = useRef(copy);
  copyRef.current = copy;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let active = true;
    const start = () => {
      if (!active || !canvasRef.current) return;
      simulation.current = mountSignalSimulation(canvasRef.current, () => copyRef.current, setStep);
    };
    void document.fonts.ready.then(start);
    return () => {
      active = false;
      simulation.current?.destroy();
      simulation.current = null;
    };
  }, []);

  if (brandConfig.style !== "apple") return <Navigate to="/" replace />;
  const number = step + 1;
  return <main className="apple-signal-guide">
    <h1>{t("guide.title")}</h1>
    <div className="apple-signal-guide-stage">
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
    <div className="apple-signal-guide-steps" aria-hidden="true">
      {LINES.map((item) => <span key={item} data-on={item <= number ? "true" : "false"} />)}
    </div>
    <p className="apple-signal-guide-kicker">{t(`guide.kicker${number}`)}</p>
    <p className="apple-signal-guide-line" aria-live="polite">{t(`guide.line${number}`)}</p>
    <div className="apple-signal-guide-actions">
      <Button type="button" variant="secondary" onClick={() => { setPaused((value) => { simulation.current?.setPaused(!value); return !value; }); }}>
        {paused ? t("guide.play") : t("guide.pause")}
      </Button>
      <Button type="button" onClick={() => { simulation.current?.replay(); setPaused(false); }}>{t("guide.replay")}</Button>
    </div>
  </main>;
}
