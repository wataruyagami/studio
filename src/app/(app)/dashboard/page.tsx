import { StatsCards } from '@/components/dashboard/stats-cards';
import { MapPlaceholder } from '@/components/dashboard/map-placeholder';
import { CaseChart } from '@/components/dashboard/case-chart';
import { SectorChart } from '@/components/dashboard/sector-chart';
import { RecentCases } from '@/components/dashboard/recent-cases';

export default function DashboardPage() {
  return (
    <div className="flex flex-col h-full space-y-4">
        <StatsCards />
        <div className="grid gap-4 lg:grid-cols-5 flex-1 min-h-0">
          <div className="lg:col-span-1">
            <RecentCases />
          </div>
          <div className="lg:col-span-3">
             <MapPlaceholder />
          </div>
          <div className="lg:col-span-1 grid grid-rows-2 gap-4">
            <CaseChart />
            <SectorChart />
          </div>
        </div>
    </div>
  );
}
