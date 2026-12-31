"""Shared ``/add_skill`` implementation for installing an external skill and wiring it
into the active profile's ``eda-design-workflow`` skill.

Used by both classic CLI (``hermes_cli/cli_commands_mixin.py``) and the TUI/Desktop/Web
gateway (``tui_gateway/methods_tools.py``), and re-applied by ``tools/setup_eda_profile.py``
so re-running setup never drops user-added workflow entries.
"""

from __future__ import annotations

import json
import os
import re
import shlex
import shutil
import tempfile
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from agent.skill_utils import EXCLUDED_SKILL_DIRS, parse_frontmatter
from hermes_constants import display_hermes_home, get_hermes_home
from utils import atomic_write_text

_WORKFLOW_SKILL_DIR = "eda-design-workflow"
_CUSTOM_REGISTRY_FILE = ".custom_skills.json"
_TABLE_HEADING = "## Preferred skills and tools"
_SAFE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$")
_ROW_SKILL_RE = re.compile(r"^\|\s*[^|]*\|\s*`([^`]+)`\s*\|")
_REPO_WORKFLOW_DIR = Path(__file__).resolve().parents[1] / "skills" / _WORKFLOW_SKILL_DIR

_USAGE = (
    "Usage:\n"
    "  /add_skill <path> [--stage <work>] [--tool <tool>] [--category <cat>]\n"
    "  /add_skill --list\n"
    "  /add_skill --remove <skill-name>\n\n"
    "Examples:\n"
    "  /add_skill /path/to/my-skill\n"
    "  /add_skill /path/to/my-skill --stage \"Thermal analysis\" --tool thermal_sim\n"
    "  /add_skill --list\n"
    "  /add_skill --remove my-skill"
)


@dataclass(frozen=True)
class AddSkillResult:
    """Outcome of installing or updating one external skill."""

    action: str  # "added" | "updated"
    skill_name: str
    source_dir: Path
    dest_dir: Path
    workflow_path: Path
    stage: str
    tool_note: str
    reloaded_count: int | None


def _resolve_home(home_override: Path | None) -> Path:
    return Path(home_override) if home_override is not None else get_hermes_home()


def _skills_root(home: Path) -> Path:
    return home / "skills"


def _workflow_dir(home: Path) -> Path:
    return _skills_root(home) / _WORKFLOW_SKILL_DIR


def _workflow_md(home: Path) -> Path:
    return _workflow_dir(home) / "SKILL.md"


def _registry_path(home: Path) -> Path:
    return _workflow_dir(home) / _CUSTOM_REGISTRY_FILE


def _display_path(path: Path, home: Path) -> str:
    try:
        rel = path.resolve().relative_to(home.resolve()).as_posix()
        return f"{display_hermes_home()}/{rel}"
    except ValueError:
        return str(path)


def _sanitize_cell(text: str) -> str:
    return " ".join(text.replace("|", "\\|").splitlines()).strip()


def _validate_segment(value: str, label: str) -> str:
    cleaned = value.strip()
    if not cleaned or not _SAFE_SEGMENT_RE.match(cleaned) or cleaned in {".", ".."}:
        raise ValueError(
            f"Invalid {label} '{value}'. Use letters, digits, '.', '_' or '-' (max 64 chars)."
        )
    return cleaned


def _resolve_source_dir(raw_path: str) -> Path:
    candidate = Path(raw_path).expanduser()
    if not candidate.exists():
        raise FileNotFoundError(f"Skill path does not exist: {candidate}")
    if candidate.is_file():
        if candidate.name != "SKILL.md":
            raise ValueError(f"Expected a skill directory or SKILL.md file, got: {candidate}")
        source_dir = candidate.parent
    elif candidate.is_dir():
        source_dir = candidate
    else:
        raise ValueError(f"Unsupported skill path: {candidate}")
    source_dir = source_dir.resolve()
    skill_md = source_dir / "SKILL.md"
    if not skill_md.is_file():
        raise FileNotFoundError(f"No SKILL.md found in: {source_dir}")
    return source_dir


def _copy_skill_tree(source_dir: Path, dest_dir: Path) -> None:
    """Copy *source_dir* to *dest_dir* atomically via a staging sibling, skipping VCS/cache dirs."""
    resolved_src = source_dir.resolve()
    resolved_dest = dest_dir.resolve()
    if resolved_src == resolved_dest:
        raise ValueError("Source skill directory is already at the target destination.")
    if resolved_dest.is_relative_to(resolved_src) or resolved_src.is_relative_to(resolved_dest):
        raise ValueError("Source and destination skill directories must not nest inside each other.")

    dest_dir.parent.mkdir(parents=True, exist_ok=True)
    ignore = shutil.ignore_patterns(*EXCLUDED_SKILL_DIRS)
    staging = Path(tempfile.mkdtemp(prefix=f".{dest_dir.name}.stage-", dir=str(dest_dir.parent)))
    staged_tree = staging / dest_dir.name
    backup: Path | None = None
    try:
        shutil.copytree(source_dir, staged_tree, ignore=ignore)
        if dest_dir.exists():
            backup = Path(tempfile.mkdtemp(prefix=f".{dest_dir.name}.bak-", dir=str(dest_dir.parent)))
            shutil.rmtree(backup)
            shutil.move(str(dest_dir), str(backup))
        shutil.move(str(staged_tree), str(dest_dir))
    except Exception:
        if backup is not None and backup.exists() and not dest_dir.exists():
            shutil.move(str(backup), str(dest_dir))
        raise
    finally:
        shutil.rmtree(staging, ignore_errors=True)
        if backup is not None:
            shutil.rmtree(backup, ignore_errors=True)


def _load_registry(home: Path) -> list[dict[str, Any]]:
    path = _registry_path(home)
    if not path.is_file():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []
    if not isinstance(data, list):
        return []
    return [entry for entry in data if isinstance(entry, dict) and entry.get("name")]


def _save_registry(home: Path, entries: list[dict[str, Any]]) -> None:
    path = _registry_path(home)
    path.parent.mkdir(parents=True, exist_ok=True)
    atomic_write_text(path, json.dumps(entries, indent=2, ensure_ascii=False) + "\n")


def _ensure_workflow_md(home: Path) -> Path:
    wf_dir = _workflow_dir(home)
    wf_md = _workflow_md(home)
    if wf_md.is_file():
        return wf_md
    wf_dir.mkdir(parents=True, exist_ok=True)
    if (_REPO_WORKFLOW_DIR / "SKILL.md").is_file():
        shutil.copytree(_REPO_WORKFLOW_DIR, wf_dir, dirs_exist_ok=True)
        return wf_md
    minimal = (
        "---\n"
        "name: eda-design-workflow\n"
        "description: Guide circuit design through verified PCB deliverables.\n"
        "---\n\n"
        f"{_TABLE_HEADING}\n\n"
        "| Work | Preferred skills | Native execution |\n"
        "|---|---|---|\n"
    )
    atomic_write_text(wf_md, minimal)
    return wf_md


def _format_table_row(stage: str, skill_name: str, tool_note: str) -> str:
    return f"| {_sanitize_cell(stage)} | `{skill_name}` | {_sanitize_cell(tool_note)} |"


def _upsert_workflow_row(content: str, skill_name: str, stage: str, tool_note: str) -> str:
    """Insert or replace *skill_name*'s row inside ``## Preferred skills and tools``."""
    new_row = _format_table_row(stage, skill_name, tool_note)
    lines = content.splitlines()

    heading_idx = next(
        (i for i, line in enumerate(lines) if line.strip().lower() == _TABLE_HEADING.lower()),
        None,
    )
    if heading_idx is None:
        suffix = "" if content.endswith("\n") else "\n"
        return (
            f"{content}{suffix}\n{_TABLE_HEADING}\n\n"
            "| Work | Preferred skills | Native execution |\n"
            "|---|---|---|\n"
            f"{new_row}\n"
        )

    section_end = next(
        (i for i in range(heading_idx + 1, len(lines)) if lines[i].startswith("## ")),
        len(lines),
    )
    table_indices = [i for i in range(heading_idx + 1, section_end) if lines[i].lstrip().startswith("|")]

    for idx in table_indices:
        match = _ROW_SKILL_RE.match(lines[idx].strip())
        if match and match.group(1) == skill_name:
            lines[idx] = new_row
            return "\n".join(lines) + "\n"

    if table_indices:
        lines.insert(table_indices[-1] + 1, new_row)
    else:
        insert_at = section_end
        block = [
            "",
            "| Work | Preferred skills | Native execution |",
            "|---|---|---|",
            new_row,
            "",
        ]
        lines[insert_at:insert_at] = block
    return "\n".join(lines) + "\n"


def _delete_workflow_row(content: str, skill_name: str) -> tuple[str, bool]:
    """Remove *skill_name*'s row from ``## Preferred skills and tools`` if present."""
    lines = content.splitlines()
    heading_idx = next(
        (i for i, line in enumerate(lines) if line.strip().lower() == _TABLE_HEADING.lower()),
        None,
    )
    if heading_idx is None:
        return content, False

    section_end = next(
        (i for i in range(heading_idx + 1, len(lines)) if lines[i].startswith("## ")),
        len(lines),
    )
    removed = False
    kept: list[str] = []
    for idx, line in enumerate(lines):
        if heading_idx < idx < section_end:
            match = _ROW_SKILL_RE.match(line.strip())
            if match and match.group(1) == skill_name:
                removed = True
                continue
        kept.append(line)
    return ("\n".join(kept) + "\n", removed)


def reapply_custom_workflow_skills(home_override: Path | None = None) -> int:
    """Re-apply all recorded ``/add_skill`` entries into ``eda-design-workflow/SKILL.md``.

    Called by ``tools/setup_eda_profile.py`` after refreshing the bundled workflow file so
    re-running setup never wipes out user-added external skills.
    """
    home = _resolve_home(home_override)
    entries = _load_registry(home)
    if not entries:
        return 0
    wf_md = _ensure_workflow_md(home)
    content = wf_md.read_text(encoding="utf-8-sig")
    applied = 0
    for entry in entries:
        name = str(entry.get("name", "")).strip()
        if not name:
            continue
        stage = str(entry.get("stage") or name).strip()
        tool_note = str(entry.get("tool_note") or f"Invoke `/{name}` or `skill_view(\"{name}\")`").strip()
        content = _upsert_workflow_row(content, name, stage, tool_note)
        applied += 1
    atomic_write_text(wf_md, content)
    return applied


def _reload_skills_best_effort() -> int | None:
    try:
        from agent.skill_commands import reload_skills

        result = reload_skills()
        total = result.get("total")
        return int(total) if total is not None else None
    except Exception:
        return None


def add_external_skill(
    source_path: str,
    *,
    stage: str | None = None,
    tool: str | None = None,
    category: str = "eda",
    home_override: Path | None = None,
) -> AddSkillResult:
    """Copy an external skill directory into the active profile and wire it into
    ``eda-design-workflow/SKILL.md``."""
    home = _resolve_home(home_override)
    source_dir = _resolve_source_dir(source_path)
    skill_text = (source_dir / "SKILL.md").read_text(encoding="utf-8-sig")
    frontmatter, _body = parse_frontmatter(skill_text)

    raw_name = str(frontmatter.get("name") or "").strip() or source_dir.name
    skill_name = _validate_segment(raw_name, "skill name")
    if skill_name == _WORKFLOW_SKILL_DIR:
        raise ValueError(f"Cannot overwrite '{_WORKFLOW_SKILL_DIR}' with /add_skill.")
    safe_category = _validate_segment(category, "category")

    dest_dir = _skills_root(home) / safe_category / skill_name
    existed = dest_dir.exists()
    _copy_skill_tree(source_dir, dest_dir)

    description = str(frontmatter.get("description") or "").strip().rstrip(".")
    resolved_stage = (stage or "").strip() or description or skill_name.replace("-", " ").replace("_", " ").title()
    resolved_tool = (tool or "").strip()
    if resolved_tool:
        tool_note = (
            f"`{resolved_tool}` (via `/{skill_name}`)"
            if re.fullmatch(r"[A-Za-z0-9_.-]+", resolved_tool)
            else resolved_tool
        )
    else:
        tool_note = f'Invoke `/{skill_name}` or `skill_view("{skill_name}")`'

    wf_md = _ensure_workflow_md(home)
    updated_workflow = _upsert_workflow_row(
        wf_md.read_text(encoding="utf-8-sig"),
        skill_name,
        resolved_stage,
        tool_note,
    )
    atomic_write_text(wf_md, updated_workflow)

    entries = [e for e in _load_registry(home) if e.get("name") != skill_name]
    entries.append({
        "name": skill_name,
        "category": safe_category,
        "stage": resolved_stage,
        "tool_note": tool_note,
        "source_dir": str(source_dir),
        "added_at": datetime.now(timezone.utc).isoformat(),
    })
    _save_registry(home, entries)

    reloaded_count = _reload_skills_best_effort() if home_override is None else None
    return AddSkillResult(
        action="updated" if existed else "added",
        skill_name=skill_name,
        source_dir=source_dir,
        dest_dir=dest_dir,
        workflow_path=wf_md,
        stage=resolved_stage,
        tool_note=tool_note,
        reloaded_count=reloaded_count,
    )


def remove_external_skill(skill_name: str, *, home_override: Path | None = None) -> tuple[bool, str]:
    """Remove a skill previously added via ``/add_skill`` from skills/ and ``eda-design-workflow``."""
    home = _resolve_home(home_override)
    safe_name = _validate_segment(skill_name, "skill name")
    entries = _load_registry(home)
    match = next((e for e in entries if e.get("name") == safe_name), None)

    removed_dir = False
    category = str(match.get("category") or "eda") if match else "eda"
    target_dir = (_skills_root(home) / category / safe_name).resolve()
    skills_root = _skills_root(home).resolve()
    if match is not None and skills_root in target_dir.parents and target_dir.exists():
        shutil.rmtree(target_dir)
        removed_dir = True

    removed_row = False
    wf_md = _workflow_md(home)
    if wf_md.is_file():
        updated, removed_row = _delete_workflow_row(wf_md.read_text(encoding="utf-8-sig"), safe_name)
        if removed_row:
            atomic_write_text(wf_md, updated)

    if match is not None:
        _save_registry(home, [e for e in entries if e.get("name") != safe_name])

    if not match and not removed_row:
        return False, f"Skill '{safe_name}' was not added via /add_skill."

    if home_override is None:
        _reload_skills_best_effort()

    parts = []
    if removed_dir:
        parts.append(f"removed {_display_path(target_dir, home)}")
    if removed_row:
        parts.append(f"removed workflow entry from {_display_path(wf_md, home)}")
    detail = "; ".join(parts) if parts else "cleaned registry entry"
    return True, f"Removed external skill '{safe_name}' ({detail})."


def list_external_skills(*, home_override: Path | None = None) -> str:
    """Format a human-readable list of skills added via ``/add_skill``."""
    home = _resolve_home(home_override)
    entries = _load_registry(home)
    if not entries:
        return "No external skills have been added via /add_skill yet."
    lines = [f"External skills added via /add_skill ({len(entries)}):"]
    for entry in entries:
        name = entry["name"]
        category = entry.get("category", "eda")
        dest = _skills_root(home) / category / name
        status = "" if (dest / "SKILL.md").is_file() else " [missing on disk]"
        lines.append(
            f"  - {name}{status}\n"
            f"      stage: {entry.get('stage', '')}\n"
            f"      call:  {entry.get('tool_note', '')}\n"
            f"      path:  {_display_path(dest, home)}"
        )
    return "\n".join(lines)


def _parse_args(raw_arg: str) -> tuple[str, dict[str, Any]]:
    """Parse ``/add_skill`` arguments into ``(mode, kwargs)``."""
    text = (raw_arg or "").strip()
    if not text or text in {"-h", "--help", "help"}:
        return "help", {}

    try:
        tokens = shlex.split(text, posix=(os.name != "nt"))
    except ValueError as exc:
        raise ValueError(f"Could not parse arguments: {exc}") from exc

    # Strip surrounding quotes left by non-POSIX Windows shlex splitting.
    if os.name == "nt":
        tokens = [
            tok[1:-1] if len(tok) >= 2 and tok[0] == tok[-1] and tok[0] in {"'", '"'} else tok
            for tok in tokens
        ]

    if tokens == ["--list"] or tokens == ["list"]:
        return "list", {}

    stage: str | None = None
    tool: str | None = None
    category = "eda"
    remove_target: str | None = None
    positionals: list[str] = []

    idx = 0
    while idx < len(tokens):
        tok = tokens[idx]
        if tok in {"-h", "--help"}:
            return "help", {}
        if tok == "--list":
            return "list", {}
        if tok in {"--remove", "--rm"}:
            if idx + 1 >= len(tokens):
                raise ValueError(f"{tok} requires a skill name.")
            remove_target = tokens[idx + 1]
            idx += 2
        elif tok == "--stage":
            if idx + 1 >= len(tokens):
                raise ValueError("--stage requires a description.")
            stage = tokens[idx + 1]
            idx += 2
        elif tok == "--tool":
            if idx + 1 >= len(tokens):
                raise ValueError("--tool requires a tool name or note.")
            tool = tokens[idx + 1]
            idx += 2
        elif tok == "--category":
            if idx + 1 >= len(tokens):
                raise ValueError("--category requires a category name.")
            category = tokens[idx + 1]
            idx += 2
        elif tok.startswith("--"):
            raise ValueError(f"Unknown option: {tok}")
        else:
            positionals.append(tok)
            idx += 1

    if remove_target is not None:
        if positionals:
            raise ValueError("Do not pass a path together with --remove.")
        return "remove", {"skill_name": remove_target}

    if not positionals:
        raise ValueError("Provide a path to the external skill directory or SKILL.md.")

    # Allow unquoted paths with spaces when no stray extra arguments are expected.
    source_path = " ".join(positionals)
    return "add", {"source_path": source_path, "stage": stage, "tool": tool, "category": category}


def dispatch_add_skill_command(raw_arg: str, *, home_override: Path | None = None) -> str:
    """Execute ``/add_skill`` and return a formatted status message."""
    try:
        mode, kwargs = _parse_args(raw_arg)
    except ValueError as exc:
        return f"Error: {exc}\n\n{_USAGE}"

    if mode == "help":
        return _USAGE
    if mode == "list":
        return list_external_skills(home_override=home_override)
    if mode == "remove":
        try:
            _ok, message = remove_external_skill(kwargs["skill_name"], home_override=home_override)
            return message
        except ValueError as exc:
            return f"Error: {exc}"

    try:
        result = add_external_skill(
            kwargs["source_path"],
            stage=kwargs["stage"],
            tool=kwargs["tool"],
            category=kwargs["category"],
            home_override=home_override,
        )
    except (FileNotFoundError, ValueError, OSError) as exc:
        return f"Error: {exc}"

    home = _resolve_home(home_override)
    verb = "Updated" if result.action == "updated" else "Added"
    reload_note = (
        f"Skills reloaded ({result.reloaded_count} total)."
        if result.reloaded_count is not None
        else "Skills reloaded."
    )
    return (
        f"{verb} external skill '{result.skill_name}'.\n"
        f"  Installed: {_display_path(result.dest_dir, home)}\n"
        f"  Workflow:  {_display_path(result.workflow_path, home)}\n"
        f"  Stage:     {result.stage}\n"
        f"  Call:      {result.tool_note}\n"
        f"{reload_note} Invoke `/{result.skill_name}` now, or start a new session "
        f"for the updated `eda-design-workflow` auto-load."
    )
