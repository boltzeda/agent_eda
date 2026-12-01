# LM2596S-3.3/NOPB datasheet content review

Datasheet SHA-256: 2eec90879908cf711b84d4f0c5d534c3cd12c576d25254b7019247435af4ab0f
Source: Texas Instruments LM2596 datasheet, Rev. G, March 2023

| Claim | Status | Evidence |
|---|---|---|
| Exact orderable identity LM2596S-3.3/NOPB; KTT, TO-263, 5 pins | supported | Page 47 orderable information identifies LM2596SX-3.3/NOPB in DDPAK/TO-263, drawing KTT, five pins. Page 1 gives package family information. |
| Pin 1 VIN | supported | Page 4 pin table and TO-263 top-view drawing. |
| Pin 2 Output; tab connected to Output | supported | Page 4 pin table and top-view drawing; page 45 KTT package drawing shows metal tab. |
| Pin 3 Ground | supported | Page 4 pin table and TO-263 top-view drawing. |
| Pin 4 Feedback | supported | Page 4 pin table and TO-263 top-view drawing. |
| Pin 5 ON/OFF | supported | Page 4 pin table and TO-263 top-view drawing. |
| TO-263 pin order in generated footprint: top-to-bottom 5, 4, 3, 2, 1 when tab is left and leads extend right | supported | Visually compared page 4 top view with generated pad coordinates; coordinates use +Y as top. |
| Tab land assigned to pad 2 | supported | Page 4 identifies pin 2 as Output and page 45 KTT package top view identifies the metal tab. |
| Tab land size 6.99 x 8.33 mm | supported | Page 45 recommended land-pattern callouts: 0.275 in [6.99 mm] and 0.328 in [8.33 mm]. |
| Five lead lands 2.16 x 1.07 mm | supported | Page 45 recommended land-pattern callouts: 5x 0.085 in [2.16 mm] and 5x 0.042 in [1.07 mm]. |
| Lead-land pitch 1.70 mm | supported | Page 45 recommended land-pattern callout: 4x 0.067 in [1.7 mm]. Symmetric pad centers are derived as +3.4, +1.7, 0, -1.7, -3.4 mm. |
| Lead-land X position | supported | Page 45 overall dimension 0.5581 in [14.17 mm] and 2.16 mm pad length. With tab-left datum at -6.99 mm and pad center at 14.17 - 1.08 mm from that datum, the generated pad center is x=6.10 mm relative to the tab-land center. |
| KTT package body nominal size 10.10 x 8.89 mm | supported | Page 1 package information table. |
| Footprint file geometry and syntax | supported | KiCad generator report: footprint validates, six copper pads including duplicated pad 2 for tab and lead, no geometry errors/warnings; SVG preview export succeeded. |
| Symbol pin count and file validity | supported | KiCad generator report: five-pin symbol generated and validated; SVG preview export succeeded. |

No unresolved datasheet claims remain. The generator-created courtyard and graphical body outlines are CAD conventions; the copper pad geometry is derived from TI's KTT recommended land pattern.
