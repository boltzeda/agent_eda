# NE555 Astable LED-Blinker — Design Notes

**Deliverables (SVG + PNG):** `schematic.svg` / `schematic.png`, `pcb.svg` / `pcb.png` (this folder).

## What this is
A hand-laid, illustrative 555 LED-blinker design, generated because the native KiCad toolchain
(`kicad-cli`, the repo-local `kicad_generation` plugin) is **not installed** on this host.
The schematic is a correct, complete astable circuit; the PCB is an **illustrative layout sketch
— not a routed, fabrication-ready board** (no DRC, approximate footprints, no track-width/clearance
verification).

## Circuit (user-chosen default, stated as an assumption)
- NE555 astable blinker, 5 V single supply, DIP-8.
- R1 = 1 kΩ (VCC→DIS), R2 = 68 kΩ (DIS→THR/TRIG), C1 = 10 µF (THR/TRIG→GND).
- Timing: f ≈ 1.44 / ((R1 + 2·R2)·C1) = 1.44 / (137 kΩ · 10 µF) ≈ **1.05 Hz**
- Pins 2 & 6 tied together (TRIG/THRESHOLD). Pin 7 = DIS. RESET (pin 4) tied to +5 V.
- Pin 8 (VCC) + pin 4 (RST) tied to +5 V. Pin 1 → GND.
- Pin 5 (CTRL) → C2 = 100 nF → GND.
- Pin 3 (OUT) → R3 = 330 Ω → D1 (red LED) → GND.
- J1 = 2-pin screw header / header pads for 5 V in (5V + GND).

## Pin map / netlist (NE555)
| Pin | Function | Net |
|---|---|---|
| 1 | GND | GND |
| 2 | TRIG | THR/TRIG (pins 2 & 6) |
| 3 | OUT | OUT → R3 → LED → GND |
| 4 | RESET | +5 V (tie high) |
| 5 | CONTROL | C2 100 nF → GND |
| 6 | THRESHOLD | THR/TRIG (pins 2 & 6) |
| 7 | DISCHARGE | DIS node (R1/R2) |
| 8 | VCC | +5 V |

## Layout sketch parameters
- Board outline: ~50.4 mm × 34.6 mm, 4× mounting holes Ø7.5 mm in corners (illustrative).
- Single-layer top view, hand-laid (not routed). Components: U1 DIP-8, J1 2-pin, R1/R2/R3, C1 (10 µF electrolytic), C2 (100 nF), D1 LED.
- Traces color-coded: red = +5 V, black = GND, amber = timing nets, orange = OUT.

## What is NOT verified / not done
- **No KiCad/native schematic or board** (kicad-cli / kicad_generation not available on this host).
- **No simulation** (no SPICE model wired up; frequency is an ideal estimate: real timing drifts with tolerance, electrolytic tolerance, supply variation, 555 tempco).
- **No ERC / DRC**, no track-width or clearance check, no impedance/thermal check.
- **No fabrication-readiness** — do not order or build as-is. Verify with a real tool
  (KiCad + DRC) and confirm the NE555 package/footprint (DIP-8 vs SOIC) before fabrication.
- Sketch dimensions are approximate, not scaled.

## How to make it real (next steps)
1. Re-create this in KiCad: NE555 symbol + footprint, route (J1 → U1/R1/R2/C1/C2/R3/D1), run DRC.
2. Validate the 555 model with LTspice/PSpice if a simulation is wanted.
3. Confirm part availability and tolerances (C1 electrolytic ±20% typical, R ±5%).

## Files
- `schematic.svg` / `schematic.png` — vector schematic (hand-drawn, verified wiring).
- `pcb.svg` / `pcb.png` — illustrative layout sketch (hand-laid, not routed).
- This `DESIGN.md` — design notes and honesty ledger.
