# Solar-powered air-quality monitor

**Status:** reference brief and power-budget calculator only. This directory does
not contain a verified schematic, PCB, bill of materials, or hardware test
results.

This project organizes the solar-powered air-quality monitor requirements from
the [OpenEDA Challenge problem statements](https://docs.google.com/document/d/1ZyKogjsJq3TNxYKat9i6mNu3bxirSRMRllNPHhHFs7k/edit?usp=sharing)
and provides a repeatable way to calculate an energy budget once sourced or
measured load data is available.

## Challenge requirements

| Requirement | Stated value |
|---|---:|
| Solar panel | 6 V, 5 W |
| Battery | 3.7 V, 5,000 mAh |
| Power rails | 5 V and 3.3 V |
| Measurements | PM2.5, CO₂, temperature, and humidity |

The challenge describes these as proposed benchmark requirements. It does not
specify exact components, sampling intervals, autonomy, location, enclosure, or
acceptance limits for power consumption.

## Functional architecture

```mermaid
flowchart LR
    PV[6 V / 5 W panel] --> CHG[Battery-compatible charging and protection]
    BAT[3.7 V / 5,000 mAh battery] <--> CHG
    BAT --> R5[5 V conversion]
    BAT --> R3[3.3 V regulation]
    R5 --> PM[PM2.5 sensor]
    R3 --> MCU[Controller and power monitoring]
    R3 --> CTH[CO₂, temperature, and humidity sensor]
    PM --> MCU
    CTH --> MCU
```

This is a block diagram, not a circuit topology. It intentionally leaves the
charger, protection, regulators, sensors, and controller unselected until their
requirements and datasheets are reviewed. The stated 3.7 V battery value alone
does not establish the cell chemistry or protection requirements.

## Decisions required before schematic work

- Confirm the battery chemistry, cell format, built-in protection, and permitted
  charge and discharge limits.
- Select a charger that is appropriate for the panel's actual voltage-current
  curve. The challenge's 6 V and 5 W ratings do not provide panel `Vmp`, `Imp`,
  temperature behavior, or a charging-current target.
- Select exact sensor and controller parts; record their supply ranges,
  interface levels, active and sleep current, and startup behavior.
- Define the location-specific solar resource, panel orientation, shading, and
  derating assumptions.
- Set sampling, reporting, and radio duty cycles, plus any battery-autonomy
  target.
- Define thermal, enclosure, ingress, and service requirements.

## Energy-budget model

`power_budget.py` reads a JSON input file and reports:

- daily energy used by each load at its supply rail;
- estimated energy drawn from the battery after each load's conversion loss;
- estimated usable battery energy and autonomy under the supplied inputs; and
- estimated daily solar energy after derating and charger efficiency.

The model is a first-order daily energy balance. It does not model transient
loads, seasonal variation, shading over time, charge-controller dynamics,
battery aging, temperature, or battery protection. Its results do not establish
that the design meets a runtime target. `active_current_ma` is the load's current
while active; use a separate row for a distinct sleep state.

Copy `budget-input.example.json` to a working file, replace every `null` with a
value supported by a part datasheet, measurement, or cited site-specific solar
resource, then run:

```bash
python3 examples/openeda/solar-air-quality-monitor/power_budget.py budget-input.json
```

Run the calculator's tests from the repository root:

```bash
python3 -m unittest discover \
  -s examples/openeda/solar-air-quality-monitor \
  -p 'test_*.py' -v
```

The test fixtures use synthetic values to check arithmetic and validation. They
are not proposed component specifications or design results.

## Safety and validation status

The design uses low-voltage inputs, but lithium-cell charging and stored energy
still require careful component selection and review. Do not connect a battery
or solar panel based only on this reference brief. Before hardware use, verify
the exact charger and protection circuit against the selected cell
manufacturer's limits, check thermal behavior and fault conditions, and inspect
the finished schematic and board with the applicable electrical checks.

No schematic ERC, circuit simulation, battery test, solar test, PCB design-rule
check, or physical validation has been performed for this project.
