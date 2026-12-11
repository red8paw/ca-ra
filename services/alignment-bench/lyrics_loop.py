"""Find the sung lyrics among a song's lyrics versions, in place of a person (song-library's lyrics step):

  1. clean     each version without its bracketed parts (backing vocals, LRC times); the same words only once
  2. score     each version aligned (flow.py, steps 3 to 5) and checked against what is heard (lyrics_check.py)
  3. others    when the singer's own versions are broken, other singers' versions of the song join
  4. Claude    from the best version, Claude edits the lyrics with words from the versions only, seeing each
               line's time, sureness and what was heard there, until it answers that they are what is sung.
               Skipped when the best version is already clean (verify ok, every line like what is heard): there
               Claude changed a word at most (on 44 songs), and 43 of 50 live songs start clean.

Claude can't hear: it reads what the speech model heard, so a line the separation moved to the backing vocals
is "not sung". That is right for the karaoke: backing vocals are not shown (Sam's rule).
"""

import json
import re
import subprocess
import unicodedata
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path

import lyrics_check
from align import FRAME_SECONDS, both_stems, load_model
from text import INTERJECTIONS, is_interjection, key, language, lyric_lines

MODEL = "sonnet"
MAX_ROUNDS = 4
# Below this share of lines without a code report, the singer's own versions are broken (another song, lines
# A to Z) and other singers' versions join. On 49 Vietnamese songs: broken 0% or less, all others 77% or more.
BROKEN = 0.5
# Backing vocals "(oh baby)", "[x2]" and LRC times "[00:19.90]".
BRACKETS = re.compile(r"\([^)]*\)|\[[^\]]*\]")
CWD = Path(__file__).parent / "cache" / "claude"

SYSTEM = """You fix karaoke lyrics for one recording. You cannot hear the song. A speech model wrote down what the lead
singer sings, with times. It is imperfect: it mishears fast singing, merges or splits words, drops tone marks, writes
words of another language as sounds of the song's language, adds noise letters during the music, and does not hear
backing vocals. The lyrics come from lyrics sites, as several versions of the song, and are often wrong for this
recording: lines in A to Z order, a repeated part written only once, a missing intro or verse, lines nobody sings,
the lyrics of another version or of another song."""

ASK = """Song: {title} - {artist}, {duration}.

Goal: the lyrics exactly as the lead singer sings them in this recording, in sung order, one karaoke line per line:
every sung line, each repeat written out where it is sung, and sung sounds (ah, oh, woah, la la) as lines where the
singer sings them. No backing vocals.

Rules:
- Use only words that appear in the versions below, plus sung sounds ({sounds}). Never write a word that only the
  speech model heard.
- The singer's own versions come first. Another singer's version may change words: use it for the order, repeats
  and lines the singer's versions lack; where words differ, keep the singer's own words.
- Keep lines short, like the versions (one karaoke screen line). Keep the versions' spelling.

How to read the evidence for the current lyrics: each line has the time the aligner gave it, the aligner's sureness
(0 to 1; under 0.2 is weak), how alike (%) its letters are to what was heard in its time, and what was heard there.
CHECK marks a line the aligner is unsure of. "Heard in no line" is singing that no lyrics line covers: likely
missing lines or a missing repeat. A line much less alike than its neighbours is likely not sung there.

Answer only JSON: {{"verdict": "done" | "edit" | "incomplete", "changes": "what you changed and why, short",
"lyrics": "with edit: the full new lyrics, one line per line; else empty"}}
- done: the current lyrics are what is sung.
- edit: you give new lyrics.
- incomplete: part of the singing is in none of the versions, so no lyrics from them can be complete. Say where.

## Versions
{versions}

## What was heard (lead vocals), by time
{timeline}

## Current lyrics (round {round} of {max_rounds}), with evidence
{current}{history}"""


def clock(seconds: float) -> str:
    return f"{int(seconds // 60)}:{seconds % 60:04.1f}"


def clean_version(text: str) -> list[list[str]]:
    return lyric_lines(BRACKETS.sub(" ", text))


def latin(word: str) -> bool:
    """Written in Latin letters, Vietnamese marks allowed: what the aligners' models can spell."""
    return any("a" <= ch <= "z" for ch in unicodedata.normalize("NFD", key(word).replace("đ", "d")))


def unique(versions: list[dict]) -> list[dict]:
    """Each version's lines, cleaned; a version with the same words as one before it, or none, is dropped, and so
    is one in another script (a Japanese or Korean version: the models can't spell it)."""
    out, seen = [], set()
    for v in versions:
        lines = clean_version(v["text"])
        words = tuple(key(w) for line in lines for w in line)
        if sum(map(latin, words)) * 2 < len(words):
            continue
        if any(words) and words not in seen:
            seen.add(words)
            out.append(v | {"lines": lines})
    return out


def clean_share(lines: list[list[str]], reports: list[dict]) -> float:
    """The share of lines with no code report (a report of missing words counts as one line)."""
    return 1 - len(reports) / len(lines)


def pick(own: list[dict], others: list[dict]) -> tuple[dict, list[dict]]:
    """The version to start from and the versions Claude may take words from. Other singers' versions only
    when the own ones are broken; on a tie, the singer's own version wins."""
    best_own = max(own, key=lambda v: v["share"])
    pool = own + others if best_own["share"] < BROKEN else own
    return max(pool, key=lambda v: (v["share"], v["status"] == "ok", v["own"])), pool


def is_clean(version: dict) -> bool:
    """Verify ok and no code report: Claude would change a word at most."""
    return version["status"] == "ok" and version["share"] == 1


def bad_words(lines: list[list[str]], allowed: set[str]) -> list[str]:
    return sorted({key(w) for line in lines for w in line if key(w) not in allowed and not is_interjection(w)})


def as_text(lines: list[list[str]]) -> list[str]:
    return [" ".join(line) for line in lines]


def line_kind(line: list[str], here: int, there: int, verb: str) -> str:
    """A line only on one side: here, its count on that side; there, on the other side."""
    if here <= there:
        return "line moved"
    if all(is_interjection(w) for w in line):
        return f"sound {verb}"
    return f"repeat {verb}" if there else f"line {verb}"


def changes(before: list[list[str]], after: list[list[str]]) -> list[dict]:
    """What Claude changed, line by line, each with a kind: the data for code rules that could do it later.
    "at" is the line number in the new lyrics."""
    # "Ooh-ooh" and "ooh ooh" are the same words.
    keys = lambda lines: [" ".join(key(p) for w in line for p in re.split(r"[-–]", w) if key(p)) for line in lines]
    old, new = keys(before), keys(after)
    count_old, count_new = Counter(old), Counter(new)
    out = []
    for op, i1, i2, j1, j2 in SequenceMatcher(None, old, new, autojunk=False).get_opcodes():
        if op == "equal":
            continue
        words_old, words_new = " ".join(old[i1:i2]).split(), " ".join(new[j1:j2]).split()
        same = SequenceMatcher(None, words_old, words_new, autojunk=False)
        # Half the words or more kept: the same lines with words changed, not other lines.
        if op == "replace" and same.ratio() >= 0.5:
            swaps = [
                f"{' '.join(words_old[a1:a2]) or '-'} → {' '.join(words_new[b1:b2]) or '-'}"
                for tag, a1, a2, b1, b2 in same.get_opcodes()
                if tag != "equal"
            ]
            kind = "words changed" if swaps else "line breaks"
            entry = {"kind": kind, "at": j1 + 1, "from": as_text(before[i1:i2]), "to": as_text(after[j1:j2])}
            out.append(entry | ({"words": swaps} if swaps else {}))
            continue
        for i in range(i1, i2):
            kind = line_kind(before[i], count_old[old[i]], count_new[old[i]], "removed")
            out.append({"kind": kind, "at": j1 + 1, "from": as_text(before[i : i + 1])})
        for j in range(j1, j2):
            kind = line_kind(after[j], count_new[new[j]], count_old[new[j]], "added")
            out.append({"kind": kind, "at": j + 1, "to": as_text(after[j : j + 1])})
    return out


def parse_reply(text: str) -> dict:
    reply = json.loads(text[text.index("{") : text.rindex("}") + 1])
    if reply.get("verdict") not in ("done", "edit", "incomplete"):
        raise ValueError(f"verdict {reply.get('verdict')!r}")
    return reply


def ask_claude(prompt: str) -> tuple[str, dict]:
    """Claude (claude -p, MODEL, no tools), the prompt on stdin (too long for a Windows command line)."""
    CWD.mkdir(parents=True, exist_ok=True)
    out = subprocess.run(
        ["claude", "-p", "--model", MODEL, "--output-format", "json", "--no-session-persistence"]
        + ["--tools", "", "--strict-mcp-config", "--disable-slash-commands", "--setting-sources", ""]
        + ["--system-prompt", SYSTEM],
        input=prompt,
        capture_output=True,
        encoding="utf-8",
        cwd=CWD,
        timeout=900,
        check=True,
    ).stdout
    answer = json.loads(out)
    used = answer.get("usage", {})
    tokens = {
        "input": used.get("input_tokens", 0)
        + used.get("cache_creation_input_tokens", 0)
        + used.get("cache_read_input_tokens", 0),
        "output": used.get("output_tokens", 0),
    }
    return answer["result"], tokens


def find(audio, versions: dict, song: dict, run_flow, claude: bool = True) -> dict:
    """versions: {"own": [...], "others": [...]}, each {"name", "text"}; run_flow: flow.load(check_lyrics=False).
    → {"verdict": "done" | "incomplete" | "gave up" | "no lyrics" | "claude off", "lyrics": text, "start",
    "versions", "rounds", "tokens"}, and "skipped" when a clean start needed no Claude. Only "done" lyrics are
    ready; the others wait for a person, or for Claude ("claude off": claude=False and not a clean start)."""
    own, others = unique(versions["own"]), unique(versions["others"])
    if not own:
        return {"verdict": "no lyrics", "lyrics": "", "versions": [], "rounds": [], "tokens": {}}
    for v in own:
        v["own"] = True
    for v in others:
        v["own"] = False

    def score(lines: list[list[str]]) -> dict:
        """The alignment's verify status and lines to check, and the share of lines like what is heard."""
        done = run_flow(audio, lines)
        # Each text in its own language's model, as the flow does: a tag can hold another language's lyrics.
        share = clean_share(lines, lyrics_check.check(audio, lines, language(lines), ask_claude=False))
        return {"status": done["status"], "check": len(done["check"]), "share": share}

    for v in own + others:
        v |= score(v["lines"])
    start, pool = pick(own, others)
    log = {
        "start": start["name"],
        "start_lyrics": "\n".join(as_text(start["lines"])) + "\n",
        "versions": [{k: v[k] for k in ("name", "own", "share", "status", "check")} for v in own + others],
        # The same scores for the version Claude started from and for its lyrics.
        "before": {k: start[k] for k in ("status", "check", "share")} | {"lines": len(start["lines"])},
    }
    if is_clean(start):
        lyrics = log["start_lyrics"]
        empty = {"input": 0, "output": 0}
        done = {"verdict": "done", "skipped": "clean start", "lyrics": lyrics, "after": log["before"]}
        return log | done | {"rounds": [], "tokens": empty}
    if not claude:
        off = {"verdict": "claude off", "lyrics": log["start_lyrics"], "after": log["before"], "rounds": []}
        return log | off | {"tokens": {"input": 0, "output": 0}}

    log_probs, tokens = load_model(language(start["lines"]))
    names = {i: letter.lower() for letter, i in tokens.letters.items()} | {tokens.separator: "|"}
    lead, both = log_probs(audio("vocals")), both_stems(log_probs, audio)
    heard = lyrics_check.heard_words(lead.argmax(-1).tolist(), names, tokens.blank, FRAME_SECONDS)
    mix = lyrics_check.heard_words(both.argmax(-1).tolist(), names, tokens.blank, FRAME_SECONDS)

    def evidence(lines: list[list[str]]) -> str:
        done = run_flow(audio, lines)
        timings, check = done["lines"], set(done["check"])
        likeness = lyrics_check.compare(lines, timings, heard)
        rows = []
        for i, line in enumerate(lines):
            s, e = timings[i][0][0], timings[i][-1][1]
            known = [x for x in done["sure"][i] if x is not None]
            sure = sum(known) / len(known) if known else 0.0
            flag = " CHECK" if i in check else ""
            rows.append(
                f"L{i + 1} [{clock(s)}-{clock(e)}] sure {sure:.2f} alike {likeness['lines'][i]:.0%}{flag}"
                f" | {' '.join(line)} | heard: {lyrics_check.words_in(heard, s, e) or '-'}"
                f" | heard in the whole mix: {lyrics_check.words_in(mix, s, e) or '-'}"
            )
        extra = "".join(f"Heard in no line: {clock(a)}-{clock(b)}: {w}\n" for a, b, w in likeness["extra"])
        return "\n".join(rows) + "\n" + extra

    by_5s: dict[int, list[str]] = {}
    for word, at in heard:
        by_5s.setdefault(int(at // 5) * 5, []).append(word)
    timeline = "\n".join(f"{clock(at)}: {' '.join(words)}" for at, words in by_5s.items())
    shown = []
    for n, v in enumerate(pool, 1):
        whose = "the singer's own" if v["own"] else "another singer's"
        shown.append(f"### Version {n}, {whose}: {v['name']}\n" + "\n".join(" ".join(line) for line in v["lines"]))
    allowed = {key(w) for v in pool for line in v["lines"] for w in line} | INTERJECTIONS

    current, history, rounds, verdict = start["lines"], [], [], "gave up"
    for n in range(1, MAX_ROUNDS + 1):
        prompt = ASK.format(
            title=song["title"],
            artist=song["artist"],
            duration=clock(song["duration_seconds"]),
            sounds=", ".join(sorted(INTERJECTIONS)),
            versions="\n\n".join(shown),
            timeline=timeline,
            round=n,
            max_rounds=MAX_ROUNDS,
            current=evidence(current),
            history="\n## Earlier rounds\n" + "\n".join(history) if history else "",
        )
        text, used = ask_claude(prompt)
        rounds.append({"round": n, "tokens": used})
        try:
            reply = parse_reply(text)
        except ValueError as error:  # json's error is a ValueError too
            rounds[-1]["error"] = str(error)[:200]
            history.append(f"Round {n}: your answer was not the JSON asked for.")
            continue
        rounds[-1] |= {"verdict": reply["verdict"], "changes": reply.get("changes", "")}
        if reply["verdict"] != "edit":
            verdict = reply["verdict"]
            break
        new = lyric_lines(reply.get("lyrics") or "")
        if not new or (bad := bad_words(new, allowed)):
            rejected = ", ".join(bad[:30]) if new else "(no lyrics)"
            rounds[-1]["rejected"] = rejected
            history.append(f"Round {n}: rejected, words in no version: {rejected}.")
            continue
        history.append(f"Round {n}: you changed: {rounds[-1]['changes']}")
        current = new
    return log | {
        "verdict": verdict,
        "lyrics": "\n".join(as_text(current)) + "\n",
        "after": score(current) | {"lines": len(current)},
        "rounds": rounds,
        "tokens": {k: sum(r["tokens"][k] for r in rounds) for k in ("input", "output")},
    }
