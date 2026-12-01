"""Real plugin dispatch, persistent evidence and generation prerequisite contracts."""
import json
import shutil
from pathlib import Path

import pytest
from hermes_cli import plugins
from hermes_cli.middleware import run_tool_execution_middleware
from hermes_cli.plugins import PluginManager
from tools.registry import registry


@pytest.fixture
def project(tmp_path, monkeypatch):
    home = tmp_path / 'home'
    source = Path(__file__).resolve().parents[2] / 'tools/agent_eda_plugins/eda_workflow'
    shutil.copytree(source, home / 'plugins/eda_workflow', ignore=shutil.ignore_patterns('__pycache__'))
    (home / 'config.yaml').write_text('plugins:\n  enabled: [eda_workflow]\n')
    monkeypatch.setenv('HERMES_HOME', str(home))
    manager = PluginManager()
    manager.discover_and_load()
    monkeypatch.setattr(plugins, 'get_plugin_manager', lambda: manager)
    root = tmp_path / 'circuit'
    root.mkdir()
    yield root
    manager.unload('eda_workflow')


def call(root, action, **args):
    return json.loads(registry.dispatch('eda_workflow', dict(project_dir=str(root), action=action, **args), session_id='test-design'))


def gate(name, args):
    return run_tool_execution_middleware(name, args, lambda payload: {'executed': True}, session_id='test-design')


def test_plugin_registration_does_not_gate_other_tools():
    from tools.agent_eda_plugins.eda_workflow import register

    class Context:
        def __init__(self):
            self.tools = []
            self.middleware = []

        def register_tool(self, **kwargs):
            self.tools.append(kwargs)

        def register_middleware(self, *args, **kwargs):
            self.middleware.append((args, kwargs))

        def register_system_prompt_section(self, *args, **kwargs):
            pass

    context = Context()
    register(context)
    assert not context.middleware


def skip(root, stage):
    result = call(root, 'skip', stage=stage, note='User accepts this unverified stage for this test.',
                  user_quote=f'Skip {stage} for this prototype.')
    assert result['success'], result


def test_workflow_evidence_is_optional_and_does_not_gate_schematic_generation(project):
    script = project / 'generate.py'
    script.write_text('# test generator')
    args = {'script_path': str(script)}
    assert gate('kicad_schematic_generate', args) == {'executed': True}
    assert call(project, 'init', deliverable='schematic')['success']
    assert gate('kicad_schematic_generate', args) == {'executed': True}
    denied = call(project, 'skip', stage='libraries', note='Missing libraries')
    assert not denied['success']
    for stage in ('requirements', 'blocks', 'libraries'):
        skip(project, stage)
    state = call(project, 'status')['state']
    assert state['stages']['libraries']['status'] == 'skipped'
    assert 'schematic' not in state['stages']  # tool success is not review completion
    assert gate('kicad_library_generate', {}) == {'executed': True}  # standalone component work


def test_missing_changed_artifacts_and_upstream_updates_invalidate_progress(project):
    call(project, 'init', deliverable='pcb')
    report = project / 'requirements.md'
    report.write_text('5 V input, LED output')
    assert not call(project, 'complete', stage='requirements', note='reviewed', artifacts=['missing'])['success']
    assert call(project, 'complete', stage='requirements', note='Reviewed requirements', artifacts=[str(report)])['success']
    skip(project, 'blocks')
    skip(project, 'libraries')
    report.write_text('12 V input, motor output')
    script = project / 'generate.py'
    script.write_text('')
    assert any('changed evidence' in item for item in call(project, 'status')['remaining'])
    assert gate('kicad_schematic_generate', {'script_path': str(script)}) == {'executed': True}
    updated = call(project, 'complete', stage='requirements', note='Reviewed revised requirements', artifacts=[str(report)])
    assert updated['success']
    assert 'blocks' not in updated['state']['stages']


def test_library_gate_records_real_files_and_rejects_unreviewed_pin_map(project):
    call(project, 'init', deliverable='pcb')
    skip(project, 'requirements')
    skip(project, 'blocks')
    report = project / 'libraries.json'
    symbol = project / 'part.kicad_sym'
    footprint = project / 'part.kicad_mod'
    symbol.write_text('(kicad_symbol_lib)')
    footprint.write_text('(footprint "test")')
    part = dict(reference='U1', mpn='TEST', package='DIP8', symbol_id='Test:U1', footprint_id='Test:DIP8',
                symbol_file=str(symbol), footprint_file=str(footprint), pin_map_verified=False)
    report.write_text(json.dumps({'components': [part]}))
    assert not call(project, 'complete', stage='libraries', note='review', library_report=str(report))['success']
    part['pin_map_verified'] = True
    report.write_text(json.dumps({'components': [part]}))
    assert call(project, 'complete', stage='libraries', note='reviewed', library_report=str(report))['success']
    symbol.unlink()
    assert any('changed evidence' in problem for problem in call(project, 'status')['remaining'])


def test_routing_approval_is_bound_to_reviewed_board_and_scope(project):
    call(project, 'init', deliverable='placement')
    for stage in ('requirements', 'blocks', 'libraries', 'schematic', 'simulation'):
        skip(project, stage)
    board = project / 'placed.kicad_pcb'
    board.write_text('(kicad_pcb)')
    assert call(project, 'complete', stage='placement', note='Reviewed placement', artifacts=[str(board)])['success']
    args = {'stage': 'route', 'arguments': [str(board)], 'routing_approved': True}
    assert gate('pcb_workflow', args) == {'executed': True}
    call(project, 'init', deliverable='pcb')
    assert gate('pcb_workflow', args) == {'executed': True}
    assert call(project, 'approve_routing', user_quote='Route this reviewed placement.')['success']
    wrong = project / 'other.kicad_pcb'
    wrong.write_text('(kicad_pcb)')
    assert gate('pcb_workflow', args) == {'executed': True}
    assert gate('pcb_workflow', dict(args, arguments=[str(wrong)], routing_approved=False)) == {'executed': True}
    board.write_text('(kicad_pcb (changed))')
    assert gate('pcb_workflow', args) == {'executed': True}
