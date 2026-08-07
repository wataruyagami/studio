'use client';

import React, { useState } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { Table } from '@tanstack/react-table';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  showRowsPerPage?: boolean;
}

export function DataTablePagination<TData>({
  table,
  showRowsPerPage = true,
}: DataTablePaginationProps<TData>) {
  const [jumpPage, setJumpPage] = useState<string>('');

  const pageCount = table.getPageCount();
  const currentPage = table.getState().pagination.pageIndex + 1;

  const handleJump = () => {
    const pageNum = parseInt(jumpPage, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= pageCount) {
      table.setPageIndex(pageNum - 1);
    }
  };

  return (
    <div className="flex items-center justify-between px-2 py-1 gap-2 overflow-x-auto">
      <div className="flex-1 text-xs text-muted-foreground hidden sm:block" />
      <div className="flex items-center gap-3 sm:gap-5 flex-wrap justify-end">
        {showRowsPerPage && (
          <div className="flex items-center space-x-2 whitespace-nowrap">
            <p className="text-xs sm:text-sm font-medium">Rows per page</p>
            <Select
              value={`${table.getState().pagination.pageSize}`}
              onValueChange={(value) => {
                table.setPageSize(Number(value));
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={table.getState().pagination.pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[3, 4, 5, 10, 20, 30, 50].map((pageSize) => (
                  <SelectItem key={pageSize} value={`${pageSize}`}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Informasi Halaman 1 Baris */}
        <div className="text-xs sm:text-sm font-medium whitespace-nowrap flex-shrink-0">
          Page {currentPage} of {pageCount}
        </div>

        {/* Fitur Jump to Page (Ke Halaman) */}
        <div className="flex items-center space-x-1.5 whitespace-nowrap">
          <span className="text-xs sm:text-sm text-muted-foreground font-medium">Ke Hal:</span>
          <Input
            type="number"
            min={1}
            max={pageCount}
            value={jumpPage}
            onChange={(e) => setJumpPage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleJump();
              }
            }}
            onBlur={handleJump}
            placeholder={String(currentPage)}
            className="h-8 w-16 text-xs text-center px-1 bg-background"
          />
        </div>

        {/* Tombol Navigasi Halaman */}
        <div className="flex items-center space-x-1">
          <Button
            variant="outline"
            className="hidden h-8 w-8 p-0 lg:flex"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Go to first page</span>
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            className="h-8 w-8 p-0"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Go to previous page</span>
            <ChevronLeftIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            className="h-8 w-8 p-0"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className="sr-only">Go to next page</span>
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            className="hidden h-8 w-8 p-0 lg:flex"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <span className="sr-only">Go to last page</span>
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
