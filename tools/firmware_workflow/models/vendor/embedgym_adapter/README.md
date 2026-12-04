# EmbedGym source adapters

This directory contains local bridge code. It does not edit the original source files under [`../embedgym/`](../embedgym/), and those files and their AGPL-3.0 license remain intact.

## Integrated original models

| Original model | Local adapter behavior | Example |
|---|---|---|
| BME280, BMP280, MPU6050 | I2C events translated to EmbedGym's Python model events | [`projects/embedgym_i2c_adapter/`](../../../projects/embedgym_i2c_adapter/) |
| HC-SR04 | Trigger GPIO edges schedule the model's timed echo pin transitions | [`projects/embedgym_gpio_uart_models/`](../../../projects/embedgym_gpio_uart_models/) |
| PA1616S GPS | Model NMEA bytes are injected into AVR UART RX at the configured frame timing; AVR UART TX bytes are passed to the model command decoder | [`projects/embedgym_gpio_uart_models/`](../../../projects/embedgym_gpio_uart_models/) |
| DS18B20 | AVR 1-Wire line edges go to the original model; its presence/read pulses are scheduled back onto the GPIO line | [`projects/embedgym_ds18b20_adapter/`](../../../projects/embedgym_ds18b20_adapter/) |

The simulation runner starts one persistent Python bridge per run. It communicates with the avr8js process using atomic files in a private temporary directory, avoiding Unix-only named pipes. The compiled firmware still executes in avr8js; the bridge runs the original Python peripheral behavior and the backend applies its timed pin/UART responses. Windows support must be verified on a Windows host.

The three fixtures above compile for Arduino Uno / ATmega328P and currently pass their scenarios: six I2C assertions; HC-SR04 GPIO timing and PA1616S UART receive checks; and a DS18B20 presence, conversion, and scratchpad temperature read.

## Remaining limits

These adapters expose the behavior exercised by the fixtures; they do not claim full analog, electrical, or fault simulation. HC-SR04 and DS18B20 are limited by avr8js instruction stepping and the backend's timestamp resolution for MCU-driven pin edges. PA1616S supports the original model's serial behavior at its modeled framing; optional FIX/PPS pins are not wired by these examples. Original model source coverage elsewhere in EmbedGym may include behaviors not yet surfaced by this local interface.
