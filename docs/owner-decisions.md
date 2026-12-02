# Choices waiting on you

From the technical audit of versions 0.15.0 and 0.16.0 (bring-forward move, phone themes, motion, dashboard tap-hold, session swipe). For each: what it is, the options, and what your team suggests. Reply with your picks and the team will build them.

## 1. Deleting sessions on the phone asks nothing first

On the web, deleting sessions always asks first (a confirm box). On the phone, both the multi-select Delete button and the swipe-to-delete row button delete straight away. The server still keeps it safe (one step, soft delete), so nothing is lost forever, but a slip deletes without a warning.

- Suggested: add a confirm step on the phone to match the web.
- Or: keep it as it is for speed.
Your answer:

## 2. Bring-forward move: keep the current shape

Moving unfinished days forward today works like this, and the audit suggests keeping it exactly as it is:
- Only lines before the chosen day are cleared; a line on a later day stays.
- The moved line starts unticked, however the earlier line was.
- An empty list quietly does nothing; repeats count once.

- Suggested: keep it, documented as it is (done in the spec).
- Or: also clear later days, carry the tick, or refuse an empty list.
Your answer:

## 3. Copy path: screens offer Move only

The server and the code still know how to copy (keep the earlier lines), but both the web and the phone only offer Move. The team trimmed the word "copy" out of the descriptions.

- Suggested: stay Move-only.
- Or: bring back a Copy button next to Move.
Your answer:
