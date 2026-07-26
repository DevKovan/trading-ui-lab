"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "system", icon: Monitor, label: "System" },
  { value: "light", icon: Sun, label: "Light" },
  { value: "dark", icon: Moon, label: "Dark" },
] as const;

/**
 * Same shape as Claude's own appearance control — a small rounded pill
 * with one icon button per mode, the active one raised on its own
 * background. System is a real, visible third option here (not just an
 * implicit default) since without it there'd be no way to get back to
 * "follow the OS" once you'd picked light or dark explicitly.
 */
export function ThemeModeControl() {
  const { theme, setTheme } = useTheme();
  // Avoids a hydration mismatch: next-themes can't know the real value
  // until after mount, so render the system-default state until then.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const active = mounted ? theme : "system";

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="inline-flex items-center gap-0.5 rounded-full border border-input bg-muted p-0.5"
    >
      {OPTIONS.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={active === value}
          aria-label={label}
          title={label}
          className={cn(
            "inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors",
            active === value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setTheme(value)}
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}
