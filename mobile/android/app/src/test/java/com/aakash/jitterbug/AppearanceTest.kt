package com.aakash.jitterbug

import org.junit.Assert.*
import org.junit.Test

class AppearanceTest {
    @Test fun classicStaysTheDefault() {
        assertFalse(Appearance.compact)
        assertEquals(AppStyle.TERMINAL, Appearance.style)
        assertEquals(AppTheme.CLASSIC, Appearance.theme)
        assertEquals(AppDensity.COMFORTABLE, Appearance.density)
        assertEquals(15, Appearance.fontSize)
        assertEquals(AppCorners.STYLE, Appearance.corners)
        assertEquals(AppFont.STYLE, Appearance.font)
        assertEquals(AppMotion.SUBTLE, Appearance.motion)
        assertEquals(AppLayout.DEFAULT, Appearance.layout)
        assertEquals("Modern", Appearance.summary())
    }

    @Test fun layoutTightensSpacingAndShowsInTheSummary() {
        assertEquals(AppLayout.DEFAULT, AppLayout.fromName(null))
        assertEquals(AppLayout.COMPACT, AppLayout.fromName("COMPACT"))
        assertEquals(1f, Appearance.spacingScale())
        Appearance.layout = AppLayout.COMPACT
        assertEquals(0.78f, Appearance.spacingScale())
        assertEquals("Modern · Compact layout", Appearance.summary())
        Appearance.layout = AppLayout.DEFAULT
    }

    @Test fun modernThemesResolveWithFallbacks() {
        assertEquals(9, AppTheme.values().size)
        AppTheme.values().forEach { theme ->
            assertEquals(theme, AppTheme.fromName(theme.name))
        }
        assertEquals(AppTheme.CLASSIC, AppTheme.fromName(null))
        assertEquals(AppTheme.CLASSIC, AppTheme.fromName("unknown"))
        assertEquals(AppTheme.DARK, AppTheme.fromName("DARK"))
        assertFalse(AppTheme.LIGHT.dark)
        assertTrue(AppTheme.values().filter { it != AppTheme.LIGHT }.all { it.dark })
        // System follows the phone.
        Appearance.theme = AppTheme.SYSTEM
        Appearance.systemDark = true
        assertEquals(AppTheme.DARK, Appearance.modernColors().let { it as AppTheme })
        Appearance.systemDark = false
        assertEquals(AppTheme.LIGHT, Appearance.modernColors().let { it as AppTheme })
        // Expressive falls back to System's colours without wallpaper data.
        val was = Appearance.theme
        Appearance.expressiveDark = null
        Appearance.expressiveLight = null
        Appearance.theme = AppTheme.EXPRESSIVE
        Appearance.systemDark = true
        assertEquals(AppTheme.DARK, Appearance.modernColors().let { it as AppTheme })
        Appearance.systemDark = false
        assertEquals(AppTheme.LIGHT, Appearance.modernColors().let { it as AppTheme })
        Appearance.theme = was
        Appearance.systemDark = true
        // Modern shows the theme name unless it is Classic.
        Appearance.theme = AppTheme.DARK
        assertEquals("Modern · Dark", Appearance.summary())
        Appearance.theme = AppTheme.CLASSIC
        assertEquals("Modern", Appearance.summary())
    }

    @Test fun everyStyleResolvesAndOnlyDaylightIsLight() {
        assertEquals(AppStyle.values().size, 6)
        AppStyle.values().forEach { style ->
            assertEquals(style, AppStyle.fromName(style.name))
            assertEquals(style.dark, style != AppStyle.DAYLIGHT)
            assertTrue(style.card >= 0)
            assertTrue(style.small >= 0)
        }
        assertTrue(AppStyle.TERMINAL.mono)
        assertFalse(AppStyle.values().filter { it != AppStyle.TERMINAL }.any { it.mono })
        assertEquals(AppStyle.TERMINAL, AppStyle.fromName("unknown"))
        assertEquals(AppStyle.TERMINAL, AppStyle.fromName(null))
    }

    @Test fun spacingShrinksInOrder() {
        val scales = AppDensity.values().map { it.scale }
        assertEquals(scales, scales.sortedDescending())
        assertEquals(1f, AppDensity.COMFORTABLE.scale)
        assertEquals(AppDensity.COMFORTABLE, AppDensity.fromName(null))
        assertEquals(AppDensity.COMFORTABLE, AppDensity.fromName("unknown"))
    }

    @Test fun styleCornersMatchTheWebTokens() {
        assertEquals(0, AppStyle.TERMINAL.card)
        assertEquals(0, AppStyle.TERMINAL.small)
        assertEquals(4, AppStyle.QUIET.card)
        assertEquals(4, AppStyle.QUIET.small)
        assertEquals(0, AppStyle.PRECISION.card)
        assertEquals(0, AppStyle.PRECISION.small)
        assertEquals(2, AppStyle.WARM.card)
        assertEquals(2, AppStyle.WARM.small)
        assertEquals(2, AppStyle.DAYLIGHT.card)
        assertEquals(2, AppStyle.DAYLIGHT.small)
    }

    @Test fun cornersFontAndMotionResolveWithFallbacks() {
        assertEquals(AppCorners.STYLE, AppCorners.fromName(null))
        assertEquals(AppCorners.STYLE, AppCorners.fromName("unknown"))
        assertEquals(AppCorners.ROUND, AppCorners.fromName("ROUND"))
        assertEquals(AppFont.STYLE, AppFont.fromName(null))
        assertEquals(AppFont.MONO, AppFont.fromName("MONO"))
        assertEquals(AppMotion.SUBTLE, AppMotion.fromName(null))
        assertEquals(AppMotion.STILL, AppMotion.fromName("STILL"))
    }

    @Test fun textSizesMatchTheWebChoices() {
        assertEquals(listOf(13, 14, 15, 16), AppText.options)
        assertEquals(1f, AppText.scale(15))
        assertTrue(AppText.scale(13) < AppText.scale(14))
        assertTrue(AppText.scale(14) < AppText.scale(15))
        assertTrue(AppText.scale(15) < AppText.scale(16))
        assertEquals(15, AppText.valid(99))
        assertEquals(13, AppText.valid(13))
    }
}
