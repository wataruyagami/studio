import { StatsCards } from '@/components/dashboard/stats-cards';
import { MapPlaceholder } from '@/components/dashboard/map-placeholder';
import { CaseChart } from '@/components/dashboard/case-chart';
import { SectorChart } from '@/components/dashboard/sector-chart';

export default function DashboardPage() {
  return (
    <div className="flex-1 space-y-4">
      <StatsCards />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <div className="col-span-1 lg:col-span-4">
            <MapPlaceholder />
        </div>
        <div className="col-span-1 lg:col-span-3 grid grid-rows-1 gap-4">
          <CaseChart />
          <SectorChart />
        </div>
      </div>
    </div>
  );
}
