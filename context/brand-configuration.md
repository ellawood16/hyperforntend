# Frontend brand configuration

Edit `src/config/brand.json` before building a brand deployment. `style` accepts
`apple`, `anon`, or `binance`. The Anon style uses the configured palette and a
light default; Binance uses a dark trading-inspired layout; Apple uses a light
monochrome layout. The old `classic` and `dark` values map to Apple and Binance.
Set `name`, `supportEmail`, `accent`, and the palette values for the brand.
The visitor's saved light/dark preference takes precedence over the default.

Set `icons.favicon` for the browser tab icon (SVG, PNG, or ICO),
`icons.appleTouch` for the Apple home-screen icon (PNG), and `icons.pwa192` /
`icons.pwa512` for installed-app and notification icons (192×192 and 512×512 PNG).
Place each brand's images in `public/icons/` and use paths such as
`/icons/my-brand.svg`. The bundled Hyperapp images are the default. The 512px
image should have enough padding to work as a maskable icon.
The HTML, web app manifest, and service worker are generated from these settings;
rebuild and deploy after changing them (restart Vite during development).
The service worker cache version changes with the brand settings so an updated
deployment replaces the previous brand's cached shell.

The floating support menu reads `telegramSupportUrl` and `telegramChannelUrl`
from the same `src/config/brand.json`. Set full `https://t.me/...` links for the
support account and channel. Empty values keep the corresponding option disabled
with a "Coming soon" label. The button appears above the bottom navigation on
authenticated pages. Rebuild after setting the links.

The API origin is set separately through `VITE_API_BASE`. Keep this aligned
with the backend's `brand.json`. Rebuild the frontend after changing the file.

Share previews for Facebook, Telegram, and WhatsApp live in
`src/config/link-previews.json`. `siteUrl` is the public address Facebook
fetches, currently `https://livacoin.com`. Each page has a `path`, `title`,
`description`, and an `image` under `public/`. The `/` entry is the default
card. Add another path, rebuild, and deploy to publish a different card.
Preview images must be public files; Facebook reads the built HTML, not the
React app. A local change does not appear on livacoin.com until that deploy.

The Android download is built from these same files, for whichever `style` is
selected. `npm run apk` reads the frontend name, colors, and icon together with
`frontend_origin` in `backend/brand.json`, writes `android/twa-manifest.json`,
and builds an APK that opens that site. The file is published at
`public/downloads/app.apk`. Keep `android/release.keystore` and
`android/signing.local.properties`; replacing them changes the app identity.
