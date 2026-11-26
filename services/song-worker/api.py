"""The worker's only link to the backend: the job functions in Supabase (D48), the files in R2 (D81)."""

import time
from pathlib import Path
from typing import Any, Literal

import boto3
from pydantic import BaseModel
from supabase import create_client

# R2 serves each file with the type it was uploaded with (D63).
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


class R2(BaseModel):
    account_id: str
    bucket: str
    access_key_id: str
    secret_access_key: str


class Api:
    def __init__(self, url: str, secret_key: str, r2: R2) -> None:
        self.client = create_client(url, secret_key)
        self.bucket = r2.bucket
        # R2 speaks the S3 API; "auto" is its only region.
        self.files = boto3.client(
            "s3",
            endpoint_url=f"https://{r2.account_id}.r2.cloudflarestorage.com",
            aws_access_key_id=r2.access_key_id,
            aws_secret_access_key=r2.secret_access_key,
            region_name="auto",
        )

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
        """Uploads to <song id>/<name>-<ms>.<ext>: a new path each try (D29)."""
        # Never replace a file: the browser reuses a path's signed URL and its cached copy (D65).
        path = f"{song_id}/{file.stem}-{time.time_ns() // 1_000_000}{file.suffix}"
        extra = {"ContentType": CONTENT_TYPES[file.suffix]}
        self.files.upload_file(str(file), self.bucket, path, ExtraArgs=extra)
        return path

    def download(self, path: str, file: Path) -> None:
        self.files.download_file(self.bucket, path, str(file))
