import test from "node:test";
import assert from "node:assert/strict";
import { applyPreview } from "../pwa/linkPreviews";

test("default link preview writes Arabic Open Graph tags with an absolute image", () => {
  const html = applyPreview("<html><head><title>LIVA</title></head><body></body></html>", {
    path: "/",
    title: "LIVA — ابدأ الآن",
    description: "إشارات يومية، وجائزة الإحالة.",
    image: "/previews/default.jpg",
  }, "https://www.livacoin.com");
  assert.match(html, /<title>LIVA — ابدأ الآن<\/title>/);
  assert.match(html, /property="og:title" content="LIVA — ابدأ الآن"/);
  assert.match(html, /property="og:description" content="إشارات يومية، وجائزة الإحالة\."/);
  assert.match(html, /property="og:image" content="https:\/\/www\.livacoin\.com\/previews\/default\.jpg"/);
  assert.match(html, /property="og:url" content="https:\/\/www\.livacoin\.com\/"/);
});
