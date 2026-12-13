// timetableApi.ts
import { trytonApiCall } from "@/lib/utils";

export interface TimetableEntry {
    subject: {
        name: string;
        code: string;
    };
    time_from: string; // "HH:mm:ss"
    time_to: string;   // "HH:mm:ss"
    staff: {
        first_name: string;
        staff_id: string;
    };
    room_no: string;
    day: string; // e.g. "monday"
}

let cachedTimetable: TimetableEntry[] = [];
let timetableLoaded = false;
let lastClassId: number | null = null;
let lastSectionId: number | null = null;

function formatTime(timeObj: any): string {
    if (!timeObj || timeObj.__class__ !== "time") return "";
    const { hour, minute, second } = timeObj;
    return [
        hour.toString().padStart(2, "0"),
        minute.toString().padStart(2, "0"),
        second.toString().padStart(2, "0"),
    ].join(":");
}

function capitaliseDay(day: string): string {
    if (!day) return "";
    return day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
}

export async function fetchTimetable(
    classId: number,
    sectionId: number
): Promise<TimetableEntry[]> {
    if (
        timetableLoaded &&
        lastClassId === classId &&
        lastSectionId === sectionId
    ) {
        return cachedTimetable;
    }

    const payload = {
        jsonrpc: "2.0",
        method: "model.school.class.timetable.search_read",
        id: 1,
        params: [
            [
                ["class_", "=", classId],
                ["section", "=", sectionId],
            ],
            0,
            null,
            null,
            [
                "subject.name",
                "subject.code",
                "time_from",
                "time_to",
                "staff.first_name",
                "staff.staff_id",
                "room_no",
                "day"
            ],
            {},
        ],
    };

    const rawData: any[] = (await trytonApiCall(payload)) ?? [];

    const timetable: TimetableEntry[] = rawData.map((item) => ({
        subject: {
            name: item["subject."]?.name ?? "",
            code: item["subject."]?.code ?? "",
        },
        time_from: formatTime(item.time_from),
        time_to: formatTime(item.time_to),
        staff: {
            first_name: item["staff."]?.first_name ?? "",
            staff_id: item["staff."]?.staff_id ?? "",
        },
        room_no: item.room_no ?? "",
        day: capitaliseDay(item.day ?? ""),
    }));

    cachedTimetable = timetable;
    timetableLoaded = true;
    lastClassId = classId;
    lastSectionId = sectionId;

    return timetable;
}

export function clearTimetableCache(): void {
    cachedTimetable = [];
    timetableLoaded = false;
    lastClassId = null;
    lastSectionId = null;
}