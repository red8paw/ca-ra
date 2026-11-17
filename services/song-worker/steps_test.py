import os
import subprocess
import sys
import time

import pytest

from pathlib import Path

from steps import (
    StepFailed,
    check_duration,
    download_command,
    encode_command,
    max_seconds,
    run,
)


def python(code: str) -> list[str]:
    return [sys.executable, "-c", code]


def test_a_command_that_succeeds():
    run("ok", python("print('done')"), timeout=10)


def test_a_failure_says_which_command_and_its_last_output():
    with pytest.raises(StepFailed, match=r"(?s)demucs failed \(exit code 3\).*CUDA out of memory"):
        run("demucs", python("print('CUDA out of memory'); raise SystemExit(3)"), timeout=10)


def test_vietnamese_output_does_not_break_the_worker():
    run("ok", python("print('Ngã Tư Không Đèn')"), timeout=10)


def is_running(pid: int) -> bool:
    if os.name == "nt":
        # os.kill(pid, 0) would kill the process on Windows.
        tasks = subprocess.run(["tasklist", "/FI", f"PID eq {pid}"], capture_output=True, text=True)
        return str(pid) in tasks.stdout
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    return True


def test_a_hang_is_stopped_with_its_children(tmp_path):
    pid_file = tmp_path / "grandchild.pid"
    # Like `conda run`: the model runs in a grandchild.
    code = (
        "import subprocess, sys, time;"
        "c = subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(60)']);"
        f"open({str(pid_file)!r}, 'w').write(str(c.pid));"
        "time.sleep(60)"
    )
    started = time.monotonic()

    with pytest.raises(StepFailed, match="took longer than"):
        run("stable-ts", python(code), timeout=2)

    assert time.monotonic() - started < 10
    time.sleep(0.5)
    assert not is_running(int(pid_file.read_text()))


@pytest.mark.parametrize(("kbps", "seconds"), [(128, 1191), (160, 953), (192, 794), (320, 476)])
def test_the_longest_song_that_fits_the_bucket(kbps, seconds):
    assert max_seconds(kbps) == seconds


def test_a_song_too_long_for_the_bucket_fails_before_demucs():
    check_duration(953, 160)

    with pytest.raises(StepFailed, match=r"too long: 15:54\. At 160 kbps, .* up to 15:53\."):
        check_duration(954, 160)


def test_youtube_cookies_only_when_the_file_is_set():
    url = "https://www.youtube.com/watch?v=x"
    without = download_command(url, Path("w"), None)
    with_cookies = download_command(url, Path("w"), Path("c.txt"))

    assert "--cookies" not in without
    assert with_cookies[with_cookies.index("--cookies") + 1] == "c.txt"
    assert with_cookies[-1] == without[-1] == url


def test_files_are_aac_at_the_bitrate_with_the_index_first():
    command = encode_command(Path("vocals.wav"), Path("vocals.m4a"), 160)

    assert command[command.index("-c:a") + 1] == "aac"
    assert command[command.index("-b:a") + 1] == "160k"
    assert command[command.index("-movflags") + 1] == "+faststart"
    assert command[-1] == "vocals.m4a"
