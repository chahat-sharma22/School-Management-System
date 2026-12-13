"use client"

import FullCalendar from "@fullcalendar/react"
import dayGridPlugin from "@fullcalendar/daygrid"
import interactionPlugin from "@fullcalendar/interaction"
import { useEffect, useRef } from "react"
import type { EventClickArg } from "@fullcalendar/core"

export interface CalendarBaseEvent {
  id: string
  title: string
  start: string
  end?: string
  backgroundColor?: string
  borderColor?: string
  classNames?: string[]
  // Additional props are passed through to FullCalendar via extendedProps
  [key: string]: any
}

interface CalendarBaseProps {
  events: CalendarBaseEvent[]
  onEventClick?: (arg: EventClickArg) => void
  onDateClick?: (info: { dateStr: string }) => void
  onDatesSet?: (arg: any) => void
  heightPx?: number
}

export default function CalendarBase({ events, onEventClick, onDateClick, onDatesSet, heightPx = 650 }: CalendarBaseProps) {
  const calendarRef = useRef<FullCalendar>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Enhanced resize handling for responsive calendar
  useEffect(() => {
    const calendarApi = calendarRef.current?.getApi()
    if (!calendarApi) return

    let resizeTimeout: NodeJS.Timeout

    const updateCalendarSize = () => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(() => {
        requestAnimationFrame(() => {
          calendarApi.updateSize()
        })
      }, 100)
    }

    const resizeObserver = new ResizeObserver(() => {
      updateCalendarSize()
    })

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current)
      let parent = containerRef.current.parentElement
      while (parent && parent !== document.body) {
        resizeObserver.observe(parent)
        parent = parent.parentElement
      }
    }

    const handleWindowResize = () => {
      updateCalendarSize()
    }

    window.addEventListener("resize", handleWindowResize)

    setTimeout(() => {
      updateCalendarSize()
    }, 100)

    return () => {
      clearTimeout(resizeTimeout)
      resizeObserver.disconnect()
      window.removeEventListener("resize", handleWindowResize)
    }
  }, [])

  return (
    <div className="h-full flex flex-col w-full">
      <style jsx global>{`
        .fc-button-primary { background-color: #4E99AD !important; border-color: #4E99AD !important; }
        .fc-button-primary:hover { background-color:#4E99AD !important; border-color: #3d7a8a !important; }
        .fc-button-primary:focus { box-shadow: 0 0 0 0.2rem rgba(78,153,173,.25) !important; }
        .fc-button-primary:not(:disabled):active { background-color: #3d7a8a !important; border-color: #3d7a8a !important; }
        .fc-today-button { background-color: #4E99AD !important; border-color: #4E99AD !important; }
        .fc-today-button:hover { background-color: #3d7a8a !important; border-color: #3d7a8a !important; }
        .fc-button { font-weight: 500 !important; }
        .fc-toolbar-title { color: #4E99AD !important; font-weight: 600 !important; font-size: 1.1rem !important; text-transform: uppercase !important; }
        .fc, .fc-view-harness, .fc-scroller, .fc-daygrid, .fc-daygrid-body { width: 100% !important; }
        .fc-event { border-radius: 4px !important; border: none !important; margin: 2px 0 !important; }
        .fc-daygrid-day { padding: 4px !important; }
        .fc-daygrid-day-frame { padding: 4px !important; }
        .fc-daygrid-day-top { padding-bottom: 4px !important; }
        .fc-view-harness, .fc-daygrid-body { min-height: 400px !important; }
        .fc-popover { z-index: 1000 !important; }
        /* Hide internal scroller to remove mid-grid scrollbar */
        .fc-scroller { overflow: hidden !important; -ms-overflow-style: none; scrollbar-width: none; }
        .fc-scroller::-webkit-scrollbar { display: none; }
        .fc-daygrid-day-number { padding: 4px 8px !important; }
        .fc-toolbar { margin-bottom: 1rem !important; padding: 0 0.5rem !important; }
        .fc-toolbar-chunk { display: flex; align-items: center; gap: 0.5rem; }
        .fc-header-toolbar { padding-bottom: 1rem !important; }
      `}</style>

      <div ref={containerRef} className="flex-1 p-4 sm:p-6 lg:p-8 w-full overflow-hidden" style={{ minHeight: heightPx }}>
        <div className="w-full h-full" style={{ minHeight: heightPx }}>
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{ left: "prev,next", center: "title", right: "" }}
            titleFormat={{ year: "numeric", month: "long" }}
            events={events}
            eventClick={onEventClick}
            dateClick={onDateClick}
            datesSet={onDatesSet}
            height={heightPx}
            aspectRatio={1.35}
            dayMaxEvents={2}
            moreLinkClick="popover"
            eventDisplay="block"
            eventTextColor="white"
            dayHeaderFormat={{ weekday: "short" }}
            dayHeaderClassNames="text-gray-600 font-medium"
            dayCellClassNames="hover:bg-gray-50"
            eventClassNames="cursor-pointer hover:opacity-80"
            buttonText={{ today: "Today", prev: "‹", next: "›" }}
            buttonIcons={{ prev: "chevron-left", next: "chevron-right" }}
          />
        </div>
      </div>
    </div>
  )
}


