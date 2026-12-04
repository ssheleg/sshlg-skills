#!/usr/bin/env python3
"""Measure Cyrillic (Russian) text in a repository's system documentation.

Stdlib only. Two commands:

  scan ROOT [ROOT ...] [--name NAME] [--allow GLOB] [--top N]
      Walk each root with os.walk, hidden folders included, and print one JSON
      document: per repository, files and lines that contain Cyrillic, by kind.
  check ROOT [--kinds doc,comment] [--paths P ...] [--allow GLOB]
            [--baseline FILE | --write-baseline FILE]
      Exit 1 when a line of the given kinds carries Cyrillic outside the
      exceptions; print each offending file:line to stderr. Meant for CI and
      pre-commit hooks (pass the staged files with --paths).
      Without --paths, the files come from Git when ROOT is inside a Git working
      copy (a worktree or a subfolder of one included): `git ls-files --cached
      --others --exclude-standard`, so tracked files and untracked files not
      ignored, and never a file hidden by .gitignore, .git/info/exclude or the
      global excludes file. A local run then reads what CI reads. Only files under
      ROOT are listed; a tracked file deleted from disk is skipped; a submodule or
      nested repository folder is walked as before. Outside Git, ROOT is walked
      with os.walk, hidden folders included. When Git is missing or a Git call
      fails, the check says so on stderr and walks ROOT instead.

Kinds of a Cyrillic line:
  doc       a line of a documentation file (.md, .mdx, .rst, .txt, .adoc)
  comment   a comment or docstring line in a code file
  string    any other Cyrillic line in a code file (UI text, prompts, logs)
  config    a line of a JSON, YAML, TOML, XML or similar file
  other     a line of any other text file
  locale    a line of a locale file (locales/ru, *.ru.json, ru.lproj, values-ru, ru.po);
            excepted: a localized UI keeps Russian in its locale files
  quote     a blockquote line (starts with ">") or a line whose Cyrillic sits only
            inside «» quotes: the owner's verbatim words, which stay as quoted;
            in a JSON or JSON Lines file, also the value of a "words" or
            "verbatim" field
  message   a line inside a JSON object marked "person_message": true (JSON or
            JSON Lines): the text of a message to a person, written in that
            person's language, so not translation work
  excepted  a line of a file matched by an allow glob (--allow or the repository's
            .cyrillic-allow file): a specific user's own settings

"System docs" are doc + comment + config + other. Strings are reported apart: they
are usually UI text that moves to a locale file with an English source, which is
extraction work, not translation.

Read-only: the scanner never writes into the scanned tree. Its JSON names a
repository by --name (or the folder name), never by its absolute path.
"""

from __future__ import annotations

import argparse
import fnmatch
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone

SCANNER_ID = "cyrillic-scan/1"

CYRILLIC = re.compile("[Ѐ-ӿԀ-ԯ]")
GUILLEMETS = re.compile("«[^»]*»")

SKIP_DIRS = {
    ".git", "node_modules", ".venv", "venv", "env", "dist", "build", "vendor",
    "__pycache__", ".next", ".nuxt", "target", "coverage", ".mypy_cache",
    ".pytest_cache", ".ruff_cache", ".tox", "Pods", "DerivedData", ".build",
    ".gradle", ".turbo", ".cache", "site-packages", ".svelte-kit", ".expo",
    ".parcel-cache", "bower_components", "Carthage",
}
LOCKFILES = {
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "poetry.lock", "uv.lock",
    "Cargo.lock", "Gemfile.lock", "composer.lock", "Podfile.lock", "Package.resolved",
    "bun.lockb", "bun.lock", "go.sum", "npm-shrinkwrap.json", "Pipfile.lock",
    "flake.lock", "mix.lock", "pubspec.lock",
}
BINARY_EXT = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".icns", ".bmp", ".tiff",
    ".heic", ".pdf", ".zip", ".gz", ".tgz", ".bz2", ".xz", ".7z", ".rar", ".jar",
    ".mp3", ".mp4", ".m4a", ".mov", ".wav", ".ogg", ".webm", ".avi", ".mkv",
    ".woff", ".woff2", ".ttf", ".otf", ".eot", ".so", ".dylib", ".dll", ".exe",
    ".bin", ".o", ".a", ".class", ".pyc", ".db", ".sqlite", ".sqlite3", ".glb",
    ".gltf", ".fbx", ".usdz", ".psd", ".sketch", ".fig", ".key", ".numbers",
    ".pages", ".docx", ".xlsx", ".pptx", ".car", ".mobileprovision", ".p12",
    ".lottie", ".riv", ".parquet", ".npy", ".pt", ".onnx", ".safetensors",
}
DOC_EXT = {".md", ".mdx", ".markdown", ".rst", ".txt", ".adoc", ".org"}
CONFIG_EXT = {
    ".json", ".jsonc", ".json5", ".yaml", ".yml", ".toml", ".ini", ".cfg", ".conf",
    ".plist", ".xml", ".properties", ".env", ".xcconfig", ".entitlements",
}
HASH_COMMENT_EXT = {
    ".py", ".rb", ".sh", ".bash", ".zsh", ".fish", ".pl", ".r", ".ps1", ".nix",
    ".tf", ".mk", ".cmake", ".dockerfile",
}
SLASH_COMMENT_EXT = {
    ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".mts", ".cts", ".swift", ".kt",
    ".kts", ".java", ".go", ".rs", ".c", ".h", ".cc", ".cpp", ".hpp", ".m", ".mm",
    ".cs", ".php", ".dart", ".scala", ".groovy", ".gradle", ".vue", ".svelte",
    ".css", ".scss", ".sass", ".less", ".proto", ".zig",
}
DASH_COMMENT_EXT = {".sql", ".lua", ".hs", ".elm"}
MARKUP_EXT = {".html", ".htm", ".svg", ".astro", ".hbs", ".njk", ".jinja", ".j2", ".liquid", ".ejs"}
CODE_EXT = HASH_COMMENT_EXT | SLASH_COMMENT_EXT | DASH_COMMENT_EXT | MARKUP_EXT
CODE_NAMES = {"Dockerfile", "Makefile", "Procfile", "Justfile", "Rakefile", "Gemfile", "Brewfile"}

RU_TAG = r"ru(?:[-_][A-Za-z]{2})?"
LOCALE_PATTERNS = [
    re.compile(r"(^|/)(locales?|i18n|l10n|lang|langs|translations?|messages)/" + RU_TAG + r"(/|\.[A-Za-z0-9]+$)"),
    re.compile(r"(^|/)(locales?|i18n|l10n|lang|langs|translations?|messages)/(.*/)?" + RU_TAG + r"\.[A-Za-z0-9]+$"),
    re.compile(r"(^|/)[^/]+\." + RU_TAG + r"\.(json|ya?ml|po|xliff|xlf|strings|arb|properties|ts|js|md|mdx|toml)$"),
    re.compile(r"(^|/)" + RU_TAG + r"\.(json|ya?ml|po|xliff|xlf|strings|arb|properties)$"),
    re.compile(r"(^|/)" + RU_TAG + r"\.lproj/"),
    re.compile(r"(^|/)values-" + r"ru(-r[A-Z]{2})?" + r"/"),
]

KINDS = ("doc", "comment", "string", "config", "other", "locale", "quote", "message", "excepted")
SYSTEM_KINDS = ("doc", "comment", "config", "other")
DEFAULT_MAX_BYTES = 1_000_000


# ---------------------------------------------------------------- classification

def _ext(rel: str) -> str:
    base = os.path.basename(rel)
    if base == "Dockerfile" or base.startswith("Dockerfile."):
        return ".dockerfile"
    return os.path.splitext(base)[1].lower()


def classify_kind(rel: str) -> str:
    """File kind by its repository-relative path: doc, code, config, locale or other."""
    rel = rel.replace(os.sep, "/")
    for pat in LOCALE_PATTERNS:
        if pat.search(rel):
            return "locale"
    ext = _ext(rel)
    if ext in DOC_EXT:
        return "doc"
    if ext in CODE_EXT or os.path.basename(rel) in CODE_NAMES:
        return "code"
    if ext in CONFIG_EXT:
        return "config"
    return "other"


def is_quote_line(line: str) -> bool:
    """A blockquote line, or one whose Cyrillic sits only inside «» quotes."""
    stripped = line.lstrip()
    if stripped.startswith(">"):
        return True
    if "«" not in line:
        return False
    return CYRILLIC.search(GUILLEMETS.sub("", line)) is None


def strip_guillemets(line: str, in_quote: bool):
    """(text outside «», still inside a quote at the end of the line)."""
    out = []
    for ch in line:
        if in_quote:
            if ch == "»":
                in_quote = False
        elif ch == "«":
            in_quote = True
        else:
            out.append(ch)
    return "".join(out), in_quote


class CodeState:
    """Multi-line comment state of one code file."""

    def __init__(self) -> None:
        self.block = False      # inside /* ... */ or <!-- ... -->
        self.block_end = "*/"
        self.docstring = None   # the open triple quote of a Python triple-quoted string
        self.doc_kind = "comment"  # "comment" for a docstring, "string" for one assigned or passed mid-line


PY_PREFIX = re.compile(r"[rRbBuUfF]{0,2}")
PY_DOC_OPEN = re.compile(r"^[rRbBuUfF]{0,2}(\"\"\"|\'\'\')")


def _py_lex(text: str, state: CodeState) -> None:
    """Find a triple-quoted string left open at the end of a Python line (outside '...', "..." and #)."""
    quote = None
    i = 0
    while i < len(text):
        ch = text[i]
        if quote:
            if ch == "\\":
                i += 2
                continue
            if ch == quote:
                quote = None
            i += 1
            continue
        if text.startswith('"""', i) or text.startswith("'''", i):
            tq = text[i:i + 3]
            end = text.find(tq, i + 3)
            if end == -1:
                state.docstring = tq
                state.doc_kind = "comment" if PY_PREFIX.fullmatch(text[:i].strip()) else "string"
                return
            i = end + 3
            continue
        if ch in "'\"":
            quote = ch
        elif ch == "#":
            return
        i += 1


def _py_continue(line: str, state: CodeState) -> None:
    """Inside a triple-quoted string: close it if its own delimiter appears, then read the rest."""
    pos = line.find(state.docstring)
    if pos < 0:
        return
    state.docstring = None
    _py_lex(line[pos + 3:], state)


def _first_unquoted(line: str, token: str) -> int:
    """Index of token outside '...', "..." and `...`; -1 when absent."""
    quote = None
    i = 0
    while i < len(line):
        ch = line[i]
        if quote:
            if ch == "\\":
                i += 2
                continue
            if ch == quote:
                quote = None
        elif ch in "'\"`":
            quote = ch
        elif line.startswith(token, i):
            return i
        i += 1
    return -1


def classify_code_line(line: str, ext: str, state: CodeState) -> str:
    """comment or string for a Cyrillic line of a code file; updates state."""
    stripped = line.strip()
    if ext == ".py":
        # A triple-quoted string: a docstring when it opens a line, a string when it is assigned or passed.
        if state.docstring:
            kind = state.doc_kind
            _py_continue(line, state)
            return kind
        if PY_DOC_OPEN.match(stripped):
            _py_lex(line, state)
            return "comment"
        before = dict(docstring=state.docstring, doc_kind=state.doc_kind)
        _py_lex(line, state)
        if state.docstring and before["docstring"] is None:
            # the line opens a string mid-line; Cyrillic after the opener belongs to it
            opener = max(line.rfind('"""'), line.rfind("'''"))
            m = CYRILLIC.search(line)
            if m and m.start() > opener and state.doc_kind == "string":
                return "string"
    elif state.docstring:  # (only Python opens one)
        if state.docstring in stripped:
            state.docstring = None
        return "comment"
    if state.block:
        if state.block_end in line:
            state.block = False
        return "comment"
    starts = {
        "slash": ("//", "/*", "*", "<!--", "{/*"),
        "hash": ("#",),
        "dash": ("--",),
        "markup": ("<!--", "{#", "{{!--", "//", "/*", "*"),
    }
    family = (
        "hash" if ext in HASH_COMMENT_EXT or ext == "" else
        "slash" if ext in SLASH_COMMENT_EXT else
        "dash" if ext in DASH_COMMENT_EXT else
        "markup"
    )
    for tok in starts[family]:
        if stripped.startswith(tok):
            if tok in ("/*", "{/*") and "*/" not in stripped[len(tok):]:
                state.block, state.block_end = True, "*/"
            if tok == "<!--" and "-->" not in stripped[4:]:
                state.block, state.block_end = True, "-->"
            return "comment"
    first_cyr = CYRILLIC.search(line).start()
    inline = {"slash": ("//", "/*"), "hash": ("#",), "dash": ("--",), "markup": ("<!--",)}[family]
    for tok in inline:
        pos = _first_unquoted(line, tok)
        if 0 <= pos < first_cyr:
            if tok == "/*" and "*/" not in line[pos + 2:]:
                state.block, state.block_end = True, "*/"
            if tok == "<!--" and "-->" not in line[pos + 4:]:
                state.block, state.block_end = True, "-->"
            return "comment"
    return "string"


def _advance_code_state(line: str, ext: str, state: CodeState) -> None:
    """Track multi-line comments on lines without Cyrillic."""
    if ext == ".py":
        if state.docstring:
            _py_continue(line, state)
        else:
            _py_lex(line, state)
        return
    if state.block:
        if state.block_end in line:
            state.block = False
        return
    if ext in SLASH_COMMENT_EXT or ext in MARKUP_EXT:
        pos = _first_unquoted(line, "/*")
        if pos >= 0 and "*/" not in line[pos + 2:]:
            state.block, state.block_end = True, "*/"
        pos = line.find("<!--")
        if pos >= 0 and "-->" not in line[pos + 4:]:
            state.block, state.block_end = True, "-->"


# ---------------------------------------------------------------- walking

def load_allow(root: str, extra=None) -> list:
    globs = list(extra or [])
    path = os.path.join(root, ".cyrillic-allow")
    if os.path.isfile(path):
        with open(path, encoding="utf-8") as fh:
            for raw in fh:
                raw = raw.strip()
                if raw and not raw.startswith("#"):
                    globs.append(raw)
    return globs


def is_allowed(rel: str, globs) -> bool:
    for g in globs:
        if fnmatch.fnmatchcase(rel, g):
            return True
        if g.endswith("/**") and (rel == g[:-3] or rel.startswith(g[:-2])):
            return True
    return False


def _read_text(path: str, max_bytes: int):
    """(text, reason): reason is None, 'binary' or 'large'."""
    try:
        size = os.path.getsize(path)
    except OSError:
        return None, "unreadable"
    if size > max_bytes:
        return None, "large"
    try:
        with open(path, "rb") as fh:
            data = fh.read()
    except OSError:
        return None, "unreadable"
    if b"\x00" in data[:8192]:
        return None, "binary"
    return data.decode("utf-8", errors="replace"), None


def iter_files(root: str):
    """Yield (relative path, skip reason or None), hidden folders included."""
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for name in sorted(filenames):
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            if os.path.islink(full):
                continue
            if name in LOCKFILES:
                yield rel, "lockfile"
            elif _ext(rel) in BINARY_EXT:
                yield rel, "binary"
            else:
                yield rel, None


def _skip_reason(rel: str):
    """Skip reason for a file the walk would reach, or None to scan it."""
    if os.path.basename(rel) in LOCKFILES:
        return "lockfile"
    if _ext(rel) in BINARY_EXT:
        return "binary"
    return None


def _walk_order(rel: str):
    """Sort key giving os.walk's order: a folder's files first, then its subfolders."""
    parts = rel.split("/")
    return [(1, p) for p in parts[:-1]] + [(0, parts[-1])]


class GitListError(Exception):
    """Git could not list the files of a working copy; the caller walks instead."""


def _git(root: str, *args, text: bool = True):
    env = dict(os.environ, LC_ALL="C")
    return subprocess.run(["git", "-C", root, *args], capture_output=True, text=text,
                          timeout=60, env=env)


def git_files(root: str):
    """(relative path, skip reason or None) for the files Git sees under root.

    Tracked files plus untracked files not ignored by .gitignore, .git/info/exclude
    or the global excludes file (`git ls-files --cached --others --exclude-standard`).
    Returns None when root is not inside a Git working copy. Raises GitListError
    when Git is absent or a Git call fails, so the caller can say so and walk.
    A listed folder (a submodule or a nested repository) is walked as before; a
    tracked file missing on disk is left out; SKIP_DIRS, lockfiles, binaries and
    symlinks are skipped as the walk skips them.
    """
    try:
        probe = _git(root, "rev-parse", "--is-inside-work-tree")
    except FileNotFoundError as exc:
        raise GitListError("git is not installed") from exc
    except (OSError, subprocess.SubprocessError) as exc:
        raise GitListError(f"git rev-parse failed: {exc}") from exc
    if probe.returncode != 0:
        if "not a git repository" in probe.stderr:
            return None
        raise GitListError(f"git rev-parse failed: {probe.stderr.strip() or probe.returncode}")
    if probe.stdout.strip() != "true":
        return None
    try:
        listing = _git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard",
                       "--", ".", text=False)
    except (OSError, subprocess.SubprocessError) as exc:
        raise GitListError(f"git ls-files failed: {exc}") from exc
    if listing.returncode != 0:
        err = listing.stderr.decode("utf-8", "replace").strip()
        raise GitListError(f"git ls-files failed: {err or listing.returncode}")
    entries = sorted({os.fsdecode(raw).rstrip("/") for raw in listing.stdout.split(b"\0") if raw})
    out = []
    for rel in entries:
        parts = rel.split("/")
        if any(part in SKIP_DIRS for part in parts):
            continue
        full = os.path.join(root, rel)
        if os.path.islink(full):
            continue
        if os.path.isdir(full):
            out.extend((rel + "/" + sub, reason) for sub, reason in iter_files(full))
        elif os.path.isfile(full):
            out.append((rel, _skip_reason(rel)))
    out.sort(key=lambda item: _walk_order(item[0]))
    return out


def check_targets(root: str):
    """The files `check ROOT` reads without --paths: Git's list, or the walk outside Git."""
    try:
        listed = git_files(root)
    except GitListError as exc:
        print(f"cyrillic-scan: {exc}; walking the folder instead (ignored files are read too)",
              file=sys.stderr)
        listed = None
    if listed is None:
        listed = iter_files(root)
    return [rel for rel, reason in listed if not reason]


# A JSON object marked "person_message": true holds the text of a message to a person (03.12: Observatory's
# monitors.json, messages to the owner and the CEO); a "words" or "verbatim" field holds the owner's own words.
JSON_SCAN_EXT = {".json", ".jsonl"}
PERSON_MESSAGE_KEY = "person_message"
OWNER_WORDS_KEYS = ("words", "verbatim")
_JSON_STRING = re.compile(r'"(?:[^"\\]|\\.)*"', re.S)
_JSON_LITERAL = re.compile(r"-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|true|false|null")
_JSON_WS = re.compile(r"[ \t\r\n]*")


class _JsonSpans:
    """Character spans of marked objects and owner-words values in a JSON text (one value, or one per line for
    JSON Lines). Raises ValueError on anything that is not JSON."""

    def __init__(self, text: str) -> None:
        self.t = text
        self.message, self.quote = [], []

    def ws(self, i: int) -> int:
        return _JSON_WS.match(self.t, i).end()

    def value(self, i: int) -> int:
        if i >= len(self.t):
            raise ValueError("value expected")
        ch = self.t[i]
        if ch == "{":
            return self.obj(i)
        if ch == "[":
            return self.arr(i)
        m = (_JSON_STRING if ch == '"' else _JSON_LITERAL).match(self.t, i)
        if not m:
            raise ValueError("bad value")
        return m.end()

    def arr(self, i: int) -> int:
        i = self.ws(i + 1)
        if self.t[i:i + 1] == "]":
            return i + 1
        while True:
            i = self.ws(self.value(i))
            ch = self.t[i:i + 1]
            if ch == "]":
                return i + 1
            if ch != ",":
                raise ValueError("',' or ']' expected")
            i = self.ws(i + 1)

    def obj(self, start: int) -> int:
        i, marked = self.ws(start + 1), False
        if self.t[i:i + 1] == "}":
            return i + 1
        while True:
            m = _JSON_STRING.match(self.t, i)
            if not m:
                raise ValueError("key expected")
            key = json.loads(m.group(0))
            i = self.ws(m.end())
            if self.t[i:i + 1] != ":":
                raise ValueError("':' expected")
            vstart = self.ws(i + 1)
            vend = self.value(vstart)
            if key == PERSON_MESSAGE_KEY and self.t[vstart:vend] == "true":
                marked = True
            elif key in OWNER_WORDS_KEYS:
                self.quote.append((vstart, vend))
            i = self.ws(vend)
            ch = self.t[i:i + 1]
            if ch == "}":
                if marked:
                    self.message.append((start, i + 1))
                return i + 1
            if ch != ",":
                raise ValueError("',' or '}' expected")
            i = self.ws(i + 1)

    def parse(self):
        i = self.ws(0)
        while i < len(self.t):
            i = self.ws(self.value(i))
        return self


def _mask(text: str, spans) -> list:
    """The text's lines with every Cyrillic letter inside the spans replaced by "x"."""
    chars = list(text)
    for a, b in spans:
        for i in range(a, b):
            if CYRILLIC.match(chars[i]):
                chars[i] = "x"
    return "".join(chars).splitlines()


def json_excused(text: str):
    """(lines with the person-message objects masked, lines with the owner-words values masked), or None when the
    text is not JSON or marks nothing. A line is excused only when no Cyrillic is left once both are masked."""
    try:
        spans = _JsonSpans(text).parse()
    except (ValueError, RecursionError):
        return None
    if not spans.message and not spans.quote:
        return None
    return _mask(text, spans.message), _mask(text, spans.quote), _mask(text, spans.message + spans.quote)


def scan_file(root: str, rel: str, allow, max_bytes: int):
    """(counts by kind, offending line numbers by kind, skip reason)."""
    text, reason = _read_text(os.path.join(root, rel), max_bytes)
    if reason:
        return None, None, reason
    if not CYRILLIC.search(text):
        return {}, {}, None
    file_kind = classify_kind(rel)
    excepted = is_allowed(rel, allow)
    ext = _ext(rel)
    state = CodeState()
    counts, where = {}, {}
    in_quote = False  # a «» quote wrapped across lines (in code: across comment lines)
    masked = json_excused(text) if ext in JSON_SCAN_EXT and file_kind != "locale" and not excepted else None
    for no, line in enumerate(text.splitlines(), 1):
        was_in_quote = in_quote
        outside, in_quote = strip_guillemets(line, in_quote)
        if not CYRILLIC.search(line):
            if file_kind == "code":
                _advance_code_state(line, ext, state)
                if "«" not in line and "»" not in line:
                    in_quote = False  # a quote does not run across a line with no text of it
            continue
        if masked and no <= len(masked[2]) and not CYRILLIC.search(masked[2][no - 1]):
            kind = "quote" if not CYRILLIC.search(masked[1][no - 1]) else "message"
            counts[kind] = counts.get(kind, 0) + 1
            where.setdefault(kind, []).append(no)
            continue
        if file_kind == "code" and not excepted:
            kind = classify_code_line(line, ext, state)
            if kind == "comment" and (was_in_quote or "«" in line) and not CYRILLIC.search(outside):
                kind = "quote"
            elif kind != "string" and is_quote_line(line):
                kind = "quote"
            elif kind == "string" and line.lstrip().startswith(">"):
                kind = "quote"
            counts[kind] = counts.get(kind, 0) + 1
            where.setdefault(kind, []).append(no)
            continue
        if file_kind not in ("code", "locale") and not excepted and (was_in_quote or "«" in line):
            if not CYRILLIC.search(outside):
                counts["quote"] = counts.get("quote", 0) + 1
                where.setdefault("quote", []).append(no)
                continue
        if excepted:
            kind = "excepted"
        elif file_kind == "locale":
            kind = "locale"
        else:
            if file_kind == "code":
                kind = classify_code_line(line, ext, state)
            else:
                kind = file_kind
            if kind != "string" and is_quote_line(line):
                kind = "quote"
            elif kind == "string" and is_quote_line(line) and line.lstrip().startswith(">"):
                kind = "quote"
        counts[kind] = counts.get(kind, 0) + 1
        where.setdefault(kind, []).append(no)
    return counts, where, None


def git_info(root: str) -> dict:
    def run(*args):
        try:
            out = subprocess.run(
                ["git", "-C", root, *args], capture_output=True, text=True, timeout=30
            )
            return out.stdout.strip() if out.returncode == 0 else None
        except (OSError, subprocess.SubprocessError):
            return None

    remote = run("remote", "get-url", "origin")
    owner = None
    if remote:
        m = re.search(r"[:/]([^/:]+)/[^/]+?(?:\.git)?/?$", remote)
        owner = m.group(1) if m else None
    return {"head": run("rev-parse", "HEAD"), "remote_owner": owner}


def scan_repo(root: str, name=None, allow=None, top: int = 25, max_bytes: int = DEFAULT_MAX_BYTES,
              with_git: bool = False) -> dict:
    allow = load_allow(root, allow)
    kinds = {k: {"files": 0, "lines": 0} for k in KINDS}
    skipped = {"binary": 0, "lockfile": 0, "large": 0, "unreadable": 0}
    per_file = []
    scanned = 0
    for rel, reason in iter_files(root):
        if reason:
            skipped[reason] += 1
            continue
        counts, _, reason = scan_file(root, rel, allow, max_bytes)
        if reason:
            skipped[reason] += 1
            continue
        scanned += 1
        if not counts:
            continue
        for kind, n in counts.items():
            kinds[kind]["files"] += 1
            kinds[kind]["lines"] += n
        sys_lines = sum(counts.get(k, 0) for k in SYSTEM_KINDS)
        per_file.append({
            "path": rel,
            "lines": sum(counts.values()),
            "system_lines": sys_lines,
            "kinds": dict(sorted(counts.items())),
        })
    sys_files = sum(1 for f in per_file if f["system_lines"])
    sys_lines = sum(kinds[k]["lines"] for k in SYSTEM_KINDS)
    per_file.sort(key=lambda f: (-f["lines"], f["path"]))
    result = {
        "repo": name or os.path.basename(os.path.abspath(root)),
        "files_scanned": scanned,
        "files_with_cyrillic": len(per_file),
        "skipped": skipped,
        "kinds": kinds,
        "system_docs": {"files": sys_files, "lines": sys_lines},
        "top_files": per_file[:top] if top else [],
    }
    if with_git:
        result["git"] = git_info(root)
    return result


# ---------------------------------------------------------------- CLI

def path_key(rel: str) -> str:
    """A baseline names a file by a hash of its path, never the path: a path can name a side kept apart from the
    repository (its pre-push isolation guard refuses that text), and a failure still prints the real path."""
    return "sha256:" + hashlib.sha256(rel.encode("utf-8")).hexdigest()[:16]


def load_baseline(path: str):
    """{path key: lines} of a baseline file, or None (with the reason on stderr) when it cannot be read."""
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        files = data["files"]
        if not isinstance(files, dict) or not all(isinstance(v, int) for v in files.values()):
            raise ValueError("files is not {path: lines}")
        return files
    except (OSError, ValueError, KeyError, TypeError) as exc:
        print(f"cyrillic-scan: cannot read the baseline {path}: {exc}", file=sys.stderr)
        return None


def _baseline_check(root: str, kinds, targets, allow, max_bytes: int, baseline, write_to) -> int:
    """A ratchet: per file, the lines of the failing kinds may not exceed the baseline (a file not in it: 0).
    With write_to, write the current counts instead."""
    now = {}
    for rel in targets:
        counts, where, reason = scan_file(root, rel, allow, max_bytes)
        if reason or not counts:
            continue
        n = sum(len(where.get(k, [])) for k in kinds)
        if n:
            now[rel] = n
    if write_to:
        keyed = {path_key(rel): n for rel, n in now.items()}
        with open(write_to, "w", encoding="utf-8") as f:
            json.dump({"scanner": SCANNER_ID, "kinds": list(kinds), "lines": sum(now.values()),
                       "path_key": "sha256 of the repository-relative path, first 16 hex",
                       "files": dict(sorted(keyed.items()))}, f, ensure_ascii=False, indent=1)
            f.write("\n")
        print(f"cyrillic-scan: baseline written: {len(now)} file(s), {sum(now.values())} line(s)", file=sys.stderr)
        return 0
    over = [(rel, n, baseline.get(path_key(rel), 0)) for rel, n in sorted(now.items())
            if n > baseline.get(path_key(rel), 0)]
    for rel, n, b in over:
        print(f"{rel}: {n} system line(s) with Cyrillic, baseline {b}", file=sys.stderr)
    if over:
        print(
            f"cyrillic-scan: {len(over)} file(s) gained system lines with Cyrillic; the count may only go down. "
            "Write the new text in English, keep owner quotes inside «», mark a message to a person in JSON with "
            '"person_message": true, or list a user\'s own settings in .cyrillic-allow. After translating, lower '
            "the baseline with --write-baseline.",
            file=sys.stderr,
        )
        return 1
    return 0


def _check(root: str, kinds, paths, allow, max_bytes: int, baseline=None, write_to=None) -> int:
    allow = load_allow(root, allow)
    if paths:
        targets = []
        for p in paths:
            rel = os.path.relpath(os.path.abspath(p), os.path.abspath(root)) if os.path.isabs(p) else p
            rel = rel.replace(os.sep, "/")
            parts = rel.split("/")
            if any(part in SKIP_DIRS for part in parts[:-1]) or parts[-1] in LOCKFILES:
                continue
            if _ext(rel) in BINARY_EXT or not os.path.isfile(os.path.join(root, rel)):
                continue
            targets.append(rel)
    else:
        targets = check_targets(root)
    if baseline is not None or write_to:
        return _baseline_check(root, kinds, targets, allow, max_bytes, baseline, write_to)
    failures = 0
    for rel in targets:
        counts, where, reason = scan_file(root, rel, allow, max_bytes)
        if reason or not counts:
            continue
        for kind in kinds:
            for no in where.get(kind, []):
                print(f"{rel}:{no}: Cyrillic in {kind}", file=sys.stderr)
                failures += 1
    if failures:
        print(
            f"cyrillic-scan: {failures} line(s) of system text carry Cyrillic. Translate them to English, "
            "keep owner quotes inside «» or a > blockquote, move UI text to a locale file, or list a "
            "user's own settings in .cyrillic-allow.",
            file=sys.stderr,
        )
        return 1
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="cyrillic_scan", description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="cmd", required=True)
    p_scan = sub.add_parser("scan", help="measure one or more repositories, JSON on stdout")
    p_scan.add_argument("roots", nargs="+")
    p_scan.add_argument("--name", action="append", help="name for each root, in order")
    p_scan.add_argument("--allow", action="append", default=[], help="allow glob (repeatable)")
    p_scan.add_argument("--top", type=int, default=25)
    p_scan.add_argument("--max-bytes", type=int, default=DEFAULT_MAX_BYTES)
    p_scan.add_argument("--git", action="store_true", help="add HEAD and remote owner")
    p_check = sub.add_parser("check", help="exit 1 on Cyrillic in system text")
    p_check.add_argument("root")
    p_check.add_argument("--kinds", default="doc,comment",
                         help="comma list of kinds that fail (default doc,comment)")
    p_check.add_argument("--paths", nargs="*", help="only these files (pre-commit)")
    p_check.add_argument("--allow", action="append", default=[])
    p_check.add_argument("--max-bytes", type=int, default=DEFAULT_MAX_BYTES)
    ratchet = p_check.add_mutually_exclusive_group()
    ratchet.add_argument("--baseline", help="fail only where a file has more failing lines than this baseline lists")
    ratchet.add_argument("--write-baseline", help="write the current failing lines per file to this baseline")
    args = parser.parse_args(argv)

    if args.cmd == "scan":
        names = args.name or []
        repos = []
        for i, root in enumerate(args.roots):
            if not os.path.isdir(root):
                print(f"cyrillic-scan: not a folder: {root}", file=sys.stderr)
                return 2
            repos.append(scan_repo(root, name=names[i] if i < len(names) else None,
                                   allow=args.allow, top=args.top, max_bytes=args.max_bytes,
                                   with_git=args.git))
        json.dump({
            "scanner": SCANNER_ID,
            "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "repos": repos,
        }, sys.stdout, ensure_ascii=False, indent=1)
        sys.stdout.write("\n")
        return 0

    kinds = [k.strip() for k in args.kinds.split(",") if k.strip()]
    bad = [k for k in kinds if k not in KINDS]
    if bad:
        print(f"cyrillic-scan: unknown kind(s): {', '.join(bad)}", file=sys.stderr)
        return 2
    if not os.path.isdir(args.root):
        print(f"cyrillic-scan: not a folder: {args.root}", file=sys.stderr)
        return 2
    baseline = None
    if args.baseline:
        baseline = load_baseline(args.baseline)
        if baseline is None:
            return 2
    return _check(args.root, kinds, args.paths, args.allow, args.max_bytes, baseline, args.write_baseline)


if __name__ == "__main__":
    sys.exit(main())
