"use client"

import { useEffect, useState, useCallback } from "react"
import type { EventClickArg } from "@fullcalendar/core"
import { getCalendarEvents } from "@/shared/services/alumni"
import DisplayEvent from "./DisplayEvent"
import toast from 'react-hot-toast'
import Toast from "@/components/ui/Toast"
import CalendarBase, { CalendarBaseEvent } from "@/components/ui/CalendarBase"

type CalendarEvent = CalendarBaseEvent & { originalEvent?: any }

interface SelectedEvent {
  id: number
  event_title: string
  from_date: string
  to_date: string
  note?: string
  event_notification_message?: string
  photo_url?: string
}

interface EventsCalendarProps {
  refreshTrigger?: number // This will be used to trigger calendar refresh
}

// Helper function to format dates for calendar
function formatDate(date: string | null | undefined | any): string {
  if (!date) return "";
  
  if (typeof date === "object" && date.year && date.month && date.day) {
    const year = date.year;
    const month = String(date.month).padStart(2, "0");
    const day = String(date.day).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  
  if (typeof date === "string") {
    return date;
  }
  
  return "";
}

// Transform API events to calendar format
function transformApiEventsToCalendar(apiEvents: any[]): CalendarEvent[] {
  
  return apiEvents.map((event: any) => {
    const start = formatDate(event.from_date || event.start_date);
    let end = formatDate(event.to_date || event.end_date);

    if (end) {
      const endDate = new Date(end);
      endDate.setDate(endDate.getDate() + 1);
      end = endDate.toISOString().split("T")[0]; // keep YYYY-MM-DD format
    }

    return {
      id: event.id?.toString() || Math.random().toString(),
      title: event.event_title || "Untitled Event",
      start,
      end,
      backgroundColor: "#4E99AD",
      borderColor: "#013EBB",
      classNames: ["event-bar"],
      // Store original event data for display modal
      originalEvent: event,
    };
  });
}


export default function EventsCalendar({ refreshTrigger }: EventsCalendarProps) {
  const [selectedEvent, setSelectedEvent] = useState<SelectedEvent | null>(null)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(false)

  // Fetch events from API
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getCalendarEvents();
      if (Array.isArray(response)) {
        const calendarEvents = transformApiEventsToCalendar(response);
        console.log("this is calendar events : ", calendarEvents)
        setEvents(calendarEvents);
      } else {
        setEvents([]);
      }
    } catch (error: any) {
      console.error("Failed to fetch calendar events:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to fetch events"
          subText={error?.message || "Please try again"}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load events on component mount and when refreshTrigger changes
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents, refreshTrigger]);

  // Responsive behavior is handled inside CalendarBase

  const handleEventClick = (clickInfo: EventClickArg) => {
    // Close any open popovers immediately
    const popover = document.querySelector('.fc-popover');
    if (popover) {
      popover.remove();
    }
    
    // Get the original event data from the calendar event
    const originalEvent = (clickInfo.event as any).extendedProps?.originalEvent;
    
    if (originalEvent) {
      setSelectedEvent({
        id: originalEvent.id,
        event_title: originalEvent.event_title || clickInfo.event.title,
        from_date: originalEvent.from_date,
        to_date: originalEvent.to_date,
        note: originalEvent.note,
        event_notification_message: originalEvent.event_notification_message,
        photo_url: originalEvent.photo_url
      });
    } else {
      // Fallback if original event data is not available
      setSelectedEvent({
        id: parseInt(clickInfo.event.id) || 0,
        event_title: clickInfo.event.title,
        from_date: clickInfo.event.start?.toISOString().split('T')[0] || "",
        to_date: clickInfo.event.end?.toISOString().split('T')[0] || clickInfo.event.start?.toISOString().split('T')[0] || "",
        note: "",
        event_notification_message: "",
        photo_url: ""
      });
    }
  }

  const handleDateClick = (dateClickInfo: { dateStr: string }) => {
    console.log("Date clicked:", dateClickInfo.dateStr)
  }

  return (
    <div className="h-full flex flex-col w-full">
      <CalendarBase
        events={events}
        onEventClick={handleEventClick}
        onDateClick={handleDateClick}
      />

      {/* Display Event Modal */}
      <DisplayEvent
        isOpen={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        eventData={selectedEvent}
      />
    </div>
  )
}
