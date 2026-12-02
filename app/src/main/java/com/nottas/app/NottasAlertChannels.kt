package com.nottas.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build

/**
 * Android owns the sound/vibration preferences for each channel after creation.
 * Never recreate a channel under a new ID merely because the user changes tone.
 */
object NottasAlertChannels {
    const val REMINDERS = "nottas_reminders_sound_v2"
    const val FULL_SCREEN = "assistant_fullscreen_sound_v2"
    const val CALLS = "assistant_calls_sound_v2"
    const val PROPOSALS = "director_proposals_sound_v2"
    const val UPDATES = "assistant_updates_sound_v2"

    fun forSetting(kind: String): String? = when (kind) {
        "reminders" -> REMINDERS
        "fullscreen" -> FULL_SCREEN
        "calls" -> CALLS
        "proposals" -> PROPOSALS
        "updates" -> UPDATES
        else -> null
    }

    fun ensure(context: Context, channelId: String) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService(NotificationManager::class.java)
        // Preserve the user's channel-specific sound, vibration and silent choices.
        if (manager.getNotificationChannel(channelId) != null) return

        val configuration = when (channelId) {
            REMINDERS -> Triple("Recordatorios", "Avisos de tareas y eventos programados.", true)
            FULL_SCREEN -> Triple("Avisos en pantalla completa", "Mensajes y respuestas que requieren atención.", true)
            CALLS -> Triple("Llamadas", "Llamadas entre director y asistente.", true)
            PROPOSALS -> Triple("Asuntos pendientes", "Nuevas propuestas y seguimiento de Dirección.", true)
            UPDATES -> Triple("Actualizaciones del equipo", "Cambios sincronizados del espacio compartido.", false)
            else -> return
        }
        val vibration = when (channelId) {
            REMINDERS -> longArrayOf(0, 270, 160, 340, 170, 260)
            FULL_SCREEN, CALLS -> longArrayOf(0, 230, 150, 320, 150, 250)
            PROPOSALS -> longArrayOf(0, 210, 150, 260)
            else -> longArrayOf(0, 140, 120, 160)
        }
        val attributes = AudioAttributes.Builder()
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT)
            .build()
        manager.createNotificationChannel(
            NotificationChannel(
                channelId,
                configuration.first,
                if (configuration.third) NotificationManager.IMPORTANCE_HIGH
                else NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = configuration.second
                lockscreenVisibility = Notification.VISIBILITY_PRIVATE
                setShowBadge(true)
                setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), attributes)
                enableVibration(true)
                vibrationPattern = vibration
            }
        )
    }
}
