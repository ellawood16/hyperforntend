import test from "node:test";
import assert from "node:assert/strict";
import { apkManifestFromBrands } from "../scripts/apk-manifest.mjs";

const backend = {
  frontend_origin: "https://www.livacoin.com",
  allowed_frontend_origins: ["https://www.livacoin.com", "https://livacoin.com"],
};

function brand(style: string, accent: string, background: string) {
  return {
    name: "LIVA",
    style,
    accent,
    colors: { background, surface: "#ffffff", surfaceSoft: "#ffffff", text: "#111111", muted: "#777777" },
    icons: { pwa512: "/icons/hyperapp-512.png" },
  };
}

test("the Android manifest opens the brand site for every template", () => {
  const manifests = ["apple", "anon", "binance"].map((style, index) => apkManifestFromBrands(
    brand(style, index === 2 ? "#F0B90B" : "#F56536", index === 1 ? "#F0EDE8" : "#FFFFFF"),
    backend,
  ));

  for (const manifest of manifests) {
    assert.equal(manifest.startUrl, "https://www.livacoin.com/");
    assert.equal(manifest.webManifestUrl, "https://www.livacoin.com/manifest.webmanifest");
    assert.equal(manifest.packageId, "com.livacoin.app");
    assert.equal(manifest.fallback, "webview");
    assert.deepEqual(manifest.additionalOrigins, ["https://livacoin.com"]);
    assert.equal("style" in manifest, false);
  }
  assert.equal(manifests[1].backgroundColor, "#F0EDE8");
  assert.equal(manifests[2].themeColor, "#F0B90B");
});

test("a different brand site produces a different Android package", () => {
  const manifest = apkManifestFromBrands(
    brand("anon", "#111111", "#222222"),
    { frontend_origin: "https://app.example.com", allowed_frontend_origins: ["https://app.example.com"] },
  );
  assert.equal(manifest.startUrl, "https://app.example.com/");
  assert.equal(manifest.packageId, "com.example.app");
});
