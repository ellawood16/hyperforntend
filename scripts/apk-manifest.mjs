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

function xml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  })[character]);
}

/** AndroidManifest for the Trusted Web Activity wrapper. */
export function twaAndroidManifestXml(manifest) {
  const hosts = [manifest.host, ...manifest.additionalOrigins.map((origin) => new URL(origin).hostname)];
  const hostData = [...new Set(hosts)].map((host) => `        <data android:scheme="https" android:host="${xml(host)}"/>`).join("\n");
  const extraOrigins = manifest.additionalOrigins.length
    ? `            <meta-data android:name="android.support.customtabs.trusted.ADDITIONAL_TRUSTED_ORIGINS" android:resource="@array/additional_trusted_origins"/>\n`
    : "";
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET"/>
    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW"/>
            <category android:name="android.intent.category.BROWSABLE"/>
            <data android:scheme="https"/>
        </intent>
        <intent>
            <action android:name="android.support.customtabs.action.CustomTabsService"/>
        </intent>
    </queries>
    <application android:icon="@drawable/ic_launcher" android:label="@string/appName" android:theme="@style/Theme.App">
        <activity android:name="com.google.androidbrowserhelper.trusted.LauncherActivity" android:exported="true">
            <meta-data android:name="android.support.customtabs.trusted.DEFAULT_URL" android:value="@string/launchUrl"/>
            <meta-data android:name="android.support.customtabs.trusted.FALLBACK_STRATEGY" android:value="@string/fallbackStrategy"/>
            <meta-data android:name="android.support.customtabs.trusted.STATUS_BAR_COLOR" android:resource="@color/themeColor"/>
            <meta-data android:name="android.support.customtabs.trusted.NAVIGATION_BAR_COLOR" android:resource="@color/backgroundColor"/>
            <meta-data android:name="android.support.customtabs.trusted.FILE_PROVIDER_AUTHORITY" android:value="\${applicationId}.fileprovider"/>
${extraOrigins}            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW"/>
                <category android:name="android.intent.category.DEFAULT"/>
                <category android:name="android.intent.category.BROWSABLE"/>
${hostData}
            </intent-filter>
        </activity>
        <activity android:name="com.google.androidbrowserhelper.trusted.WebViewFallbackActivity" android:exported="false" android:configChanges="orientation|screenSize"/>
        <provider android:name="androidx.core.content.FileProvider" android:authorities="\${applicationId}.fileprovider" android:exported="false" android:grantUriPermissions="true">
            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/filepaths"/>
        </provider>
    </application>
</manifest>
`;
}
