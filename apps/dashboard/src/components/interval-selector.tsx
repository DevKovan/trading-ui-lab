"use client";

import { CHART_INTERVALS } from "@trading-ui-lab/orderbook-zustand";
import { Button } from "@/components/ui/button";

export interface IntervalSelectorProps {
  value: string;
  onChange: (interval: string) => void;
}

export function IntervalSelector({ value, onChange }: IntervalSelectorProps) {
  return (
    <div role="radiogroup" aria-label="Chart interval" className="flex gap-1 rounded-md border border-input p-1">
      {CHART_INTERVALS.map((option) => (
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
