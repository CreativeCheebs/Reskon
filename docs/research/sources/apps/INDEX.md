# App research sources (fetched 2026-11-27)

Method and honesty notes
- Tools: WebSearch and WebFetch only. Both return summarised text, so quotes are close to verbatim but not guaranteed exact. Most files are "via search summary".
- Blocked or failed: Reddit was never attempted (so no Reddit complaints, only blogs/store snippets). Failed fetches: ticktick help (404), usemotion help (301 to a generic page), amazingmarvin docs (DNS), linear /docs/project-updates (404; initiative page worked), a ticktick blog p=88 gave 410 once then worked via another post. The Todoist calendar-feed page fetched the wrong article, so Todoist calendar sync is NOT covered. ClickUp calendar and Monday Goals were not fetched directly.
- ADHD claims are mostly vendor or competitor blogs; no peer-reviewed evidence on abandonment or notification fatigue was found.

Files
01 sunsama-calendar-help - two-way sync + private built-in calendar (vendor)
02 sunsama-2way-roadmap-complaints - cross-calendar busy blocking request (users)
03 ticktick-calendar-subscribe - iCal feed both ways, Pro, one calendar (vendor)
04 amazing-marvin-calendar-sync - instant push, 30-min pull, sync pain (vendor)
05 motion-reviews - auto-schedule reshuffling complaints (reviews)
06 akiflow-icloud-sync - lock-to-publish two-way (vendor)
07 linear-project-updates - On track / At risk / Off track + nudges (vendor)
08 jira-burndown-burnup - scope vs done lines (vendor)
09 clickup-goals - auto rollup from linked tasks (vendor)
10 monday-battery-overview-widget - one done/left bar (vendor)
11 shortcut-objectives - tactical vs key-result objectives (vendor)
12 time-trackers-reports-toggl-clockify-rescuetime - hours by project/tag (comparison)
13 notion-life-os-templates - thin, no complaints found (reviews)
14 llama-life - projected finish time (listing + reviews)
15 tiimo-structured-simple-widgets - timeline + widget complaints (store reviews)
16 things-today - Today / This Evening (vendor)
17 widgets-ticktick-todoist - Today widget + quick add (review/vendor)
18 due-app-nagging - capped repeat alerts (review)
19 adhd-notification-fatigue - alert tuning-out, digests (blogs)
20 marvin-adhd-reviews - configuration overload (reviews)
21 adhd-app-abandonment - novelty, friction, shame (blogs)
22 routinery - step-by-step timers (reviews)
23 todoist-karma-overdue - Karma, streaks, overdue shame (vendor + opinion)

Answers to the six questions in one line each
1. Calendar: the market splits into iCal URL subscribe (TickTick), full two-way (Sunsama, Marvin, Akiflow, Motion). Complaints: slow refresh, one calendar only, deleted-on-one-side errors, plan reshuffling, cross-calendar busy blocking. Read-only import that subtracts from Available is the cheap win.
2. Long-term progress: Linear = human health label + auto change summary; Jira = burnup with a scope line; ClickUp/Shortcut = rollup from linked tasks (+ manual targets). Days left is a target date plus counts, not a forecast.
3. Life-area dashboards: nobody does it well out of the box; time trackers group by project/tag, Notion templates are hand-maintained.
4. Glanceable home: timeline + widget (Structured, Tiimo), Today list (Things), projected finish (Llama Life).
5. Reminders: capped nagging (Due), one digest, visible cues beat pings.
6. Abandonment: novelty fade, setup friction, shame from missed days and overdue piles.

Top 10 patterns
1. Read-only calendar feed that reduces free time beats two-way sync (less breakage, no delete risk).
2. Show "last refreshed" on any feed; slow refresh looks like a bug (03, 04).
3. Planning stays private; publishing out is an explicit step (06).
4. Suggest, never silently move or reschedule (05).
5. Projected clock finish time and minutes over (14).
6. One glance surface: timeline or Today list plus a widget with quick add; never let planned lines vanish (15, 16, 17).
7. Progress as facts: done vs total with a scope line, target date, what changed since last time (07, 08, 10).
8. Rollup from linked tasks, and state the nesting rule (09, 11).
9. Per-area tile: hours this week, open count, one done/left bar; computed, not hand-built (10, 12, 13).
10. Reminders: opt-in, capped repeats, one morning digest; no overdue-count notification, no streaks, no Karma, no red health grade (18, 19, 21, 23).
