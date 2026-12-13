"use client";

import React, { useState, useRef, useEffect } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { MdChevronLeft, MdChevronRight, MdToday } from "react-icons/md";

type ViewType = "dayGridMonth" | "timeGridWeek" | "timeGridDay";

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string | null;
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  display?: string;
  allDay?: boolean;
  extendedProps: {
    description: string;
    event_type: string;
    from_datetime: any;
    to_datetime: any;
    isTodo?: boolean;
  };
}

interface TodoEvent {
  id: number;
  title: string;
  task_date: any;
  is_completed: boolean;
}

interface CalendarProps {
  events: CalendarEvent[];
  todos: TodoEvent[];
  onDateClick: (date: Date) => void;
  onEventClick: (event: CalendarEvent) => void;
}

export default function Calendar({ events, todos, onDateClick, onEventClick }: CalendarProps) {
  const [currentView, setCurrentView] = useState<ViewType>("dayGridMonth");
  const [calendarApi, setCalendarApi] = useState<any>(null);
  const [calendarTitle, setCalendarTitle] = useState<string>("");
  const [tooltip, setTooltip] = useState<{ visible: boolean; content: string; x: number; y: number }>({
    visible: false,
    content: "",
    x: 0,
    y: 0
  });
  const [isTodayView, setIsTodayView] = useState(true);

  // Convert todo to calendar event format - show them at different time slots
  const convertTodoToEvent = (todo: TodoEvent, index: number): CalendarEvent => {
    const { year, month, day } = todo.task_date;
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    // 👇 Stagger todos through the day — e.g. 9 AM, 10 AM, 11 AM, etc.
    const startHour = 9 + (index % 8); // between 9 AM and 4 PM
    const startDate = `${dateStr}T${String(startHour).padStart(2, "0")}:00:00`;
    const endDate = `${dateStr}T${String(startHour + 1).padStart(2, "0")}:00:00`;

    return {
      id: `todo-${todo.id}`,
      title: todo.title,
      start: startDate,
      end: endDate,
      backgroundColor: "#000000",
      borderColor: "#000000",
      textColor: "#ffffff",
      extendedProps: {
        description: "",
        event_type: "todo",
        from_datetime: startDate,
        to_datetime: endDate,
        isTodo: true
      }
    };
  };

  // Combine regular events and todo events
  const allEvents = [...events, ...todos.map((todo, i) => convertTodoToEvent(todo, i))];

  const handleDateClick = (arg: any) => {
    onDateClick(arg.date);
  };

  const handleEventClick = (arg: any) => {
    const eventData = allEvents.find((e) => e.id === arg.event.id);
    if (eventData) {
      onEventClick(eventData);
    }
  };

  const handleEventMouseEnter = (arg: any) => {
    const eventData = allEvents.find((e) => e.id === arg.event.id);
    if (eventData) {
      let tooltipContent = eventData.title;
      if (!eventData.extendedProps?.isTodo && eventData.extendedProps.description) {
        tooltipContent = `${eventData.title}\n\nDescription: ${eventData.extendedProps.description}`;
      }

      setTooltip({
        visible: true,
        content: tooltipContent,
        x: arg.jsEvent.clientX,
        y: arg.jsEvent.clientY
      });
    }
  };

  const handleEventMouseLeave = () => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  };

  const checkIfTodayInView = (api: any) => {
    const today = new Date();
    const viewStart = api.view.currentStart;
    const viewEnd = api.view.currentEnd;
    setIsTodayView(today >= viewStart && today <= viewEnd);
  };

  const navigateCalendar = (direction: "prev" | "next" | "today") => {
    if (!calendarApi) return;
    switch (direction) {
      case "prev":
        calendarApi.prev();
        break;
      case "next":
        calendarApi.next();
        break;
      case "today":
        calendarApi.today();
        break;
    }

    checkIfTodayInView(calendarApi);
  };

  const changeView = (view: ViewType) => {
    setCurrentView(view);
    calendarApi?.changeView(view);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <button onClick={() => navigateCalendar("prev")} className="p-2 hover:bg-gray-100 rounded">
            <MdChevronLeft size={24} />
          </button>
          <button onClick={() => navigateCalendar("next")} className="p-2 hover:bg-gray-100 rounded">
            <MdChevronRight size={24} />
          </button>
          <button
            onClick={() => navigateCalendar("today")}
            className={`px-4 py-2 bg-[#1e40b0] text-white rounded flex items-center gap-1 
              hover:bg-[#062796] transition-opacity duration-200 ${isTodayView ? "opacity-100" : "opacity-70"}`}
          >
            <MdToday size={20} />
            <span>Today</span>
          </button>
          <span className="ml-4 text-lg font-semibold">{calendarTitle || "Loading..."}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => changeView("dayGridMonth")}
            className={`px-4 py-2 rounded ${
              currentView === "dayGridMonth" ? "bg-[#1e40b0] text-white" : "bg-gray-100 hover:bg-gray-200"
            }`}
          >
            Month
          </button>
          <button
            onClick={() => changeView("timeGridWeek")}
            className={`px-4 py-2 rounded ${
              currentView === "timeGridWeek" ? "bg-[#1e40b0] text-white" : "bg-gray-100 hover:bg-gray-200"
            }`}
          >
            Week
          </button>
          <button
            onClick={() => changeView("timeGridDay")}
            className={`px-4 py-2 rounded ${
              currentView === "timeGridDay" ? "bg-[#1e40b0] text-white" : "bg-gray-100 hover:bg-gray-200"
            }`}
          >
            Day
          </button>
        </div>
      </div>

      <div className="calendar-container">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView={currentView}
          headerToolbar={false}
          slotEventOverlap={false}
          dayMaxEvents={2}          
          moreLinkClick="popover"   
          events={allEvents.map((event) => {
            const baseEvent: any = {
              id: event.id,
              title: event.title,
              start: event.start,
              end: event.end || undefined,
              extendedProps: event.extendedProps
            };

            // Style todos differently (black background)
            if (event.extendedProps?.isTodo) {
              baseEvent.backgroundColor = "#000000";
              baseEvent.borderColor = "#000000";
              baseEvent.textColor = "#ffffff";
              baseEvent.className = "todo-event";
            } else {
              // Regular events get their assigned color
              baseEvent.backgroundColor = event.backgroundColor || event.color || "#1976d2";
              baseEvent.borderColor = event.borderColor || event.color || "#1976d2";
              baseEvent.textColor = event.textColor || "#ffffff";
              baseEvent.className = "regular-event";
            }

            return baseEvent;
          })}
          eventContent={(arg) => {
            const event = arg.event;
            const isTodo = event.extendedProps?.isTodo;

            return {
              html: `
                <div class="event-content ${isTodo ? "todo-event-content" : "regular-event-content"}">
                  <div class="event-time">12:00</div>
                  <div class="event-title">${event.title}</div>
                </div>
              `
            };
          }}
          eventMouseEnter={handleEventMouseEnter}
          eventMouseLeave={handleEventMouseLeave}
          dateClick={handleDateClick}
          eventClick={handleEventClick}
          height="auto"
          ref={(ref) => {
            if (ref && !calendarApi) {
              const api = ref.getApi();
              setCalendarApi(api);
              setCalendarTitle(api.view.title);
              checkIfTodayInView(api);
              api.on("datesSet", () => {
                setCalendarTitle(api.view.title);
              });
            }
          }}
          eventTimeFormat={{ hour: "numeric", minute: "2-digit", meridiem: "short" }}
        />
      </div>

      {/* Custom CSS for events and calendar */}
      <style jsx global>{`
        /* Main calendar container */
        .calendar-container {
          overflow: hidden;
          border-radius: 8px;
        }

        /* FullCalendar background fixes */
        .fc {
          background-color: white !important;
        }

        .fc-view {
          background-color: white !important;
        }

        .fc-scroller {
          background-color: white !important;
        }

        .fc-scrollgrid {
          background-color: white !important;
        }

        /* Remove blue background during scrolling */
        .fc-scroller-liquid-absolute {
          background: white !important;
        }

        .fc-daygrid-body,
        .fc-timegrid-body {
          background: white !important;
        }

        /* Event styling */
        .fc-event {
          border: none;
          border-radius: 6px;
          padding: 2px 4px;
          margin: 1px 0;
        }

        /* Todo events - black background */
        .todo-event {
          background-color: #000000 !important;
          border-color: #000000 !important;
          color: #ffffff !important;
        }

        /* Regular events - blue background */
        .regular-event {
          background-color: #1976d2;
          border-color: #1976d2;
          color: #ffffff;
        }

        .event-content {
          display: flex;
          flex-direction: column;
          line-height: 1.2;
        }

        .event-title {
          font-size: 0.8rem;
          font-weight: 500;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .event-time {
          font-size: 0.7rem;
          opacity: 0.9;
          margin-top: 1px;
        }

        /* Remove all spacing between todo events */
        .fc-timegrid-event.todo-event {
          margin: 0 !important;
          left: 0 !important;
          right: 0 !important;
          width: 100% !important;
          border-radius: 0 !important;
        }

        /* Make sure regular events appear above todo events */
        .fc-timegrid-event.regular-event {
          z-index: 30 !important;
        }

        /* No left/right margin for todo events in all views */
        .fc-daygrid-event.todo-event {
          margin-left: 0 !important;
          margin-right: 0 !important;
          border-radius: 0 !important;
        }

        .fc-daygrid-dot-event.todo-event {
          margin-left: 0 !important;
          margin-right: 0 !important;
        }

        /* Custom dot colors in month view */
        .fc-daygrid-dot-event.todo-event .fc-daygrid-event-dot {
          border-color: #000000 !important;
        }

        .fc-daygrid-dot-event.regular-event .fc-daygrid-event-dot {
          border-color: #1976d2 !important;
        }

        /* Week and day view background fixes */
        .fc-timegrid-slots {
          background: white !important;
        }

        .fc-timegrid-axis {
          background: white !important;
        }

        .fc-col-header {
          background: white !important;
        }

        /* Ensure all calendar cells have white background */
        .fc-daygrid-day-frame,
        .fc-timegrid-slot-lane {
          background: white !important;
        }
      `}</style>

      {/* Custom Tooltip */}
      {tooltip.visible && (
        <div
          className="fixed z-50 bg-gray-900 text-white text-sm rounded px-3 py-2 shadow-lg pointer-events-none whitespace-pre-line"
          style={{
            left: tooltip.x + 10,
            top: tooltip.y - 10,
            maxWidth: "300px"
          }}
        >
          {tooltip.content}
        </div>
      )}
    </div>
  );
}