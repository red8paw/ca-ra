"""Vocals stems for alignment only (2026-12-11): can alignment skip gabox? On every `ok` library song, the
flow (lyrics check off) with other stems, against its karaoke.json (gabox, overlap 16: the current flow, ok):

  mix    the original only, no separation (both stems are the original)
  rof2   BS-RoFormer vocals, overlap 2, and the original
  rof4   BS-RoFormer vocals, overlap 4, and the original
  mel2   Mel-Band RoFormer vocals (Kim), overlap 2, and the original

  separate [song filter]   the vocals stems → cache/stems/<variant>/<song>/vocals.m4a (env ca-ra-separation)
  score [song filter]      the flow per variant → results/stems/table.txt, and original.<variant>.ass next to
                           each song's original.m4a for mpv (env ca-ra-alignment)
"""

import json
import re
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
LIBRARY = HERE.parent / "song-library" / "library"
STEMS = HERE / "cache" / "stems"
OUT = HERE / "results" / "stems"
MODELS_DIR = HERE.parent / "separation-bench" / "models"
BS, MEL = "model_bs_roformer_ep_317_sdr_12.9755.ckpt", "vocals_mel_band_roformer.ckpt"
# variant → (model, overlap); both models take out every voice, backing vocals too.
# Overlap 1, and Kim at 4, were timed on one song only (times.json): too little gain to run on every song.
SEPARATIONS = {"rof2": (BS, 2), "rof4": (BS, 4), "mel2": (MEL, 2)}
VARIANTS = ["mix", *SEPARATIONS]
# A line this far from the reference is lost (the bench's measure, score.py).
LOST_SECONDS = 2.0


def ok_songs(match: str = "") -> list[dict]:
    songs = json.loads((LIBRARY / "songs.json").read_text(encoding="utf-8"))
    picked = []
    for song in songs:
        folder = LIBRARY / song["id"]
        status = folder / "status.json"
        if not re.search(match, f"{song['id']} {song['title']}") or not status.is_file():
            continue
        if json.loads(status.read_text(encoding="utf-8"))["status"] == "ok" and (folder / "karaoke.json").is_file():
            picked.append(song | {"dir": folder})
    return picked


def separate(match: str) -> None:
    times_file = STEMS / "times.json"
    times = json.loads(times_file.read_text(encoding="utf-8")) if times_file.is_file() else {}
    songs = ok_songs(match)
    for n, song in enumerate(songs, 1):
        for variant, (model, overlap) in SEPARATIONS.items():
            out = STEMS / variant / song["id"]
            if (out / "vocals.m4a").is_file():
                continue
            print(f"== {n}/{len(songs)} {variant} {song['id']} {song['title']}", flush=True)
            tmp = out / "tmp"
            tmp.mkdir(parents=True, exist_ok=True)
            start = time.monotonic()
            try:
                # audio-separator reads with soundfile, which can't open .m4a.
                source = tmp / "original.wav"
                subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-i", str(song["dir"] / "original.m4a"), str(source)],
                    check=True,
                )
                subprocess.run(
                    ["audio-separator", str(source), "-m", model]
                    + ["--mdxc_overlap", str(overlap), "--single_stem", "Vocals"]
                    + ["--model_file_dir", str(MODELS_DIR), "--output_dir", str(tmp)]
                    + ["--output_format", "WAV", "--custom_output_names", json.dumps({"Vocals": "vocals"})],
                    check=True,
                )
                seconds = round(time.monotonic() - start)
                # The library's encode (song-library encode_command): AAC 256 kbps.
                subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-i", str(tmp / "vocals.wav"), "-vn", "-c:a", "aac"]
                    + ["-b:a", "256k", str(out / "vocals.m4a")],
                    check=True,
                )
            except (subprocess.CalledProcessError, FileNotFoundError) as error:
                print(f"   failed: {error}", flush=True)  # one bad song shouldn't stop the night
                continue
            finally:
                for file in tmp.glob("*"):
                    file.unlink()
                if tmp.is_dir():
                    tmp.rmdir()
            times.setdefault(variant, {})[song["id"]] = seconds
            times_file.write_text(json.dumps(times, indent=2) + "\n", encoding="utf-8")
            print(f"   {seconds // 60}:{seconds % 60:02d}", flush=True)


def compare(reference: list[float], got: list[float]) -> dict:
    off = [abs(a - b) for a, b in zip(reference, got, strict=True)]
    return {
        "n": len(off),
        "within_03": sum(o <= 0.3 for o in off),
        "within_05": sum(o <= 0.5 for o in off),
        "lost": [i for i, o in enumerate(off) if o > LOST_SECONDS],
    }


def score(match: str) -> None:
    import ass
    import bench
    import flow
    from text import language

    run = flow.load(check_lyrics=False)
    times_file = STEMS / "times.json"
    sep_times = json.loads(times_file.read_text(encoding="utf-8")) if times_file.is_file() else {}
    rows, skipped = [], []
    for song in ok_songs(match):
        lines = bench.lyrics(song)
        karaoke = json.loads((song["dir"] / "karaoke.json").read_text(encoding="utf-8"))
        if [w["text"] for w in karaoke["words"]] != [w for line in lines for w in line]:
            skipped.append(f"{song['id']}: lyrics.txt changed since karaoke.json")
            continue
        ref_lines = [line["start"] for line in karaoke["lines"]]
        ref_words = [w["start"] for w in karaoke["words"]]
        lang = language(lines)
        for variant in VARIANTS:
            if variant == "mix":
                audio = lambda stem, song=song: bench.audio(song, "original")  # noqa: E731
            else:
                stems = STEMS / variant / song["id"]
                if not (stems / "vocals.m4a").is_file():
                    continue
                audio = lambda stem, song=song, stems=stems: bench.audio(  # noqa: E731
                    {"dir": stems} if stem == "vocals" else song, stem
                )
            print(f"== {variant} {song['id']} {song['title']}", flush=True)
            try:
                done = run(audio, lines)
            except Exception as error:  # one bad song shouldn't stop the night
                skipped.append(f"{song['id']} {variant}: {error!r}")
                continue
            got_lines = [line[0][0] for line in done["lines"]]
            got_words = [t[0] for line in done["lines"] for t in line]
            rows.append(
                {
                    "song": f"{song['id']} {song['title']}",
                    "lang": lang,
                    "variant": variant,
                    "status": done["status"],
                    "check": len(done["check"]),
                    "lines": compare(ref_lines, got_lines),
                    "words": compare(ref_words, got_words),
                    "separation_s": sep_times.get(variant, {}).get(song["id"]),
                    "lost_at": [(i + 1, round(ref_lines[i], 1), round(got_lines[i], 1)) for i in
                                compare(ref_lines, got_lines)["lost"]],
                }
            )
            words = [[{"word": w, "start": s, "end": e} for w, (s, e) in zip(line, t, strict=True)]
                     for line, t in zip(lines, done["lines"], strict=True)]
            (song["dir"] / f"original.{variant}.ass").write_text(ass.to_ass(words), encoding="utf-8")
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "rows.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    text = table(rows, skipped)
    (OUT / "table.txt").write_text(text, encoding="utf-8")
    print(text)


def table(rows: list[dict], skipped: list[str]) -> str:
    out = ["Against karaoke.json (gabox, overlap 16), the same songs for every variant.", ""]
    songs_per_variant = [{r["song"] for r in rows if r["variant"] == v} for v in VARIANTS]
    common = set.intersection(*songs_per_variant) if all(songs_per_variant) else set()
    for lang in ("vi", "en"):
        picked = [r for r in rows if r["lang"] == lang and r["song"] in common]
        if not picked:
            continue
        out.append(f"{lang}: {len(common & {r['song'] for r in picked})} songs")
        out.append(f"{'':8} {'lines ≤0.3s':>12} {'lines ≤0.5s':>12} {'words ≤0.3s':>12} {'lost lines':>11}"
                   f" {'songs no lost':>14} {'ok songs':>9} {'lines to check':>15} {'sep min/song':>13}")
        for v in VARIANTS:
            rs = [r for r in picked if r["variant"] == v]
            n = sum(r["lines"]["n"] for r in rs)
            nw = sum(r["words"]["n"] for r in rs)
            lost = sum(len(r["lines"]["lost"]) for r in rs)
            seps = [r["separation_s"] for r in rs if r["separation_s"]]
            out.append(
                f"{v:8} {sum(r['lines']['within_03'] for r in rs) / n:12.1%}"
                f" {sum(r['lines']['within_05'] for r in rs) / n:12.1%}"
                f" {sum(r['words']['within_03'] for r in rs) / nw:12.1%}"
                f" {lost:11d} {sum(not r['lines']['lost'] for r in rs) / len(rs):14.0%}"
                f" {sum(r['status'] == 'ok' for r in rs) / len(rs):9.0%}"
                f" {sum(r['check'] for r in rs) / n:15.1%}"
                f" {sum(seps) / len(seps) / 60 if seps else 0:13.1f}"
            )
        out.append("")
    out.append("Lost lines, to check by ear (line: reference s → variant s); mpv loads original.<variant>.ass:")
    for r in sorted(rows, key=lambda r: (r["song"], r["variant"])):
        if r["lost_at"]:
            out.append(f"  {r['variant']:5} {r['song']}: " + ", ".join(f"{i}: {a} → {b}" for i, a, b in r["lost_at"]))
    if skipped:
        out += ["", "Skipped:", *skipped]
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    command, match = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else "")
    {"separate": separate, "score": score}[command](match)
