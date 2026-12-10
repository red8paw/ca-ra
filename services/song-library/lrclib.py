"""A song's lyrics versions (D83): the file's LYRICS tag and LRCLIB's records. The singer's own records first;
another singer's record of the same title only when most of its words are in the singer's own versions."""

import json
import re
import unicodedata
import urllib.parse
import urllib.request

API = "https://lrclib.net/api/search"
# LRCLIB asks clients to name themselves; a generic name, nothing about the user.
USER_AGENT = "lyrics-pipeline/0.1"
# Another singer's record joins only when this share of its words is in the singer's own versions:
# the same song (covers change a few words), not another song with the same title.
SAME_SONG = 0.6


def plain(text: str) -> str:
    """Lower case, no marks, words split by one space: "Đàm Vĩnh Hưng" → "dam vinh hung"."""
    text = unicodedata.normalize("NFD", text.lower().replace("đ", "d"))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    return " ".join(re.sub(r"[^a-z0-9]+", " ", text).split())


def short_title(title: str) -> str:
    """The title without its "(…)", "[…]" or " - …" ending: "Phép Màu - Đàn Cá Gỗ OST" → "Phép Màu"."""
    return re.sub(r"\s*(\(.*|\[.*|\s-\s.*)$", "", title).strip() or title


def artists(song: dict) -> list[str]:
    return [plain(name) for name in (song["artist"] or "").split(";") if plain(name)]


def by_singer(record: dict, names: list[str]) -> bool:
    """The record names any of the song's artists, as whole words: "Đen, Thành Đồng" matches "Đen"."""
    return any(f" {name} " in f" {plain(record.get('artistName') or '')} " for name in names)


def words(text: str) -> list[str]:
    """Lower case, letters and digits only, marks kept: "Đừng," → "đừng"."""
    found = ("".join(ch for ch in word.lower() if ch.isalnum()) for word in text.split())
    return [unicodedata.normalize("NFC", word) for word in found if word]


def share_in(text: str, known: set[str]) -> float:
    found = words(text)
    return sum(w in known for w in found) / len(found) if found else 0.0


def search(params: dict) -> list[dict]:
    url = f"{API}?{urllib.parse.urlencode(params)}"
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read())


def version(record: dict) -> dict:
    seconds = round(record.get("duration") or 0)
    name = f"lrclib {record['id']}: {record.get('trackName')}, {record.get('artistName')}, {seconds} s"
    return {"name": name, "text": record.get("plainLyrics") or ""}


def versions(song: dict, tag: str, find=search) -> dict:
    """{"own": the tag and the singer's records, "others": other singers' records of the same song}, each a
    {"name", "text"}. Two searches: the title with the first artist, then the title alone."""
    title, names = short_title(song["title"] or ""), artists(song)
    if not title or not names:
        return {"own": [{"name": "the file tag", "text": tag}] if tag.strip() else [], "others": []}
    found = {r["id"]: r for r in find({"track_name": title, "artist_name": song["artist"].split(";")[0]})}
    found |= {r["id"]: r for r in find({"track_name": title}) if r["id"] not in found}
    lyrical = [
        r
        for r in found.values()
        if plain(title) in plain(r.get("trackName") or "") and (r.get("plainLyrics") or "").strip()
    ]
    own = [{"name": "the file tag", "text": tag}] if tag.strip() else []
    own += [version(r) for r in lyrical if by_singer(r, names)]
    known = {w for v in own for w in words(v["text"])}
    others = [
        version(r) for r in lyrical if not by_singer(r, names) and share_in(r["plainLyrics"], known) >= SAME_SONG
    ]
    return {"own": own, "others": others}
