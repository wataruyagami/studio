
"use client"

import * as React from "react"
import { Pie, PieChart } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"
import { useMemo } from "react"

const chartConfig = {
  proses: {
    label: "Proses",
    color: "hsl(var(--chart-4))",
  },
  selesai: {
    label: "Selesai",
    color: "hsl(var(--chart-1))",
  },
}

interface CaseStatusPieChartProps {
    processedCount: number;
    completedCount: number;
}

export function CaseStatusPieChart({ processedCount, completedCount }: CaseStatusPieChartProps) {
  const chartData = useMemo(() => ([
    { name: "proses", value: processedCount, fill: "var(--color-proses)" },
    { name: "selesai", value: completedCount, fill: "var(--color-selesai)" },
  ]), [processedCount, completedCount]);

  const totalValue = useMemo(() => {
    return chartData.reduce((acc, curr) => acc + curr.value, 0);
  }, [chartData]);

  return (
    <ChartContainer
      config={chartConfig}
      className="mx-auto aspect-square h-full min-h-[190px] max-h-[240px] sm:max-h-[260px]"
    >
      <PieChart>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          innerRadius={48}
          strokeWidth={6}
        >
        </Pie>
        <ChartLegend
          content={<ChartLegendContent nameKey="name" />}
          className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
        />
      </PieChart>
    </ChartContainer>
  )
}

    