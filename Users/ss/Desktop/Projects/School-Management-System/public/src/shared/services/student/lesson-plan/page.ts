import { trytonApiCall } from "@/lib/utils";

export interface LessonPlanEntry {
    id: number;
    class_: string;
    subject: {
        name: string;
        code?: string;
    };
    staff: {
        first_name: string;
        staff_id?: string;
    };
    lesson?: string;
    topic?: string;
    sub_topic?: string;
    date: string;                    // YYYY-MM-DD
    teaching_method?: string;
    general_objectives?: string;
    previous_knowledge?: string;
    comprehensive_questions?: string;
    presentation?: string;
    time_from: string;               // HH:MM:SS
    time_to: string;                 // HH:MM:SS
    room_no: string;
    day: string;                     // e.g., "Monday"
}

export interface LessonPlanComment {
    id: number;
    comment: string;
    commented_by: number | { id: number; name: string };
    commented_on: string; // ISO datetime string
    is_deleted: boolean;
}

// Cache for comments per lesson plan
const commentCache = new Map<number, LessonPlanComment[]>();

let cachedLessonPlan: LessonPlanEntry[] = [];
let lessonPlanLoaded = false;
let lastClassId: number | null = null;
let lastSectionId: number | null = null;
let lastStartDate: string | null = null;
let lastEndDate: string | null = null;
let lastTenantId: number | null = null;
let lastSessionId: number | null = null;

function formatTime(timeObj: any): string {
    if (!timeObj || timeObj.__class__ !== "time") return "";
    const { hour = 0, minute = 0, second = 0 } = timeObj;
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

function getCurrentMonday(): string {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today);
    monday.setDate(diff);
    return monday.toISOString().split("T")[0];
}

// Existing fetchLessonPlan remains unchanged
export async function fetchLessonPlan(
    classId: number,
    sectionId: number,
    startDate?: string,
    endDate?: string
): Promise<LessonPlanEntry[]> {
    const defaultMonday = getCurrentMonday();
    const defaultSaturday = new Date(defaultMonday);
    defaultSaturday.setDate(defaultSaturday.getDate() + 5);
    const defaultEnd = defaultSaturday.toISOString().split("T")[0];

    const start = startDate || defaultMonday;
    const end = endDate || defaultEnd;

    // Cache check
    if (
        lessonPlanLoaded &&
        lastClassId === classId &&
        lastSectionId === sectionId &&
        lastStartDate === start &&
        lastEndDate === end
    ) {
        return cachedLessonPlan;
    }

    const domain = [
        ["tenant", "=", Number(localStorage.getItem("tenantIDs"))],
        ["timetable.class_", "=", Number(localStorage.getItem("classId"))],
        ["timetable.section", "=", Number(localStorage.getItem("sectionId"))],
        ["date", ">=", start],
        ["date", "<=", end],
        ["session", "=", Number(localStorage.getItem("currentSessionId"))],
    ];

    const payload = {
        jsonrpc: "2.0",
        method: "model.school.lesson_plan.search_read",
        params: [
            domain,
            0,
            null,
            null,
            [
                "id",
                "class_.name",
                "subject.name",
                "subject.code",
                "staff.first_name",
                "lesson.name",
                "topic.name",
                "sub_topic",
                "date",
                "teaching_method",
                "general_objectives",
                "previous_knowledge",
                "comprehensive_questions",
                "presentation",
                "time_from",
                "time_to",
                "timetable.room_no",
                "timetable.day"
            ],
            {}
        ]
    };

    const rawData: any[] = (await trytonApiCall(payload)) ?? [];

    const lessonPlan: LessonPlanEntry[] = rawData.map((item) => ({
        id: item.id ?? 0,
        class_: item["class_."].name ?? classId,
        subject: {
            name: item["subject."].name ?? "Unknown",
            code: item["subject."].code ?? undefined,
        },
        staff: {
            first_name: item["staff."].first_name ?? "TBD",
            staff_id: item["staff."].staff_id ?? undefined,
        },
        lesson: item["lesson."].name ?? undefined,
        topic: item["topic."].name ?? undefined,
        sub_topic: item.sub_topic ?? undefined,
        date: item.date ?? start,
        teaching_method: item.teaching_method ?? undefined,
        general_objectives: item.general_objectives ?? undefined,
        previous_knowledge: item.previous_knowledge ?? undefined,
        comprehensive_questions: item.comprehensive_questions ?? undefined,
        presentation: item.presentation ?? undefined,
        time_from: formatTime(item.time_from),
        time_to: formatTime(item.time_to),
        room_no: item["timetable."].room_no ?? "—",
        day: capitaliseDay(item["timetable."].day ?? ""),
    }));

    // Update cache
    cachedLessonPlan = lessonPlan;
    lessonPlanLoaded = true;
    lastClassId = classId;
    lastSectionId = sectionId;
    lastStartDate = start;
    lastEndDate = end;

    return lessonPlan;
}

/**
 * Create a new comment on a lesson plan
 */
export async function createLessonPlanComment(
    lessonPlanId: number,
    commentText: string,
    commentedOn?: string
): Promise<number[]> {
    const tenantId = Number(localStorage.getItem("tenantIDs"));
    const userId = Number(localStorage.getItem("userId"));

    const now = new Date();
    const defaultDateTime = now.toISOString().slice(0, 19).replace("T", " ");

    const payload = {
        jsonrpc: "2.0",
        method: "model.school.lesson_plan.comment.create",
        params: [
            [
                {
                    lesson_plan: lessonPlanId,
                    comment: commentText,
                    commented_on: commentedOn || defaultDateTime,
                    commented_by: userId,
                    tenant: tenantId,
                }
            ],
            {}
        ],
        id: Date.now()
    };

    const result = await trytonApiCall(payload);
    const createdIds: number[] = result?.result || [];

    // Invalidate cache for this lesson plan
    commentCache.delete(lessonPlanId);

    return createdIds;
}

/**
 * Fetch all active (non-deleted) comments for a lesson plan, sorted by date ASC
 */
export async function fetchLessonPlanComments(lessonPlanId: number): Promise<LessonPlanComment[]> {
    if (commentCache.has(lessonPlanId)) {
        return commentCache.get(lessonPlanId)!;
    }

    const domain = [
        ["lesson_plan", "=", lessonPlanId],
        ["is_deleted", "=", false],
        ["active", "=", true]
    ];

    const payload = {
        jsonrpc: "2.0",
        method: "model.school.lesson_plan.comment.search_read",
        params: [
            domain,
            0,
            null,
            [["commented_on", "ASC"]],
            [
                "id",
                "comment",
                "commented_by.name",
                "commented_on",
                "is_deleted"
            ],
            {}
        ],
    };

    const rawData: any[] = (await trytonApiCall(payload)) ?? [];

    const comments: LessonPlanComment[] = rawData.map(item => ({
        id: item.id,
        comment: item.comment || "",
        commented_by: item["commented_by."] || item.commented_by || 0,
        commented_on: item.commented_on || "",
        is_deleted: item.is_deleted || false,
    }));

    commentCache.set(lessonPlanId, comments);

    return comments;
}

/**
 * Delete a lesson plan comment (hard delete via Tryton)
 * @param commentId - ID of the comment to delete
 * @param lessonPlanId - Optional: lesson plan ID to invalidate cache for
 * @returns boolean indicating success
 */
export async function deleteLessonPlanComment(
    commentId: number,
    lessonPlanId?: number
): Promise<boolean> {
    const payload = {
        jsonrpc: "2.0",
        method: "model.school.lesson_plan.comment.delete",
        params: [[commentId], {}],
    };

    try {
        const result = await trytonApiCall(payload);

        // Tryton JSON-RPC delete returns null on success, true in some cases
        const success = result?.result === true || result?.result === null;

        if (success && lessonPlanId !== undefined) {
            commentCache.delete(lessonPlanId);
        }

        return result;
    } catch (err) {
        console.error("Delete comment failed:", err);
        return false;
    }
}

export function clearLessonPlanCache(): void {
    cachedLessonPlan = [];
    lessonPlanLoaded = false;
    lastClassId = null;
    lastSectionId = null;
    lastTenantId = null;
    lastSessionId = null;
    lastStartDate = null;
    lastEndDate = null;
    commentCache.clear();
}