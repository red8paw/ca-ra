"""Bad lyrics on purpose, to measure whether the flow finds them (the second target: a specific error,
not a bad karaoke). Each kind is a mistake lyrics sources really make. The truth says where the mistake is:
  "missing": (first, end) original lines left out, so their singing has no lyrics line;
  "lines": indices, in the bad lyrics, of the lines nobody sings that way."""

import random

KINDS = ("missing line", "missing chorus", "cut ending", "extra line", "wrong words", "swapped blocks")


def repeated_block(lines: list[list[str]]) -> tuple[int, int] | None:
    """The last copy of the longest block (2 to 6 lines) sung twice: a chorus."""
    for size in range(6, 1, -1):
        for start in range(len(lines) - size, size - 1, -1):
            block = lines[start : start + size]
            if any(lines[k : k + size] == block for k in range(start - size + 1)):
                return start, start + size
    return None


def corrupt(lines: list[list[str]], kind: str, rng: random.Random, other: list[list[str]]):
    """(bad lyrics, truth) or None when the song can't have this mistake. other: another song's lines."""
    n = len(lines)
    if kind == "missing line":
        i = rng.randrange(1, n - 1)
        return lines[:i] + lines[i + 1 :], {"missing": (i, i + 1), "lines": []}
    if kind == "missing chorus":
        if (block := repeated_block(lines)) is None:
            return None
        first, end = block
        return lines[:first] + lines[end:], {"missing": block, "lines": []}
    if kind == "cut ending":
        return lines[: n - 3], {"missing": (n - 3, n), "lines": []}
    if kind == "extra line":
        i = rng.randrange(1, n)
        return lines[:i] + [rng.choice(other)] + lines[i:], {"missing": None, "lines": [i]}
    if kind == "wrong words":
        i = rng.choice([k for k, line in enumerate(lines) if len(line) >= 4])
        line = list(lines[i])
        words = [word for other_line in other for word in other_line]
        for k in rng.sample(range(len(line)), 3):
            line[k] = rng.choice(words)
        return lines[:i] + [line] + lines[i + 1 :], {"missing": None, "lines": [i]}
    if kind == "swapped blocks":
        if n < 12:
            return None
        a = rng.randrange(0, n - 11)
        b = rng.randrange(a + 6, n - 4)
        bad = lines[:a] + lines[b : b + 4] + lines[a + 4 : b] + lines[a : a + 4] + lines[b + 4 :]
        return bad, {"missing": None, "lines": [*range(a, a + 4), *range(b, b + 4)]}
    raise ValueError(kind)
