import re
import uuid
from pathlib import Path

import pytest
from pydantic import ValidationError

from api import R2, Api
from worker import HERE, load_env

# The real bucket, with the keys from .env (skipped without them, like in CI): upload, then download.
try:
    env = load_env(HERE / ".env")
except ValidationError:
    env = None


@pytest.mark.skipif(env is None, reason="no Supabase and R2 keys in .env")
def test_a_file_goes_to_r2_and_comes_back(tmp_path: Path) -> None:
    assert env is not None
    r2 = R2(
        account_id=env.R2_ACCOUNT_ID,
        bucket=env.R2_BUCKET,
        access_key_id=env.R2_ACCESS_KEY_ID,
        secret_access_key=env.R2_SECRET_ACCESS_KEY,
    )
    api = Api(str(env.SUPABASE_URL).rstrip("/"), env.SUPABASE_SECRET_KEY, r2)
    folder = f"test-{uuid.uuid4()}"
    sent = tmp_path / "karaoke.json"
    sent.write_text('{"hello": "r2"}', encoding="utf-8")
    received = tmp_path / "back.json"

    path = api.upload(folder, sent)
    try:
        api.download(path, received)
        head = api.files.head_object(Bucket=r2.bucket, Key=path)
    finally:
        api.files.delete_object(Bucket=r2.bucket, Key=path)

    assert re.fullmatch(rf"{folder}/karaoke-\d+\.json", path)
    assert received.read_text(encoding="utf-8") == '{"hello": "r2"}'
    assert head["ContentType"] == "application/json"
