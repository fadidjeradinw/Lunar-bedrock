package com.lunarcraft.overlay

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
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
import java.util.Calendar

class MainActivity : Activity() {

    private var showSettings = false
    private lateinit var settingsCard: LinearLayout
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

        val prefs = getSharedPreferences("flarial_exact", MODE_PRIVATE)

        val root = ScrollView(this).apply {
            isFillViewport = true
            background = GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(
                    Color.parseColor("#2A1618"),
                    Color.parseColor("#6E2A26"),
                    Color.parseColor("#110B0C")
                )
            )
        }

        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(28), dp(64), dp(28), dp(36))
        }

        val logo = FlarialLogoView(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(64), dp(64)).apply {
                bottomMargin = dp(18)
            }
        }

        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val greetingStr = when {
            hour < 12 -> "Good Morning!"
            hour < 18 -> "Good Afternoon!"
            else -> "Good Evening!"
        }

        val title = TextView(this).apply {
            text = greetingStr
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 30f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            gravity = Gravity.CENTER
        }

        val subtitle = TextView(this).apply {
            text = "Ready to play?"
            setTextColor(Color.parseColor("#D4D0D0"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            gravity = Gravity.CENTER
            setPadding(0, dp(4), 0, dp(28))
        }

        val launchBtn = Button(this).apply {
            text = "Launch"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FF2A43"))
                cornerRadius = dp(12).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                dp(230),
                dp(50)
            ).apply { bottomMargin = dp(12) }
            setOnClickListener {
                if (!ensureOverlayPermission()) return@setOnClickListener
                startOverlayService()
                launchOriginalMinecraft()
            }
        }

        val settingsBtn = Button(this).apply {
            text = "Settings"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#2A2123"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#3D3134"))
            }
            layoutParams = LinearLayout.LayoutParams(
                dp(230),
                dp(50)
            ).apply { bottomMargin = dp(16) }
            setOnClickListener {
                showSettings = !showSettings
                settingsCard.visibility = if (showSettings) View.VISIBLE else View.GONE
            }
        }

        statusText = TextView(this).apply {
            text = if (canDrawOverlays()) "Overlay permission: Ready" else "Tap Launch to enable overlay permission"
            setTextColor(if (canDrawOverlays()) Color.parseColor("#4ADE80") else Color.parseColor("#FBBF24"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, dp(10))
        }

        stopBtn = Button(this).apply {
            text = "Stop Floating Client"
            visibility = if (FloatingHudService.isRunning) View.VISIBLE else View.GONE
            setTextColor(Color.parseColor("#E4E4E7"))
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#7D1C26"))
                cornerRadius = dp(10).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                dp(200),
                dp(40)
            ).apply { bottomMargin = dp(18) }
            setOnClickListener {
                stopService(Intent(this@MainActivity, FloatingHudService::class.java))
                visibility = View.GONE
            }
        }

        settingsCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            visibility = View.GONE
            setPadding(dp(16), dp(14), dp(16), dp(14))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#EB181214"))
                cornerRadius = dp(16).toFloat()
                setStroke(dp(1), Color.parseColor("#3A2C2F"))
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(20) }
        }

        val cardTitle = TextView(this).apply {
            text = "Default In-Game Modules"
            setTextColor(Color.parseColor("#FF2A43"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            setPadding(0, 0, 0, dp(8))
        }
        settingsCard.addView(cardTitle)

        fun addPrefSwitch(key: String, label: String, def: Boolean) {
            val sw = Switch(this).apply {
                text = label
                isChecked = prefs.getBoolean(key, def)
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
                setPadding(0, dp(6), 0, dp(6))
                setOnCheckedChangeListener { _, checked ->
                    prefs.edit().putBoolean(key, checked).apply()
                    if (FloatingHudService.isRunning) startOverlayService()
                }
            }
            settingsCard.addView(sw)
        }

        addPrefSwitch("fps", "FPS Display", true)
        addPrefSwitch("armor", "Armor HUD Slots", true)
        addPrefSwitch("shortcuts", "Right Shortcuts (Zoom / FreeLook / Drop)", true)
        addPrefSwitch("crosshair", "Custom Crosshair", true)
        addPrefSwitch("keystrokes", "Keystrokes (WASD)", false)
        addPrefSwitch("compass", "Direction HUD", false)
        addPrefSwitch("stopwatch", "Stop Watch", false)

        val disclaimer = TextView(this).apply {
            text = "NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT."
            setTextColor(Color.parseColor("#8A8082"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 9f)
            gravity = Gravity.CENTER
            setPadding(dp(8), dp(24), dp(8), 0)
        }

        col.addView(logo)
        col.addView(title)
        col.addView(subtitle)
        col.addView(launchBtn)
        col.addView(settingsBtn)
        col.addView(statusText)
        col.addView(stopBtn)
        col.addView(settingsCard)
        col.addView(disclaimer)
        root.addView(col)
        setContentView(root)
    }

    override fun onResume() {
        super.onResume()
        val ok = canDrawOverlays()
        statusText.text = if (ok) "Overlay permission: Ready" else "Tap Launch to enable overlay permission"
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
        Toast.makeText(this, "Enable Display over other apps for Flarial BE", Toast.LENGTH_LONG).show()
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
                Toast.makeText(this, "Failed to start overlay: ${e.message}", Toast.LENGTH_LONG).show()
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
            Toast.makeText(this, "Original Minecraft Bedrock is not installed", Toast.LENGTH_LONG).show()
        }
    }

    class FlarialLogoView(context: Context) : View(context) {
        private val pTop = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#FF2A43") }
        private val pMid = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#E31E36") }
        private val pBot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#B51428") }
        private val pWing = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#9B1222") }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val sx = width / 64f
            val sy = height / 64f
            fun drawPoly(paint: Paint, vararg pts: Float) {
                val path = Path()
                path.moveTo(pts[0] * sx, pts[1] * sy)
                var i = 2
                while (i < pts.size) {
                    path.lineTo(pts[i] * sx, pts[i + 1] * sy)
                    i += 2
                }
                path.close()
                canvas.drawPath(path, paint)
            }
            drawPoly(pTop, 18f, 11f, 56f, 11f, 45f, 24f, 18f, 24f)
            drawPoly(pMid, 18f, 28f, 46f, 28f, 37f, 39f, 18f, 39f)
            drawPoly(pBot, 18f, 42f, 29f, 42f, 29f, 55f, 18f, 48f)
            drawPoly(pWing, 10f, 17f, 18f, 11f, 18f, 24f, 10f, 29f)
            drawPoly(pWing, 10f, 33f, 18f, 28f, 18f, 39f, 10f, 44f)
        }
    }
}
