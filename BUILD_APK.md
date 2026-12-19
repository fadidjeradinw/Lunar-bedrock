# Flarial BE Real Overlay APK & Pack Studio

This repository builds a clean **native Android overlay APK** inside `android-overlay/` that runs on top of original Minecraft Bedrock Edition (`com.mojang.minecraftpe`), plus a web studio that generates **real `.mcpack` resource packs and `@minecraft/server` behavior packs**.

## Honest Limitation

Android blocks normal `SYSTEM_ALERT_WINDOW` overlay apps from reading or changing Minecraft Bedrock's internal engine (no real Armor HUD, Coords, FreeLook, Zoom, or Item Physics from an overlay alone). All fake/mock widgets have been removed.

## What Actually Works in the APK (`android-overlay/`)

1. **Pass-Through Center Crosshair** (`FLAG_NOT_TOUCHABLE` — 4 outlined styles: `cross`, `dot`, `circle`, `tshape`)
2. **Real System Clock** (`HH:mm`)
3. **Real Millisecond Stopwatch** (`SystemClock.elapsedRealtime()`, Start / Pause / Reset)
4. **Real Screen Refresh Rate (Hz) + Battery %** (`display.refreshRate` & `BatteryManager`)

## Build & Download From Your Phone (GitHub Actions)

1. Push/sync this repository to GitHub.
2. Open GitHub on your phone → **Actions** tab → **Build Flarial BE Overlay APK**.
3. Wait ~1–2 minutes for Gradle 8.7 to compile `app-debug.apk`.
4. Tap **FlarialBE-Overlay-Client** under **Artifacts** to download and install the APK.
5. Grant **Display over other apps**, then tap **Launch Minecraft + Real Overlay**.

## Real In-Game Features via `.mcpack` & Scripts

- **Resource Pack tab**: Custom Crosshair PNG, Low Fire PNGs, No Pumpkin Blur PNG, Clear Fog JSONs (overworld/water/lava/powder snow), Glass Dark Hotbar PNGs, No Rain/Snow PNGs, and HUD Pack Tag.
- **Scripts Pack tab**: Real `@minecraft/server` scripts for Actionbar Coords & Day Counter, Private Death Coords, Low HP Alert, Kill Streak Counter, `!fb` Fullbright, and `!timer` Stopwatch.
