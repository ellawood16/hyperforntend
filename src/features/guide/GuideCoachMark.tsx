import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { brandConfig } from "@/config/site";
import { useT } from "@/i18n/I18nProvider";
import type { GuideStep, NewUserGuideController } from "./useNewUserGuide";
import "./guide-coach.css";
import "./templates/apple-new-user-guide.css";
import "./templates/anon-new-user-guide.css";
import "./templates/binance-new-user-guide.css";

type Box = { top: number; left: number; width: number; height: number };
type Spot = { box: Box; selector: string; fallback: boolean };

function visibleNode(selector: string): HTMLElement | null {
  for (const node of document.querySelectorAll(selector)) {
    if (!(node instanceof HTMLElement)) continue;
    const rect = node.getBoundingClientRect();
    if (rect.width >= 2 && rect.height >= 2) return node;
  }
  return null;
}

function selectorsFor(step: GuideStep, creditedPath: string, demoPath: string): { target: string; fallback?: string } {
  if (step === "deposit") return { target: '[data-tour="deposit"]', fallback: '[data-tour="home"]' };
  if (step === "address") return { target: '[data-tour="copy-address"]' };
  if (step === "notifications") return { target: '[data-tour="notifications"]', fallback: '[data-tour="back"]' };
  if (step === "practice") return { target: '[data-tour="practice-implement"]' };
  if (step === "signal") {
    if (creditedPath !== demoPath) return { target: '[data-tour="back"]' };
    if (visibleNode('[data-tour="signal-submit"]')) return { target: '[data-tour="signal-submit"]' };
    return { target: '[data-tour="signal-open"]', fallback: '[data-tour="back"]' };
  }
  if (visibleNode('[data-tour="signal-done"]')) return { target: '[data-tour="signal-done"]' };
  if (visibleNode('[data-tour="balance"]')) return { target: '[data-tour="balance"]' };
  return { target: '[data-tour="home"]' };
}

function readSpot(step: GuideStep, path: string, demoPath: string): Spot | null {
  const { target, fallback } = selectorsFor(step, path, demoPath);
  const node = visibleNode(target) ?? (fallback ? visibleNode(fallback) : null);
  if (!node) return null;
  const rect = node.getBoundingClientRect();
  const pad = 8;
  const usedFallback = Boolean(fallback && !visibleNode(target));
  return {
    selector: usedFallback && fallback ? fallback : target,
    fallback: usedFallback,
    box: {
      top: Math.max(8, rect.top - pad),
      left: Math.max(8, rect.left - pad),
      width: Math.min(window.innerWidth - 16, rect.width + pad * 2),
      height: rect.height + pad * 2,
    },
  };
}

function hintKey(step: GuideStep, spot: Spot | null, path: string, demoPath: string) {
  if (step === "notifications" && spot?.fallback) return "tour.notificationsBackBody";
  if (step === "deposit" && spot?.fallback) return "tour.depositHomeBody";
  if (step === "signal" && path !== demoPath) return "tour.signalWrongBody";
  if (step === "signal" && spot?.selector.includes("signal-submit")) return "tour.signalBody";
  if (step === "signal") return "tour.signalOpenBody";
  if (step === "profit" && spot?.selector.includes("signal-done")) return "tour.profitCloseBody";
  if (step === "profit" && spot?.selector.includes("home")) return "tour.profitHomeBody";
  return `tour.${step}Body`;
}

export function GuideCoachMark({ guide }: { guide: NewUserGuideController }) {
  const t = useT();
  const location = useLocation();
  const style = brandConfig.style === "apple" || brandConfig.style === "binance" ? brandConfig.style : "anon";
  const root = useRef<HTMLDivElement>(null);
  const demoPath = `/asset/${guide.demoNetwork}/${guide.demoSymbol}`;
  const [spot, setSpot] = useState<Spot | null>(null);

  useLayoutEffect(() => {
    const update = () => setSpot(readSpot(guide.step, location.pathname, demoPath));
    update();
    const timer = window.setInterval(update, 250);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [demoPath, guide.step, location.pathname]);

  useEffect(() => {
    const node = root.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    if (!node?.showPopover) return;
    try {
      node.hidePopover?.();
      node.showPopover();
    } catch {
      // Older browsers keep the fixed overlay.
    }
  }, [guide.step, spot?.selector]);

  useEffect(() => {
    const { target, fallback } = selectorsFor(guide.step, location.pathname, demoPath);
    const node = visibleNode(target) ?? (fallback ? visibleNode(fallback) : null);
    node?.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
  }, [demoPath, guide.step, location.pathname, spot?.selector]);

  const hole = spot?.box;
  const viewportWidth = typeof window === "undefined" ? 390 : window.innerWidth;
  const viewportHeight = typeof window === "undefined" ? 844 : window.innerHeight;
  const placeBelow = hole ? hole.top + hole.height < viewportHeight * 0.55 : true;
  const cardWidth = Math.min(312, viewportWidth - 32);
  const cardLeft = hole
    ? Math.min(Math.max(16, hole.left + hole.width / 2 - cardWidth / 2), viewportWidth - cardWidth - 16)
    : 16;
  const arrowLeft = hole ? Math.min(Math.max(18, hole.left + hole.width / 2 - cardLeft), cardWidth - 18) : cardWidth / 2;
  const pointerLeft = hole ? hole.left + hole.width / 2 - 14 : 0;
  const showFinish = guide.step === "profit" && Boolean(spot?.selector.includes("balance"));
  const boxStyle = hole
    ? {
        top: placeBelow ? hole.top + hole.height + 42 : undefined,
        bottom: placeBelow ? undefined : viewportHeight - hole.top + 42,
        left: cardLeft,
        width: cardWidth,
      }
    : { bottom: 96, left: 16, right: 16 };

  return (
    <div
      ref={root}
      className={`guide-coach guide-coach--${style}`}
      popover="manual"
      role="dialog"
      aria-labelledby="guide-coach-title"
    >
      {hole && (
        <>
          <div className="guide-coach-dim" style={{ top: 0, left: 0, right: 0, height: hole.top }} />
          <div className="guide-coach-dim" style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }} />
          <div className="guide-coach-dim" style={{ top: hole.top, left: 0, width: hole.left, height: hole.height }} />
          <div className="guide-coach-dim" style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }} />
          <div className="guide-coach-ring" style={{ top: hole.top, left: hole.left, width: hole.width, height: hole.height }} />
          <span
            className={`guide-coach-pointer ${placeBelow ? "is-up" : "is-down"}`}
            style={{
              top: placeBelow ? hole.top + hole.height + 4 : Math.max(8, hole.top - 34),
              left: pointerLeft,
            }}
            aria-hidden="true"
          />
        </>
      )}
      {!hole && <div className="guide-coach-dim" style={{ inset: 0 }} />}
      <section className="guide-coach-card" style={boxStyle}>
        <span
          className={`guide-coach-arrow ${placeBelow ? "is-up" : "is-down"}`}
          style={{ left: arrowLeft }}
          aria-hidden="true"
        />
        <p className="guide-coach-kicker">{t(`tour.${guide.step}Kicker`)}</p>
        <h2 id="guide-coach-title">{t(`tour.${guide.step}Title`)}</h2>
        <p>{t(hintKey(guide.step, spot, location.pathname, demoPath))}</p>
        {guide.step === "practice" && <p className="guide-coach-code" dir="ltr">{guide.demoCode}</p>}
        {guide.error && <p role="alert" className="guide-coach-error">{t(guide.error)}</p>}
        <div className="guide-coach-actions">
          {showFinish && (
            <button type="button" className="guide-coach-primary" disabled={guide.busy} onClick={() => void guide.finish()}>
              {t("tour.done")}
            </button>
          )}
          {!showFinish && (
            <button type="button" className="guide-coach-skip" disabled={guide.busy} onClick={() => void guide.skip()}>
              {t("tour.skip")}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
