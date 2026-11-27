# Amazing Marvin: how automatic calendar sync works
URL: https://help.amazingmarvin.com/en/articles/4322125-how-does-automatic-calendar-sync-work ; https://intercom.help/amazing-marvin/en/articles/3185138-google-calendar-sync-troubleshooting
Fetched: 2026-11-27 | Type: vendor docs
Summary: Marvin does two-way sync with a deliberate asymmetry: local edits push instantly, remote changes pull on a 30-minute timer or a manual button. Needs a troubleshooting tab, which shows the maintenance cost.

Key quotes:
- "events you create/update/delete in Marvin will be immediately synced to your 'remote' calendar."
- "changes that you make in your remote calendar are only taken over when you press the 'Calendar Sync' button."
- "Every 30 minutes Marvin checks for updates from your remote calendar."
- "Automatic calendar sync only happens on one of your devices."
- "Automatic sync doesn't run in the mobile app."
- "By default, Marvin doesn't import transparent google events (those marked busy status 'free')."
- "If you see an error message like 'Not found', it may be caused by an event being deleted in google calendar but not in Marvin."

Steal / avoid for Reskon:
- Steal: skip "free"/transparent events by default (fewer phantom busy blocks).
- Avoid: two-way edge cases (deleted-on-one-side errors, time-zone re-import, one-device-only sync). Reskon: read-only pull plus a Sync now button is enough.
