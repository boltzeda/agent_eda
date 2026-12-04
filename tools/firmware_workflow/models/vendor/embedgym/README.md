# Original EmbedGym peripheral model sources

This directory contains source files copied verbatim from the public [`functions-lab/EmbedGym`](https://github.com/functions-lab/EmbedGym) repository at commit `8776427cabc6249f7ca7e0b9968ae6467552d852` (2026-11-23). The repository is licensed under **GNU AGPL version 3**; its full license is preserved as [`LICENSE`](LICENSE). Do not remove the license or source attribution when using or redistributing these files.

## Downloaded original models

| Component | Original model source | Interface |
|---|---|---|
| BME280 | `parts/embedgym_parts/i2c/bme280.py` | I2C register model |
| BMP280 | `parts/embedgym_parts/i2c/bmp280.py` | I2C register model |
| MPU6050 | `parts/embedgym_parts/i2c/mpu6050.py` | I2C register model |
| DS18B20 | `parts/embedgym_parts/ds18b20.py` | 1-Wire edge/timing model |
| HC-SR04 | `parts/embedgym_parts/hc_sr04.py` | GPIO trigger/echo timing model |
| PA1616S GPS | `parts/embedgym_parts/pa1616s.py` | UART/NMEA model |

Supporting original protocol helpers, tests, and the EmbedGym TypeScript simulator adapters are retained beside these sources under `parts/`. The source files in this vendor directory were not ported, renamed internally, or rewritten.

## LED and SPI findings

EmbedGym's repository has no standalone LED peripheral model source: it includes a `wokwi-led` self-test fixture under `selftests/parts/wokwi-led/`, which is retained here as original circuit/test material. That fixture targets ATmega2560 and is not directly runnable by this workflow's ATmega328P backend. No microSD peripheral model was present in the repository snapshot, so no SPI sensor/card model is included here.

## Compatibility with this workflow

These are original EmbedGym model sources, not drop-in modules for `models/runtime.cjs`. Their models use EmbedGym-specific Python callbacks, virtual timestamps, and event protocols; the included TypeScript adapters connect them to EmbedGym's runtime. Local adapters connect the original BME280, BMP280, and MPU6050 I2C models, HC-SR04 timed GPIO model, PA1616S UART model, and DS18B20 1-Wire model to this workflow's Node.js/avr8js event contract. Runnable fixtures exercise these adapters under `projects/embedgym_*`; other source files remain references unless a corresponding adapter and validation fixture exist. Do not describe a downloaded source file as tested by the local emulator merely because it is stored here.

The adjacent `parts/test/` files are the upstream model tests. They have been downloaded but were not run in this workflow; their original EmbedGym environment and dependencies are not installed here.
