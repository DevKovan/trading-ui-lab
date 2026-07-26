"use client";

import type { ChartType } from "@/components/ohlc-chart";
import { Button } from "@/components/ui/button";

export interface ChartTypeToggleProps {
  value: ChartType;
  onChange: (type: ChartType) => void;
}

const OPTIONS: { value: ChartType; label: string }[] = [
  { value: "candles", label: "Candles" },
  { value: "heikin-ashi", label: "Heikin-Ashi" },
];

export function ChartTypeToggle({ value, onChange }: ChartTypeToggleProps) {
  return (
    <div role="radiogroup" aria-label="Chart type" className="flex gap-1 rounded-md border border-input p-1">
      {OPTIONS.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={value === option.value ? "secondary" : "ghost"}
          className="h-6 px-2 text-xs"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}
