"use client";

import { CHART_INTERVALS } from "@trading-ui-lab/orderbook-zustand";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface IntervalSelectorProps {
  value: string;
  onChange: (interval: string) => void;
}

export function IntervalSelector({ value, onChange }: IntervalSelectorProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label="Chart interval" className="w-[4.5rem]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CHART_INTERVALS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
