'use client';

import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
import { Column } from '@tanstack/react-table';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface DataTableColumnHeaderProps<TData, TValue>
  extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>;
  title: string;
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn('text-center w-full', className)}>{title}</div>;
  }

  return (
    <div className={cn('flex items-center justify-center text-center space-x-1 w-full mx-auto', className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 data-[state=open]:bg-orange-500/30 px-1 text-xs text-center mx-auto flex items-center justify-center font-bold text-slate-900 dark:text-slate-100 hover:bg-orange-500/30 hover:text-slate-950 dark:hover:text-white"
          >
            <span className="font-bold text-slate-900 dark:text-slate-100">{title}</span>
            {column.getIsSorted() === 'desc' ? (
              <ArrowDownIcon className="ml-1.5 h-3.5 w-3.5 text-slate-900 dark:text-slate-100" />
            ) : column.getIsSorted() === 'asc' ? (
              <ArrowUpIcon className="ml-1.5 h-3.5 w-3.5 text-slate-900 dark:text-slate-100" />
            ) : (
              <ChevronsUpDownIcon className="ml-1.5 h-3.5 w-3.5 text-slate-900/60 dark:text-slate-100/60" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          <DropdownMenuItem onClick={() => column.toggleSorting(false)}>
            <ArrowUpIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
            Asc
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => column.toggleSorting(true)}>
            <ArrowDownIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground/70" />
            Desc
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
