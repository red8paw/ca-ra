import os
import sys
import time

import pytest

from steps import StepFailed, run


def python(code: str) -> list[str]:
    return [sys.executable, "-c", code]


def test_a_command_that_succeeds():
    run("ok", python("print('done')"), timeout=10)


def test_a_failure_says_which_command_and_its_last_output():
    with pytest.raises(StepFailed, match=r"(?s)demucs failed \(exit code 3\).*CUDA out of memory"):
        run("demucs", python("print('CUDA out of memory'); raise SystemExit(3)"), timeout=10)


def test_vietnamese_output_does_not_break_the_worker():
    run("ok", python("print('Ngã Tư Không Đèn')"), timeout=10)


@pytest.mark.skipif(os.name == "nt", reason="checks the process group (POSIX)")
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
    grandchild = int(pid_file.read_text())
    time.sleep(0.2)
    with pytest.raises(ProcessLookupError):
        os.kill(grandchild, 0)
