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
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class FloatingHudService : Service() {

    private lateinit var windowManager: WindowManager
    private var hudView: LinearLayout? = null
    private var freelookBtnView: TextView? = null
    private var crosshairView: CrosshairView? = null
    private val handler = Handler(Looper.getMainLooper())
    private val clickTimes = ArrayList<Long>()
    private var hudText: TextView? = null
    private var showCps = true
    private var showClock = true
    private var showItemPhysics = true
    private var freelookActive = false

    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())

    private val updateRunnable = object : Runnable {
        override fun run() {
            val now = SystemClock.elapsedRealtime()
            clickTimes.removeAll { now - it > 1000L }
            val parts = ArrayList<String>()
            if (showCps) parts.add("${clickTimes.size} CPS")
            if (showClock) parts.add(timeFormat.format(Date()))
            if (showItemPhysics) parts.add("ItemPhysics")
            if (freelookActive) parts.add("FREELOOK")
            hudText?.text = if (parts.isEmpty()) "Lunar BE" else parts.joinToString(" · ")
            handler.postDelayed(this, 120L)
        }
    }

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        startForegroundSafe()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val showCrosshair = intent?.getBooleanExtra("crosshair", true) ?: true
        showCps = intent?.getBooleanExtra("cps", true) ?: true
        showClock = intent?.getBooleanExtra("clock", true) ?: true
        val showFreelook = intent?.getBooleanExtra("freelook", true) ?: true
        showItemPhysics = intent?.getBooleanExtra("itemPhysics", true) ?: true
        val style = intent?.getStringExtra("style") ?: "cross"

        removeViews()
        if (showCps || showClock || showItemPhysics) {
            addFloatingHudBar()
        }
        if (showFreelook) {
            addFreelookButton()
        }
        if (showCrosshair) {
            addCrosshairOverlay(style)
        }

        handler.removeCallbacks(updateRunnable)
        handler.post(updateRunnable)
        return START_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(updateRunnable)
        removeViews()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun startForegroundSafe() {
        val channelId = "lunar_be_overlay"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Lunar BE Floating Overlay",
                NotificationManager.IMPORTANCE_LOW
            )
            val nm = getSystemService(NotificationManager::class.java)
            nm?.createNotificationChannel(channel)
        }

        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, channelId)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }

        val notification = builder
            .setContentTitle("Lunar BE Client Overlay")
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

    private fun addFloatingHudBar() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            getOverlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = dp(12)
            y = dp(48)
        }

        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(6), dp(10), dp(6))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#CC090B10"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#6638BDF8"))
            }
        }

        hudText = TextView(this).apply {
            text = "0 CPS"
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setPadding(0, 0, dp(10), 0)
        }

        val closeBtn = TextView(this).apply {
            text = "✕"
            setTextColor(Color.parseColor("#94A3B8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            setPadding(dp(6), dp(2), dp(2), dp(2))
            setOnClickListener { stopSelf() }
        }

        bar.addView(hudText)
        bar.addView(closeBtn)

        var initX = 0
        var initY = 0
        var touchX = 0f
        var touchY = 0f
        var moved = false

        bar.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initX = params.x
                    initY = params.y
                    touchX = event.rawX
                    touchY = event.rawY
                    moved = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (event.rawX - touchX).toInt()
                    val dy = (event.rawY - touchY).toInt()
                    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true
                    params.x = initX + dx
                    params.y = initY + dy
                    windowManager.updateViewLayout(bar, params)
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) {
                        clickTimes.add(SystemClock.elapsedRealtime())
                    }
                    true
                }
                else -> false
            }
        }

        hudView = bar
        windowManager.addView(bar, params)
    }

    private fun addFreelookButton() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            getOverlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.CENTER_VERTICAL or Gravity.END
            x = dp(12)
            y = 0
        }

        val btn = TextView(this).apply {
            text = "FREELOOK"
            setTextColor(Color.parseColor("#E2E8F0"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setPadding(dp(12), dp(8), dp(12), dp(8))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#CC090B10"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#66FFFFFF"))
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
                    initX = params.x
                    initY = params.y
                    touchX = event.rawX
                    touchY = event.rawY
                    moved = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (touchX - event.rawX).toInt()
                    val dy = (event.rawY - touchY).toInt()
                    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true
                    params.x = initX + dx
                    params.y = initY + dy
                    windowManager.updateViewLayout(btn, params)
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) {
                        freelookActive = !freelookActive
                        btn.text = if (freelookActive) "FREELOOK ON" else "FREELOOK"
                        btn.setTextColor(
                            if (freelookActive) Color.parseColor("#86EFAC") else Color.parseColor("#E2E8F0")
                        )
                        btn.background = GradientDrawable().apply {
                            setColor(
                                if (freelookActive) Color.parseColor("#CC052E16") else Color.parseColor("#CC090B10")
                            )
                            cornerRadius = dp(12).toFloat()
                            setStroke(
                                dp(1),
                                if (freelookActive) Color.parseColor("#22C55E") else Color.parseColor("#66FFFFFF")
                            )
                        }
                    }
                    true
                }
                else -> false
            }
        }

        freelookBtnView = btn
        windowManager.addView(btn, params)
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
        ).apply {
            gravity = Gravity.CENTER
        }

        val view = CrosshairView(this, style)
        crosshairView = view
        windowManager.addView(view, params)
    }

    private fun removeViews() {
        hudView?.let {
            try { windowManager.removeView(it) } catch (_: Exception) {}
        }
        hudView = null
        freelookBtnView?.let {
            try { windowManager.removeView(it) } catch (_: Exception) {}
        }
        freelookBtnView = null
        crosshairView?.let {
            try { windowManager.removeView(it) } catch (_: Exception) {}
        }
        crosshairView = null
    }

    private class CrosshairView(context: Context, private val style: String) : View(context) {
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#38BDF8")
            strokeWidth = 4f
            style = Paint.Style.STROKE
        }
        private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#38BDF8")
            style = Paint.Style.FILL
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val cx = width / 2f
            val cy = height / 2f
            when (style) {
                "dot" -> canvas.drawCircle(cx, cy, 4f, fillPaint)
                "circle" -> {
                    canvas.drawCircle(cx, cy, 14f, paint)
                    canvas.drawCircle(cx, cy, 2.5f, fillPaint)
                }
                else -> {
                    canvas.drawLine(cx - 14f, cy, cx + 14f, cy, paint)
                    canvas.drawLine(cx, cy - 14f, cx, cy + 14f, paint)
                }
            }
        }
    }
}
