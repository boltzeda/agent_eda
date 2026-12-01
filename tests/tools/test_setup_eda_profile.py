"""Profile installation preserves user settings and pins the engineering protocol."""
from pathlib import Path

from hermes_cli.config import read_user_config_raw
from agent.skill_commands import build_auto_load_prompt
from agent.prompt_builder import load_soul_md
from tools.setup_eda_profile import install


def test_profile_install_preserves_settings_and_is_idempotent(tmp_path, monkeypatch):
    home = tmp_path / 'profile'
    home.mkdir()
    monkeypatch.setenv('HERMES_HOME', str(home))
    (home / 'SOUL.md').write_text('Previous custom persona')
    (home / 'config.yaml').write_text(
        'model:\n  default: my-existing-model\n'
        'platform_toolsets:\n  cli: [terminal, skills]\n'
        'plugins:\n  enabled: [existing_plugin]\n'
        'skills:\n  auto_load: []\n')
    install()
    install()
    cfg = read_user_config_raw(home / 'config.yaml')
    assert cfg['model']['default'] == 'my-existing-model'
    assert set(cfg['platform_toolsets']['cli']) == {'terminal', 'skills'}
    assert cfg['skills']['auto_load'] == ['eda-design-workflow']
    assert 'existing_plugin' in cfg['plugins']['enabled']
    assert 'eda_workflow' not in cfg['plugins']['enabled']
    assert 'built by BoltzPCB' in load_soul_md(home_override=home)
    prompt, loaded, missing = build_auto_load_prompt(user_config=cfg, home_override=home)
    assert loaded == ['eda-design-workflow'] and not missing
    assert 'Library mapping evidence' in prompt and 'unverified items' in prompt
    assert 'Do not require an `eda_workflow` tool' in prompt
    assert (home / 'backups/boltzpcb-protocol-v1/SOUL.md').read_text() == 'Previous custom persona'


def test_install_does_not_install_or_activate_workflow_plugin(tmp_path, monkeypatch):
    """The engineering guidance stays active without an eda_workflow plugin."""
    from hermes_cli import plugins
    from model_tools import get_tool_definitions

    home = tmp_path / 'profile'
    home.mkdir()
    monkeypatch.setenv('HERMES_HOME', str(home))
    (home / 'config.yaml').write_text('plugins:\n  enabled: []\nplatform_toolsets:\n  cli: [skills]\n')
    owner = plugins.PluginManager()
    owner.discover_and_load()
    monkeypatch.setattr(plugins, 'get_plugin_manager', lambda: owner)
    install()
    cfg = read_user_config_raw(home / 'config.yaml')
    assert cfg['skills']['auto_load'] == ['eda-design-workflow']
    assert 'eda_workflow' not in cfg.get('plugins', {}).get('enabled', [])
    enabled = cfg['platform_toolsets']['cli']
    definitions = get_tool_definitions(enabled_toolsets=enabled, quiet_mode=True,
                                       skip_tool_search_assembly=True)
    assert 'eda_workflow' not in {d['function']['name'] for d in definitions}
    assert not (home / 'plugins/eda_workflow').exists()
    owner.unload('eda_workflow')



