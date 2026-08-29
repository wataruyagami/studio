"use client"

import * as React from "react"
import { Bar, BarChart, XAxis, YAxis, CartesianGrid } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"
import { useMemo } from "react"

const chartConfig = {
  value: {
    label: "Jumlah",
    color: "hsl(var(--chart-1))",
  },
  pertambangan: {
    label: "Pertambangan",
    color: "hsl(var(--chart-1))",
  },
  perkebunan: {
    label: "Perkebunan",
    color: "hsl(var(--chart-2))",
  },
  lainnya: {
    label: "Lainnya",
    color: "hsl(var(--chart-3))",
  },
}

interface ObjectBarChartProps {
    miningCount: number;
    plantationCount: number;
    lainnyaCount: number;
}

export function ObjectBarChart({ miningCount, plantationCount, lainnyaCount }: ObjectBarChartProps) {
  const chartData = useMemo(() => ([
    { name: "Pertambangan", value: miningCount, fill: "var(--color-pertambangan)" },
    { name: "Perkebunan", value: plantationCount, fill: "var(--color-perkebunan)" },
    { name: "Lainnya", value: lainnyaCount, fill: "var(--color-lainnya)" },
  ]), [miningCount, plantationCount, lainnyaCount]);

  return (
    <ChartContainer
      config={chartConfig}
      className="mx-auto w-full h-full min-h-[190px] max-h-[240px] sm:max-h-[260px]"
    >
      <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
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
          cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
          content={<ChartTooltipContent hideLabel />}
        />
        <Bar
          dataKey="value"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ChartContainer>
  )
}
