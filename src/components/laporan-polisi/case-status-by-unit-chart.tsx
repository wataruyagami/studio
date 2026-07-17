"use client"

import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from "recharts"
import { useMemo } from "react"

import {
  Card,
  CardContent,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { CriminalCase } from "@/lib/types"

const chartConfig = {
  lidik: {
    label: "Lidik",
    color: "hsl(var(--chart-2))", 
  },
  sidik: {
    label: "Sidik",
    color: "hsl(var(--chart-4))",
  },
  p21: {
    label: "P21",
    color: "hsl(140, 50%, 60%)", 
  },
  lainnya: {
    label: "Lain-lain",
    color: "hsl(0, 60%, 70%)", 
  }
}

interface CaseStatusByUnitChartProps {
  data: CriminalCase[];
}

export function CaseStatusByUnitChart({ data }: CaseStatusByUnitChartProps) {
  const chartData = useMemo(() => {
    const units = ['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor'];
    const grouped = units.reduce((acc, unit) => {
      acc[unit] = { lidik: 0, sidik: 0, p21: 0, lainnya: 0 };
      return acc;
    }, {} as Record<string, { lidik: number, sidik: number, p21: number, lainnya: number }>);

    data.forEach(item => {
      const unit = item.unit;
      if (grouped[unit]) {
        const status = item.status_perkara;
        if (status === 'Lidik') {
          grouped[unit].lidik++;
        } else if (status === 'Sidik') {
          grouped[unit].sidik++;
        } else if (status === 'P21') {
          grouped[unit].p21++;
        } else {
          grouped[unit].lainnya++;
        }
      }
    });

    return Object.entries(grouped).map(([unit, counts]) => ({
      unit,
      ...counts
    }));
  }, [data]);

  return (
    <Card className="h-full w-full border-none shadow-none bg-transparent">
      <CardContent className="p-0 h-full">
        <ChartContainer config={chartConfig} className="h-full w-full">
          <BarChart accessibilityLayer data={chartData} margin={{ top: 10, right: 0, bottom: -5, left: -25 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="unit"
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
            <Bar dataKey="lidik" stackId="a" fill="var(--color-lidik)" radius={[0, 0, 0, 0]} barSize={25} />
            <Bar dataKey="sidik" stackId="a" fill="var(--color-sidik)" radius={[0, 0, 0, 0]} barSize={25} />
            <Bar dataKey="p21" stackId="a" fill="var(--color-p21)" radius={[0, 0, 0, 0]} barSize={25} />
            <Bar dataKey="lainnya" stackId="a" fill="var(--color-lainnya)" radius={[4, 4, 0, 0]} barSize={25} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
