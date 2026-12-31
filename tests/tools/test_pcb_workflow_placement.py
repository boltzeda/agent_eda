"""Regression tests for pcb_workflow semantic classification and fixed placement."""

from __future__ import annotations

from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
PLACEMENT_ENGINE_DIR = REPO_ROOT / "tools" / "pcb_workflow" / "placement_tool" / "engine"


@pytest.fixture(autouse=True)
def _engine_on_sys_path(monkeypatch):
    monkeypatch.syspath_prepend(str(PLACEMENT_ENGINE_DIR))


def _boxes_overlap(comp_a, comp_b) -> bool:
    from geometry_utils import bbox_from_center, bbox_overlap

    box_a = bbox_from_center(comp_a.ctr_x, comp_a.ctr_y, comp_a.get_x_length(), comp_a.get_y_length())
    box_b = bbox_from_center(comp_b.ctr_x, comp_b.ctr_y, comp_b.get_x_length(), comp_b.get_y_length())
    ox, oy = bbox_overlap(box_a, box_b)
    return ox > 0.0 and oy > 0.0


def test_sma_diodes_and_smaj_tvs_are_not_classified_as_fixed_antennas():
    from pcb import PCB, Component
    from semantic_placer import SemanticPlacer
    from semantic_rules import BoardType, ComponentClass, PlacementType

    pcb = PCB(width=60.0, height=45.0)
    diodes = [
        Component("D1", footprint_name="Diode_SMD:D_SMA", value="SS14", width=4.6, height=2.9),
        Component("D2", footprint_name="Diode_SMD:D_SMA_Handsoldering", value="SMAJ5.0A", width=4.6, height=2.9),
        Component("D3", footprint_name="Diode_SMD:D_DO-214AC_SMA", value="SMA6J15A", width=4.6, height=2.9),
        Component("D4", footprint_name="Diode_SMD:D_SMAF", value="SS34", width=4.6, height=2.9),
    ]
    for diode in diodes:
        pcb.add_component(diode)
    pcb.add_component(Component("C1", footprint_name="Capacitor_SMD:C_0603", value="C_Small", width=2.0, height=1.2))
    pcb.add_component(Component("J1", footprint_name="Connector_USB:USB_C_Receptacle", value="USB_C", width=9.0, height=7.5))

    placer = SemanticPlacer(pcb)
    placer.run()

    assert placer.board_type != BoardType.RF
    for diode in diodes:
        assert diode.semantic_class == ComponentClass.PASSIVE
        assert diode.placement_type == PlacementType.FREE
        assert diode.fixed is False
        assert (diode.ctr_x, diode.ctr_y) != (0.0, 0.0)
        assert 0.0 < diode.ctr_x < 60.0
        assert 0.0 < diode.ctr_y < 45.0

    for i, a in enumerate(diodes):
        for b in diodes[i + 1 :]:
            assert not _boxes_overlap(a, b), f"{a.name} and {b.name} stacked/overlapped"


@pytest.mark.parametrize(
    ("refdes", "footprint", "value"),
    [
        ("J1", "Connector_Coaxial:SMA_Amphenol_132134-11_Vertical", "Conn_Coaxial"),
        ("J2", "Connector_Coaxial:SMA_Molex_73251-2200_Horizontal", "RF_IN"),
        ("J3", "Connector_Coaxial:SMA_Custom_Edge", "RF_OUT"),
        ("J4", "CustomLib:Coax_Jack", "RP-SMA"),
        ("J5", "CustomLib:Coax_Jack", "SMA"),
    ],
)
def test_real_sma_connectors_classify_as_fixed_antennas_and_are_placed_off_origin(refdes, footprint, value):
    from pcb import PCB, Component
    from semantic_placer import SemanticPlacer
    from semantic_rules import BoardType, ComponentClass, PlacementType

    pcb = PCB(width=60.0, height=45.0)
    ant = Component(refdes, footprint_name=footprint, value=value, width=7.0, height=7.0)
    pcb.add_component(ant)
    pcb.add_component(Component("R1", footprint_name="Resistor_SMD:R_0603", value="10k", width=2.0, height=1.2))

    placer = SemanticPlacer(pcb)
    placer.run()

    assert placer.board_type == BoardType.RF
    assert ant.semantic_class == ComponentClass.ANTENNA
    assert ant.placement_type == PlacementType.FIXED
    assert ant.fixed is True
    assert (ant.ctr_x, ant.ctr_y) != (0.0, 0.0)
    assert 0.0 < ant.ctr_x < 60.0
    assert 0.0 < ant.ctr_y < 45.0


def test_fixed_protection_and_safety_components_do_not_stack_at_origin():
    from pcb import PCB, Component
    from semantic_placer import SemanticPlacer
    from semantic_rules import ComponentClass

    pcb = PCB(width=60.0, height=45.0)
    fixed_parts = [
        Component("D1", footprint_name="Diode_SMD:D_SMA", value="TVS_5V", width=4.6, height=2.9),
        Component("F1", footprint_name="Fuse:Fuse_1206", value="FUSE_1A", width=4.0, height=2.0),
        Component("K1", footprint_name="Relay_THT:Relay_SPDT", value="RELAY", width=10.0, height=8.0),
    ]
    for part in fixed_parts:
        pcb.add_component(part)
    pcb.add_component(Component("U1", footprint_name="Package_QFP:LQFP-48", value="STM32F103", width=9.0, height=9.0))

    placer = SemanticPlacer(pcb)
    placer.run()

    assert pcb.components["D1"].semantic_class == ComponentClass.PROTECTION
    assert pcb.components["F1"].semantic_class == ComponentClass.PROTECTION
    assert pcb.components["K1"].semantic_class == ComponentClass.SAFETY

    for part in fixed_parts:
        assert (part.ctr_x, part.ctr_y) != (0.0, 0.0)
        assert 0.0 < part.ctr_x < 60.0
        assert 0.0 < part.ctr_y < 45.0

    for i, a in enumerate(fixed_parts):
        for b in fixed_parts[i + 1 :]:
            assert not _boxes_overlap(a, b), f"{a.name} and {b.name} stacked/overlapped"
