
"use client"

import * as React from "react"
import { Calendar } from "@/components/ui/calendar"
import { id } from 'date-fns/locale';

type Calendar13Props = {
  date?: Date;
  onDateChange: (date: Date | undefined) => void;
};

export default function Calendar13({ date, onDateChange }: Calendar13Props) {
  return (
    <Calendar
      mode="single"
      selected={date}
      onSelect={onDateChange}
      captionLayout="dropdown-nav"
      fromYear={1990}
      toYear={new Date().getFullYear()}
      className="rounded-lg border shadow-sm"
      locale={id}
    />
  )
}
