from pathlib import Path

import pytest

from library import encode_command, separate_command, to_song

FILE = Path("F:/musics/04 - Em Gái Mưa.flac")


@pytest.mark.parametrize(
    ("tags", "year"),
    [
        ({"year": "2017", "date": "2017-09-08"}, "2017"),
        ({"date": "2017-09-08"}, "2017"),
        ({}, None),
    ],
)
def test_to_song_year(tags: dict, year: str | None) -> None:
    assert to_song(FILE, {"duration": 1.0, "tags": tags})["year"] == year


def test_to_song() -> None:
    probed = {
        "duration": 306.41,
        "tags": {"title": "Em Gái Mưa", "artist": "Mr. Siro;Hương Tràm", "isrc": "X1"},
    }
    assert to_song(FILE, probed) == {
        "id": "04 - Em Gái Mưa",
        "file": str(FILE),
        "title": "Em Gái Mưa",
        "artist": "Mr. Siro;Hương Tràm",
        "album": None,
        "year": None,
        "duration_seconds": 306,
        "isrc": "X1",
    }


def test_separate_command_names_the_stems() -> None:
    command = separate_command(FILE, Path("out"))
    assert command[command.index("-m") + 1] == "mel_band_roformer_karaoke_gabox_v2.ckpt"
    assert command[command.index("--mdxc_overlap") + 1] == "16"
    assert command[command.index("--output_format") + 1] == "WAV"
    assert (
        command[command.index("--custom_output_names") + 1]
        == '{"Vocals": "vocals", "Instrumental": "instrumental"}'
    )


def test_encode_command_is_aac_256() -> None:
    command = encode_command(Path("vocals.wav"), Path("vocals.m4a"))
    assert command[command.index("-c:a") + 1] == "aac"
    assert command[command.index("-b:a") + 1] == "256k"
    assert command[-1] == "vocals.m4a"
