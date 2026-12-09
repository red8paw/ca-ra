"""Step 2: are the lyrics what is sung? The song's model writes down what it hears (greedy CTC, on the
vocals stem and on both stems), and also places the lyrics (forced alignment). Each lyrics line is
compared, letter by letter, with what was heard during its time; by time, not text order, so three
copies of a chorus can't be matched to the wrong copy. Then Claude judges the lines the code reports.
Why each rule: docs/benches/alignment/solution.md."""

import hashlib
import json
import subprocess
from difflib import SequenceMatcher
from pathlib import Path

from align import FRAME, FRAME_SECONDS, RATE, both_stems, load_model, viterbi
from text import is_interjection, is_vietnamese, key, regroup

# A line less alike than this to what is heard in its time is wrong...
ALIKE = 0.5
# ...and so is a line less alike than this with a word the aligner found nothing of (under NOT_HEARD):
# 95% of lines with 3 wrong words have a word under 0.01; right lines rarely do.
ALIKE_SOME, NOT_HEARD = 0.85, 0.02
# A run of this many heard words outside every lyrics line: likely sung lyrics missing from the text...
EXTRA_WORDS = 4
# ...when the model is this sure of its letters: noise from the instruments ("tan tn an") scores 0.4–0.6,
# missing lyrics 0.85–1.0.
SURE_RUN = 0.75
# Words heard in a line's time beyond its own: the lyrics lack words here (the next line stretched over a
# missing chorus). On right lyrics, 7 of 3,969 lines reach it, and 2 of those are lines checkable() skips.
MORE_WORDS = 6
CLAUDE_CACHE = Path(__file__).parent / "cache" / "claude"


def heard_words(best: list[int], tokens: dict[int, str], blank: int, seconds_per_frame: float):
    """The model's best guess per frame → (word, start) pairs (greedy CTC: merge repeats, drop
    blanks, split on the word separator "|")."""
    words: list[tuple[str, float]] = []
    current, start, previous = "", 0.0, blank
    for frame, token in enumerate([*best, blank]):
        if token != previous and token != blank:
            letter = tokens[token]
            if letter == "|":
                if current:
                    words.append((current, start))
                current = ""
            else:
                if not current:
                    start = frame * seconds_per_frame
                current += letter
        previous = token
    if current:
        words.append((current, start))
    return words


def compare(lines: list[list[str]], timings: list[list], heard: list[tuple[str, float]]) -> dict:
    """Per lyrics line, how alike (0–1) its letters and the letters heard in its time are; and the
    runs of heard words that fall in no line, as (start, end, words)."""
    used: set[int] = set()
    likeness = []
    for line, line_timings in zip(lines, timings, strict=True):
        timed = [t for t in line_timings if t is not None]
        if not timed:
            likeness.append(0.0)
            continue
        inside = [i for i, (_, s) in enumerate(heard) if timed[0][0] - 0.1 <= s < timed[-1][1]]
        used.update(inside)
        written = "".join(key(word) for word in line)
        sung = "".join(key(heard[i][0]) for i in inside)
        likeness.append(SequenceMatcher(None, written, sung, autojunk=False).ratio())
    extra, run = [], []
    for i, word in enumerate([*heard, None]):
        if word is not None and i not in used:
            run.append(word)
            continue
        if len(run) >= EXTRA_WORDS:
            # The run ends about a word after its last word starts.
            extra.append((run[0][1], run[-1][1] + 0.5, " ".join(w for w, _ in run)))
        run = []
    return {"lines": likeness, "extra": extra}


def checkable(line: list[str], language: str) -> bool:
    """Not all interjections, and in a Vietnamese song every word could be Vietnamese: the Vietnamese
    model can't be compared with "Hoh" or "I love you"."""
    if all(is_interjection(word) for word in line):
        return False
    return language != "vi" or all(is_vietnamese(word) for word in line)


def words_in(heard: list[tuple[str, float]], start: float, end: float) -> str:
    return " ".join(word for word, at in heard if start - 0.1 <= at < end)


def line_reports(
    lines: list[list[str]], timings: list, sures: list, heards: dict, language: str
) -> tuple[list[dict], dict]:
    """A "wrong" report per line unlike what every listener heard in its time (heards: name → [(word,
    start)]), a "missing" report per line in whose time every listener heard many more words than it has,
    and each listener's compare()."""
    compares = {name: compare(lines, timings, heard) for name, heard in heards.items()}
    reports = []
    for index, line in enumerate(lines):
        timed = [t for t in timings[index] if t]
        if not timed or not checkable(line, language):
            continue
        start, end = timed[0][0], timed[-1][1]
        best = max(c["lines"][index] for c in compares.values())
        weakest = min((s for s in sures[index] if s is not None), default=0.0)
        if best < ALIKE or (best < ALIKE_SOME and weakest < NOT_HEARD):
            heard = {name: words_in(h, start, end) for name, h in heards.items()}
            why = f"{best:.0%} alike, weakest word {weakest:.2f}"
            reports.append({"line": index, "start": start, "end": end, "why": why, "heard": heard})
        more = min(sum(start <= at < end for _, at in h) for h in heards.values()) - len(line)
        if more >= MORE_WORDS:
            why = f"{more} more words heard in line {index}'s time"
            reports.append({"line": None, "start": start, "end": end, "why": why, "after": index})
    return reports, compares


def missing_report(timings: list, start: float, end: float, words: str) -> dict:
    after = max((i for i, t in enumerate(timings) if t and t[0] and t[0][0] < start), default=-1)
    return {"line": None, "start": start, "end": end, "why": f"in no line: {words}", "after": after}


JUDGE = """You check karaoke lyrics against what a speech model heard in the singing. The transcript is
imperfect: it mishears fast singing, merges words, writes English as Vietnamese sounds, and adds noise
letters in music. "vocals" is heard in the lead singer's track, "mix" in the whole song (it also has the
backing singers)."""

ASK = """Song in {language}. For each lyrics line, answer "ok" if the singer most likely sings it there (what
is heard is a plausible mishearing), "wrong" if different words are sung (the lyrics line is wrong or not
sung there). Answer only JSON: [{{"item": n, "verdict": "...", "reason": "..."}}]

{items}"""


def judge(lines: list[list[str]], reports: list[dict], language: str) -> list[dict]:
    """The "wrong" reports Claude (claude -p, Sonnet, no tools) still finds wrong, given what was heard,
    and every "missing" report (those had no false alarm on the bench). One call per song."""
    wrong = [r for r in reports if r["line"] is not None]
    if not wrong:
        return reports
    items = []
    for n, report in enumerate(wrong, 1):
        i = report["line"]
        around = " / ".join(" ".join(line) for line in lines[max(0, i - 1) : i + 2])
        heard = " | ".join(f'heard ({name}) "{text}"' for name, text in report["heard"].items())
        items.append(f'Item {n}: lyrics line "{" ".join(lines[i])}" | {heard} | lines around it: "{around}"')
    prompt = ASK.format(language={"vi": "Vietnamese", "en": "English"}[language], items="\n".join(items))
    # shortcut: the cache key is the prompt only; after a change to JUDGE, delete cache/claude.
    cached = CLAUDE_CACHE / f"{hashlib.blake2b(prompt.encode(), digest_size=16).hexdigest()}.txt"
    if not cached.is_file():
        CLAUDE_CACHE.mkdir(parents=True, exist_ok=True)
        answer = subprocess.run(
            ["claude", "-p", prompt, "--model", "sonnet", "--output-format", "json", "--no-session-persistence"]
            + ["--tools", "", "--strict-mcp-config", "--disable-slash-commands", "--setting-sources", ""]
            + ["--system-prompt", JUDGE],
            capture_output=True,
            encoding="utf-8",
            cwd=CLAUDE_CACHE,
            timeout=300,
            check=True,
        ).stdout
        cached.write_text(json.loads(answer)["result"], encoding="utf-8")
    text = cached.read_text(encoding="utf-8")
    verdicts = {v["item"]: v["verdict"] for v in json.loads(text[text.index("[") : text.rindex("]") + 1])}
    kept = [r for n, r in enumerate(wrong, 1) if verdicts.get(n, "wrong") == "wrong"]
    return kept + [r for r in reports if r["line"] is None]


def check(audio, lines: list[list[str]], language: str, ask_claude: bool = True) -> list[dict]:
    """The lyrics errors: each {"line": index or None (missing words), "start", "end", "why"}. [] means the
    lyrics look right. audio(stem) gives that stem as 16 kHz mono float32."""
    log_probs, tokens = load_model(language)
    lead, both = log_probs(audio("vocals")), both_stems(log_probs, audio)
    flat, sure = viterbi(both, [word for line in lines for word in line], tokens)
    timings, sures = regroup(flat, lines), regroup(sure, lines)
    names = {i: letter.lower() for letter, i in tokens.letters.items()} | {tokens.separator: "|"}
    heards = {
        "vocals": heard_words(lead.argmax(-1).tolist(), names, tokens.blank, FRAME_SECONDS),
        "mix": heard_words(both.argmax(-1).tolist(), names, tokens.blank, FRAME_SECONDS),
    }
    reports, compares = line_reports(lines, timings, sures, heards, language)
    best_path, sureness = lead.argmax(-1), lead.max(-1).values.exp()
    for start, end, words in compares["vocals"]["extra"]:
        frames = slice(int(start * RATE / FRAME), int(end * RATE / FRAME))
        letters = best_path[frames] != tokens.blank
        if letters.any() and sureness[frames][letters].mean() >= SURE_RUN:
            reports.append(missing_report(timings, start, end, words))
    return judge(lines, reports, language) if ask_claude else reports

