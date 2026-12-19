<p align="center">
  <img src="assets/agent-eda-wordmark.png" alt="Agent-EDA" width="100%">
</p>

# Agent-EDA

An electronics design agent by **BoltzPCB**.

Agent-EDA provides an interactive `eda` CLI and dashboard for circuit design,
component research, KiCad library generation, schematic capture, simulation,
firmware handoff, and PCB layout.

[Prerequisites](#prerequisites) · [Installation](#installation) · [First steps](#first-steps) · [Commands](#commands) · [Updates](#updates) · [Troubleshooting](#troubleshooting)


## Prerequisites

| Requirement | Notes |
|---|---|
| Git | Any recent version |
| KiCad 10 | Schematic / library / PCB tools only. `kicad-cli` on PATH |
| Provider account | API key or subscription — configured via `eda model` after setup |
- Windows: PowerShell 5.1 or newer; long paths may need to be enabled (see [Troubleshooting](#troubleshooting))
- Linux / macOS / WSL2: bash

### Install prerequisites

**Windows** (winget)

```powershell
winget install -e --id Git.Git
winget install -e --id KiCad.KiCad
```

**macOS** (Homebrew)

```bash
brew install git
brew install --cask kicad
```

**Ubuntu / Debian**

```bash
sudo apt update
sudo apt install -y git kicad
```

**Fedora**

```bash
sudo dnf install -y git kicad
```

> Distro and winget repositories may lag behind the current KiCad release.
> For KiCad 10 exactly, use the packages at [kicad.org/download](https://www.kicad.org/download/).


## Installation

### Linux, macOS, and WSL2

**1. Clone and run setup**

```bash
git clone https://github.com/boltzeda/agent_eda.git
cd agent_eda
bash ./setup-hermes.sh
```

**2. Open a new terminal, then**

```bash
eda model   # choose provider, enter API key
eda         # start the CLI
```

### Windows

**1. Clone and run setup (PowerShell)**

```powershell
git clone https://github.com/boltzeda/agent_eda.git
cd agent_eda
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-hermes.ps1
```

**2. Open a new PowerShell window, then**

```powershell
eda model
eda
```

The same setup line works from Command Prompt; reopen the window afterward so
it receives the updated User PATH.

### What setup installs

| Component | Location |
|---|---|
| Pinned runtime — Python, uv, Node.js, pnpm, ffmpeg, ripgrep, just, Chromium, cua-driver | `~/.agent_eda/tools` · `%LOCALAPPDATA%\agent-eda\tools` |
| 12 isolated EDA tool environments | `tools/tool_environments/` in the checkout |
| Firmware toolchain — Arduino CLI, AVR core, avr8js | `tools/tool_environments/firmware_workflow/` |
| `eda` / `hermes` launchers | `~/.local/bin` · `%LOCALAPPDATA%\agent-eda\bin`, added to PATH |
| 9 EDA tool plugins — registered **and enabled** | profile `plugins/` folder |
| Bundled skills + BoltzPCB persona | profile `skills/`, `SOUL.md` |
| Update channel `main` | profile `config.yaml` |

Profile home: `~/.agent_eda` (Linux / macOS) · `%LOCALAPPDATA%\agent-eda`
(Windows). Rerunning setup is safe — unchanged components are reused.

### Activate in an existing shell

```bash
source ./activate    # Linux / macOS / WSL2
```

```powershell
. .\activate.ps1     # Windows
```

Required before running repository scripts manually, e.g.
`python -m tools.setup_tool_environments.py`.

### Tool environment repair

```bash
python3 tools/setup_tool_environments.py                                 # all tools
python3 tools/setup_tool_environments.py --tool pcb_workflow             # one tool
python3 tools/setup_tool_environments.py --tool kicad_schematic_generate --recreate
```

Tool environments use Python 3.12 — the schematic generator requires it.

## First steps

1. Run `eda model` and choose a provider and model. Agent-EDA does not require
   external portal login.
2. Start the CLI with `eda`; use `/help`, `/model`, and `/skills` inside it.
3. Describe the circuit and its constraints. Agent-EDA will clarify
   requirements, pins, interfaces, and package variants before generation.
4. For a complete design, the preferred sequence is: requirements and pin
   review → symbol/footprint verification → schematic → ERC and circuit
   simulation → placement and layout → routing and final checks. Placement is
   reviewed before routing; any skipped stage is reported as unverified.
5. Keep the KiCad project, generated libraries, simulation results, and design
   records together in the project directory.

Example request:

```text
Design a 12 V to 5 V LM2596 buck converter. Verify the package, symbols,
footprints, feedback network, simulation assumptions, and PCB constraints before
generating the KiCad schematic and two-layer board.
```

## Commands

| Command | Purpose |
|---|---|
| `eda` | Start the interactive Agent-EDA CLI |
| `eda model` | Select or authenticate a provider and model |
| `eda status` | Show runtime, provider, profile, and tool status |
| `eda --status` | Compatibility alias for `eda status` |
| `eda dashboard` | Build/serve the web dashboard |
| `eda doctor` | Diagnose installation and environment problems |
| `eda update` | Update the checkout from Agent-EDA `origin` |
| `eda setup` | Run setup and dependency checks |
| `/help` | Show in-session commands |
| `/model` | Change provider/model during a session |
| `/skills` | Browse available skills |
| `/update` | Update from inside an active CLI session |

`/update` is an in-session command. In a normal terminal use `eda update`; do
not type `eda /update`.

## Updates

Agent-EDA is updated from its GitHub repository:

```bash
git status
eda update
```

Setup records this install's update channel as **main**, so `eda update`
fetches and applies the latest commit on `main` — no release wait, no manual
`git pull`. To follow published releases instead, switch channels with
`eda update --set-channel stable` (and back with `--set-channel main`); the
choice is stored per install in the profile's `config.yaml` and setup never
overrides it.

The updater preserves `.agent_eda` profile data and rebuilds generated assets
when the checkout changes. If the checkout came from an older pinned-release
layout and cannot fast-forward to the current Agent-EDA history, make a fresh clone
instead of merging unrelated histories.

Hermes remains a reviewed upstream source. A Hermes update is not installed
automatically: fetch it, inspect the diff, reconcile Agent-EDA patches, run the
qualification checks, and then publish a tested Agent-EDA commit.

## Troubleshooting

**`eda` is not found.** Activate the checkout in the current terminal with
`source ./activate` (PowerShell: `. .\activate.ps1`), or add the installer's
bin directory to PATH and open a new terminal.

If Windows setup succeeded but `eda` is still not found in PowerShell, run
`$env:Path += ";$env:LOCALAPPDATA\agent-eda\bin"` to update the current session's PATH.

**Setup appears stuck.** The first setup provisions Python, Node, pnpm, and
tool environments. Allow several minutes and rerun the setup command if it was
interrupted.

**A provider does not respond.** Run `eda model`, select a configured provider,
and check `eda status`. Agent-EDA does not require external portal authentication.

**The dashboard port is busy.** Start it on another port, for example
`eda dashboard --port 9120`, or stop the process currently listening on the
reported port.

**A KiCad tool fails to import.** Rebuild its isolated environment with
`python3 tools/setup_tool_environments.py --tool TOOL --recreate`, then rerun
the tool's doctor or entrypoint check.

## License

Agent-EDA product changes are released under the MIT License. See [LICENSE](LICENSE).
The repository also contains upstream Hermes-derived code and third-party
components; retain their notices and consult the relevant package licenses.
