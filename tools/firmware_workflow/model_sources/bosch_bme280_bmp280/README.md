# Local BME280 and BMP280 prototypes

These Node.js register-level modules were locally implemented from Bosch documentation for the local avr8js workflow; they are not upstream originals. The original EmbedGym Python model files are now preserved, unchanged, under [`../../models/vendor/embedgym/parts/embedgym_parts/i2c/`](../../models/vendor/embedgym/parts/embedgym_parts/i2c/) with their upstream license and support files. These local modules remain as a previously exercised prototype and should not be mistaken for downloaded source.

## Sources

- [Bosch BME280 datasheet](https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bme280-ds002.pdf)
- [Bosch BMP280 product documentation](https://www.bosch-sensortec.com/products/environmental-sensors/pressure-sensors/bmp280/)
- [Bosch BME280 SensorAPI](https://github.com/boschsensortec/BME280_SensorAPI) (reference for register definitions and calibration layout; the implementation here is original and does not include SensorAPI code)

## Implemented subset

- I2C 7-bit address configured by the board manifest (default address selection is a board wiring decision).
- Register pointer writes, repeated-start reads, sequential register access, and ACK responses.
- Device ID (`0x60` BME280, `0x58` BMP280), calibration registers, raw pressure and temperature samples, and BME280 raw humidity registers.
- BME280 `ctrl_hum`, `ctrl_meas`, `config`, and soft reset register behavior sufficient for common driver initialization and register reads.
- Fixed raw sample and calibration bytes; the board manifest may override raw samples and selected calibration bytes.

## Limits and validation status

The model does not simulate analog sensing, conversion latency, forced/normal conversion state, standby timing, filtering, humidity/temperature/pressure dynamics, SPI mode, or electrical I2C behavior. It is suitable for checking firmware register transactions and driver parsing against a deterministic virtual device. It is not yet validated as a full environmental sensor simulation or against a physical sensor. The Arduino example exercises IDs and raw-register reads through the local ATmega328P backend.
