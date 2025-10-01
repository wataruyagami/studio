
"use client"

import { Bar, BarChart, CartesianGrid, Legend, Rectangle, Tooltip, XAxis, YAxis } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

const chartData = [
  { objectType: "Jetty Resmi", count: 18 },
  { objectType: "Jetty NR", count: 25 },
  { objectType: "Workshop", count: 32 },
  { objectType: "SPBU", count: 15 },
  { objectType: "Pit Resmi", count: 45 },
  { objectType: "Pit NR", count: 60 },
  { objectType: "Stockpile Resmi", count: 22 },
  { objectType: "Stockpile NR", count: 35 },
  { objectType: "Pangkalan", count: 12 },
]

const chartConfig = {
  count: {
    label: "Jumlah",
    color: "hsl(var(--chart-1))",
  },
}

export function BiaxialBarChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Statistik Objek Pertambangan</CardTitle>
        <CardDescription>Jumlah objek berdasarkan jenis</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <BarChart accessibilityLayer data={chartData} margin={{ top: 20, right: 20, bottom: 60, left: 20 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="objectType"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              angle={-45}
              textAnchor="end"
              interval={0}
              height={1}
              tick={{ fontSize: 12 }}
            />
            <YAxis />
            <Tooltip
              cursor={false}
              content={<ChartTooltipContent indicator="line" />}
            />
            <Bar
              dataKey="count"
              fill="var(--color-count)"
              radius={4}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
