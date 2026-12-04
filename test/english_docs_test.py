"""English system documentation stays English: the gate of family row B-402 (order 72185b98).

Runs the vendored scanner (tools/lang/SOURCE) over this repository with every system kind
(doc, comment, config, other), the kinds fabric-workspace's measurement counts. The scanner's
own default (doc, comment) let Russian lines in JSON pass, and the CI step that ran it is a
GitHub Actions step, which no longer runs (order 722). Owner quotes in «» or a > blockquote,
locale files and the reasoned globs of .cyrillic-allow are the scanner's own exceptions.
"""
import os as _os, runpy as _runpy  # B-350: no inherited host config root reaches this suite
_runpy.run_path(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'hostenv.py'))['isolate']()
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCANNER = ROOT / 'tools/lang/cyrillic_scan.py'
KINDS = 'doc,comment,config,other'


def check(root):
    return subprocess.run([sys.executable, str(SCANNER), 'check', str(root), '--kinds', KINDS],
                          capture_output=True, text=True, timeout=120)


class EnglishDocsTests(unittest.TestCase):
    def test_vendored_scanner_matches_its_pin(self):
        line = next(l for l in (ROOT / 'tools/lang/SOURCE').read_text().splitlines() if l.startswith('sha256 '))
        self.assertEqual(hashlib.sha256(SCANNER.read_bytes()).hexdigest(), line.split()[1])

    def test_this_repository_has_no_russian_system_line(self):
        r = check(ROOT)
        self.assertEqual(r.returncode, 0, r.stderr[-2000:])

    def test_negative_control_a_russian_doc_and_config_line_fail(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / 'README.md').write_text('# Title\n\nОписание по-русски.\n', encoding='utf-8')
            (Path(d) / 'conf.json').write_text('{"about": "настройка"}\n', encoding='utf-8')
            r = check(d)
            self.assertEqual(r.returncode, 1)
            self.assertIn('README.md:3', r.stderr)
            self.assertIn('conf.json:1', r.stderr)

    def test_owner_quote_and_allowed_file_pass(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / 'README.md').write_text('The owner said «ставь прямые ссылки».\n\n> Слова владельца.\n',
                                               encoding='utf-8')
            (Path(d) / 'prompts.json').write_text('{"prompt": "сделай лендинг"}\n', encoding='utf-8')
            (Path(d) / '.cyrillic-allow').write_text('# Test inputs a user types.\nprompts.json\n', encoding='utf-8')
            r = check(d)
            self.assertEqual(r.returncode, 0, r.stderr)


if __name__ == '__main__':
    result = unittest.TextTestRunner().run(unittest.defaultTestLoader.loadTestsFromTestCase(EnglishDocsTests))
    if not result.wasSuccessful():
        sys.exit(1)
    print(f'OK ({result.testsRun} checks)')
