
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

interface ObjectPieChartProps {
    miningCount: number;
    plantationCount: number;
    lainnyaCount: number;
}

export function ObjectPieChart({ miningCount, plantationCount, lainnyaCount }: ObjectPieChartProps) {
  const chartData = useMemo(() => ([
    { name: "pertambangan", value: miningCount, fill: "var(--color-pertambangan)" },
    { name: "perkebunan", value: plantationCount, fill: "var(--color-perkebunan)" },
    { name: "lainnya", value: lainnyaCount, fill: "var(--color-lainnya)" },
  ]), [miningCount, plantationCount, lainnyaCount]);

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

    