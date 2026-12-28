import { Moon, Sun } from "lucide-react";
import { Button } from "@nous-research/ui/ui/components/button";
import { Typography } from "@nous-research/ui/ui/components/typography/index";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { useTheme } from "@/themes";

export interface DayNightToggleProps {
  collapsed?: boolean;
  variant?: "button" | "segmented";
  className?: string;
}

export function DayNightToggle({
  collapsed = false,
  variant = "button",
  className,
}: DayNightToggleProps) {
  const { isDark, setColorMode, toggleColorMode } = useTheme();
  const { t } = useI18n();

  const dayLabel = t.theme?.dayView ?? "Day";
  const nightLabel = t.theme?.nightView ?? "Night";
  const switchLabel = isDark
    ? (t.theme?.switchToDay ?? "Switch to Day view")
    : (t.theme?.switchToNight ?? "Switch to Night view");

  if (variant === "segmented") {
    return (
      <div
        role="radiogroup"
        aria-label="Color mode"
        className={cn("grid grid-cols-2 gap-1 p-1", className)}
      >
        <button
          type="button"
          role="radio"
          aria-checked={!isDark}
          onClick={() => setColorMode("light")}
          className="flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium"
        >
          <Sun className="h-3.5 w-3.5" />
          <span>{dayLabel}</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={isDark}
          onClick={() => setColorMode("dark")}
          className="flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium"
        >
          <Moon className="h-3.5 w-3.5" />
          <span>{nightLabel}</span>
        </button>
      </div>
    );
  }

  return (
    <Button
      ghost
      size={collapsed ? "icon" : undefined}
      onClick={toggleColorMode}
      className={cn(
        collapsed
          ? "min-h-[24px] min-w-[24px] py-1.5 text-text-secondary hover:text-foreground hover:bg-transparent"
          : "min-h-[24px] min-w-[24px] px-2 py-1.5 normal-case tracking-normal font-normal text-xs text-text-secondary hover:text-foreground",
        className,
      )}
      title={switchLabel}
      aria-label={switchLabel}
      aria-pressed={isDark}
    >
      <span className="inline-flex items-center gap-1.5">
        {isDark ? (
          <Moon className="h-3.5 w-3.5" />
        ) : (
          <Sun className="h-3.5 w-3.5" />
        )}
        {!collapsed && (
          <Typography className="hidden font-sans text-xs font-medium normal-case tracking-normal sm:inline">
            {isDark ? nightLabel : dayLabel}
          </Typography>
        )}
      </span>
    </Button>
  );
}
