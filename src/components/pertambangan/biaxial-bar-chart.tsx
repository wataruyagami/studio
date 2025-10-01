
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
  { objectType: "Jetty", resmi: 18, nonResmi: 25 },
  { objectType: "Pit", resmi: 45, nonResmi: 60 },
  { objectType: "Stockpile", resmi: 22, nonResmi: 35 },
  { objectType: "Workshop", lain: 32 },
  { objectType: "SPBU", lain: 15 },
  { objectType: "Pangkalan", lain: 12 },
]

const chartConfig = {
  resmi: {
    label: "Resmi",
    color: "hsl(var(--chart-1))",
  },
  nonResmi: {
    label: "Non Resmi (NR)",
    color: "hsl(var(--chart-2))",
  },
  lain: {
    label: "Lainnya",
    color: "hsl(var(--chart-3))",
  }
}

export function BiaxialBarChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Statistik Objek Pertambangan</CardTitle>
        <CardDescription>Jumlah objek berdasarkan jenis dan status</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <BarChart accessibilityLayer data={chartData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="objectType"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tick={{ fontSize: 12 }}
            />
            <YAxis />
            <Tooltip
              cursor={false}
              content={<ChartTooltipContent indicator="line" />}
            />
            <Legend />
            <Bar
              dataKey="resmi"
              stackId="a"
              fill="var(--color-resmi)"
              radius={[0, 0, 4, 4]}
            />
            <Bar
              dataKey="nonResmi"
              stackId="a"
              fill="var(--color-nonResmi)"
              radius={[4, 4, 0, 0]}
            />
             <Bar
              dataKey="lain"
              stackId="a"
              fill="var(--color-lain)"
              radius={4}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
