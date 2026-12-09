import json
import subprocess
from pathlib import Path

import pytest

import library
from library import (
    cover_command,
    encode_command,
    load_env,
    separate_command,
    summary,
    sync_command,
    to_karaoke,
    to_song,
    to_row,
    to_status,
    upsert_request,
)

FILE = Path("F:/cara-library/Mr. Siro, Hương Tràm/2017 - Em Gái Mưa/Mr. Siro, Hương Tràm - Em Gái Mưa.flac")


@pytest.mark.parametrize(
    ("tags", "year"),
    [
        ({"year": "2017", "date": "2017-09-08"}, "2017"),
        ({"date": "2017-09-08"}, "2017"),
        ({}, None),
    ],
)
def test_to_song_year(tags: dict, year: str | None) -> None:
    assert to_song(FILE, {"duration": 1.0, "tags": tags | {"isrc": "X1"}})["year"] == year


def test_to_song() -> None:
    probed = {
        "duration": 306.41,
        "tags": {"title": "Em Gái Mưa", "artist": "Mr. Siro;Hương Tràm", "isrc": " vna0m1715063 "},
    }
    assert to_song(FILE, probed) == {
        "id": "VNA0M1715063",
        "file": str(FILE),
        "title": "Em Gái Mưa",
        "artist": "Mr. Siro;Hương Tràm",
        "album": None,
        "year": None,
        "duration_seconds": 306,
        "cover": None,
    }


def test_to_song_finds_the_album_cover(tmp_path: Path) -> None:
    (tmp_path / "cover.jpg").write_bytes(b"")
    song = to_song(tmp_path / "a.flac", {"duration": 1.0, "tags": {"isrc": "X1"}})
    assert song["cover"] == str(tmp_path / "cover.jpg")


@pytest.fixture
def library_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(library, "LIBRARY", tmp_path / "library")
    monkeypatch.setattr(library, "SONGS_JSON", tmp_path / "library" / "songs.json")
    return tmp_path / "library"


def test_songs_step_keys_by_isrc_and_skips_the_rest(
    tmp_path: Path, library_dir: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    isrcs = {"one": "XX0000000001", "copy": "xx-000-00-00001", "none": "", "bad": "X1"}
    for name in isrcs:
        (tmp_path / "music" / "Artist" / name).mkdir(parents=True)
        (tmp_path / "music" / "Artist" / name / f"{name}.flac").write_bytes(b"")
    tags = {"title": "T", "artist": "A"}
    monkeypatch.setattr(
        library, "probe", lambda file: {"duration": 1.0, "tags": tags | {"isrc": isrcs[file.stem]}}
    )
    library.songs_step(tmp_path / "music")
    songs = json.loads((library_dir / "songs.json").read_text(encoding="utf-8"))
    # "copy" sorts before "one": the first file of an ISRC wins, dashes or not.
    assert [(song["id"], Path(song["file"]).stem) for song in songs] == [("XX0000000001", "copy")]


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


def test_to_karaoke() -> None:
    lines = [["Em", "là"], ["mưa"]]
    timings = [[(1.0, 1.5), (1.5, 2.0004)], [(3.0, 4.0)]]
    assert to_karaoke(lines, timings) == {
        "version": "2.0",
        "words": [
            {"text": "Em", "start": 1.0, "end": 1.5, "lineIndex": 0, "wordIndex": 0},
            {"text": "là", "start": 1.5, "end": 2.0, "lineIndex": 0, "wordIndex": 1},
            {"text": "mưa", "start": 3.0, "end": 4.0, "lineIndex": 1, "wordIndex": 0},
        ],
        "lines": [
            {"text": "Em là", "start": 1.0, "end": 2.0, "wordStartIndex": 0, "wordEndIndex": 1},
            {"text": "mưa", "start": 3.0, "end": 4.0, "wordStartIndex": 2, "wordEndIndex": 2},
        ],
    }


def test_to_karaoke_rejects_lines_out_of_order() -> None:
    with pytest.raises(ValueError, match="sorted"):
        to_karaoke([["a"], ["b"]], [[(5.0, 6.0)], [(1.0, 2.0)]])


LINES = [["Em", "là"], ["mưa"]]


@pytest.mark.parametrize(
    ("done", "status"),
    [
        ({"status": "ok", "check": []}, {"status": "ok", "check": []}),
        (
            {"status": "check", "check": [1]},
            {"status": "check", "check": [{"line": 2, "text": "mưa"}]},
        ),
        (
            {
                "status": "lyrics",
                "errors": [
                    {"line": 0, "start": 12.34, "end": 13.0, "why": "wrong line"},
                    {"line": None, "start": 40.0, "end": 44.0, "why": "missing words"},
                ],
            },
            {
                "status": "lyrics",
                "errors": [
                    {"start": 12.3, "why": "wrong line", "line": "Em là"},
                    {"start": 40.0, "why": "missing words", "line": None},
                ],
            },
        ),
    ],
)
def test_to_status(done: dict, status: dict) -> None:
    assert to_status(done, LINES) == status


def test_summary_lists_the_songs_that_need_a_person(library_dir: Path) -> None:
    statuses = {
        "X1": {"status": "ok", "check": []},
        "X2": {"status": "check", "check": [{"line": 2, "text": "mưa"}]},
        "X3": {"status": "lyrics", "errors": [{"start": 40.0, "why": "missing words", "line": None}]},
    }
    for song_id, status in statuses.items():
        (library_dir / song_id).mkdir(parents=True)
        (library_dir / song_id / "status.json").write_text(json.dumps(status), encoding="utf-8")
    songs = [{"id": i, "artist": "A", "title": "T"} for i in [*statuses, "X4"]]
    assert summary(songs).splitlines() == [
        "check   X2 A - T: line 2, mưa",
        "lyrics  X3 A - T: 40.0 s, missing words",
        "ok: 1, check: 1, lyrics: 1, not aligned: 1",
    ]


ENV = {
    "AWS_ENDPOINT_URL": "https://s3.example.com",
    "AWS_DEFAULT_REGION": "garage",
    "AWS_ACCESS_KEY_ID": "id",
    "AWS_SECRET_ACCESS_KEY": "secret",
    "S3_BUCKET": "songs",
}


def test_load_env_reads_the_file_and_the_environment_wins(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    file = tmp_path / ".env"
    file.write_text("# a comment\nS3_BUCKET = songs\nAWS_DEFAULT_REGION=garage\n", encoding="utf-8")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "other")
    env = load_env(file)
    assert (env["S3_BUCKET"], env["AWS_DEFAULT_REGION"]) == ("songs", "other")


def test_cover_command_fits_600_px() -> None:
    command = cover_command(Path("cover.jpg"), Path("out.jpg"))
    assert "scale=600:600:force_original_aspect_ratio=decrease" in command
    assert command[-1] == "out.jpg"


def test_sync_command_sends_the_song_files_only() -> None:
    command = sync_command(Path("library/X1"), "X1", "songs")
    assert command[:5] == ["aws", "s3", "sync", str(Path("library/X1")), "s3://songs/X1/"]
    # Everything is excluded, then each upload included: lyrics.txt, status.json and tmp/ stay here.
    assert command[command.index("--exclude") + 1] == "*"
    included = [command[i + 1] for i, arg in enumerate(command) if arg == "--include"]
    assert included == ["original.m4a", "vocals.m4a", "instrumental.m4a", "karaoke.json", "cover.jpg"]


def test_upload_step_sends_ok_songs_only_and_makes_their_cover(
    tmp_path: Path, library_dir: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    songs = []
    for song_id, status in [("X1", "ok"), ("X2", "check"), ("X3", "lyrics"), ("X4", None)]:
        (library_dir / song_id).mkdir(parents=True)
        if status:
            (library_dir / song_id / "status.json").write_text(json.dumps({"status": status}), encoding="utf-8")
        songs.append({"id": song_id, "title": "T", "cover": str(tmp_path / "cover.jpg")})
    (library_dir / "songs.json").write_text(json.dumps(songs), encoding="utf-8")
    monkeypatch.setattr(library, "ENV_FILE", tmp_path / "none")
    for name, value in ENV.items():
        monkeypatch.setenv(name, value)
    calls = []

    def run(command: list[str], check: bool, env: dict[str, str] | None = None) -> None:
        calls.append(command[0])
        # The keys reach the AWS CLI through its environment, never the command line.
        assert command[0] != "aws" or (env and env["AWS_SECRET_ACCESS_KEY"] == "secret")
        assert "secret" not in command
        if command[0] == "ffmpeg":
            Path(command[-1]).write_bytes(b"jpg")

    monkeypatch.setattr(subprocess, "run", run)
    library.upload_step()
    assert calls == ["ffmpeg", "aws"]
    assert (library_dir / "X1" / "cover.jpg").read_bytes() == b"jpg"
    # The cover is made once.
    calls.clear()
    library.upload_step()
    assert calls == ["aws"]


def test_upload_step_needs_the_settings(
    tmp_path: Path, library_dir: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(library, "ENV_FILE", tmp_path / "none")
    for name in ENV:
        monkeypatch.delenv(name, raising=False)
    with pytest.raises(SystemExit, match="AWS_ENDPOINT_URL, AWS_DEFAULT_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, S3_BUCKET"):
        library.upload_step()


def test_to_row_points_at_the_uploaded_files_and_finds_the_language() -> None:
    song = {"id": "VNA0M1811249", "title": "Em Gái Mưa", "artist": "Hương Tràm", "duration_seconds": 281}
    row = to_row(song, "\nMưa trôi cả bầu trời nắng\nTrượt theo những nỗi buồn\n")
    assert row["language"] == "vi"
    assert row["lyrics"] == "Mưa trôi cả bầu trời nắng\nTrượt theo những nỗi buồn"
    assert row["cover_path"] == "VNA0M1811249/cover.jpg"
    assert row["synced_lyrics_path"] == "VNA0M1811249/karaoke.json"
    assert to_row(song, "Hello from the other side")["language"] == "en"


def test_upsert_request_merges_by_id_and_keeps_the_key_out_of_the_url() -> None:
    request = upsert_request("https://p.supabase.co/", "sb_secret_x", [{"id": "X1"}])
    assert request.full_url == "https://p.supabase.co/rest/v1/songs?on_conflict=id"
    assert request.get_header("Apikey") == "sb_secret_x"
    assert request.get_header("Prefer") == "resolution=merge-duplicates,return=minimal"
    assert json.loads(request.data) == [{"id": "X1"}]


def test_publish_step_sends_the_uploaded_ok_songs(
    tmp_path: Path, library_dir: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    songs = []
    for song_id, status, cover, title in [
        ("XX0000000001", "ok", True, "T"),
        ("XX0000000002", "ok", False, "T"),
        ("XX0000000003", "check", True, "T"),
        ("XX0000000004", "ok", True, None),
    ]:
        folder = library_dir / song_id
        folder.mkdir(parents=True)
        (folder / "status.json").write_text(json.dumps({"status": status}), encoding="utf-8")
        (folder / "lyrics.txt").write_text("Hello world", encoding="utf-8")
        if cover:
            (folder / "cover.jpg").write_bytes(b"jpg")
        songs.append({"id": song_id, "file": f"{song_id}.flac", "title": title, "artist": "A", "duration_seconds": 1})
    (library_dir / "songs.json").write_text(json.dumps(songs), encoding="utf-8")
    monkeypatch.setattr(library, "ENV_FILE", tmp_path / "none")
    monkeypatch.setenv("SUPABASE_URL", "https://p.supabase.co")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "sb_secret_x")
    sent = []

    class Response:
        def __enter__(self) -> "Response":
            return self

        def __exit__(self, *_: object) -> None:
            pass

    def urlopen(request: library.urllib.request.Request) -> Response:
        sent.extend(json.loads(request.data))
        return Response()

    monkeypatch.setattr(library.urllib.request, "urlopen", urlopen)
    library.publish_step()
    assert [row["id"] for row in sent] == ["XX0000000001"]
