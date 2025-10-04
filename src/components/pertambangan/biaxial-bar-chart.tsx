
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
  // { objectType: "Jetty", resmi: 18, nonResmi: 25 },
  // { objectType: "Pit", resmi: 45, nonResmi: 60 },
  // { objectType: "Stockpile", resmi: 22, nonResmi: 35 },
  // { objectType: "Workshop", lain: 32 },
  // { objectType: "SPBU", lain: 15 },
  // { objectType: "Pangkalan", lain: 12 },
]

const chartConfig = {
  resmi: {
    label: "Resmi",
    color: "hsl(170, 50%, 70%)", // Pastel Tosca
  },
  nonResmi: {
    label: "Non Resmi (NR)",
    color: "hsl(var(--chart-2))",
  },
  lain: {
    label: "Lainnya",
    color: "hsl(260, 60%, 80%)", // Pastel Purple
  }
}

export function BiaxialBarChart() {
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
              dataKey="resmi"
              fill="var(--color-resmi)"
              radius={[4, 4, 0, 0]}
              barSize={20}
            />
            <Bar
              dataKey="nonResmi"
              fill="var(--color-nonResmi)"
              radius={[4, 4, 0, 0]}
              barSize={20}
            />
             <Bar
              dataKey="lain"
              fill="var(--color-lain)"
              radius={4}
              barSize={20}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
