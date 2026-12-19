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
import android.widget.Switch
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class FloatingHudService : Service() {

    private lateinit var windowManager: WindowManager
    private var hudView: LinearLayout? = null
    private var clickGuiBtnView: TextView? = null
    private var clickGuiPanelView: LinearLayout? = null
    private var keystrokesView: LinearLayout? = null
    private var quickBtnsView: LinearLayout? = null
    private var crosshairView: CrosshairView? = null

    private val handler = Handler(Looper.getMainLooper())
    private val clickTimes = ArrayList<Long>()
    private var hudText: TextView? = null

    private var showCrosshair = true
    private var showCps = true
    private var showClock = true
    private var showKeystrokes = true
    private var showFreelook = true
    private var showZoom = true
    private var showItemPhysics = true
    private var showFullbright = true
    private var crosshairStyle = "cross"
    private var accentHex = "#FF2E4C"

    private var freelookActive = false
    private var zoomActive = false
    private var menuOpen = false

    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())

    private val updateRunnable = object : Runnable {
        override fun run() {
            val now = SystemClock.elapsedRealtime()
            clickTimes.removeAll { now - it > 1000L }
            val parts = ArrayList<String>()
            parts.add("FLARIAL")
            if (showCps) parts.add("${clickTimes.size} CPS")
            if (showClock) parts.add(timeFormat.format(Date()))
            if (showItemPhysics) parts.add("ItemPhys")
            if (showFullbright) parts.add("FB")
            if (freelookActive) parts.add("FREELOOK")
            if (zoomActive) parts.add("ZOOM")
            hudText?.text = parts.joinToString(" · ")
            handler.postDelayed(this, 120L)
        }
    }

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        startForegroundSafe()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        showCrosshair = intent?.getBooleanExtra("crosshair", true) ?: true
        showCps = intent?.getBooleanExtra("cps", true) ?: true
        showClock = intent?.getBooleanExtra("clock", true) ?: true
        showKeystrokes = intent?.getBooleanExtra("keystrokes", true) ?: true
        showFreelook = intent?.getBooleanExtra("freelook", true) ?: true
        showZoom = intent?.getBooleanExtra("zoom", true) ?: true
        showItemPhysics = intent?.getBooleanExtra("itemPhysics", true) ?: true
        showFullbright = intent?.getBooleanExtra("fullbright", true) ?: true
        crosshairStyle = intent?.getStringExtra("style") ?: "cross"
        accentHex = intent?.getStringExtra("accent") ?: "#FF2E4C"

        rebuildOverlays()
        handler.removeCallbacks(updateRunnable)
        handler.post(updateRunnable)
        return START_STICKY
    }

    private fun rebuildOverlays() {
        removeViews()
        addFloatingHudBar()
        addClickGuiButton()
        if (showKeystrokes) addKeystrokesOverlay()
        if (showFreelook || showZoom) addQuickButtons()
        if (showCrosshair) addCrosshairOverlay(crosshairStyle)
        if (menuOpen) addClickGuiPanel()
    }

    override fun onDestroy() {
        handler.removeCallbacks(updateRunnable)
        removeViews()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun startForegroundSafe() {
        val channelId = "flarial_be_overlay"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Flarial BE ClickGUI Overlay",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java)?.createNotificationChannel(channel)
        }

        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, channelId)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }

        val notification = builder
            .setContentTitle("Flarial BE ClickGUI Active")
            .setContentText("Running on top of original Minecraft Bedrock Edition")
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setOngoing(true)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(101, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(101, notification)
        }
    }

    private fun dp(v: Int): Int {
        return TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            v.toFloat(),
            resources.displayMetrics
        ).toInt()
    }

    private fun getOverlayType(): Int {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }
    }

    private fun makeAccentColor(): Int = try {
        Color.parseColor(accentHex)
    } catch (_: Exception) {
        Color.parseColor("#FF2E4C")
    }

    private fun addFloatingHudBar() {
        val accent = makeAccentColor()
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            getOverlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = dp(12)
            y = dp(40)
        }

        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(6), dp(10), dp(6))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#D90E0B0E"))
                cornerRadius = dp(10).toFloat()
                setStroke(dp(1), accent)
            }
        }

        hudText = TextView(this).apply {
            text = "FLARIAL · 0 CPS"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setPadding(0, 0, dp(8), 0)
        }

        bar.addView(hudText)

        var initX = 0
        var initY = 0
        var touchX = 0f
        var touchY = 0f
        var moved = false

        bar.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initX = params.x; initY = params.y
                    touchX = event.rawX; touchY = event.rawY
                    moved = false; true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (event.rawX - touchX).toInt()
                    val dy = (event.rawY - touchY).toInt()
                    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true
                    params.x = initX + dx; params.y = initY + dy
                    windowManager.updateViewLayout(bar, params); true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) clickTimes.add(SystemClock.elapsedRealtime())
                    true
                }
                else -> false
            }
        }

        hudView = bar
        windowManager.addView(bar, params)
    }

    private fun addClickGuiButton() {
        val accent = makeAccentColor()
        val size = dp(42)
        val params = WindowManager.LayoutParams(
            size,
            size,
            getOverlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = dp(14)
            y = dp(40)
        }

        val btn = TextView(this).apply {
            text = "F"
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            background = GradientDrawable().apply {
                setColor(if (menuOpen) accent else Color.parseColor("#E6171316"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(2), accent)
            }
        }

        var initX = 0
        var initY = 0
        var touchX = 0f
        var touchY = 0f
        var moved = false

        btn.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initX = params.x; initY = params.y
                    touchX = event.rawX; touchY = event.rawY
                    moved = false; true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (touchX - event.rawX).toInt()
                    val dy = (event.rawY - touchY).toInt()
                    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true
                    params.x = initX + dx; params.y = initY + dy
                    windowManager.updateViewLayout(btn, params); true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) {
                        menuOpen = !menuOpen
                        if (menuOpen) addClickGuiPanel() else removeClickGuiPanel()
                        btn.background = GradientDrawable().apply {
                            setColor(if (menuOpen) accent else Color.parseColor("#E6171316"))
                            cornerRadius = dp(12).toFloat()
                            setStroke(dp(2), accent)
                        }
                    }
                    true
                }
                else -> false
            }
        }

        clickGuiBtnView = btn
        windowManager.addView(btn, params)
    }

    private fun addClickGuiPanel() {
        removeClickGuiPanel()
        val accent = makeAccentColor()
        val params = WindowManager.LayoutParams(
            dp(236),
            WindowManager.LayoutParams.WRAP_CONTENT,
            getOverlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.CENTER
        }

        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(14), dp(14), dp(12))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F0161215"))
                cornerRadius = dp(16).toFloat()
                setStroke(dp(1), accent)
            }
        }

        val header = TextView(this).apply {
            text = "FLARIAL BE · ClickGUI"
            setTextColor(accent)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setPadding(0, 0, 0, dp(8))
        }
        panel.addView(header)

        fun addMiniToggle(label: String, checked: Boolean, onFlip: (Boolean) -> Unit) {
            val sw = Switch(this).apply {
                text = label
                isChecked = checked
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
                setPadding(0, dp(4), 0, dp(4))
                setOnCheckedChangeListener { _, isChecked ->
                    onFlip(isChecked)
                    rebuildOverlays()
                }
            }
            panel.addView(sw)
        }

        addMiniToggle("Crosshair", showCrosshair) { showCrosshair = it }
        addMiniToggle("CPS Counter", showCps) { showCps = it }
        addMiniToggle("Keystrokes", showKeystrokes) { showKeystrokes = it }
        addMiniToggle("Freelook Btn", showFreelook) { showFreelook = it }
        addMiniToggle("Zoom Btn", showZoom) { showZoom = it }
        addMiniToggle("Item Physics", showItemPhysics) { showItemPhysics = it }
        addMiniToggle("Fullbright", showFullbright) { showFullbright = it }

        val actions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, dp(8), 0, 0)
        }

        val hideMenu = TextView(this).apply {
            text = "HIDE"
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            setPadding(dp(14), dp(8), dp(14), dp(8))
            background = GradientDrawable().apply {
                setColor(accent)
                cornerRadius = dp(10).toFloat()
            }
            setOnClickListener {
                menuOpen = false
                rebuildOverlays()
            }
        }

        val exitOverlay = TextView(this).apply {
            text = "STOP"
            gravity = Gravity.CENTER
            setTextColor(Color.parseColor("#A1A1AA"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            setPadding(dp(14), dp(8), dp(14), dp(8))
            setOnClickListener { stopSelf() }
        }

        actions.addView(hideMenu)
        actions.addView(exitOverlay)
        panel.addView(actions)

        clickGuiPanelView = panel
        windowManager.addView(panel, params)
    }

    private fun addKeystrokesOverlay() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            getOverlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM or Gravity.START
            x = dp(14)
            y = dp(76)
        }

        val wrap = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
        }

        fun keyCap(label: String): TextView = TextView(this).apply {
            text = label
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            layoutParams = LinearLayout.LayoutParams(dp(26), dp(26)).apply {
                setMargins(dp(2), dp(2), dp(2), dp(2))
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#A60E0B0E"))
                cornerRadius = dp(6).toFloat()
                setStroke(dp(1), Color.parseColor("#33FFFFFF"))
            }
            setOnClickListener { clickTimes.add(SystemClock.elapsedRealtime()) }
        }

        val bottomRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            addView(keyCap("A"))
            addView(keyCap("S"))
            addView(keyCap("D"))
        }

        wrap.addView(keyCap("W"))
        wrap.addView(bottomRow)

        keystrokesView = wrap
        windowManager.addView(wrap, params)
    }

    private fun addQuickButtons() {
        val accent = makeAccentColor()
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            getOverlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.CENTER_VERTICAL or Gravity.END
            x = dp(12)
            y = dp(24)
        }

        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.END
        }

        fun pillBtn(label: String, active: Boolean, onTap: () -> Unit): TextView = TextView(this).apply {
            text = label
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setPadding(dp(12), dp(8), dp(12), dp(8))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(8) }
            background = GradientDrawable().apply {
                setColor(if (active) accent else Color.parseColor("#CC0E0B0E"))
                cornerRadius = dp(10).toFloat()
                setStroke(dp(1), if (active) accent else Color.parseColor("#44FFFFFF"))
            }
            setOnClickListener { onTap() }
        }

        if (showFreelook) {
            col.addView(
                pillBtn(if (freelookActive) "FREELOOK ON" else "FREELOOK", freelookActive) {
                    freelookActive = !freelookActive
                    rebuildOverlays()
                }
            )
        }

        if (showZoom) {
            col.addView(
                pillBtn(if (zoomActive) "ZOOM ON" else "ZOOM", zoomActive) {
                    zoomActive = !zoomActive
                    rebuildOverlays()
                }
            )
        }

        quickBtnsView = col
        windowManager.addView(col, params)
    }

    private fun addCrosshairOverlay(style: String) {
        val size = dp(32)
        val params = WindowManager.LayoutParams(
            size,
            size,
            getOverlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.CENTER }

        val view = CrosshairView(this, style, makeAccentColor())
        crosshairView = view
        windowManager.addView(view, params)
    }

    private fun removeClickGuiPanel() {
        clickGuiPanelView?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        clickGuiPanelView = null
    }

    private fun removeViews() {
        removeClickGuiPanel()
        listOf(hudView, clickGuiBtnView, keystrokesView, quickBtnsView, crosshairView).forEach { v ->
            v?.let { try { windowManager.removeView(it) } catch (_: Exception) {} }
        }
        hudView = null
        clickGuiBtnView = null
        keystrokesView = null
        quickBtnsView = null
        crosshairView = null
    }

    private class CrosshairView(context: Context, private val style: String, accentColor: Int) : View(context) {
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentColor
            strokeWidth = 4f
            style = Paint.Style.STROKE
        }
        private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentColor
            style = Paint.Style.FILL
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val cx = width / 2f
            val cy = height / 2f
            when (style) {
                "dot" -> canvas.drawCircle(cx, cy, 4f, fillPaint)
                "circle" -> {
                    canvas.drawCircle(cx, cy, 13f, paint)
                    canvas.drawCircle(cx, cy, 2.5f, fillPaint)
                }
                "tshape" -> {
                    canvas.drawLine(cx - 13f, cy, cx + 13f, cy, paint)
                    canvas.drawLine(cx, cy, cx, cy + 13f, paint)
                }
                else -> {
                    canvas.drawLine(cx - 13f, cy, cx + 13f, cy, paint)
                    canvas.drawLine(cx, cy - 13f, cx, cy + 13f, paint)
                }
            }
        }
    }
}
