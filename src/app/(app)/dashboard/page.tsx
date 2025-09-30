import { StatsCards } from '@/components/dashboard/stats-cards';
import { MapPlaceholder } from '@/components/dashboard/map-placeholder';
import { CaseChart } from '@/components/dashboard/case-chart';
import { SectorChart } from '@/components/dashboard/sector-chart';
import { RecentCases } from '@/components/dashboard/recent-cases';

export default function DashboardPage() {
  return (
    <div className="flex-1 space-y-4">
      <StatsCards />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="col-span-1">
          <RecentCases />
        </div>
        <div className="col-span-1 grid grid-rows-1 gap-4">
           <MapPlaceholder />
        </div>
        <div className="col-span-1 grid grid-rows-1 gap-4 auto-rows-min">
          <CaseChart />
          <SectorChart />
        </div>
      </div>
    </div>
  );
}
