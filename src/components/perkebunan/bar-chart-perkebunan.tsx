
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
  aktif: {
    label: "Aktif",
    color: "hsl(140, 50%, 60%)", // Pastel Green
  },
  sengketa: {
    label: "Sengketa",
    color: "hsl(0, 60%, 70%)", // Pastel Red
  },
  inaktif: {
    label: "Tidak Aktif",
    color: "hsl(var(--chart-2))", 
  }
}

interface BarChartPerkebunanProps {
  data: SectorObject[];
}

export function BarChartPerkebunan({ data }: BarChartPerkebunanProps) {
  const chartData = useMemo(() => {
    const grouped: Record<string, { aktif: number, sengketa: number, inaktif: number }> = {};
    
    data.forEach(item => {
      const type = item.subType || 'Lainnya';
      if (!grouped[type]) {
        grouped[type] = { aktif: 0, sengketa: 0, inaktif: 0 };
      }
      
      if (item.status === 'active') {
        grouped[type].aktif++;
      } else if (item.status === 'disputed') {
        grouped[type].sengketa++;
      } else {
        grouped[type].inaktif++;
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
            <Bar
              dataKey="inaktif"
              fill="var(--color-inaktif)"
              radius={4}
              barSize={20}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
