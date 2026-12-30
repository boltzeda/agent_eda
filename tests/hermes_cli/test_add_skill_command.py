"""End-to-end and contract tests for the /add_skill slash command."""

from __future__ import annotations

import json
from pathlib import Path

from agent.skill_commands import build_auto_load_prompt, get_skill_commands, reload_skills
from hermes_cli.add_skill_command import (
    add_external_skill,
    dispatch_add_skill_command,
    remove_external_skill,
)
from hermes_cli.commands import COMMAND_REGISTRY, resolve_command
from tools.setup_eda_profile import install as install_eda_profile
from tools.skills_tool import skill_view


def _make_external_skill(
    root: Path,
    folder_name: str,
    *,
    fm_name: str | None = None,
    description: str = "Analyze PCB thermal dissipation and hotspots.",
    body: str = "# Thermal Analysis\n\nInspect board copper area and thermal vias.\n",
) -> Path:
    skill_dir = root / folder_name
    skill_dir.mkdir(parents=True, exist_ok=True)
    name_line = f"name: {fm_name}\n" if fm_name is not None else ""
    (skill_dir / "SKILL.md").write_text(
        f"---\n{name_line}description: {description}\nversion: 1.0.0\n---\n\n{body}",
        encoding="utf-8",
    )
    refs = skill_dir / "references"
    refs.mkdir(exist_ok=True)
    (refs / "thermal-rules.md").write_text("Max junction temp: 125C\n", encoding="utf-8")
    scripts = skill_dir / "scripts"
    scripts.mkdir(exist_ok=True)
    (scripts / "check_temp.py").write_text("print('ok')\n", encoding="utf-8")
    # VCS directory should never be copied into the profile skills tree.
    git_dir = skill_dir / ".git"
    git_dir.mkdir(exist_ok=True)
    (git_dir / "HEAD").write_text("ref: refs/heads/main\n", encoding="utf-8")
    return skill_dir


def test_add_external_skill_copies_wires_workflow_and_is_discoverable(tmp_path, monkeypatch):
    home = tmp_path / "profile"
    home.mkdir()
    monkeypatch.setenv("HERMES_HOME", str(home))
    (home / "config.yaml").write_text("skills:\n  auto_load: []\n", encoding="utf-8")

    # Install baseline EDA profile first (as setup does).
    install_eda_profile()

    external_root = tmp_path / "outside_skills"
    ext_skill = _make_external_skill(
        external_root,
        "thermal-sim-src",
        fm_name="thermal-analysis",
        description="Run PCB thermal dissipation checks.",
    )

    output = dispatch_add_skill_command(f'"{ext_skill}" --stage "Thermal analysis" --tool thermal_sim')

    assert "Added external skill 'thermal-analysis'" in output
    installed_dir = home / "skills" / "eda" / "thermal-analysis"
    assert (installed_dir / "SKILL.md").is_file()
    assert (installed_dir / "references" / "thermal-rules.md").is_file()
    assert (installed_dir / "scripts" / "check_temp.py").is_file()
    assert not (installed_dir / ".git").exists()

    # Workflow skill contains the new skill call in the Preferred skills and tools table.
    wf_text = (home / "skills" / "eda-design-workflow" / "SKILL.md").read_text(encoding="utf-8")
    assert "| Thermal analysis | `thermal-analysis` | `thermal_sim` (via `/thermal-analysis`) |" in wf_text

    # Auto-loaded workflow prompt surfaces the newly added skill to future sessions.
    prompt, loaded, missing = build_auto_load_prompt(
        user_config={"skills": {"auto_load": ["eda-design-workflow"]}},
        home_override=home,
    )
    assert loaded == ["eda-design-workflow"] and not missing
    assert "`thermal-analysis`" in prompt
    assert "`thermal_sim`" in prompt

    # Live skill discovery and skill_view see the added skill immediately.
    reload_skills()
    commands = get_skill_commands()
    assert "/thermal-analysis" in commands

    viewed = json.loads(skill_view("thermal-analysis"))
    assert viewed["success"] is True
    assert "Inspect board copper area" in viewed["content"]
    assert "references/thermal-rules.md" in viewed["linked_files"]["references"]


def test_add_skill_accepts_skill_md_path_updates_idempotently_and_survives_profile_reinstall(tmp_path, monkeypatch):
    home = tmp_path / "profile"
    home.mkdir()
    monkeypatch.setenv("HERMES_HOME", str(home))
    (home / "config.yaml").write_text("skills:\n  auto_load: []\n", encoding="utf-8")
    install_eda_profile()

    external_root = tmp_path / "external"
    ext_skill = _make_external_skill(
        external_root,
        "emi-audit",
        fm_name="emi-audit",
        description="Audit PCB stackup for EMI compliance.",
        body="# EMI Audit v1\n",
    )

    first = dispatch_add_skill_command(str(ext_skill / "SKILL.md"))
    assert "Added external skill 'emi-audit'" in first

    # Edit external skill and re-run /add_skill with custom stage/tool: should update in place, no duplicate rows.
    (ext_skill / "SKILL.md").write_text(
        "---\nname: emi-audit\ndescription: Audit PCB stackup for EMI compliance.\n---\n\n# EMI Audit v2\n",
        encoding="utf-8",
    )
    second = dispatch_add_skill_command(f'{ext_skill} --stage "EMI pre-compliance" --tool emi_checker')
    assert "Updated external skill 'emi-audit'" in second
    assert "# EMI Audit v2" in (home / "skills" / "eda" / "emi-audit" / "SKILL.md").read_text(encoding="utf-8")

    wf_path = home / "skills" / "eda-design-workflow" / "SKILL.md"
    wf_text = wf_path.read_text(encoding="utf-8")
    assert wf_text.count("`emi-audit`") == 1
    assert "| EMI pre-compliance | `emi-audit` | `emi_checker` (via `/emi-audit`) |" in wf_text

    # Re-running setup_eda_profile.install() must preserve the /add_skill workflow row.
    install_eda_profile()
    wf_after_setup = wf_path.read_text(encoding="utf-8")
    assert "| EMI pre-compliance | `emi-audit` | `emi_checker` (via `/emi-audit`) |" in wf_after_setup


def test_list_and_remove_external_skill(tmp_path, monkeypatch):
    home = tmp_path / "profile"
    home.mkdir()
    monkeypatch.setenv("HERMES_HOME", str(home))

    ext_skill = _make_external_skill(tmp_path / "outside", "bom-costing", fm_name="bom-costing")
    dispatch_add_skill_command(f'"{ext_skill}" --stage "BOM cost check"')

    listed = dispatch_add_skill_command("--list")
    assert "bom-costing" in listed
    assert "BOM cost check" in listed

    removed = dispatch_add_skill_command("--remove bom-costing")
    assert "Removed external skill 'bom-costing'" in removed
    assert not (home / "skills" / "eda" / "bom-costing").exists()
    wf_text = (home / "skills" / "eda-design-workflow" / "SKILL.md").read_text(encoding="utf-8")
    assert "`bom-costing`" not in wf_text

    assert "No external skills have been added" in dispatch_add_skill_command("--list")
    ok, msg = remove_external_skill("bom-costing", home_override=home)
    assert not ok and "was not added via /add_skill" in msg


def test_add_skill_error_handling(tmp_path, monkeypatch):
    home = tmp_path / "profile"
    home.mkdir()
    monkeypatch.setenv("HERMES_HOME", str(home))

    assert "Usage:" in dispatch_add_skill_command("")
    assert "Usage:" in dispatch_add_skill_command("--help")
    assert "does not exist" in dispatch_add_skill_command(str(tmp_path / "missing-skill"))

    empty_dir = tmp_path / "no-skill-md"
    empty_dir.mkdir()
    assert "No SKILL.md found" in dispatch_add_skill_command(str(empty_dir))

    bad_name_dir = _make_external_skill(tmp_path / "bad", "bad", fm_name="../escape")
    assert "Invalid skill name" in dispatch_add_skill_command(str(bad_name_dir))

    assert "Unknown option" in dispatch_add_skill_command(f"{empty_dir} --bogus")

    # Guard against copying an already-installed skill onto itself.
    valid = _make_external_skill(tmp_path / "valid", "rf-match", fm_name="rf-match")
    res = add_external_skill(str(valid), home_override=home)
    assert "already at the target destination" in dispatch_add_skill_command(str(res.dest_dir))


def test_add_skill_command_registry_cli_and_tui_gateway_wiring(tmp_path, monkeypatch):
    from cli import HermesCLI
    from tui_gateway import server

    assert any(c.name == "add_skill" for c in COMMAND_REGISTRY)
    assert resolve_command("add_skill").name == "add_skill"
    assert resolve_command("add-skill").name == "add_skill"
    assert HermesCLI._slash_handler("add_skill") == ("_handle_add_skill_command", True)

    home = tmp_path / "profile"
    home.mkdir()
    monkeypatch.setenv("HERMES_HOME", str(home))
    ext_skill = _make_external_skill(tmp_path / "ext", "dfm-check", fm_name="dfm-check")

    resp = server._methods["command.dispatch"]("req-1", {"name": "add_skill", "arg": str(ext_skill)})
    assert resp["result"]["type"] == "exec"
    assert "Added external skill 'dfm-check'" in resp["result"]["output"]
    assert (home / "skills" / "eda" / "dfm-check" / "SKILL.md").is_file()
