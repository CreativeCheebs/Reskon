# Change log

What changed in each version of Reskon, newest first: one line per change, in plain words. Versions before 0.6.6 are in the git history (commits called "Version x.y.z: ...").

## 0.17.1 (2 Dec 2026)

- The phone's Day Planner groups items in a cleaner list, gives names and details more room, and places active timer controls below the item.

## 0.17.0 (2 Dec 2026, beta)

- On the phone's Day Planner each line is its own card with a gap between, larger text, today's and all-time figures on their own lines, and a small coloured bar for events and done lines.
- Settings has a Change history: who changed what and when (the web, an MCP assistant by its token's name, or a phone sync by its device), including refused attempts.
- A session dated after today is refused, with a message naming both dates (and saying so when your time zone has not been set yet); this covers logging, editing the date, bulk moves, timers and MCP.
- A session's end time now moves with its start time and date, so an edited session no longer ends on another day.
- Before each live update, the server's log is saved with the backup, so it is no longer lost when the container is replaced.

## 0.16.2 (2 Dec 2026)

- The Today widget fits more of the plan on screen, with compact totals and task controls.
- The Today widget leaves out buffs and debuffs and aligns the drag handle when it appears.
- Bring forward refreshes its list when the day plan changes, as it does on the phone.

## 0.16.1 (2 Dec 2026)

- Bring-forward move re-checks each task inside its own step, with more tests around refusals and skips.
- The About page lists the open choices from the audit: phone delete confirmation, move shape, Move-only.
- Small fixes from the audit: live wallpaper colours redraw properly, bar details work with screen readers, the epic search box is labelled, and the tag filter clears itself when its tag is deleted.

## 0.16.0 (2 Dec 2026)

- Modern on the phone has the web's colour themes, including wallpaper-following Expressive, with a live preview in Settings.
- The Compact layout on the phone is much tighter than Default.
- The phone moves everywhere following Still, Subtle or Lively; web charts move under Lively.
- Dashboard bars show their details on tap-and-hold; Dates gains Yesterday and Last 14 days.
- Session rows swipe like board rows on the phone; right-click opens a session on the web.

## 0.15.0 (2 Dec 2026)

- Bringing unfinished days forward now moves them with one Move button; the earlier days are cleared and logged hours stay in Sessions.
- The day's boxes always read Planned, Logged and Available, and the day note opens when you tap its text.
- The reschedule box offers Tomorrow, Day after and Next week as one-tap choices.
- Making a task on the phone asks for energy type, level, epic and priority too; the epic list has a search box instead of a wall of chips.

## 0.14.0 (1 Dec 2026)

- The dashboard has a Today widget: the whole day planner on a card, fully editable, always showing today.
- Dashboard widgets can be duplicated: a copy with the same content and settings is added below.
- Typing a new area or epic name while adding or editing a task offers to create it on the spot; a new area asks for its short code first.

## 0.13.1 (30 Nov 2026)

- Dashboard task cards are the same size in Studio as in Modern at the same density, so both fit the same number of cards.

## 0.13.0 (28 Nov 2026)

- Settings › Appearance is one panel for Modern and Studio: the same options in the same order, in four labelled sections with a line of help under each option; only the theme or style list differs.
- Density, Text size, Corners, Text and Motion now work in Modern too, not only in Studio.
- Every option marks its default with a dot and "Default: …", a changed option gets a Reset link, and "Reset to defaults" puts them all back (your theme stays).
- Picking a layout resets Density and Text size to that layout's own; switching between Modern and Studio starts on that look's own layout and sizes.
- Modern compact really uses the tighter card sizing now (it was only switched on for Studio), and the dashboard Kanban widget fits as many cards as Studio's.
- Cards: Flat now also works in Studio's Default layout.
- Widgets take their own accent colour and a boxed or flat style; Settings gains Widget style and Cards switches for all of them at once.
- Dashboard widgets lose some chrome: shorter headings, tighter padding, and the range bar has no box.
- The journal widget keeps each day's date, hours and points on one line, shows sessions as table rows, and opens the session pop-up when you click one.
- An app's table can be drawn as cards in two or three columns, with a choice of columns.
- The About page gains stat blocks, a Releases tab built from this change log, and a list of decisions waiting on the owner.
- Planner settings gain a "Day ends at" time (22:30 when not set), a stop point for the plan, never a goal.

## 0.12.0 (27 Nov 2026)

- Classic is now Modern and Compact is now Studio, each with a Default (roomy) and a Compact (tighter) layout; Studio's Compact layout keeps the joined task rows, its Default layout has separated cards, and people who already used Compact keep the tighter look.
- Settings search results are grouped under their menu headings instead of one flat list.
- The About page shows what the app is made of: lines of code, AI chats behind it and the owner's words, recounted with a script.
- The phone uses the same Modern and Studio names with a layout choice and matching style corners.

## 0.11.0 (27 Nov 2026)

- Dashboard widgets share one text size scale: one hero number size, one row size, one label size.
- A pie chart now scales to its widget and its legend scrolls inside itself, so the widget never grows a scrollbar.
- A widget's Refresh icon appears when you point at the widget (or focus it from the keyboard; always shown on touch screens) instead of always showing.

## 0.10.0 (27 Nov 2026)

- Compact settings gain Motion (Still, Subtle or Lively movement on hover and press), Corners (each style's own, or Square, Soft, Round, Classic) and Text (each style's own, monospace or sans-serif).
- One corner setting now owns every box in Compact and Classic, so square styles stay square everywhere; dots stay circles and count pills stay pills.
- People who ask their computer for less movement always get no movement, whatever Motion says.
- The phone matches: its style corners now equal the web's, and Compact gains the same Motion, Corners and Text choices (swipe and scroll animations follow Motion). A widget's Refresh icon now appears on hover or keyboard focus instead of always showing.
- Reskon-0.10.0.apk is published to the owner's F-Droid repo (replacing the earlier file of the same name).

## 0.9.4 (26 Nov 2026)

- Android Settings gains Appearance: Classic (the look the app always had, still the default) or Compact with the same five styles, spacing and text sizes as the web. The choice stays on the phone.

## 0.9.3 (26 Nov 2026)

- Added Phone sign-in in web settings: show a short-lived QR code to connect the Android app without typing a password.
- Android can scan the desktop code, show the server and account for confirmation, and connect using its own sign-in.
- QR codes work once, expire after two minutes, and stop working when cancelled or when the issuing sign-in is no longer valid.

## 0.9.2 (26 Nov 2026)

- Compact's Terminal style now uses square columns, joined task rows, plain counts and fewer boxes around labels.
- Task progress bars are thinner, and selected tags in task and session forms share one field outline.
- Compact cards keep warning colours on their left edge and use neutral separators; time in status uses a consistent clock symbol.

Later: reduce the space taken by Overdue, Stalled and similar labels; their placement stays the same in this release.

## 0.9.1 (26 Nov 2026)

- Added: a beta Compact appearance with five styles, three spacing choices and adjustable text size; Classic remains the default.

## 0.9.0 (25 Nov 2026)

- Added: connect AI apps to Reskon through its built-in MCP server.
- Added: create a separate access token for each app in Settings and revoke it when needed.
- Added: MCP tools for tasks, sessions, tags, areas, planning, timers, inbox, states, views and dashboards.
- Fixed: updated the Go build tools to include the latest HTTP server security fix.
- Changed: the live server now runs in Docker with its existing database and backup folders mounted from the server.
- Added: automatic container restarts, health checks, backups before updates and recovery to the previous image if an update fails.
- Added: a saved Docker update script and agent checklist for rebuilding and restarting after tested changes.

## 0.8.1 (23 Nov 2026)

- Changed: quick-capture session details put Area, Energy type and Level on one row, wrapping on narrow screens.
- Changed: quick-capture sessions keep the original line in Description and no longer have a separate Note box.

## 0.8.0 (23 Nov 2026)

- Added: web Quick capture settings have a Fireworks AI provider and searchable model picker.
- Added: choose the selected model's supported reasoning level, or let the provider choose.
- Changed: the phone's capture reads the provider and reasoning choices saved on your account.

## 0.7.7 (20 Nov 2026)

- Added: a session can have a title. The Sessions list shows it instead of the description, and Copy as Markdown uses it too.
- Added: a Description column in the Sessions list.
- Added: "Add tags…" in the bar for selected sessions adds tags to all of them at once.
- Fixed: the tick in the row checkboxes of the Sessions and task tables is now centred.
- Removed: the note "(day totals and Copy as Markdown include all sessions)" on the Sessions screen.

## 0.7.6 (20 Nov 2026)

- Fixed: on the phone, switching between Continue and Next round while one is being made can no longer make a second task.
- Fixed: on the phone, an emptied epic name uses the task's title, as on the web.

## 0.7.5 (20 Nov 2026)

- Changed: the phone's "What's next?" sheet now looks like the web box: a label column, drop-downs for the epic and Comes back, Skip at the top, the main button at the bottom right.
- Fixed: the web's Comes back list said "In tomorrow"; it now reads Tomorrow, 2 days, 1 week…

## 0.7.4 (20 Nov 2026)

- Changed: Continue and Next round in the "What's next?" box now look alike: the same label column, and the main button at the bottom right.

## 0.7.3 (20 Nov 2026)

- Fixed: the "What's next?" box lines up: labels in one column, "This one becomes #1" on its own line, and the Start button at the bottom right.

## 0.7.2 (20 Nov 2026)

- Changed: the "What's next?" box now sits at the top of the task panel, under the title, instead of in the middle of the details.

## 0.7.1 (20 Nov 2026)

- Changed: the "What's next?" box in the task panel is about half as tall: the title and its Create button share a line, the epic is one drop-down, and what to copy over is one row of buttons.
- Changed: Next round is one sentence of what it makes, then when it comes back beside the Start button.
- Changed: "Nothing" is now "Skip" in the web box.

## 0.7.0 (20 Nov 2026)

- New: Continue a task: when you finish a task, a "What's next?" box makes the next task that comes after it.
- New: Continue can put both tasks in an epic ("Make an epic for both" is chosen already when the task has none).
- New: the task panel shows a Chain: what a task comes after, and what comes next.
- New: Next round: do the same task again, numbered #2, #3… (or v2, v3 for versions), shown after the title.
- New: the next round can come back right away or snoozed (for example in 1 week).
- New: the task panel lists earlier rounds with their done date, hours and points.
- New: Continue and Start next round are also on the card's right-click menu, and a note after dragging a card into Done offers them.
- New: the phone app has all of this too.
- Fixed: syncing a task into an epic made in the same sync no longer loses the epic on the other device.

## 0.6.6 (20 Nov 2026)

- New: board cards can show priority and level as symbols only (Card settings → "Symbols only").
- Fixed: Sessions day totals, tags and subtypes no longer touch each other.
- Fixed: filter bars no longer start a wrapped line with a stray divider or indent.
- Fixed: quick capture shows one focus ring that fits the box, with room above the hint.
- Fixed: hidden-status lists (Cancelled, Backlog…) keep a readable Title column and scroll sideways when narrow.
