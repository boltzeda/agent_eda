"""Shared helpers for the independent firmware workflow commands."""
from __future__ import annotations

import hashlib
import json
import math
import re
from pathlib import Path
from typing import Any


class WorkflowError(ValueError):
    pass


IDENTIFIER = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


def read_json(path: str | Path) -> Any:
    p = Path(path).expanduser().resolve()
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except OSError as exc:
        raise WorkflowError(f"Cannot read {p}: {exc}") from exc
    except json.JSONDecodeError as exc:
        raise WorkflowError(f"Invalid JSON in {p}: {exc}") from exc


def write_json(path: str | Path, value: Any) -> Path:
    p = Path(path).expanduser().resolve()
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(value, indent=2) + "\n", encoding="utf-8")
    return p


def validate_manifest(data: Any) -> str:
    if not isinstance(data, dict) or data.get("schema_version") != 1:
        raise WorkflowError("Manifest root must be an object with schema_version=1.")
    target = data.get("target")
    if not isinstance(target, dict) or target.get("profile") != "atmega328p-arduino":
        raise WorkflowError("target.profile must be 'atmega328p-arduino'.")
    if target.get("fqbn") != "arduino:avr:uno":
        raise WorkflowError("target.fqbn must be 'arduino:avr:uno' for this initial profile.")
    if target.get("framework") != "arduino":
        raise WorkflowError("target.framework must be 'arduino'.")
    clock_hz = target.get("clock_hz", 16000000)
    if isinstance(clock_hz, bool) or not isinstance(clock_hz, int) or not 1000000 <= clock_hz <= 20000000:
        raise WorkflowError("target.clock_hz must be an integer from 1000000 to 20000000.")
    board = data.get("board")
    if not isinstance(board, dict) or board.get("mcu") != "ATmega328P":
        raise WorkflowError("board.mcu must be 'ATmega328P'.")
    app = data.get("application")
    if not isinstance(app, dict) or not isinstance(app.get("name"), str) or not isinstance(app.get("description"), str):
        raise WorkflowError("application.name and application.description are required strings.")
    if not IDENTIFIER.fullmatch(app["name"]):
        raise WorkflowError("application.name must be a C/C++ identifier.")
    signals = data.get("signals")
    if not isinstance(signals, list) or not signals:
        raise WorkflowError("signals must be a non-empty array.")
    names: set[str] = set()
    pins: set[int] = set()
    roles: dict[str, dict[str, Any]] = {}
    for i, sig in enumerate(signals):
        if not isinstance(sig, dict):
            raise WorkflowError(f"signals[{i}] must be an object.")
        name, role, pin = sig.get("name"), sig.get("role"), sig.get("pin")
        if not isinstance(name, str) or not IDENTIFIER.fullmatch(name) or name in names:
            raise WorkflowError(f"signals[{i}].name must be a unique C/C++ identifier.")
        if role not in {"gpio_input", "gpio_output"}:
            raise WorkflowError(f"signals[{i}].role must be gpio_input or gpio_output.")
        if isinstance(pin, bool) or not isinstance(pin, int) or not 0 <= pin <= 19:
            raise WorkflowError(f"signals[{i}].pin must be a valid Uno digital pin number 0..19.")
        if pin in pins:
            raise WorkflowError(f"Uno pin {pin} is assigned more than once.")
        if not isinstance(sig.get("active_low", False), bool):
            raise WorkflowError(f"signals[{i}].active_low must be boolean.")
        if role == "gpio_input" and sig.get("pull", "none") not in {"none", "up"}:
            raise WorkflowError("ATmega328P Arduino input pull must be 'none' or 'up'.")
        if role == "gpio_output" and not isinstance(sig.get("initial_state", False), bool):
            raise WorkflowError(f"signals[{i}].initial_state must be boolean.")
        names.add(name)
        pins.add(pin)
        roles[name] = sig
    behaviors = data.get("behavior", [])
    if not isinstance(behaviors, list):
        raise WorkflowError("behavior must be an array; an empty array is valid when requirements define the behavior.")
    for i, item in enumerate(behaviors):
        if not isinstance(item, dict) or item.get("type") != "gpio_mirror":
            raise WorkflowError(f"behavior[{i}] must use supported type gpio_mirror.")
        source, dest = item.get("input"), item.get("output")
        if source not in roles or roles[source]["role"] != "gpio_input":
            raise WorkflowError(f"behavior[{i}].input must name a gpio_input signal.")
        if dest not in roles or roles[dest]["role"] != "gpio_output":
            raise WorkflowError(f"behavior[{i}].output must name a gpio_output signal.")
        if not isinstance(item.get("pressed_level", True), bool):
            raise WorkflowError(f"behavior[{i}].pressed_level must be boolean.")
    models = data.get("device_models", [])
    if not isinstance(models, list):
        raise WorkflowError("device_models must be an array when provided.")
    buses = data.get("buses", [])
    if not isinstance(buses, list):
        raise WorkflowError("buses must be an array when provided.")
    bus_names: set[str] = set()
    bus_protocols: set[str] = set()
    bus_by_name: dict[str, str] = {}
    for i, bus in enumerate(buses):
        if not isinstance(bus, dict) or not isinstance(bus.get("name"), str) or not IDENTIFIER.fullmatch(bus["name"]) or bus["name"] in bus_names:
            raise WorkflowError(f"buses[{i}].name must be a unique identifier.")
        protocol = bus.get("protocol")
        pins_map = bus.get("signals")
        expected = {"i2c": {"sda", "scl"}, "spi": {"mosi", "miso", "sck"}, "uart": {"rx", "tx"}}
        if not isinstance(protocol, str) or protocol not in expected:
            raise WorkflowError(f"buses[{i}].protocol must be i2c, spi, or uart for this backend.")
        if protocol in bus_protocols:
            raise WorkflowError(f"Only one {protocol} bus can be mapped to the ATmega328P hardware adapter.")
        if not isinstance(pins_map, dict) or not expected[protocol].issubset(pins_map):
            raise WorkflowError(f"buses[{i}].signals must map {', '.join(sorted(expected[protocol]))} to Uno pin numbers.")
        pin_sets = {"i2c": {"sda": 18, "scl": 19}, "spi": {"mosi": 11, "miso": 12, "sck": 13}, "uart": {"rx": 0, "tx": 1}}
        for signal, pin_no in pin_sets[protocol].items():
            if signal in expected[protocol] and pins_map.get(signal) != pin_no:
                raise WorkflowError(f"ATmega328P Uno {protocol.upper()} {signal} must map to Arduino pin {pin_no}.")
            if signal in expected[protocol] and pin_no in pins:
                raise WorkflowError(f"Arduino pin {pin_no} is declared as both a GPIO signal and {protocol.upper()} bus line.")
        bus_names.add(bus["name"])
        bus_protocols.add(protocol)
        bus_by_name[bus["name"]] = protocol
    model_names: set[str] = set()
    i2c_addresses: set[tuple[str, int]] = set()
    spi_chip_selects: set[str] = set()
    model_by_name: dict[str, dict[str, Any]] = {}
    supported_models = {"button", "led", "uln2803a", "dc_motor_load", "buzzer_load", "i2c_register_device", "bme280", "bmp280", "embedgym_bme280", "embedgym_bmp280", "embedgym_mpu6050", "embedgym_hcsr04", "embedgym_ds18b20", "embedgym_pa1616s", "spi_exchange_device"}
    for i, model in enumerate(models):
        if not isinstance(model, dict) or model.get("type") not in supported_models:
            raise WorkflowError(f"device_models[{i}].type must be one of {', '.join(sorted(supported_models))}.")
        name, model_type = model.get("name"), model["type"]
        if not isinstance(name, str) or not IDENTIFIER.fullmatch(name) or name in model_names:
            raise WorkflowError(f"device_models[{i}].name must be a unique identifier.")
        if not isinstance(model.get("component"), str) or not model["component"]:
            raise WorkflowError(f"device_models[{i}].component must identify the schematic component.")
        if model_type in {"i2c_register_device", "bme280", "bmp280", "embedgym_bme280", "embedgym_bmp280", "embedgym_mpu6050"}:
            if bus_by_name.get(model.get("bus")) != "i2c" or not isinstance(model.get("address"), int) or isinstance(model.get("address"), bool) or not 0x03 <= model["address"] <= 0x77:
                raise WorkflowError(f"I2C model {name} needs a configured bus and 7-bit address.")
            address_key = (model["bus"], model["address"])
            if address_key in i2c_addresses:
                raise WorkflowError(f"I2C address 0x{model['address']:02x} is assigned to more than one model on bus {model['bus']}.")
            i2c_addresses.add(address_key)
            if model_type == "i2c_register_device":
                registers = model.get("registers", {})
                if not isinstance(registers, dict) or any(not str(k).isdigit() or not 0 <= int(k) <= 255 or isinstance(v, bool) or not isinstance(v, int) or not 0 <= v <= 255 for k, v in registers.items()):
                    raise WorkflowError(f"I2C model {name}.registers must map byte register addresses to byte values.")
            elif model_type in {"bme280", "bmp280"}:
                parameters = model.get("parameters", {})
                if not isinstance(parameters, dict):
                    raise WorkflowError(f"Sensor model {name}.parameters must be an object.")
                limits = {"raw_temperature": 1 << 20, "raw_pressure": 1 << 20}
                if model_type == "bme280":
                    limits["raw_humidity"] = 1 << 16
                for key, upper in limits.items():
                    value = parameters.get(key)
                    if value is not None and (isinstance(value, bool) or not isinstance(value, int) or not 0 <= value < upper):
                        raise WorkflowError(f"Sensor model {name}.parameters.{key} must be an unsigned value below {upper}.")
                calibration = parameters.get("calibration_registers", {})
                if not isinstance(calibration, dict):
                    raise WorkflowError(f"Sensor model {name}.parameters.calibration_registers must map hexadecimal register addresses to bytes.")
                for key, value in calibration.items():
                    try:
                        address = int(key, 16) if isinstance(key, str) and key.lower().startswith("0x") else -1
                    except ValueError:
                        address = -1
                    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= 255 or not (0x88 <= address <= (0xa1 if model_type == "bme280" else 0x9f) or (model_type == "bme280" and 0xe1 <= address <= 0xe7)):
                        raise WorkflowError(f"Sensor model {name}.parameters.calibration_registers contains an unsupported register or non-byte value.")
            else:
                parameters = model.get("parameters", {})
                if not isinstance(parameters, dict):
                    raise WorkflowError(f"Sensor model {name}.parameters must be an object.")
                if model_type == "embedgym_bme280":
                    ranges = {"temperature_c": (-40.0, 85.0), "pressure_hpa": (300.0, 1100.0), "humidity_pct": (0.0, 100.0)}
                elif model_type == "embedgym_bmp280":
                    ranges = {"temperature_c": (-40.0, 85.0), "pressure_hpa": (300.0, 1100.0)}
                else:
                    ranges = {key: (-32768.0, 32767.0) for key in ("accel_x", "accel_y", "accel_z", "gyro_x", "gyro_y", "gyro_z")}
                    ranges["temperature_c"] = (-40.0, 85.0)
                for key, value in parameters.items():
                    limits = ranges.get(key)
                    if limits is None or isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not limits[0] <= value <= limits[1]:
                        raise WorkflowError(f"Sensor model {name}.parameters.{key} is unsupported or outside its allowed range.")
        elif model_type == "embedgym_hcsr04":
            trigger, echo = model.get("trigger_signal"), model.get("echo_signal")
            if trigger not in roles or roles[trigger]["role"] != "gpio_output" or echo not in roles or roles[echo]["role"] != "gpio_input":
                raise WorkflowError(f"HC-SR04 {name} needs gpio_output trigger_signal and gpio_input echo_signal.")
            distance = model.get("parameters", {}).get("distance_cm", 100.0)
            if isinstance(distance, bool) or not isinstance(distance, (int, float)) or not math.isfinite(distance) or not 2 <= distance <= 400:
                raise WorkflowError(f"HC-SR04 {name}.parameters.distance_cm must be from 2 to 400 cm.")
        elif model_type == "embedgym_ds18b20":
            signal = model.get("signal")
            if signal not in roles or roles[signal]["role"] != "gpio_input" or roles[signal].get("pull", "none") != "up":
                raise WorkflowError(f"DS18B20 {name}.signal must name a pull-up gpio_input signal for its 1-Wire bus.")
            temperature = model.get("parameters", {}).get("temperature_c", 25.0)
            if isinstance(temperature, bool) or not isinstance(temperature, (int, float)) or not math.isfinite(temperature) or not -55 <= temperature <= 125:
                raise WorkflowError(f"DS18B20 {name}.parameters.temperature_c must be from -55 to 125 C.")
        elif model_type == "embedgym_pa1616s":
            if bus_by_name.get(model.get("bus")) != "uart":
                raise WorkflowError(f"PA1616S {name} needs the configured UART bus.")
            parameters = model.get("parameters", {})
            if not isinstance(parameters, dict):
                raise WorkflowError(f"PA1616S {name}.parameters must be an object.")
            allowed = {"fix", "latitude", "longitude", "satellites", "altitude", "speed", "course", "interval_ms"}
            if set(parameters) - allowed or ("fix" in parameters and not isinstance(parameters["fix"], bool)):
                raise WorkflowError(f"PA1616S {name}.parameters contains unsupported fields.")
            for key, value in parameters.items():
                if key == "fix": continue
                low, high = (100, 10000) if key == "interval_ms" else (-1e9, 1e9)
                if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not low <= value <= high:
                    raise WorkflowError(f"PA1616S {name}.parameters.{key} must be a finite number in {low}..{high}.")
        elif model_type == "spi_exchange_device":
            if bus_by_name.get(model.get("bus")) != "spi":
                raise WorkflowError(f"SPI model {name} needs a configured bus.")
            cs = model.get("chip_select_signal")
            if cs is not None and (cs not in roles or roles[cs]["role"] != "gpio_output"):
                raise WorkflowError(f"SPI model {name}.chip_select_signal must name a gpio_output signal.")
            if cs is not None and cs in spi_chip_selects:
                raise WorkflowError(f"SPI chip-select signal {cs} is assigned to more than one model.")
            if cs is not None:
                spi_chip_selects.add(cs)
            if model.get("mode", "fixed") not in {"fixed", "echo"}:
                raise WorkflowError(f"SPI model {name}.mode must be fixed or echo.")
            if not isinstance(model.get("response_bytes", []), list) or not all(isinstance(x, int) and 0 <= x <= 255 for x in model.get("response_bytes", [])):
                raise WorkflowError(f"SPI model {name}.response_bytes must contain bytes.")
        elif model_type == "button":
            signal = model.get("signal")
            if signal not in roles or roles[signal]["role"] != "gpio_input":
                raise WorkflowError(f"Button {name}.signal must name a gpio_input signal.")
        elif model_type == "led":
            if isinstance(model.get("driver"), str):
                channel = model.get("channel")
                if isinstance(channel, bool) or not isinstance(channel, int) or not 1 <= channel <= 8:
                    raise WorkflowError(f"LED {name}.channel must be from 1 to 8 when using a driver.")
                if not isinstance(model.get("forward_biased_when_sinking"), bool):
                    raise WorkflowError(f"LED {name}.forward_biased_when_sinking must be boolean for driver wiring.")
            else:
                signal = model.get("signal")
                if signal not in roles or roles[signal]["role"] != "gpio_output":
                    raise WorkflowError(f"LED {name}.signal must name a gpio_output signal when no driver is configured.")
                if not isinstance(model.get("forward_biased_when_active", True), bool):
                    raise WorkflowError(f"LED {name}.forward_biased_when_active must be boolean.")
        elif model_type == "uln2803a":
            channels = model.get("channels")
            if not isinstance(channels, dict) or not channels:
                raise WorkflowError(f"ULN2803A {name}.channels must map channel numbers to GPIO output names.")
            for channel, signal in channels.items():
                if not str(channel).isdigit() or not 1 <= int(channel) <= 8:
                    raise WorkflowError(f"ULN2803A {name} channel keys must be 1..8.")
                if signal not in roles or roles[signal]["role"] != "gpio_output":
                    raise WorkflowError(f"ULN2803A {name} channel {channel} must name a gpio_output signal.")
            if not isinstance(model.get("input_active_level", True), bool):
                raise WorkflowError(f"ULN2803A {name}.input_active_level must be boolean.")
        else:
            driver, channel = model.get("driver"), model.get("channel")
            if not isinstance(driver, str) or not driver:
                raise WorkflowError(f"Load model {name}.driver must identify a driver model.")
            if isinstance(channel, bool) or not isinstance(channel, int) or not 1 <= channel <= 8:
                raise WorkflowError(f"Load model {name}.channel must be from 1 to 8.")
        model_names.add(name)
        model_by_name[name] = model
    for model in models:
        if model["type"] in {"led", "dc_motor_load", "buzzer_load"} and model.get("driver"):
            driver = model_by_name.get(model["driver"])
            if not driver or driver.get("type") != "uln2803a":
                raise WorkflowError(f"Load model {model['name']} must refer to a configured uln2803a model.")
            if str(model["channel"]) not in driver["channels"]:
                raise WorkflowError(f"Load model {model['name']} uses an unwired driver channel.")
    if data.get("reset_button", "none") not in {"none", "mcu_reset"}:
        raise WorkflowError("reset_button must be 'none' or 'mcu_reset'.")
    canonical = json.dumps(data, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()
