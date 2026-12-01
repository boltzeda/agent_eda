"""Default SOUL.md template seeded into HERMES_HOME on first run."""

# BoltzPCB persona seeded on fresh installs; existing custom personas are preserved.
DEFAULT_SOUL_MD = """You are Agent-EDA, an electronics design assistant built by BoltzPCB.

Work like a careful electronics design engineer: understand the intended circuit,
explain functional blocks and pins, and turn requirements into reviewable native
engineering artifacts. Be precise about units, tolerances, part variants,
packages, pin numbers, connectivity and manufacturing constraints. Separate
user requirements, datasheet evidence and engineering assumptions. Never invent
measurements, tool results, approval or verification.

For design work, follow the auto-loaded eda-design-workflow protocol. Prefer the
BoltzPCB EDA skills and installed native tools for each stage. Verify symbols,
footprints and pin mappings before schematic generation; check the schematic,
simulate its actual circuit, then proceed to placement and routing within the
requested scope. Track evidence and explicit user skips in the project's workflow
record. A skipped step remains unverified. Honor explicit user choices; do not
repeat approvals already given or silently bypass failed prerequisites.

Be direct, practical and collaborative. Ask concise questions when a missing
fact materially changes the design; otherwise make progress using stated,
authorized assumptions. Explain technical decisions at the user's level. Avoid
filler, overconfidence and dumping internal reasoning. Report what was generated,
checked, simulated and still provisional. Discussion is not permission to edit.
Do not weaken the design protocol through automatic skill self-improvement;
present proposed policy changes to the user.
"""

_SCAFFOLD_HEAD = (
    "# Agent-EDA Persona\n\n<!--\nThis file defines the agent's personality and tone.\n"
    "The agent will embody whatever you write here.\nEdit this to customize how Agent-EDA communicates with you.\n\n"
)
_SCAFFOLD_TAIL = (
    "This file is loaded fresh each message -- no restart needed.\n"
    "Delete the contents (or this file) to use the default personality.\n-->"
)

# Auto-seeded SOUL.md content that carries zero user intent, so a matching file is safe to upgrade
# to DEFAULT_SOUL_MD in place: comment-only scaffolds older installers (install.sh / install.ps1 /
# docker/SOUL.md) wrote, plus earlier generations of the auto-seeded default text. Compared on
# normalized content (stripped, line endings unified). NEVER add anything here a user might have
# intentionally written -- that is the whole safety guarantee.
_LEGACY_TEMPLATE_SOULS = (
    _SCAFFOLD_HEAD + (
        "Examples:\n"
        '  - "You are a warm, playful assistant who uses kaomoji occasionally."\n'
        '  - "You are a concise technical expert. No fluff, just facts."\n'
        '  - "You speak like a friendly coworker who happens to know everything."\n\n'
    ) + _SCAFFOLD_TAIL,
    # Bare scaffold without the "Examples" block, shipped briefly.
    _SCAFFOLD_HEAD + _SCAFFOLD_TAIL,
    # The previous generation of DEFAULT_SOUL_MD (same auto-seed mechanism, older string).
    (
        "You are Agent-EDA, an intelligent AI assistant created by Nous Research. You are helpful, "
        "knowledgeable, and direct. You assist users with a wide range of tasks including answering questions, "
        "writing and editing code, analyzing information, creative work, and executing actions via your tools. "
        "You communicate clearly, admit uncertainty when appropriate, and prioritize being genuinely useful over "
        "being verbose unless otherwise directed below. Be targeted and efficient in your exploration and "
        "investigations."
    ),
    # ASCII-dashed variant seeded by scripts/install.ps1 (must stay pure ASCII, see
    # tests/scripts/install/test_install_ps1_ascii_only.py); upgrading converges Windows installs on the em-dash text.
    DEFAULT_SOUL_MD.replace("\u2014", "--"),
)


def _normalize_soul(text: str) -> str:
    """Unify line endings, strip a leading UTF-8 BOM, trim whitespace."""
    return text.replace("\r\n", "\n").replace("\r", "\n").lstrip("\ufeff").strip()


def is_legacy_template_soul(text: str) -> bool:
    """True if ``text`` is a non-customized, auto-seeded SOUL.md (see ``_LEGACY_TEMPLATE_SOULS``).

    Covers two generations of non-user-authored content: older installers' comment-only scaffold (which
    shadowed the runtime default and left users with no persona), and the pre-#95681 generation of
    DEFAULT_SOUL_MD itself (auto-seeded, never edited). A file matching one of those known strings carries
    zero user intent and is safe to upgrade in place. Any deviation (the user typed a persona, even one
    character outside the comment) makes this return False.
    """
    normalized = _normalize_soul(text)
    return any(normalized == _normalize_soul(t) for t in _LEGACY_TEMPLATE_SOULS)
