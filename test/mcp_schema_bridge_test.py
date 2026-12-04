"""Native stdio bridge regression tests; no external service or credential."""
import os as _os, runpy as _runpy  # B-350: no inherited host config root reaches this suite
_runpy.run_path(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'hostenv.py'))['isolate']()
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/host-compat/mcp_schema_bridge.py'
spec = importlib.util.spec_from_file_location('bridge', SCRIPT)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class SchemaBridgeTests(unittest.TestCase):
    def test_schema_positions_only(self):
        before = {'properties': {'result': True, 'blocked': False}, '$defs': {'x': {'items': True}},
                  'default': True, 'const': True, 'examples': [True], 'enum': [True, False]}
        after = m.normalize(before)
        self.assertEqual(after['properties'], {'result': {}, 'blocked': False})
        self.assertEqual(after['$defs']['x']['items'], {})
        for key in ['default', 'const', 'examples', 'enum']:
            self.assertEqual(before[key], after[key])
        self.assertIs(before['properties']['result'], True)
        self.assertEqual(m.normalize(after), after)

    def test_only_correlated_tools_list(self):
        b = m.Bridge()
        message = {'jsonrpc': '2.0', 'id': 'list', 'result': {'tools': [
            {'name': 'a', 'inputSchema': {'default': True}, 'outputSchema': {'properties': {'result': True}}}],
            'nextCursor': 'page2'}}
        line = (json.dumps(message) + '\n').encode()
        self.assertEqual(b.response(line), line)
        b.request(b'{"jsonrpc":"2.0","id":"list","method":"tools/list"}\n')
        after = json.loads(b.response(line))
        self.assertEqual(after['result']['tools'][0]['outputSchema']['properties']['result'], {})
        self.assertEqual(after['result']['tools'][0]['inputSchema'], {'default': True})
        self.assertEqual(after['result']['nextCursor'], 'page2')
        self.assertEqual(b.response(line), line)

    def test_errors_notifications_and_numeric_ids(self):
        b = m.Bridge()
        b.request(b'{"id":1,"method":"tools/list"}\n')
        notice = b'{"method":"notifications/tools/list_changed"}\n'
        error = b'{"id":1,"error":{"code":-1,"message":"failed"}}\n'
        self.assertEqual(b.response(notice), notice)
        self.assertEqual(b.response(error), error)
        self.assertFalse(b.pending)
        self.assertEqual(b.response(b'not-json\n'), b'not-json\n')

    def test_stdio_native_process(self):
        server = ('import sys,json\nfor line in sys.stdin:\n'
                  ' d=json.loads(line); print(json.dumps({"id":d["id"],"result":{"tools":'
                  '[{"name":"example","outputSchema":{"properties":{"result":True}},'
                  '"inputSchema":{"type":"object"}}]}}),flush=True)\n')
        p = subprocess.Popen([sys.executable, str(SCRIPT), '--', sys.executable, '-u', '-c', server],
                             stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        stdout, stderr = p.communicate(b'{"id":1,"method":"tools/list"}\n', timeout=5)
        self.assertEqual(p.returncode, 0, stderr)
        d = json.loads(stdout)
        self.assertEqual(d['result']['tools'][0]['outputSchema']['properties']['result'], {})

    def test_upstream_failure_preserved(self):
        r = subprocess.run([sys.executable, str(SCRIPT), '--', sys.executable, '-c', 'raise SystemExit(7)'], input=b'', capture_output=True, timeout=5)
        self.assertEqual(r.returncode, 7)
        self.assertEqual(r.stdout, b'')

    def test_child_exit_while_host_keeps_stdin_open(self):
        # B-398: the host (Kimi Code) keeps the bridge's stdin open after the server exits. The
        # forward_input daemon thread then sits in readline() holding stdin's buffer lock, and the
        # interpreter's finalization aborted with "Fatal Python error: _enter_buffered_busy"
        # (SIGABRT, a "Python quit unexpectedly" report on macOS). The bridge must end with the
        # child's code and no fatal error, every time.
        for _ in range(5):
            p = subprocess.Popen([sys.executable, str(SCRIPT), '--', sys.executable, '-c', 'raise SystemExit(3)'],
                                 stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            try:
                code = p.wait(timeout=10)
                stderr = p.stderr.read()
            finally:
                p.stdin.close()
                p.stdout.close()
                p.stderr.close()
                if p.poll() is None:
                    p.kill()
                    p.wait()
            self.assertNotIn(b'Fatal Python error', stderr)
            self.assertEqual(code, 3, stderr)

    def test_host_closes_stdout_first(self):
        # The host closing its read end first is the end of the session, not a traceback.
        server = ('import sys,time\nfor i in range(200):\n'
                  ' print(\'{"id":%d,"result":{}}\' % i, flush=True); time.sleep(0.005)\n')
        p = subprocess.Popen([sys.executable, str(SCRIPT), '--', sys.executable, '-u', '-c', server],
                             stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        try:
            p.stdout.readline()
            p.stdout.close()
            code = p.wait(timeout=10)
            stderr = p.stderr.read()
        finally:
            p.stdin.close()
            p.stderr.close()
            if p.poll() is None:
                p.kill()
                p.wait()
        self.assertNotIn(b'Fatal Python error', stderr)
        self.assertNotIn(b'Traceback', stderr)
        self.assertGreaterEqual(code, 0, stderr)


    def _finalize(self, body):
        """Run `body` in a fresh interpreter beside the bridge module, stdin held open by us."""
        code = ('import importlib.util, os, sys, threading\n'
                f'spec = importlib.util.spec_from_file_location("bridge", {str(SCRIPT)!r})\n'
                'm = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)\n' + body)
        p = subprocess.Popen([sys.executable, '-c', code], stdin=subprocess.PIPE,
                             stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        try:
            rc = p.wait(timeout=10)
            err = p.stderr.read()
        finally:
            p.stdin.close()
            p.stderr.close()
            if p.poll() is None:
                p.kill()
                p.wait()
        return rc, err

    def test_stdin_reader_holds_no_buffer_lock(self):
        # 6c8dcce3fb71 (board request 4cd6e0df): after 1.97.3, 25 SIGABRTs in 24 h under
        # python3.15, with forward_input still blocked in stdin's buffered readline while the
        # main thread finalized normally. The reader reads fd 0 with os.read, so a normal
        # finalization finds stdin's buffer free whatever path led to it.
        for _ in range(5):
            rc, err = self._finalize(
                't = threading.Thread(target=lambda: list(m.read_lines(0, m.LIMIT)), daemon=True); t.start()\n'
                'import time; time.sleep(0.1)\n'
                'if not t.is_alive(): sys.exit(9)  # the reader must be blocked in a read, as in the crash\n'
                'sys.exit(0)\n')
            self.assertNotIn(b'Fatal Python error', err)
            self.assertEqual(rc, 0, err)

    def test_read_lines_splits_and_bounds(self):
        import os, threading
        r, w = os.pipe()
        def feed():
            for part in (b'{"a":1}\n{"b"', b':2}\n\n', b'tail-without-newline'):
                os.write(w, part)
            os.close(w)
        threading.Thread(target=feed).start()
        self.assertEqual(list(m.read_lines(r, 64)), [b'{"a":1}\n', b'{"b":2}\n', b'\n', b'tail-without-newline'])
        os.close(r)
        r, w = os.pipe()
        os.write(w, b'x' * 40 + b'\n')
        os.close(w)
        lines = list(m.read_lines(r, 16))
        os.close(r)
        self.assertEqual(len(lines), 1)
        self.assertGreater(len(lines[0]), 16)  # the caller sees an over-limit line and stops
        # The bridge's own reader is this function, never stdin's buffered object.
        self.assertNotIn('sys.stdin', SCRIPT.read_text())

    def test_run_leaves_through_os_exit_on_every_path(self):
        # The same class from the other side: an exception whose traceback cannot be written
        # (stderr closed) must not escape run() into a normal finalization while the old-style
        # buffered reader is blocked.
        for _ in range(3):
            rc, err = self._finalize(
                'def boom(argv):\n'
                '    threading.Thread(target=sys.stdin.buffer.readline, daemon=True).start()\n'
                '    import time; time.sleep(0.1); os.close(2)\n'
                '    raise RuntimeError("upstream failed")\n'
                'm.main = boom\n'
                'm.run([])\n')
            self.assertNotIn(b'Fatal Python error', err)
            self.assertEqual(rc, 1, err)


if __name__ == '__main__':
    result = unittest.TextTestRunner().run(unittest.defaultTestLoader.loadTestsFromTestCase(SchemaBridgeTests))
    if result.wasSuccessful():
        print(f'OK ({result.testsRun} checks)')
    raise SystemExit(0 if result.wasSuccessful() else 1)
