package com.lunarcraft.overlay

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private lateinit var statusText: TextView
    private lateinit var stopBtn: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestNotificationPermissionIfNeeded()

        val dp = { v: Int ->
            TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP,
                v.toFloat(),
                resources.displayMetrics
            ).toInt()
        }

        val prefs = getSharedPreferences("flarial_real_hud", MODE_PRIVATE)

        val root = ScrollView(this).apply {
            isFillViewport = true
            setBackgroundColor(Color.parseColor("#110D0E"))
        }

        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(40), dp(20), dp(32))
        }

        val title = TextView(this).apply {
            text = "Flarial BE Overlay"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 26f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }

        val subtitle = TextView(this).apply {
            text = "Only real, working tools drawn on top of original Minecraft Bedrock"
            setTextColor(Color.parseColor("#A1A1AA"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setPadding(0, dp(4), 0, dp(18))
        }

        statusText = TextView(this).apply {
            text = if (canDrawOverlays()) "Overlay permission: Ready" else "Overlay permission: Tap Launch to enable"
            setTextColor(if (canDrawOverlays()) Color.parseColor("#4ADE80") else Color.parseColor("#FBBF24"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            setPadding(0, 0, 0, dp(12))
        }

        val launchBtn = Button(this).apply {
            text = "Launch Minecraft + Real Overlay"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FF2A43"))
                cornerRadius = dp(12).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(50)
            ).apply { bottomMargin = dp(10) }
            setOnClickListener {
                if (!ensureOverlayPermission()) return@setOnClickListener
                startOverlayService()
                launchOriginalMinecraft()
            }
        }

        stopBtn = Button(this).apply {
            text = "Stop Floating Overlay"
            visibility = if (FloatingHudService.isRunning) View.VISIBLE else View.GONE
            setTextColor(Color.WHITE)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#7D1C26"))
                cornerRadius = dp(12).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(44)
            ).apply { bottomMargin = dp(16) }
            setOnClickListener {
                stopService(Intent(this@MainActivity, FloatingHudService::class.java))
                visibility = View.GONE
            }
        }

        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(14), dp(16), dp(14))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#1B1517"))
                cornerRadius = dp(16).toFloat()
                setStroke(dp(1), Color.parseColor("#35282A"))
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(16) }
        }

        val cardHeader = TextView(this).apply {
            text = "Working Overlay Tools"
            setTextColor(Color.parseColor("#FF2A43"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            setPadding(0, 0, 0, dp(8))
        }
        card.addView(cardHeader)

        fun addPrefSwitch(key: String, label: String, def: Boolean) {
            val sw = Switch(this).apply {
                text = label
                isChecked = prefs.getBoolean(key, def)
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
                setPadding(0, dp(8), 0, dp(8))
                setOnCheckedChangeListener { _, checked ->
                    prefs.edit().putBoolean(key, checked).apply()
                    if (FloatingHudService.isRunning) startOverlayService()
                }
            }
            card.addView(sw)
        }

        addPrefSwitch("crosshair", "Center Crosshair (Pass-Through)", true)
        addPrefSwitch("clock", "Real System Clock (HH:mm)", true)
        addPrefSwitch("stopwatch", "Real Stopwatch Timer", true)
        addPrefSwitch("stats", "Real Screen Hz + Battery %", true)

        val styleBtn = Button(this).apply {
            val cur = prefs.getString("crosshair_style", "cross") ?: "cross"
            text = "Crosshair style: $cur"
            setTextColor(Color.WHITE)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#2A2123"))
                cornerRadius = dp(10).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(42)
            ).apply { topMargin = dp(10) }
            setOnClickListener {
                val now = prefs.getString("crosshair_style", "cross") ?: "cross"
                val next = when (now) {
                    "cross" -> "dot"
                    "dot" -> "circle"
                    "circle" -> "tshape"
                    else -> "cross"
                }
                prefs.edit().putString("crosshair_style", next).apply()
                text = "Crosshair style: $next"
                if (FloatingHudService.isRunning) startOverlayService()
            }
        }
        card.addView(styleBtn)

        val honestNote = TextView(this).apply {
            text = "Honest limitation: Android blocks normal overlay apps from reading or changing Minecraft Bedrock's internal game engine (no real Armor HUD, Coords, FreeLook, Zoom, or Item Physics from an overlay alone).\n\nFor real in-game Coords, Day Counter, Death Coords, Low HP Alert, and !fb Fullbright, import the generated .mcpack Resource & Script packs directly into Minecraft."
            setTextColor(Color.parseColor("#D4D4D8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#261B14"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#66F59E0B"))
            }
        }

        col.addView(title)
        col.addView(subtitle)
        col.addView(statusText)
        col.addView(launchBtn)
        col.addView(stopBtn)
        col.addView(card)
        col.addView(honestNote)
        root.addView(col)
        setContentView(root)
    }

    override fun onResume() {
        super.onResume()
        val ok = canDrawOverlays()
        statusText.text = if (ok) "Overlay permission: Ready" else "Overlay permission: Tap Launch to enable"
        statusText.setTextColor(if (ok) Color.parseColor("#4ADE80") else Color.parseColor("#FBBF24"))
        stopBtn.visibility = if (FloatingHudService.isRunning) View.VISIBLE else View.GONE
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 201)
            }
        }
    }

    private fun canDrawOverlays(): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)

    private fun ensureOverlayPermission(): Boolean {
        if (canDrawOverlays()) return true
        Toast.makeText(this, "Enable Display over other apps", Toast.LENGTH_LONG).show()
        try {
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
        } catch (_: Exception) {
            Toast.makeText(this, "Open Settings -> Apps -> Flarial BE -> Display over other apps", Toast.LENGTH_LONG).show()
        }
        return false
    }

    private fun startOverlayService() {
        val intent = Intent(this, FloatingHudService::class.java)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent)
            else startService(intent)
            stopBtn.visibility = View.VISIBLE
        } catch (_: Exception) {
            try {
                startService(intent)
                stopBtn.visibility = View.VISIBLE
            } catch (e: Exception) {
                Toast.makeText(this, "Overlay error: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun launchOriginalMinecraft() {
        val li = packageManager.getLaunchIntentForPackage("com.mojang.minecraftpe")
        if (li != null) {
            li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(li)
            return
        }
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("minecraft://")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Exception) {
            Toast.makeText(this, "Minecraft Bedrock is not installed", Toast.LENGTH_LONG).show()
        }
    }
}
