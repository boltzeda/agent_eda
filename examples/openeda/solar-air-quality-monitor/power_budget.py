#!/usr/bin/env python3
"""Estimate daily energy use and solar harvest from sourced project inputs."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any


def _number(
    value: Any,
    field: str,
    *,
    minimum: float | None = None,
    maximum: float | None = None,
    exclusive_minimum: bool = False,
) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(
            f"{field} must be a number; provide a sourced or measured value"
        )
    result = float(value)
    if not math.isfinite(result):
        raise ValueError(f"{field} must be finite")
    below_minimum = (
        result <= minimum if exclusive_minimum else result < minimum
    ) if minimum is not None else False
    if below_minimum:
        operator = "greater than" if exclusive_minimum else "at least"
        raise ValueError(f"{field} must be {operator} {minimum}")
    if maximum is not None and result > maximum:
        raise ValueError(f"{field} must be at most {maximum}")
    return result


def _mapping(value: Any, field: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{field} must be an object")
    return value


def calculate_budget(data: dict[str, Any]) -> dict[str, Any]:
    """Calculate a daily energy balance; this is not a hardware validation."""
    panel = _mapping(data.get("panel"), "panel")
    battery = _mapping(data.get("battery"), "battery")
    loads = data.get("loads")
    if not isinstance(loads, list) or not loads:
        raise ValueError("loads must be a non-empty list")

    panel_power_w = _number(
        panel.get("rated_power_w"),
        "panel.rated_power_w",
        minimum=0,
        exclusive_minimum=True,
    )
    peak_sun_hours = _number(
        panel.get("peak_sun_hours_per_day"), "panel.peak_sun_hours_per_day", minimum=0
    )
    panel_derating = _number(
        panel.get("derating_factor"), "panel.derating_factor",
        minimum=0, maximum=1, exclusive_minimum=True,
    )
    charger_efficiency = _number(
        panel.get("charger_efficiency"), "panel.charger_efficiency",
        minimum=0, maximum=1, exclusive_minimum=True,
    )
    capacity_mah = _number(
        battery.get("capacity_mah"), "battery.capacity_mah",
        minimum=0, exclusive_minimum=True,
    )
    nominal_voltage = _number(
        battery.get("nominal_voltage_v"), "battery.nominal_voltage_v",
        minimum=0, exclusive_minimum=True,
    )
    usable_fraction = _number(
        battery.get("usable_fraction"), "battery.usable_fraction",
        minimum=0, maximum=1, exclusive_minimum=True,
    )

    rail_load_wh_per_day = 0.0
    battery_draw_wh_per_day = 0.0
    load_results = []
    for index, raw_load in enumerate(loads):
        field = f"loads[{index}]"
        load = _mapping(raw_load, field)
        name = load.get("name")
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"{field}.name must be a non-empty string")
        voltage = _number(
            load.get("rail_voltage_v"), f"{field}.rail_voltage_v",
            minimum=0, exclusive_minimum=True,
        )
        current_ma = _number(
            load.get("active_current_ma"),
            f"{field}.active_current_ma",
            minimum=0,
        )
        duty_cycle = _number(
            load.get("duty_cycle"), f"{field}.duty_cycle", minimum=0, maximum=1
        )
        efficiency = _number(
            load.get("converter_efficiency"), f"{field}.converter_efficiency",
            minimum=0, maximum=1, exclusive_minimum=True,
        )

        rail_energy = voltage * current_ma / 1000 * 24 * duty_cycle
        battery_energy = rail_energy / efficiency
        rail_load_wh_per_day += rail_energy
        battery_draw_wh_per_day += battery_energy
        load_results.append(
            {
                "name": name,
                "rail_energy_wh_per_day": rail_energy,
                "battery_energy_wh_per_day": battery_energy,
            }
        )

    usable_battery_wh = capacity_mah / 1000 * nominal_voltage * usable_fraction
    solar_energy_wh_per_day = (
        panel_power_w * peak_sun_hours * panel_derating * charger_efficiency
    )
    autonomy_days = (
        usable_battery_wh / battery_draw_wh_per_day
        if battery_draw_wh_per_day > 0
        else None
    )

    return {
        "loads": load_results,
        "rail_load_wh_per_day": rail_load_wh_per_day,
        "battery_draw_wh_per_day": battery_draw_wh_per_day,
        "usable_battery_wh": usable_battery_wh,
        "estimated_battery_autonomy_days": autonomy_days,
        "estimated_solar_energy_wh_per_day": solar_energy_wh_per_day,
        "daily_energy_margin_wh": solar_energy_wh_per_day - battery_draw_wh_per_day,
        "limitations": [
            "First-order daily energy estimate; not a runtime guarantee.",
            "Does not model transients, weather variation, temperature, battery "
            "aging, or controller dynamics.",
            "Inputs must be checked against exact part datasheets or measurements.",
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "input",
        type=Path,
        help="JSON file containing sourced or measured inputs",
    )
    args = parser.parse_args()

    try:
        with args.input.open(encoding="utf-8") as source:
            data = json.load(source)
        if not isinstance(data, dict):
            raise ValueError("input document must be a JSON object")
        result = calculate_budget(data)
    except (OSError, json.JSONDecodeError, ValueError) as error:
        parser.error(str(error))

    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
