package com.aakash.jitterbug

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * The look of the app on this phone: Classic (what the app always looked
 * like) or Compact, the same five styles, spacing and text sizes as the
 * web app's Compact appearance. Classic is the default; nothing changes
 * until the person picks something in Settings → Appearance.
 *
 * Colours are the web styles (web/src/theme/compactStyles.ts), matched by
 * eye to the same roles. Compact density shrinks every measure a little
 * (comfortable 1, compact 0.9, dense 0.8); the text size (13–16, as on the
 * web, 15 being normal) scales text on top of that. The choice lives only
 * on this phone, in its own preferences, so the app still starts offline.
 */
enum class AppStyle(
    val label: String,
    val description: String,
    val dark: Boolean,
    val mono: Boolean,
    val card: Int,
    val small: Int,
    val bg: Long,
    val panel: Long,
    val raised: Long,
    val chip: Long,
    val dim: Long,
    val border: Long,
    val strong: Long,
    val fg: Long,
    val muted: Long,
    val accent: Long,
    val accentFg: Long,
    val selected: Long,
    val onAccent: Long,
    val red: Long,
    val yellow: Long,
    val green: Long,
    val purple: Long,
) {
    CLASSIC(
        "Classic", "The look the app always had", true, false, 16, 6,
        0xFF1D2125, 0xFF22272B, 0xFF282E33, 0xFF2C333A, 0xFF161A1D,
        0xFF38414A, 0xFF4B5560, 0xFFDCE2E8, 0xFF9FADBC,
        0xFF579DFF, 0xFF85B8FF, 0xFF1C2B41, 0xFF161A1D,
        0xFFF87168, 0xFFF5CD47, 0xFF4BCE97, 0xFF9F8FEF,
    ),
    TERMINAL(
        "Terminal", "Monospace · graphite with cyan", true, true, 0, 0,
        0xFF141719, 0xFF1B1F22, 0xFF252D31, 0xFF293236, 0xFF141719,
        0xFF394247, 0xFF55636B, 0xFFE1E7E9, 0xFFA6B4BB,
        0xFF91D5DC, 0xFF91D5DC, 0xFF334347, 0xFF141719,
        0xFFF87168, 0xFFFFC386, 0xFF4BCE97, 0xFF9F8FEF,
    ),
    QUIET(
        "Quiet", "Sans serif · charcoal with soft sage", true, false, 12, 4,
        0xFF1B1D1D, 0xFF222424, 0xFF292E2C, 0xFF333936, 0xFF1B1D1D,
        0xFF353939, 0xFF4F5A56, 0xFFE8EAE8, 0xFFADB5B2,
        0xFFB4C9B9, 0xFFB4C9B9, 0xFF3F4542, 0xFF1B1D1D,
        0xFFF87168, 0xFFEBBC94, 0xFF4BCE97, 0xFF9F8FEF,
    ),
    PRECISION(
        "Precision", "Square navy panels", true, false, 0, 0,
        0xFF121B2A, 0xFF192436, 0xFF23334B, 0xFF2D3E56, 0xFF121B2A,
        0xFF465971, 0xFF5D7189, 0xFFE6EDF9, 0xFFAEBED5,
        0xFFA9C8FF, 0xFFA9C8FF, 0xFF36455E, 0xFF121B2A,
        0xFFF87168, 0xFFFFC599, 0xFF4BCE97, 0xFF9F8FEF,
    ),
    WARM(
        "Warm", "Sans serif · brown charcoal with amber", true, false, 8, 4,
        0xFF201C19, 0xFF29241F, 0xFF362E26, 0xFF42372D, 0xFF201C19,
        0xFF4C4136, 0xFF6B5A48, 0xFFF0E8DF, 0xFFC7B7A7,
        0xFFF1C082, 0xFFF1C082, 0xFF514333, 0xFF201C19,
        0xFFF87168, 0xFFFFC5A1, 0xFF4BCE97, 0xFF9F8FEF,
    ),
    DAYLIGHT(
        "Daylight", "Light neutrals with deep teal", false, false, 12, 6,
        0xFFF1F3F4, 0xFFFFFFFF, 0xFFE9F0F0, 0xFFDDE6E7, 0xFFE4EAEB,
        0xFFC6CED0, 0xFF9AA6AA, 0xFF182629, 0xFF4F6064,
        0xFF175C63, 0xFFFFFFFF, 0xFFD1DEE0, 0xFFFFFFFF,
        0xFFB3261E, 0xFF804600, 0xFF2E7D32, 0xFF6750A4,
    );

    companion object {
        fun fromName(name: String?): AppStyle =
            values().firstOrNull { it.name == name } ?: TERMINAL
    }
}

/** Spacing on this phone: the same three steps as the web. */
enum class AppDensity(val label: String, val scale: Float) {
    COMFORTABLE("Comfortable", 1f),
    COMPACT("Compact", 0.9f),
    DENSE("Dense", 0.8f);

    companion object {
        fun fromName(name: String?): AppDensity =
            values().firstOrNull { it.name == name } ?: COMFORTABLE
    }
}

/** Text sizes on this phone: the same 13–16 choices as the web, 15 normal. */
object AppText {
    val options = listOf(13, 14, 15, 16)
    fun scale(size: Int): Float = when (size) {
        13 -> 0.92f
        14 -> 0.96f
        16 -> 1.08f
        else -> 1f
    }
    fun valid(size: Int): Int = if (size in options) size else 15
}

object Appearance {
    var compact by mutableStateOf(false)
    var style by mutableStateOf(AppStyle.TERMINAL)
    var density by mutableStateOf(AppDensity.COMFORTABLE)
    var fontSize by mutableIntStateOf(15)

    private const val FILE = "appearance"
    fun load(ctx: Context) {
        val p = ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE)
        compact = p.getBoolean("compact", false)
        style = AppStyle.fromName(p.getString("style", null))
        density = AppDensity.fromName(p.getString("density", null))
        fontSize = AppText.valid(p.getInt("fontSize", 15))
    }

    fun save(ctx: Context) {
        ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit()
            .putBoolean("compact", compact)
            .putString("style", style.name)
            .putString("density", density.name)
            .putInt("fontSize", fontSize)
            .apply()
    }

    fun font(): FontFamily? = if (compact && style.mono) FontFamily.Monospace else null
    fun cardRadius(): Dp = if (compact) style.card.dp else 16.dp
    fun smallRadius(): Dp = if (compact) style.small.dp else 6.dp

    /** What Settings shows under Appearance, e.g. "Compact · Terminal". */
    fun summary(): String =
        if (!compact) "Classic" else "Compact · ${style.label}"
    fun textScale(): Float = AppText.scale(fontSize)
}
