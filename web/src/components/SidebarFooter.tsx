import { Typography } from "@nous-research/ui/ui/components/typography/index";
import type { StatusResponse } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { PluginSlot } from "@/plugins";

export function SidebarFooter({ status }: SidebarFooterProps) {
  const { t } = useI18n();

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-between gap-2",
        "px-5 py-2.5",
      )}
    >
      <PluginSlot
        name="footer-left"
        fallback={
          <Typography
            className="font-mono-ui text-xs tabular-nums tracking-normal text-text-tertiary"
          >
            {status?.version != null ? `v${status.version}` : "—"}
          </Typography>
        }
      />

      <PluginSlot
        name="footer-right"
        fallback={
          <a
            href="https://nousresearch.com"
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "font-sans text-xs font-medium normal-case tracking-normal text-text-secondary",
              "inline-flex items-center min-h-[24px]",
              "transition-colors hover:text-foreground",
              "focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-midground/40",
            )}
          >
            {t.app.footer.org}
          </a>
        }
      />
    </div>
  );
}

interface SidebarFooterProps {
  status: StatusResponse | null;
}
