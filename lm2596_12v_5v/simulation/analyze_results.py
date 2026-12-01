#!/usr/bin/env python3
"""Recompute scalar metrics from the ngspice wrdata transient output."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "transient.dat"
WINDOW_START = 19e-3
WINDOW_STOP = 20e-3
LOAD_OHM = 10.0

rows = 0
v_sum = fb_sum = duty_sum = 0.0
v_min = float("inf")
v_max = float("-inf")
il_max = float("-inf")
startup_max = float("-inf")
startup_max_time = 0.0
with DATA.open(encoding="utf-8") as handle:
    for line in handle:
        columns = [float(value) for value in line.split()]
        if len(columns) != 8:
            raise ValueError(f"expected 8 columns, got {len(columns)}")
        t, vout, fb, il, duty = columns[0], columns[1], columns[3], columns[5], columns[7]
        if t <= WINDOW_STOP and vout > startup_max:
            startup_max, startup_max_time = vout, t
        if WINDOW_START <= t <= WINDOW_STOP:
            rows += 1
            v_sum += vout
            fb_sum += fb
            duty_sum += duty
            v_min = min(v_min, vout)
            v_max = max(v_max, vout)
            il_max = max(il_max, il)
if not rows:
    raise RuntimeError("no transient rows in requested measurement window")

v_avg = v_sum / rows
out = {
    "measurement_rows": rows,
    "vout_avg_V": v_avg,
    "vout_min_V": v_min,
    "vout_max_V": v_max,
    "vout_ripple_pp_mV": (v_max - v_min) * 1e3,
    "vout_delta_from_5V_mV": (v_avg - 5.0) * 1e3,
    "vout_delta_from_5V_percent": (v_avg - 5.0) / 5.0 * 100.0,
    "fb_avg_V": fb_sum / rows,
    "load_current_avg_A": v_avg / LOAD_OHM,
    "inductor_current_max_A": il_max,
    "duty_command_avg": duty_sum / rows,
    "startup_vout_max_V": startup_max,
    "startup_vout_max_time_s": startup_max_time,
}
expected = json.loads((ROOT / "results.json").read_text(encoding="utf-8"))["measurements"]
for key, value in out.items():
    if key == "measurement_rows":
        continue
    if abs(value - expected[key]) > 1e-6:
        raise AssertionError(f"{key}: computed {value}, recorded {expected[key]}")
print(json.dumps(out, indent=2))
print("RESULTS_REPRODUCIBILITY=PASS")
