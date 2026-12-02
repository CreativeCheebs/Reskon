package com.aakash.jitterbug

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import org.json.JSONObject

/**
 * Pick one epic through a search box instead of a wall of chips. Shows at most
 * a few matches; keep typing to narrow a long list.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun EpicSearchPicker(selected: Long?, onPick: (Long?) -> Unit) {
    var query by remember { mutableStateOf("") }
    var epics by remember { mutableStateOf(EpicNames.all()) }
    LaunchedEffect(Unit) { runCatching { EpicNames.load(); epics = EpicNames.all() } }
    if (epics.isEmpty()) return
    val q = query.trim()
    val matches = epics.entries.filter { q.isBlank() || it.value.contains(q, true) }
    val shown = matches.take(8)
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        OutlinedTextField(
            query, { query = it }, singleLine = true, modifier = Modifier.fillMaxWidth(),
            leadingIcon = { Icon(Icons.search, Palette.muted, 20) },
            label = { T(Terms.capEpic, Palette.muted) },
            placeholder = { T("Search ${Terms.epics}", Palette.subtle) },
        )
        if (shown.isEmpty()) {
            T("No ${Terms.epics} match.", Palette.subtle, 13.sp)
        } else {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                shown.forEach { (id, name) -> Pill(name, selected == id, height = 32, dense = true) { onPick(if (selected == id) null else id) } }
            }
            if (matches.size > shown.size) T("+${matches.size - shown.size} more — keep typing to narrow.", Palette.subtle, 12.sp)
        }
    }
}

/**
 * "Create new task" from a task picker (the planner, the session form, quick capture): a title, an
 * area, energy type, level, epic and priority, like the board's new-task screen. The task is made in
 * the first to-do status, as any new task is, and handed back as the server returns it so the caller
 * can pick it.
 */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun NewTaskSheet(initialTitle: String, areaId: Long?, onCreated: (JSONObject) -> Unit, onDismiss: () -> Unit) {
    val boot = App.boot ?: return
    var title by remember { mutableStateOf(initialTitle) }
    var area by remember { mutableStateOf(areaId ?: boot.areas.firstOrNull()?.id) }
    var type by remember { mutableStateOf<Long?>(null) }
    var difficulty by remember { mutableStateOf<Int?>(null) }
    var epicId by remember { mutableStateOf<Long?>(null) }
    var priority by remember { mutableStateOf<Long?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val ready = title.isNotBlank() && area != null && !busy

    // An error is shown in the sheet itself: the toast is drawn under a sheet's own window and would not be seen.
    var error by remember { mutableStateOf<String?>(null) }

    fun create() {
        // `busy` is read live (not the `ready` of this composition), so a second tap in the same frame does nothing.
        if (busy || title.isBlank() || area == null) return
        busy = true
        error = null
        scope.launch {
            try {
                val t = Api.post("/tasks", jsonOf("title" to title.trim(), "area_id" to area, "today" to today()).apply {
                    type?.let { put("energy_type_id", it) }
                    difficulty?.let { put("difficulty", it) }
                    epicId?.let { put("epic_id", it) }
                    priority?.let { put("priority_id", it) }
                })
                App.changed()
                onCreated(t)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                error = "Not created: ${e.message}"
            } finally {
                busy = false
            }
        }
    }

    // Closing while the request is going would drop its result (the task would exist but not be picked).
    ModalBottomSheet(onDismissRequest = { if (!busy) onDismiss() }, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), containerColor = Palette.raised) {
        Column(Modifier.padding(bottom = 16.dp)) {
            Column(
                Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).padding(start = 20.dp, end = 20.dp, bottom = 8.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                T("New ${Terms.task}", Palette.fg, 18.sp, FontWeight.SemiBold)
                TextBox("Title", title, "What needs doing?", onDone = { create() }) { title = it }
                SectionTitle("Area")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    boot.areas.forEach { a -> Pill(a.name, area == a.id) { area = a.id } }
                }
                SectionTitle("Energy type")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    boot.energyTypes.forEach { t -> Pill(t.name, type == t.id, t.color) { type = if (type == t.id) null else t.id } }
                }
                SectionTitle("Level")
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    (1..5).forEach { n -> Pill(n.toString(), difficulty == n, Palette.intensity[n - 1]) { difficulty = if (difficulty == n) null else n } }
                }
                EpicSearchPicker(epicId) { epicId = it }
                SectionTitle("Priority")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    boot.priorities.forEach { p -> Pill(p.name, priority == p.id, p.color) { priority = if (priority == p.id) null else p.id } }
                }
                error?.let { T(it, Palette.red, 13.sp) }
            }
            BottomAction(if (busy) "Creating…" else "Create ${Terms.task}", enabled = ready) { create() }
        }
    }
}
