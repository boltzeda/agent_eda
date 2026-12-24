import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate, useNavigationType } from "react-router";
import { PageHeaderContext } from "./page-header-context";
import { resolvePageTitle } from "@/lib/resolve-page-title";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";

function getFallbackBackPath(pathname: string): string | null {
  const clean = pathname.replace(/\/$/, "") || "/";
  if (
    clean === "/board-viewer" ||
    clean === "/schematic-viewer" ||
    clean === "/image-viewer" ||
    clean === "/mmd-viewer"
  ) {
    return "/chat";
  }
  if (clean === "/profiles/new") {
    return "/profiles";
  }
  if (clean === "/" || clean === "/sessions") {
    return null;
  }
  return "/sessions";
}

export function PageHeaderProvider({
  children,
  pluginTabs,
}: {
  children: ReactNode;
  pluginTabs: { path: string; label: string }[];
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const { pathname, search, key: locationKey } = location;
  const { t } = useI18n();
  const [titleOverride, setTitleOverride] = useState<string | null>(null);
  const [afterTitle, setAfterTitle] = useState<ReactNode>(null);
  const [end, setEnd] = useState<ReactNode>(null);

  const fullLocation = `${pathname}${search}`;
  const [historyEntries, setHistoryEntries] = useState<Array<{ key: string; path: string }>>(() => [
    { key: locationKey, path: fullLocation },
  ]);
  const [lastTrackedLocation, setLastTrackedLocation] = useState(`${locationKey}\0${fullLocation}`);
  const trackedToken = `${locationKey}\0${fullLocation}`;
  let activeHistory = historyEntries;
  if (trackedToken !== lastTrackedLocation) {
    if (navigationType === "PUSH") {
      activeHistory = [...historyEntries, { key: locationKey, path: fullLocation }];
    } else if (navigationType === "REPLACE") {
      activeHistory = [
        ...historyEntries.slice(0, Math.max(0, historyEntries.length - 1)),
        { key: locationKey, path: fullLocation },
      ];
    } else {
      const existingIdx = historyEntries.findIndex((entry) => entry.key === locationKey);
      activeHistory =
        existingIdx >= 0
          ? historyEntries.slice(0, existingIdx + 1)
          : [{ key: locationKey, path: fullLocation }];
    }
    setLastTrackedLocation(trackedToken);
    setHistoryEntries(activeHistory);
  }

  // Reset before the new route commits: parent layout effects run after child
  // effects, so clearing there would erase the new page's header actions.
  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    setTitleOverride(null);
    setAfterTitle(null);
    setEnd(null);
  }

  const defaultTitle = useMemo(
    () => resolvePageTitle(pathname, t, pluginTabs),
    [pathname, t, pluginTabs],
  );
  const displayTitle = titleOverride ?? defaultTitle;

  const isLandingRoute = pathname === "/";
  const isChatRoute = pathname === "/chat" || pathname === "/chat/";
  /** Env jump-nav is wide — stack below title on small screens so KEYS stays readable. */
  const isEnvRoute =
    pathname === "/env" || pathname.startsWith("/env/");

  const browserHistoryIdx =
    typeof window !== "undefined" &&
    window.history.state &&
    typeof (window.history.state as { idx?: unknown }).idx === "number"
      ? (window.history.state as { idx: number }).idx > 0
      : false;
  const canGoBackInHistory = activeHistory.length > 1 || browserHistoryIdx;
  const fallbackPath = getFallbackBackPath(pathname);
  const canNavigateBack = canGoBackInHistory || fallbackPath !== null;
  const backLabel = (t.common as { back?: string } | undefined)?.back ?? "Go back";

  const handleBack = () => {
    if (canGoBackInHistory) {
      navigate(-1);
      return;
    }
    if (fallbackPath) {
      navigate(fallbackPath);
    }
  };

  const value = useMemo(
    () => ({
      setAfterTitle,
      setEnd,
      setTitle: setTitleOverride,
    }),
    [],
  );

  return (
    <PageHeaderContext.Provider value={value}>
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
        <header
          className={cn(
            "z-1 w-full shrink-0",
            isLandingRoute && "hidden",
            "box-border",
            "bg-background-base",
            // Mobile stacks title + toolbar — fixed h-14 clips content; desktop stays one row.
            "min-h-0 overflow-x-hidden overflow-y-visible py-3 sm:h-14 sm:min-h-[3.5rem] sm:overflow-hidden sm:py-0",
          )}
          role="banner"
          style={{
            background:
              "var(--component-header-background, var(--background-base))",
          }}
        >
          <div
            className={cn(
              "flex w-full min-w-0 flex-1 gap-3 px-3 sm:h-full sm:gap-3 sm:px-6",
              isChatRoute
                ? "flex-row items-center"
                : "flex-col justify-center sm:flex-row sm:items-center",
            )}
          >
            <div
              className={cn(
                "flex min-w-0 flex-1 gap-2 sm:gap-3",
                afterTitle && isEnvRoute
                  ? "flex-col items-start sm:flex-row sm:items-center"
                  : afterTitle
                    ? "flex-row flex-wrap items-center"
                    : "flex-row items-center",
              )}
            >
              <div
                className={cn(
                  "flex min-w-0 items-center gap-2 sm:gap-2.5",
                  afterTitle && isEnvRoute
                    ? "max-w-full sm:min-w-0 sm:shrink"
                    : afterTitle
                      ? "min-w-0 shrink"
                      : "min-w-0 flex-1",
                )}
              >
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={!canNavigateBack}
                  aria-label={backLabel}
                  title={backLabel}
                  data-testid="page-header-back"
                  className={cn(
                    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/60 transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    canNavigateBack
                      ? "cursor-pointer text-text-secondary hover:bg-muted/70 hover:text-foreground"
                      : "cursor-not-allowed text-text-disabled opacity-40",
                  )}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <h1
                  className={cn(
                    "min-w-0 text-base font-semibold tracking-normal text-midground",
                    afterTitle && isEnvRoute
                      ? "max-w-full sm:min-w-0 sm:shrink sm:truncate"
                      : afterTitle
                        ? "shrink truncate"
                        : "truncate",
                  )}
                >
                  {displayTitle}
                </h1>
              </div>
              {afterTitle ? (
                <div
                  className={cn(
                    "min-w-0 scrollbar-none",
                    isEnvRoute
                      ? "w-full overflow-x-auto sm:flex-1 sm:overflow-x-auto"
                      : "shrink-0 overflow-visible",
                  )}
                >
                  {afterTitle}
                </div>
              ) : null}
            </div>

            {end ? (
              <div
                className={cn(
                  "flex min-w-0 sm:max-w-md sm:flex-1",
                  isChatRoute
                    ? "w-auto shrink-0 justify-end"
                    : "w-full justify-start sm:justify-end",
                )}
              >
                {end}
              </div>
            ) : null}
          </div>
        </header>

        <main
          className={cn(
            "min-h-0 w-full min-w-0 flex-1 flex flex-col",
            // Bottom inset for scrolled pages lives on the route outlet wrapper in
            // `App.tsx` (`w-full min-w-0`) so it pads scrollable content, not flex chrome.
            isChatRoute
              ? "overflow-hidden"
              : "overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]",
          )}
        >
          {children}
        </main>
      </div>
    </PageHeaderContext.Provider>
  );
}
