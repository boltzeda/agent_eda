import { parseColor, relativeLuminance, THEME_PRESET_PALETTES, type ThemePresetPalette } from "@hermes/shared";
import type { DashboardTheme, ThemeColorMode, ThemePalette, ThemeTypography, ThemeLayout } from "./types";

/**
 * Built-in dashboard themes.
 *
 * Each theme defines its own palette, typography, and layout so switching
 * themes produces visible changes beyond just color — fonts, density, and
 * corner-radius all shift to match the theme's personality.
 *
 * Theme names must stay in sync with the backend's
 * `_BUILTIN_DASHBOARD_THEMES` list in `hermes_cli/web_server.py`.
 *
 * Presets that also ship on the desktop (midnight, ember, mono, cyberpunk)
 * take their colours from `@hermes/shared` `THEME_PRESET_PALETTES` so both
 * surfaces render one palette; only typography/layout/overrides live here.
 */

// ---------------------------------------------------------------------------
// Shared typography / layout presets
// ---------------------------------------------------------------------------

/** Material-inspired sans stack used as the default and theme fallback. */
const SYSTEM_SANS =
  '"Roboto", "Helvetica Neue", Arial, sans-serif';
const SYSTEM_MONO =
  'ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace';

const DEFAULT_TYPOGRAPHY: ThemeTypography = {
  fontSans: SYSTEM_SANS,
  fontMono: SYSTEM_MONO,
  baseSize: "15px",
  lineHeight: "1.55",
  letterSpacing: "0",
};

const DEFAULT_LAYOUT: ThemeLayout = {
  radius: "0.75rem",
  density: "comfortable",
};

/**
 * Project a shared (desktop-shaped) preset palette onto the dashboard's
 * 3-slot model. The dashboard's `midground` is its text + primary-fill
 * colour, which is the desktop's `primary`; its `warmGlow` is the brand
 * accent stroke, which is the desktop's `midground` (falling back to `ring`).
 * `foreground` stays the dashboard's invisible white overlay. Dark palettes
 * are the dashboard's home turf, so a preset shipping `darkColors` is read
 * from that side.
 */
export function webPresetFromShared(
  preset: ThemePresetPalette,
): Omit<ThemePalette, "noiseOpacity"> {
  const colors = preset.darkColors ?? preset.colors;
  const [r, g, b] = parseColor(colors.midground ?? colors.ring) ?? [255, 255, 255];
  return {
    background: { hex: colors.background, alpha: 1 },
    midground: { hex: colors.primary, alpha: 1 },
    foreground: { hex: "#ffffff", alpha: 0 },
    warmGlow: `rgba(${r}, ${g}, ${b}, 0.3)`,
  };
}

// ---------------------------------------------------------------------------
// Themes
// ---------------------------------------------------------------------------

export const defaultTheme: DashboardTheme = {
  name: "default",
  label: "Agent EDA Black",
  description: "Black Material surfaces with violet accents inspired by the logo",
  palette: {
    background: { hex: "#08060D", alpha: 1 },
    midground: { hex: "#F4EEFF", alpha: 1 },
    foreground: { hex: "#ffffff", alpha: 0 },
    warmGlow: "rgba(168, 85, 247, 0.2)",
    noiseOpacity: 0,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: '"Roboto", "Helvetica Neue", Arial, sans-serif',
    lineHeight: "1.5",
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&display=swap",
  },
  layout: DEFAULT_LAYOUT,
  componentStyles: {
    card: {
      background: "#14101B",
      boxShadow:
        "0 2px 8px rgba(0, 0, 0, 0.32), 0 1px 2px rgba(0, 0, 0, 0.22)",
    },
    header: { background: "#08060D" },
    sidebar: { background: "#100B17" },
  },
  colorOverrides: {
    card: "#14101B",
    cardForeground: "#F4EEFF",
    popover: "#17121F",
    popoverForeground: "#F4EEFF",
    primary: "#A855F7",
    primaryForeground: "#110719",
    secondary: "#21182B",
    secondaryForeground: "#F4EEFF",
    muted: "#1C1524",
    mutedForeground: "#C2B2D2",
    accent: "#2D1C3C",
    accentForeground: "#F4EEFF",
    border: "rgba(183, 122, 255, 0.2)",
    input: "rgba(183, 122, 255, 0.28)",
    ring: "#B77AFF",
  },
  customCSS: `
    button.bg-midground:not(:disabled) {
      background-image: none;
      background-color: #A855F7;
      color: #110719;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
    }
    button.bg-midground:not(:disabled):hover {
      background-color: #B266FF;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.36);
    }
    button {
      font-family: var(--theme-font-sans);
      letter-spacing: 0.01em;
      text-transform: none;
    }
    button .arc-border {
      display: none;
    }
    .font-expanded,
    .font-mondwest,
    .font-compressed {
      font-family: var(--theme-font-sans);
    }
    .text-display {
      text-transform: none;
      letter-spacing: 0.01em;
    }
  `,
  seriesColors: {
    inputTokenAccent: "#B77AFF",
    outputTokenAccent: "#A855F7",
  },
  swatchColors: ["#08060D", "#5B09B1", "#A855F7"],
  terminalBackground: "#08060D",
  terminalForeground: "#F4EEFF",
};

export const midnightTheme: DashboardTheme = {
  name: "midnight",
  label: "Midnight",
  description: "Deep blue-violet with cool accents",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.midnight),
    noiseOpacity: 0.8,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Inter", ${SYSTEM_SANS}`,
    fontMono: `"JetBrains Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap",
    letterSpacing: "-0.005em",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "0.75rem",
  },
};

export const emberTheme: DashboardTheme = {
  name: "ember",
  label: "Ember",
  description: "Warm crimson and bronze — forge vibes",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.ember),
    noiseOpacity: 1,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Spectral", Georgia, "Times New Roman", serif`,
    fontMono: `"IBM Plex Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Spectral:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;700&display=swap",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "0.25rem",
  },
  colorOverrides: {
    destructive: "#c92d0f",
    warning: "#f97316",
  },
};

export const monoTheme: DashboardTheme = {
  name: "mono",
  label: "Mono",
  description: "Clean grayscale — minimal and focused",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.mono),
    noiseOpacity: 0.6,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"IBM Plex Sans", ${SYSTEM_SANS}`,
    fontMono: `"IBM Plex Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "0",
  },
};

export const cyberpunkTheme: DashboardTheme = {
  name: "cyberpunk",
  label: "Cyberpunk",
  description: "Neon green on black — matrix terminal",
  palette: {
    ...webPresetFromShared(THEME_PRESET_PALETTES.cyberpunk),
    noiseOpacity: 1.2,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Share Tech Mono", "JetBrains Mono", ${SYSTEM_MONO}`,
    fontMono: `"Share Tech Mono", "JetBrains Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=JetBrains+Mono:wght@400;700&display=swap",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "0",
  },
  colorOverrides: {
    success: "#00ff88",
    warning: "#ffd700",
    destructive: "#ff0055",
  },
};

export const roseTheme: DashboardTheme = {
  name: "rose",
  label: "Rosé",
  description: "Soft pink and warm ivory — easy on the eyes",
  palette: {
    background: { hex: "#1a0f15", alpha: 1 },
    midground: { hex: "#ffd4e1", alpha: 1 },
    foreground: { hex: "#ffffff", alpha: 0 },
    warmGlow: "rgba(249, 168, 212, 0.3)",
    noiseOpacity: 0.9,
  },
  typography: {
    ...DEFAULT_TYPOGRAPHY,
    fontSans: `"Fraunces", Georgia, serif`,
    fontMono: `"DM Mono", ${SYSTEM_MONO}`,
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=DM+Mono:wght@400;500&display=swap",
  },
  layout: {
    ...DEFAULT_LAYOUT,
    radius: "1rem",
  },
};

/** Light mode — vivid Nous-blue accents on a cream canvas. */
export const nousBlueTheme: DashboardTheme = {
  name: "nous-blue",
  label: "Nous Blue",
  description: "Light mode — vivid Nous-blue accents on cream canvas",
  palette: {
    background: { hex: "#E8F2FD", alpha: 1 },
    midground: { hex: "#0053FD", alpha: 1 },
    foreground: { hex: "#170d02", alpha: 0 },
    warmGlow: "rgba(0, 83, 253, 0.12)",
    noiseOpacity: 0,
  },
  typography: DEFAULT_TYPOGRAPHY,
  layout: DEFAULT_LAYOUT,
  terminalBackground: "#f5f8fc",
  terminalForeground: "#170d02",
  seriesColors: {
    inputTokenAccent: "#001934",
    outputTokenAccent: "#0053fd",
  },
  swatchColors: ["#170d02", "#0053FD", "#E8F2FD"],
};

/**
 * Same look as ``defaultTheme`` but with a larger root font size, looser
 * line-height, and ``spacious`` density so every rem-based size in the
 * dashboard scales up. For users who find the default 15px UI too dense.
 */
export const defaultLargeTheme: DashboardTheme = {
  ...defaultTheme,
  name: "default-large",
  label: "Agent EDA Black (Large)",
  description: "Black Material surfaces with bigger fonts and roomier spacing",
  typography: {
    ...defaultTheme.typography,
    baseSize: "18px",
    lineHeight: "1.65",
  },
  layout: {
    ...defaultTheme.layout,
    density: "spacious",
  },
};

export const BUILTIN_THEMES: Record<string, DashboardTheme> = {
  default: defaultTheme,
  "default-large": defaultLargeTheme,
  "nous-blue": nousBlueTheme,
  midnight: midnightTheme,
  ember: emberTheme,
  mono: monoTheme,
  cyberpunk: cyberpunkTheme,
  rose: roseTheme,
};

export function isHexLight(hex: string): boolean {
  return (relativeLuminance(hex) ?? 0) > 0.35;
}

export function inferThemeColorMode(theme: DashboardTheme): ThemeColorMode {
  return isHexLight(theme.palette.background.hex) ? "light" : "dark";
}

interface DayNightVariantSpec {
  background: string;
  midground: string;
  card: string;
  popover: string;
  sidebar: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  border: string;
  input: string;
  ring: string;
  warmGlow: string;
  terminalBackground: string;
  terminalForeground: string;
  inputTokenAccent?: string;
  outputTokenAccent?: string;
  hoverBg?: string;
}

function buildVariantTheme(
  base: DashboardTheme,
  spec: DayNightVariantSpec,
  targetMode: ThemeColorMode,
): DashboardTheme {
  const isLight = targetMode === "light";
  const shadow = isLight
    ? "0 2px 8px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)"
    : "0 2px 8px rgba(0, 0, 0, 0.32), 0 1px 2px rgba(0, 0, 0, 0.22)";
  const preserveButtonStyles =
    base.name === "default" || base.name === "default-large"
      ? `
    button.bg-midground:not(:disabled) {
      background-image: none;
      background-color: ${spec.primary};
      color: ${spec.primaryForeground};
      box-shadow: 0 1px 3px rgba(0, 0, 0, ${isLight ? "0.14" : "0.3"});
    }
    button.bg-midground:not(:disabled):hover {
      background-color: ${spec.hoverBg ?? spec.primary};
      box-shadow: 0 2px 6px rgba(0, 0, 0, ${isLight ? "0.18" : "0.36"});
    }
    button {
      font-family: var(--theme-font-sans);
      letter-spacing: 0.01em;
      text-transform: none;
    }
    button .arc-border {
      display: none;
    }
    .font-expanded,
    .font-mondwest,
    .font-compressed {
      font-family: var(--theme-font-sans);
    }
    .text-display {
      text-transform: none;
      letter-spacing: 0.01em;
    }
  `
      : undefined;

  return {
    ...base,
    palette: {
      ...base.palette,
      background: { hex: spec.background, alpha: 1 },
      midground: { hex: spec.midground, alpha: 1 },
      foreground: { hex: isLight ? "#0f172a" : "#ffffff", alpha: 0 },
      warmGlow: spec.warmGlow,
      noiseOpacity: isLight ? 0 : base.palette.noiseOpacity,
    },
    componentStyles: {
      card: {
        background: spec.card,
        boxShadow: shadow,
      },
      header: { background: spec.background },
      sidebar: { background: spec.sidebar },
    },
    colorOverrides: {
      ...base.colorOverrides,
      card: spec.card,
      cardForeground: spec.midground,
      popover: spec.popover,
      popoverForeground: spec.midground,
      primary: spec.primary,
      primaryForeground: spec.primaryForeground,
      secondary: spec.secondary,
      secondaryForeground: spec.midground,
      muted: spec.muted,
      mutedForeground: spec.mutedForeground,
      accent: spec.accent,
      accentForeground: spec.midground,
      border: spec.border,
      input: spec.input,
      ring: spec.ring,
    },
    customCSS: preserveButtonStyles ?? base.customCSS,
    seriesColors:
      spec.inputTokenAccent || spec.outputTokenAccent
        ? {
            inputTokenAccent: spec.inputTokenAccent,
            outputTokenAccent: spec.outputTokenAccent,
          }
        : base.seriesColors,
    terminalBackground: spec.terminalBackground,
    terminalForeground: spec.terminalForeground,
  };
}

const LIGHT_VARIANT_SPECS: Record<string, DayNightVariantSpec> = {
  default: {
    background: "#F8F7FC",
    midground: "#1B1426",
    card: "#FFFFFF",
    popover: "#FFFFFF",
    sidebar: "#F2EFFA",
    primary: "#7C3AED",
    primaryForeground: "#FFFFFF",
    hoverBg: "#6D28D9",
    secondary: "#EDE8F8",
    muted: "#EFEBF7",
    mutedForeground: "#5B526E",
    accent: "#E6DFFA",
    border: "rgba(109, 40, 217, 0.16)",
    input: "rgba(109, 40, 217, 0.24)",
    ring: "#7C3AED",
    warmGlow: "rgba(124, 58, 237, 0.14)",
    terminalBackground: "#FBF9FF",
    terminalForeground: "#1B1426",
    inputTokenAccent: "#7C3AED",
    outputTokenAccent: "#9333EA",
  },
  midnight: {
    background: "#F4F5FC",
    midground: "#171740",
    card: "#FFFFFF",
    popover: "#FFFFFF",
    sidebar: "#EBEDF9",
    primary: "#4F46E5",
    primaryForeground: "#FFFFFF",
    secondary: "#E4E6FA",
    muted: "#EAEBF8",
    mutedForeground: "#49477A",
    accent: "#DDE0F9",
    border: "rgba(79, 70, 229, 0.18)",
    input: "rgba(79, 70, 229, 0.26)",
    ring: "#4F46E5",
    warmGlow: "rgba(79, 70, 229, 0.14)",
    terminalBackground: "#F8F9FE",
    terminalForeground: "#171740",
  },
  ember: {
    background: "#FCF6F0",
    midground: "#2C1608",
    card: "#FFFFFF",
    popover: "#FFFFFF",
    sidebar: "#F7ECE2",
    primary: "#C2410C",
    primaryForeground: "#FFFFFF",
    secondary: "#F5E3D3",
    muted: "#F6E9DE",
    mutedForeground: "#6B4730",
    accent: "#F2DBC8",
    border: "rgba(194, 65, 12, 0.18)",
    input: "rgba(194, 65, 12, 0.26)",
    ring: "#C2410C",
    warmGlow: "rgba(217, 115, 22, 0.15)",
    terminalBackground: "#FFFBF7",
    terminalForeground: "#2C1608",
  },
  mono: {
    background: "#F7F7F7",
    midground: "#171717",
    card: "#FFFFFF",
    popover: "#FFFFFF",
    sidebar: "#EFEFEF",
    primary: "#171717",
    primaryForeground: "#FFFFFF",
    secondary: "#EAEAEA",
    muted: "#EDEDED",
    mutedForeground: "#525252",
    accent: "#E4E4E4",
    border: "rgba(23, 23, 23, 0.16)",
    input: "rgba(23, 23, 23, 0.24)",
    ring: "#404040",
    warmGlow: "rgba(23, 23, 23, 0.1)",
    terminalBackground: "#FAFAFA",
    terminalForeground: "#171717",
  },
  cyberpunk: {
    background: "#F3FBF7",
    midground: "#0A2E1F",
    card: "#FFFFFF",
    popover: "#FFFFFF",
    sidebar: "#E8F6EE",
    primary: "#047857",
    primaryForeground: "#FFFFFF",
    secondary: "#DCF3E7",
    muted: "#E4F6EC",
    mutedForeground: "#275743",
    accent: "#CFEFE0",
    border: "rgba(4, 120, 87, 0.2)",
    input: "rgba(4, 120, 87, 0.28)",
    ring: "#059669",
    warmGlow: "rgba(5, 150, 105, 0.15)",
    terminalBackground: "#F7FCF9",
    terminalForeground: "#0A2E1F",
  },
  rose: {
    background: "#FFF7FA",
    midground: "#3F1426",
    card: "#FFFFFF",
    popover: "#FFFFFF",
    sidebar: "#FDF0F5",
    primary: "#BE185D",
    primaryForeground: "#FFFFFF",
    secondary: "#FCE7F3",
    muted: "#F9E4EE",
    mutedForeground: "#753850",
    accent: "#FBD5E5",
    border: "rgba(190, 24, 93, 0.18)",
    input: "rgba(190, 24, 93, 0.26)",
    ring: "#DB2777",
    warmGlow: "rgba(219, 39, 119, 0.14)",
    terminalBackground: "#FFF9FB",
    terminalForeground: "#3F1426",
  },
};

const DARK_VARIANT_SPECS: Record<string, DayNightVariantSpec> = {
  "nous-blue": {
    background: "#0A1324",
    midground: "#E8F2FD",
    card: "#0F1B33",
    popover: "#12203B",
    sidebar: "#0C172C",
    primary: "#4A84FE",
    primaryForeground: "#0A1324",
    secondary: "#162749",
    muted: "#13223F",
    mutedForeground: "#9CB8E0",
    accent: "#1C3159",
    border: "rgba(74, 132, 254, 0.24)",
    input: "rgba(74, 132, 254, 0.32)",
    ring: "#4A84FE",
    warmGlow: "rgba(74, 132, 254, 0.25)",
    terminalBackground: "#0A1324",
    terminalForeground: "#E8F2FD",
    inputTokenAccent: "#93C5FD",
    outputTokenAccent: "#4A84FE",
  },
};

const FALLBACK_LIGHT_SPEC: DayNightVariantSpec = {
  background: "#F8FAFC",
  midground: "#0F172A",
  card: "#FFFFFF",
  popover: "#FFFFFF",
  sidebar: "#F1F5F9",
  primary: "#2563EB",
  primaryForeground: "#FFFFFF",
  secondary: "#E2E8F0",
  muted: "#F1F5F9",
  mutedForeground: "#475569",
  accent: "#E2E8F0",
  border: "rgba(15, 23, 42, 0.14)",
  input: "rgba(15, 23, 42, 0.22)",
  ring: "#2563EB",
  warmGlow: "rgba(37, 99, 235, 0.12)",
  terminalBackground: "#FFFFFF",
  terminalForeground: "#0F172A",
};

const FALLBACK_DARK_SPEC: DayNightVariantSpec = {
  background: "#0D1117",
  midground: "#E6EDF3",
  card: "#161B22",
  popover: "#1C2128",
  sidebar: "#010409",
  primary: "#60A5FA",
  primaryForeground: "#0D1117",
  secondary: "#21262D",
  muted: "#1B2028",
  mutedForeground: "#8B949E",
  accent: "#262C36",
  border: "rgba(230, 237, 243, 0.16)",
  input: "rgba(230, 237, 243, 0.24)",
  ring: "#60A5FA",
  warmGlow: "rgba(96, 165, 250, 0.2)",
  terminalBackground: "#0D1117",
  terminalForeground: "#E6EDF3",
};

/**
 * Resolve a theme definition into explicit Day ("light") or Night ("dark") mode.
 * If the theme natively matches `mode`, it is returned untouched; otherwise
 * a paired variant with accessible contrast is returned while keeping typography
 * and layout settings intact.
 */
export function resolveThemeForColorMode(
  theme: DashboardTheme,
  mode: ThemeColorMode,
): DashboardTheme {
  if (inferThemeColorMode(theme) === mode) {
    return theme;
  }
  const key = theme.name === "default-large" ? "default" : theme.name;
  const spec =
    mode === "light"
      ? (LIGHT_VARIANT_SPECS[key] ?? FALLBACK_LIGHT_SPEC)
      : (DARK_VARIANT_SPECS[key] ?? FALLBACK_DARK_SPEC);
  return buildVariantTheme(theme, spec, mode);
}
