'use client';

import * as React from 'react';
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  Row,
} from '@tanstack/react-table';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { DataTablePagination } from './data-table-pagination';
import { DataTableToolbar } from './data-table-toolbar';
import { cn } from '@/lib/utils';
import { Skeleton } from '../ui/skeleton';

interface FilterColumn {
    columnId: string;
    title: string;
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isLoading?: boolean;
  toolbarProps?: {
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
  showPagination?: boolean;
  showRowsPerPage?: boolean;
  pageSize?: number;
  onRowClick?: (row: Row<TData>) => void;
  selectedRowId?: string;
  onRowHover?: (row: Row<TData> | null) => void;
  attentionRowIds?: Set<string>;
  onExport?: () => void;
  onExportPdf?: () => void;
}

const EMPTY_ATTENTION_IDS = new Set<string>();

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading,
  toolbarProps,
  showPagination = true,
  showRowsPerPage = true,
  pageSize = 10,
  onRowClick,
  selectedRowId,
  onRowHover,
  attentionRowIds = EMPTY_ATTENTION_IDS,
  onExport,
  onExportPdf,
}: DataTableProps<TData, TValue>) {
  const [rowSelection, setRowSelection] = React.useState({});
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] =
    React.useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = React.useState<SortingState>([]);

  const hasFacetedFilters = Boolean(toolbarProps?.filterColumns?.length);

  const table = useReactTable<TData>({
    data,
    columns,
    initialState: {
      pagination: {
        pageSize: pageSize,
      },
    },
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: hasFacetedFilters ? getFacetedRowModel() : undefined,
    getFacetedUniqueValues: hasFacetedFilters ? getFacetedUniqueValues() : undefined,
  });

  const selectedRowRef = React.useRef<HTMLTableRowElement | null>(null);

  // Auto-switch table page when selectedRowId changes (e.g. clicked from map overlay)
  React.useEffect(() => {
    if (!selectedRowId) return;

    const sortedRows = table.getPrePaginationRowModel().rows;
    if (!sortedRows || sortedRows.length === 0) return;

    const rowIndex = sortedRows.findIndex(
      (row) => String((row.original as any)?.id) === String(selectedRowId)
    );

    if (rowIndex !== -1) {
      const targetPageIndex = Math.floor(rowIndex / pageSize);
      if (table.getState().pagination.pageIndex !== targetPageIndex) {
        table.setPageIndex(targetPageIndex);
      }
    }
  }, [selectedRowId, pageSize, table]);

  // Smoothly scroll selected row into view when rendered
  React.useEffect(() => {
    if (selectedRowId && selectedRowRef.current) {
      selectedRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [selectedRowId, table.getState().pagination.pageIndex]);

  const hasToolbarContent = Boolean(
    toolbarProps && (
      toolbarProps.filterColumnId ||
      toolbarProps.addHref ||
      toolbarProps.onAddButtonClick ||
      (toolbarProps.filterColumns && toolbarProps.filterColumns.length > 0) ||
      (toolbarProps.showExport !== false && (onExport || onExportPdf))
    )
  );

  return (
    <div className="gap-2 h-full flex flex-col overflow-hidden">
      {hasToolbarContent && (
        <DataTableToolbar table={table} onExport={onExport} onExportPdf={onExportPdf} {...toolbarProps} />
      )}
      <div className="rounded-md border bg-card flex-1 overflow-hidden" onMouseLeave={() => onRowHover && onRowHover(null)}>
        <Table className="min-w-max w-full border-collapse" containerClassName="h-full w-full overflow-auto relative">
          <TableHeader className="sticky top-0 z-30 bg-orange-500/20 backdrop-blur-md shadow-sm border-b border-orange-500/30">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent border-b border-orange-500/30">
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} className="text-xs sm:text-sm px-1 py-1 sm:px-1.5 sm:py-1.5 whitespace-nowrap text-center sticky top-0 z-30 bg-orange-500/20 backdrop-blur-md border-b border-orange-500/30 font-bold text-slate-900 dark:text-slate-100">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                        {columns.map((column, j) => (
                            <TableCell key={`skeleton-cell-${i}-${j}`} className="px-1 py-0.5 sm:px-1.5 sm:py-1">
                                <Skeleton className="h-6 w-full" />
                            </TableCell>
                        ))}
                    </TableRow>
                ))
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => {
                  const isSelectedRow = selectedRowId === (row.original as { id?: string }).id;
                  return (
                    <TableRow
                      key={row.id}
                      ref={isSelectedRow ? selectedRowRef : undefined}
                      data-state={row.getIsSelected() && 'selected'}
                      onClick={() => onRowClick && onRowClick(row)}
                      onMouseEnter={() => onRowHover && onRowHover(row)}
                      className={cn(
                        onRowClick ? 'cursor-pointer' : '',
                        isSelectedRow ? 'bg-accent text-accent-foreground font-semibold' : '',
                        attentionRowIds.has((row.original as { id?: string }).id || '') ? 'bg-destructive/20 hover:bg-destructive/30' : ''
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="text-[11px] sm:text-[12px] px-1 py-0.5 sm:px-1.5 sm:py-1 text-left">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center"
                  >
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
      </div>
      {showPagination && <DataTablePagination table={table} showRowsPerPage={showRowsPerPage} />}
    </div>
  );
}
