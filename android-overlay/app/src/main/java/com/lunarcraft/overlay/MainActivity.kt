package com.lunarcraft.overlay

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private var crosshairEnabled = true
    private var cpsEnabled = true
    private var clockEnabled = true
    private var freelookEnabled = true
    private var itemPhysicsBadgeEnabled = true
    private var crosshairStyle = "cross"
    private var overlayRunning = false

    private lateinit var statusText: TextView
    private lateinit var toggleOverlayBtn: Button
    private lateinit var styleBtn: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val dp = { v: Int ->
            TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP,
                v.toFloat(),
                resources.displayMetrics
            ).toInt()
        }

        val prefs = getSharedPreferences("lunar_overlay", MODE_PRIVATE)
        crosshairEnabled = prefs.getBoolean("crosshair", true)
        cpsEnabled = prefs.getBoolean("cps", true)
        clockEnabled = prefs.getBoolean("clock", true)
        freelookEnabled = prefs.getBoolean("freelook", true)
        itemPhysicsBadgeEnabled = prefs.getBoolean("itemPhysics", true)
        crosshairStyle = prefs.getString("style", "cross") ?: "cross"

        val scroll = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#090B10"))
            isFillViewport = true
        }

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(42), dp(20), dp(28))
            gravity = Gravity.CENTER_HORIZONTAL
        }

        val title = TextView(this).apply {
            text = "Lunar BE Client"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 28f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            gravity = Gravity.CENTER
        }
        val subtitle = TextView(this).apply {
            text = "Floating overlay drawn on top of original Minecraft Bedrock Edition"
            setTextColor(Color.parseColor("#38BDF8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            gravity = Gravity.CENTER
            setPadding(0, dp(6), 0, dp(22))
        }

        fun makeCard(): LinearLayout {
            return LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = GradientDrawable().apply {
                    setColor(Color.parseColor("#10141C"))
                    cornerRadius = dp(18).toFloat()
                    setStroke(dp(1), Color.parseColor("#24FFFFFF"))
                }
                setPadding(dp(18), dp(18), dp(18), dp(18))
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                ).apply {
                    bottomMargin = dp(16)
                }
            }
        }

        val launchCard = makeCard()
        statusText = TextView(this).apply {
            text = if (canDrawOverlays()) "Overlay permission: Enabled" else "Overlay permission: Required"
            setTextColor(if (canDrawOverlays()) Color.parseColor("#4ADE80") else Color.parseColor("#FBBF24"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setPadding(0, 0, 0, dp(14))
        }

        val launchMcBtn = Button(this).apply {
            text = "Launch Minecraft + Overlay"
            setTextColor(Color.parseColor("#052E16"))
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#22C55E"))
                cornerRadius = dp(14).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(52)
            ).apply {
                bottomMargin = dp(10)
            }
            setOnClickListener {
                if (!ensureOverlayPermission()) return@setOnClickListener
                startOverlayService()
                launchOriginalMinecraft()
            }
        }

        toggleOverlayBtn = Button(this).apply {
            text = "Start Floating Overlay"
            setTextColor(Color.parseColor("#E0F2FE"))
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#17253D"))
                cornerRadius = dp(14).toFloat()
                setStroke(dp(1), Color.parseColor("#38BDF8"))
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(48)
            )
            setOnClickListener {
                if (overlayRunning) {
                    stopOverlayService()
                } else {
                    if (!ensureOverlayPermission()) return@setOnClickListener
                    startOverlayService()
                }
            }
        }

        launchCard.addView(statusText)
        launchCard.addView(launchMcBtn)
        launchCard.addView(toggleOverlayBtn)

        val modsCard = makeCard()
        val modsTitle = TextView(this).apply {
            text = "Overlay Modules"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            setPadding(0, 0, 0, dp(10))
        }
        modsCard.addView(modsTitle)

        fun addToggle(label: String, initial: Boolean, onChanged: (Boolean) -> Unit) {
            val sw = Switch(this).apply {
                text = label
                isChecked = initial
                setTextColor(Color.parseColor("#E2E8F0"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
                setPadding(0, dp(10), 0, dp(10))
                setOnCheckedChangeListener { _, isChecked ->
                    onChanged(isChecked)
                    savePrefs()
                    if (overlayRunning) startOverlayService()
                }
            }
            modsCard.addView(sw)
        }

        addToggle("Pass-Through Crosshair", crosshairEnabled) { crosshairEnabled = it }
        addToggle("CPS Tap Counter", cpsEnabled) { cpsEnabled = it }
        addToggle("Floating Clock", clockEnabled) { clockEnabled = it }
        addToggle("Freelook Quick-Toggle Button", freelookEnabled) { freelookEnabled = it }
        addToggle("Item Physics Indicator Chip", itemPhysicsBadgeEnabled) { itemPhysicsBadgeEnabled = it }

        styleBtn = Button(this).apply {
            text = "Crosshair style: $crosshairStyle"
            setTextColor(Color.WHITE)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#181E2B"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#2AFFFFFF"))
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(46)
            ).apply {
                topMargin = dp(12)
            }
            setOnClickListener {
                crosshairStyle = when (crosshairStyle) {
                    "cross" -> "dot"
                    "dot" -> "circle"
                    else -> "cross"
                }
                text = "Crosshair style: $crosshairStyle"
                savePrefs()
                if (overlayRunning) startOverlayService()
            }
        }
        modsCard.addView(styleBtn)

        val hint = TextView(this).apply {
            text = "Note: This client sits on top of original Minecraft (com.mojang.minecraftpe) without replacing the game. Pair with the Lunar BE .mcpack for flat Item Physics drops, Low Fire, and custom crosshair."
            setTextColor(Color.parseColor("#94A3B8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            gravity = Gravity.CENTER
            setPadding(dp(8), dp(4), dp(8), dp(8))
        }

        root.addView(title)
        root.addView(subtitle)
        root.addView(launchCard)
        root.addView(modsCard)
        root.addView(hint)
        scroll.addView(root)
        setContentView(scroll)
    }

    override fun onResume() {
        super.onResume()
        val ok = canDrawOverlays()
        statusText.text = if (ok) "Overlay permission: Enabled" else "Overlay permission: Tap launch to enable"
        statusText.setTextColor(if (ok) Color.parseColor("#4ADE80") else Color.parseColor("#FBBF24"))
    }

    private fun savePrefs() {
        getSharedPreferences("lunar_overlay", MODE_PRIVATE).edit()
            .putBoolean("crosshair", crosshairEnabled)
            .putBoolean("cps", cpsEnabled)
            .putBoolean("clock", clockEnabled)
            .putBoolean("freelook", freelookEnabled)
            .putBoolean("itemPhysics", itemPhysicsBadgeEnabled)
            .putString("style", crosshairStyle)
            .apply()
    }

    private fun canDrawOverlays(): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)
    }

    private fun ensureOverlayPermission(): Boolean {
        if (canDrawOverlays()) return true
        Toast.makeText(this, "Enable Display over other apps for Lunar BE Client", Toast.LENGTH_LONG).show()
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:$packageName")
        )
        startActivity(intent)
        return false
    }

    private fun startOverlayService() {
        val intent = Intent(this, FloatingHudService::class.java).apply {
            putExtra("crosshair", crosshairEnabled)
            putExtra("cps", cpsEnabled)
            putExtra("clock", clockEnabled)
            putExtra("freelook", freelookEnabled)
            putExtra("itemPhysics", itemPhysicsBadgeEnabled)
            putExtra("style", crosshairStyle)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(intent)
        } else {
            startService(intent)
        }
        overlayRunning = true
        toggleOverlayBtn.text = "Stop Floating Overlay"
    }

    private fun stopOverlayService() {
        stopService(Intent(this, FloatingHudService::class.java))
        overlayRunning = false
        toggleOverlayBtn.text = "Start Floating Overlay"
    }

    private fun launchOriginalMinecraft() {
        val launchIntent = packageManager.getLaunchIntentForPackage("com.mojang.minecraftpe")
        if (launchIntent != null) {
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(launchIntent)
            return
        }
        try {
            val uriIntent = Intent(Intent.ACTION_VIEW, Uri.parse("minecraft://")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(uriIntent)
        } catch (_: Exception) {
            Toast.makeText(this, "Original Minecraft Bedrock is not installed", Toast.LENGTH_LONG).show()
        }
    }
}
