import { useEffect, useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { useT } from "@/i18n/I18nProvider";
import "./apple-gallery.css";

type GalleryManifest = { images?: unknown };

function imageSrc(name: string) {
  return `/gallery/${encodeURIComponent(name)}`;
}

function safeName(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9._-]+\.(jpe?g|png|webp|gif)$/i.test(value);
}

export function GalleryPage() {
  const t = useT();
  const [images, setImages] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/gallery/gallery.json")
      .then(response => response.ok ? response.json() as Promise<GalleryManifest> : { images: [] })
      .then(data => {
        if (cancelled) return;
        setImages(Array.isArray(data.images) ? data.images.filter(safeName) : []);
      })
      .catch(() => {
        if (!cancelled) setImages([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="apple-gallery">
      <TopBar back title={t("gallery.title")} />
      <div className="apple-gallery-body">
        {images.length === 0 ? (
          <p className="apple-gallery-empty">{t("gallery.empty")}</p>
        ) : (
          <div className="apple-gallery-grid">
            {images.map(name => (
              <button key={name} type="button" className="apple-gallery-item" onClick={() => setActive(name)} aria-label={t("gallery.open")}>
                <img src={imageSrc(name)} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      {active && (
        <div className="apple-gallery-lightbox" role="dialog" aria-modal="true" aria-label={t("gallery.title")} onClick={() => setActive(null)}>
          <img src={imageSrc(active)} alt="" />
          <button type="button" onClick={() => setActive(null)}>{t("common.close")}</button>
        </div>
      )}
    </div>
  );
}
