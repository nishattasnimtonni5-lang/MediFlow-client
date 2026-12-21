"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  className,
  showLabel = false,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  const { theme, hydrated, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark
    ? "Switch to light mode"
    : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      data-theme={hydrated ? theme : undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:border-teal-300 hover:bg-slate-50 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600",
        showLabel ? "h-10 px-4 text-sm font-medium" : "size-11",
        className,
      )}
    >
      {!hydrated ? (
        <span className="size-5" aria-hidden="true" />
      ) : isDark ? (
        <Sun className="size-5" aria-hidden="true" />
      ) : (
        <Moon className="size-5" aria-hidden="true" />
      )}
      {showLabel && hydrated && (
        <span>{isDark ? "Light mode" : "Dark mode"}</span>
      )}
      {!showLabel && <span className="sr-only">{label}</span>}
    </button>
  );
}
