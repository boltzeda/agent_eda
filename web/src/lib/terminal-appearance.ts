/**
 * Terminal appearance helpers shared by the chat composer's xterm host:
 * theme colors and the layout-width-driven font tiers. Extracted from
 * ChatPage.tsx so the page file can keep shrinking (repo file-size ratchet).
 */

// Colors for the terminal body.  Matches the dashboard's dark teal canvas
// with cream foreground — we intentionally don't pick monokai or a loud
// theme, because the TUI's skin engine already paints the content; the
// terminal chrome just needs to sit quietly inside the dashboard.
import { relativeLuminance } from "@hermes/shared";

export const DEFAULT_TERMINAL_BACKGROUND = "#000000";
export const DEFAULT_TERMINAL_FOREGROUND = "#f0e6d2";

export function buildTerminalTheme(background: string, foreground: string) {
  const isLight = (relativeLuminance(background) ?? 0) > 0.35;
  if (isLight) {
    return {
      background,
      foreground,
      cursor: foreground,
      cursorAccent: background,
      selectionBackground: "rgba(15, 23, 42, 0.16)",
      black: "#1f2328",
      red: "#cf222e",
      green: "#116329",
      yellow: "#7d4e00",
      blue: "#0969da",
      magenta: "#8250df",
      cyan: "#1b7c83",
      white: "#6e7781",
      brightBlack: "#57606a",
      brightRed: "#a40e26",
      brightGreen: "#1a7f37",
      brightYellow: "#9a6700",
      brightBlue: "#218bff",
      brightMagenta: "#a475f9",
      brightCyan: "#3192aa",
      brightWhite: foreground,
    };
  }
  return {
    background,
    foreground,
    cursor: foreground,
    cursorAccent: background,
    selectionBackground:
      foreground.length === 7 ? `${foreground}44` : "rgba(255, 255, 255, 0.25)",
    black: "#000000",
    red: "#ff5f67",
    green: "#5fffb0",
    yellow: "#ffd166",
    blue: "#7aa2ff",
    magenta: "#d597ff",
    cyan: "#58e6ff",
    white: foreground,
    brightBlack: "#666666",
    brightRed: "#ff8b90",
    brightGreen: "#8dffc8",
    brightYellow: "#ffe08a",
    brightBlue: "#9dbaff",
    brightMagenta: "#e4b7ff",
    brightCyan: "#8ef0ff",
    brightWhite: "#ffffff",
  };
}

/**
 * CSS width for xterm font tiers.
 *
 * Prefer the terminal host's `clientWidth` — Chrome DevTools device mode often
 * keeps `window.innerWidth` at the full desktop value while the *drawn* layout
 * is phone-sized, which made us pick desktop font sizes (~14px) and look huge.
 */
export function terminalTierWidthPx(host: HTMLElement | null): number {
  if (typeof window === "undefined") return 1280;
  const fromHost = host?.clientWidth ?? 0;
  if (fromHost > 2) return Math.round(fromHost);
  const doc = document.documentElement?.clientWidth ?? 0;
  const vv = window.visualViewport;
  const inner = window.innerWidth;
  const vvw = vv?.width ?? inner;
  const layout = Math.min(inner, vvw, doc > 0 ? doc : inner);
  return Math.max(1, Math.round(layout));
}

export function terminalFontSizeForWidth(layoutWidthPx: number): number {
  if (layoutWidthPx < 300) return 7;
  if (layoutWidthPx < 360) return 8;
  if (layoutWidthPx < 420) return 9;
  if (layoutWidthPx < 520) return 10;
  if (layoutWidthPx < 720) return 11;
  if (layoutWidthPx < 1024) return 12;
  return 14;
}

export function terminalLineHeightForWidth(layoutWidthPx: number): number {
  return layoutWidthPx < 1024 ? 1.02 : 1.15;
}
