import json
from pathlib import Path

from tools.agent_eda_plugins.firmware_workflow import register
from tools.agent_eda_plugins.firmware_workflow.tools import handle


def test_registers_independent_firmware_tool():
    class Context:
        def register_tool(self, **kwargs):
            self.tool = kwargs
    ctx = Context()
    register(ctx)
    assert ctx.tool['name'] == 'firmware_tool'
    assert 'simulate' in ctx.tool['schema']['parameters']['properties']['action']['enum']


def test_parser_runs_without_any_workflow_record(tmp_path):
    schematic = tmp_path / 'minimal.kicad_sch'
    schematic.write_text('(kicad_sch (lib_symbols))', encoding='utf-8')
    output = tmp_path / 'parsed.json'
    result = json.loads(handle({'action': 'parse', 'schematic': str(schematic), 'out': str(output)}))
    assert result['success'], result
    parsed = json.loads(output.read_text())
    assert parsed['target']['selected_mcu'] is None


def test_checker_reports_failed_observation(tmp_path):
    scenario = tmp_path / 'scenario.json'
    raw = tmp_path / 'observations.json'
    out = tmp_path / 'check.json'
    scenario.write_text(json.dumps({'stimuli': [{'action': 'assert', 'target': 'led.on', 'time_ms': 1, 'equals': True}]}))
    raw.write_text(json.dumps({'report_type': 'raw_observations', 'observations': []}))
    result = json.loads(handle({'action': 'check', 'scenario': str(scenario), 'observations': str(raw), 'out': str(out)}))
    assert not result['success']
    assert json.loads(out.read_text())['passed'] is False


def test_relative_artifact_paths_rejected():
    result = json.loads(handle({'action': 'parse', 'schematic': 'relative.kicad_sch', 'out': '/tmp/output'}))
    assert not result['success']
    assert 'absolute path' in result['error']


def test_embedgym_bridge_uses_portable_file_transport(tmp_path):
    import os
    import shutil
    import subprocess
    import sys
    import time
    import pytest

    node = shutil.which('node')
    if not node:
        pytest.skip('Node is required for the bridge transport test')
    root = Path(__file__).resolve().parents[2] / 'tools/firmware_workflow'
    exchange = tmp_path / 'bridge directory with spaces'
    exchange.mkdir()
    bridge = root / 'models/vendor/embedgym_adapter/bridge.py'
    client = root / 'models/vendor/embedgym_adapter/client.cjs'
    proc = subprocess.Popen([sys.executable, str(bridge), str(exchange)])
    try:
        deadline = time.monotonic() + 10
        while not (exchange / 'ready').exists():
            assert proc.poll() is None, 'bridge exited during startup'
            assert time.monotonic() < deadline, 'bridge did not start'
            time.sleep(.01)
        script = '''
const request = require(process.argv[1]);
const sensor = request({name:'sensor',type:'embedgym_bme280',address:118,operations:[]});
const sonar = request({name:'sonar',type:'embedgym_hcsr04',operation:'start',now_ns:0});
let failed = false;
try { request({name:'invalid',type:'unknown',operations:[]}); } catch (err) { failed = /model error/.test(err.message); }
if (sensor.id !== 1 || sonar.id !== 2 || !failed) process.exit(1);
'''
        env = dict(os.environ, FIRMWARE_WORKFLOW_EMBEDGYM_BRIDGE_DIR=str(exchange))
        result = subprocess.run([node, '-e', script, str(client)], env=env, capture_output=True, text=True, timeout=15)
        assert result.returncode == 0, result.stderr
    finally:
        proc.terminate()
        proc.wait(timeout=10)


def test_arduino_environment_ignores_user_configuration():
    from tools.setup_firmware_environment import arduino_env
    env = arduino_env({'PATH': '/test/bin', 'ARDUINO_DIRECTORIES_DATA': '/personal',
                       'arduino_config_file': '/personal/config.yaml'})
    assert env == {'PATH': '/test/bin'}


def test_setup_reuses_pinned_arduino_core(tmp_path, monkeypatch):
    import subprocess
    from tools import setup_firmware_environment as setup
    monkeypatch.setattr(setup, 'ENV_ROOT', tmp_path / 'isolated')
    setup.cli_path().parent.mkdir(parents=True)
    setup.cli_path().write_text('placeholder')
    monkeypatch.setattr(setup.subprocess, 'run', lambda *a, **kw: subprocess.CompletedProcess(a[0], 0, 'arduino-cli Version: 1.6.0', ''))
    calls = []
    def command(*args):
        calls.append(args)
        return subprocess.CompletedProcess(args, 0, json.dumps({'platforms': [
            {'id': 'arduino:avr', 'installed_version': '1.8.8'}]}), '')
    monkeypatch.setattr(setup, '_command', command)
    monkeypatch.setattr(setup, '_install_cli', lambda: (_ for _ in ()).throw(AssertionError('unexpected download')))
    setup.setup_arduino()
    assert calls == [('core', 'list', '--json')]
    config = json.loads(setup.config_path().read_text())
    assert Path(config['directories']['data']).is_relative_to(setup.ENV_ROOT)
