'use client';

import * as React from 'react';
import { Pie, PieChart, ResponsiveContainer, Cell } from 'recharts';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig
} from '@/components/ui/chart';
import { sectorObjects } from '@/lib/data';

const chartConfig = {
  count: {
    label: 'Jumlah',
  },
  pertambangan: {
    label: 'Pertambangan',
    color: 'hsl(var(--chart-1))',
  },
  perkebunan: {
    label: 'Perkebunan',
    color: 'hsl(var(--chart-2))',
  },
} satisfies ChartConfig;

export function SectorChart() {
  const data = sectorObjects.reduce((acc, obj) => {
      const typeKey = obj.type.toLowerCase() as keyof typeof chartConfig;
      const existing = acc.find(item => item.name === obj.type);
      if (existing) {
          existing.count++;
      } else {
          acc.push({ name: obj.type, count: 1, fill: `var(--color-${typeKey})` });
      }
      return acc;
  }, [] as { name: string, count: number, fill: string }[]);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>Perbandingan Sektor</CardTitle>
        <CardDescription>Jumlah objek pertambangan vs. perkebunan</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-[250px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <Pie data={data} dataKey="count" nameKey="name" innerRadius={60} strokeWidth={5}>
                 {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
              </Pie>
              <ChartLegend
                content={<ChartLegendContent nameKey="name" />}
                className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
