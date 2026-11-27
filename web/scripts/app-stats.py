#!/usr/bin/env python3
"""Counts what Reskon is made of: lines of hand-written code, and the human
words and AI turns behind it. Run from anywhere:
    python web/scripts/app-stats.py
Code: Go, Kotlin, TypeScript, CSS and SQL under version control, except
build output, generated files, dependencies and design mockups. Tests are
reported separately (blank lines are not counted). Histories: the Claude
transcript zip in the repo root (when present), Codex rollouts and Muse
session logs in the home folder (when present), all filtered to sessions
whose work happened in this project. Codex resends its whole context with
the first message of a session, so a leading giant part is skipped and only
the real prompt is counted.
"""
import glob
import json
import os
import re
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HOME = os.path.expanduser("~")


def words(s):
    return len(re.findall(r"\S+", s or ""))


def tracked_files():
    out = subprocess.run(["git", "ls-files"], cwd=ROOT, capture_output=True, text=True)
    if out.returncode != 0:
        sys.exit("not a git checkout: " + out.stderr.strip()[:200])
    return [f for f in out.stdout.splitlines() if f.strip()]


CODE_EXTS = {".go", ".kt", ".ts", ".tsx", ".css", ".sql"}
GENERATED = [re.compile(r"^web/src/icons/generated/")]


def is_test(f):
    return f.endswith("_test.go") or ".test." in f or "/androidTest/" in f or "/test/" in f


def count_lines():
    by_lang, tests, total = {}, 0, 0
    for f in tracked_files():
        ext = os.path.splitext(f)[1]
        if ext not in CODE_EXTS or any(rx.search(f) for rx in GENERATED):
            continue
        with open(os.path.join(ROOT, f), encoding="utf-8", errors="replace") as fh:
            n = sum(1 for line in fh if line.strip())
        by_lang[ext[1:]] = by_lang.get(ext[1:], 0) + n
        total += n
        if is_test(f):
            tests += n
    return {"by_lang": by_lang, "tests": tests, "total": total, "app": total - tests}


def claude_zip_stats():
    """Claude Code transcripts: user messages appear once each."""
    hits = glob.glob(os.path.join(ROOT, "claude-history-*.zip"))
    turns, prompt_words, sessions = 0, 0, 0
    for zp in hits:
        with zipfile.ZipFile(zp) as z:
            names = [n for n in z.namelist() if n.endswith(".jsonl")]
            sessions += len(names)
            for n in names:
                with z.open(n) as fh:
                    for raw in fh:
                        try:
                            d = json.loads(raw)
                        except Exception:
                            continue
                        if d.get("type") != "user":
                            continue
                        msg = d.get("message") or {}
                        parts = msg.get("content") or []
                        texts = [p.get("text", "") for p in parts if isinstance(p, dict) and p.get("type") == "text"]
                        if texts:
                            turns += 1
                            prompt_words += words(" ".join(texts))
    return {"turns": turns, "prompt_words": prompt_words, "sessions": sessions}


def in_project_cwd(cwd):
    c = (cwd or "").replace("\\", "/").lower()
    return "jitterbug" in c or "millipedes" in c or "reskon" in c


def codex_stats():
    """Codex rollouts: user prompt is the last input_text part (the first
    message also carries the whole context up front, which is skipped)."""
    turns, prompt_words, sessions = 0, 0, 0
    paths = glob.glob(os.path.join(HOME, ".codex", "sessions", "**", "*.jsonl"), recursive=True)
    for p in paths:
        try:
            head = json.loads(open(p, encoding="utf-8", errors="replace").readline())
        except Exception:
            continue
        if not in_project_cwd((head.get("payload") or {}).get("cwd", "")):
            continue
        sessions += 1
        for line in open(p, encoding="utf-8", errors="replace"):
            try:
                d = json.loads(line)
            except Exception:
                continue
            if d.get("type") != "response_item":
                continue
            pay = d.get("payload") or {}
            if pay.get("type") != "message" or pay.get("role") != "user":
                continue
            parts = [c.get("text", "") for c in pay.get("content", []) if isinstance(c, dict) and c.get("type") == "input_text"]
            if len(parts) > 1 and len(parts[0]) > 2000:
                parts = parts[1:]
            if parts:
                turns += 1
                prompt_words += words(" ".join(parts))
    return {"turns": turns, "prompt_words": prompt_words, "sessions": sessions}


def muse_stats():
    """Muse session logs: a refill record on the main surface with a chat
    kind carries one user prompt in its model messages."""
    turns, prompt_words, sessions = 0, 0, set()

    def refill_user_texts(o, depth=0):
        if depth > 12:
            return
        if isinstance(o, dict):
            if ("refill_blocks" in o and isinstance(o.get("model_messages"), list)
                    and (o.get("surface") == "main")
                    and isinstance(o.get("semantic_kind"), dict)
                    and o["semantic_kind"].get("kind") == "chat"):
                for m in o["model_messages"]:
                    if isinstance(m, dict):
                        for part in m.get("content", []) or []:
                            if isinstance(part, dict) and part.get("kind") == "text" and part.get("text"):
                                yield part["text"]
                return
            rec = o.get("record_json")
            if isinstance(rec, str):
                try:
                    yield from refill_user_texts(json.loads(rec), depth + 1)
                except Exception:
                    pass
            for v in o.values():
                yield from refill_user_texts(v, depth + 1)
        elif isinstance(o, list):
            for v in o:
                yield from refill_user_texts(v, depth + 1)

    marker = re.compile(r"JitterBug|Millipedes|Reskon", re.IGNORECASE)
    paths = glob.glob(os.path.join(HOME, ".local", "share", "muse", "sessions", "**", "session.jsonl"), recursive=True)
    for p in paths:
        # Sub-agent logs hold the parent agent's instructions, not the owner's words.
        if "subagent" in p.replace("\\", "/"):
            continue
        try:
            blob = open(p, encoding="utf-8", errors="replace").read()
        except Exception:
            continue
        if not marker.search(blob):
            continue
        sessions.add(p)
        for line in blob.splitlines():
            try:
                found = list(refill_user_texts(json.loads(line)))
            except Exception:
                continue
            for t in found:
                if t.strip().startswith("<system-reminder"):
                    continue
                turns += 1
                prompt_words += words(t)
    return {"turns": turns, "prompt_words": prompt_words, "sessions": len(sessions)}


def main():
    lines = count_lines()
    claude = claude_zip_stats()
    codex = codex_stats()
    muse = muse_stats()
    ai_turns = claude["turns"] + codex["turns"] + muse["turns"]
    ai_words = claude["prompt_words"] + codex["prompt_words"] + muse["prompt_words"]
    print(json.dumps({"lines": lines, "claude": claude, "codex": codex, "muse": muse,
                       "ai_turns": ai_turns, "prompt_words": ai_words}, indent=2))


if __name__ == "__main__":
    main()
