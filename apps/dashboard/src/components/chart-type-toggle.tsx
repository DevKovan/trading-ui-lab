"use client";

import type { ChartType } from "@/components/ohlc-chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
    <Select value={value} onValueChange={(next) => onChange(next as ChartType)}>
      <SelectTrigger aria-label="Chart type" className="w-[7.5rem]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
