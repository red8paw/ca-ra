"""Every change Claude made to the lyrics, from the library's lyrics.json files, grouped by kind: the data for code
rules that could do the same later, without Claude. Writes docs/benches/alignment/lyrics-changes.md.

  python lyrics_changes.py
"""

import json
from collections import Counter, defaultdict
from pathlib import Path

from lyrics_loop import changes
from text import lyric_lines

HERE = Path(__file__).parent
LIBRARY = HERE.parent / "song-library" / "library"
OUT = HERE.parent.parent / "docs" / "benches" / "alignment" / "lyrics-changes.md"

INTRO = """# Lyrics changes made by Claude

Every change song-library's `lyrics` step (`lyrics_loop.py`) made to the version it started from, by kind: the data
for code rules that could make the same changes later, without Claude. Made by `python lyrics_changes.py` from each
song's `lyrics.json`; don't edit by hand. Versions are cleaned before Claude sees them (backing vocals in brackets
dropped), so those changes are not here.

Kinds: `line breaks` (the same words, other lines), `words changed`, `repeat added` / `removed` (a line that is
also elsewhere), `sound added` / `removed` ("Oh", "Hoh"), `line added` / `removed`, `line moved`. "at" is the line
number in the new lyrics."""


def change_text(change: dict) -> str:
    if "words" in change:
        return f"{'; '.join(change['words'])} (“{' / '.join(change['to'])}”)"
    return " / ".join(change.get("from", []) + change.get("to", []))


def report(logs: list[tuple[dict, dict]]) -> str:
    """logs: (song, lyrics.json) pairs → the markdown."""
    by_kind: dict[str, list[str]] = defaultdict(list)
    songs_by_kind: dict[str, set[str]] = defaultdict(set)
    swaps: Counter[str] = Counter()
    reasons = []
    for song, log in logs:
        name = f"{song['title']} ({song['id']})"
        for change in changes(lyric_lines(log.get("start_lyrics", "")), lyric_lines(log["lyrics"])):
            by_kind[change["kind"]].append(f"- {name}, line {change['at']}: {change_text(change)}")
            songs_by_kind[change["kind"]].add(song["id"])
            swaps.update(change.get("words", []))
        said = [f"  - Round {r['round']}: {r['changes']}" for r in log.get("rounds", []) if r.get("changes")]
        start = f"started from {log['start']}" if log.get("start") else "no versions"
        reasons.append("\n".join([f"- **{name}**: {log['verdict']}, {start}", *said]))
    rows = [
        f"| {kind} | {len(songs_by_kind[kind])} | {len(cases)} |"
        for kind, cases in sorted(by_kind.items(), key=lambda item: -len(item[1]))
    ]
    parts = [
        INTRO,
        f"## Count ({len(logs)} songs)",
        "| Kind | Songs | Changes |\n| --- | --- | --- |\n" + "\n".join(rows),
        "## Words changed most",
        "\n".join(f"- {swap}: {n}" for swap, n in swaps.most_common() if n > 1) or "None twice yet.",
        *(f"## {kind}\n\n" + "\n".join(cases) for kind, cases in sorted(by_kind.items())),
        "## Claude's own reasons, by song\n\n" + "\n".join(reasons),
    ]
    return "\n\n".join(parts) + "\n"


if __name__ == "__main__":
    songs = {s["id"]: s for s in json.loads((LIBRARY / "songs.json").read_text(encoding="utf-8"))}
    logs = [
        (songs[file.parent.name], json.loads(file.read_text(encoding="utf-8")))
        for file in sorted(LIBRARY.glob("*/lyrics.json"))
        if file.parent.name in songs
    ]
    OUT.write_text(report(logs), encoding="utf-8")
    print(f"{OUT}: {len(logs)} songs")
