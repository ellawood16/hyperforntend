import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { brandConfig } from "@/config/site";
import { useI18n } from "@/i18n/I18nProvider";

const SLIDES = [
  { to: "/notifications", title: "wallet.promoSignalTitle", body: "wallet.promoSignalBody", art: "signal" },
  { to: "/receive", title: "wallet.promoDepositTitle", body: "wallet.promoDepositBody", art: "deposit" },
  { to: "/copy", title: "wallet.promoCopyTitle", body: "wallet.promoCopyBody", art: "copy" },
  { to: "/team", title: "wallet.promoTeamTitle", body: "wallet.promoTeamBody", art: "team" },
] as const;

function SlideArt({ kind }: { kind: (typeof SLIDES)[number]["art"] }) {
  if (kind === "signal") {
    return <svg viewBox="0 0 88 64" aria-hidden="true"><rect x="6" y="10" width="76" height="44" rx="12" /><path d="M18 42l14-12 10 7 20-16" /><circle cx="62" cy="21" r="3.2" /></svg>;
  }
  if (kind === "deposit") {
    return <svg viewBox="0 0 88 64" aria-hidden="true"><circle cx="44" cy="32" r="18" /><path d="M44 22v20M34 32h20" /></svg>;
  }
  if (kind === "copy") {
    return <svg viewBox="0 0 88 64" aria-hidden="true"><rect x="14" y="16" width="40" height="32" rx="8" /><rect x="34" y="10" width="40" height="32" rx="8" /></svg>;
  }
  return <svg viewBox="0 0 88 64" aria-hidden="true"><circle cx="32" cy="28" r="8" /><circle cx="56" cy="28" r="8" /><path d="M18 48c1.5-7 7-10 14-10s12.5 3 14 10M42 48c1.5-7 7-10 14-10s12.5 3 14 10" /></svg>;
}

export function AppleHomePromo() {
  const { t, language } = useI18n();
  const track = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);

  const scrollToIndex = (next: number, behavior: ScrollBehavior) => {
    const element = track.current;
    if (!element) return;
    const target = (next + SLIDES.length) % SLIDES.length;
    const width = element.clientWidth;
    element.scrollTo({ left: (language === "ar" ? -1 : 1) * target * width, behavior });
    indexRef.current = target;
    setIndex(target);
  };

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const sync = () => {
      const width = element.clientWidth || 1;
      const next = Math.max(0, Math.min(SLIDES.length - 1, Math.round(Math.abs(element.scrollLeft) / width)));
      if (indexRef.current === next) return;
      indexRef.current = next;
      setIndex(next);
    };
    element.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      element.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const timer = window.setInterval(() => {
      if (paused.current || document.hidden || !track.current) return;
      const target = (indexRef.current + 1) % SLIDES.length;
      const width = track.current.clientWidth;
      track.current.scrollTo({ left: (language === "ar" ? -1 : 1) * target * width, behavior: "smooth" });
    }, 4200);
    return () => window.clearInterval(timer);
  }, [language]);

  return <section
    className="apple-promo"
    aria-roledescription="carousel"
    aria-label={t("wallet.whatIs", { name: brandConfig.name })}
    onMouseEnter={() => { paused.current = true; }}
    onMouseLeave={() => { paused.current = false; }}
    onFocusCapture={() => { paused.current = true; }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) paused.current = false; }}
  >
    <div className="apple-promo-heading">
      <h2>{t("wallet.whatIs", { name: brandConfig.name })}</h2>
      <Link to="/how">{t("wallet.promoAll")}</Link>
    </div>
    <div className="apple-promo-frame">
      <div className="apple-promo-track" ref={track}>
        {SLIDES.map(slide => <Link className="apple-promo-slide" to={slide.to} key={slide.title}>
          <span className="apple-promo-copy">
            <strong>{t(slide.title)}</strong>
            <span>{t(slide.body)} <ChevronRight className="apple-balance-card-chevron" size={16} aria-hidden="true" /></span>
          </span>
          <span className="apple-promo-art"><SlideArt kind={slide.art} /></span>
        </Link>)}
      </div>
      <div className="apple-promo-dots">
        {SLIDES.map((slide, dot) => <button
          key={slide.title}
          type="button"
          aria-label={t("wallet.promoSlide", { current: String(dot + 1), total: String(SLIDES.length) })}
          aria-current={dot === index}
          onClick={() => scrollToIndex(dot, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth")}
        />)}
      </div>
    </div>
  </section>;
}
