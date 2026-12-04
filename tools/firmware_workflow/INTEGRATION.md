# Firmware workflow integration

This directory contains the firmware workflow copied from the local firmware
project. Source code, model sources, licenses, schemas and the npm lockfile are
kept here; generated project artifacts, virtual environments, Arduino tools and
node_modules are not included. The original firmware directory is unchanged.

The Agent-EDA plugin adapter is `tools/agent_eda_plugins/firmware_workflow/`.
Install adapters with `python -m tools.install_tool_plugins`, then integrate the
profile with `python -m tools.setup_eda_profile` and start a new session. These
commands operate on the active Agent-EDA profile; inspect existing profile data
before using them. The workflow skill is `skills/eda/firmware-emulator-workflow`.
Full Agent-EDA setup installs pinned Arduino CLI 1.6.0, AVR core 1.8.8 and
avr8js 0.21.0. To retry, call `firmware_tool` action `setup_toolchain`. The
Arduino CLI, config, data, downloads and user libraries live in the ignored
`tools/tool_environments/firmware_workflow/` directory. They do not use the
user's Arduino configuration or require adding Arduino to the global PATH.
Initial downloads require internet access.

Keep project outputs beside the schematic in the same project, under a
`firmware/` directory: source in `firmware/src/`, reviewed hardware manifest in
`firmware/hardware/`, scenarios in `firmware/scenarios/`, and generated ELF,
HEX, observations and check reports in `firmware/build/`. The tool's output
and build paths are explicitly supplied; existing projects may choose a
different layout.

Original EmbedGym files under `models/vendor/embedgym` retain their AGPL-3.0
license and attribution. Its adapter uses a cross-platform temporary-directory
transport; Windows execution must be verified on a Windows host. The emulator does not
provide analog circuit simulation. The upstream source README refers to its
original standalone layout and examples, which are not all copied here.
