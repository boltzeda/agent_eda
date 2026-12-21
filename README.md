<p align="center">
  <img src="assets/agent-eda-wordmark.png" alt="Agent-EDA" width="100%">
</p>

# Agent-EDA

An electronics design agent by **BoltzPCB**.

Agent-EDA provides an interactive `eda` CLI and dashboard for circuit design,
component research, KiCad library generation, schematic capture, simulation,
firmware handoff, and PCB layout.

[Prerequisites](#prerequisites) · [Installation](#installation) · [First steps](#first-steps) · [BoltzPCB models](#boltzpcb-hosted-models) · [Commands](#commands) · [Updates](#updates) · [Troubleshooting](#troubleshooting)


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
after installing the git and kicad check whether prerequisties are installed by running
```powershell
 git --version
 kicad-cli --version
 ```
 if **kicad-cli --version** prints error then run the following command after installing the kicad this should print the kicad version which you installed
```powershell
$kicad = (Get-ChildItem -Path "C:\Program Files\KiCad", "$env:LOCALAPPDATA\Programs\KiCad" -Filter "kicad-cli.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1).DirectoryName
if ($kicad) {
    [Environment]::SetEnvironmentVariable("Path", "$([Environment]::GetEnvironmentVariable('Path', 'User'));$kicad", "User")
    $env:Path += ";$kicad"
    kicad-cli --version
} else {
    Write-Output "KiCad folder not found in standard locations."
}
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

### Verify

```bash
eda doctor           # reports installation problems
eda status           # runtime, provider, profile, and tool status
eda plugins list     # the nine EDA plugins, all enabled
kicad-cli version    # KiCad reachable (required for schematic/PCB tools)
```

## BoltzPCB hosted models

Agent-EDA can run on BoltzPCB's hosted models — deepseek, Qwen, listed live from the gateway.

1. Get an API key at [boltzpcb](https://boltzpcb.com/).
2. `eda model` choose the boltzpcb hosted model and paste the key at the hidden prompt `skip the url` and choose the model you need from the listed one.
   The key is validated against the auth service **and** the model gateway
   before it is saved.
3. Start a new `eda` session — the models appear in `/model` and are set as
   the default.

| Command | Purpose |
|---|---|
| `eda model` | choose boltz pcb hosted model and choose models frm the lsited models if want to replace the key follow the same steps|

## Session video (`/showcase`)

Generate a narrated walkthrough video of a design session — 16:9 1080p MP4
with voiceover and burned-in captions, rendered locally from the session's
KiCad and design artifacts.

```
/showcase                # asks for scope and duration
/showcase focus on the buck converter ripple and the 3D routing view
```

| Prompt | Choices |
|---|---|
| Scope | Recent experiment · whole chat · specific project |
| Duration | ~30 s · ~60 s · ~90–120 s · auto-fit |

Aliases: `/video`, `/reel`.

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
| `eda plugins list` | Show installed plugins and their enabled state |
| `/help` | Show in-session commands |
| `/model` | Change provider/model during a session |
| `/skills` | Browse available skills |
| `/showcase` | Generate a narrated 1080p video walkthrough of this session (`/video`, `/reel`) |
| `/update` | Update from inside an active CLI session |

`/update` is an in-session command. In a normal terminal use `eda update`; do
not type `eda /update`.

## Updates

Agent-EDA is updated from its GitHub repository:

```bash
git status
eda update
```

## Troubleshooting

### Setup

**`WinError 206` / "path too long" during setup (Windows).** Enable long paths
in an **admin** PowerShell, restart Windows, rerun setup:

```powershell
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled -Value 1 -PropertyType DWORD -Force
```

**`activate.ps1` blocked — "running scripts is disabled".** Use the
`-ExecutionPolicy Bypass` flag shown in Installation, or
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` for the current
session.

**Setup interrupted ("finishing an interrupted setup/update").** Rerun the
same command — setup and `eda update` both complete the work still owed.

**`ModuleNotFoundError: No module named 'ruamel'` when running a repo script.**
The system Python lacks the runtime's dependencies. Activate the checkout
first (`source ./activate` / `. .\activate.ps1`) and run scripts with that
`python`. Setup itself already uses the correct interpreter.

### `eda` command

**`eda` is not found.** Open a new terminal (setup registers PATH for new
windows only). In the current Windows PowerShell session:
`$env:Path += ";$env:LOCALAPPDATA\agent-eda\bin"`. In an existing Linux shell:
`source ./activate`.

**CLI shows "Agent-EDA has been suspended".** Ctrl+Z paused the process —
resume with `fg`.

### Tools and plugins

**Plugin "not found", or tools "deferred to the next session".** Check
`eda plugins list`; enable with `eda plugins enable NAME`. Tool surfaces are
fixed when a session starts — always open a **new** `eda` session after
installing or enabling; a running chat never gains tools mid-session.

**`SKILL.md not found` while loading a plugin.** Rerun setup, or after
activating: `python -m tools.install_tool_plugins` — it ships each adapter's
skill folder.

**KiCad tool fails to import.** Rebuild its environment:
`python3 tools/setup_tool_environments.py --tool TOOL --recreate`.

**`kicad-cli` not found.** Install KiCad 10 and confirm `kicad-cli version`
prints. Without it, schematic/library/PCB tools cannot run.

### Updates

**`eda update` says "nothing to update to" / holds at one commit.** The
install tracks the stable release channel. Switch to commit-following with
`eda update --set-channel main`.

**"~1 user-modified (kept)" during skill sync.** Informational — your edited
skills were preserved. Inspect with `hermes skills list-modified`.

### Dashboard

**Dashboard port busy (`BACKEND_PORT_IN_USE`).** Another process holds the
port: `eda dashboard --port 9120` (or `--port 0` for a free port), or stop the
process listening on 9119.

**Dashboard shows an old UI after updating.** Restart `eda dashboard`. If
still stale, rebuild the frontend and start it again:
`source ./activate` then `pnpm --dir web run build`.

### Providers

**`storage_unavailable` at startup.** No model is configured yet — run
`eda model`, pick a provider, then restart.

**Boltzpcb login** if key is expired — request a fresh key at
[boltzpcb](https://boltzpcb.com/) and run
`eda model` again.

## License

Agent-EDA product changes are released under the MIT License. See [LICENSE](LICENSE).
The repository also contains upstream Hermes-derived code and third-party
components; retain their notices and consult the relevant package licenses.
