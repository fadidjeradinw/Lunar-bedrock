# Lunar BE Overlay Client APK (On Top of Original Minecraft Bedrock)

This repo builds a **real native Android Floating Overlay APK** inside `android-overlay/` that runs **on top of original Minecraft Bedrock Edition** (`com.mojang.minecraftpe`) — no clone game and no `npm`/`esbuild` conflicts during APK compilation.

## Build & Download From Your Phone (No USB / No PC)

1. Push/sync this repository to GitHub.
2. Open GitHub on your phone → **Actions** tab → **Build Lunar BE Overlay APK**.
3. Wait ~1–2 minutes for Gradle to compile `app-debug.apk`.
4. Tap **LunarBE-Overlay-Client** under **Artifacts** to download and install the APK.
5. Grant **Display over other apps** (`SYSTEM_ALERT_WINDOW`), then tap **Launch Minecraft + Overlay**.

## Built-In `.mcpack` Client Pack

Open the **mcpack** tab in the web launcher to generate and download a real `.mcpack` resource pack (custom crosshair, low fire, no pumpkin blur, dark Lunar hotbar, FPS boost particles, Item Physics, Freelook HUD helper, and JSON UI tag) that imports straight into original Minecraft Bedrock Edition.
