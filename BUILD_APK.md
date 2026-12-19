# Flarial BE ClickGUI Overlay APK (On Top of Original Minecraft Bedrock)

This repository builds a **native Android floating ClickGUI overlay APK** inside `android-overlay/` that runs on top of original Minecraft Bedrock Edition (`com.mojang.minecraftpe`).

## Build & Download From Your Phone (No USB / No PC)

1. Push/sync this repository to GitHub.
2. Open GitHub on your phone → **Actions** tab → **Build Flarial BE Overlay APK**.
3. Wait ~1–2 minutes for Gradle 8.7 to compile `app-debug.apk`.
4. Tap **FlarialBE-Overlay-Client** under **Artifacts** to download and install the APK.
5. Grant **Display over other apps** (`SYSTEM_ALERT_WINDOW`), then tap **Launch Minecraft + ClickGUI**.
6. Tap the floating **`F`** button anytime over Minecraft to open the in-game ClickGUI toggle panel.

## Built-In `.mcpack` & Scripts Exporters

- **Modules tab**: Configures 24 Flarial-inspired modules (Item Physics, Freelook, Fullbright, Zoom, Clear Fog, Low Fire, No Pumpkin Blur, Glass Hotbar, FPS Boost, Custom Crosshair) and downloads a real `.mcpack` resource pack.
- **Scripts tab**: Bundles `@minecraft/server` utilities inspired by `flarialmc/scripts` into a downloadable Behavior Pack (enable Beta APIs in World Settings).
