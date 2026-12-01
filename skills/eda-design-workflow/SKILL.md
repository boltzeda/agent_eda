---
name: eda-design-workflow
description: Guide circuit design through verified PCB deliverables.
version: 1.0.0
author: BoltzPCB
---

# BoltzPCB design guidance

Apply this guidance to schematic, circuit-design, placement, layout, and PCB
requests. Discussion stays discussion until the user asks to implement. A
standalone symbol/footprint task uses the component-library skills directly;
it does not require a full circuit or PCB flow.

This is engineering guidance, not a tool-execution gate. Datasheet, component,
library, schematic, simulation, model-acquisition, and PCB tools remain directly
callable. Choose a sensible sequence for the requested outcome and available
evidence. Do not require an `eda_workflow` tool, project record, or workflow-state
file to call another tool. If a suggested step is unavailable or skipped, keep
working within scope and report the limitation and what remains unverified.

Use an existing or new circuit-project directory where practical. Inspect its
`AGENTS.md` and existing artifacts, and preserve its instructions. Separate user
requirements, datasheet evidence, engineering assumptions, and unresolved inputs.
Ask concise questions when a missing fact materially changes safe component
selection or construction; otherwise proceed only with clearly labeled,
authorized assumptions.

## Preferred skills and tools

Use the task-specific BoltzPCB skills and native tools when they fit the task.
Alternative generators are not defaults; use one for an explicit user choice or
a demonstrated capability gap, and explain the change. No tool's availability,
sequence, or approval recommendation in this document creates a prerequisite
for directly calling another tool.

| Work | Preferred skills | Native execution |
|---|---|---|
| Requirements and architecture | `intent-understanding` | Clarify material missing decisions |
| Blocks, pins and interfaces | `block-expansion`, `hardware-specialists` | Exact parts, pin maps and connectivity |
| Component evidence and libraries | `component-validation`, `datasheet-to-component`, `kicad-library-finder`, `kicad-library-generator` | Datasheet preparation/parsing, schema validation, library find/generate |
| Schematic | `kicad-schematic-generation` | `kicad_schematic_setup` if needed; `kicad_schematic_generate` |
| Simulation and models | `circuit-simulation`, `model-acquisition` | Simulator and model-acquisition tools |
| Placement and routing | `pcb-workflow`, relevant `hardware-specialists` | `pcb_workflow` stage calls |

## Suggested engineering checks

Adapt these checks to the deliverable; they are not enforced stage prerequisites.

1. Requirements: capture function, input-power range, outputs/load, operating
environment, target behavior, mechanical constraints, and requested deliverable.
2. Blocks and pins: identify functional blocks, exact component variants/packages,
pin names/numbers/types, power/ground, reset/enable, unused pins, connectors, and
intended nets. Resolve material ambiguities before relying on generated output.
3. Libraries: for physical components, verify symbol, footprint geometry, and
pin-to-pad mapping against appropriate evidence. Distinguish logical power
symbols from physical components. File existence alone does not establish
correct geometry.
4. Schematic: inspect the editable native schematic, compare connectivity with
the intended design, review rendering, and run ERC where available. Report errors
or checks not performed; generation success alone is not verification.
5. Simulation: when applicable, derive the simulation from the actual circuit
connectivity. Document model-pin mappings and simulation-only substitutions; run
analyses relevant to requirements and compare results against sourced acceptance
criteria. Missing models or failed analyses remain unverified, not passed.
6. Placement: for board work, explain or record dimensions, layers, clearances,
thermal, connector and mechanical constraints. Inspect the resulting native board
and placement report.
7. Routing: review the placed board before routing where practicable. Follow any
separate approval rule imposed by the selected routing tool. Inspect connectivity
and native DRC; report partial routes and remaining violations. File creation,
simulation, or CAD checks alone do not establish manufacturing readiness.

Users may direct that checks be skipped or work proceed despite unresolved
issues. Do not imply skipped checks passed; report the exact scope, consequences,
unverified items, failures, artifact paths, and useful next step. Do not invent
approval or tool results, and do not repeat approvals already given.

## Library mapping evidence (optional)

When producing a component-to-library mapping, a useful JSON shape is:

```json
{"components": [{"reference": "U1", "mpn": "exact reviewed part", "package": "exact package", "symbol_id": "Library:Symbol", "footprint_id": "Library:Footprint", "symbol_file": "/absolute/library.kicad_sym", "footprint_file": "/absolute/library.pretty/part.kicad_mod", "pin_map_verified": true}]}
```

Set `pin_map_verified` true only after inspection. Include source citations,
verification notes, and the complete relevant component list. This mapping is an
evidence aid, not a prerequisite for independent tool calls.
