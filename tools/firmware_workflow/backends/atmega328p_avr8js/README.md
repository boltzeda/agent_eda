# ATmega328P / avr8js backend

`backend.cjs` executes compiled ATmega328P HEX code through the pinned avr8js package. It returns a `raw_observations` report and never labels scenario assertions pass/fail. `run.cjs` is the backend entry point invoked by the workflow simulation runner.

## MCU capabilities

- Target profile: Arduino Uno / ATmega328P; manifest clock is configurable from 1 to 20 MHz.
- Digital GPIO input/output, peripheral-driven input levels, and scheduled timed pin changes.
- USART TX capture and scenario-driven RX-byte injection (`serial.rx`). RX bytes are reported as injected, received, or dropped when RX is disabled/busy.
- TWI/I²C master transactions routed to a configured 7-bit-address device model.
- SPI byte transfers routed to a selected configured device model using its chip-select signal.
- MCU reset action and attached AVR timer peripherals.
- Timer1 input capture from PB0/ICP1, including selected edge, capture flag,
  interrupt enable and an approximate four-cycle noise filter. The adapter is
  implemented locally because avr8js 0.21.0 does not implement this path.
  Analog-comparator capture and capture when ICR1 is used as TOP are not
  supported. Filtering is modeled at instruction/event boundaries; exact
  silicon timing and electrical noise behavior remain unverified.

Adapters under `adapters/` translate avr8js peripheral events to the shared model runtime and record traces. The timed event scheduler supports the original HC-SR04 trigger/echo and DS18B20 1-Wire models; the UART RX bridge supports the original PA1616S model. Each event uses the common versioned envelope in `schemas/peripheral-event.schema.json`: backend/source, microsecond timestamp, pin-or-bus kind, interface, operation, endpoint, and event data. Pin and bus events go through `models/runtime.cjs::dispatchPeripheralEvent()`; bus models return responses such as I²C ACK/read bytes or SPI receive bytes. This is the initial shared event contract for future MCU backends. It models register-level interfaces, not voltage waveforms on the wires.

## Bus manifest configuration

The ATmega328P Uno maps I²C to A4/A5 (Arduino pin numbers 18/19) and SPI to D11/D12/D13 (11/12/13). Example:

```json
"buses": [
  {"name": "i2c0", "protocol": "i2c", "signals": {"sda": 18, "scl": 19}},
  {"name": "spi0", "protocol": "spi", "signals": {"mosi": 11, "miso": 12, "sck": 13}}
]
```

`i2c_register_device` is a generic register-map fixture with a 7-bit `address`, named `bus`, and optional byte-valued `registers`. `spi_exchange_device` is a generic fixed-response or echo fixture with named `bus`, optional `chip_select_signal`, and response bytes. These fixtures exercise transport only; they are not BME280, display, flash, or other part models.

Scenario UART RX example: `{"time_ms": 25, "action": "do", "target": "serial.rx", "value": "A"}`. Firmware must enable its USART receiver. Assert received bytes with `serial.rx_received` and an expected byte array. TX assertions use `serial.text` or `serial.contains`.

## Result flow

1. Backend executes firmware and returns sampled targets in `observations`; UART and bus event records are included for diagnosis.
2. `tools/scenario_checker/check_scenario.py` compares observations with expectations and creates the common pass/fail report.
3. The agent reviews requirements, checker results, and raw traces; unsupported or unmodeled behavior is reported as unverified.

`avr8js` is a functional MCU emulator library, not a circuit simulator. Original EmbedGym model adapters are exercised by fixtures under `projects/embedgym_*`: BME280/BMP280/MPU6050 I²C, HC-SR04 timed GPIO, DS18B20 1-Wire, and PA1616S UART. See `models/vendor/embedgym_adapter/README.md` for tested behavior and limits. ADC inputs, analog waveforms, and Wi-Fi/Bluetooth remain unsupported.
