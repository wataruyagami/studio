
"use client"

import { PolarAngleAxis, PolarGrid, Radar, RadarChart, Legend } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { useMemo } from "react";
import type { CriminalCase } from "@/lib/types";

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
    color: "hsl(var(--chart-1))",
  },
  henti: {
    label: "Henti",
    color: "hsl(var(--chart-3))",
  },
}

type RadarChartPerkaraProps = {
    data: CriminalCase[];
};

export function RadarChartPerkara({ data }: RadarChartPerkaraProps) {

  const chartData = useMemo(() => {
    const units = ['Pidum', 'PPA', 'Eksus', 'Tipidter', 'Tipidkor'];
    const unitStats: { [key: string]: { lidik: number, sidik: number, p21: number, henti: number } } = {};

    units.forEach(unit => {
        unitStats[unit] = { lidik: 0, sidik: 0, p21: 0, henti: 0 };
    });

    data.forEach(c => {
        const unit = c.reportedBy.unit;
        if(units.includes(unit)) {
            if (c.status_perkara === 'Lidik') unitStats[unit].lidik++;
            if (c.status_perkara === 'Sidik') unitStats[unit].sidik++;
            if (c.status_perkara === 'P21') unitStats[unit].p21++;
            if (c.status_perkara === 'Henti Lidik' || c.status_perkara === 'Henti Sidik') unitStats[unit].henti++;
        }
    });

    return units.map(unit => ({
        unit: unit,
        lidik: unitStats[unit].lidik,
        sidik: unitStats[unit].sidik,
        p21: unitStats[unit].p21,
        henti: unitStats[unit].henti,
    }));
  }, [data]);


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
            bottom: -10,
            left: 0,
          }}
        >
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent indicator="line" />}
          />
          <PolarAngleAxis dataKey="unit" tick={{ fontSize: 10 }} />
          <PolarGrid />
          <Radar
            name="Lidik"
            dataKey="lidik"
            stroke="hsl(var(--chart-2))"
            fill="hsl(var(--chart-2))"
            fillOpacity={0.6}
            dot={{
              r: 4,
              fillOpacity: 1,
            }}
          />
           <Radar
            name="Sidik"
            dataKey="sidik"
            stroke="hsl(var(--chart-4))"
            fill="hsl(var(--chart-4))"
            fillOpacity={0.6}
            dot={{
              r: 4,
              fillOpacity: 1,
            }}
          />
          <Radar
            name="P21"
            dataKey="p21"
            stroke="hsl(var(--chart-1))"
            fill="hsl(var(--chart-1))"
            fillOpacity={0.6}
            dot={{
              r: 4,
              fillOpacity: 1,
            }}
          />
          <Radar
            name="Henti"
            dataKey="henti"
            stroke="hsl(var(--chart-3))"
            fill="hsl(var(--chart-3))"
            fillOpacity={0.6}
            dot={{
              r: 4,
              fillOpacity: 1,
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
        </RadarChart>
      </ChartContainer>
    </div>
  )
}
