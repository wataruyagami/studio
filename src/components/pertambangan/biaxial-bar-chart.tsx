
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

import { SectorObject } from "@/lib/types"
import { useMemo } from "react"

const chartConfig = {
  resmi: {
    label: "Resmi (Active)",
    color: "hsl(170, 50%, 70%)", // Pastel Tosca
  },
  nonResmi: {
    label: "Non Resmi (Inactive)",
    color: "hsl(var(--chart-2))",
  },
  lain: {
    label: "Disputed/Lain",
    color: "hsl(260, 60%, 80%)", // Pastel Purple
  }
}

interface BiaxialBarChartProps {
  data: SectorObject[];
}

export function BiaxialBarChart({ data }: BiaxialBarChartProps) {
  const chartData = useMemo(() => {
    const grouped: Record<string, { resmi: number, nonResmi: number, lain: number }> = {};
    
    data.forEach(item => {
      const type = item.subType || 'Lainnya';
      if (!grouped[type]) {
        grouped[type] = { resmi: 0, nonResmi: 0, lain: 0 };
      }
      
      if (item.status === 'active') {
        grouped[type].resmi++;
      } else if (item.status === 'inactive') {
        grouped[type].nonResmi++;
      } else {
        grouped[type].lain++;
      }
    });

    return Object.entries(grouped).map(([objectType, counts]) => ({
      objectType,
      ...counts
    }));
  }, [data]);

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
