import { trytonApiCall } from "@/lib/utils";

// Generate academic session years (2016-2017 to 2029-2030)
export function generateSessionYears() {
    const sessions = [];
    for (let year = 2016; year <= 2029; year++) {
        sessions.push({
            value: `${year}-${year + 1}`,
            label: `${year}-${year + 1}`
        });
    }
    return sessions;
}

// first create the instance of promote student in db
export async function createPromoteStudentInstance(data: {
    fromClass: number;
    fromSection: number;
    promoteInSession: number;
    toClass: number;
    toSection: number;
}) {
    const body = {
        jsonrpc: "2.0",
        method: "model.school.student.promotion.create",
        id: 502,
        params: [
            [{
                from_class: data.fromClass,
                from_section: data.fromSection,
                to_class: data.toClass,
                to_section: data.toSection,
                promote_in_session: data.promoteInSession,
            }],
            {}
        ]
    };
    return trytonApiCall(body);
}

// Fetch students by class and section for promotion
export async function fetchStudentsForPromotion(promotionInstanceId: number) {
    const body = {
        jsonrpc: "2.0",
        method: "model.school.student.promotion.load_students",
        id: 501,
        params: [[promotionInstanceId],{}
        ]
    };
    return trytonApiCall(body);
}

// Promote students to next session
export async function promoteStudents(data: {
    studentIds: number[];
    promoteToSession: string;
    promoteToClass: number;
    promoteToSection: number;
}) {
    const body = {
        jsonrpc: "2.0",
        method: "model.school.student.promote",
        id: 502,
        params: [
            {
                student_ids: data.studentIds,
                promote_to_session: data.promoteToSession,
                promote_to_class: data.promoteToClass,
                promote_to_section: data.promoteToSection
            },
            {}
        ]
    };

    const response = await trytonApiCall(body);
    if (response?.error) {
        throw new Error(response.error.message || "Failed to promote students");
    }
    return response;
}

// Bulk promote students
export async function bulkPromoteStudents(promotionData: Array<{
    studentId: number;
    promoteToSession: string;
    promoteToClass: number;
    promoteToSection: number;
}>) {
    const body = {
        jsonrpc: "2.0",
        method: "model.school.student.bulk_promote",
        id: 503,
        params: [
            {
                promotions: promotionData
            },
            {}
        ]
    };

    const response = await trytonApiCall(body);
    if (response?.error) {
        throw new Error(response.error.message || "Failed to promote students");
    }
    return response;
}


export async function fetchAcademicYears() {
    const body = {
        jsonrpc: "2.0",
        method: "model.school.academic.year.search_read",
        id: 504,
        params: [[], 0, null, null, ["id", "session"], {}],
    };
    return trytonApiCall(body);
}

// Update promotion line for individual student
export async function updatePromotionLine(promotionLineId: number, data: {
    current_result?: string;
    next_session_status?: string;
}) {
    const body = {
        jsonrpc: "2.0",
        method: "model.school.student.promotion.line.write",
        id: 505,
        params: [
            [promotionLineId],
            data,
            {}
        ]
    };
    return trytonApiCall(body);
}

// Promote students using promotion line IDs
export async function promoteStudentsWithInstance(promotionLineIds: number[]) {
    const body = {
        jsonrpc: "2.0",
        method: "model.school.student.promotion.promote_students",
        id: 506,
        params: [
            promotionLineIds,
            {}
        ]
    };
    return trytonApiCall(body);
}