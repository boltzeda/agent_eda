# Peripheral model module interface

Each registered model exports `create(config, context)`. It returns an object with:

- `type`, `component`, and optional `note` metadata.
- `read(property)` for named observable behavior used by scenario assertions.
- Optional `apply(action)` for external scenario actions such as a button press.

The shared context provides signal observation/driving, scheduled virtual-time callbacks, UART RX injection, and model value access. Keep model code independent of the AVR library: MCU-specific pin and bus access belongs in backend adapters. Add the new type to `runtime.cjs`'s registry and the manifest validator, provide manifest example/schema fields, and record provenance and validation evidence under `model_sources/`. I2C, SPI, UART, digital GPIO, and scheduled pin timing are available to current models; analog circuit behavior still needs explicit support.

Original model sources downloaded from EmbedGym are kept unchanged under [`vendor/embedgym/`](vendor/embedgym/). They use EmbedGym's Python/TypeScript callback interface, so local adapters under [`vendor/embedgym_adapter/`](vendor/embedgym_adapter/) translate the backend events. Current end-to-end fixtures cover BME280, BMP280, MPU6050, HC-SR04, PA1616S, and DS18B20. The locally implemented BME280/BMP280 prototypes under `sensors/` are distinct from those originals.
