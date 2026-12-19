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
    private var keystrokesEnabled = true
    private var freelookEnabled = true
    private var zoomEnabled = true
    private var itemPhysicsEnabled = true
    private var fullbrightEnabled = true
    private var crosshairStyle = "cross"
    private var accentHex = "#FF2E4C"
    private var overlayRunning = false

    private lateinit var statusText: TextView
    private lateinit var toggleOverlayBtn: Button
    private lateinit var styleBtn: Button
    private lateinit var colorBtn: Button

    private val accentChoices = listOf(
        "#FF2E4C" to "Flarial Crimson",
        "#22D3EE" to "Glacier Cyan",
        "#A855F7" to "Amethyst Pulse",
        "#10B981" to "Emerald Viper",
        "#F59E0B" to "Solar Amber"
    )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val dp = { v: Int ->
            TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP,
                v.toFloat(),
                resources.displayMetrics
            ).toInt()
        }

        val prefs = getSharedPreferences("flarial_overlay", MODE_PRIVATE)
        crosshairEnabled = prefs.getBoolean("crosshair", true)
        cpsEnabled = prefs.getBoolean("cps", true)
        clockEnabled = prefs.getBoolean("clock", true)
        keystrokesEnabled = prefs.getBoolean("keystrokes", true)
        freelookEnabled = prefs.getBoolean("freelook", true)
        zoomEnabled = prefs.getBoolean("zoom", true)
        itemPhysicsEnabled = prefs.getBoolean("itemPhysics", true)
        fullbrightEnabled = prefs.getBoolean("fullbright", true)
        crosshairStyle = prefs.getString("style", "cross") ?: "cross"
        accentHex = prefs.getString("accent", "#FF2E4C") ?: "#FF2E4C"

        val scroll = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#0E0B0E"))
            isFillViewport = true
        }

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(42), dp(20), dp(28))
            gravity = Gravity.CENTER_HORIZONTAL
        }

        val title = TextView(this).apply {
            text = "Flarial BE Client"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 28f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            gravity = Gravity.CENTER
        }
        val subtitle = TextView(this).apply {
            text = "Floating ClickGUI overlay on top of original Minecraft Bedrock Edition"
            setTextColor(Color.parseColor(accentHex))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            gravity = Gravity.CENTER
            setPadding(0, dp(6), 0, dp(20))
        }

        fun makeCard(): LinearLayout {
            return LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = GradientDrawable().apply {
                    setColor(Color.parseColor("#171316"))
                    cornerRadius = dp(18).toFloat()
                    setStroke(dp(1), Color.parseColor("#1FFFFFFF"))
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
            text = if (canDrawOverlays()) "Overlay permission: Ready" else "Overlay permission: Required"
            setTextColor(if (canDrawOverlays()) Color.parseColor("#4ADE80") else Color.parseColor("#FBBF24"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setPadding(0, 0, 0, dp(14))
        }

        val launchMcBtn = Button(this).apply {
            text = "Launch Minecraft + ClickGUI"
            setTextColor(Color.WHITE)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor(accentHex))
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
            text = "Start Floating ClickGUI"
            setTextColor(Color.parseColor("#F4F4F5"))
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#221C21"))
                cornerRadius = dp(14).toFloat()
                setStroke(dp(1), Color.parseColor(accentHex))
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
            text = "Default ClickGUI Modules"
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
                setTextColor(Color.parseColor("#E4E4E7"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
                setPadding(0, dp(9), 0, dp(9))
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
        addToggle("Touch Keystrokes (WASD)", keystrokesEnabled) { keystrokesEnabled = it }
        addToggle("Freelook Quick Button", freelookEnabled) { freelookEnabled = it }
        addToggle("Zoom Quick Button", zoomEnabled) { zoomEnabled = it }
        addToggle("Item Physics Chip", itemPhysicsEnabled) { itemPhysicsEnabled = it }
        addToggle("Fullbright Chip", fullbrightEnabled) { fullbrightEnabled = it }

        styleBtn = Button(this).apply {
            text = "Crosshair style: $crosshairStyle"
            setTextColor(Color.WHITE)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#221C21"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#26FFFFFF"))
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(44)
            ).apply { topMargin = dp(12) }
            setOnClickListener {
                crosshairStyle = when (crosshairStyle) {
                    "cross" -> "dot"
                    "dot" -> "circle"
                    "circle" -> "tshape"
                    else -> "cross"
                }
                text = "Crosshair style: $crosshairStyle"
                savePrefs()
                if (overlayRunning) startOverlayService()
            }
        }

        val currentLabel = accentChoices.firstOrNull { it.first == accentHex }?.second ?: "Flarial Crimson"
        colorBtn = Button(this).apply {
            text = "Accent theme: $currentLabel"
            setTextColor(Color.WHITE)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#221C21"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor(accentHex))
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(44)
            ).apply { topMargin = dp(8) }
            setOnClickListener {
                val idx = accentChoices.indexOfFirst { it.first == accentHex }
                val next = accentChoices[(idx + 1) % accentChoices.size]
                accentHex = next.first
                text = "Accent theme: ${next.second}"
                subtitle.setTextColor(Color.parseColor(accentHex))
                launchMcBtn.background = GradientDrawable().apply {
                    setColor(Color.parseColor(accentHex))
                    cornerRadius = dp(14).toFloat()
                }
                background = GradientDrawable().apply {
                    setColor(Color.parseColor("#221C21"))
                    cornerRadius = dp(12).toFloat()
                    setStroke(dp(1), Color.parseColor(accentHex))
                }
                savePrefs()
                if (overlayRunning) startOverlayService()
            }
        }

        modsCard.addView(styleBtn)
        modsCard.addView(colorBtn)

        val hint = TextView(this).apply {
            text = "Tap the floating 'F' button inside Minecraft Bedrock to open the live ClickGUI menu anytime. Pair with your exported .mcpack for flat Item Physics, Clear Fog, Low Fire & custom crosshair textures."
            setTextColor(Color.parseColor("#A1A1AA"))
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
        statusText.text = if (ok) "Overlay permission: Ready" else "Overlay permission: Tap launch to enable"
        statusText.setTextColor(if (ok) Color.parseColor("#4ADE80") else Color.parseColor("#FBBF24"))
    }

    private fun savePrefs() {
        getSharedPreferences("flarial_overlay", MODE_PRIVATE).edit()
            .putBoolean("crosshair", crosshairEnabled)
            .putBoolean("cps", cpsEnabled)
            .putBoolean("clock", clockEnabled)
            .putBoolean("keystrokes", keystrokesEnabled)
            .putBoolean("freelook", freelookEnabled)
            .putBoolean("zoom", zoomEnabled)
            .putBoolean("itemPhysics", itemPhysicsEnabled)
            .putBoolean("fullbright", fullbrightEnabled)
            .putString("style", crosshairStyle)
            .putString("accent", accentHex)
            .apply()
    }

    private fun canDrawOverlays(): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)
    }

    private fun ensureOverlayPermission(): Boolean {
        if (canDrawOverlays()) return true
        Toast.makeText(this, "Enable Display over other apps for Flarial BE", Toast.LENGTH_LONG).show()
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
            putExtra("keystrokes", keystrokesEnabled)
            putExtra("freelook", freelookEnabled)
            putExtra("zoom", zoomEnabled)
            putExtra("itemPhysics", itemPhysicsEnabled)
            putExtra("fullbright", fullbrightEnabled)
            putExtra("style", crosshairStyle)
            putExtra("accent", accentHex)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(intent)
        } else {
            startService(intent)
        }
        overlayRunning = true
        toggleOverlayBtn.text = "Stop Floating ClickGUI"
    }

    private fun stopOverlayService() {
        stopService(Intent(this, FloatingHudService::class.java))
        overlayRunning = false
        toggleOverlayBtn.text = "Start Floating ClickGUI"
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
