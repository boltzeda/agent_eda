import { Link } from "react-router";
import type { StatusResponse } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { en } from "@/i18n/en";

/** Gateway + session summary for the System sidebar block (no separate strip chrome). */
export function SidebarStatusStrip({ status }: SidebarStatusStripProps) {
  const { t } = useI18n();

  if (status === null) {
    return (
      <div className="rounded-xl bg-muted/55 px-3.5 py-3" aria-hidden>
        <div className="h-2 w-[80%] max-w-full animate-pulse rounded-full bg-midground/10" />
      </div>
    );
  }

  const gw = gatewayLine(status, t);
  const { activeSessionsLabel, gatewayStatusLabel } = t.app;

  return (
    <Link
      to="/sessions"
      title={t.app.statusOverview}
      className={cn(
        "block rounded-xl bg-muted/55 px-3.5 py-3 text-left text-text-secondary",
        "transition-colors hover:bg-muted/80 hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
      )}
    >
      <div className="flex items-center justify-between gap-2 font-sans text-xs">
        <span className="text-text-tertiary">{gatewayStatusLabel}</span>
        <span className={cn("rounded-full bg-background-base/70 px-2 py-1 font-medium", gw.tone)}>
          {gw.label}
        </span>
      </div>

      <div className="mt-2 flex items-end justify-between gap-2">
        <span className="text-xs text-text-tertiary">{activeSessionsLabel}</span>
        <span className="text-lg font-semibold leading-none tabular-nums text-foreground">
          {status.active_sessions}
        </span>
      </div>
    </Link>
  );
}

export function gatewayLine(
  status: StatusResponse,
  t: ReturnType<typeof useI18n>["t"],
): { label: string; tone: string } {
  const g = t.app.gatewayStrip;
  const byState: Record<string, { label: string; tone: string }> = {
    running: { label: g.running, tone: "text-success" },
    starting: { label: g.starting, tone: "text-warning" },
    startup_failed: { label: g.failed, tone: "text-destructive" },
    // Live: some channels offline. Retained on a dead PID: a watchdog hard-exited a wedged
    // process (gateway_exit_reason names it) — same verdict `hermes gateway status` prints.
    degraded: {
      label: g.degraded ?? en.app.gatewayStrip.degraded!,
      tone: status.gateway_running ? "text-warning" : "text-destructive",
    },
    stopped: { label: g.stopped, tone: "text-muted-foreground" },
  };
  // Alive but housekeeping stopped stamping the heartbeat: 'Running' would be the lie the
  // reporter saw (loop/housekeeping wedged while gateway_state.json still said running).
  if (status.gateway_heartbeat_stale_s != null) {
    return { label: g.heartbeatStale ?? en.app.gatewayStrip.heartbeatStale!, tone: "text-destructive" };
  }
  if (status.gateway_state && byState[status.gateway_state]) {
    return byState[status.gateway_state];
  }
  return status.gateway_running
    ? { label: g.running, tone: "text-success" }
    : { label: g.off, tone: "text-muted-foreground" };
}

interface SidebarStatusStripProps {
  status: StatusResponse | null;
}
