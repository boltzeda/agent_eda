/**
 * ChatSessionList — a ChatGPT-style conversation switcher that sits beside
 * the browser conversation on the dashboard Chat tab.
 *
 * It lists the most recent sessions for the active management profile and
 * lets the user swap between them without leaving the Chat page. Selecting
 * a row sets `/chat?resume=<id>`; BrowserChatPage resumes that session over
 * the gateway. The "New chat" action clears the resume param, so the next
 * prompt creates a fresh gateway session.
 *
 * Best-effort, like ChatSidebar: a failed fetch surfaces a small inline
 * error with a retry affordance without blocking the conversation pane.
 *
 * This is a navigation surface, NOT a session-management one — delete,
 * rename, export, and bulk actions live on the Sessions page. Keeping this
 * panel read-only (plus select / new) avoids duplicating that machinery and
 * keeps the chat context focused on switching conversations quickly.
 */

import { Button } from "@nous-research/ui/ui/components/button";
import { ListItem } from "@nous-research/ui/ui/components/list-item";
import { Spinner } from "@nous-research/ui/ui/components/spinner";
import { AlertCircle, MessageSquare, MessageSquarePlus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";

import { ChatWorkspacePicker } from "@/components/ChatWorkspacePicker";
import { useI18n } from "@/i18n";
import { api, type SessionInfo } from "@/lib/api";
import { cn, timeAgo } from "@/lib/utils";

const SESSION_LIMIT = 30;
const SESSION_REFRESH_MS = 20_000;
interface ChatSessionListProps {
  /** Active resume target (the session currently shown in the conversation). */
  activeSessionId: string | null;
  /** Whether the Chat route is visible and should refresh its session list. */
  isActive?: boolean;
  /** Management profile from the dashboard switcher — scopes the listing. */
  profile?: string;
  className?: string;
  /** Optional callback fired after a row is picked (e.g. close mobile sheet). */
  onPicked?: () => void;
  /**
   * Starts a fresh chat. BrowserChatPage supplies the handler that clears
   * `?resume` and resets the current transcript. When omitted, this component
   * falls back to clearing the resume param itself.
   */
  onNewChat?: () => void;
  /**
   * Workspace a FRESH chat starts in (absolute host path, "" = server
   * default). Owned by BrowserChatPage, which sends it to `session.create`; the
   * picker renders here beside "New chat" so the choice sits next to the
   * action it affects. Omit both to hide the picker.
   */
  workspaceCwd?: string;
  onWorkspaceChange?: (cwd: string) => void;
}

function rowLabel(session: SessionInfo, untitled: string): string {
  const title = session.title?.trim();
  if (title && title !== "Untitled") return title;
  const preview = session.preview?.trim();
  if (preview) return preview;
  return untitled;
}

export function ChatSessionList({
  activeSessionId,
  isActive = true,
  profile,
  className,
  onPicked,
  onNewChat,
  workspaceCwd,
  onWorkspaceChange,
}: ChatSessionListProps) {
  const { t } = useI18n();
  const [, setSearchParams] = useSearchParams();
  const [sessions, setSessions] = useState<SessionInfo[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped to force a refetch (after switching, on Refresh, on mount).
  const [reloadNonce, setReloadNonce] = useState(0);

  // `profile` is read inside the fetch; it's part of the scope key so a
  // profile switch refetches. The empty-string fallback keeps the dep
  // stable when no profile is selected (default profile).
  const scopeKey = profile ?? "";

  // Monotonic request token: only the most recent fetch is allowed to
  // commit state, so a fast profile switch (or Refresh spam) can't land a
  // stale list out of order.
  const reqRef = useRef(0);

  const load = useCallback(() => {
    const myReq = ++reqRef.current;
    setLoading(true);
    setError(null);
    api
      .getSessions(SESSION_LIMIT, 0, scopeKey, "recent")
      .then((res) => {
        if (reqRef.current !== myReq) return;
        setSessions(res.sessions);
      })
      .catch((e: Error) => {
        if (reqRef.current !== myReq) return;
        setError(e.message || "failed to load sessions");
      })
      .finally(() => {
        if (reqRef.current === myReq) setLoading(false);
      });
  }, [scopeKey]);

  const reload = useCallback(() => setReloadNonce((n) => n + 1), []);

  useEffect(() => {
    if (!isActive) return;
    // Dashboard data surfaces fetch from an effect on mount + scope change;
    // keep this local and explicit until the shared lint profile is updated
    // for async loaders (matches FilesPage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // `reloadNonce` is a manual refetch trigger (Refresh button / row pick).
  }, [isActive, load, reloadNonce]);

  useEffect(() => {
    if (!isActive) return;
    const interval = window.setInterval(reload, SESSION_REFRESH_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isActive, reload]);

  // Picking a row sets `/chat?resume=<id>`. Re-picking the active session is
  // a no-op (avoids an unnecessary resume request).
  const pick = useCallback(
    (id: string) => {
      onPicked?.();
      if (id === activeSessionId) return;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("resume", id);
          return next;
        },
        { replace: false },
      );
    },
    [activeSessionId, onPicked, setSearchParams],
  );

  // "New chat" prefers BrowserChatPage's handler. Fallback: clear the resume
  // param ourselves. Session management (delete/rename/export) lives on the
  // Sessions page; this panel only switches and starts conversations.
  const startNew = useCallback(() => {
    onPicked?.();
    if (onNewChat) {
      onNewChat();
      return;
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("resume");
        return next;
      },
      { replace: false },
    );
  }, [onNewChat, onPicked, setSearchParams]);

  const content = useMemo(() => {
    if (loading && sessions === null) {
      return (
        <div className="flex items-center justify-center gap-2 rounded-xl px-3 py-8 text-xs text-text-secondary">
          <Spinner /> {t.common.loading}
        </div>
      );
    }
    if (error) {
      return (
        <div className="m-1 flex flex-col items-start gap-2 rounded-xl border border-destructive/15 bg-destructive/5 px-3 py-3 text-xs">
          <div className="flex items-start gap-2 text-destructive">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="wrap-break-word">{error}</span>
          </div>
          <Button size="sm" outlined onClick={reload} prefix={<RefreshCw />}>
            {t.common.retry}
          </Button>
        </div>
      );
    }
    if (!sessions || sessions.length === 0) {
      return (
        <div className="m-1 flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/70 bg-background-base/40 px-3 py-8 text-center text-xs text-text-secondary">
          <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
            <MessageSquare aria-hidden className="h-4 w-4" />
          </span>
          <span>{t.sessions.noSessions}</span>
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-1.5 px-1">
        {sessions.map((s) => {
          const isActive = s.id === activeSessionId;
          return (
            <ListItem
              key={s.id}
              onClick={() => pick(s.id)}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "group flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left normal-case tracking-normal transition-[background-color,border-color,box-shadow,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                isActive
                  ? "border-primary/20 bg-primary/10 text-foreground shadow-sm"
                  : "border-transparent text-text-secondary hover:border-border/60 hover:bg-background-base/70 hover:text-foreground hover:shadow-sm",
              )}
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-lg transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "bg-midground/5 text-text-tertiary group-hover:text-foreground",
                )}
              >
                <MessageSquare aria-hidden className="h-4 w-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="w-full truncate text-sm font-medium">
                  {rowLabel(s, t.sessions.untitledSession)}
                </span>
                <span className="flex w-full items-center gap-1.5 text-[0.6875rem] text-text-tertiary">
                  <span>{timeAgo(s.last_active)}</span>
                  {s.message_count > 0 && (
                    <>
                      <span aria-hidden>·</span>
                      <span>{s.message_count} msgs</span>
                    </>
                  )}
                  {s.source && s.source !== "cli" && (
                    <>
                      <span aria-hidden>·</span>
                      <span className="truncate">{s.source}</span>
                    </>
                  )}
                </span>
              </span>
            </ListItem>
          );
        })}
      </div>
    );
  }, [activeSessionId, error, loading, pick, reload, sessions, t]);

  return (
    <aside
      className={cn(
        "flex h-full w-full min-w-0 shrink-0 flex-col overflow-hidden",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <MessageSquare aria-hidden className="h-4 w-4" />
          </span>
          <span className="truncate text-sm font-semibold text-foreground">
            {t.sessions.title}
          </span>
        </div>
        <Button
          ghost
          size="icon"
          onClick={reload}
          aria-label={t.common.refresh}
          title={t.common.refresh}
          className="rounded-full text-text-secondary transition-colors hover:bg-midground/5 hover:text-foreground"
        >
          <RefreshCw className={cn(loading && "animate-spin")} />
        </Button>
      </div>

      {onWorkspaceChange && (
        <ChatWorkspacePicker
          profile={profile}
          value={workspaceCwd ?? ""}
          onChange={onWorkspaceChange}
        />
      )}

      <Button
        size="sm"
        onClick={startNew}
        prefix={<MessageSquarePlus />}
        className="mx-2 mb-2 h-9 justify-center rounded-xl shadow-sm transition-shadow hover:shadow-md"
      >
        {t.sessions.newChat}
      </Button>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-1.5 pb-2">
        {content}
      </div>
    </aside>
  );
}
