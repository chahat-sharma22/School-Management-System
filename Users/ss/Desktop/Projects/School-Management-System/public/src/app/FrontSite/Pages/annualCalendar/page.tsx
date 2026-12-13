"use client";
import React, { useState, useEffect } from "react";
import { List, Grid3x3, Loader2, AlertCircle } from "lucide-react";
import { fetchAnnualCalendars, type AnnualCalendarEntry } from "@/lib/api/annual-calendar/annual-calendar";

export default function AnnualCalendar() {
  const [viewMode, setViewMode] = useState<"list" | "table">("list");
  const [events, setEvents] = useState<AnnualCalendarEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        setLoading(true);
        const data = await fetchAnnualCalendars();
        setEvents(data);
        setError(null);
      } catch (err: any) {
        setError(err.message || "Failed to load calendar events.");
        console.error("API Error:", err);
      } finally {
        setLoading(false);
      }
    };
    loadEvents();
  }, []);

  const formatTrytonDate = (dateObj: any): string => {
    if (!dateObj || dateObj.__class__ !== "date") return "Invalid";
    const { year, month, day } = dateObj;
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" });
  };

  const formatDateRange = (from: any, to: any): string => {
    return `${formatTrytonDate(from)} – ${formatTrytonDate(to)}`;
  };

  const grouped = events.reduce((acc: Record<string, AnnualCalendarEntry[]>, ev) => {
    const type = ev.type_name || "Unknown";
    if (!acc[type]) acc[type] = [];
    acc[type].push(ev);
    return acc;
  }, {});

  const typeOrder = Object.keys(grouped).sort();

  const typeColors: Record<string, { header: string; badge: string }> = {
    Holiday: { header: "bg-red-50 text-red-700", badge: "bg-red-100 text-red-700" },
    Vacation: { header: "bg-blue-50 text-blue-700", badge: "bg-blue-100 text-blue-700" },
    Activity: { header: "bg-green-50 text-green-700", badge: "bg-green-100 text-green-700" },
  };

  const getTypeStyle = (type: string) => typeColors[type] || { header: "bg-gray-100 text-gray-700", badge: "bg-gray-100 text-gray-700" };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-gray-600">
          <Loader2 className="animate-spin" size={18} />
          <span className="text-sm">Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center max-w-xs">
          <AlertCircle className="mx-auto text-red-500 mb-2" size={32} />
          <p className="text-sm font-medium text-red-600 mb-1">Error</p>
          <p className="text-xs text-gray-600 mb-3">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-xs px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="bg-gray-200 border border-dashed rounded-lg w-16 h-16 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-700">No events</p>
          <p className="text-xs text-gray-500">Check later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 p-3 md:p-5">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5 gap-3">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">Annual Calendar</h1>

          {/* Compact Toggle */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded">
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded transition-all flex items-center gap-1 text-xs font-medium
                ${viewMode === "list" ? "bg-white shadow-sm text-gray-900" : "text-gray-600 hover:text-gray-900"}`}
            >
              <List size={16} />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded transition-all flex items-center gap-1 text-xs font-medium
                ${viewMode === "table" ? "bg-white shadow-sm text-gray-900" : "text-gray-600 hover:text-gray-900"}`}
            >
              <Grid3x3 size={16} />
            </button>
          </div>
        </div>

        {/* List View */}
        {viewMode === "list" && (
          <div className="space-y-4">
            {typeOrder.map((type) => {
              const style = getTypeStyle(type);
              return (
                <div key={type}>
                  <h2 className={`px-3 py-1.5 text-sm font-bold rounded-t ${style.header}`}>
                    {type} ({grouped[type].length})
                  </h2>
                  <div className="bg-white rounded-b border border-gray-200">
                    {grouped[type].map((ev, idx) => (
                      <div
                        key={ev.id}
                        className={`p-3 text-xs ${idx < grouped[type].length - 1 ? "border-b border-gray-200" : ""}`}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-gray-700 font-medium mb-1">
                          <span className="font-semibold text-gray-900">
                            {formatDateRange(ev.from_date, ev.to_date)}
                          </span>
                          <span className="text-gray-400">•</span>
                          <span className="text-gray-500">
                            {ev.duration_days} day{ev.duration_days === 1 ? "" : "s"}
                          </span>
                          {/* {ev.front_site && (
                            <>
                              <span className="text-gray-400">•</span>
                              <span className="bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded text-xs">
                                Public
                              </span>
                            </>
                          )} */}
                        </div>
                        <p className="text-gray-700 leading-snug">{ev.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table View */}
        {viewMode === "table" && (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden text-xs">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-300">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Date</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Type</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Duration</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Description</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const style = getTypeStyle(ev.type_name || "Unknown");
                  return (
                    <tr key={ev.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-3 py-2.5 font-medium text-gray-800">
                        {formatDateRange(ev.from_date, ev.to_date)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded ${style.badge}`}>
                          {ev.type_name || "Unknown"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-gray-600">
                        {ev.duration_days} day{ev.duration_days === 1 ? "" : "s"}
                      </td>
                      <td className="px-3 py-2.5 text-gray-700">
                        {ev.description}
                        {/* {ev.front_site && (
                          <span className="ml-2 bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded text-xs">
                            Public
                          </span>
                        )} */}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}