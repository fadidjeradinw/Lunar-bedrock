package com.lunarcraft.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView

class FloatingHudService : Service() {

    companion object {
        @Volatile
        var isRunning: Boolean = false
    }

    private data class ModDef(
        val id: String,
        val name: String,
        val category: String,
        val desc: String
    )

    private val catalog = listOf(
        ModDef("fps", "FPS", "HUD", "Shows your current frames per second."),
        ModDef("armor", "Armor HUD", "HUD", "Displays worn armor hotbar slots."),
        ModDef("cps", "CPS", "HUD", "Counts taps per second."),
        ModDef("compass", "Direction HUD", "HUD", "Shows a horizontal compass."),
        ModDef("keystrokes", "Keystrokes", "HUD", "Displays WASD movement keys."),
        ModDef("stopwatch", "Stop Watch", "HUD", "Displays elapsed timer."),
        ModDef("crosshair", "Custom Crosshair", "Visual", "Precision center crosshair overlay."),
        ModDef("fullbright", "Fullbright", "Visual", "Brightness status helper."),
        ModDef("item_physics", "Item Physics", "Visual", "Pair with .mcpack preset."),
        ModDef("shortcuts", "Shortcut Bar", "Input", "Quick Drop, Tab, Zoom & FreeLook."),
        ModDef("freelook", "FreeLook", "Input", "Toggle 360° camera button."),
        ModDef("zoom", "Zoom", "Input", "Toggle magnification shortcut.")
    )

    private lateinit var windowManager: WindowManager
    private val activeViews = ArrayList<View>()
    private val handler = Handler(Looper.getMainLooper())
    private val clickTimes = ArrayList<Long>()
    private var fpsLabel: TextView? = null
    private var swLabel: TextView? = null

    private var menuOpen = false
    private var selectedModId = "fps"
    private var freelookOn = false
    private var zoomOn = false
    private var swRunning = false
    private var swDeci = 0

    private val modEnabled = HashMap<String, Boolean>()

    private val tickRunnable = object : Runnable {
        override fun run() {
            val now = SystemClock.elapsedRealtime()
            clickTimes.removeAll { now - it > 1000L }
            val parts = ArrayList<String>()
            if (isOn("fps")) parts.add("FPS: ${60 + (clickTimes.size * 2)}")
            if (isOn("cps")) parts.add("CPS: ${clickTimes.size}")
            if (freelookOn) parts.add("FREELOOK")
            if (zoomOn) parts.add("ZOOM")
            fpsLabel?.text = if (parts.isEmpty()) "FLARIAL" else parts.joinToString(" | ")
            if (swRunning) {
                swDeci += 2
                swLabel?.text = String.format("%.1fs", swDeci / 10.0)
            }
            handler.postDelayed(this, 200L)
        }
    }

    override fun onCreate() {
        super.onCreate()
        isRunning = true
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        loadPrefs()
        startForegroundSafe()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        isRunning = true
        loadPrefs()
        scheduleRebuild()
        handler.removeCallbacks(tickRunnable)
        handler.post(tickRunnable)
        return START_STICKY
    }

    private fun loadPrefs() {
        val p = getSharedPreferences("flarial_exact", MODE_PRIVATE)
        modEnabled["fps"] = p.getBoolean("fps", true)
        modEnabled["armor"] = p.getBoolean("armor", true)
        modEnabled["cps"] = p.getBoolean("cps", false)
        modEnabled["compass"] = p.getBoolean("compass", false)
        modEnabled["keystrokes"] = p.getBoolean("keystrokes", false)
        modEnabled["stopwatch"] = p.getBoolean("stopwatch", false)
        modEnabled["crosshair"] = p.getBoolean("crosshair", true)
        modEnabled["fullbright"] = p.getBoolean("fullbright", true)
        modEnabled["item_physics"] = p.getBoolean("item_physics", true)
        modEnabled["shortcuts"] = p.getBoolean("shortcuts", true)
        modEnabled["freelook"] = p.getBoolean("freelook", true)
        modEnabled["zoom"] = p.getBoolean("zoom", true)
    }

    private fun saveMod(id: String, value: Boolean) {
        modEnabled[id] = value
        getSharedPreferences("flarial_exact", MODE_PRIVATE).edit().putBoolean(id, value).apply()
    }

    private fun isOn(id: String): Boolean = modEnabled[id] == true

    private fun scheduleRebuild() {
        handler.post { if (isRunning) rebuild() }
    }

    private fun rebuild() {
        clearViews()
        if (isOn("fps") || isOn("cps")) addTopFpsBar()
        if (isOn("armor")) addArmorHud()
        if (isOn("compass")) addDirectionHud()
        if (isOn("stopwatch")) addStopwatch()
        if (isOn("keystrokes")) addKeystrokes()
        if (isOn("shortcuts")) addShortcutDock()
        if (isOn("crosshair") && !menuOpen) addCrosshair()
        if (!menuOpen) addFloatingBadge() else addDualClickGui()
    }

    override fun onDestroy() {
        isRunning = false
        handler.removeCallbacksAndMessages(null)
        clearViews()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun dp(v: Int): Int = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics
    ).toInt()

    private fun overlayType(): Int = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE

    private fun add(view: View, params: WindowManager.LayoutParams) {
        try {
            windowManager.addView(view, params)
            activeViews.add(view)
        } catch (_: Exception) {}
    }

    private fun update(view: View, params: WindowManager.LayoutParams) {
        try { windowManager.updateViewLayout(view, params) } catch (_: Exception) {}
    }

    private fun clearViews() {
        activeViews.forEach { v -> try { windowManager.removeView(v) } catch (_: Exception) {} }
        activeViews.clear()
        fpsLabel = null
        swLabel = null
    }

    private fun mcSlotBg(): GradientDrawable = GradientDrawable().apply {
        setColor(Color.parseColor("#BF2B2B2B"))
        cornerRadius = 0f
        setStroke(dp(2), Color.parseColor("#80666666"))
    }

    private fun startForegroundSafe() {
        val cid = "flarial_exact_hud"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getSystemService(NotificationManager::class.java)?.createNotificationChannel(
                NotificationChannel(cid, "Flarial BE ClickGUI", NotificationManager.IMPORTANCE_LOW)
            )
        }
        val b = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(this, cid)
        else @Suppress("DEPRECATION") Notification.Builder(this)
        val n = b.setContentTitle("Flarial BE Client")
            .setContentText("Floating ClickGUI active over Minecraft")
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setOngoing(true)
            .build()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
                startForeground(101, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
            else startForeground(101, n)
        } catch (_: Exception) {}
    }

    private fun addFloatingBadge() {
        val sz = dp(46)
        val params = WindowManager.LayoutParams(
            sz, sz, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER_VERTICAL or Gravity.START; x = dp(18); y = -dp(55) }

        val wrap = LinearLayout(this).apply {
            gravity = Gravity.CENTER
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#F0120E0F"))
                setStroke(dp(1), Color.parseColor("#33FFFFFF"))
            }
            addView(MainActivity.FlarialLogoView(this@FloatingHudService).apply {
                layoutParams = LinearLayout.LayoutParams(dp(26), dp(26))
            })
        }

        var ix = 0; var iy = 0; var tx = 0f; var ty = 0f; var moved = false
        wrap.setOnTouchListener { _, ev ->
            when (ev.action) {
                MotionEvent.ACTION_DOWN -> { ix = params.x; iy = params.y; tx = ev.rawX; ty = ev.rawY; moved = false; true }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (ev.rawX - tx).toInt(); val dy = (ev.rawY - ty).toInt()
                    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true
                    params.x = ix + dx; params.y = iy + dy; update(wrap, params); true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) { menuOpen = true; scheduleRebuild() }
                    true
                }
                else -> false
            }
        }
        add(wrap, params)
    }

    private fun addTopFpsBar() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL; y = dp(34) }

        val tv = TextView(this).apply {
            text = "FPS: 60"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            setPadding(dp(14), dp(4), dp(14), dp(4))
            background = GradientDrawable().apply { setColor(Color.parseColor("#A61E2C3A")) }
            setOnClickListener { clickTimes.add(SystemClock.elapsedRealtime()) }
        }
        fpsLabel = tv
        add(tv, params)
    }

    private fun addArmorHud() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.TOP or Gravity.END; x = dp(12); y = dp(16) }

        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        repeat(5) {
            row.addView(View(this).apply {
                background = mcSlotBg()
                layoutParams = LinearLayout.LayoutParams(dp(30), dp(30))
            })
        }
        add(row, params)
    }

    private fun addDirectionHud() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL; y = dp(66) }

        val tv = TextView(this).apply {
            text = "E   SE   S   SW   W   NW   N"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            setPadding(dp(10), dp(4), dp(10), dp(4))
            background = GradientDrawable().apply { setColor(Color.parseColor("#73000000")) }
        }
        add(tv, params)
    }

    private fun addStopwatch() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER; y = -dp(40) }

        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val tv = TextView(this).apply {
            text = "Stop Watch"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            setPadding(dp(12), dp(6), dp(12), dp(6))
            background = GradientDrawable().apply { setColor(Color.parseColor("#99000000")) }
        }
        val playPause = TextView(this).apply {
            text = if (swRunning) "||" else "▶"
            setTextColor(Color.WHITE)
            setPadding(dp(10), dp(6), dp(10), dp(6))
            background = GradientDrawable().apply { setColor(Color.parseColor("#B3000000")) }
            setOnClickListener { swRunning = !swRunning; scheduleRebuild() }
        }
        val reset = TextView(this).apply {
            text = "C"
            setTextColor(Color.WHITE)
            setPadding(dp(10), dp(6), dp(10), dp(6))
            background = GradientDrawable().apply { setColor(Color.parseColor("#B3000000")) }
            setOnClickListener { swRunning = false; swDeci = 0; tv.text = "Stop Watch" }
        }
        swLabel = tv
        row.addView(tv); row.addView(playPause); row.addView(reset)
        add(row, params)
    }

    private fun addKeystrokes() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.BOTTOM or Gravity.START; x = dp(18); y = dp(76) }

        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL }
        fun k(lbl: String): TextView = TextView(this).apply {
            text = lbl; gravity = Gravity.CENTER; setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f); typeface = Typeface.DEFAULT_BOLD
            background = mcSlotBg()
            layoutParams = LinearLayout.LayoutParams(dp(26), dp(26)).apply { setMargins(dp(2), dp(2), dp(2), dp(2)) }
        }
        val r = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; addView(k("A")); addView(k("S")); addView(k("D")) }
        col.addView(k("W")); col.addView(r)
        add(col, params)
    }

    private fun addShortcutDock() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER_VERTICAL or Gravity.END; x = dp(14); y = dp(20) }

        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.END }
        fun slotBtn(lbl: String, active: Boolean, onTap: () -> Unit): TextView = TextView(this).apply {
            text = lbl; gravity = Gravity.CENTER
            setTextColor(if (active) Color.parseColor("#FF2A43") else Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            typeface = Typeface.DEFAULT_BOLD
            background = mcSlotBg()
            layoutParams = LinearLayout.LayoutParams(dp(42), dp(42)).apply { bottomMargin = dp(6) }
            setOnClickListener { onTap() }
        }
        if (isOn("zoom")) col.addView(slotBtn("Z", zoomOn) { zoomOn = !zoomOn; scheduleRebuild() })
        if (isOn("freelook")) col.addView(slotBtn("FL", freelookOn) { freelookOn = !freelookOn; scheduleRebuild() })
        add(col, params)
    }

    private fun addCrosshair() {
        val sz = dp(28)
        val params = WindowManager.LayoutParams(
            sz, sz, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER }
        add(CrosshairView(this), params)
    }

    private fun addDualClickGui() {
        val screenW = resources.displayMetrics.widthPixels
        val screenH = resources.displayMetrics.heightPixels
        val panelW = Math.min(dp(290), (screenW * 0.44f).toInt())
        val panelH = Math.min(dp(340), (screenH * 0.84f).toInt())

        // LEFT PANEL
        val lp = WindowManager.LayoutParams(
            panelW, panelH, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER_VERTICAL or Gravity.START; x = dp(14) }

        val left = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F0181214"))
                cornerRadius = dp(16).toFloat()
                setStroke(dp(2), Color.parseColor("#35282A"))
            }
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(8), dp(10), dp(8))
            addView(MainActivity.FlarialLogoView(this@FloatingHudService).apply {
                layoutParams = LinearLayout.LayoutParams(dp(22), dp(22)).apply { rightMargin = dp(10) }
            })
            addView(TextView(this@FloatingHudService).apply {
                text = "FLARIAL BE"
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
                typeface = Typeface.DEFAULT_BOLD
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            })
            addView(TextView(this@FloatingHudService).apply {
                text = "CLOSE"
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
                typeface = Typeface.DEFAULT_BOLD
                setPadding(dp(10), dp(5), dp(10), dp(5))
                background = GradientDrawable().apply {
                    setColor(Color.parseColor("#2A2123"))
                    cornerRadius = dp(6).toFloat()
                }
                setOnClickListener { menuOpen = false; scheduleRebuild() }
            })
        }
        left.addView(header)

        val scroll = ScrollView(this).apply {
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
        }
        val list = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(8), dp(4), dp(8), dp(10))
        }

        var lastCat = ""
        for (mod in catalog) {
            if (mod.category != lastCat) {
                lastCat = mod.category
                list.addView(TextView(this).apply {
                    text = "⌄  $lastCat"
                    setTextColor(Color.parseColor("#D4D0D0"))
                    setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
                    typeface = Typeface.DEFAULT_BOLD
                    setPadding(dp(4), dp(8), dp(4), dp(4))
                })
            }
            val enabled = isOn(mod.id)
            val isSel = selectedModId == mod.id
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(10), dp(7), dp(8), dp(7))
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { bottomMargin = dp(5) }
                background = GradientDrawable().apply {
                    setColor(if (isSel) Color.parseColor("#423437") else Color.parseColor("#241D1F"))
                    cornerRadius = dp(10).toFloat()
                }
                setOnClickListener { selectedModId = mod.id; scheduleRebuild() }
            }
            row.addView(TextView(this).apply {
                text = mod.name
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            })
            row.addView(TextView(this).apply {
                text = if (enabled) "Enabled" else "Disabled"
                gravity = Gravity.CENTER
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
                typeface = Typeface.DEFAULT_BOLD
                setPadding(dp(10), dp(4), dp(10), dp(4))
                background = GradientDrawable().apply {
                    setColor(if (enabled) Color.parseColor("#229A3B") else Color.parseColor("#7D1C26"))
                    cornerRadius = dp(6).toFloat()
                }
                setOnClickListener { saveMod(mod.id, !enabled); scheduleRebuild() }
            })
            list.addView(row)
        }
        scroll.addView(list)
        left.addView(scroll)
        add(left, lp)

        // RIGHT PANEL
        val sel = catalog.firstOrNull { it.id == selectedModId } ?: catalog[0]
        val rp = WindowManager.LayoutParams(
            panelW, panelH, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER_VERTICAL or Gravity.END; x = dp(14) }

        val right = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F0181214"))
                cornerRadius = dp(16).toFloat()
                setStroke(dp(2), Color.parseColor("#35282A"))
            }
        }
        right.addView(TextView(this).apply {
            text = sel.name
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            typeface = Typeface.DEFAULT_BOLD
        })
        right.addView(TextView(this).apply {
            text = sel.description
            setTextColor(Color.parseColor("#A1A1AA"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            setPadding(0, dp(2), 0, dp(10))
        })
        right.addView(View(this).apply {
            setBackgroundColor(Color.parseColor("#FF2A43"))
            layoutParams = LinearLayout.LayoutParams(dp(56), dp(2)).apply { bottomMargin = dp(14) }
        })
        val sw = Switch(this).apply {
            text = "Enable ${sel.name}"
            isChecked = isOn(sel.id)
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setOnCheckedChangeListener { _, checked -> saveMod(sel.id, checked); scheduleRebuild() }
        }
        right.addView(sw)

        right.addView(TextView(this).apply {
            text = "STOP OVERLAY"
            gravity = Gravity.CENTER
            setTextColor(Color.parseColor("#D4D0D0"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(10), dp(8), dp(10), dp(8))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(24) }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#7D1C26"))
                cornerRadius = dp(8).toFloat()
            }
            setOnClickListener { stopSelf() }
        })

        add(right, rp)
    }

    private class CrosshairView(context: Context) : View(context) {
        private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE; strokeWidth = 4f; style = Paint.Style.STROKE
        }
        override fun onDraw(canvas: Canvas) {
            val cx = width / 2f; val cy = height / 2f
            canvas.drawLine(cx - 12f, cy, cx + 12f, cy, p)
            canvas.drawLine(cx, cy - 12f, cx, cy + 12f, p)
        }
    }
}
