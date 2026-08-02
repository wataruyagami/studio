
'use client';

import React from 'react';
import { Table } from '@tanstack/react-table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusCircle, ListFilter, RefreshCw, Download, FileText } from 'lucide-react';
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

  return (
    <div className="flex items-center justify-between">
      <div className="flex flex-1 items-center space-x-2">
        {filterColumnId && (
          <Input
            placeholder="Cari data..."
            value={(table.getColumn(filterColumnId)?.getFilterValue() as string) ?? ''}
            onChange={(event) =>
              table.getColumn(filterColumnId)?.setFilterValue(event.target.value)
            }
            className="h-8 w-[150px] lg:w-[200px] bg-card"
          />
        )}
        {hasFilterableColumns && (
          <DropdownMenu>
              <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8">
                      <ListFilter className="mr-2 h-4 w-4" />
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
                                className="capitalize"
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
            <Button variant="outline" size="sm" className="h-8" onClick={onRefresh}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
            </Button>
        )}
      </div>
      <div className="flex items-center space-x-2">
        {(onExport || onExportPdf) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8">
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onExport && (
                <DropdownMenuItem onClick={onExport} className="cursor-pointer">
                  <Download className="mr-2 h-4 w-4 text-emerald-600" />
                  Export Excel (.xlsx)
                </DropdownMenuItem>
              )}
              {onExportPdf && (
                <DropdownMenuItem onClick={onExportPdf} className="cursor-pointer">
                  <FileText className="mr-2 h-4 w-4 text-red-600" />
                  Export PDF Report (.pdf)
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {(addHref || onAddButtonClick) && addLabel && (
          <Button size="sm" className="h-8" onClick={handleAddClick}>
            <PlusCircle className="mr-2 h-4 w-4" />
            {addLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
