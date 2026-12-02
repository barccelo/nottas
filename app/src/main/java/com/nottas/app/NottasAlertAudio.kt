package com.nottas.app

import android.Manifest
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import kotlin.math.abs

/**
 * One brief native cue when an urgent full-screen surface actually appears.
 * Background notifications still use Android's notification channel, never a
 * background media service. Respect channel, ringer, DND and user-selected tone.
 */
object NottasAlertAudio {
    const val EXTRA_TRIGGERED_AT = "nottas_audio_triggered_at"
    const val EXTRA_TOKEN = "nottas_audio_token"
    private const val FRESH_MS = 7000L
    private val lastSignals = mutableMapOf<String, Long>()
    private val mainHandler = Handler(Looper.getMainLooper())

    fun playIfFresh(context: Context, channelId: String, intent: Intent?) {
        val triggered = intent?.getLongExtra(EXTRA_TRIGGERED_AT, 0L) ?: return
        if (triggered <= 0L || abs(System.currentTimeMillis() - triggered) > FRESH_MS) return
        val token = intent.getStringExtra(EXTRA_TOKEN).orEmpty().ifBlank { channelId + ":" + triggered }
        emit(context, channelId, token)
    }

    fun preview(context: Context, kind: String): String {
        val channelId = NottasAlertChannels.forSetting(kind) ?: return "Categoría desconocida."
        val status = preflight(context, channelId)
        if (status != null) return status
        val audio = context.getSystemService(AudioManager::class.java)
        val channel = context.getSystemService(NotificationManager::class.java)
            .getNotificationChannel(channelId) ?: return "La categoría no está disponible."
        val hasTone = channel.sound != null &&
            audio.ringerMode == AudioManager.RINGER_MODE_NORMAL &&
            audio.getStreamVolume(AudioManager.STREAM_NOTIFICATION) > 0
        val hasVibration = channel.shouldVibrate() && audio.ringerMode != AudioManager.RINGER_MODE_SILENT
        val played = emit(context, channelId, "preview:" + SystemClock.elapsedRealtime())
        if (!played) {
            return when {
                channel.sound == null && !channel.shouldVibrate() ->
                    "Esta categoría no tiene sonido ni vibración. Pulsa Elegir."
                !hasTone && !hasVibration ->
                    "Comprueba el tono, el volumen y la vibración del teléfono."
                else -> "Android no pudo iniciar la prueba. Revisa el tono desde Elegir."
            }
        }
        return when {
            hasTone && hasVibration -> "Prueba de sonido y vibración enviada."
            hasTone -> "Prueba de sonido enviada. La vibración está desactivada."
            hasVibration -> "Prueba de vibración enviada. No hay sonido audible configurado."
            else -> "Comprueba el volumen y el tono de esta categoría."
        }
    }

    private fun preflight(context: Context, channelId: String): String? {
        NottasAlertChannels.ensure(context, channelId)
        val manager = context.getSystemService(NotificationManager::class.java)
        if (!manager.areNotificationsEnabled()) return "Nottas tiene las notificaciones desactivadas en Android."
        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            return "Falta el permiso de notificaciones de Android."
        val channel = manager.getNotificationChannel(channelId)
            ?: return "No se pudo crear esta categoría de notificación."
        if (channel.importance < NotificationManager.IMPORTANCE_DEFAULT)
            return "Esta categoría está silenciada. Pulsa Elegir y activa las alertas."
        if (manager.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL)
            return "No molestar está limitando las alertas del teléfono."
        if (context.getSystemService(AudioManager::class.java).ringerMode == AudioManager.RINGER_MODE_SILENT)
            return "El teléfono está en modo silencio."
        return null
    }

    @Synchronized
    private fun emit(context: Context, channelId: String, token: String): Boolean {
        if (preflight(context, channelId) != null) return false
        val now = SystemClock.elapsedRealtime()
        if (lastSignals[token]?.let { now - it < FRESH_MS } == true) return false
        lastSignals.entries.removeAll { now - it.value > 30000L }
        lastSignals[token] = now

        val channel = context.getSystemService(NotificationManager::class.java)
            .getNotificationChannel(channelId) ?: return false
        val audio = context.getSystemService(AudioManager::class.java)
        val attrs = channel.audioAttributes ?: AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
        var emitted = false

        val toneUri = channel.sound
        val isDefault = toneUri?.toString() == Settings.System.DEFAULT_NOTIFICATION_URI.toString()
        val actualDefaultAvailable = !isDefault ||
            RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_NOTIFICATION) != null
        if (toneUri != null && actualDefaultAvailable &&
            audio.ringerMode == AudioManager.RINGER_MODE_NORMAL &&
            audio.getStreamVolume(AudioManager.STREAM_NOTIFICATION) > 0) {
            try {
                val ringtone = RingtoneManager.getRingtone(context, toneUri)
                if (ringtone != null) {
                    ringtone.audioAttributes = attrs
                    ringtone.play()
                    mainHandler.postDelayed({ try { ringtone.stop() } catch (_: Throwable) {} }, 4000L)
                    emitted = true
                }
            } catch (_: Throwable) {
                // Inaccessible custom tone: the OS notification remains the fallback.
            }
        }

        if (channel.shouldVibrate() && audio.ringerMode != AudioManager.RINGER_MODE_SILENT) {
            try {
                val vibrator = if (Build.VERSION.SDK_INT >= 31)
                    context.getSystemService(VibratorManager::class.java).defaultVibrator
                else context.getSystemService(Vibrator::class.java)
                if (vibrator.hasVibrator()) {
                    val pattern = channel.vibrationPattern?.takeIf { it.size >= 2 && it.any { v -> v > 0L } }
                        ?: longArrayOf(0L, 220L, 160L, 300L)
                    @Suppress("DEPRECATION")
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1), attrs)
                    emitted = true
                }
            } catch (_: Throwable) {
                // The system notification and per-channel settings remain authoritative.
            }
        }
        return emitted
    }
}
