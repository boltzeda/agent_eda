#!/usr/bin/env python3
"""Read a KiCad schematic directly with the local S-expression parser."""
from __future__ import annotations
import argparse, json, math, re, sys
from collections import defaultdict
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from tools.schematic_parser.kicad_parser.sexpr import child, children, parse, value

class ParseError(ValueError): pass

MCU_HINT = re.compile(r"(?:\bATMEGA\w*|\bATtiny\w*|\bESP32\w*\b|\bESP8266\b|\bSTM32\w*\b|\bNRF\d{4,5}\b|\bRP2040\b|\bPIC\d|\bMSP430\b|\bCH32\w*\b|\bMCU\b|MCU[_-])", re.I)
Point = tuple[float, float]

def _xy(node: list | None) -> Point | None:
    if node is None or len(node) < 3: return None
    try: return round(float(node[1]), 4), round(float(node[2]), 4)
    except (TypeError, ValueError): return None

def _on_segment(p: Point, a: Point, b: Point) -> bool:
    cross = (p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0])
    return abs(cross) < .001 and min(a[0],b[0])-.001 <= p[0] <= max(a[0],b[0])+.001 and min(a[1],b[1])-.001 <= p[1] <= max(a[1],b[1])+.001

class _UF:
    def __init__(self): self.p: dict[Point,Point] = {}
    def find(self,x):
        self.p.setdefault(x,x)
        if self.p[x] != x: self.p[x] = self.find(self.p[x])
        return self.p[x]
    def union(self,a,b):
        x,y=self.find(a),self.find(b)
        if x != y: self.p[y]=x

def _unit(symbol):
    instances=child(symbol,"instances"); project=child(instances,"project") if instances else None
    path=child(project,"path") if project else None
    return value(path,"unit","1") if path else "1"

def _pin_world(symbol, pin_at):
    origin=_xy(child(symbol,"at")); local=_xy(pin_at)
    if origin is None or local is None: return None
    at=child(symbol,"at"); angle=math.radians(float(at[3]) if at and len(at)>3 else 0)
    # KiCad library coordinates use positive Y upward; schematic sheet
    # coordinates use positive Y downward.
    lx, ly = local[0], -local[1]
    x=lx*math.cos(angle)-ly*math.sin(angle)
    y=lx*math.sin(angle)+ly*math.cos(angle)
    mirror=child(symbol,"mirror")
    if mirror and len(mirror)>1:
        if mirror[1]=="x": y=-y
        elif mirror[1]=="y": x=-x
    return round(origin[0]+x,4),round(origin[1]+y,4)

def parse_schematic_text(text: str, source: str) -> dict[str,Any]:
    try: root=parse(text)
    except ValueError as exc: raise ParseError(f"Invalid KiCad S-expression: {exc}") from exc
    if not root or root[0]!="kicad_sch": raise ParseError("Expected one (kicad_sch ...) root.")
    libroot=child(root,"lib_symbols")
    libs={str(x[1]):x for x in children(libroot,"symbol") if len(x)>1} if libroot else {}
    components_by_ref={}; pins_at=defaultdict(list); power_at=defaultdict(list)
    for sym in children(root,"symbol"):
        libid=value(sym,"lib_id"); lib=libs.get(libid); unit=_unit(sym)
        props={str(p[1]):str(p[2]) for p in children(sym,"property") if len(p)>2}
        ref,val=props.get("Reference",""),props.get("Value","")
        if not ref: continue
        # KiCad power symbols and power flags describe net semantics; they are
        # not physical parts with component pins in the exported inventory.
        if ref.startswith("#PWR"):
            pos=_xy(child(sym,"at"))
            if pos: power_at[pos].append(val)
            continue
        if ref.startswith("#"):
            continue
        component_pins=[]
        if lib:
            for unit_sym in children(lib,"symbol"):
                uname=str(unit_sym[1]) if len(unit_sym)>1 else ""
                # KiCad stores pins shared by every unit in `_0_...` symbol
                # blocks. Single-unit symbols such as SW_Push use this form.
                if f"_{unit}_" not in uname and "_0_" not in uname: continue
                for pin in children(unit_sym,"pin"):
                    number,name=value(pin,"number"),value(pin,"name")
                    at=child(pin,"at"); et=str(pin[1]) if len(pin)>1 else ""
                    pos=_pin_world(sym,at) if at else None
                    if not number: continue
                    component_pins.append({"number":number,"name":name,"electrical_type":et,"position":list(pos) if pos else None})
                    if pos: pins_at[pos].append({"reference":ref,"pin":number,"pin_name":name,"electrical_type":et})
        if ref in components_by_ref:
            component=components_by_ref[ref]
            if component["value"] != val or component["library_id"] != libid:
                raise ParseError(f"Conflicting symbol units for reference {ref}.")
            known={(pin["number"],pin["name"]) for pin in component["pins"]}
            for pin in component_pins:
                key=(pin["number"],pin["name"])
                if key not in known:
                    component["pins"].append(pin); known.add(key)
        else:
            components_by_ref[ref]={"reference":ref,"value":val,"library_id":libid,"footprint":props.get("Footprint",""),"datasheet":props.get("Datasheet",""),"description":props.get("Description",""),"fields":dict(sorted(props.items())),"pins":component_pins}
    components=list(components_by_ref.values())
    segments=[]; candidates=set(pins_at); labels=defaultdict(list)
    for wire in children(root,"wire"):
        pts=child(wire,"pts"); points=[_xy(x) for x in children(pts,"xy")] if pts else []
        points=[x for x in points if x is not None]
        for a,b in zip(points,points[1:]): segments.append((a,b)); candidates.update((a,b))
    junctions={_xy(child(x,"at")) for x in children(root,"junction")}; candidates.update(x for x in junctions if x)
    for tag in ("label","global_label","hierarchical_label"):
        for label in children(root,tag):
            pos=_xy(child(label,"at"))
            if pos: labels[pos].append(str(label[1])); candidates.add(pos)
    uf=_UF()
    for a,b in segments: uf.union(a,b)
    for point in candidates:
        uf.find(point)
        for a,b in segments:
            if _on_segment(point,a,b): uf.union(point,a)
    for location,names in power_at.items():
        labels[location].extend(names); candidates.add(location); uf.find(location)
        for a,b in segments:
            if _on_segment(location,a,b): uf.union(location,a)
    connected_pin_locations=set(labels)
    for location,items in pins_at.items():
        if len(items)>1 or any(_on_segment(location,a,b) for a,b in segments):
            connected_pin_locations.add(location)
    label_roots={}
    for loc,names in labels.items():
        for name in names:
            rid=uf.find(loc)
            if name in label_roots: uf.union(rid,label_roots[name])
            else: label_roots[name]=rid
    endpoints=defaultdict(list); net_labels=defaultdict(set)
    for loc,items in pins_at.items():
        if loc in connected_pin_locations:
            endpoints[uf.find(loc)].extend(items)
    for loc,names in labels.items(): net_labels[uf.find(loc)].update(names)
    nets=[]
    for i,(rid,nodes) in enumerate(sorted(endpoints.items(),key=lambda x:sorted((n["reference"],n["pin"]) for n in x[1])),1):
        nodes=sorted({(n["reference"],n["pin"]):n for n in nodes}.values(),key=lambda n:(n["reference"],n["pin"]))
        nets.append({"code":str(i),"name":sorted(net_labels[rid])[0] if net_labels[rid] else f"N${i}","nodes":nodes})
    connected={(n["reference"],n["pin"]) for net in nets for n in net["nodes"]}
    for comp in components:
        comp["connected_pins"]=[p["number"] for p in comp["pins"] if (comp["reference"],p["number"]) in connected]
        comp["unconnected_pins"]=[p["number"] for p in comp["pins"] if (comp["reference"],p["number"]) not in connected]
    components.sort(key=lambda c:c["reference"]); nets.sort(key=lambda n:n["name"])
    mcu=[c["reference"] for c in components if MCU_HINT.search(" ".join((c["value"],c["library_id"],c["description"],c["reference"]))) ]
    warnings=[]
    if not components: warnings.append("No placed components found.")
    if not nets: warnings.append("No connected component nets found.")
    if not mcu: warnings.append("No MCU candidate recognized; confirm the controller and firmware target.")
    elif len(mcu)>1: warnings.append(f"Multiple MCU candidates found ({', '.join(mcu)}); review required.")
    return {"schema_version":1,"source":{"path":str(Path(source).resolve()),"format":"KiCad schematic S-expression"},"target":{"mcu_component_candidates":mcu,"selected_mcu":mcu[0] if len(mcu)==1 else None},"components":components,"nets":nets,"warnings":warnings}

def parse_schematic(schematic:Path):
    path=schematic.expanduser().resolve()
    if not path.is_file() or path.suffix.lower()!=".kicad_sch": raise ParseError(f"Input must be an existing .kicad_sch file: {path}")
    try: return parse_schematic_text(path.read_text(encoding="utf-8"),str(path))
    except OSError as exc: raise ParseError(f"Cannot read schematic {path}: {exc}") from exc

def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__); p.add_argument("--schematic",required=True); p.add_argument("--out",required=True); a=p.parse_args(argv)
    try:
        manifest=parse_schematic(Path(a.schematic)); output=Path(a.out).expanduser().resolve(); output.parent.mkdir(parents=True,exist_ok=True); output.write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
    except (ParseError,OSError) as exc: print(f"error: {exc}",file=sys.stderr); return 2
    print(f"Parsed {len(manifest['components'])} components and {len(manifest['nets'])} nets directly from S-expression.")
    if manifest["target"]["selected_mcu"] is None: print("MCU target not selected; inspect warnings.")
    print(output); return 0

if __name__=="__main__": raise SystemExit(main())
