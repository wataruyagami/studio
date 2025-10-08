"use client"

import * as React from "react"

import { Calendar } from "@/components/ui/calendar"

export default function Calendar13() {
  const [date, setDate] = React.useState<Date | undefined>()

  return (
    <div className="flex flex-col gap-4">
      <Calendar
        mode="single"
        defaultMonth={date}
        selected={date}
        onSelect={setDate}
        captionLayout="dropdown"
        className="rounded-lg border shadow-sm"
      />
    </div>
  )
}
