import { createHash, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { apkManifestFromBrands } from "./apk-manifest.mjs";

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(frontendRoot, "..");
const androidRoot = resolve(repoRoot, "android");
const toolchain = resolve(androidRoot, ".toolchain");

function xml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  })[character]);
}

function write(path, contents) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    cwd: options.cwd,
    env: { ...process.env, ...options.env },
  });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed.`);
}

function ensureJdk() {
  const home = resolve(toolchain, "jdk");
  if (existsSync(resolve(home, "bin/keytool"))) return home;
  mkdirSync(toolchain, { recursive: true });
  const archive = resolve(toolchain, "jdk.tar.gz");
  const before = new Set(readdirSync(toolchain));
  run("curl", ["-fsSL", "-o", archive, "https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse?project=jdk"]);
  run("tar", ["-xzf", archive, "-C", toolchain]);
  const extracted = readdirSync(toolchain).find((name) => !before.has(name) && name !== "jdk.tar.gz");
  if (!extracted) throw new Error("The downloaded JDK could not be found.");
  run("mv", [resolve(toolchain, extracted), home]);
  return home;
}

function ensureSdk(javaHome) {
  const sdk = resolve(toolchain, "android-sdk");
  const manager = resolve(sdk, "cmdline-tools/latest/bin/sdkmanager");
  if (!existsSync(manager)) {
    mkdirSync(sdk, { recursive: true });
    const archive = resolve(toolchain, "commandlinetools.zip");
    run("curl", ["-fsSL", "-o", archive, "https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"]);
    run("unzip", ["-q", "-o", archive, "-d", resolve(toolchain, "cmdline-extract")]);
    mkdirSync(resolve(sdk, "cmdline-tools"), { recursive: true });
    run("mv", [resolve(toolchain, "cmdline-extract/cmdline-tools"), resolve(sdk, "cmdline-tools/latest")]);
  }
  const env = { JAVA_HOME: javaHome, ANDROID_HOME: sdk, PATH: `${resolve(javaHome, "bin")}:${process.env.PATH}` };
  run("bash", ["-lc", `yes | ${JSON.stringify(manager)} --sdk_root=${JSON.stringify(sdk)} --licenses`], { env });
  run(manager, [`--sdk_root=${sdk}`, "platforms;android-34", "build-tools;34.0.0"], { env });
  return sdk;
}

function ensureGradle() {
  const home = resolve(toolchain, "gradle-8.7");
  if (existsSync(resolve(home, "bin/gradle"))) return resolve(home, "bin/gradle");
  const archive = resolve(toolchain, "gradle.zip");
  run("curl", ["-fsSL", "-o", archive, "https://services.gradle.org/distributions/gradle-8.7-bin.zip"]);
  run("unzip", ["-q", "-o", archive, "-d", toolchain]);
  return resolve(home, "bin/gradle");
}

function signing(javaHome, manifest) {
  const keystore = resolve(androidRoot, "release.keystore");
  const properties = resolve(androidRoot, "signing.local.properties");
  if (!existsSync(keystore) || !existsSync(properties)) {
    const password = randomBytes(18).toString("base64url");
    run(resolve(javaHome, "bin/keytool"), [
      "-genkeypair", "-keystore", keystore, "-alias", "android", "-keyalg", "RSA",
      "-keysize", "2048", "-validity", "10000", "-storepass", password, "-keypass", password,
      "-dname", `CN=${manifest.name}, O=${manifest.name}, C=US`,
    ]);
    write(properties, `storeFile=release.keystore\nstorePassword=${password}\nkeyAlias=android\nkeyPassword=${password}\n`);
    chmodSync(properties, 0o600);
  }
  const stored = Object.fromEntries(readFileSync(properties, "utf8").trim().split("\n").map((line) => line.split("=")));
  const listed = spawnSync(resolve(javaHome, "bin/keytool"), [
    "-list", "-v", "-keystore", keystore, "-alias", stored.keyAlias, "-storepass", stored.storePassword,
  ], { encoding: "utf8" });
  const fingerprint = listed.stdout.match(/SHA256:\s*([0-9A-F:]+)/)?.[1];
  if (!fingerprint) throw new Error("Could not read the Android signing fingerprint.");
  return fingerprint;
}

function writeProject(manifest) {
  const hosts = [manifest.host, ...manifest.additionalOrigins.map((origin) => new URL(origin).hostname)];
  const hostData = [...new Set(hosts)].map((host) => `        <data android:scheme="https" android:host="${xml(host)}"/>`).join("\n");
  const extraOrigins = manifest.additionalOrigins.length
    ? `      <meta-data android:name="android.support.customtabs.trusted.ADDITIONAL_TRUSTED_ORIGINS" android:resource="@array/additional_trusted_origins"/>\n`
    : "";
  write(resolve(androidRoot, "twa-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  write(resolve(androidRoot, "settings.gradle"), `pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = "BrandApk"
include ":app"
`);
  write(resolve(androidRoot, "build.gradle"), `plugins { id "com.android.application" version "8.5.2" apply false }
`);
  write(resolve(androidRoot, "gradle.properties"), `android.useAndroidX=true
org.gradle.jvmargs=-Xmx2g
`);
  write(resolve(androidRoot, "app/build.gradle"), `plugins { id "com.android.application" }

def keystoreProperties = new Properties()
keystoreProperties.load(new FileInputStream(rootProject.file("signing.local.properties")))

android {
    namespace "${manifest.packageId}"
    compileSdk 34
    defaultConfig {
        applicationId "${manifest.packageId}"
        minSdk 21
        targetSdk 34
        versionCode 1
        versionName "1"
    }
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
    signingConfigs {
        release {
            storeFile rootProject.file(keystoreProperties["storeFile"])
            storePassword keystoreProperties["storePassword"]
            keyAlias keystoreProperties["keyAlias"]
            keyPassword keystoreProperties["keyPassword"]
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
        }
    }
}

dependencies {
    implementation "com.google.androidbrowserhelper:androidbrowserhelper:2.5.0"
}
`);
  write(resolve(androidRoot, "app/src/main/AndroidManifest.xml"), `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET"/>
    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW"/>
            <category android:name="android.intent.category.BROWSABLE"/>
            <data android:scheme="https"/>
        </intent>
    </queries>
    <application android:icon="@drawable/ic_launcher" android:label="@string/appName" android:theme="@style/Theme.App">
        <activity android:name="com.google.androidbrowserhelper.trusted.LauncherActivity" android:exported="true">
            <meta-data android:name="android.support.customtabs.trusted.DEFAULT_URL" android:value="@string/launchUrl"/>
            <meta-data android:name="android.support.customtabs.trusted.FALLBACK_STRATEGY" android:value="@string/fallbackStrategy"/>
            <meta-data android:name="android.support.customtabs.trusted.STATUS_BAR_COLOR" android:value="@color/themeColor"/>
            <meta-data android:name="android.support.customtabs.trusted.NAVIGATION_BAR_COLOR" android:value="@color/backgroundColor"/>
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
        <provider android:name="androidx.core.content.FileProvider" android:authorities="\${applicationId}.fileprovider" android:exported="false" android:grantUriPermissions="true">
            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/filepaths"/>
        </provider>
    </application>
</manifest>
`);
  write(resolve(androidRoot, "app/src/main/res/values/strings.xml"), `<resources>
    <string name="appName">${xml(manifest.name)}</string>
    <string name="launchUrl">${xml(manifest.startUrl)}</string>
    <string name="fallbackStrategy">${xml(manifest.fallback)}</string>
</resources>
`);
  write(resolve(androidRoot, "app/src/main/res/values/colors.xml"), `<resources>
    <color name="themeColor">${xml(manifest.themeColor)}</color>
    <color name="backgroundColor">${xml(manifest.backgroundColor)}</color>
</resources>
`);
  write(resolve(androidRoot, "app/src/main/res/values/arrays.xml"), `<resources>
    <string-array name="additional_trusted_origins">
${manifest.additionalOrigins.map((origin) => `        <item>${xml(origin)}</item>`).join("\n")}
    </string-array>
</resources>
`);
  write(resolve(androidRoot, "app/src/main/res/values/styles.xml"), `<resources>
    <style name="Theme.App" parent="android:Theme.DeviceDefault.Light.NoActionBar">
        <item name="android:windowBackground">@color/backgroundColor</item>
        <item name="android:statusBarColor">@color/themeColor</item>
        <item name="android:navigationBarColor">@color/backgroundColor</item>
    </style>
</resources>
`);
  write(resolve(androidRoot, "app/src/main/res/xml/filepaths.xml"), `<paths><files-path path="twa_splash/" name="twa_splash"/></paths>
`);
  const icon = resolve(frontendRoot, "public", manifest.iconPath.slice(1));
  if (!existsSync(icon)) throw new Error(`Missing icon file ${manifest.iconPath}.`);
  mkdirSync(resolve(androidRoot, "app/src/main/res/drawable"), { recursive: true });
  copyFileSync(icon, resolve(androidRoot, "app/src/main/res/drawable/ic_launcher.png"));
}

function writeAssetLinks(manifest, fingerprint) {
  const statement = {
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: manifest.packageId,
      sha256_cert_fingerprints: [fingerprint],
    },
  };
  write(resolve(frontendRoot, "public/.well-known/assetlinks.json"), `${JSON.stringify([statement], null, 2)}\n`);
}

const frontendBrand = JSON.parse(readFileSync(resolve(frontendRoot, "src/config/brand.json"), "utf8"));
const backendBrand = JSON.parse(readFileSync(resolve(repoRoot, "backend/brand.json"), "utf8"));
const manifest = apkManifestFromBrands(frontendBrand, backendBrand);
write(resolve(androidRoot, "twa-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
const javaHome = ensureJdk();
const fingerprint = signing(javaHome, manifest);
writeAssetLinks(manifest, fingerprint);
writeProject(manifest);
const sdk = ensureSdk(javaHome);
write(resolve(androidRoot, "local.properties"), `sdk.dir=${sdk}\n`);
const gradle = ensureGradle();
run(gradle, ["assembleRelease", "--no-daemon"], {
  cwd: androidRoot,
  env: { JAVA_HOME: javaHome, ANDROID_HOME: sdk, PATH: `${resolve(javaHome, "bin")}:${process.env.PATH}` },
});
const built = resolve(androidRoot, "app/build/outputs/apk/release/app-release.apk");
const published = resolve(frontendRoot, "public/downloads/app.apk");
mkdirSync(dirname(published), { recursive: true });
copyFileSync(built, published);
const digest = createHash("sha256").update(readFileSync(published)).digest("hex");
console.log(`Built ${manifest.name} for ${manifest.startUrl}`);
console.log(`APK ${published}`);
console.log(`sha256 ${digest}`);
