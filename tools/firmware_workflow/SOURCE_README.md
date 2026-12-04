# Firmware workflow tools

Separate command line tools for an emulator-oriented firmware workflow. The design separates MCU backends, board wiring, reusable peripheral models, and agent-authored scenarios. The only implemented backend today is Arduino Uno / ATmega328P with avr8js; the interfaces and folders establish where further backends and models belong. There is no orchestrator: run each tool in order and let the workflow skill guide agent decisions between steps.

The existing `../code_generation` package targets RP2040 and is left unchanged. The KiCad parser and its S-expression reader are together in `tools/schematic_parser/kicad_parser/`. The parser reads `.kicad_sch` files directly; it does not invoke `kicad-cli` or create an intermediate XML netlist. Its output is a general hardware inventory. The current firmware validator still expects a narrower Uno application manifest, so target mapping and behavior review are required before firmware generation or compilation.

## Included tools

| Stage | Tool | Input | Output |
|---|---|---|---|
| Parse schematic | `tools/schematic_parser/kicad_parser/parse_kicad.py` | KiCad `.kicad_sch` | component/net hardware inventory JSON |
| Validate design | `tools/design_validator/validate_design.py` | normalized manifest JSON | validated manifest copy and digest |
| Write application firmware | Agent | requirements + validated manifest | source under `projects/<name>/firmware/` |
| Write test scenarios | Agent | requirements + manifest | scenario JSON under `projects/<name>/scenarios/` |
| Compile | `tools/firmware_compiler/compile_firmware.py` | Arduino sketch directory | build artifacts, including HEX and ELF |
| Virtual-board execution | `tools/simulation_runner/run_simulation.py` | ELF + manifest + test scenario + configured backend | raw emulator observations and traces |
| Scenario check | `tools/scenario_checker/check_scenario.py` | scenario + raw observations | assertion-level pass/fail JSON |
| Summarize | `tools/results_evaluator/evaluate_results.py` | scenario-check JSON | concise result summary and exit status |

Each executable tool has its own directory. `tools/shared/` contains shared workflow helpers. Inside the schematic parser, `sexpr.py` reads S-expression syntax and `parse_kicad.py` interprets that structure as circuit data.

## Extensible runtime layout

```text
schemas/                         JSON schemas for board, model, scenario and shared peripheral events
backends/atmega328p_avr8js/      MCU execution adapter and backend capability notes
models/digital/                  reusable GPIO components such as buttons and LEDs
models/drivers/                  driver IC models such as the ULN2803A
models/buses/                    reusable I²C/SPI transport fixtures
models/loads/                    loads connected to driver outputs
tools/scenario_checker/          shared deterministic assertion checker
model_sources/                   source, license, datasheet and validation provenance
projects/<name>/hardware/        source schematic and reviewed board manifest
projects/<name>/firmware/        agent-authored application firmware
projects/<name>/scenarios/       agent-authored requirements-based tests
projects/<name>/results/         run reports
```

`models/runtime.cjs` instantiates registered modules by type and exposes generic model observations/actions to the backend. Pin and bus events use the shared format defined by `schemas/peripheral-event.schema.json` and pass through `dispatchPeripheralEvent()`; bus models return protocol responses. Model instances in the board manifest configure components and wiring; model code defines reusable component behavior. Original EmbedGym peripheral sources are preserved under [`models/vendor/embedgym/`](models/vendor/embedgym/) with their AGPL-3.0 license. The local adapters under [`models/vendor/embedgym_adapter/`](models/vendor/embedgym_adapter/) connect the original BME280, BMP280, and MPU6050 over I2C, HC-SR04 over timed GPIO, DS18B20 over 1-Wire GPIO edges, and PA1616S over UART. The BME280/BMP280 JavaScript modules and their test project are earlier local prototypes, not upstream originals.

## Environment

Create/use the included Python environment (standard library only):

```bash
cd /home/boltzmann17/firmware/firmware_workflow
python3 -m venv .venv
source activate.sh
```

No `pip install` is required. Python 3.10+ is recommended.

The AVR build requires Arduino CLI and the Arduino AVR core. The compile tool can install the core when explicitly requested:

```bash
python tools/firmware_compiler/compile_firmware.py --sketch build/generated/button_led --build-dir build/compiled --install-core
```

This invokes `arduino-cli core update-index` and `arduino-cli core install arduino:avr`; it needs network access. Otherwise install Arduino CLI/core yourself and omit `--install-core`.

## Run the stages

Parse the real KiCad buck-converter schematic used for the parser demonstration:

```bash
python tools/schematic_parser/kicad_parser/parse_kicad.py \
  --schematic /home/boltzmann17/Pcb_eda/lm2596_12v_5v/lm2596_12v_5v.kicad_sch \
  --out projects/kicad_parser_demo/build/hardware_manifest.json
```

That circuit has no MCU; the parser reports its parts and nets but leaves the firmware target unselected. See [`projects/kicad_parser_demo/README.md`](projects/kicad_parser_demo/README.md).

An ATmega328P schematic and PCB layout example downloaded from GitHub is in [`examples/atmega328p_board/`](examples/atmega328p_board/). Its README includes provenance and the parser command.

```bash
cd /home/boltzmann17/firmware/firmware_workflow
source activate.sh

python tools/design_validator/validate_design.py --manifest projects/button_led_demo/hardware_manifest.json --out projects/button_led_demo/build/validated.json
# The agent writes firmware and a scenario into the project from its requirements and reviewed manifest.
python tools/firmware_compiler/compile_firmware.py --sketch projects/button_led_demo/firmware --build-dir projects/button_led_demo/build/compiled
python tools/simulation_runner/run_simulation.py \
  --manifest projects/button_led_demo/hardware_manifest.json \
  --scenario projects/button_led_demo/scenarios/button_led.json \
  --firmware projects/button_led_demo/build/compiled/button_led.ino.elf \
  --runner-config config/avr8js_runner.json \
  --out projects/button_led_demo/build/avr8js_report.json
python tools/scenario_checker/check_scenario.py \
  --scenario projects/button_led_demo/scenarios/button_led.json \
  --observations projects/button_led_demo/build/avr8js_report.json \
  --out projects/button_led_demo/build/scenario_check.json
python tools/results_evaluator/evaluate_results.py --report projects/button_led_demo/build/scenario_check.json
```

## Installed and exercised locally

The workspace now contains Arduino CLI, Arduino AVR core 1.8.8 (including AVR GCC), and avr8js 0.21.0. Source `activate.sh` to select the workspace-local Arduino directories and Python environment. Node.js is required by avr8js. Dependencies are pinned in `emulator/package-lock.json`; restore them with `npm ci --prefix emulator`.

The configured backend in `backends/atmega328p_avr8js/` loads the `.ino.hex` adjacent to the supplied `.ino.elf` and executes ATmega328P instructions. It returns raw observations; `tools/scenario_checker/` applies deterministic assertion rules, and the agent reviews whether the scenario covers the requirements. The backend includes GPIO, USART RX/TX, TWI/I²C, SPI, timers, and reset adapters. The original EmbedGym BME280/BMP280/MPU6050 models run through the local I2C adapter; see [`projects/embedgym_i2c_adapter/`](projects/embedgym_i2c_adapter/). The original HC-SR04 and PA1616S adapters are exercised in [`projects/embedgym_gpio_uart_models/`](projects/embedgym_gpio_uart_models/), and the original DS18B20 1-Wire adapter is exercised in [`projects/embedgym_ds18b20_adapter/`](projects/embedgym_ds18b20_adapter/). These fixtures verify the modeled interactions they exercise; they do not claim complete electrical or analog simulation. The local BME280/BMP280 prototypes remain separate and implement deterministic I²C register behavior; they do not simulate analog conversion timing or changing environmental values. Existing ULN2803A, LED, motor-load, and buzzer-load checks remain digital abstractions, not analog circuit simulation. The backend does not model motor mechanics, buzzer acoustics, contact bounce, networking, or the EmbedGym benchmark. Its clock starts at MCU reset; EmbedGym's application-entry clock alignment is not implemented.

The earlier button/LED example compiled to 1,052 bytes flash and 9 bytes RAM and passed its assertions. The ATmega328P board example also compiles at 20 MHz and exercises USART startup output, ULN2803A load paths, and reset behavior; see [`projects/atmega328p_board/`](projects/atmega328p_board/). The Bosch sensor fixture in [`projects/bosch_i2c_sensor_models/`](projects/bosch_i2c_sensor_models/) compiles and passes four assertions through avr8js, checking both IDs, raw data reads, GPIO status, and UART success lines. It validates this I²C register-model path, not full sensor physics. The public EmbedGym manifest provides verified task specifications, test vectors, reference source, and selected peripheral source exports. See [EMBEDGYM_DATA.md](EMBEDGYM_DATA.md). Importing these into our local emulator requires task translation, peripheral integration, and test evaluation; a separate EmbedGym runner is optional.

Sources: [avr8js usage and limitations](https://github.com/wokwi/avr8js), [official emulator integration example](https://github.com/wokwi/avr8js/blob/main/demo/src/execute.ts), [EmbedGym](https://embedgym.github.io/).

The optional EmbedGym adapter config is separate from the local avr8js path. Configure `command` in `config/embedgym_runner.json` only if an external runner or bridge is available. The local avr8js backend follows a raw-observation contract and does not emit assertion pass/fail fields; use the shared checker on its report.

## Scope and limits

- The agent authors application firmware and scenarios from the requirements and reviewed hardware manifest.
- The manifest must come from a reviewed circuit interpretation: MCU, pin mapping, polarity, pull configuration and required behavior must be explicit.
- The sample scenario demonstrates a button action and LED state assertion through local registered models.
- A successful compile proves source/build compatibility only. Runtime assertion results come from the shared checker over backend observations; the agent must separately assess requirement coverage and unsupported behavior.
- This is not a production safety certification and does not replace physical board verification.

See [`skills/firmware-emulator-workflow/SKILL.md`](skills/firmware-emulator-workflow/SKILL.md) for the agent’s step-by-step responsibilities.

The project structure is documented in [`projects/button_led_demo/README.md`](projects/button_led_demo/README.md). Application firmware and scenarios are authored by the agent.
