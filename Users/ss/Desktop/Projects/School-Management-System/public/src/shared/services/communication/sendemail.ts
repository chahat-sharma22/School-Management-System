// emailServices.ts
import axios from "axios";
import { trytonApiCall } from "@/lib/utils";
import { listStaff } from "@/lib/api/academics/class-teacher";
import toast from "react-hot-toast";
import { useTenantStore } from "@/lib/store/tenantStore";

export interface Template {
    id: number;
    title: string;
    message: string;
    variables_used: string[];
    created_by: string;
    created_date: string;
    attachment_url?: string;
    attachment_filename?: string;
}

export interface Class {
    id: number;
    name: string;
}

export interface Section {
    id: number;
    name: string;
}

export interface StaffMember {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
}

export interface Student {
    id: number;
    first_name: string;
    last_name: string;
    admission_no: string;
    email?: string;
    "parents.": Array<{
        father_name: string;
        mother_name: string;
        guardian_name: string;
        father_email?: string;
        mother_email?: string;
        guardian_email?: string;
        id: number;
    }>;
}

export interface Parent {
    id: number;
    name: string;
    email: string;
    relation: string;
    student: {
        id: number;
        name: string;
        email: string;
    };
}

export interface Recipient {
    name: string;
    email: string;
    type: string;
}

export interface BirthdayPerson {
    name: string;
    email: string;
    first_name?: string;
    last_name?: string;
    type: string;
}

// Fallback data
const fallbackClasses: Class[] = [
    { id: 1, name: "Class 1" },
    { id: 2, name: "Class 2" }
];

const fallbackSections: Section[] = [
    { id: 1, name: "A" },
    { id: 2, name: "B" }
];

// API Functions
export const loadTemplates = async (): Promise<Template[]> => {
    try {
        const result = await trytonApiCall({
            jsonrpc: "2.0",
            method: "model.school.communication.email.template.search_read",
            params: [
                [],
                0,
                null,
                null,
                ["id", "title", "message", "variables_used", "created_by", "created_date", "attachment_url", "attachment_filename"],
                {},
            ],
            id: 2,
        });

        const list = Array.isArray(result) ? result : [];
        return list;
    } catch (err: any) {
        console.error("Failed to fetch templates:", err);
        toast.error(`Failed to fetch templates: ${err.message || "Unknown error"}`);
        return [];
    }
};

export const loadClasses = async (): Promise<Class[]> => {
    try {
        const classesResponse = await trytonApiCall({
            jsonrpc: "2.0",
            method: "model.school.class.search_read",
            // id: 101,
            params: [[], 0, null, null, ["id", "name"], {}]
        });
        if (classesResponse.error) throw new Error(classesResponse.error.message);
        if (Array.isArray(classesResponse) && classesResponse.length > 0) {
            return classesResponse;
        } else {
            console.warn("No classes found");
            return fallbackClasses;
        }
    } catch (e: any) {
        console.error("Error loading classes:", e);
        return fallbackClasses;
    }
};

export const loadSections = async (classId: number): Promise<Section[]> => {
    try {
        const idsRes = await trytonApiCall({
            jsonrpc: "2.0",
            method: "model.school.class-section.search",
            id: 102,
            params: [[["class_", "=", classId]], 0, null, null, {}]
        });
        if (idsRes.error) throw new Error(idsRes.error.message);
        const ids = Array.isArray(idsRes) ? idsRes : [];
        if (ids.length > 0) {
            const detailsRes = await trytonApiCall({
                jsonrpc: "2.0",
                method: "model.school.class-section.read",
                id: 103,
                params: [ids, ["section", "section.name"], {}]
            });
            if (detailsRes.error) throw new Error(detailsRes.error.message);
            const details = Array.isArray(detailsRes) ? detailsRes : [];
            const uniqueSections = Array.from(
                new Map(
                    details.map((cs: any) => [
                        cs.section,
                        { id: cs.section, name: cs["section."].name || cs.section || "" }
                    ])
                ).values()
            ) as Section[];
            if (uniqueSections.length > 0) {
                return uniqueSections;
            } else {
                console.warn("No sections found for class:", classId);
                return fallbackSections;
            }
        } else {
            console.warn("No section IDs found for class:", classId);
            return fallbackSections;
        }
    } catch (e: any) {
        console.error("Error fetching sections:", e);
        return fallbackSections;
    }
};

export const fetchStaff = async (role: string): Promise<StaffMember[]> => {
    try {
        const data = await listStaff({ role });
        return Array.isArray(data) ? data : [];
    } catch (e: any) {
        console.error("Error fetching staff:", e);
        toast.error(`Failed to fetch staff: ${e.message || "Unknown error"}`);
        return [];
    }
};

export const fetchStudents = async (): Promise<Student[]> => {
    try {
        const data = await trytonApiCall({
            jsonrpc: "2.0",
            method: "model.school.student.search_read",
            params: [
                [],
                0,
                null,
                null,
                [
                    "id",
                    "first_name",
                    "last_name",
                    "admission_no",
                    "email",
                    "parents.father_name",
                    "parents.mother_name",
                    "parents.guardian_name",
                    "parents.father_email",
                    "parents.mother_email",
                    "parents.guardian_email"
                ],
                {}
            ]
        });
        return Array.isArray(data) ? data : [];
    } catch (e: any) {
        console.error("Error fetching students:", e);
        toast.error(`Failed to fetch students: ${e.message || "Unknown error"}`);
        return [];
    }
};

export const fetchBirthdayPeople = async (): Promise<{ students: Recipient[], guardians: Recipient[], staff: Recipient[] }> => {
    try {
        const tenantId = localStorage.getItem('tenantIDs');
        const url = `${process.env.NEXT_PUBLIC_BASE_URL}/api/communication/get-birthday-people?tenant_id=${tenantId}&include_students=true&include_staff=true`;
        const response = await axios.get(url, {
            headers: {
                Authorization: `Session ${localStorage.getItem('authToken')}`,
            },
        });
        if (!response.data.success) {
            throw new Error('API request failed');
        }
        const apiData = response.data.data;
        const students: Recipient[] = (apiData.students || []).map((p: BirthdayPerson) => ({
            name: p.name || `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Unknown',
            email: p.email,
            type: 'Student'
        }));
        const staff: Recipient[] = (apiData.staff || []).map((p: BirthdayPerson) => ({
            name: p.name || `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Unknown',
            email: p.email,
            type: 'Staff'
        }));
        const guardians: Recipient[] = []; // Assuming no separate guardians field in response
        return { students, guardians, staff };
    } catch (error: any) {
        toast.error('Error fetching birthday people:', error?.error);
        console.error('Failed to fetch birthday people');
        return { students: [], guardians: [], staff: [] };
    }
};

export const fetchAttachment = async (url: string, filename?: string): Promise<File | null> => {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const blob = await response.blob();
        const fileName = filename || 'attachment';
        const file = new File([blob], fileName, { type: blob.type });
        return file;
    } catch (e) {
        console.error('Failed to fetch template attachment:', e);
        toast.error('Failed to load template attachment');
        return null;
    }
};

// Submit functions
export const submitGroupEmail = async (
    recipients: Record<string, boolean>,
    title: string,
    message: string,
    emailTemplate: string,
    templates: Template[],
    sendOption: string,
    scheduleDate: string,
    scheduleTime: string,
    attachmentBase64?: string,
    attachmentFileName?: string
): Promise<void> => {
    const selectedRoles = Object.keys(recipients).filter((role) => recipients[role]);
    if (selectedRoles.length === 0) {
        throw new Error("Please select at least one recipient role");
    }

    const payload = {
        tenant_id: localStorage.getItem('tenantIDs'),
        roles: selectedRoles,
        subject: title,
        message,
        message_html: message,
        use_html: true,
        template_name: emailTemplate
            ? templates.find((t) => t.id.toString() === emailTemplate)?.title || "staff_meeting"
            : "staff_meeting",
        use_queue: sendOption === "schedule",
        ...(sendOption === "schedule" && { scheduled_date: scheduleDate, scheduled_time: scheduleTime }),
        ...(attachmentBase64 && { document_upload: attachmentBase64 }),
        ...(attachmentFileName && { document_filename: attachmentFileName }),
    };

    const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BASE_URL}/api/communication/send-email-to-staff`,
        payload,
        {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Session ${localStorage.getItem('authToken')}`,
            },
        }
    );

    const isScheduled = sendOption === "schedule";
};

export const submitClassEmail = async (
    selectedClass: string,
    recipients: Record<string, boolean>,
    sections: Section[],
    title: string,
    message: string,
    emailTemplate: string,
    templates: Template[],
    sendOption: string,
    scheduleDate: string,
    scheduleTime: string,
    attachmentBase64?: string,
    attachmentFileName?: string
): Promise<void> => {
    const classId = Number(selectedClass);
    if (!classId) {
        throw new Error("Please select a class");
    }

    const selectedSectionIds = sections
        .filter((sec) => recipients[`section-${sec.id}`] || false)
        .map((sec) => sec.id);
    const sectionIds = selectedSectionIds.length > 0 ? selectedSectionIds : undefined;

    const includeGuardians = recipients.Parent || false;
    const sendToStudents = recipients.Student || false;

    if (!sendToStudents && !includeGuardians) {
        throw new Error("Please select at least Students or Guardians");
    }

    const templateName = emailTemplate
        ? templates.find((t) => t.id.toString() === emailTemplate)?.title || "class_update"
        : "class_update";

    const payload = {
        tenant_id: localStorage.getItem('tenantIDs'),
        class_id: classId,
        ...(sectionIds && { section_ids: sectionIds }),
        subject: title,
        message,
        message_html: message,
        use_html: true,
        template_name: templateName,
        include_guardians: includeGuardians,
        use_queue: sendOption === "schedule",
        ...(sendOption === "schedule" && { scheduled_date: scheduleDate, scheduled_time: scheduleTime }),
        ...(attachmentBase64 && { document_upload: attachmentBase64 }),
        ...(attachmentFileName && { document_filename: attachmentFileName }),
    };

    const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BASE_URL}/api/communication/send-email-to-class`,
        payload,
        {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Session ${localStorage.getItem('authToken')}`,
            },
        }
    );

    const isScheduled = sendOption === "schedule";
    toast.success(isScheduled ? "Email scheduled successfully" : "Email sent successfully");
};

export const submitIndividualEmail = async (
    selectedIndividuals: Recipient[],
    title: string,
    message: string,
    emailTemplate: string,
    templates: Template[],
    sendOption: string,
    scheduleDate: string,
    scheduleTime: string,
    attachmentBase64?: string,
    attachmentFileName?: string
): Promise<void> => {
    if (selectedIndividuals.length === 0) {
        throw new Error("Please select at least one individual");
    }

    const validRecipients = selectedIndividuals.filter(r => r.email && r.email.trim() !== '');

    if (validRecipients.length === 0) {
        throw new Error("No valid recipients with email addresses selected.");
    }

    const payload = {
        tenant_id: localStorage.getItem('tenantIDs'),
        recipients: validRecipients,
        subject: title,
        message,
        message_html: message,
        use_html: true,
        template_name: emailTemplate
            ? templates.find((t) => t.id.toString() === emailTemplate)?.title || ""
            : "",
        use_queue: sendOption === "schedule",
        ...(sendOption === "schedule" && { scheduled_date: scheduleDate, scheduled_time: scheduleTime }),
        ...(attachmentBase64 && { document_upload: attachmentBase64 }),
        ...(attachmentFileName && { document_filename: attachmentFileName }),
    };

    const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BASE_URL}/api/communication/send-individual-email`,
        payload,
        {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Session ${localStorage.getItem('authToken')}`,
            },
        }
    );

    const isScheduled = sendOption === "schedule";
    toast.success(isScheduled ? "Email scheduled successfully" : "Email sent successfully");
};

export const submitBirthdayEmail = async (
    includeBirthdayStudents: boolean,
    includeBirthdayGuardians: boolean,
    includeBirthdayStaff: boolean,
    title: string,
    message: string,
    emailTemplate: string,
    templates: Template[],
    sendOption: string,
    scheduleDate: string,
    scheduleTime: string,
    attachmentBase64?: string,
    attachmentFileName?: string
): Promise<void> => {
    if (!includeBirthdayStudents && !includeBirthdayGuardians && !includeBirthdayStaff) {
        throw new Error("Please select at least one birthday category");
    }

    const templateName = emailTemplate
        ? templates.find((t) => t.id.toString() === emailTemplate)?.title || "Birthday Wishes"
        : "Birthday Wishes";

    const payload = {
        tenant_id: Number(localStorage.getItem('tenantIDs')),
        subject: title,
        message,
        message_html: message,
        use_html: true,
        template_name: templateName,
        include_students: includeBirthdayStudents,
        // include_guardians: includeBirthdayGuardians,
        include_staff: includeBirthdayStaff,
        use_queue: sendOption === "schedule",
        ...(sendOption === "schedule" && { scheduled_date: scheduleDate, scheduled_time: scheduleTime }),
        ...(attachmentBase64 && { document_upload: attachmentBase64 }),
        ...(attachmentFileName && { document_filename: attachmentFileName }),
    };

    const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BASE_URL}/api/communication/send-birthday-emails`,
        payload,
        {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Session ${localStorage.getItem('authToken')}`,
            },
        }
    );

    const isScheduled = sendOption === "schedule";
    toast.success(isScheduled ? "Birthday emails scheduled successfully" : "Birthday emails sent successfully");
};