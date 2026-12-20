"""Runs the stand-alone check scripts under pytest."""
import os
import subprocess
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))


@pytest.mark.parametrize("script", ["check_core.py"])
def test_script(script, tmp_path):
    out = subprocess.run([sys.executable, os.path.join(HERE, script), str(tmp_path)], capture_output=True, text=True,
                         encoding="utf-8", env=dict(os.environ, PYTHONIOENCODING="utf-8"), timeout=1800)
    print(out.stdout)
    assert out.returncode == 0, out.stdout[-3000:] + out.stderr[-3000:]
