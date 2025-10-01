'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig
} from '@/components/ui/chart';
import { criminalCases } from '@/lib/data';

const chartConfig = {
  count: {
    label: 'Jumlah',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig;

export function CaseChart() {
  const data = criminalCases.reduce((acc, aCase) => {
    const existing = acc.find(item => item.status === aCase.status);
    if (existing) {
      existing.count++;
    } else {
      acc.push({ status: aCase.status, count: 1 });
    }
    return acc;
  }, [] as { status: string; count: number }[]);

  return (
    <Card className="w-[55%] self-end ml-auto">
      <CardHeader>
        <CardTitle>Statistik Laporan Polisi</CardTitle>
        <CardDescription>Berdasarkan status penanganan</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
            <BarChart accessibilityLayer data={data} margin={{ top: 20 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                dataKey="status"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                tickFormatter={(value) => value.slice(0, 10)}
                />
                <YAxis />
                <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dashed" />}
                />
                <Bar dataKey="count" fill="var(--color-count)" radius={4} />
            </BarChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
