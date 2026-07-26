"use client";

import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ThemeModeControl } from "@/components/theme-mode-control";
import { ThemePresetPicker } from "@/components/theme-preset-picker";

export function SettingsMenu() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Settings">
          <Settings className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64">
        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Theme</p>
            <ThemePresetPicker />
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">Appearance</p>
            <ThemeModeControl />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
