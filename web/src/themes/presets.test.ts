import { contrastRatio, THEME_PRESET_PALETTES, type ThemePresetPalette } from "@hermes/shared";
import { describe, expect, it } from "vitest";

import {
  BUILTIN_THEMES,
  inferThemeColorMode,
  resolveThemeForColorMode,
  webPresetFromShared,
} from "./presets";

// Every preset the dashboard shares with the desktop must render the shared
// table's palette, not a private copy — that is the whole point of the table.
// The second assertion keeps the projection honest: whatever slot the mapping
// picks as the dashboard's text/primary colour has to stay legible on the
// canvas it picks, so a future re-mapping cannot silently ship grey-on-grey.
describe("dashboard presets derive from the shared palette table", () => {
  const shared = Object.keys(BUILTIN_THEMES).filter(
    (name): name is keyof typeof THEME_PRESET_PALETTES => name in THEME_PRESET_PALETTES,
  );

  it("covers the presets both surfaces ship", () => {
    expect(shared).toEqual(expect.arrayContaining(["cyberpunk", "ember", "midnight", "mono"]));
  });

  it.each(shared)("%s: canvas equals the shared background and the accent reads on it", (name) => {
    const preset: ThemePresetPalette = THEME_PRESET_PALETTES[name];
    const derived = webPresetFromShared(preset);
    const palette = BUILTIN_THEMES[name].palette;

    expect(palette.background.hex).toBe((preset.darkColors ?? preset.colors).background);
    expect(palette.midground.hex).toBe(derived.midground.hex);
    expect(contrastRatio(palette.midground.hex, palette.background.hex)).toBeGreaterThanOrEqual(3);
  });

  it("uses a readable logo-violet accent on a near-black default canvas", () => {
    const theme = BUILTIN_THEMES.default;
    const colors = theme.colorOverrides;
    const primary = colors?.primary;
    const primaryForeground = colors?.primaryForeground;

    if (!primary || !primaryForeground) {
      throw new Error("The default theme must define accessible primary colors");
    }

    expect(contrastRatio("#ffffff", theme.palette.background.hex)).toBeGreaterThanOrEqual(19);
    expect(contrastRatio(primary, theme.palette.background.hex)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(primaryForeground, primary)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.keys(BUILTIN_THEMES))(
    "%s: resolves accessible Day (light) and Night (dark) variants",
    (name) => {
      const base = BUILTIN_THEMES[name]!;
      const day = resolveThemeForColorMode(base, "light");
      const night = resolveThemeForColorMode(base, "dark");

      expect(inferThemeColorMode(day)).toBe("light");
      expect(inferThemeColorMode(night)).toBe("dark");
      expect(contrastRatio(day.palette.midground.hex, day.palette.background.hex)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(night.palette.midground.hex, night.palette.background.hex)).toBeGreaterThanOrEqual(4.5);

      if (day.colorOverrides?.primary && day.colorOverrides?.primaryForeground) {
        expect(
          contrastRatio(day.colorOverrides.primaryForeground, day.colorOverrides.primary),
        ).toBeGreaterThanOrEqual(4.5);
      }
      if (night.colorOverrides?.primary && night.colorOverrides?.primaryForeground) {
        expect(
          contrastRatio(night.colorOverrides.primaryForeground, night.colorOverrides.primary),
        ).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
});
