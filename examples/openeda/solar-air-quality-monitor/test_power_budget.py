"""Tests for the reference project's daily energy calculator."""

import unittest

from power_budget import calculate_budget


def example_inputs():
    return {
        "panel": {
            "rated_power_w": 5,
            "peak_sun_hours_per_day": 4,
            "derating_factor": 0.7,
            "charger_efficiency": 0.85,
        },
        "battery": {
            "capacity_mah": 5000,
            "nominal_voltage_v": 3.7,
            "usable_fraction": 0.8,
        },
        "loads": [
            {
                "name": "synthetic test load",
                "rail_voltage_v": 5,
                "active_current_ma": 100,
                "duty_cycle": 1,
                "converter_efficiency": 0.8,
            }
        ],
    }


class PowerBudgetTests(unittest.TestCase):
    def test_daily_energy_and_autonomy(self):
        result = calculate_budget(example_inputs())

        self.assertAlmostEqual(result["rail_load_wh_per_day"], 12)
        self.assertAlmostEqual(result["battery_draw_wh_per_day"], 15)
        self.assertAlmostEqual(result["usable_battery_wh"], 14.8)
        self.assertAlmostEqual(result["estimated_battery_autonomy_days"], 14.8 / 15)
        self.assertAlmostEqual(result["estimated_solar_energy_wh_per_day"], 11.9)
        self.assertAlmostEqual(result["daily_energy_margin_wh"], -3.1)

    def test_duty_cycle_reduces_load_energy(self):
        data = example_inputs()
        data["loads"][0]["duty_cycle"] = 0.5

        result = calculate_budget(data)

        self.assertAlmostEqual(result["rail_load_wh_per_day"], 6)
        self.assertAlmostEqual(result["battery_draw_wh_per_day"], 7.5)

    def test_missing_input_fails_explicitly(self):
        data = example_inputs()
        data["panel"]["peak_sun_hours_per_day"] = None

        with self.assertRaisesRegex(
            ValueError, "panel.peak_sun_hours_per_day must be a number"
        ):
            calculate_budget(data)

    def test_efficiency_outside_range_fails(self):
        data = example_inputs()
        data["loads"][0]["converter_efficiency"] = 1.1

        with self.assertRaisesRegex(
            ValueError, "loads\\[0\\].converter_efficiency must be at most 1"
        ):
            calculate_budget(data)

    def test_boolean_is_not_accepted_as_a_number(self):
        data = example_inputs()
        data["battery"]["usable_fraction"] = True

        with self.assertRaisesRegex(
            ValueError, "battery.usable_fraction must be a number"
        ):
            calculate_budget(data)


if __name__ == "__main__":
    unittest.main()
