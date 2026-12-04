#!/usr/bin/env python3
"""Serve unchanged EmbedGym peripheral models to the local simulation backend."""
from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path

VENDOR_PARTS = Path(__file__).resolve().parents[0].parent / "embedgym" / "parts"
sys.path.insert(0, str(VENDOR_PARTS))

from embedgym_parts.i2c.bme280 import BME280Slave
from embedgym_parts.i2c.bmp280 import BMP280Slave
from embedgym_parts.i2c.mpu6050 import MPU6050Slave
from embedgym_parts.hc_sr04 import HcSr04
from embedgym_parts.ds18b20 import Ds18b20Slave
from embedgym_parts.pa1616s import FRAMING, PA1616SModule
from embedgym_parts.i2c.protocol import (
    I2C_FINISH,
    I2C_NACK,
    I2C_READ,
    I2C_START_RECV,
    I2C_START_SEND,
    I2C_WRITE,
)


class VirtualClock:
    def __init__(self) -> None:
        self.time_ns = 0

    def now_ns(self) -> int:
        return self.time_ns


class DeviceState:
    def __init__(self, request: dict) -> None:
        model_type = request["type"]
        address = request.get("address")
        params = request.get("parameters", {})
        self.clock = None
        self.pending = []
        self.now_ns = 0
        self.listening = True
        self.rx_bytes = []
        self.deadlines = []
        if model_type == "embedgym_bme280":
            self.clock = VirtualClock()
            self.device = BME280Slave(addr=address, now_ns=self.clock.now_ns)
            self.device.update(
                temperature_c=params.get("temperature_c"),
                pressure_hpa=params.get("pressure_hpa"),
                humidity_pct=params.get("humidity_pct"),
            )
        elif model_type == "embedgym_bmp280":
            self.device = BMP280Slave(addr=address)
            if "temperature_c" in params or "pressure_hpa" in params:
                self.device.update(
                    params.get("temperature_c", 25.0),
                    params.get("pressure_hpa", 1013.25),
                )
        elif model_type == "embedgym_mpu6050":
            self.device = MPU6050Slave(addr=address)
            self.device.update(
                accel_x=params.get("accel_x", 0.0),
                accel_y=params.get("accel_y", 0.0),
                accel_z=params.get("accel_z", 1.0),
                gyro_x=params.get("gyro_x", 0.0),
                gyro_y=params.get("gyro_y", 0.0),
                gyro_z=params.get("gyro_z", 0.0),
                temp=params.get("temperature_c", 25.0),
            )
        elif model_type == "embedgym_hcsr04":
            self.device = HcSr04(self._drive, params.get("distance_cm", 100.0))
        elif model_type == "embedgym_ds18b20":
            self.device = Ds18b20Slave(lambda: params.get("temperature_c", 25.0), self._drive)
        elif model_type == "embedgym_pa1616s":
            self.device = PA1616SModule(self._now, self._receiver, self.rx_bytes.append,
                                        self.deadlines.append, None, None)
            params = dict(params)
            interval_ms = params.pop("interval_ms", None)
            self.device.update(params)
            if interval_ms is not None:
                self.device.model.interval_ms = interval_ms
            self.device.start(0)
        else:
            raise ValueError(f"Unsupported EmbedGym I2C model type: {model_type}")

    def _drive(self, level, at_ns):
        self.pending.append({"level": bool(level), "at_ns": int(at_ns)})

    def _now(self):
        return self.now_ns

    def _receiver(self):
        return FRAMING if self.listening else None


STREAM_TYPES = {"embedgym_hcsr04", "embedgym_ds18b20", "embedgym_pa1616s"}


def process_request(request: dict, states: dict) -> dict:
    name = request["name"]
    state = states.get(name)
    if state is None:
        state = DeviceState(request)
        states[name] = state
    if request["type"] in STREAM_TYPES:
        state.now_ns = int(request.get("now_ns", 0))
        state.listening = bool(request.get("listening", True))
        operation = request.get("operation")
        if operation == "start":
            pass
        elif request["type"] == "embedgym_hcsr04" and operation == "trigger":
            state.device.on_trig(bool(request["high"]), state.now_ns)
        elif request["type"] == "embedgym_ds18b20" and operation == "line":
            state.device.on_line(bool(request["high"]), state.now_ns)
        elif request["type"] == "embedgym_pa1616s" and operation == "tx_byte":
            state.device.on_byte(int(request["byte"]), request.get("framing", FRAMING))
        elif request["type"] == "embedgym_pa1616s" and operation == "tick":
            state.device.tick(state.now_ns)
        else:
            raise ValueError(f"Unsupported {request['type']} operation: {operation}")
        drives = list(state.pending)
        state.pending.clear()
        rx_bytes = list(state.rx_bytes)
        state.rx_bytes.clear()
        deadlines = list(state.deadlines)
        state.deadlines.clear()
        return {"id": request["id"], "results": [], "drives": drives,
                "rx_bytes": rx_bytes, "next_deadline_ns": min(deadlines) if deadlines else None}
    expected_class = {
        "embedgym_bme280": BME280Slave,
        "embedgym_bmp280": BMP280Slave,
        "embedgym_mpu6050": MPU6050Slave,
    }.get(request["type"])
    if expected_class is None or not isinstance(state.device, expected_class):
        raise ValueError(f"Model type changed during run for {name}")
    results = []
    for operation in request["operations"]:
        if state.clock is not None:
            state.clock.time_ns = operation["time_us"] * 1000
        results.append(state.device.handle_event(operation["event"]))
    return {"id": request["id"], "results": results}


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: bridge.py EXCHANGE_DIRECTORY", file=sys.stderr)
        return 2
    states = {}
    directory = Path(sys.argv[1])
    (directory / "ready").touch()
    while True:
        requests = sorted(directory.glob("request-*.json"))
        if not requests:
            time.sleep(0.001)
            continue
        for path in requests:
            request = {}
            try:
                request = json.loads(path.read_text(encoding="utf-8"))
                response = process_request(request, states)
            except Exception as exc:  # Return model errors to Node, not stdout diagnostics.
                response = {"id": request.get("id") if isinstance(request, dict) else None,
                            "error": f"{type(exc).__name__}: {exc}"}
            response_path = directory / path.name.replace("request-", "response-", 1)
            temporary = response_path.with_suffix(".tmp")
            temporary.write_text(json.dumps(response, separators=(",", ":")), encoding="utf-8")
            os.replace(temporary, response_path)
            path.unlink()


if __name__ == "__main__":
    raise SystemExit(main())
