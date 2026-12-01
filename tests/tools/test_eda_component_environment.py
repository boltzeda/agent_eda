"""Component tools must not import the parent CLI's Python packages."""
import importlib.util
import json
import os
import pytest
import sys
from pathlib import Path
import subprocess


@pytest.mark.parametrize("inherited_environment", [False, True])
def test_datasheet_child_ignores_parent_package_path(tmp_path, monkeypatch, inherited_environment):
    source = Path(__file__).resolve().parents[2] / 'tools/agent_eda_plugins/eda_component_workflows/tools.py'
    spec = importlib.util.spec_from_file_location('eda_component_adapter_test', source)
    adapter = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(adapter)
    poison = tmp_path / 'parent-packages'
    poison.mkdir()
    (poison / 'json.py').write_text('raise ImportError("incompatible parent Python dependency")\n')
    workflow = tmp_path / 'workflow'
    workflow.mkdir()
    (workflow / 'component_datasheet_workflow.py').write_text(
        'import json\nprint(json.dumps({"success": True, "environment": "private"}))\n')
    monkeypatch.setenv('PYTHONPATH', str(poison))
    if inherited_environment:
        monkeypatch.setenv('PYTHONHOME', str(tmp_path / 'wrong-python-home'))
        monkeypatch.setattr(adapter, 'isolated_tool_env', lambda: os.environ.copy())
    monkeypatch.setattr(adapter, '_TOOLS_ROOT', workflow)
    monkeypatch.setattr(adapter, '_PREPARE_PYTHON', Path(sys.executable))
    result = json.loads(adapter.component_datasheet_prepare({
        'manufacturer': 'test', 'mpn': 'test', 'output_dir': str(tmp_path / 'output'),
        'pdf_path': str(tmp_path / 'input.pdf'),
    }))
    assert result['exit_code'] == 0, result
    assert result['success'] is True
    assert result['environment'] == 'private'


def test_workflow_entrypoint_isolates_legacy_launch(tmp_path):
    """A cached adapter can launch without flags; the workflow must protect itself."""
    import subprocess
    source = Path(__file__).resolve().parents[2] / 'tools/component_datasheet_workflow/__main__.py'
    package = tmp_path / 'component_datasheet_workflow'
    package.mkdir()
    (package / '__init__.py').write_text('')
    # Exercise the production entry point with a tiny CLI, independent of optional dependencies.
    import shutil
    shutil.copy2(source, package / '__main__.py')
    (package / 'cli.py').write_text(
        'import json, os, sys\n'
        'def main():\n'
        ' print(json.dumps({"isolated": bool(sys.flags.ignore_environment and sys.flags.no_user_site), '
        '"path_removed": "PYTHONPATH" not in os.environ, "args": sys.argv[1:]}))\n'
        ' return 0\n')
    poison = tmp_path / 'foreign-packages'
    poison.mkdir()
    (poison / 'json.py').write_text('raise ImportError("wrong interpreter packages")\n')
    env = dict(os.environ, PYTHONPATH=str(poison))
    result = subprocess.run(
        [sys.executable, '-m', 'component_datasheet_workflow', '--help'],
        cwd=tmp_path, env=env, capture_output=True, text=True, timeout=20)
    assert result.returncode == 0, result.stderr
    assert json.loads(result.stdout) == {'isolated': True, 'path_removed': True, 'args': ['--help']}


def test_ti_model_plugin_imports_without_parent_site_packages():
    """The tool wrapper must load inside its stdlib-only private environment."""
    root = Path(__file__).resolve().parents[2]
    env = dict(os.environ, PYTHONPATH=os.pathsep.join((
        str(root), str(root / 'tools' / 'agent_eda_plugins'),
    )))
    result = subprocess.run(
        [sys.executable, '-S', '-B', '-c',
         'import ti_model_acquirer.tools; print("import ok")'],
        cwd=root, env=env, capture_output=True, text=True, timeout=20,
    )
    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == 'import ok'
