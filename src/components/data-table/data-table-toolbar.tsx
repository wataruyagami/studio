'use client';

import React from 'react';
import { Table } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusCircle, ListFilter, RefreshCw, Download, FileText, Send, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from '@/components/ui/dropdown-menu';

interface FilterColumn {
    columnId: string;
    title: string;
}
interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  filterColumnId?: string;
  addHref?: string;
  onAddButtonClick?: () => void;
  addLabel?: string;
  filterColumns?: FilterColumn[];
  showExport?: boolean;
  onExport?: () => void;
  onExportPdf?: () => void;
  onRefresh?: () => void;
}

export function DataTableToolbar<TData>({
  table,
  filterColumnId,
  addHref,
  onAddButtonClick,
  addLabel,
  filterColumns = [],
  showExport = true,
  onExport,
  onExportPdf,
  onRefresh,
}: DataTableToolbarProps<TData>) {
  const router = useRouter();

  const hasFilterableColumns = filterColumns.some(fc => table.getColumn(fc.columnId));

  const handleAddClick = () => {
    if (onAddButtonClick) {
      onAddButtonClick();
    } else if (addHref) {
      router.push(addHref);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Data Center Sentinel Satreskrim Kukar',
          text: 'Laporan Ringkasan Data Center Satreskrim Polres Kutai Kartanegara',
          url: window.location.href,
        });
      } catch (err) {
        console.log('Share dismissed', err);
      }
    }
  };

  const canShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
      <div className="flex flex-1 items-center space-x-2 w-full sm:w-auto">
        {filterColumnId && (
          <Input
            placeholder="Cari data..."
            value={(table.getColumn(filterColumnId)?.getFilterValue() as string) ?? ''}
            onChange={(event) =>
              table.getColumn(filterColumnId)?.setFilterValue(event.target.value)
            }
            className="h-8 w-full sm:w-[160px] lg:w-[220px] bg-card text-xs sm:text-sm"
          />
        )}
        {hasFilterableColumns && (
          <DropdownMenu>
              <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 text-xs sm:text-sm">
                      <ListFilter className="mr-1.5 h-3.5 w-3.5" />
                      Filter
                  </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                  {filterColumns.map((filterColumn, index) => {
                      const column = table.getColumn(filterColumn.columnId);
                      if (!column) return null;

                      const facetedValues = Array.from(column.getFacetedUniqueValues()?.keys() ?? []).sort();
                      if (facetedValues.length === 0) return null;

                      return (
                        <React.Fragment key={filterColumn.columnId}>
                            {index > 0 && <DropdownMenuSeparator />}
                            <DropdownMenuLabel>{filterColumn.title}</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {facetedValues.map((value) => (
                            <DropdownMenuCheckboxItem
                                key={value}
                                className="capitalize text-xs"
                                checked={column.getFilterValue() === value}
                                onCheckedChange={(isChecked) => {
                                    const currentFilter = column.getFilterValue();
                                    if (currentFilter === value && !isChecked) {
                                        column.setFilterValue(undefined);
                                    } else {
                                        column.setFilterValue(isChecked ? value : undefined);
                                    }
                                }}
                            >
                                {value}
                            </DropdownMenuCheckboxItem>
                            ))}
                        </React.Fragment>
                      )
                  })}
              </DropdownMenuContent>
          </DropdownMenu>
        )}
        {onRefresh && (
            <Button variant="outline" size="sm" className="h-8 text-xs sm:text-sm" onClick={onRefresh}>
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Refresh
            </Button>
        )}
      </div>
      <div className="flex items-center justify-end space-x-2 w-full sm:w-auto">
        {showExport && (onExport || onExportPdf || canShare) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="h-8 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold shadow-sm text-xs sm:text-sm whitespace-nowrap">
                <Send className="mr-1.5 h-3.5 w-3.5" />
                Kirim Data
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="text-xs">Pilihan Kirim / Export</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {onExport && (
                <DropdownMenuItem onClick={onExport} className="cursor-pointer text-xs">
                  <Download className="mr-2 h-4 w-4 text-emerald-600" />
                  Export Excel (.xlsx)
                </DropdownMenuItem>
              )}
              {onExportPdf && (
                <DropdownMenuItem onClick={onExportPdf} className="cursor-pointer text-xs">
                  <FileText className="mr-2 h-4 w-4 text-red-600" />
                  Export PDF Report (.pdf)
                </DropdownMenuItem>
              )}
              {canShare && (
                <DropdownMenuItem onClick={handleShare} className="cursor-pointer text-xs">
                  <Share2 className="mr-2 h-4 w-4 text-blue-500" />
                  Bagikan Laporan (Share)
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {(addHref || onAddButtonClick) && addLabel && (
          <Button size="sm" className="h-8 text-xs sm:text-sm whitespace-nowrap" onClick={handleAddClick}>
            <PlusCircle className="mr-1.5 h-3.5 w-3.5" />
            {addLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
