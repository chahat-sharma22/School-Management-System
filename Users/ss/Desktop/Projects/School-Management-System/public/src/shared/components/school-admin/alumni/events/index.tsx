"use client"

import { useState } from "react"
// importing components
import EventsCalendar from "./EventsCalendar"
import EventsList from "./EventsList"

export default function Events () {
    // State to trigger calendar refresh when events are modified
    const [calendarRefreshTrigger, setCalendarRefreshTrigger] = useState(0)

    // Function to trigger calendar refresh
    const triggerCalendarRefresh = () => {
        setCalendarRefreshTrigger(prev => prev + 1)
    }

    return (
        <div className="flex flex-col lg:flex-row gap-4 h-full">
            {/* Calendar - 50% width on large screens, full width on smaller screens */}
            <div className="w-full lg:w-[50%] lg:h-[650px] min-h-[400px]">
                <div className="bg-white rounded-lg shadow-sm h-full">
                    <EventsCalendar refreshTrigger={calendarRefreshTrigger} />
                </div>
            </div>

            {/* Events List - 50% width on large screens, full width on smaller screens */}
            <div className="w-full lg:w-[50%]">
                <div className="bg-white rounded-lg shadow-sm h-auto">
                    <EventsList onEventChange={triggerCalendarRefresh} />
                </div>
            </div>
        </div>
    )
}