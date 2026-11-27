package com.aakash.jitterbug

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * The look of the app on this phone. Classic is what the app always
 * looked like; Compact offers the same five styles, spacing and text
 * sizes as the web app. The choice stays on this phone.
 */
@Composable
fun AppearanceScreen() {
    val ctx = LocalContext.current
    fun save() = Appearance.save(ctx)
    Column(Modifier.fillMaxSize()) {
        TopBar("Appearance", onBack = { App.back() })
        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState())
                .padding(start = 16.dp, end = 16.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            SectionTitle("Interface")
            Card(pad = 16.dp) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Box(Modifier.weight(1f)) {
                        Pill("Modern", !Appearance.compact, action = true,
                            description = "Use the original look") {
                            Appearance.compact = false; save()
                        }
                    }
                    Box(Modifier.weight(1f)) {
                        Pill("Studio", Appearance.compact, action = true,
                            description = "Use the new styles") {
                            Appearance.compact = true; save()
                        }
                    }
                }
            }
            SectionTitle("Layout")
            Card(pad = 16.dp) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    AppLayout.values().forEach { layout ->
                        Box(Modifier.weight(1f)) {
                            Pill(layout.label, layout == Appearance.layout, action = true,
                                description = "Use the ${layout.label} layout") {
                                Appearance.layout = layout; save()
                            }
                        }
                    }
                }
            }
            if (Appearance.compact) {
                SectionTitle("Style")
                Card {
                    AppStyle.values().forEachIndexed { i, style ->
                        if (i > 0) Line()
                        StyleRow(style, style == Appearance.style) {
                            Appearance.style = style; save()
                        }
                    }
                }
                SectionTitle("Spacing")
                Card(pad = 16.dp) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        AppDensity.values().forEach { density ->
                            Box(Modifier.weight(1f)) {
                                Pill(density.label, density == Appearance.density, action = true,
                                    description = "Use ${density.label} spacing") {
                                    Appearance.density = density; save()
                                }
                            }
                        }
                    }
                }
                SectionTitle("Text size")
                Card(pad = 16.dp) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        AppText.options.forEach { size ->
                            Box(Modifier.weight(1f)) {
                                Pill("$size", size == Appearance.fontSize, action = true,
                                    description = "Use text size $size") {
                                    Appearance.fontSize = size; save()
                                }
                            }
                        }
                    }
                }
                SectionTitle("Motion")
                Card(pad = 16.dp) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        AppMotion.values().forEach { motion ->
                            Box(Modifier.weight(1f)) {
                                Pill(motion.label, motion == Appearance.motion, action = true,
                                    description = "Use ${motion.label} motion") {
                                    Appearance.motion = motion; save()
                                }
                            }
                        }
                    }
                }
                SectionTitle("Corners")
                Card(pad = 16.dp) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            AppCorners.values().take(3).forEach { corners ->
                                Box(Modifier.weight(1f)) {
                                    CornerPill(corners) { Appearance.corners = corners; save() }
                                }
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            AppCorners.values().drop(3).forEach { corners ->
                                Box(Modifier.weight(1f)) {
                                    CornerPill(corners) { Appearance.corners = corners; save() }
                                }
                            }
                        }
                    }
                }
                SectionTitle("Text")
                Card(pad = 16.dp) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        AppFont.values().forEach { font ->
                            Box(Modifier.weight(1f)) {
                                Pill(font.label, font == Appearance.font, action = true,
                                    description = "Use ${font.label} text") {
                                    Appearance.font = font; save()
                                }
                            }
                        }
                    }
                }
                T(
                    "Applies on this phone only. Compact spacing shrinks buttons and rows a little; Dense is the smallest.",
                    Palette.muted, 13.sp,
                )
            } else {
                T(
                    "Modern is the look the app always had. Studio offers the same five styles, spacing and text sizes as the web app.",
                    Palette.muted, 13.sp,
                )
            }
        }
    }
}

/** One corners choice as a button. */
@Composable
private fun CornerPill(corners: AppCorners, onClick: () -> Unit) {
    Pill(corners.label, corners == Appearance.corners, action = true,
        description = "Use ${corners.label} corners", onClick = onClick)
}

/** One style: colour dots, name, description and a tick when chosen. */
@Composable
private fun StyleRow(style: AppStyle, on: Boolean, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(role = Role.Button, onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(-6.dp)) {
            listOf(style.panel, style.accent, style.muted).forEach { c ->
                Box(
                    Modifier.size(22.dp).clip(RoundedCornerShape(11.dp))
                        .background(Color(c))
                        .border(1.dp, Color(style.border), RoundedCornerShape(11.dp)),
                )
            }
        }
        Column(Modifier.weight(1f)) {
            T(style.label, Palette.fg, 15.sp, FontWeight.Medium)
            T(style.description, Palette.muted, 13.sp)
        }
        if (on) Icon(Icons.check, Palette.accent)
    }
}
