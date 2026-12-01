"""The bundled resolver must retain through-hole geometry from component schemas."""
import importlib.util
from pathlib import Path

from tools.kicad_library_generator.library_generation import PARSER_PLUGIN, to_kicad_parser_schema


def test_explicit_through_hole_pad_keeps_drill():
    spec = importlib.util.spec_from_file_location('eda_library_resolver_test', PARSER_PLUGIN / 'kicad_rule_resolver.py')
    resolver = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(resolver)
    component = {
        'component': {'manufacturer': 'test', 'mpn': 'test', 'pin_count': 1},
        'pins': [{'number': '1', 'name': 'P1', 'electrical_type': 'passive'}],
        'package': {'land_pattern': {'pads': [{
            'number': '1', 'shape': 'oval', 'x_mm': 0, 'y_mm': 0,
            'width_mm': 1.6, 'height_mm': 2, 'drill_diameter_mm': 0.9, 'plated': True,
        }]}},
    }
    converted = to_kicad_parser_schema(component, Path('test.json'))
    pads = resolver.explicit_pads_from_schema(converted['footprint_creation'])
    assert pads[0]['type'] == 'thru_hole'
    assert pads[0]['drill'] == 0.9
