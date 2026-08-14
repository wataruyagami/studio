"use client"

import * as React from "react"
import { Line, LineChart, XAxis, YAxis, CartesianGrid, Point } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { useMemo } from "react"

const chartConfig = {
  value: {
    label: "Perkara",
    color: "hsl(var(--chart-1))",
  },
  proses: {
    label: "Proses",
    color: "hsl(var(--chart-4))",
  },
  selesai: {
    label: "Selesai",
    color: "hsl(var(--chart-1))",
  },
}

interface CaseStatusLineChartProps {
    processedCount: number;
    completedCount: number;
}

export function CaseStatusLineChart({ processedCount, completedCount }: CaseStatusLineChartProps) {
  const chartData = useMemo(() => ([
    { name: "Proses", value: processedCount, fill: "var(--color-proses)" },
    { name: "Selesai", value: completedCount, fill: "var(--color-selesai)" },
  ]), [processedCount, completedCount]);

  return (
    <ChartContainer
      config={chartConfig}
      className="mx-auto w-full h-full min-h-[190px] max-h-[240px] sm:max-h-[260px]"
    >
      <LineChart data={chartData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
        <XAxis 
          dataKey="name" 
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
        />
        <YAxis 
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
        />
        <ChartTooltip
          cursor={{ stroke: 'hsl(var(--muted-foreground)/0.5)', strokeWidth: 1 }}
          content={<ChartTooltipContent hideLabel />}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke="var(--color-selesai)"
          strokeWidth={3}
          dot={{ r: 5, fill: "var(--color-proses)", strokeWidth: 2 }}
          activeDot={{ r: 7 }}
        />
      </LineChart>
    </ChartContainer>
  )
}
