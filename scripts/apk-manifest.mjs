/** Build input for the Android app. The template style does not choose the site. */

function sanitizeLabel(label) {
  const cleaned = label.toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/^([0-9])/, "_$1");
  if (!cleaned) throw new Error(`Cannot use “${label}” in an Android package id.`);
  return cleaned;
}

export function packageIdFromHostname(hostname) {
  const labels = String(hostname || "").toLowerCase().split(".").filter(Boolean);
  const trimmed = labels[0] === "www" || labels[0] === "app" ? labels.slice(1) : labels;
  if (trimmed.length < 2) throw new Error("The site address needs a full domain name.");
  return `${trimmed.reverse().map(sanitizeLabel).join(".")}.app`;
}

function httpsOrigin(value, label) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be an https address.`);
  }
  if (url.protocol !== "https:") throw new Error(`${label} must be an https address.`);
  return url.origin;
}

function color(value, label) {
  if (!/^#[0-9a-fA-F]{6}$/.test(value || "")) throw new Error(`${label} must be a #RRGGBB color.`);
  return value.toUpperCase();
}

export function apkManifestFromBrands(frontendBrand, backendBrand) {
  const name = String(frontendBrand?.name || "").trim();
  if (!name) throw new Error("The frontend brand name is required.");
  const iconPath = frontendBrand?.icons?.pwa512;
  if (!iconPath?.startsWith("/") || !iconPath.toLowerCase().endsWith(".png")) {
    throw new Error("icons.pwa512 must be a PNG path such as /icons/brand-512.png.");
  }
  const origin = httpsOrigin(backendBrand?.frontend_origin, "frontend_origin");
  const url = new URL(origin);
  const additionalOrigins = [...new Set((backendBrand?.allowed_frontend_origins || [])
    .map((value) => httpsOrigin(value, "allowed_frontend_origins")))]
    .filter((value) => value !== origin);

  return {
    name,
    packageId: packageIdFromHostname(url.hostname),
    host: url.hostname,
    origin,
    startUrl: `${origin}/`,
    themeColor: color(frontendBrand.accent, "accent"),
    backgroundColor: color(frontendBrand.colors?.background, "colors.background"),
    iconPath,
    webManifestUrl: `${origin}/manifest.webmanifest`,
    fallback: "webview",
    additionalOrigins,
  };
}
