---
name: firmware-emulator-workflow
description: Implement and evaluate embedded firmware.
version: 0.1.0
author: BoltzPCB
license: LicenseRef-Unverified
platforms: [linux, macos, windows]
tags: [electronics, firmware, emulation]
---

# Firmware Emulator Workflow Skill

Develop requested firmware and requirement-derived scenarios using reviewed
hardware facts. Deterministic utilities parse schematics, validate board
manifests, compile, emulate, and check observations independently. Firmware
emulation does not replace electrical circuit simulation or physical testing.

## When to Use

Use for requested embedded firmware, firmware review, or virtual-board tests.
A firmware-only request can use existing hardware evidence; it does not need a
new schematic or PCB. For combined designs, consult `eda-design-workflow`.

## Prerequisites

The `firmware_workflow` plugin exposes `firmware_tool`. The initial emulator
supports ATmega328P and Arduino Uno. Agent-EDA setup prepares isolated,
pinned Arduino CLI, AVR core and avr8js using managed Node/npm. If setup was
incomplete, call `firmware_tool` with `action: setup_toolchain` to retry. The
EmbedGym bridge uses a cross-platform temporary-file transport; Windows
execution still requires verification on a Windows host. Unsupported hardware
or missing tools must be reported, not silently passed.

## How to Run

Use `firmware_tool` actions independently. Paths are absolute on the Agent-EDA
host. Its schema describes path fields; output and build files belong in the
user's project, not the bundled tool directory.

For a combined circuit project, use `<project>/firmware/` for firmware source,
the hardware manifest, scenarios and build reports. Keep the schematic and PCB
in their existing project locations. Respect a different user-specified location.

| Action | Required fields | Purpose |
| --- | --- | --- |
| `parse` | `schematic`, `out` | Extract KiCad schematic evidence. |
| `validate` | `manifest`, `out` | Check and normalize a board manifest. |
| `compile` | `sketch`, `build_dir` | Compile an Arduino sketch; optional `clock_hz`. |
| `simulate` | `manifest`, `scenario`, `firmware`, `out` | Emit raw observations from a compiled ELF and adjacent HEX. |
| `check` | `scenario`, `observations`, `out` | Compare observations with scenario assertions. |
| `evaluate` | `report` | Summarize a checker report. |

## Procedure

1. Identify requested behavior, target and interfaces. For a circuit project,
   review the final schematic, pin mapping, ERC and relevant SPICE results when
   available. Record unresolved findings; these are guidance, not execution gates.
2. Parse the supplied schematic when useful. Compare its extracted components,
   pins and nets with the source. Derive a board manifest only from reviewed
   hardware evidence, datasheets and explicit assumptions. Validate it.
3. Inspect backend and peripheral capabilities and model provenance under
   `tools/firmware_workflow/`. Select models compatible with the actual target;
   retain their licenses. The original EmbedGym models are AGPL-3.0. Do not
   imply every model or device is supported or verified.
4. Write firmware and independent requirement-derived scenarios into the user's
   project. Compile, run scenarios and check their observations when the
   required dependencies and supported target are available. Debug the actual
   cause of failures; do not weaken assertions to make tests pass.
5. Report source and artifact paths, compiler and backend, reviewed pin facts,
   scenario coverage, observations, failures, assumptions and untested behavior.
   For failures or capability gaps, follow the problem-reporting guidance in
   `eda-design-workflow` and suggest a relevant next step.

## Pitfalls

A parser result is not a verified pin map. A successful compilation is not a
simulation pass. An emulator scenario verifies only modeled behavior and does
not validate analog voltages, currents, full sensor physics or a physical board.
The ATmega328P backend does not support ADC, Wi-Fi or analog waveforms. The
EmbedGym adapter exposes only its documented subset.

## Verification

Compare results to independent requirements and inspect checker failures and
raw observations. Clearly label missing models, missing tools, skipped checks,
unsupported targets and hardware verification as unverified.
