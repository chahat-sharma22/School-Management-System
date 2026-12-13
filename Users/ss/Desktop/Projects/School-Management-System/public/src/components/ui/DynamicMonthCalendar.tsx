"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Panel } from "./dashboard-widgets";
import ConfirmModal from "./ConfirmModal";
import { trytonApiCall } from "@/lib/utils";
import { showToast } from "@/shared/core/Toast";

type CalendarEvent = {
  id: string;
  title: string;
  description?: string;
  start: string; // ISO
  end: string;   // ISO
  color?: string;
  visibility?: "Public" | "Private" | "All Super Admin" | "Protected";
};

export default function DynamicMonthCalendar() {
  const [viewMode, setViewMode] = useState<"month" | "week" | "day">("month");
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [events, setEvents] = useState<Record<string, CalendarEvent[]>>({});
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmType, setConfirmType] = useState<"delete" | "save">("save");
  const [pendingAction, setPendingAction] = useState<"save" | "delete" | null>(null);
  const [form, setForm] = useState<{
    title: string;
    description: string;
    start: string;
    end: string;
    color: string;
    visibility: CalendarEvent["visibility"];
  }>({
    title: "",
    description: "",
    start: "",
    end: "",
    color: "#3b82f6",
    visibility: "Public",
  });

  // Persist locally as a cache (optional)
  useEffect(() => {
    const key = `admin-calendar-events`;
    const raw = typeof window !== "undefined" ? localStorage.getItem(key) : null;
    if (raw) {
      try {
        setEvents(JSON.parse(raw));
      } catch {}
    }
  }, []);
  useEffect(() => {
    const key = `admin-calendar-events`;
    if (typeof window !== "undefined") {
      localStorage.setItem(key, JSON.stringify(events));
    }
  }, [events]);

  const startOfMonth = useMemo(() => new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1), [currentMonth]);
  const endOfMonth = useMemo(() => new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0), [currentMonth]);

  // Week helpers
  function startOfWeek(date: Date) {
    const d = new Date(date);
    const day = d.getDay() === 0 ? 6 : d.getDay() - 1; // Monday-first
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - day);
    return d;
  }
  const weekStart = useMemo(() => startOfWeek(anchorDate), [anchorDate]);
  const weekDays = useMemo(() => Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  }), [weekStart]);

  function getMonthGrid(): Date[] {
    const startDay = startOfMonth.getDay() === 0 ? 6 : startOfMonth.getDay() - 1; // Monday-first
    const daysInMonth = endOfMonth.getDate();
    const totalCells = Math.ceil((startDay + daysInMonth) / 7) * 7;
    const firstCellDate = new Date(startOfMonth);
    firstCellDate.setDate(firstCellDate.getDate() - startDay);
    return Array.from({ length: totalCells }).map((_, i) => {
      const d = new Date(firstCellDate);
      d.setDate(firstCellDate.getDate() + i);
      return d;
    });
  }

  function openModalForDay(day: Date) {
    const start = new Date(day);
    start.setHours(9, 0, 0, 0);
    const end = new Date(day);
    end.setHours(10, 0, 0, 0);
    setForm({
      title: "",
      description: "",
      start: toLocalInput(start),
      end: toLocalInput(end),
      color: "#3b82f6",
      visibility: "Public",
    });
    setSubmitError(null);
    setEditingEventId(null);
    setIsOpen(true);
  }

  function openModalForDayHour(day: Date, hour: number) {
    const start = new Date(day);
    start.setHours(hour, 0, 0, 0);
    const end = new Date(day);
    end.setHours(Math.min(hour + 1, 23), hour === 23 ? 59 : 0, hour === 23 ? 59 : 0, 0);
    setForm({
      title: "",
      description: "",
      start: toLocalInput(start),
      end: toLocalInput(end),
      color: "#3b82f6",
      visibility: "Public",
    });
    setSubmitError(null);
    setEditingEventId(null);
    setIsOpen(true);
  }

  function toKey(date: Date) {
    return date.toISOString().slice(0, 10);
  }
  function toLocalInput(date: Date) {
    const off = date.getTimezoneOffset();
    const local = new Date(date.getTime() - off * 60_000);
    return local.toISOString().slice(0, 16);
  }

  function mapVisibilityToEventType(v?: CalendarEvent["visibility"]) {
    if (v === "Private") return "private";
    if (v === "All Super Admin") return "super_admin";
    if (v === "Protected") return "protected";
    return "public";
  }
  function mapEventTypeToVisibility(t?: string): CalendarEvent["visibility"] {
    if (t === "private") return "Private";
    if (t === "super_admin") return "All Super Admin";
    if (t === "protected") return "Protected";
    return "Public";
  }
  function colorForType(t?: string): string {
    switch (t) {
      case "private":
        return "#64748b"; // slate
      case "super_admin":
        return "#8b5cf6"; // violet
      case "protected":
        return "#f59e0b"; // amber
      default:
        return "#3b82f6"; // blue
    }
  }

  function listAllEvents(): CalendarEvent[] {
    return Object.values(events).flat();
  }

  function getEventsForDate(day: Date): CalendarEvent[] {
    const key = toKey(day);
    const all = listAllEvents();
    return all.filter(ev => {
      const startKey = toKey(new Date(ev.start));
      const endKey = toKey(new Date(ev.end));
      return startKey <= key && key <= endKey;
    });
  }

  // Fetch events for current month
  useEffect(() => {
    async function fetchEvents() {
      try {
        setLoading(true);
        // Pull all events; server can be improved later to filter by date
        const payload = {
          id: 1,
          method: "model.school.events.event.search_read",
          params: [
            [],
            0,
            null,
            null,
            ["id", "title", "description", "from_datetime", "to_datetime", "event_type", "color"],
            {},
          ],
        };
        const res = await trytonApiCall(payload);
        const rows: any[] = Array.isArray(res) ? res : res?.result || [];
        
        // Debug logging removed

        // Map and keep only events overlapping current month grid window
        const gridStart = new Date(startOfMonth);
        gridStart.setDate(gridStart.getDate() - (gridStart.getDay() === 0 ? 6 : gridStart.getDay() - 1));
        const gridEnd = new Date(endOfMonth);
        gridEnd.setDate(gridEnd.getDate() + (7 - (gridEnd.getDay() === 0 ? 7 : gridEnd.getDay())));

        // Helper function to convert API datetime object to ISO string
        const convertDatetimeToISO = (datetimeObj: any): string => {
          if (typeof datetimeObj === 'string') {
            return datetimeObj; // Already a string
          }
          if (datetimeObj && datetimeObj.__class__ === 'datetime') {
            const { year, month, day, hour, minute, second } = datetimeObj;
            const date = new Date(year, month - 1, day, hour, minute, second || 0);
            return date.toISOString();
          }
          return new Date().toISOString(); // Fallback
        };

        const mapped: CalendarEvent[] = rows.map((r) => ({
          id: String(r.id ?? Math.random().toString(36).slice(2)),
          title: r.title ?? "Untitled",
          description: r.description ?? "",
          start: convertDatetimeToISO(r.from_datetime),
          end: convertDatetimeToISO(r.to_datetime ?? r.from_datetime),
          color: r.color ?? colorForType(r.event_type),
          visibility: mapEventTypeToVisibility(r.event_type),
        })).filter(ev => {
          const s = new Date(ev.start).getTime();
          const e = new Date(ev.end).getTime();
          return e >= gridStart.getTime() && s <= gridEnd.getTime();
        });

        // Debug logging removed

        // Reduce into map (bucketed by start day)
        const map: Record<string, CalendarEvent[]> = {};
        for (const ev of mapped) {
          const k = toKey(new Date(ev.start));
          if (!map[k]) map[k] = [];
          map[k].push(ev);
        }
        setEvents(map);
      } catch (err) {
        showToast("error", "Failed to load calendar events");
      } finally {
        setLoading(false);
      }
    }
    fetchEvents();
  }, [startOfMonth, endOfMonth]);

  async function saveEvent(e: React.FormEvent) {
    e.preventDefault();
    // Ask for confirmation before proceeding
    setPendingAction("save");
    setConfirmType("save");
    setConfirmOpen(true);
  }

  async function performSave() {
    // called after confirmation
    setSaving(true);
    setSubmitError(null);

    const id = editingEventId ?? Math.random().toString(36).slice(2);
    const start = new Date(form.start);
    const key = toKey(start);

    const values = {
      title: form.title.trim() || "Untitled",
      description: form.description.trim(),
      from_datetime: new Date(form.start).toISOString(),
      to_datetime: new Date(form.end).toISOString(),
      event_type: mapVisibilityToEventType(form.visibility),
      color: form.color,
    } as const;

    const payload = editingEventId
      ? {
          id: 1,
          method: "model.school.events.event.write",
          params: [[Number(editingEventId)], values, {}],
        }
      : {
          id: 1,
          method: "model.school.events.event.create",
          params: [[values], {}],
        };

    try {
      await trytonApiCall(payload);

      const item: CalendarEvent = {
        id,
        title: form.title.trim() || "Untitled",
        description: form.description.trim(),
        start: new Date(form.start).toISOString(),
        end: new Date(form.end).toISOString(),
        color: form.color,
        visibility: form.visibility,
      };

      setEvents(prev => {
        // Remove old instance if editing
        let next = { ...prev } as Record<string, CalendarEvent[]>;
        if (editingEventId) {
          for (const k of Object.keys(next)) {
            next[k] = next[k].filter(ev => ev.id !== editingEventId);
            if (next[k].length === 0) delete next[k];
          }
        }
        // Insert new/updated at its start day bucket
        const bucket = next[key] ? [...next[key]] : [];
        bucket.push(item);
        next[key] = bucket;
        return next;
      });
      setIsOpen(false);
      setEditingEventId(null);
      showToast("success", editingEventId ? "Event updated successfully" : "Event created successfully");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save event";
      setSubmitError(msg);
      showToast("error", msg);
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent() {
    if (!editingEventId) return;
    // Ask for confirmation first
    setPendingAction("delete");
    setConfirmType("delete");
    setConfirmOpen(true);
  }

  async function performDelete() {
    if (!editingEventId) return;
    setSaving(true);
    setSubmitError(null);
    const payload = {
      id: 1,
      method: "model.school.events.event.delete",
      params: [[Number(editingEventId)], {}],
    };
    try {
      await trytonApiCall(payload);
      setEvents(prev => {
        const next: Record<string, CalendarEvent[]> = {};
        for (const [k, list] of Object.entries(prev)) {
          const filtered = list.filter(ev => ev.id !== editingEventId);
          if (filtered.length) next[k] = filtered;
        }
        return next;
      });
      setIsOpen(false);
      setEditingEventId(null);
      showToast("success", "Event deleted successfully");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete event";
      setSubmitError(msg);
      showToast("error", msg);
    } finally {
      setSaving(false);
    }
  }

  const days = getMonthGrid();
  const monthLabel = currentMonth.toLocaleString(undefined, { month: "long", year: "numeric" });
  const weekLabel = `${weekStart.toLocaleString(undefined, { month: "long" })} ${weekStart.getDate()} – ${new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6).getDate()} ${weekStart.getFullYear()}`;
  const dayLabel = `${anchorDate.getDate()} ${anchorDate.toLocaleString(undefined, { month: "short" })}, ${anchorDate.getFullYear()}`;
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <Panel title={viewMode === "month" ? monthLabel : viewMode === "week" ? weekLabel : dayLabel}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {viewMode === "month" ? (
            <>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}>◀</button>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => { const now = new Date(); setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setAnchorDate(now); }}>Today</button>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}>▶</button>
            </>
          ) : viewMode === "week" ? (
            <>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => setAnchorDate(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7))}>◀</button>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => setAnchorDate(new Date())}>Today</button>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => setAnchorDate(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7))}>▶</button>
            </>
          ) : (
            <>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => setAnchorDate(new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - 1))}>◀</button>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => setAnchorDate(new Date())}>Today</button>
              <button className="px-2 py-1 border rounded text-xs" onClick={() => setAnchorDate(new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() + 1))}>▶</button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button className="px-2 py-1 border rounded text-xs focus:outline-none focus:ring-0" onClick={() => setViewMode("month")}>Month</button>
          <button className="px-2 py-1 border rounded text-xs focus:outline-none focus:ring-0" onClick={() => setViewMode("week")}>Week</button>
          <button className="px-2 py-1 border rounded text-xs focus:outline-none focus:ring-0" onClick={() => setViewMode("day")}>Day</button>
        </div>
      </div>

      {viewMode === "month" && (
        <>
          <div className="grid grid-cols-7 text-[11px] text-gray-600 mb-1">
            {weekday.map(d => (
              <div key={d} className="px-2 py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 border border-gray-200 rounded overflow-hidden">
            {days.map((d) => {
              const inMonth = d.getMonth() === currentMonth.getMonth();
              const dayEvents = getEventsForDate(d)
                .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
              const unique: CalendarEvent[] = Array.from(new Map(dayEvents.map(e => [e.id, e])).values());
              return (
                <div
                  key={toKey(d) + d.getDate()}
                  className={`min-h-28 border-l border-t border-gray-100 p-2 cursor-pointer relative ${inMonth ? "bg-white" : "bg-gray-50 text-gray-400"}`}
                  onClick={() => openModalForDay(d)}
                >
                  <div className="text-[11px] mb-1 font-medium">{d.getDate()}</div>
                  <div className="space-y-1">
                    {unique.map((ev) => {
                      const startKey = toKey(new Date(ev.start));
                      const endKey = toKey(new Date(ev.end));
                      const key = toKey(d);
                      const isStart = key === startKey;
                      const isEnd = key === endKey;
                      const isSingle = startKey === endKey;
                      const showText = isStart || isSingle;
                      
                      const roundedClass = isSingle
                        ? "rounded"
                        : isStart
                          ? "rounded-l"
                          : isEnd
                            ? "rounded-r"
                            : "";
                      
                      const strokeStyle = isSingle 
                        ? {} 
                        : {
                            marginLeft: isStart ? '0' : '-2px',
                            marginRight: isEnd ? '0' : '-2px',
                            zIndex: 1,
                            position: 'relative' as const,
                            boxShadow: isStart || isEnd ? 'none' : 'inset 0 0 0 1px rgba(255,255,255,0.1)',
                          };
                      
                      return (
                        <div
                          key={ev.id + key}
                          className={`h-5 text-[11px] leading-5 text-white px-2 ${roundedClass}`}
                          style={{ 
                            background: ev.color || "#3b82f6",
                            ...strokeStyle
                          }}
                          title={`${ev.title}${ev.description ? ' — ' + ev.description : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingEventId(ev.id);
                            setForm({
                              title: ev.title,
                              description: ev.description || "",
                              start: toLocalInput(new Date(ev.start)),
                              end: toLocalInput(new Date(ev.end)),
                              color: ev.color || "#3b82f6",
                              visibility: ev.visibility || "Public",
                            });
                            setSubmitError(null);
                            setIsOpen(true);
                          }}
                        >
                          {showText ? ev.title : ""}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {viewMode === "week" && (
        <div className="border border-gray-200 rounded overflow-hidden">
          <div className="grid" style={{ gridTemplateColumns: "64px repeat(7, 1fr)" }}>
            {/* Header row */}
            <div className="bg-gray-50 border-b border-gray-200 text-[11px] p-2 text-gray-500">all-day</div>
            {weekDays.map((d) => (
              <div key={toKey(d)} className="bg-gray-50 border-b border-l border-gray-200 text-[11px] p-2">
                {weekday[d.getDay() === 0 ? 6 : d.getDay() - 1]} {d.toLocaleDateString(undefined, { month: "2-digit", day: "2-digit" })}
              </div>
            ))}

            {/* Time grid */}
            <div className="border-t border-gray-100 text-[11px] text-gray-500">
              {Array.from({ length: 24 }).map((_, h) => (
                <div key={h} className="border-t border-gray-100 h-12 px-2">{h === 0 ? "12am" : h < 12 ? `${h}am` : h === 12 ? "12pm" : `${h - 12}pm`}</div>
              ))}
            </div>
            {weekDays.map((d) => (
              <div key={toKey(d) + "-col"} className="relative border-l border-gray-100">
                {/* Hour slots for click-to-add */}
                {Array.from({ length: 24 }).map((_, h) => (
                  <div
                    key={h}
                    className="h-12 border-t border-gray-100 hover:bg-blue-50 cursor-pointer"
                    onClick={() => openModalForDayHour(d, h)}
                  />
                ))}
                {/* Events positioned within the day (overlap-aware) */}
                {(() => {
                  const dayStart = new Date(d);
                  dayStart.setHours(0, 0, 0, 0);
                  const dayEnd = new Date(d);
                  dayEnd.setHours(23, 59, 59, 999);
                  const minutesFromMidnight = (t: number) => Math.max(0, Math.floor((t - dayStart.getTime()) / 60000));
                  const pxPerMin = 48 / 60; // 48px per hour

                  type Slot = { ev: CalendarEvent; startMin: number; endMin: number; col: number; cols: number };

                  const dayEvents = getEventsForDate(d)
                    .map((ev) => {
                      const start = new Date(ev.start).getTime();
                      const end = new Date(ev.end).getTime();
                      const segStart = Math.max(start, dayStart.getTime());
                      const segEnd = Math.min(end, dayEnd.getTime());
                      return { ev, startMin: minutesFromMidnight(segStart), endMin: Math.max(minutesFromMidnight(segStart) + 30, minutesFromMidnight(segEnd)) };
                    })
                    .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

                  // Cluster by overlap and assign columns greedily within each cluster
                  const laidOut: Slot[] = [];
                  let i = 0;
                  while (i < dayEvents.length) {
                    const cluster: typeof dayEvents = [dayEvents[i]];
                    let clusterEnd = dayEvents[i].endMin;
                    let j = i + 1;
                    while (j < dayEvents.length && dayEvents[j].startMin < clusterEnd) {
                      cluster.push(dayEvents[j]);
                      clusterEnd = Math.max(clusterEnd, dayEvents[j].endMin);
                      j++;
                    }

                    // Assign columns using earliest-end-time availability
                    const colEndTimes: number[] = []; // per column, the endMin occupied
                    const slots: Slot[] = [];
                    for (const item of cluster) {
                      let assigned = -1;
                      for (let c = 0; c < colEndTimes.length; c++) {
                        if (colEndTimes[c] <= item.startMin) {
                          assigned = c;
                          colEndTimes[c] = item.endMin;
                          break;
                        }
                      }
                      if (assigned === -1) {
                        assigned = colEndTimes.length;
                        colEndTimes.push(item.endMin);
                      }
                      slots.push({ ev: item.ev, startMin: item.startMin, endMin: item.endMin, col: assigned, cols: 0 });
                    }
                    const totalCols = colEndTimes.length;
                    for (const s of slots) s.cols = totalCols;
                    laidOut.push(...slots);
                    i = j;
                  }

                  return laidOut.map((s) => {
                    const top = s.startMin * pxPerMin;
                    const height = Math.max(18, (s.endMin - s.startMin) * pxPerMin);
                    const gutter = 2; // px
                    const widthPercent = 100 / s.cols;
                    const leftPercent = widthPercent * s.col;
                  return (
                    <div
                        key={s.ev.id + toKey(d) + s.col}
                        className="absolute rounded text-white text-[11px] px-2 py-1 overflow-hidden"
                        style={{
                          top,
                          height,
                          left: `calc(${leftPercent}% + ${gutter}px)`,
                          width: `calc(${widthPercent}% - ${gutter * 2}px)`,
                          background: s.ev.color || "#3b82f6",
                        }}
                        title={`${s.ev.title}${s.ev.description ? ' — ' + s.ev.description : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                          setEditingEventId(s.ev.id);
                        setForm({
                            title: s.ev.title,
                            description: s.ev.description || "",
                            start: toLocalInput(new Date(s.ev.start)),
                            end: toLocalInput(new Date(s.ev.end)),
                            color: s.ev.color || "#3b82f6",
                            visibility: s.ev.visibility || "Public",
                        });
                        setSubmitError(null);
                        setIsOpen(true);
                      }}
                    >
                        {s.ev.title}
                    </div>
                  );
                  });
                })()}
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === "day" && (
        <div className="border border-gray-200 rounded overflow-hidden">
          <div className="grid" style={{ gridTemplateColumns: "64px 1fr" }}>
            {/* Header */}
            <div className="bg-gray-50 border-b border-gray-200 text-[11px] p-2 text-gray-500">all-day</div>
            <div className="bg-gray-50 border-b border-l border-gray-200 text-[11px] p-2">
              {anchorDate.toLocaleDateString(undefined, { weekday: "long" })}
            </div>

            {/* Time column */}
            <div className="border-t border-gray-100 text-[11px] text-gray-500">
              {Array.from({ length: 24 }).map((_, h) => (
                <div key={h} className="border-t border-gray-100 h-12 px-2">{h === 0 ? "12am" : h < 12 ? `${h}am` : h === 12 ? "12pm" : `${h - 12}pm`}</div>
              ))}
            </div>
            {/* Day column */}
            <div className="relative border-l border-gray-100">
              {Array.from({ length: 24 }).map((_, h) => (
                <div
                  key={h}
                  className="h-12 border-t border-gray-100 hover:bg-blue-50 cursor-pointer"
                  onClick={() => openModalForDayHour(anchorDate, h)}
                />
              ))}
              {(() => {
                const d = anchorDate;
                const dayStart = new Date(d);
                dayStart.setHours(0, 0, 0, 0);
                const dayEnd = new Date(d);
                dayEnd.setHours(23, 59, 59, 999);
                const minutesFromMidnight = (t: number) => Math.max(0, Math.floor((t - dayStart.getTime()) / 60000));
                const pxPerMin = 48 / 60;

                type Slot = { ev: CalendarEvent; startMin: number; endMin: number; col: number; cols: number };

                const dayEvents = getEventsForDate(d)
                  .map((ev) => {
                    const start = new Date(ev.start).getTime();
                    const end = new Date(ev.end).getTime();
                    const segStart = Math.max(start, dayStart.getTime());
                    const segEnd = Math.min(end, dayEnd.getTime());
                    return { ev, startMin: minutesFromMidnight(segStart), endMin: Math.max(minutesFromMidnight(segStart) + 30, minutesFromMidnight(segEnd)) };
                  })
                  .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

                const laidOut: Slot[] = [];
                let i = 0;
                while (i < dayEvents.length) {
                  const cluster: typeof dayEvents = [dayEvents[i]];
                  let clusterEnd = dayEvents[i].endMin;
                  let j = i + 1;
                  while (j < dayEvents.length && dayEvents[j].startMin < clusterEnd) {
                    cluster.push(dayEvents[j]);
                    clusterEnd = Math.max(clusterEnd, dayEvents[j].endMin);
                    j++;
                  }

                  const colEndTimes: number[] = [];
                  const slots: Slot[] = [];
                  for (const item of cluster) {
                    let assigned = -1;
                    for (let c = 0; c < colEndTimes.length; c++) {
                      if (colEndTimes[c] <= item.startMin) {
                        assigned = c;
                        colEndTimes[c] = item.endMin;
                        break;
                      }
                    }
                    if (assigned === -1) {
                      assigned = colEndTimes.length;
                      colEndTimes.push(item.endMin);
                    }
                    slots.push({ ev: item.ev, startMin: item.startMin, endMin: item.endMin, col: assigned, cols: 0 });
                  }
                  const totalCols = colEndTimes.length;
                  for (const s of slots) s.cols = totalCols;
                  laidOut.push(...slots);
                  i = j;
                }

                return laidOut.map((s) => {
                  const top = s.startMin * pxPerMin;
                  const height = Math.max(18, (s.endMin - s.startMin) * pxPerMin);
                  const gutter = 2;
                  const widthPercent = 100 / s.cols;
                  const leftPercent = widthPercent * s.col;
                return (
                  <div
                      key={s.ev.id + "-day-" + s.col}
                      className="absolute rounded text-white text-[11px] px-2 py-1 overflow-hidden"
                      style={{
                        top,
                        height,
                        left: `calc(${leftPercent}% + ${gutter}px)`,
                        width: `calc(${widthPercent}% - ${gutter * 2}px)`,
                        background: s.ev.color || "#3b82f6",
                      }}
                      title={`${s.ev.title}${s.ev.description ? ' — ' + s.ev.description : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                        setEditingEventId(s.ev.id);
                      setForm({
                          title: s.ev.title,
                          description: s.ev.description || "",
                          start: toLocalInput(new Date(s.ev.start)),
                          end: toLocalInput(new Date(s.ev.end)),
                          color: s.ev.color || "#3b82f6",
                          visibility: s.ev.visibility || "Public",
                      });
                      setSubmitError(null);
                      setIsOpen(true);
                    }}
                  >
                      {s.ev.title}
                  </div>
                );
                });
              })()}
            </div>
          </div>
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded shadow-lg">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-base font-semibold">{editingEventId ? 'Edit Event' : 'Add New Event'}</h3>
              <button className="text-gray-500" onClick={() => setIsOpen(false)}>✕</button>
            </div>
            <form onSubmit={saveEvent} className="p-4 space-y-4">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Event Title *</label>
                <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full border rounded px-3 py-2 text-sm" placeholder="Title" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full border rounded px-3 py-2 text-sm" rows={3} placeholder="Optional" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Event From *</label>
                  <input required type="datetime-local" value={form.start} onChange={e => setForm({ ...form, start: e.target.value })} className="w-full border rounded px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Event To *</label>
                  <input required type="datetime-local" value={form.end} onChange={e => setForm({ ...form, end: e.target.value })} className="w-full border rounded px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div>
                  <div className="block text-xs text-gray-600 mb-1">Event Color</div>
                  <div className="flex items-center gap-3">
                    {['#3b82f6','#22c55e','#ef4444','#f59e0b','#06b6d4','#a78bfa'].map(c => (
                      <button type="button" key={c} onClick={() => setForm({ ...form, color: c })} className={`w-4 h-4 rounded-full border ${form.color === c ? 'ring-2 ring-offset-2 ring-gray-700' : ''}`} style={{ background: c }} />
                    ))}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="block text-xs text-gray-600 mb-1">Event Type</div>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    {(["Public","Private","All Super Admin","Protected"] as const).map(v => (
                      <label key={v} className="inline-flex items-center gap-2">
                        <input type="radio" name="visibility" checked={form.visibility === v} onChange={() => setForm({ ...form, visibility: v })} />
                        <span>{v}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              {submitError && (
                <div className="text-sm text-red-600">{submitError}</div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                {editingEventId && (
                  <button type="button" className="px-4 py-2 border rounded text-red-600 border-red-300" onClick={deleteEvent} disabled={saving}>Delete</button>
                )}
                <button type="button" className="px-4 py-2 border rounded" onClick={() => setIsOpen(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-60" disabled={saving}>{saving ? "Saving..." : (editingEventId ? 'Update' : 'Save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal 
        isOpen={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
          setPendingAction(null);
        }}
        onConfirm={async () => {
          setConfirmOpen(false);
          if (pendingAction === "save") {
            await performSave();
          } else if (pendingAction === "delete") {
            await performDelete();
          }
          setPendingAction(null);
        }}
        title={confirmType === 'save' ? (editingEventId ? 'Update this event?' : 'Create this event?') : 'Delete this event?'}
        message={confirmType === 'save' 
          ? (editingEventId ? 'You are about to update this event. Proceed?' : 'You are about to create a new event. Proceed?')
          : 'This action cannot be undone.'}
        confirmLabel={confirmType === 'save' ? (editingEventId ? 'Yes, update' : 'Yes, save') : 'Yes, delete it'}
        cancelLabel="Cancel"
        type={confirmType}
      />
    </Panel>
  );
}


