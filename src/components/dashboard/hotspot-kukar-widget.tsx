"use client"

import * as React from "react"
import { Bar, BarChart, XAxis, YAxis, CartesianGrid, Cell } from "recharts"
import { Flame } from "lucide-react"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { cn } from "@/lib/utils"

const chartConfig = {
  value: {
    label: "Titik Hotspot",
    color: "hsl(var(--chart-1))",
  },
}

interface HotspotKukarWidgetProps {
  highCount: number;
  mediumCount: number;
  lowCount: number;
  activeFilter: 'all' | 'high' | 'medium' | 'low';
  onFilterChange: (filter: 'all' | 'high' | 'medium' | 'low') => void;
}

export function HotspotKukarWidget({ highCount, mediumCount, lowCount, activeFilter, onFilterChange }: HotspotKukarWidgetProps) {
  const chartData = [
    { name: "High", value: highCount, fill: "#ef4444", key: "high" },
    { name: "Medium", value: mediumCount, fill: "#f97316", key: "medium" },
    { name: "Low", value: lowCount, fill: "#eab308", key: "low" },
  ];

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Chart Section */}
      <div className="h-[120px] sm:h-[140px] w-full mt-2">
        <ChartContainer
          config={chartConfig}
          className="mx-auto w-full h-full"
        >
          <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
            <XAxis 
              dataKey="name" 
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
            />
            <YAxis 
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
            />
            <ChartTooltip
              cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
              content={<ChartTooltipContent hideLabel />}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.fill} 
                  opacity={(activeFilter === 'all' || activeFilter === entry.key) ? 1 : 0.3}
                  className="cursor-pointer transition-opacity duration-300"
                  onClick={() => onFilterChange(activeFilter === entry.key ? 'all' : entry.key as any)}
                />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>

      {/* Legend & Toggle Section */}
      <div className="space-y-1.5 flex-1 px-1">
        <div 
          className={cn("flex items-start gap-2 cursor-pointer hover:bg-muted/50 p-1.5 rounded-md transition-colors border", activeFilter === 'high' ? "border-red-400/50 bg-red-50/50 dark:bg-red-900/10" : "border-transparent", activeFilter !== 'all' && activeFilter !== 'high' && "opacity-50 grayscale")}
          onClick={() => onFilterChange(activeFilter === 'high' ? 'all' : 'high')}
        >
          <div className="w-6 h-6 rounded-full bg-red-50 border-red-300 border shadow-sm flex items-center justify-center flex-shrink-0">
            <Flame className="w-3.5 h-3.5 text-red-500 animate-pulse" />
          </div>
          <p className="text-[10px] sm:text-[11px] leading-tight text-muted-foreground select-none">
            <strong className="text-foreground">High Confidence (≥ 90%):</strong> {highCount} titik. Multi-Sensor / Radiasi Tinggi.
          </p>
        </div>

        <div 
          className={cn("flex items-start gap-2 cursor-pointer hover:bg-muted/50 p-1.5 rounded-md transition-colors border", activeFilter === 'medium' ? "border-orange-400/50 bg-orange-50/50 dark:bg-orange-900/10" : "border-transparent", activeFilter !== 'all' && activeFilter !== 'medium' && "opacity-50 grayscale")}
          onClick={() => onFilterChange(activeFilter === 'medium' ? 'all' : 'medium')}
        >
          <div className="w-6 h-6 rounded-full bg-orange-50 border-orange-300 border shadow-sm flex items-center justify-center flex-shrink-0">
            <Flame className="w-3.5 h-3.5 text-orange-500" />
          </div>
          <p className="text-[10px] sm:text-[11px] leading-tight text-muted-foreground select-none">
            <strong className="text-foreground">Moderate Confidence (50–89%):</strong> {mediumCount} titik. Sensor VIIRS (375m).
          </p>
        </div>

        <div 
          className={cn("flex items-start gap-2 cursor-pointer hover:bg-muted/50 p-1.5 rounded-md transition-colors border", activeFilter === 'low' ? "border-yellow-400/50 bg-yellow-50/50 dark:bg-yellow-900/10" : "border-transparent", activeFilter !== 'all' && activeFilter !== 'low' && "opacity-50 grayscale")}
          onClick={() => onFilterChange(activeFilter === 'low' ? 'all' : 'low')}
        >
          <div className="w-6 h-6 rounded-full bg-yellow-50 border-yellow-300 border shadow-sm flex items-center justify-center flex-shrink-0">
            <Flame className="w-3.5 h-3.5 text-yellow-500" />
          </div>
          <p className="text-[10px] sm:text-[11px] leading-tight text-muted-foreground select-none">
            <strong className="text-foreground">Low Confidence (&lt; 50%):</strong> {lowCount} titik. Sensor MODIS / Anomali Rendah.
          </p>
        </div>
      </div>
    </div>
  )
}
