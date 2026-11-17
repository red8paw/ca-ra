"""The worker's only link to Supabase: the job functions (D48) and the songs bucket (D10)."""

from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel
from supabase import ClientOptions, create_client

BUCKET = "songs"
# The bucket accepts only these types (initial migration, D63).
CONTENT_TYPES = {".m4a": "audio/mp4", ".json": "application/json"}


class Song(BaseModel):
    id: str
    youtube_video_id: str
    title: str
    artist: str
    language: Literal["en", "vi"]
    duration_seconds: int | None = None
    lyrics: str | None = None
    vocals_path: str | None = None


class Job(BaseModel):
    job_id: str
    step: Literal["audio", "lyrics", "alignment"]
    song: Song


class Api:
    def __init__(self, url: str, secret_key: str) -> None:
        # Uploads are up to 20 MB: the default 20 s is too short on a slow connection.
        options = ClientOptions(storage_client_timeout=300)
        self.client = create_client(url, secret_key, options)

    def fail_stale_jobs(self) -> int:
        return self.client.rpc("fail_stale_jobs").execute().data

    def claim_job(self) -> Job | None:
        data = self.client.rpc("claim_job").execute().data
        return None if data is None else Job.model_validate(data)

    def complete_job(self, job_id: str, outputs: dict[str, Any]) -> None:
        self.client.rpc("complete_job", {"job_id": job_id, **outputs}).execute()

    def fail_job(self, job_id: str, error: str) -> None:
        self.client.rpc("fail_job", {"job_id": job_id, "error": error}).execute()

    def upload(self, song_id: str, file: Path) -> str:
        """Uploads to <song id>/<file name>, replacing the file of an earlier try."""
        path = f"{song_id}/{file.name}"
        options = {"content-type": CONTENT_TYPES[file.suffix], "upsert": "true"}
        self.client.storage.from_(BUCKET).upload(path, file, options)
        return path

    def download(self, path: str, file: Path) -> None:
        file.write_bytes(self.client.storage.from_(BUCKET).download(path))
