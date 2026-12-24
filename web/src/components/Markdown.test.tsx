// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Markdown } from "./Markdown";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

function LocationProbe() {
  const location = useLocation();
  const state = location.state as { fallbackPaths?: string[] } | null;
  return (
    <>
      <div data-testid="location">
        {location.pathname}
        {location.search}
      </div>
      <div data-testid="fallbacks">{JSON.stringify(state?.fallbackPaths ?? [])}</div>
    </>
  );
}

async function renderMarkdown(content: string) {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={["/chat"]}>
        <Routes>
          <Route path="/chat" element={<Markdown content={content} />} />
          <Route path="/board-viewer" element={<LocationProbe />} />
          <Route path="/schematic-viewer" element={<LocationProbe />} />
          <Route path="/image-viewer" element={<LocationProbe />} />
          <Route path="/mmd-viewer" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );
    await Promise.resolve();
  });
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe("Markdown .kicad_pcb Board Viewer icon button", () => {
  it("renders an icon button beside inline code .kicad_pcb paths and navigates on click", async () => {
    await renderMarkdown("Generated `C:\\Users\\Admin\\eda\\amp.kicad_pcb` successfully.");

    const btn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open amp.kicad_pcb in Board Viewer"]',
    );
    expect(btn).toBeTruthy();

    await act(async () => {
      btn?.click();
      await Promise.resolve();
    });

    const loc = container.querySelector('[data-testid="location"]')?.textContent;
    expect(loc).toBe("/board-viewer?path=C%3A%5CUsers%5CAdmin%5Ceda%5Camp.kicad_pcb");
  });

  it("renders icon buttons in prose, links, and fenced code blocks without matching globs", async () => {
    const content = [
      "Ignore *.kicad_pcb and .kicad_pcb prose.",
      "",
      "- Output file: output/power.kicad_pcb",
      "- Link: [power_link.kicad_pcb](file:///tmp/power_link.kicad_pcb)",
      "",
      "```text",
      "Saved /var/work/top.kicad_pcb",
      "```",
    ].join("\n");

    await renderMarkdown(content);

    expect(
      container.querySelector('button[aria-label="Open power.kicad_pcb in Board Viewer"]'),
    ).toBeTruthy();
    expect(
      container.querySelector('button[aria-label="Open power_link.kicad_pcb in Board Viewer"]'),
    ).toBeTruthy();
    expect(
      container.querySelector('button[aria-label="Open top.kicad_pcb in Board Viewer"]'),
    ).toBeTruthy();

    const buttons = container.querySelectorAll('button[aria-label$="in Board Viewer"]');
    expect(buttons).toHaveLength(3);
  });

  it("renders an icon button beside .kicad_sch paths and navigates to /schematic-viewer", async () => {
    await renderMarkdown("Generated `C:\\Users\\Admin\\eda\\amp.kicad_sch` and sheets/power.kicad_sch.");

    const schBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open amp.kicad_sch in Schematic Viewer"]',
    );
    expect(schBtn).toBeTruthy();
    expect(
      container.querySelector('button[aria-label="Open power.kicad_sch in Schematic Viewer"]'),
    ).toBeTruthy();

    await act(async () => {
      schBtn?.click();
      await Promise.resolve();
    });

    const loc = container.querySelector('[data-testid="location"]')?.textContent;
    expect(loc).toBe("/schematic-viewer?path=C%3A%5CUsers%5CAdmin%5Ceda%5Camp.kicad_sch");
  });

  it("renders icon buttons beside .svg, .png, and .jpg paths and navigates to /image-viewer", async () => {
    await renderMarkdown(
      "Rendered `C:\\Users\\Admin\\eda\\schematic.svg`, renders/top.png, and photo.jpg.",
    );

    const svgBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open schematic.svg in Image Viewer"]',
    );
    expect(svgBtn).toBeTruthy();
    expect(
      container.querySelector('button[aria-label="Open top.png in Image Viewer"]'),
    ).toBeTruthy();
    expect(
      container.querySelector('button[aria-label="Open photo.jpg in Image Viewer"]'),
    ).toBeTruthy();

    await act(async () => {
      svgBtn?.click();
      await Promise.resolve();
    });

    const loc = container.querySelector('[data-testid="location"]')?.textContent;
    expect(loc).toBe("/image-viewer?path=C%3A%5CUsers%5CAdmin%5Ceda%5Cschematic.svg");
  });

  it("resolves bare sibling files in concatenated Markdown output", async () => {
    const content = [
      String.raw`C:\ws\projects\atmega32-ultrasonic-sensor-board\generated\atmega32-ultrasonic-sensor-board\schematic\schematic.kicad_sch`,
      "Sibling files in the same folder:schematic.svg (render)",
    ].join("\n\n");

    await renderMarkdown(content);

    const svgBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open schematic.svg in Image Viewer"]',
    );
    expect(svgBtn).toBeTruthy();

    await act(async () => {
      svgBtn?.click();
      await Promise.resolve();
    });

    expect(container.querySelector('[data-testid="location"]')?.textContent).toBe(
      "/image-viewer?path=C%3A%5Cws%5Cprojects%5Catmega32-ultrasonic-sensor-board%5Cgenerated%5Catmega32-ultrasonic-sensor-board%5Cschematic%5Cschematic.svg",
    );
  });

  it("resolves ellipsis-abbreviated .kicad_pcb paths in Markdown output", async () => {
    const content = [
      String.raw`C:\ws\projects\atmega32-ultrasonic-sensor-board\generated\atmega32-ultrasonic-sensor-board\schematic\schematic.kicad_sch`,
      String.raw`The full board now has the routed PCB at ...\pcb\schematic_routed.kicad_pcb.`,
    ].join("\n\n");

    await renderMarkdown(content);
    const pcbBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open schematic_routed.kicad_pcb in Board Viewer"]',
    );
    expect(pcbBtn).toBeTruthy();

    await act(async () => {
      pcbBtn?.click();
      await Promise.resolve();
    });

    expect(container.querySelector('[data-testid="location"]')?.textContent).toBe(
      "/board-viewer?path=C%3A%5Cws%5Cprojects%5Catmega32-ultrasonic-sensor-board%5Cgenerated%5Catmega32-ultrasonic-sensor-board%5Cpcb%5Cschematic_routed.kicad_pcb",
    );
    const fallbacks = JSON.parse(
      container.querySelector('[data-testid="fallbacks"]')?.textContent || "[]",
    ) as string[];
    expect(fallbacks.length).toBeGreaterThan(0);
  });

  it("renders icon buttons beside .mmd and .mermaid paths and navigates to /mmd-viewer", async () => {
    await renderMarkdown("Architecture: `C:\\ws\\docs\\architecture.mmd` and flow.mermaid.");

    const mmdBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open architecture.mmd in MMD Viewer"]',
    );
    expect(mmdBtn).toBeTruthy();
    expect(
      container.querySelector('button[aria-label="Open flow.mermaid in MMD Viewer"]'),
    ).toBeTruthy();

    await act(async () => {
      mmdBtn?.click();
      await Promise.resolve();
    });

    expect(container.querySelector('[data-testid="location"]')?.textContent).toBe(
      "/mmd-viewer?path=C%3A%5Cws%5Cdocs%5Carchitecture.mmd",
    );
  });
});
