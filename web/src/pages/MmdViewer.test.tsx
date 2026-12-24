// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mermaidMocks = vi.hoisted(() => ({
  initialize: vi.fn(),
  render: vi.fn(async (_id: string, text: string) => ({
    svg: `<svg viewBox="0 0 120 60"><g class="node"><rect width="40" height="20"/><text class="nodeLabel">${text.trim()}</text></g></svg>`,
  })),
}));

vi.mock("mermaid", () => ({
  default: mermaidMocks,
}));

import MmdViewerPage from "./MmdViewer";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function flushEffects() {
  for (let i = 0; i < 6; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
}

describe("MmdViewerPage route loading", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mermaidMocks.render.mockClear();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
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

  it("loads a .mmd file navigated via /mmd-viewer?path=... and falls back cleanly on 404", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("C%3A%5Cws%5Cdocs%5Carch.mmd")) {
        return new Response("graph TD\n  MCU --> Sensor", {
          status: 200,
          headers: { "content-type": "text/plain" },
        });
      }
      return new Response(JSON.stringify({ detail: "File not found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(
        <MemoryRouter
          initialEntries={[
            {
              pathname: "/mmd-viewer",
              search: "?path=C%3A%5Cmissing%5Carch.mmd",
              state: {
                filePath: "C:\\missing\\arch.mmd",
                fileName: "arch.mmd",
                fallbackPaths: ["C:\\ws\\docs\\arch.mmd"],
              },
            },
          ]}
        >
          <Routes>
            <Route path="/mmd-viewer" element={<MmdViewerPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    await flushEffects();

    expect(mermaidMocks.render).toHaveBeenCalledWith(
      expect.any(String),
      "graph TD\n  MCU --> Sensor",
    );
    expect(container.textContent).toContain("arch.mmd");
    expect(container.textContent).toContain("MMD");
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
