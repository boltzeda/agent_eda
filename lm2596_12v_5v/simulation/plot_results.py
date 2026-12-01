#!/usr/bin/env python3
"""Create self-contained SVG plots from ngspice wrdata output."""
from __future__ import annotations

from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "transient.dat"


def read_data():
    points = []
    with DATA.open(encoding="utf-8") as handle:
        for line in handle:
            c = [float(x) for x in line.split()]
            if len(c) != 8:
                raise ValueError(f"expected 8 columns, got {len(c)}")
            points.append((c[0], c[1], c[3], c[5]))
    if not points:
        raise RuntimeError("transient dataset is empty")
    return points


def make_svg(path: Path, title: str, x_label: str, y_label: str,
             series: list[tuple[str, list[tuple[float, float]], str]],
             xmin: float, xmax: float, ymin: float, ymax: float,
             y_ticks: list[float], x_ticks: list[float],
             references: list[tuple[float, str, str]] | None = None):
    width, height = 1200, 680
    left, right, top, bottom = 105, 45, 80, 100
    pw, ph = width-left-right, height-top-bottom
    def sx(x): return left + (x-xmin)/(xmax-xmin)*pw
    def sy(y): return top + (ymax-y)/(ymax-ymin)*ph
    bits = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
            '<rect width="100%" height="100%" fill="white"/>',
            '<style>text{font-family:Arial,sans-serif;fill:#222}.grid{stroke:#ddd;stroke-width:1}.axis{stroke:#222;stroke-width:2}.tick{font-size:14px}.title{font-size:23px;font-weight:bold}.label{font-size:17px}.legend{font-size:15px}</style>',
            f'<text x="{width/2}" y="38" text-anchor="middle" class="title">{escape(title)}</text>']
    for y in y_ticks:
        yy=sy(y)
        bits.append(f'<line x1="{left}" y1="{yy:.2f}" x2="{left+pw}" y2="{yy:.2f}" class="grid"/>')
        bits.append(f'<text x="{left-12}" y="{yy+5:.2f}" text-anchor="end" class="tick">{y:g}</text>')
    for x in x_ticks:
        xx=sx(x)
        bits.append(f'<line x1="{xx:.2f}" y1="{top}" x2="{xx:.2f}" y2="{top+ph}" class="grid"/>')
        bits.append(f'<text x="{xx:.2f}" y="{top+ph+26}" text-anchor="middle" class="tick">{x:g}</text>')
    bits.append(f'<line x1="{left}" y1="{top+ph}" x2="{left+pw}" y2="{top+ph}" class="axis"/>')
    bits.append(f'<line x1="{left}" y1="{top}" x2="{left}" y2="{top+ph}" class="axis"/>')
    for val,label,color in references or []:
        yy=sy(val)
        bits.append(f'<line x1="{left}" y1="{yy:.2f}" x2="{left+pw}" y2="{yy:.2f}" stroke="{color}" stroke-width="2" stroke-dasharray="8 6"/>')
        bits.append(f'<text x="{left+pw-8}" y="{yy-7:.2f}" text-anchor="end" class="tick" fill="{color}">{escape(label)}</text>')
    legend_x=left+16
    for idx,(name,data,color) in enumerate(series):
        coords=[]
        for x,y in data:
            if xmin <= x <= xmax:
                coords.append(f'{sx(x):.2f},{sy(y):.2f}')
        bits.append(f'<polyline fill="none" stroke="{color}" stroke-width="2" points="{" ".join(coords)}"/>')
        ly=top+24+idx*24
        bits.append(f'<line x1="{legend_x}" y1="{ly}" x2="{legend_x+32}" y2="{ly}" stroke="{color}" stroke-width="3"/>')
        bits.append(f'<text x="{legend_x+40}" y="{ly+5}" class="legend">{escape(name)}</text>')
    bits.append(f'<text x="{left+pw/2}" y="{height-28}" text-anchor="middle" class="label">{escape(x_label)}</text>')
    bits.append(f'<text transform="translate(28 {top+ph/2}) rotate(-90)" text-anchor="middle" class="label">{escape(y_label)}</text>')
    bits.append('</svg>')
    path.write_text('\n'.join(bits), encoding="utf-8")


def downsample(data, target):
    step=max(1, len(data)//target)
    return data[::step]


def main():
    points=read_data()
    vout=[(t*1e3,v) for t,v,fb,il in points]
    steady=[(t*1e3,v) for t,v,fb,il in points if 19e-3 <= t <= 20e-3]
    if not steady:
        raise RuntimeError("no samples in 19–20 ms steady-state window")
    vmin=min(y for x,y in steady); vmax=max(y for x,y in steady)
    pad=max(0.002,(vmax-vmin)*0.18)
    make_svg(ROOT/'vout_startup.svg','Buck output startup transient','Time (ms)','VOUT (V)',
             [('VOUT',downsample(vout,1800),'#1769aa')],0,20,0,5.5,
             [0,1,2,3,4,5],[0,2,4,6,8,10,12,14,16,18,20],
             [(5.0,'5.0 V target','#ba2d2d')])
    make_svg(ROOT/'vout_steady_ripple.svg','Buck output ripple (19–20 ms window)','Time (ms)','VOUT (V)',
             [('VOUT',downsample(steady,3500),'#1769aa')],19,20,vmin-pad,vmax+pad,
             [round(vmin-pad,3),round((vmin+vmax)/2,3),round(vmax+pad,3)],
             [19,19.2,19.4,19.6,19.8,20],
             [(sum(y for x,y in steady)/len(steady),'Window average','#ba2d2d')])
    print(f'INPUT_POINTS={len(points)} STEADY_POINTS={len(steady)}')
    print(f'STARTUP_GRAPH={ROOT / "vout_startup.svg"}')
    print(f'RIPPLE_GRAPH={ROOT / "vout_steady_ripple.svg"}')

if __name__=='__main__':
    main()
