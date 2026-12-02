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
/** Every colour role the phone UI reads, whatever look provides them. */
interface PhoneColors {
    val dark: Boolean
    val mono: Boolean
    val card: Int
    val small: Int
    val bg: Long
    val panel: Long
    val raised: Long
    val chip: Long
    val dim: Long
    val border: Long
    val strong: Long
    val fg: Long
    val muted: Long
    val accent: Long
    val accentFg: Long
    val selected: Long
    val onAccent: Long
    val red: Long
    val yellow: Long
    val green: Long
    val purple: Long
}

enum class AppStyle(
    val label: String,
    val description: String,
    override val dark: Boolean,
    override val mono: Boolean,
    override val card: Int,
    override val small: Int,
    override val bg: Long,
    override val panel: Long,
    override val raised: Long,
    override val chip: Long,
    override val dim: Long,
    override val border: Long,
    override val strong: Long,
    override val fg: Long,
    override val muted: Long,
    override val accent: Long,
    override val accentFg: Long,
    override val selected: Long,
    override val onAccent: Long,
    override val red: Long,
    override val yellow: Long,
    override val green: Long,
    override val purple: Long,
) : PhoneColors {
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
        "Quiet", "Sans serif · charcoal with soft sage", true, false, 4, 4,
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
        "Warm", "Sans serif · brown charcoal with amber", true, false, 2, 2,
        0xFF201C19, 0xFF29241F, 0xFF362E26, 0xFF42372D, 0xFF201C19,
        0xFF4C4136, 0xFF6B5A48, 0xFFF0E8DF, 0xFFC7B7A7,
        0xFFF1C082, 0xFFF1C082, 0xFF514333, 0xFF201C19,
        0xFFF87168, 0xFFFFC5A1, 0xFF4BCE97, 0xFF9F8FEF,
    ),
    DAYLIGHT(
        "Daylight", "Light neutrals with deep teal", false, false, 2, 2,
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

/**
 * Modern's colours: the same choices as the web app (System, Light, Dark,
 * Jira, GitHub…), matched to the same roles. Classic is what the app always
 * looked like and stays the default, so nobody's screen changes on update.
 * System follows the phone's light/dark setting; Expressive follows the
 * wallpaper on Android 12 and newer (otherwise it falls back to System).
 */
enum class AppTheme(
    val label: String,
    val description: String,
    override val dark: Boolean,
    override val mono: Boolean,
    override val card: Int,
    override val small: Int,
    override val bg: Long,
    override val panel: Long,
    override val raised: Long,
    override val chip: Long,
    override val dim: Long,
    override val border: Long,
    override val strong: Long,
    override val fg: Long,
    override val muted: Long,
    override val accent: Long,
    override val accentFg: Long,
    override val selected: Long,
    override val onAccent: Long,
    override val red: Long,
    override val yellow: Long,
    override val green: Long,
    override val purple: Long,
    val dynamic: Boolean = false,
) : PhoneColors {
    CLASSIC(
        "Classic", "The look the app always had", true, false, 16, 6,
        0xFF1D2125, 0xFF22272B, 0xFF282E33, 0xFF2C333A, 0xFF161A1D,
        0xFF38414A, 0xFF4B5560, 0xFFDCE2E8, 0xFF9FADBC,
        0xFF579DFF, 0xFF85B8FF, 0xFF1C2B41, 0xFF161A1D,
        0xFFF87168, 0xFFF5CD47, 0xFF4BCE97, 0xFF9F8FEF,
    ),
    SYSTEM(
        "System", "Light or dark, following the phone", true, false, 16, 6,
        0xFF17171B, 0xFF242329, 0xFF2D2B31, 0xFF35333A, 0xFF201F23,
        0xFF454249, 0xFF827C85, 0xFFF0EAE5, 0xFFBDB6B8,
        0xFFA6AFF8, 0xFFA6AFF8, 0x2EA6AFF8, 0xFF201F23,
        0xFFF3988F, 0xFFEFC979, 0xFFA3CDA4, 0xFFC2B2EF,
    ),
    LIGHT(
        "Light", "Reskon warm paper and periwinkle", false, false, 16, 6,
        0xFFF3F1EE, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFEFEDF5, 0xFFEAE7E3,
        0xFFD9D5D0, 0xFF8A858C, 0xFF1F1D22, 0xFF5A555C,
        0xFF4A53C9, 0xFF4A53C9, 0x2E4A53C9, 0xFFFFFFFF,
        0xFFC62828, 0xFF9A6700, 0xFF2E7D32, 0xFF7048C9,
    ),
    DARK(
        "Dark", "Reskon warm charcoal and periwinkle", true, false, 16, 6,
        0xFF17171B, 0xFF242329, 0xFF2D2B31, 0xFF35333A, 0xFF201F23,
        0xFF454249, 0xFF827C85, 0xFFF0EAE5, 0xFFBDB6B8,
        0xFFA6AFF8, 0xFFA6AFF8, 0x2EA6AFF8, 0xFF201F23,
        0xFFF3988F, 0xFFEFC979, 0xFFA3CDA4, 0xFFC2B2EF,
    ),
    JIRA(
        "Jira", "Atlassian dark blues", true, false, 8, 4,
        0xFF1F1F21, 0xFF242528, 0xFF2B2C2F, 0xFF2B2C2F, 0xFF18191A,
        0xFF3B3C41, 0xFF7E8188, 0xFFCECFD2, 0xFFA9ABAF,
        0xFF669DF1, 0xFF669DF1, 0x2E669DF1, 0xFF18191A,
        0xFFFD9891, 0xFFFBC828, 0xFFB3DF72, 0xFFD8A0F7,
    ),
    JIRA_HC(
        "High contrast", "Jira, stronger outlines", true, false, 8, 4,
        0xFF1F1F21, 0xFF242528, 0xFF2B2C2F, 0xFF2B2C2F, 0xFF18191A,
        0xFF6B6E74, 0xFFA9ABAF, 0xFFE2E3E4, 0xFFCECFD2,
        0xFFCFE1FD, 0xFFCFE1FD, 0x2ECFE1FD, 0xFF18191A,
        0xFFFFD5D2, 0xFFFCE4A6, 0xFFBAF3DB, 0xFFEED7FC,
    ),
    GITHUB(
        "GitHub Dark", "GitHub's dark blues", true, false, 8, 4,
        0xFF0D1117, 0xFF151B23, 0xFF151B23, 0xFF262C36, 0xFF010409,
        0xFF3D444D, 0xFF656C76, 0xFFF0F6FC, 0xFF9198A1,
        0xFF4493F8, 0xFF4493F8, 0x2E4493F8, 0xFF010409,
        0xFFF85149, 0xFFD29922, 0xFF3FB950, 0xFFAB7DF8,
    ),
    GITHUB_DIMMED(
        "GitHub Dimmed", "GitHub's softer dark", true, false, 8, 4,
        0xFF212830, 0xFF262C36, 0xFF2A313C, 0xFF2F3742, 0xFF151B23,
        0xFF3D444D, 0xFF656C76, 0xFFD1D7E0, 0xFF9198A1,
        0xFF478BE6, 0xFF478BE6, 0x2E478BE6, 0xFF151B23,
        0xFFE5534B, 0xFFC69026, 0xFF57AB5A, 0xFF986EE2,
    ),
    EXPRESSIVE(
        "Expressive", "Colours from the wallpaper (Android 12+)", true, false, 16, 6,
        0xFF17171B, 0xFF242329, 0xFF2D2B31, 0xFF35333A, 0xFF201F23,
        0xFF454249, 0xFF827C85, 0xFFF0EAE5, 0xFFBDB6B8,
        0xFFA6AFF8, 0xFFA6AFF8, 0x2EA6AFF8, 0xFF201F23,
        0xFFF3988F, 0xFFEFC979, 0xFFA3CDA4, 0xFFC2B2EF,
        true,
    );

    companion object {
        fun fromName(name: String?): AppTheme =
            values().firstOrNull { it.name == name } ?: CLASSIC
    }
}

/** Wallpaper colours, read from the phone on Android 12 and newer. */
class ExpressiveColors(
    override val dark: Boolean,
    override val bg: Long,
    override val panel: Long,
    override val raised: Long,
    override val chip: Long,
    override val dim: Long,
    override val border: Long,
    override val strong: Long,
    override val fg: Long,
    override val muted: Long,
    override val accent: Long,
    override val accentFg: Long,
    override val selected: Long,
    override val onAccent: Long,
    override val red: Long,
    override val yellow: Long,
    override val green: Long,
    override val purple: Long,
) : PhoneColors {
    override val mono = false
    override val card = 16
    override val small = 6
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

/** The layout inside each family: the roomy default, or the tighter compact one. */
enum class AppLayout(val label: String) {
    DEFAULT("Default"),
    COMPACT("Compact");

    companion object {
        fun fromName(name: String?): AppLayout =
            values().firstOrNull { it.name == name } ?: DEFAULT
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

/** Box corners on this phone: the style's own, or a fixed size like the web's Corners. */
enum class AppCorners(val label: String, val dp: Int?) {
    STYLE("Style", null),
    SQUARE("Square", 0),
    SOFT("Soft", 2),
    ROUND("Round", 4),
    CLASSIC("Classic", 8);

    companion object {
        fun fromName(name: String?): AppCorners =
            values().firstOrNull { it.name == name } ?: STYLE
    }
}

/** Text on this phone: the style's own, monospace everywhere, or sans-serif everywhere. */
enum class AppFont(val label: String) {
    STYLE("Style"),
    MONO("Mono"),
    SANS("Sans");

    companion object {
        fun fromName(name: String?): AppFont =
            values().firstOrNull { it.name == name } ?: STYLE
    }
}

/** How much the interface moves: no animation, the usual short motion, or a springier feel. */
enum class AppMotion(val label: String) {
    STILL("Still"),
    SUBTLE("Subtle"),
    LIVELY("Lively");

    companion object {
        fun fromName(name: String?): AppMotion =
            values().firstOrNull { it.name == name } ?: SUBTLE
    }
}

object Appearance {
    var compact by mutableStateOf(false)
    var style by mutableStateOf(AppStyle.TERMINAL)
    var theme by mutableStateOf(AppTheme.CLASSIC)
    var density by mutableStateOf(AppDensity.COMFORTABLE)
    var fontSize by mutableIntStateOf(15)
    var corners by mutableStateOf(AppCorners.STYLE)
    var font by mutableStateOf(AppFont.STYLE)
    var motion by mutableStateOf(AppMotion.SUBTLE)
    var layout by mutableStateOf(AppLayout.DEFAULT)

    /** The phone's own light/dark setting, refreshed by the theme each frame. */
    var systemDark by mutableStateOf(true)

    /** Wallpaper colours when the phone provides them (Android 12+), else null. State, so a later wallpaper change redraws. */
    var expressiveDark: PhoneColors? by mutableStateOf(null)
    var expressiveLight: PhoneColors? by mutableStateOf(null)

    private const val FILE = "appearance"
    fun load(ctx: Context) {
        val p = ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE)
        compact = p.getBoolean("compact", false)
        style = AppStyle.fromName(p.getString("style", null))
        theme = AppTheme.fromName(p.getString("theme", null))
        density = AppDensity.fromName(p.getString("density", null))
        fontSize = AppText.valid(p.getInt("fontSize", 15))
        corners = AppCorners.fromName(p.getString("corners", null))
        font = AppFont.fromName(p.getString("font", null))
        motion = AppMotion.fromName(p.getString("motion", null))
        layout = AppLayout.fromName(p.getString("layout", null))
    }

    fun save(ctx: Context) {
        ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit()
            .putBoolean("compact", compact)
            .putString("style", style.name)
            .putString("theme", theme.name)
            .putString("density", density.name)
            .putInt("fontSize", fontSize)
            .putString("corners", corners.name)
            .putString("font", font.name)
            .putString("motion", motion.name)
            .putString("layout", layout.name)
            .apply()
    }

    /** The colours Modern shows: the chosen theme, resolved for this phone. */
    fun modernColors(): PhoneColors = when (theme) {
        AppTheme.SYSTEM -> if (systemDark) AppTheme.DARK else AppTheme.LIGHT
        AppTheme.EXPRESSIVE -> if (systemDark) expressiveDark ?: AppTheme.DARK else expressiveLight ?: AppTheme.LIGHT
        else -> theme
    }

    /** Reads the wallpaper palette on Android 12+, for the Expressive theme. */
    fun loadExpressive(ctx: Context) {
        if (android.os.Build.VERSION.SDK_INT < 31) return
        try {
            expressiveDark = androidx.compose.material3.dynamicDarkColorScheme(ctx).toPhoneColors(true)
            expressiveLight = androidx.compose.material3.dynamicLightColorScheme(ctx).toPhoneColors(false)
        } catch (_: Exception) {
            expressiveDark = null
            expressiveLight = null
        }
    }

    private fun androidx.compose.material3.ColorScheme.toPhoneColors(dark: Boolean) = ExpressiveColors(
        dark = dark,
        bg = background.value.toLong(),
        panel = surfaceContainerLow.value.toLong(),
        raised = surfaceContainerHigh.value.toLong(),
        chip = surfaceContainerHighest.value.toLong(),
        dim = surfaceContainerLowest.value.toLong(),
        border = outlineVariant.value.toLong(),
        strong = outline.value.toLong(),
        fg = onBackground.value.toLong(),
        muted = onSurfaceVariant.value.toLong(),
        accent = primary.value.toLong(),
        accentFg = onPrimaryContainer.value.toLong(),
        selected = primaryContainer.value.toLong(),
        onAccent = onPrimary.value.toLong(),
        red = error.value.toLong(),
        yellow = tertiary.value.toLong(),
        green = secondary.value.toLong(),
        purple = tertiary.value.toLong(),
    )

    /** Every colour role the UI reads: the Studio style, or the Modern theme. */
    fun colors(): PhoneColors = if (compact) style else modernColors()

    fun font(): FontFamily? = if (!compact) null else when (font) {
        AppFont.MONO -> FontFamily.Monospace
        AppFont.SANS -> null
        AppFont.STYLE -> if (style.mono) FontFamily.Monospace else null
    }
    fun cardRadius(): Dp = if (!compact) 16.dp else (corners.dp ?: style.card).dp
    fun smallRadius(): Dp = if (!compact) 6.dp else (corners.dp ?: style.small).dp

    /** The spacing multiplier: the density's step, tightened a lot in the compact layout. */
    fun spacingScale(): Float = density.scale * if (layout == AppLayout.COMPACT) 0.78f else 1f

    /** What Settings shows under Appearance, e.g. "Studio · Terminal". */
    fun summary(): String {
        if (!compact) {
            val themeName = if (theme == AppTheme.CLASSIC) null else theme.label
            return (listOf("Modern") + listOfNotNull(themeName) +
                listOfNotNull(layout.takeIf { it != AppLayout.DEFAULT }?.let { "Compact layout" }))
                .joinToString(" · ")
        }
        val extra = listOf(
            layout.takeIf { it != AppLayout.DEFAULT }?.let { "Compact layout" },
            motion.takeIf { it != AppMotion.SUBTLE }?.label,
            corners.takeIf { it != AppCorners.STYLE }?.label,
            font.takeIf { it != AppFont.STYLE }?.label,
        ).filterNotNull()
        return (listOf("Studio", style.label) + extra).joinToString(" · ")
    }
    fun textScale(): Float = AppText.scale(fontSize)
}
