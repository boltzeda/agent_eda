from pathlib import Path
from circuit_synth import Component, Net, circuit
from circuit_synth.kicad.sch_gen.main_generator import SchematicGenerator

@circuit(name="lm2596_buck")
def build():
    vin, sw, vout, fb, gnd = (Net(n) for n in ("VIN", "SW", "VOUT", "FB", "GND"))
    u1 = Component(symbol="Regulator_Switching:LM2596T-ADJ", ref="U1", value="LM2596T-ADJ", footprint="Package_TO_SOT_THT:TO-220-5_P3.4x3.7mm_StaggerOdd_Lead3.8mm_Vertical")
    u1["1"] += vin
    u1["2"] += sw
    u1["3"] += gnd
    u1["4"] += fb
    u1["5"] += gnd

    d1 = Component(symbol="Device:D_Schottky", ref="D1", value="1N5822", footprint="Diode_THT:D_DO-201AD_P15.24mm_Horizontal")
    d1["1"] += sw  # cathode
    d1["2"] += gnd  # anode
    l1 = Component(symbol="Device:L", ref="L1", value="68 uH", footprint="Inductor_THT:L_Radial_D10.0mm_P5.00mm_Fastron_07P")
    l1["1"] += sw
    l1["2"] += vout

    cin = Component(symbol="Device:C_Polarized", ref="C1", value="470 uF", footprint="Capacitor_THT:CP_Radial_D10.0mm_P5.00mm")
    cin["1"] += vin
    cin["2"] += gnd
    cinb = Component(symbol="Device:C", ref="C2", value="100 nF", footprint="Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm")
    cinb["1"] += vin
    cinb["2"] += gnd
    cout = Component(symbol="Device:C_Polarized", ref="C3", value="220 uF", footprint="Capacitor_THT:CP_Radial_D8.0mm_P3.50mm")
    cout["1"] += vout
    cout["2"] += gnd
    coutb = Component(symbol="Device:C", ref="C4", value="100 nF", footprint="Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm")
    coutb["1"] += vout
    coutb["2"] += gnd

    # TI LM2596 equation: VOUT = 1.23 * (1 + R2/R1), with R2 upper (VOUT-FB)
    # and R1 lower (FB-GND). These values produce about 5.03 V nominal.
    rtop = Component(symbol="Device:R", ref="R2", value="3.09 kOhm", footprint="Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal")
    rtop["1"] += vout
    rtop["2"] += fb
    rbot = Component(symbol="Device:R", ref="R1", value="1 kOhm", footprint="Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal")
    rbot["1"] += fb
    rbot["2"] += gnd
    load = Component(symbol="Device:R", ref="R3", value="10 Ohm LOAD", footprint="Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal")
    load["1"] += vout
    load["2"] += gnd

    j1 = Component(symbol="Connector_Generic:Conn_01x02", ref="J1", value="12V INPUT", footprint="Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical")
    j1["1"] += vin
    j1["2"] += gnd
    j2 = Component(symbol="Connector_Generic:Conn_01x02", ref="J2", value="5V OUTPUT", footprint="Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical")
    j2["1"] += vout
    j2["2"] += gnd

    # ERC markers for externally supplied VIN and return; no physical BOM part.
    vin_flag = Component(symbol="power:PWR_FLAG", ref="#FLG01", value="PWR_FLAG")
    vin_flag["1"] += vin
    gnd_flag = Component(symbol="power:PWR_FLAG", ref="#FLG02", value="PWR_FLAG")
    gnd_flag["1"] += gnd


def main():
    out = Path(__file__).resolve().parent
    design = build()
    json_path = out / "lm2596_buck.json"
    design.generate_json_netlist(str(json_path))
    result = SchematicGenerator(str(out.parent), out.name).generate_project(
        json_file=str(json_path), force_regenerate=True, generate_pcb=False,
        placement_algorithm="hierarchical", schematic_placement="connection_aware")
    if not result.get("success", True):
        raise RuntimeError(result.get("error", "KiCad generation failed"))

if __name__ == "__main__":
    main()
