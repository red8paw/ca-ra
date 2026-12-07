"""Lyrics text: the words a solution must time, and the key that matches a word across texts."""

import re
import unicodedata
from difflib import SequenceMatcher

# Lyrics sites hide look-alike letters from other alphabets in their text ("mâу" with a Cyrillic у).
LOOKALIKES = str.maketrans({"у": "y", "Ϲ": "C", "Ѕ": "S", "Ð": "Đ", "с": "c", "о": "o", "а": "a", "е": "e"})


def clean(text: str) -> str:
    return unicodedata.normalize("NFC", text).translate(LOOKALIKES)


def lyric_lines(text: str) -> list[list[str]]:
    """The words of each non-empty line, as the karaoke shows them (split on spaces)."""
    return [line.split() for line in clean(text).splitlines() if line.strip()]


def key(word: str) -> str:
    """Letters and digits only, lower case: "Đừng," and "đừng" match."""
    return "".join(ch for ch in clean(word).lower() if ch.isalnum())


# Sounds, not words: a line of these alone can't be checked against what is heard.
INTERJECTIONS = set(
    "a ah aah cha chu e eh ha hah haw he heh hey hm hmm ho hoh hoo huh hum la mm na nana o oh ooh oah "
    "u uh uhm wao whoa woah woh wow ya yeah yeh".split()
)
# A Vietnamese syllable, with its marks taken off: onset, 1–3 vowels, coda.
SYLLABLE = re.compile(r"^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnprstvx])?[aeiouy]{1,3}(ch|ng|nh|[cmnptiouy])?$")
VIETNAMESE_MARKS = set("ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ")


def is_interjection(word: str) -> bool:
    parts = [key(part) for part in re.split(r"[-–]", word)]
    return any(parts) and all(part in INTERJECTIONS for part in parts if part)


def is_vietnamese(word: str) -> bool:
    """Could be a Vietnamese syllable: "đường" yes, "love" no. Unaccented English like "you" passes."""
    plain = "".join(
        ch for ch in unicodedata.normalize("NFD", key(word).replace("đ", "d")) if not unicodedata.combining(ch)
    )
    return bool(SYLLABLE.match(plain))


def language(lines: list[list[str]]) -> str:
    """"vi" when 1 word in 5 has a Vietnamese mark (English lyrics have none), else "en"."""
    words = [word for line in lines for word in line]
    marked = sum(any(ch in VIETNAMESE_MARKS for ch in word.lower()) for word in words)
    return "vi" if marked >= 0.2 * len(words) else "en"


def retime(
    timed: list[tuple[str, float, float]], lines: list[list[str]]
) -> list[list[tuple[float, float] | None]]:
    """A solution's own words (split its own way) → one timing per lyrics word, matched letter by
    letter. A lyrics word with no matched letter, or no duration, is untimed (None)."""
    letters, owners = [], []
    for index, (word, _, _) in enumerate(timed):
        letters += key(word)
        owners += [index] * len(key(word))
    lyric_letters, lyric_owners = [], []
    for index, word in enumerate(word for line in lines for word in line):
        lyric_letters += key(word)
        lyric_owners += [index] * len(key(word))
    found: dict[int, list[int]] = {}
    for block in SequenceMatcher(None, lyric_letters, letters, autojunk=False).get_matching_blocks():
        for k in range(block.size):
            found.setdefault(lyric_owners[block.a + k], []).append(owners[block.b + k])
    flat = []
    for index in range(sum(len(line) for line in lines)):
        sources = [timed[i] for i in found.get(index, [])]
        start, end = (min(s[1] for s in sources), max(s[2] for s in sources)) if sources else (0, 0)
        flat.append((start, end) if end > start else None)
    return regroup(flat, lines)


def regroup(flat: list, lines: list[list[str]]) -> list[list]:
    """A flat list, one item per lyrics word, back into lines."""
    out, index = [], 0
    for line in lines:
        out.append(flat[index : index + len(line)])
        index += len(line)
    return out
