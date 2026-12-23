"""Runs lesson snippets and exercise tests inside Pyodide.

Copied to public/vendor/pyodide by scripts/copy-vendor.mjs and executed once per
interpreter by python-sandbox.ts (browser) and tests/support/python.ts (Node.js).
Every call of `run_request` gets a fresh `__main__` module and an empty working
directory, so that one run does not see the names or files of another.

A program may consist of several files. Each begins with a line such as
`# file: shapes.py`; the program starts in `main.py`.
"""

import ast
import asyncio
import builtins
import contextlib
import importlib
import io
import json
import linecache
import math
import os
import re
import shutil
import sys
import tempfile
import time
import traceback
import types
import warnings

MAX_OUTPUT = 40_000
MAX_REPR = 600
FILE_MARK = re.compile(r"^# file: ([\w/]+\.\w+)[ \t]*$", re.M)


# asyncio -----------------------------------------------------------------
# The browser's own event loop cannot run while Python code is waiting for it.
# This loop needs nothing from outside: with nothing to do, it sleeps.


class _Timer:
    def select(self, timeout=None):
        if timeout is None:
            raise RuntimeError("The program waits for something that never happens")
        if timeout > 0:
            time.sleep(timeout)
        return []

    def close(self):
        pass


class _Loop(asyncio.BaseEventLoop):
    def __init__(self):
        super().__init__()
        self._selector = _Timer()

    def _process_events(self, event_list):
        pass

    def _write_to_self(self):
        pass

    def run_in_executor(self, executor, func, *args):
        # There are no threads here, so the function simply runs now.
        future = self.create_future()
        try:
            future.set_result(func(*args))
        except Exception as error:
            future.set_exception(error)
        return future


asyncio.events.new_event_loop = asyncio.new_event_loop = _Loop


# Output ------------------------------------------------------------------


class _Console:
    def __init__(self):
        self.entries = []
        self.size = 0

    def write(self, level, text):
        text = text[: max(0, MAX_OUTPUT - self.size)]
        self.size += len(text)
        if not text:
            return
        if self.entries and self.entries[-1]["level"] == level:
            self.entries[-1]["text"] += text
        else:
            self.entries.append({"level": level, "text": text})

    def result(self):
        for entry in self.entries:
            entry["text"] = entry["text"].removesuffix("\n")
        return self.entries


class _Stream(io.TextIOBase):
    def __init__(self, console, level):
        self.console = console
        self.level = level

    def writable(self):
        return True

    def write(self, text):
        self.console.write(self.level, text)
        return len(text)


def _no_input(prompt="", /):
    raise EOFError("input() cannot read from the keyboard in this sandbox")


# Test helpers ------------------------------------------------------------


class _Failed(AssertionError):
    def __init__(self, message, expected=None, actual=None):
        super().__init__(message)
        self.expected = expected
        self.actual = actual


def _short(value):
    try:
        text = value if isinstance(value, str) and "\n" in value else repr(value)
    except Exception as error:
        text = f"<{type(value).__name__}: repr() failed with {type(error).__name__}>"
    return text if len(text) <= MAX_REPR else text[:MAX_REPR] + " ..."


def _same(a, b):
    if isinstance(a, bool) != isinstance(b, bool) and not type(a).__module__.startswith("numpy"):
        return False
    if type(a).__module__.startswith("pandas") or type(b).__module__.startswith("pandas"):
        return type(a) is type(b) and bool(a.equals(b)) if hasattr(a, "equals") else bool(a == b)
    if type(a).__name__ == "ndarray" or type(b).__name__ == "ndarray":
        import numpy

        return type(a) is type(b) and a.shape == b.shape and bool(numpy.all(a == b))
    if type(a) is type(b) and isinstance(a, (list, tuple)):
        return len(a) == len(b) and all(_same(x, y) for x, y in zip(a, b))
    if type(a) is type(b) is dict:
        return a.keys() == b.keys() and all(_same(a[k], b[k]) for k in a)
    return bool(a == b)


def expect_equal(actual, expected):
    if not _same(actual, expected):
        raise _Failed(
            f"Expected {_short(expected)}, got {_short(actual)}", _short(expected), _short(actual)
        )


def _close(a, b, tolerance):
    if type(a).__name__ == "ndarray" or type(b).__name__ == "ndarray":
        import numpy

        if type(a) is not type(b) or a.shape != b.shape or a.dtype.kind not in "iuf":
            return False
        return bool(numpy.allclose(a, b, rtol=tolerance, atol=tolerance, equal_nan=True))
    if isinstance(a, bool) or not hasattr(a, "__float__"):
        return False
    return math.isclose(a, b, rel_tol=tolerance, abs_tol=tolerance)


def expect_close(actual, expected, tolerance=1e-6):
    if not _close(actual, expected, tolerance):
        raise _Failed(
            f"Expected about {_short(expected)}, got {_short(actual)}",
            _short(expected),
            _short(actual),
        )


@contextlib.contextmanager
def expect_raises(kind, match=None):
    caught = types.SimpleNamespace(error=None)
    try:
        yield caught
    except kind as error:
        caught.error = error
        if match is not None and match not in str(error):
            raise _Failed(
                f"The message of the {type(error).__name__} should contain {match!r}",
                match,
                str(error),
            ) from None
    else:
        raise _Failed(f"Expected {kind.__name__}, but nothing was raised", kind.__name__, "no error")


@contextlib.contextmanager
def capture_output():
    captured = types.SimpleNamespace(text="")
    buffer = io.StringIO()
    try:
        with contextlib.redirect_stdout(buffer):
            yield captured
    finally:
        captured.text = buffer.getvalue()


# Running -----------------------------------------------------------------


def _split(code):
    """Maps file names to source. Blank lines keep the line numbers of the editor."""
    marks = list(FILE_MARK.finditer(code))
    if not marks:
        return {"main.py": code}
    files = {}
    for mark, following in zip(marks, [*marks[1:], None]):
        end = following.start() if following else len(code)
        files[mark[1]] = "\n" * code.count("\n", 0, mark.start()) + code[mark.start() : end]
    return files


def _user_traceback(error, folder):
    """The traceback from the first frame of the program on, and the last line in it."""

    def is_user(filename):
        return filename in ("main.py", "test") or filename.startswith(folder)

    tb = error.__traceback__
    while tb and not is_user(tb.tb_frame.f_code.co_filename):
        tb = tb.tb_next
    line = None
    frame = tb
    while frame:
        filename = frame.tb_frame.f_code.co_filename
        if filename == "main.py" or filename.startswith(folder):
            line = frame.tb_lineno
        frame = frame.tb_next
    if isinstance(error, SyntaxError) and is_user(error.filename or ""):
        line = error.lineno
    text = "".join(traceback.format_exception(type(error), error, tb))
    return text.replace(folder + "/", "").rstrip("\n"), line


def _describe(error, folder):
    text, line = _user_traceback(error, folder)
    message = error.msg if isinstance(error, SyntaxError) else str(error)
    info = {"name": type(error).__name__, "message": message, "traceback": text}
    return info | ({"line": line} if line else {})


def _run_test(test, scope, folder):
    outcome = {"id": test["id"], "name": test["name"], "passed": False}
    try:
        exec(compile(test["code"], "test", "exec"), scope)
        outcome["passed"] = True
    except _Failed as error:
        outcome["message"] = str(error)
        if error.expected is not None:
            outcome["expected"] = error.expected
            outcome["actual"] = error.actual
    except (Exception, SystemExit) as error:
        info = _describe(error, folder)
        if isinstance(error, AssertionError) and "line" not in info:
            # A library such as unittest.mock may raise it, so look for the line of the test itself.
            frames = traceback.extract_tb(error.__traceback__)
            frame = [f for f in frames if f.filename == "test"][-1]
            line = test["code"].splitlines()[frame.lineno - 1].strip()
            outcome["message"] = info["message"] or f"Not true: {line.removeprefix('assert ')}"
        else:
            where = f" (line {info['line']})" if "line" in info else ""
            outcome["message"] = f"{info['name']}: {info['message']}{where}"
    return outcome


@contextlib.contextmanager
def _clean_state(console):
    folder = tempfile.mkdtemp()
    before = (set(sys.modules), dict(vars(builtins)), dict(os.environ), list(sys.path))
    streams = (sys.stdout, sys.stderr, sys.stdin, os.getcwd(), sys.modules.get("__main__"))
    sys.stdout, sys.stderr = _Stream(console, "log"), _Stream(console, "error")
    sys.stdin = io.StringIO("")
    builtins.input = _no_input
    os.chdir(folder)
    sys.path.insert(0, folder)
    running = asyncio._get_running_loop()
    asyncio._set_running_loop(None)
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("default")
            yield folder
    finally:
        # Restored first, because a program may have replaced a function used below.
        builtins.__dict__.update(before[1])
        asyncio._set_running_loop(running)
        sys.stdout, sys.stderr, sys.stdin, cwd, main = streams
        os.chdir(cwd)
        sys.path[:] = before[3]
        for name in set(sys.modules) - before[0]:
            if (getattr(sys.modules[name], "__file__", None) or "").startswith(folder):
                del sys.modules[name]
        sys.modules["__main__"] = main
        os.environ.clear()
        os.environ.update(before[2])
        linecache.clearcache()
        shutil.rmtree(folder, ignore_errors=True)


def run_request(request_json):
    request = json.loads(request_json)
    code = request["code"]
    console = _Console()
    response = {}
    started = time.perf_counter()

    with _clean_state(console) as folder:
        files = _split(code)
        for name, text in files.items():
            os.makedirs(os.path.dirname(os.path.join(folder, name)), exist_ok=True)
            with open(os.path.join(folder, name), "w", encoding="utf-8") as file:
                file.write(text)
        importlib.invalidate_caches()

        main = types.ModuleType("__main__")
        main.__file__ = "main.py"
        sys.modules["__main__"] = main
        try:
            if "main.py" not in files:
                raise FileNotFoundError("The program needs a file main.py")
            exec(compile(files["main.py"], "main.py", "exec"), vars(main))
        except SystemExit:
            pass
        except BaseException as error:
            response["error"] = _describe(error, folder)

        if "tests" in request:
            printed = "".join(e["text"] for e in console.entries if e["level"] == "log")
            helpers = {
                "expect_equal": expect_equal,
                "expect_close": expect_close,
                "expect_raises": expect_raises,
                "capture_output": capture_output,
                "printed": printed,
                "source": code,
                "main": main,
            }
            outcomes = []
            for test in request["tests"]:
                if test["kind"] == "static":
                    outcomes.append(_run_test(test, {"ast": ast, "re": re, **helpers}, folder))
                elif "error" in response:
                    error = response["error"]
                    where = f" (line {error['line']})" if "line" in error else ""
                    message = f"{error['name']}: {error['message']}{where}"
                    outcomes.append(
                        {"id": test["id"], "name": test["name"], "passed": False, "message": message}
                    )
                else:
                    outcomes.append(_run_test(test, {**vars(main), **helpers}, folder))
            response["tests"] = outcomes

    response["console"] = console.result()
    response["durationMs"] = round((time.perf_counter() - started) * 1000)
    return json.dumps(response)
