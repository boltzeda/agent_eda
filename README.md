<p align="center">
  <img src="assets/banner.png" alt="Agent-EDA" width="100%">
</p>

# Agent-EDA ☤
<p align="center">
  <a href="https://github.com/boltzeda/agent_eda">Agent-EDA</a> | <a href="https://github.com/boltzeda/agent_eda">BoltzPCB</a>
</p>
<p align="center">
  <a href="https://github.com/boltzeda/agent_eda"><img src="https://img.shields.io/badge/Docs-Agent--EDA-BC52FF?style=for-the-badge" alt="Documentation"></a>
  <a href="https://github.com/boltzeda/agent_eda/discussions"><img src="https://img.shields.io/badge/Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord"></a>
  <a href="https://github.com/boltzeda/agent_eda/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License: MIT"></a>
  <a href="https://github.com/boltzeda"><img src="https://img.shields.io/badge/Built%20by-BoltzPCB-blueviolet?style=for-the-badge" alt="Built by BoltzPCB"></a>
  <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/Lang-中文-red?style=for-the-badge" alt="中文"></a>
  <a href="README.ur-pk.md"><img src="https://img.shields.io/badge/Lang-اردو-green?style=for-the-badge" alt="اردو"></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Lang-Español-orange?style=for-the-badge" alt="Español"></a>
</p>

**Agent-EDA is BoltzPCB's electronics design agent.** It provides the interactive `eda` CLI, dashboard, provider integrations, skills, and KiCad-oriented tools for circuit design, simulation, schematic generation, and PCB workflows.

## Repository and upstream policy

Agent-EDA is the product repository. Hermes is retained only as a read-only upstream reference for reviewed updates.

```text
origin
    https://github.com/boltzeda/agent_eda.git
    Agent-EDA's product repository

upstream
    https://github.com/NousResearch/hermes-agent.git
    Hermes reference repository (fetch only; never push here)
```

Configure a checkout with:

```bash
git remote add upstream https://github.com/NousResearch/hermes-agent.git
git remote set-url --push upstream DISABLED
```

Use `origin` for Agent-EDA commits. Use `git fetch upstream` only to review Hermes changes. Agent-EDA upstream updates must be reviewed, reconciled with Agent-EDA changes, tested, and then committed and pushed to `origin`; they are never applied by blindly replacing the Agent-EDA runtime.

Use any supported model provider, including OpenAI, Anthropic, OpenRouter, local endpoints, and custom APIs. Switch providers with `eda model` — no code changes and no provider lock-in.

<table>
<tr><td><b>A real terminal interface</b></td><td>Full TUI with multiline editing, slash-command autocomplete, conversation history, interrupt-and-redirect, and streaming tool output.</td></tr>
<tr><td><b>Lives where you do</b></td><td>Telegram, Discord, Slack, WhatsApp, Signal, and CLI — all from a single gateway process. Voice memo transcription, cross-platform conversation continuity.</td></tr>
<tr><td><b>A closed learning loop</b></td><td>Agent-curated memory with periodic nudges. Autonomous skill creation after complex tasks. Skills self-improve during use. FTS5 session search with LLM summarization for cross-session recall. <a href="https://github.com/plastic-labs/honcho">Honcho</a> dialectic user modeling. Compatible with the <a href="https://agentskills.io">agentskills.io</a> open standard.</td></tr>
<tr><td><b>Scheduled automations</b></td><td>Built-in cron scheduler with delivery to any platform. Daily reports, nightly backups, weekly audits — all in natural language, running unattended.</td></tr>
<tr><td><b>Delegates and parallelizes</b></td><td>Spawn isolated subagents for parallel workstreams. In Desktop, choose their provider, model, and limits under Settings → Model → Subagents, then Apply the complete route. Write Python scripts that call tools via RPC, collapsing multi-step pipelines into zero-context-cost turns.</td></tr>
<tr><td><b>Runs anywhere, not just your laptop</b></td><td>Six built-in terminal backends — local, Docker, SSH, Modal, Daytona, and Vercel Sandbox — plus plugin backends such as Singularity/Apptainer. Daytona and Modal offer serverless persistence — your agent's environment hibernates when idle and wakes on demand, costing nearly nothing between sessions. Run it on a $5 VPS or a GPU cluster.</td></tr>
<tr><td><b>Research-ready</b></td><td>Batch trajectory generation, trajectory compression for training the next generation of tool-calling models.</td></tr>
</table>

---

## Quick Install

### Linux, macOS, WSL2

```bash
git clone https://github.com/boltzeda/agent_eda.git
cd agent_eda
source ./activate
eda model
eda
```

### Windows (native, PowerShell)

> **Heads up:** Native Windows runs Agent-EDA without WSL — CLI, gateway, TUI, and tools all work natively. If you'd rather use WSL2, the Linux/macOS one-liner above works there too. Found a bug? Please [file issues](https://github.com/boltzeda/agent_eda/issues).

Run this in PowerShell:

```powershell
git clone https://github.com/boltzeda/agent_eda.git
cd agent_eda
. .\activate.ps1
eda model
eda
```

The source installer delegates Python 3.14, Node.js, npm, pnpm, ripgrep, FFmpeg,
and Python dependencies to PM. If Git is absent, it stages the verified Git
for Windows archive in the Agent-EDA tool store. It does not replace your system Git.
See the Agent-EDA installer scripts in `scripts/` for the supported installation methods.
for the separate MSIX/App Installer package and its update ownership.

> **Android / Termux:** A signed APT repository is available for aarch64 devices, with a `stable` channel (tagged releases) and a prerelease `canary` channel. The package includes Python, Node.js, and the TUI. Use the [Termux guide](https://github.com/boltzeda/agent_eda/tree/main/website/docs/getting-started/termux), not the desktop/server installer script.
>
> **Windows:** Native Windows is fully supported — the PowerShell one-liner above installs everything. If you'd rather use WSL2, the Linux command works there too. Native Windows state lives under `%LOCALAPPDATA%\agent-eda`; WSL2 state lives under `~/.agent_eda`.

After installation:

```bash
source ~/.bashrc    # reload shell (or: source ~/.zshrc)
eda                 # start chatting!
```

### EDA tool environments

The KiCad, datasheet, model-acquisition, and PCB tools are independent and
each has its own environment under `tools/tool_environments/`. Their tracked
`requirements.txt` manifests are part of this repository; setup recreates the
environments on a new machine (Python 3.12+ is used by default because the
schematic generator depends on `circuit-synth`):

```bash
python3 tools/setup_tool_environments.py
```

Use `--tool NAME` to prepare one tool, and `--recreate` when intentionally
rebuilding that tool. Generated `.venv` directories are machine-local and are
not committed. `eda status` and the compatible shorthand `eda --status` show
the active runtime/provider state.

### Troubleshooting

#### Windows Defender or antivirus flags `uv.exe` as malware

If your antivirus (Bitdefender, Windows Defender, etc.) quarantines `uv.exe` from the Agent-EDA `bin` folder (`%LOCALAPPDATA%\agent-eda\bin\uv.exe`), this is a **false positive**. The file is Astral's `uv` — the Rust Python package manager Agent-EDA bundles to manage its Python environment. ML-based antivirus engines commonly flag unsigned Rust binaries that download and install packages.

**To verify your copy is authentic:**

```powershell
# Install GitHub CLI if needed
winget install --id GitHub.cli

# Login to GitHub
gh auth login

# Run verification
$uv = "$env:LOCALAPPDATA\agent-eda\bin\uv.exe"
$ver = (& $uv --version).Split(' ')[1]
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$zip = "$env:TEMP\uv.zip"
Invoke-WebRequest "https://github.com/astral-sh/uv/releases/download/$ver/uv-x86_64-pc-windows-msvc.zip" -OutFile $zip -UseBasicParsing
gh attestation verify $zip --repo astral-sh/uv
Expand-Archive $zip "$env:TEMP\uv_x" -Force
(Get-FileHash "$env:TEMP\uv_x\uv.exe").Hash -eq (Get-FileHash $uv).Hash
```

If attestation says "Verification succeeded" and the last line prints `True`, you're good.

**To whitelist Agent-EDA:**
- **Windows Defender:** Run PowerShell as Admin → `Add-MpPreference -ExclusionPath "$env:LOCALAPPDATA\agent-eda\bin"`
- **Bitdefender:** Add an exception in the Bitdefender console (Protection > Antivirus > Settings > Manage Exceptions)
- Whitelist the **folder**, not the file hash — Agent-EDA upstream updates `uv` and the hash changes every version

For more context, see the upstream Astral reports: [astral-sh/uv#13553](https://github.com/astral-sh/uv/issues/13553), [astral-sh/uv#15011](https://github.com/astral-sh/uv/issues/15011), [astral-sh/uv#10079](https://github.com/astral-sh/uv/issues/10079).

---

## Getting Started

```bash
eda                 # Interactive CLI — start a conversation
eda model           # Choose your LLM provider and model
eda tools           # Configure which tools are enabled
eda config set      # Set individual config values
eda config get      # Print individual config values
eda gateway         # Start the messaging gateway (Telegram, Discord, etc.)
eda setup            # Run the full setup wizard
eda update           # Update Agent-EDA
eda doctor           # Diagnose any issues
```

📖 **[Agent-EDA repository →](https://github.com/boltzeda/agent_eda)**

---

## Provider authentication

Agent-EDA does not require portal login authentication. Configure a provider with
`eda model`, or provide the provider's API key/configuration through the normal
Agent-EDA profile settings.

---

## CLI vs Messaging Quick Reference

Agent-EDA has two entry points: start the terminal UI with `eda`, or run the
gateway and talk to it from Telegram, Discord, Slack, WhatsApp, Signal, or
Email. Once you're in a conversation, many slash commands are shared across
both interfaces.

| Action                         | CLI                                           | Messaging platforms                                                              |
| ------------------------------ | --------------------------------------------- | -------------------------------------------------------------------------------- |
| Start chatting                 | `eda`                                      | Run `eda gateway setup` + `eda gateway start`, then send the bot a message |
| Start fresh conversation       | `/new` or `/reset`                            | `/new` or `/reset`                                                               |
| Change model                   | `/model [provider:model]`                     | `/model [provider:model]`                                                        |
| Set a personality              | `/personality [name]`                         | `/personality [name]`                                                            |
| Retry or undo the last turn    | `/retry`, `/undo`                             | `/retry`, `/undo`                                                                |
| Compress context / check usage | `/compress`, `/usage`, `/insights [--days N]` | `/compress`, `/usage`, `/insights [days]`                                        |
| Browse skills                  | `/skills` or `/<skill-name>`                  | `/<skill-name>`                                                                  |
| Interrupt current work         | `Ctrl+C` or send a new message                | `/stop` or send a new message                                                    |
| Platform-specific status       | `/platforms`                                  | `/status`, `/sethome`                                                            |

For the full command lists, see the [CLI guide](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/cli) and the [Messaging Gateway guide](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/messaging).

---

## Documentation

All documentation lives in the repository's **[Agent-EDA documentation](https://github.com/boltzeda/agent_eda/tree/main/website/docs/)**:

| Section                                                                                             | What's Covered                                             |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [Quickstart](https://github.com/boltzeda/agent_eda/tree/main/website/docs/getting-started/quickstart)                 | Install → setup → first conversation in 2 minutes          |
| [CLI Usage](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/cli)                              | Commands, keybindings, personalities, sessions             |
| [Configuration](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/configuration)                | Config file, providers, models, all options                |
| [Messaging Gateway](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/messaging)                | Telegram, Discord, Slack, WhatsApp, Signal, Home Assistant |
| [Security](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/security)                          | Command approval, DM pairing, container isolation          |
| [Tools & Toolsets](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/features/tools)            | 40+ tools, toolset system, terminal backends               |
| [Skills System](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/features/skills)              | Procedural memory, Skills Hub, creating skills             |
| [Memory](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/features/memory)                     | Persistent memory, user profiles, best practices           |
| [MCP Integration](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/features/mcp)               | Connect any MCP server for extended capabilities           |
| [Cron Scheduling](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/features/cron)              | Scheduled tasks with platform delivery                     |
| [Context Files](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/features/context-files)       | Project context that shapes every conversation             |
| [Architecture](https://github.com/boltzeda/agent_eda/tree/main/website/docs/developer-guide/architecture)             | Project structure, agent loop, key classes                 |
| [Contributing](https://github.com/boltzeda/agent_eda/tree/main/website/docs/developer-guide/contributing)             | Development setup, PR process, code style                  |
| [CLI Reference](https://github.com/boltzeda/agent_eda/tree/main/website/docs/reference/cli-commands)                  | All commands and flags                                     |
| [Environment Variables](https://github.com/boltzeda/agent_eda/tree/main/website/docs/reference/environment-variables) | Complete env var reference                                 |

---

## Migrating from OpenClaw or another agent

If you're coming from OpenClaw, Claude Code, Codex CLI or Cursor, Agent-EDA can import your settings, memories and skills (and, for OpenClaw, API keys when you ask for them).

**During setup:** `eda setup` asks whether to import from another agent, pre-selects the ones it finds (`~/.openclaw`, `~/.claude`, `~/.codex`, `~/.cursor`), installs the official `agent-importers` plugin and runs the import with a preview first.

**Anytime after install:**

```bash
eda plugins install agent-importers          # once per profile
eda import-agent openclaw                    # interactive migration (full preset)
eda import-agent openclaw --dry-run          # preview what would be migrated
eda import-agent openclaw --migrate-secrets  # also bring allowlisted API keys
eda import-agent claude-code                 # or codex / cursor
```

What gets imported from OpenClaw:

- **SOUL.md** — persona file
- **Memories** — MEMORY.md and USER.md entries
- **Skills** — user-created skills → `~/.agent_eda/skills/openclaw-imports/`
- **Command allowlist** — approval patterns
- **Messaging settings** — platform configs, allowed users, working directory
- **API keys** — allowlisted secrets (Telegram, OpenRouter, OpenAI, Anthropic, ElevenLabs), only with `--migrate-secrets`
- **TTS assets** — workspace audio files
- **Workspace instructions** — AGENTS.md (with `--workspace-target`)

`eda claw migrate` still works as the older spelling. See the [OpenClaw migration guide](https://github.com/boltzeda/agent_eda/tree/main/website/docs/guides/migrate-from-openclaw) and [Import from Other Agents](https://github.com/boltzeda/agent_eda/tree/main/website/docs/user-guide/import-from-other-agents).

---

## Contributing

We welcome contributions! See the [Contributing Guide](https://github.com/boltzeda/agent_eda/tree/main/website/docs/developer-guide/contributing) for development setup, code style, and PR process.

Start with the [PM developer workflow](website/docs/reference/package-management.md#developer-workflow)
for activation, daily use, dependency changes, and leaving the environment.
[Development Setup](CONTRIBUTING.md#development-setup) covers the separate test environment and verification commands.

---

## Community

- 💬 [Discord](https://github.com/boltzeda/agent_eda/discussions)
- 📚 [Skills Hub](https://agentskills.io)
- 🐛 [Issues](https://github.com/boltzeda/agent_eda/issues)
- 🔌 [computer-use-linux](https://github.com/avifenesh/computer-use-linux) — Linux desktop-control MCP server for Agent-EDA and other MCP hosts, with AT-SPI accessibility trees, Wayland/X11 input, screenshots, and compositor window targeting.
- 🔌 [HermesClaw](https://github.com/AaronWong1999/hermesclaw) — Community WeChat bridge that can connect Agent-EDA and OpenClaw.

---

## License

MIT — see [LICENSE](LICENSE).

Built by [BoltzPCB](https://github.com/boltzeda).
