import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../src/i18n/I18nProvider";
import { GalleryPage } from "../src/features/gallery/GalleryPage";

test("the photo gallery page renders its Arabic and English title shell", () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <I18nProvider>
        <GalleryPage />
      </I18nProvider>
    </MemoryRouter>,
  );
  assert.match(html, /Photo gallery|معرض صور/);
  assert.match(html, /apple-gallery/);
});
