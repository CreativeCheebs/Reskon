# Sunsama calendar integration (help docs)
URL: https://help.sunsama.com/docs/calendar-integration (also https://sunsama.com/integrations/outlook-calendar)
Fetched: 2026-11-27 | Type: vendor docs
Summary: Sunsama connects Google, Outlook, Apple and CalDAV calendars, edits are written back to the source calendar, and it also has a private built-in calendar. The built-in one is deliberately limited.
Note: quotes were returned by the fetch tool's summarizer, treat as close-to-verbatim.

Key quotes:
- "Integrate your Google, Outlook, Apple (iCloud), and CalDAV calendars with Sunsama"
- "This means if you delete a calendar event in Sunsama, you are deleting it in Google/Outlook/Apple calendar."
- The built-in calendar "is not intended to be used as a full calendar replacement." (cannot be shared, invite people, or recur)
- "Subscribed calendars won't be visible as they belong to devices and not an iCloud account."
- Non-blocking calendars affect only Sunsama's scheduling, not busy/free status in the original calendar.
- Outlook page: "bidirectionally synced with your Outlook Calendar."

Steal / avoid for Reskon:
- Steal: per-calendar toggle "blocks my time / does not block my time" (Available free-time can ignore a calendar).
- Steal: a built-in private calendar that explicitly does not try to replace a real one.
- Avoid: two-way write-back (a delete in the app deletes the real event; recurrence/time zone/conflict risk).
