# Build LunarCraft BE Android APK (No USB / Mobile)

This project cannot compile a binary `.apk` inside a browser-only or Node-only container because Android SDK, Gradle, and Java are not installed here. All ready-to-build APK configuration files are included in this repo:

- `.github/workflows/build-apk.yml` — GitHub Actions workflow that automatically compiles `app-debug.apk` in the cloud on push or manual run.
- `capacitor.config.json` — Capacitor Android config (`com.lunarcraft.bedrock`, `webDir: "dist"`).
- `public/twa-manifest.json` — Pre-filled Trusted Web Activity config for PWABuilder / Bubblewrap.

## Fastest Way From Your Phone (Zero USB, Zero PC)

1. Connect/sync this project to a GitHub repository.
2. Open the repository in your phone browser → **Actions** tab → **Build Android APK**.
3. Wait ~2 minutes for the build to finish, then tap **LunarCraft-BE-APK** under **Artifacts** to download `app-debug.apk` to your phone and install it.

Or use the **APK** tab inside the app to copy your live HTTPS URL into **pwabuilder.com** and generate a signed `.apk` directly in your browser.
