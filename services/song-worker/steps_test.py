import os
import subprocess
import sys
import time

import pytest

from steps import MAX_FILE_BYTES, StepFailed, check_size, run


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


@pytest.mark.parametrize(("size", "fails"), [(MAX_FILE_BYTES, False), (MAX_FILE_BYTES + 1, True)])
def test_a_song_too_long_for_the_bucket_fails_before_demucs(tmp_path, size, fails):
    original = tmp_path / "original.mp3"
    with original.open("wb") as file:
        file.truncate(size)

    if fails:
        with pytest.raises(StepFailed, match="The song is too long: original.mp3 is 20 MB"):
            check_size(original)
    else:
        check_size(original)
