// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n";
import { ThemeProvider } from "@/themes";
import { DayNightToggle } from "./DayNightToggle";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/lib/api", () => ({
  api: {
    getThemes: () => Promise.resolve({ themes: [], active: null }),
    setTheme: () => Promise.resolve(),
    getFontPref: () => Promise.resolve({ font: null }),
    setFontPref: () => Promise.resolve(),
  },
}));

function memoryStorage(): Storage {
  let store: Record<string, string> = {};
  return {
    get length() {
      return Object.keys(store).length;
    },
    key: (i: number) => Object.keys(store)[i] ?? null,
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = String(value);
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
}

describe("DayNightToggle & ThemeProvider colorMode", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal("localStorage", memoryStorage());
    document.documentElement.className = "";
    delete document.documentElement.dataset.themeMode;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("toggles document root classes, color-scheme, and persisted mode between Night and Day", async () => {
    await act(async () => {
      root.render(
        <ThemeProvider>
          <I18nProvider>
            <DayNightToggle />
          </I18nProvider>
        </ThemeProvider>,
      );
    });

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(document.documentElement.dataset.themeMode).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");

    const toggleBtn = container.querySelector('button[aria-label="Switch to Day view"]');
    expect(toggleBtn).not.toBeNull();

    await act(async () => {
      (toggleBtn as HTMLButtonElement).click();
    });

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.dataset.themeMode).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(window.localStorage.getItem("hermes-dashboard-color-mode")).toBe("light");
    expect(document.documentElement.style.getPropertyValue("--background-base")).toBe("#F8F7FC");

    const backBtn = container.querySelector('button[aria-label="Switch to Night view"]');
    expect(backBtn).not.toBeNull();

    await act(async () => {
      (backBtn as HTMLButtonElement).click();
    });

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("hermes-dashboard-color-mode")).toBe("dark");
    expect(document.documentElement.style.getPropertyValue("--background-base")).toBe("#08060D");
  });

  it("supports segmented Day/Night mode selection", async () => {
    await act(async () => {
      root.render(
        <ThemeProvider>
          <I18nProvider>
            <DayNightToggle variant="segmented" />
          </I18nProvider>
        </ThemeProvider>,
      );
    });

    const radios = container.querySelectorAll('button[role="radio"]');
    expect(radios).toHaveLength(2);

    await act(async () => {
      (radios[0] as HTMLButtonElement).click();
    });

    expect(radios[0]?.getAttribute("aria-checked")).toBe("true");
    expect(radios[1]?.getAttribute("aria-checked")).toBe("false");
    expect(document.documentElement.dataset.themeMode).toBe("light");
  });
});
