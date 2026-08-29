
"use client"

import { TrendingUp } from "lucide-react"
import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

const chartData: any[] = [
  // { object: "Jetty", value: 12, fill: "hsl(var(--chart-1))" },
  // { object: "Pit Tambang", value: 15, fill: "hsl(var(--chart-2))" },
  // { object: "Stockpile", value: 10, fill: "hsl(var(--chart-3))" },
  // { object: "Workshop", value: 8, fill: "hsl(var(--chart-4))" },
  // { object: "SPBU", value: 5, fill: "hsl(var(--chart-5))" },
  // { object: "Pangkalan", value: 7, fill: "hsl(var(--chart-1))" },
]

const chartConfig = {
  value: {
    label: "Jumlah",
  },
}

export function RadarChartComponent() {
  return (
    <div className="h-full w-full">
      <ChartContainer
        config={chartConfig}
        className="mx-auto aspect-square h-full"
      >
        <RadarChart
          data={chartData}
          margin={{
            top: -30,
            right: 0,
            bottom: -20,
            left: 0,
          }}
        >
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent indicator="line" />}
          />
          <PolarAngleAxis dataKey="object" tick={{ fontSize: 10 }} />
          <PolarGrid />
          <Radar
            dataKey="value"
            fill="var(--color-value)"
            fillOpacity={0.6}
            dot={{
              r: 4,
              fillOpacity: 1,
            }}
          />
        </RadarChart>
      </ChartContainer>
    </div>
  )
}
