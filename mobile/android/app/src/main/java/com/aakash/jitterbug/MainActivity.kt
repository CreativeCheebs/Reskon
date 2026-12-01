package com.aakash.jitterbug

import androidx.compose.ui.semantics.Role
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.layout.heightIn
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Snackbar
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

/** Where the app is: a screen name plus its arguments, e.g. Route("task", mapOf("id" to "42")). */
data class Route(val name: String, val args: Map<String, String> = emptyMap()) {
    fun long(k: String) = args[k]?.toLongOrNull()
}

private val TAB_ICONS = mapOf("today" to Icons.today, "board" to Icons.board, "sessions" to Icons.sessions, "inbox" to Icons.inbox, "more" to Icons.more)

/** App-wide state: the back stack, the lookups, and a counter screens reload on. */
object App {
    /** The screen the app starts on. Today replaces it once the settings are loaded, if the Day screen is on. */
    private val first = Route("board")
    val stack = mutableStateListOf(first)
    var boot by mutableStateOf<Boot?>(null)
    var inboxCount by mutableIntStateOf(0)
    /** Bumped after every write, so open screens load again. */
    var version by mutableIntStateOf(0)
    var toast by mutableStateOf<String?>(null)
    /** The tab a screen belongs to, for the nav bar. */
    var tab by mutableStateOf("board")

    val route get() = stack.last()

    fun go(r: Route) {
        if (ALL_TABS.any { it.first == r.name }) {
            tab = r.name
            stack.clear()
        }
        stack.add(r)
    }

    fun go(name: String, vararg args: Pair<String, Any>) = go(Route(name, args.associate { it.first to it.second.toString() }))

    fun back(): Boolean {
        if (stack.size <= 1) return false
        stack.removeAt(stack.lastIndex)
        return true
    }

    private var bootSeq = 0

    suspend fun reloadBoot() {
        // Several things can ask at once (a sync, a save); the answer to the newest question wins even if an older one is slower.
        val mine = ++bootSeq
        val b = Boot(Api.obj("/bootstrap"))
        if (mine == bootSeq) boot = b
    }

    /** Opens the home screen: Today when the Day screen is on, else Board. */
    fun home() = go(Route(startRoute(boot?.let { showsDay(it.settings) } == true)))

    /** At start-up: if nothing has been opened yet (no link, no tap), go to Today when the Day screen is on. */
    fun openStartScreen() {
        if (stack.size == 1 && stack[0] === first && boot?.let { showsDay(it.settings) } == true) go(Route("today"))
    }

    suspend fun reloadInbox() {
        inboxCount = runCatching { Api.arr("/inbox").length() }.getOrDefault(inboxCount)
    }

    /** After a write: reload what every screen shows. */
    fun changed() {
        version++
        Sync.pokedAt = System.currentTimeMillis()
    }

    fun say(msg: String) {
        toast = msg
    }
}

/** Runs a write and reports a failure as a toast; returns null on failure. */
suspend fun <T> attempt(what: String, f: suspend () -> T): T? = try {
    f()
} catch (e: kotlinx.coroutines.CancellationException) {
    throw e
} catch (e: Exception) {
    Log.w("JB", "$what failed", e)
    App.say("$what: ${e.message}")
    null
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        // Only when the app is really started by the link: turning the phone or changing the theme
        // recreates the activity with the same intent, and must not push the screen again.
        if (savedInstanceState == null) handle(intent)
        Appearance.load(this)
        Appearance.loadExpressive(this)
        setContent { JbTheme { Root(this) } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    // jitterbug://task?id=3 opens a screen directly (used by the tests over adb).
    private fun handle(i: Intent?) {
        val uri: Uri = i?.data ?: return
        val name = uri.host ?: return
        val args = uri.queryParameterNames.associateWith { uri.getQueryParameter(it) ?: "" }
        App.go(Route(name, args))
    }
}

@Composable
private fun Root(activity: MainActivity) {
    var ready by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) {
        try {
            val ms = Core.start(activity.applicationContext)
            App.reloadBoot()
            App.openStartScreen()
            // The server works out "today" in your time zone; tell it this phone's.
            val zone = java.util.TimeZone.getDefault().id
            if (App.boot?.settings?.optString("time_zone") != zone) runCatching { Api.put("/settings/time_zone", zone); App.reloadBoot() }
            App.reloadInbox()
            Log.i("JBPERF", "core ready in $ms ms")
            ready = true
        } catch (e: Exception) {
            error = e.message
        }
    }
    LaunchedEffect(App.version) { if (ready) App.reloadInbox() }
    // Sync with the server, if there is one: on opening, a few seconds after
    // a change here, and every five minutes. Never blocks a screen. The first
    // download after connecting is FirstSyncScreen's, not this loop's.
    LaunchedEffect(ready) {
        if (!ready) return@LaunchedEffect
        var last = 0L
        var lastPoke = 0L
        var day = today()
        while (true) {
            val now = System.currentTimeMillis()
            // A new day wakes snoozed tasks (the server works it out from the date), so show it.
            if (today() != day) { day = today(); App.version++ }
            val poked = Sync.pokedAt > lastPoke && now - Sync.pokedAt > 4000
            val st = Sync.state(activity)
            if (st.server != null && st.firstDone && (last == 0L || poked || now - last > 5 * 60_000)) {
                lastPoke = Sync.pokedAt
                last = now
                Sync.syncNow(activity.applicationContext)
                if (App.version > 0) runCatching { App.reloadBoot() }
            }
            delay(1000)
        }
    }
    BackHandler(enabled = App.stack.size > 1) { App.back() }

    Box(Modifier.fillMaxSize().background(Palette.bg).imePadding()) {
        val boot = App.boot
        when {
            error != null -> Empty("Could not open the data: $error")
            !ready || boot == null -> Empty("Opening Reskon…")
            (Sync.live ?: Sync.state(activity)).let { it.server != null && !it.firstDone } -> FirstSyncScreen()
            boot.areas.isEmpty() -> FirstRunScreen()
            // Screens fade (or glide, under Lively) instead of cutting; Still cuts.
            else -> AnimatedContent(
                targetState = App.route,
                transitionSpec = {
                    when (Appearance.motion) {
                        AppMotion.STILL -> EnterTransition.None togetherWith ExitTransition.None
                        AppMotion.LIVELY -> (fadeIn(spring(stiffness = Spring.StiffnessMediumLow)) +
                            slideInHorizontally(spring(stiffness = Spring.StiffnessMediumLow)) { it / 8 }) togetherWith
                            (fadeOut(spring(stiffness = Spring.StiffnessMediumLow)) +
                                slideOutHorizontally(spring(stiffness = Spring.StiffnessMediumLow)) { -it / 8 })
                        else -> fadeIn(tween(150)) togetherWith fadeOut(tween(150))
                    }
                },
                label = "screen",
            ) { Screen(it) }
        }
        App.toast?.let { msg ->
            LaunchedEffect(msg) { delay(3500); App.toast = null }
            Snackbar(
                Modifier.align(Alignment.BottomCenter).windowInsetsPadding(WindowInsets.navigationBars).padding(start = 16.dp, end = 16.dp, bottom = 96.dp)
                    .semantics { liveRegion = androidx.compose.ui.semantics.LiveRegionMode.Polite },
                containerColor = Palette.raised, contentColor = Palette.fg,
            ) { T(msg, Palette.fg, 14.sp) }
        }
    }
}

@Composable
private fun Screen(r: Route) {
    // If the Day screen is switched off (here, on the web, or by a sync) while it is open, leave it.
    val dayOn = App.boot?.let { showsDay(it.settings) } == true
    var wasOn by remember { mutableStateOf(dayOn) }
    LaunchedEffect(dayOn) {
        if (wasOn && !dayOn && r.name == "today") App.home()
        wasOn = dayOn
    }
    val withNav = r.name in setOf("today", "board", "sessions", "inbox", "more", "states", "dashboards", "cycle")
    Column(Modifier.fillMaxSize()) {
        Box(Modifier.weight(1f)) {
            when (r.name) {
                "today" -> TodayScreen(r)
                "board" -> BoardScreen(r)
                "sessions" -> SessionsScreen()
                "inbox" -> InboxScreen()
                "more" -> MoreScreen()
                "log" -> LogScreen(r)
                "capture" -> CaptureScreen(r)
                "task" -> TaskScreen(r)
                "newtask" -> NewTaskScreen(r)
                "search" -> SearchScreen()
                "states" -> StatesScreen()
                "state" -> StateFormScreen(r)
                "dashboards" -> DashboardsScreen()
                "cycle" -> CycleTimeScreen(r)
                "settings" -> SettingsScreen()
                "appearance" -> AppearanceScreen()
                "lookup" -> LookupScreen(r)
                "llm" -> CaptureSettingsScreen()
                "sync" -> SyncScreen()
                "data" -> DataScreen()
                "taskdates" -> TaskDatesScreen()
                "names" -> NamesScreen()
                "snoozeset" -> SnoozeSettingsScreen()
                "plannerset" -> PlannerSettingsScreen()
                "complete" -> CompletenessScreen()
                "cardactions" -> CardActionsScreen()
                "fields" -> CustomFieldsScreen()
                "reflection" -> ReflectionScreen()
                "duplicates" -> DuplicateSearchScreen()
                else -> { App.back(); Empty("No screen called ${r.name}") }
            }
        }
        if (withNav) NavBar()
    }
}

@Composable
fun NavBar() {
    Column(Modifier.fillMaxWidth().background(Palette.panel)) {
        Line()
        Row(
            Modifier.fillMaxWidth().windowInsetsPadding(WindowInsets.navigationBars).heightIn(min = 80.dp).padding(top = 8.dp, bottom = 12.dp),
        ) {
            visibleTabs(App.boot?.let { showsDay(it.settings) } == true).forEach { (key, name) ->
                val on = App.tab == key
                Column(
                    Modifier.weight(1f).selectable(selected = on, role = Role.Tab, onClick = { App.go(Route(key)) }),
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Box(
                        Modifier.width(56.dp).height(32.dp).clip(RoundedCornerShape(16.dp)).background(if (on) Palette.selected else Palette.panel),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(TAB_ICONS.getValue(key), if (on) Palette.accent else Palette.muted)
                        if (key == "inbox" && App.inboxCount > 0) {
                            Box(
                                Modifier.align(Alignment.TopEnd).padding(end = 8.dp).size(18.dp).clip(RoundedCornerShape(9.dp)).background(Palette.accent),
                                contentAlignment = Alignment.Center,
                            ) { T(App.inboxCount.toString(), Palette.onAccent, 11.sp, FontWeight.Bold) }
                        }
                    }
                    T(name, if (on) Palette.fg else Palette.muted, 12.sp, if (on) FontWeight.SemiBold else FontWeight.Medium)
                }
            }
        }
    }
}
