import { describe, expect, it } from "vitest";
import { resolvePageTitle } from "./resolve-page-title";
import type { Translations } from "@/i18n/types";

// Minimal translations stub — only the fields resolvePageTitle touches.
const t = {
  app: {
    brand: "Agent EDA",
    webUi: "Web UI",
    nav: {
      analytics: "Analytics",
      chat: "Chat",
      config: "Config",
      cron: "Cron",
      documentation: "Documentation",
      keys: "Keys",
      logs: "Logs",
      models: "Models",
      profiles: "Profiles",
      plugins: "Plugins",
      sessions: "Sessions",
      skills: "Skills",
    },
  },
} as unknown as Translations;

describe("resolvePageTitle", () => {
  it("uses i18n nav keys for translated routes", () => {
    expect(resolvePageTitle("/sessions", t, [])).toBe("Sessions");
    expect(resolvePageTitle("/env", t, [])).toBe("Keys");
  });

  it("prefers plugin tab labels", () => {
    expect(
      resolvePageTitle("/kanban", t, [{ path: "/kanban", label: "Kanban" }]),
    ).toBe("Kanban");
  });

  it("falls back to capitalized path segment for unknown routes", () => {
    expect(resolvePageTitle("/whatever", t, [])).toBe("Whatever");
  });

  it("uses the app brand for root and treats trailing slashes as equivalent", () => {
    expect(resolvePageTitle("/", t, [])).toBe("Agent EDA");
    expect(resolvePageTitle("/mcp/", t, [])).toBe("MCP");
    expect(resolvePageTitle("/board-viewer", t, [])).toBe("Board Viewer");
    expect(resolvePageTitle("/schematic-viewer", t, [])).toBe("Schematic Viewer");
    expect(resolvePageTitle("/image-viewer", t, [])).toBe("Image Viewer");
    expect(resolvePageTitle("/mmd-viewer", t, [])).toBe("MMD Viewer");
    expect(resolvePageTitle("/profiles/new", t, [])).toBe("New Profile");
  });
});
