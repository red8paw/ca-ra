from pathlib import Path

import pytest

from api import Job, Song
from worker import load_env, run_once


class FakeApi:
    """The Supabase side, in memory: the job queue and what the worker reported."""

    def __init__(self, *jobs: Job) -> None:
        self.queue = list(jobs)
        self.completed: list[tuple[str, dict]] = []
        self.failed: list[tuple[str, str]] = []
        self.uploaded: list[str] = []

    def fail_stale_jobs(self) -> int:
        return 0

    def claim_job(self) -> Job | None:
        return self.queue.pop(0) if self.queue else None

    def complete_job(self, job_id: str, outputs: dict) -> None:
        self.completed.append((job_id, outputs))

    def fail_job(self, job_id: str, error: str) -> None:
        self.failed.append((job_id, error))

    def upload(self, song_id: str, file: Path) -> str:
        # Like the real upload, which opens the file.
        if not file.exists():
            raise FileNotFoundError(file)
        self.uploaded.append(f"{song_id}/{file.name}")
        return f"{song_id}/{file.name}"


def job(job_id: str, step: str = "lyrics") -> Job:
    song = Song(id="s1", youtube_video_id="gq5rusq-u2s", title="T", artist="A", language="vi")
    return Job(job_id=job_id, step=step, song=song)


def lyrics_step(job, api, work):
    return {"lyrics": "la la"}


def crashing_step(job, api, work):
    raise RuntimeError("CUDA error: an illegal memory access")


def test_no_job_means_wait():
    assert run_once(FakeApi(), {}) is False


def test_a_job_that_works_is_completed():
    api = FakeApi(job("j1"))

    assert run_once(api, {"lyrics": lyrics_step}) is True
    assert api.completed == [("j1", {"lyrics": "la la"})]
    assert api.failed == []


def test_files_are_uploaded_before_the_database_gets_their_paths():
    api = FakeApi(job("j1", "alignment"))

    def alignment(job, api, work):
        (work / "karaoke.json").write_text("{}")
        return {"synced_lyrics_path": work / "karaoke.json"}

    run_once(api, {"alignment": alignment})

    assert api.uploaded == ["s1/karaoke.json"]
    assert api.completed == [("j1", {"synced_lyrics_path": "s1/karaoke.json"})]


def test_a_failed_upload_fails_the_job():
    api = FakeApi(job("j1", "alignment"))

    def alignment(job, api, work):
        return {"synced_lyrics_path": work / "never-written.json"}

    run_once(api, {"alignment": alignment})

    assert api.completed == []
    assert api.failed[0][0] == "j1" and api.failed[0][1].startswith("FileNotFoundError")


def test_a_crash_fails_the_job_and_the_next_job_still_runs():
    api = FakeApi(job("j1", "alignment"), job("j2"))
    steps = {"alignment": crashing_step, "lyrics": lyrics_step}

    run_once(api, steps)
    run_once(api, steps)

    assert api.failed == [("j1", "RuntimeError: CUDA error: an illegal memory access")]
    assert api.completed == [("j2", {"lyrics": "la la"})]


def test_rejected_outputs_fail_the_job():
    api = FakeApi(job("j1"))

    def reject(job_id, outputs):
        raise ValueError("Lyrics are empty")

    api.complete_job = reject

    run_once(api, {"lyrics": lyrics_step})

    assert api.failed == [("j1", "ValueError: Lyrics are empty")]


def test_ctrl_c_fails_the_job_then_stops():
    api = FakeApi(job("j1"))

    def interrupted(job, api, work):
        raise KeyboardInterrupt

    with pytest.raises(KeyboardInterrupt):
        run_once(api, {"lyrics": interrupted})
    assert api.failed == [("j1", "The worker was stopped during this job.")]


def test_ctrl_c_stops_even_when_supabase_cant_be_reached():
    api = FakeApi(job("j1"))

    def offline(job_id, error):
        raise ConnectionError("no network")

    def interrupted(job, api, work):
        raise KeyboardInterrupt

    api.fail_job = offline

    with pytest.raises(KeyboardInterrupt):
        run_once(api, {"lyrics": interrupted})


def test_each_job_gets_an_empty_folder_that_is_deleted_after():
    folders: list[Path] = []

    def step(job, api, work):
        folders.append(work)
        assert list(work.iterdir()) == []
        (work / "original.mp3").write_bytes(b"x")
        return {}

    api = FakeApi(job("j1"), job("j2"))
    run_once(api, {"lyrics": step})
    run_once(api, {"lyrics": step})

    assert len(set(folders)) == 2
    assert not any(folder.exists() for folder in folders)


R2_LINES = ["R2_ACCOUNT_ID=a", "R2_BUCKET=b", "R2_ACCESS_KEY_ID=c", "R2_SECRET_ACCESS_KEY=d"]


def test_env_file_values_and_variables(tmp_path, monkeypatch):
    env_file = tmp_path / ".env"
    env_file.write_text(
        "# comment\nSUPABASE_URL=https://x.supabase.co\nSUPABASE_SECRET_KEY=from-file\n"
        + "\n".join(R2_LINES)
    )
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "from-env")

    env = load_env(env_file)

    assert (str(env.SUPABASE_URL), env.SUPABASE_SECRET_KEY) == ("https://x.supabase.co/", "from-env")


def test_env_without_the_key_fails_clearly(tmp_path, monkeypatch):
    monkeypatch.delenv("SUPABASE_SECRET_KEY", raising=False)
    monkeypatch.delenv("SUPABASE_URL", raising=False)

    with pytest.raises(ValueError, match="SUPABASE_SECRET_KEY"):
        load_env(tmp_path / "missing.env")


@pytest.fixture
def worker_env(tmp_path, monkeypatch):
    """A .env with the required values; the test adds lines."""
    for key in ("SUPABASE_URL", "SUPABASE_SECRET_KEY", "AUDIO_BITRATE_KBPS", "YT_COOKIES_FILE"):
        monkeypatch.delenv(key, raising=False)
    env_file = tmp_path / ".env"

    def load(*lines: str):
        required = ["SUPABASE_URL=https://x.supabase.co", "SUPABASE_SECRET_KEY=k", *R2_LINES]
        env_file.write_text("\n".join(required + list(lines)))
        return load_env(env_file)

    return load


def test_audio_defaults_aac_160_without_cookies(worker_env):
    env = worker_env()

    assert (env.AUDIO_BITRATE_KBPS, env.YT_COOKIES_FILE) == (160, None)


def test_audio_settings_from_the_env_file(worker_env, tmp_path):
    cookies = tmp_path / "cookies.txt"
    cookies.write_text("# Netscape HTTP Cookie File")

    env = worker_env("AUDIO_BITRATE_KBPS=192", f"YT_COOKIES_FILE={cookies}")

    assert (env.AUDIO_BITRATE_KBPS, env.YT_COOKIES_FILE) == (192, cookies)


@pytest.mark.parametrize(
    ("line", "error"),
    [
        ("AUDIO_BITRATE_KBPS=32", "AUDIO_BITRATE_KBPS"),
        ("AUDIO_BITRATE_KBPS=999", "AUDIO_BITRATE_KBPS"),
        ("YT_COOKIES_FILE=missing-cookies.txt", "YT_COOKIES_FILE"),
    ],
)
def test_bad_audio_settings_fail_at_start(worker_env, line, error):
    with pytest.raises(ValueError, match=error):
        worker_env(line)
