
'use client';

import { Table } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusCircle, FileDown, ListFilter, ArrowUpDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from '@/components/ui/dropdown-menu';

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  filterColumnId: string;
  addHref?: string;
  addLabel?: string;
}

export function DataTableToolbar<TData>({
  table,
  filterColumnId,
  addHref,
  addLabel
}: DataTableToolbarProps<TData>) {
  const router = useRouter();

  const objectTypes = Array.from(table.getColumn('subType')?.getFacetedUniqueValues()?.keys() ?? []).sort();
  const locations = Array.from(table.getColumn('location')?.getFacetedUniqueValues()?.keys() ?? []).sort();

  return (
    <div className="flex items-center justify-between">
      <div className="flex flex-1 items-center space-x-2">
        <Input
          placeholder="Cari data..."
          value={(table.getColumn(filterColumnId)?.getFilterValue() as string) ?? ''}
          onChange={(event) =>
            table.getColumn(filterColumnId)?.setFilterValue(event.target.value)
          }
          className="h-8 w-[150px] lg:w-[200px] bg-card"
        />
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                    <ListFilter className="mr-2 h-4 w-4" />
                    Filter
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                <DropdownMenuLabel>Filter by Object Type</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {objectTypes.map((type) => (
                <DropdownMenuCheckboxItem
                    key={type}
                    className="capitalize"
                    checked={table.getColumn('subType')?.getFilterValue() === type}
                    onCheckedChange={(value) => {
                        const currentFilter = table.getColumn('subType')?.getFilterValue();
                        if (currentFilter === type && !value) {
                            table.getColumn('subType')?.setFilterValue(undefined);
                        } else {
                            table.getColumn('subType')?.setFilterValue(value ? type : undefined);
                        }
                    }}
                >
                    {type}
                </DropdownMenuCheckboxItem>
                ))}
                 <DropdownMenuSeparator />
                 <DropdownMenuLabel>Filter by Kecamatan</DropdownMenuLabel>
                <DropdownMenuSeparator />
                 {locations.map((loc) => (
                <DropdownMenuCheckboxItem
                    key={loc}
                    className="capitalize"
                    checked={table.getColumn('location')?.getFilterValue() === loc}
                    onCheckedChange={(value) => {
                         const currentFilter = table.getColumn('location')?.getFilterValue();
                        if (currentFilter === loc && !value) {
                            table.getColumn('location')?.setFilterValue(undefined);
                        } else {
                            table.getColumn('location')?.setFilterValue(value ? loc : undefined);
                        }
                    }}
                >
                    {loc}
                </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowUpDown className="h-4 w-4" />
            <span className="sr-only">Sort</span>
        </Button>
      </div>
      <div className="flex items-center space-x-2">
        <Button variant="outline" size="sm" className="h-8">
          <FileDown className="mr-2 h-4 w-4" />
          Export PDF
        </Button>
        {addHref && addLabel && (
          <Button size="sm" className="h-8" onClick={() => router.push(addHref)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            {addLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
