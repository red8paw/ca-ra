"""A testing helper, not part of the bench: the flow's result (results/<song>.json) as a karaoke .ass
subtitle next to each stem (instrumental.ass, original.ass, vocals.ass), so mpv loads it with the audio.

  python ass.py [song filter]
"""

import json
import sys

import bench

STEMS = ("instrumental", "original", "vocals")
# A line shows this long before its first word, so it can be read; never before the line before it ends.
LEAD_SECONDS = 1.0
HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,56,&H0000FFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,0,2,40,40,60,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def cs(seconds: float) -> int:
    return round(seconds * 100)


def clock(seconds: float) -> str:
    c = cs(seconds)
    return f"{c // 360000}:{c // 6000 % 60:02}:{c // 100 % 60:02}.{c % 100:02}"


def dialogue(words: list[dict], shown: float) -> str:
    """One line: each word filled (\\kf) over its own time, with a wait (\\k) before it."""
    text, at = "", cs(shown)
    for word in words:
        start, end = cs(word["start"]), max(cs(word["end"]), cs(word["start"]))
        if start > at:
            text += f"{{\\k{start - at}}}"
        text += f"{{\\kf{end - max(start, at)}}}{word['word']} "
        at = max(end, at)
    return f"Dialogue: 0,{clock(shown)},{clock(words[-1]['end'])},Default,,0,0,0,,{text.rstrip()}"


def to_ass(lines: list[list[dict]]) -> str:
    events, previous_end = [], 0.0
    for words in lines:
        shown = max(words[0]["start"] - LEAD_SECONDS, previous_end)
        events.append(dialogue(words, shown))
        previous_end = words[-1]["end"]
    return HEADER + "\n".join(events) + "\n"


if __name__ == "__main__":
    for song in bench.songs(sys.argv[1] if len(sys.argv) > 1 else ""):
        result = bench.RESULTS / f"{song['id']}.json"
        if not result.is_file():
            continue
        ass = to_ass(json.loads(result.read_text(encoding="utf-8"))["lines"])
        for stem in STEMS:
            (song["dir"] / f"{stem}.ass").write_text(ass, encoding="utf-8")
        print(song["id"], flush=True)
