package com.aakash.jitterbug

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.LocalDate

/**
 * Bring forward: on request only, never by itself. Lists unfinished tasks
 * planned on earlier days; one action moves them all onto this day (the
 * earlier days lose those lines) or copies them all (the earlier days keep
 * their lines). Sessions stay wherever they are either way.
 * The list is read when the area is opened and again after any change to
 * the plan ([items] changing), so tasks just moved leave it.
 */
@Composable
fun BringForward(day: String, items: List<JSONObject>, onDone: () -> Unit) {
    var open by remember(day) { mutableStateOf(false) }
    var candidates by remember(day) { mutableStateOf<List<JSONObject>?>(null) }
    val scope = rememberCoroutineScope()
    val key = items.map { it.getLong("id") }
    var failed by remember(day) { mutableStateOf<String?>(null) }
    var retry by remember(day) { mutableStateOf(0) }
    LaunchedEffect(day, open, key, App.version, retry) {
        if (open) runCatching { Planner.candidates(day) }.onSuccess { candidates = it; failed = null }.onFailure { failed = it.message ?: "Could not load" }
    }
    fun send(move: Boolean, ids: List<Long>, done: String) {
        scope.launch {
            attempt("Not brought forward") {
                Planner.bringForward(day, ids, move)
                onDone()
                App.say(done)
            }
        }
    }
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(Modifier.fillMaxWidth().heightIn(min = 44.dp), verticalAlignment = Alignment.CenterVertically) {
            T("Bring forward", Palette.fg, 15.sp, FontWeight.SemiBold, Modifier.weight(1f))
            TextLink(if (open) "Close" else "From earlier days") { open = !open }
        }
        if (open) Card {
            val list = candidates
            when {
                failed != null && list == null -> Column { Empty("Could not load: $failed"); TextLink("Retry") { failed = null; retry++ } }
                list == null -> Empty("Looking…")
                list.isEmpty() -> Empty("Nothing unfinished on earlier days.")
                else -> {
                    val ids = list.map { it.getLong("task_id") }
                    T("${list.size} unfinished from earlier days", Palette.subtle, 12.sp, modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp))
                    list.forEachIndexed { i, c ->
                        if (i > 0) Line()
                        Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp)) {
                            T(c.optString("title"), Palette.fg, 14.sp, FontWeight.Medium, oneLine = true)
                            T("${shortDate(c.optString("from_day"))} (${daysAgoText(c.optString("from_day"), LocalDate.now())}) · est ${minText(hoursToMin(c.num("estimate_h")))} · logged ${minText(hoursToMin(c.optDouble("logged_h")))}", Palette.muted, 12.sp)
                        }
                    }
                    Line()
                    Column(Modifier.fillMaxWidth().padding(8.dp)) {
                        BottomAction(label = "Move ${list.size} here") { send(true, ids, "Moved forward") }
                    }
                }
            }
        }
        if (open) T("Move clears the earlier days. Logged hours stay in Sessions.", Palette.subtle, 11.sp, modifier = Modifier.padding(horizontal = 10.dp))
    }
}
