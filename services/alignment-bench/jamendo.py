"""English songs for the bench: the 20 English songs of JamendoLyrics MultiLang (Durand et al., ICASSP 2023;
Creative Commons music), with every word's start and end timed by people.

  download    the songs, their lyrics and word times → data/jamendo/<song>/ (ca-ra-alignment env)
  separate    vocals.m4a and original.m4a, as song-library does it but faster (ca-ra-separation env)
"""

import json
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent
JAMENDO = HERE / "data" / "jamendo"
REPO = "jamendolyrics/jamendolyrics"


def download() -> None:
    from huggingface_hub import hf_hub_download

    def fetch(path: str) -> Path:
        return Path(hf_hub_download(REPO, path, repo_type="dataset"))

    songs = [json.loads(line) for line in fetch("subsets/en/metadata.jsonl").read_text("utf-8").splitlines()]
    for song in songs:
        folder = JAMENDO / song["name"]
        folder.mkdir(parents=True, exist_ok=True)
        for path, name in [
            (f"subsets/en/mp3/{song['name']}.mp3", "source.mp3"),
            (f"lyrics/{song['name']}.txt", "lyrics.txt"),
            (f"annotations/words/{song['name']}.csv", "words.csv"),
        ]:
            if not (folder / name).is_file():
                shutil.copy(fetch(path), folder / name)
        print(song["name"], flush=True)


def separate() -> None:
    sys.path.insert(0, str(HERE.parent / "song-library"))
    from library import encode_command, separate_command

    for folder in sorted(p for p in JAMENDO.iterdir() if p.is_dir()):
        if (folder / "vocals.m4a").is_file():
            continue
        print(f"== {folder.name}", flush=True)
        tmp = folder / "tmp"
        shutil.rmtree(tmp, ignore_errors=True)
        command = separate_command(folder / "source.mp3", tmp)
        # shortcut: overlap 4, not production's 16: ~3 min a song, not ~13. Test songs only.
        command[command.index("--mdxc_overlap") + 1] = "4"
        subprocess.run(command, check=True)
        subprocess.run(encode_command(folder / "source.mp3", folder / "original.m4a"), check=True)
        subprocess.run(encode_command(tmp / "vocals.wav", tmp / "vocals.m4a"), check=True)
        (tmp / "vocals.m4a").replace(folder / "vocals.m4a")
        shutil.rmtree(tmp)


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["download"]:
            download()
        case ["separate"]:
            separate()
        case _:
            sys.exit(__doc__)
