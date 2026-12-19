package com.lunarcraft.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.BatteryManager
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
import android.widget.Switch
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class FloatingHudService : Service() {

    companion object {
        @Volatile
        var isRunning: Boolean = false
    }

    private lateinit var windowManager: WindowManager
    private val activeViews = ArrayList<View>()
    private val handler = Handler(Looper.getMainLooper())
    private val timeFmt = SimpleDateFormat("HH:mm", Locale.getDefault())

    private var statsLabel: TextView? = null
    private var swLabel: TextView? = null

    private var menuOpen = false
    private var showCrosshair = true
    private var showClock = true
    private var showStopwatch = true
    private var showStats = true
    private var crosshairStyle = "cross"

    private var swRunning = false
    private var swBaseMs = 0L
    private var swAccumMs = 0L

    private val tick = object : Runnable {
        override fun run() {
            val parts = ArrayList<String>()
            if (showClock) parts.add(timeFmt.format(Date()))
            if (showStats) {
                val hz = getScreenRefreshHz()
                val bat = getBatteryPct()
                if (hz > 0) parts.add("${hz}Hz")
                if (bat >= 0) parts.add("${bat}%")
            }
            statsLabel?.text = parts.joinToString(" · ")

            if (swRunning) {
                val total = swAccumMs + (SystemClock.elapsedRealtime() - swBaseMs)
                swLabel?.text = formatElapsed(total)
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
        handler.removeCallbacks(tick)
        handler.post(tick)
        return START_STICKY
    }

    private fun loadPrefs() {
        val p = getSharedPreferences("flarial_real_hud", MODE_PRIVATE)
        showCrosshair = p.getBoolean("crosshair", true)
        showClock = p.getBoolean("clock", true)
        showStopwatch = p.getBoolean("stopwatch", true)
        showStats = p.getBoolean("stats", true)
        crosshairStyle = p.getString("crosshair_style", "cross") ?: "cross"
    }

    private fun savePref(key: String, valBool: Boolean) {
        getSharedPreferences("flarial_real_hud", MODE_PRIVATE).edit().putBoolean(key, valBool).apply()
    }

    private fun scheduleRebuild() {
        handler.post { if (isRunning) rebuild() }
    }

    private fun rebuild() {
        clearViews()
        if (showClock || showStats) addStatsBar()
        if (showStopwatch) addStopwatchBar()
        if (showCrosshair) addCrosshair(crosshairStyle)
        if (menuOpen) addSettingsPanel() else addFloatingToggle()
    }

    override fun onDestroy() {
        isRunning = false
        handler.removeCallbacksAndMessages(null)
        clearViews()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun getScreenRefreshHz(): Int {
        return try {
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay.refreshRate.toInt()
        } catch (_: Exception) {
            0
        }
    }

    private fun getBatteryPct(): Int {
        return try {
            val intent = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
            val level = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
            val scale = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
            if (level >= 0 && scale > 0) (level * 100) / scale else -1
        } catch (_: Exception) {
            -1
        }
    }

    private fun formatElapsed(ms: Long): String {
        val tenths = (ms / 100L) % 10L
        val totalSec = ms / 1000L
        val sec = totalSec % 60L
        val min = totalSec / 60L
        return String.format(Locale.US, "%02d:%02d.%d", min, sec, tenths)
    }

    private fun dp(v: Int): Int = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics
    ).toInt()

    private fun overlayType(): Int = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE

    private fun add(v: View, p: WindowManager.LayoutParams) {
        try {
            windowManager.addView(v, p)
            activeViews.add(v)
        } catch (_: Exception) {}
    }

    private fun update(v: View, p: WindowManager.LayoutParams) {
        try { windowManager.updateViewLayout(v, p) } catch (_: Exception) {}
    }

    private fun clearViews() {
        activeViews.forEach { v -> try { windowManager.removeView(v) } catch (_: Exception) {} }
        activeViews.clear()
        statsLabel = null
        swLabel = null
    }

    private fun startForegroundSafe() {
        val cid = "flarial_real_hud"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getSystemService(NotificationManager::class.java)?.createNotificationChannel(
                NotificationChannel(cid, "Flarial BE Real Overlay", NotificationManager.IMPORTANCE_LOW)
            )
        }
        val b = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(this, cid)
        else @Suppress("DEPRECATION") Notification.Builder(this)
        val n = b.setContentTitle("Flarial BE Overlay Active")
            .setContentText("Real Clock, Hz/Battery, Stopwatch & Crosshair")
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setOngoing(true)
            .build()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
                startForeground(101, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
            else startForeground(101, n)
        } catch (_: Exception) {}
    }

    private fun attachDrag(view: View, params: WindowManager.LayoutParams, invertX: Boolean, onTap: () -> Unit) {
        var ix = 0; var iy = 0; var tx = 0f; var ty = 0f; var moved = false
        view.setOnTouchListener { _, ev ->
            when (ev.action) {
                MotionEvent.ACTION_DOWN -> {
                    ix = params.x; iy = params.y; tx = ev.rawX; ty = ev.rawY; moved = false; true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = if (invertX) (tx - ev.rawX).toInt() else (ev.rawX - tx).toInt()
                    val dy = (ev.rawY - ty).toInt()
                    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true
                    params.x = ix + dx; params.y = iy + dy
                    update(view, params)
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) onTap()
                    true
                }
                else -> false
            }
        }
    }

    private fun addStatsBar() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.TOP or Gravity.START; x = dp(14); y = dp(32) }

        val tv = TextView(this).apply {
            text = timeFmt.format(Date())
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setPadding(dp(12), dp(6), dp(12), dp(6))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#CC141012"))
                cornerRadius = dp(10).toFloat()
                setStroke(dp(1), Color.parseColor("#44FFFFFF"))
            }
        }
        attachDrag(tv, params, false) { menuOpen = !menuOpen; scheduleRebuild() }
        statsLabel = tv
        add(tv, params)
    }

    private fun addStopwatchBar() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.TOP or Gravity.END; x = dp(14); y = dp(32) }

        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(8), dp(4), dp(6), dp(4))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#CC141012"))
                cornerRadius = dp(10).toFloat()
                setStroke(dp(1), Color.parseColor("#44FFFFFF"))
            }
        }

        val currentMs = if (swRunning) swAccumMs + (SystemClock.elapsedRealtime() - swBaseMs) else swAccumMs
        val tv = TextView(this).apply {
            text = formatElapsed(currentMs)
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setPadding(dp(4), 0, dp(8), 0)
        }
        val playBtn = TextView(this).apply {
            text = if (swRunning) "||" else "▶"
            setTextColor(Color.parseColor("#FF2A43"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(6), dp(2), dp(6), dp(2))
            setOnClickListener {
                if (swRunning) {
                    swAccumMs += SystemClock.elapsedRealtime() - swBaseMs
                    swRunning = false
                } else {
                    swBaseMs = SystemClock.elapsedRealtime()
                    swRunning = true
                }
                scheduleRebuild()
            }
        }
        val resetBtn = TextView(this).apply {
            text = "↺"
            setTextColor(Color.parseColor("#D4D4D8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            setPadding(dp(6), dp(2), dp(4), dp(2))
            setOnClickListener {
                swRunning = false
                swAccumMs = 0L
                swBaseMs = 0L
                tv.text = "00:00.0"
            }
        }

        swLabel = tv
        row.addView(tv); row.addView(playBtn); row.addView(resetBtn)
        attachDrag(row, params, true) {}
        add(row, params)
    }

    private fun addFloatingToggle() {
        val sz = dp(42)
        val params = WindowManager.LayoutParams(
            sz, sz, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER_VERTICAL or Gravity.START; x = dp(12); y = -dp(40) }

        val btn = TextView(this).apply {
            text = "F"
            gravity = Gravity.CENTER
            setTextColor(Color.parseColor("#FF2A43"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
            typeface = Typeface.DEFAULT_BOLD
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#F0141012"))
                setStroke(dp(2), Color.parseColor("#FF2A43"))
            }
        }
        attachDrag(btn, params, false) { menuOpen = true; scheduleRebuild() }
        add(btn, params)
    }

    private fun addSettingsPanel() {
        val params = WindowManager.LayoutParams(
            dp(240), WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER }

        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F2191415"))
                cornerRadius = dp(14).toFloat()
                setStroke(dp(2), Color.parseColor("#FF2A43"))
            }
        }

        panel.addView(TextView(this).apply {
            text = "Real Overlay Tools"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            typeface = Typeface.DEFAULT_BOLD
            setPadding(0, 0, 0, dp(8))
        })

        fun addSw(label: String, key: String, checked: Boolean, set: (Boolean) -> Unit) {
            panel.addView(Switch(this).apply {
                text = label
                isChecked = checked
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
                setPadding(0, dp(4), 0, dp(4))
                setOnCheckedChangeListener { _, c ->
                    set(c); savePref(key, c); scheduleRebuild()
                }
            })
        }

        addSw("Crosshair ($crosshairStyle)", "crosshair", showCrosshair) { showCrosshair = it }
        addSw("Real Clock", "clock", showClock) { showClock = it }
        addSw("Real Stopwatch", "stopwatch", showStopwatch) { showStopwatch = it }
        addSw("Screen Hz + Battery %", "stats", showStats) { showStats = it }

        panel.addView(TextView(this).apply {
            text = "CYCLE CROSSHAIR: $crosshairStyle"
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
            typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(8), dp(7), dp(8), dp(7))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(8) }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#2A2123"))
                cornerRadius = dp(8).toFloat()
            }
            setOnClickListener {
                crosshairStyle = when (crosshairStyle) {
                    "cross" -> "dot"
                    "dot" -> "circle"
                    "circle" -> "tshape"
                    else -> "cross"
                }
                getSharedPreferences("flarial_real_hud", MODE_PRIVATE)
                    .edit().putString("crosshair_style", crosshairStyle).apply()
                scheduleRebuild()
            }
        })

        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, dp(10), 0, 0)
        }
        row.addView(TextView(this).apply {
            text = "HIDE"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(16), dp(7), dp(16), dp(7))
            background = GradientDrawable().apply { setColor(Color.parseColor("#FF2A43")); cornerRadius = dp(8).toFloat() }
            setOnClickListener { menuOpen = false; scheduleRebuild() }
        })
        row.addView(TextView(this).apply {
            text = "STOP"
            setTextColor(Color.parseColor("#D4D4D8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(16), dp(7), dp(16), dp(7))
            setOnClickListener { stopSelf() }
        })
        panel.addView(row)
        add(panel, params)
    }

    private fun addCrosshair(style: String) {
        val sz = dp(30)
        val params = WindowManager.LayoutParams(
            sz, sz, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER }
        add(CrosshairView(this, style), params)
    }

    private class CrosshairView(context: Context, private val style: String) : View(context) {
        private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE; strokeWidth = 4f; style = Paint.Style.STROKE
        }
        private val outline = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(190, 0, 0, 0); strokeWidth = 7f; style = Paint.Style.STROKE
        }
        private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE; style = Paint.Style.FILL
        }

        override fun onDraw(canvas: Canvas) {
            val cx = width / 2f; val cy = height / 2f
            when (style) {
                "dot" -> {
                    canvas.drawCircle(cx, cy, 5.5f, outline)
                    canvas.drawCircle(cx, cy, 3.5f, fill)
                }
                "circle" -> {
                    canvas.drawCircle(cx, cy, 12f, outline)
                    canvas.drawCircle(cx, cy, 12f, stroke)
                    canvas.drawCircle(cx, cy, 2.2f, fill)
                }
                "tshape" -> {
                    canvas.drawLine(cx - 12f, cy, cx + 12f, cy, outline)
                    canvas.drawLine(cx, cy, cx, cy + 12f, outline)
                    canvas.drawLine(cx - 12f, cy, cx + 12f, cy, stroke)
                    canvas.drawLine(cx, cy, cx, cy + 12f, stroke)
                }
                else -> {
                    canvas.drawLine(cx - 12f, cy, cx + 12f, cy, outline)
                    canvas.drawLine(cx, cy - 12f, cx, cy + 12f, outline)
                    canvas.drawLine(cx - 12f, cy, cx + 12f, cy, stroke)
                    canvas.drawLine(cx, cy - 12f, cx, cy + 12f, stroke)
                }
            }
        }
    }
}
