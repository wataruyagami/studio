
"use client"

import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from "recharts"

import {
  Card,
  CardContent,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

const chartData: any[] = [
  // { objectType: "Lahan", aktif: 5, sengketa: 2 },
  // { objectType: "PKS", aktif: 3, sengketa: 0 },
  // { objectType: "Workshop", aktif: 4, sengketa: 0 },
  // { objectType: "Lainnya", aktif: 8, sengketa: 1 },
]

const chartConfig = {
  aktif: {
    label: "Aktif",
    color: "hsl(140, 50%, 60%)", // Pastel Green
  },
  sengketa: {
    label: "Sengketa",
    color: "hsl(0, 60%, 70%)", // Pastel Red
  },
}

export function BarChartPerkebunan() {
  return (
    <Card className="h-full w-full">
      <CardContent className="pt-6 h-full">
        <ChartContainer config={chartConfig} className="h-full w-full">
          <BarChart accessibilityLayer data={chartData} margin={{ top: 10, right: 0, bottom: -5, left: -25 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="objectType"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tick={{ fontSize: 10 }}
            />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              cursor={false}
              content={<ChartTooltipContent indicator="line" />}
            />
            <Legend wrapperStyle={{ fontSize: '10px' }} />
            <Bar
              dataKey="aktif"
              fill="var(--color-aktif)"
              radius={[4, 4, 0, 0]}
              barSize={20}
            />
            <Bar
              dataKey="sengketa"
              fill="var(--color-sengketa)"
              radius={[4, 4, 0, 0]}
              barSize={20}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
