# Sensor models

Original upstream sensor model sources are stored in [`../vendor/embedgym/`](../vendor/embedgym/), with their source paths, tests, adapters, and license preserved. The downloaded EmbedGym set includes BME280, BMP280, MPU6050, DS18B20, HC-SR04, and PA1616S GPS models.

The `bme280/`, `bmp280/`, and `bosch_pressure_sensor_core.cjs` files in this folder are local prototypes created earlier; they are **not** the downloaded originals. They are currently registered in the local runtime and were exercised by the example project, but the upstream Python models are not integrated with this runner. Details are in [`../../model_sources/bosch_bme280_bmp280/README.md`](../../model_sources/bosch_bme280_bmp280/README.md).

EmbedGym's repository contains an LED test fixture, but no standalone LED peripheral source file. It contains no microSD model. The generic I²C register fixture is a local bus-plumbing tool, not a named sensor model.
