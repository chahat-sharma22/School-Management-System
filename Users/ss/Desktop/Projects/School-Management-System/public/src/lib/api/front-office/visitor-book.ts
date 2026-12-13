import { trytonApiCall } from "@/lib/utils";

// Types
export interface VisitorBook {
  id?: number;
  purpose: { id: number; name: string } | string;
  meeting_with: "student" | "staff";
  visitor_name: string;
  phone?: string | null;
  id_card?: string | null;
  number_of_person?: number;
  date?: string;
  in_time?: string;
  out_time?: string | null;
  note?: string | null;
  document_upload?: string | null;
  document_upload_filename?: string | null;
  attachment_url?: string | null;
  attachment_key?: string | null;
  active?: boolean;
  create_date?: string | Date; // Added to reflect Tryton's automatic field
  "student."?: {
    id: number;
    first_name: string;
    last_name: string;
    "class_."?: { id: number; name: string };
    "section."?: { id: number; name: string };
  } | null;
  "staff."?: { id: number; first_name: string; last_name: string } | null;
  student_class_name?: string;
  student_section_name?: string;
  student_first_name?: string;
  student_last_name?: string;
  staff_first_name?: string;
  staff_last_name?: string;
}

export interface Purpose {
  id: number;
  name: string;
}

export interface Class {
  id: number;
  name: string;
  sections: number[];
}

export interface Section {
  id: number;
  name: string;
}

export interface Student {
  id: number;
  name: string;
}

export interface Staff {
  id: number;
  name: string;
}

// Utility function to format date object
function formatDate(dateObj: any): string {
  if (!dateObj || typeof dateObj !== "object") return "";
  const { year, month, day } = dateObj;
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

// Utility function to format time object
function formatTime(timeObj: any): string {
  if (!timeObj || typeof timeObj !== "object") return "";
  const { hour, minute } = timeObj;
  const h = String(hour).padStart(2, "0");
  const m = String(minute).padStart(2, "0");
  return `${h}:${m}`;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Add this tiny helper at the top of the file (right after the imports)
// ─────────────────────────────────────────────────────────────────────────────
const getStudentFilter = (): any[] => {
  const raw = localStorage.getItem("studentId");
  if (!raw) return [];
  const id = Number(raw);
  return Number.isNaN(id) ? [] : [["student", "=", id]];
};

// Visitor Book API Functions
export async function listVisitorBooks({
  offset = 0,
  limit = 10,
}: {
  offset?: number;
  limit?: number;
} = {}) {

  const studentFilter = getStudentFilter();
  const domain = [
    ["active", "=", true],
    ...studentFilter,               // ← only added when studentId exists
  ];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.visitor_book.search_read",
    id: 502,
    params: [
      domain,
      offset,
      limit,
      [["create_date", "DESC"]], // Changed to sort by create_date in descending order
      [
        "id",
        "visitor_name",
        "meeting_with",
        "phone",
        "purpose.name",
        "date",
        "in_time",
        "out_time",
        "number_of_person",
        "id_card",
        "note",
        "attachment_url",
        "document_upload_filename",
        "student.class_.name",
        "student.section.name",
        "student.first_name",
        "student.last_name",
        "staff.first_name",
        "staff.last_name",
        "active",
        "create_date" // Added to fetch the create_date field
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch visitor books");
    }

    const result = Array.isArray(response) ? response : response?.result || [];

    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.front_office.visitor_book.search_count",
      id: 506,
      params: [[["active", "=", true]], {}],
    };

    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn("Count method failed, using result length as fallback:", error);
    }

    // Map the response to match the original structure
    const mappedResult = result.map((visitor: any) => {
      console.log("Mapping Visitor ID", visitor.id, "Purpose:", visitor["purpose."]); // Debug: Log purpose during mapping
      return {
        id: visitor.id,
        visitor_name: visitor.visitor_name || "",
        meeting_with: visitor.meeting_with || "",
        phone: visitor.phone || null,
        id_card: visitor.id_card || null,
        number_of_person: visitor.number_of_person || null,
        date: formatDate(visitor.date),
        in_time: formatTime(visitor.in_time),
        out_time: formatTime(visitor.out_time),
        note: visitor.note || null,
        attachment_url: visitor.attachment_url || null,
        document_upload_filename: visitor.document_upload_filename || null,
        active: visitor.active || false,
        create_date: visitor.create_date || null, // Include create_date
        purpose: visitor["purpose."]?.name || "",
        "student.": visitor["student."] ? {
          id: visitor["student."].id || 0,
          first_name: visitor["student.first_name"] || "",
          last_name: visitor["student.last_name"] || "",
          "class_.": visitor["student.class_.name"] ? { name: visitor["student.class_.name"] } : undefined,
          "section.": visitor["student.section.name"] ? { name: visitor["student.section.name"] } : undefined,
        } : null,
        "staff.": visitor["staff."] ? {
          id: visitor["staff."].id || 0,
          first_name: visitor["staff.first_name"] || "",
          last_name: visitor["staff.last_name"] || "",
        } : null,
      };
    });

    console.log("Mapped Result:", mappedResult); // Debug: Log final mapped result
    return {
      result: mappedResult,
      count,
    };
  } catch (error: any) {
    console.error("Fetch visitor books failed:", error);
    throw error;
  }
}

export async function getVisitorBookById(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.visitor_book.search_read",
    id: 502,
    params: [
      [["id", "=", id]],
      0,
      1,
      null,
      [
        "id",
        "visitor_name",
        "meeting_with",
        "phone",
        "purpose.name",
        "date",
        "in_time",
        "out_time",
        "number_of_person",
        "id_card",
        "note",
        "attachment_url",
        "document_upload_filename",
        "student.class_.name",
        "student.section.name",
        "student.first_name",
        "student.last_name",
        "staff.first_name",
        "staff.last_name",
        "active",
        "create_date" // Added to fetch the create_date field
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch visitor book");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    if (result.length === 0) return null;

    const visitor = result[0];
    console.log("Visitor Book ID", id, "Purpose:", visitor["purpose.name"] || visitor["purpose."]); // Debug: Log purpose for visitor
    return {
      id: visitor.id,
      visitor_name: visitor.visitor_name || "",
      meeting_with: visitor.meeting_with || "",
      phone: visitor.phone || null,
      id_card: visitor.id_card || null,
      number_of_person: visitor.number_of_person || null,
      date: formatDate(visitor.date),
      in_time: formatTime(visitor.in_time),
      out_time: formatTime(visitor.out_time),
      note: visitor.note || null,
      attachment_url: visitor.attachment_url || null,
      document_upload_filename: visitor.document_upload_filename || null,
      active: visitor.active || false,
      create_date: visitor.create_date || null, // Include create_date
      purpose: visitor["purpose."]?.name || visitor["purpose.name"] || "",
      "student.": visitor["student."] ? {
        id: visitor["student."].id || 0,
        first_name: visitor["student."].first_name || "",
        last_name: visitor["student."].last_name || "",
        "class_.": visitor["student."]["class_."] ? { id: visitor["student."]["class_."].id || 0, name: visitor["student."]["class_."].name || "" } : undefined,
        "section.": visitor["student."]["section."] ? { id: visitor["student."]["section."].id || 0, name: visitor["student."]["section."].name || "" } : undefined,
      } : null,
      "staff.": visitor["staff."] ? {
        id: visitor["staff."].id || 0,
        first_name: visitor["staff."].first_name || "",
        last_name: visitor["staff."].last_name || "",
      } : null,
      student_class_name: visitor["student."]?.["class_."]?.name || visitor["student.class_.name"] || "",
      student_section_name: visitor["student."]?.["section."]?.name || visitor["student.section.name"] || "",
      student_first_name: visitor["student."]?.first_name || visitor["student.first_name"] || "",
      student_last_name: visitor["student."]?.last_name || visitor["student.last_name"] || "",
      staff_first_name: visitor["staff."]?.first_name || visitor["staff.first_name"] || "",
      staff_last_name: visitor["staff."]?.last_name || visitor["staff.last_name"] || "",
    };
  } catch (error: any) {
    console.error("Fetch visitor book failed:", error);
    throw error;
  }
}

export async function createVisitorBook(data: Omit<VisitorBook, "id">) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.visitor_book.create",
    id: 501,
    params: [[{ ...data, active: data.active ?? true }], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to create visitor book");
    }
    return response;
  } catch (error: any) {
    console.error("Create visitor book failed:", error);
    throw error;
  }
}

export async function updateVisitorBook(id: number, data: Partial<VisitorBook>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.visitor_book.write",
    id: 503,
    params: [[id], data, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to update visitor book");
    }
    return response;
  } catch (error: any) {
    console.error("Update visitor book failed:", error);
    throw error;
  }
}

export async function deleteVisitorBook(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.visitor_book.delete",
    id: 504,
    params: [[id], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to delete visitor book");
    }
    return response;
  } catch (error: any) {
    console.error("Delete visitor book failed:", error);
    throw error;
  }
}

export async function disableVisitorBook(id: number) {
  return updateVisitorBook(id, { active: false });
}

export async function getPurposes() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.purpose.search_read",
    id: 507,
    params: [
      [["active", "=", true]],
      0,
      null,
      null,
      ["id", "name"],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch purposes");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result;
  } catch (error: any) {
    console.error("Fetch purposes failed:", error.message);
    throw error;
  }
}

export async function getClasses() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.search_read",
    id: 508,
    params: [
      [["active", "=", true]],
      0,
      null,
      null,
      ["id", "name", "sections"],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch classes");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result;
  } catch (error: any) {
    console.error("Fetch classes failed:", error);
    throw error;
  }
}

export async function getSections() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.section.search_read",
    id: 509,
    params: [
      [["active", "=", true]],
      0,
      null,
      null,
      ["id", "name"],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch sections");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result;
  } catch (error: any) {
    console.error("Fetch sections failed:", error);
    throw error;
  }
}

export async function getStudents(sectionId?: number, classId?: number) {
  const domain: any[] = [["active", "=", true]];
  if (sectionId) domain.push(["section", "=", sectionId]);
  if (classId) domain.push(["class_", "=", classId]);
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    id: 510,
    params: [
      domain,
      0,
      null,
      null,
      ["id", "first_name", "last_name"],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch students");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result.map((s: any) => ({
      id: s.id,
      name: `${s.first_name} ${s.last_name}`,
    }));
  } catch (error: any) {
    console.error("Fetch students failed:", error);
    throw error;
  }
}

export async function getStaff() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.staff.search_read",
    id: 511,
    params: [
      [["active", "=", true]],
      0,
      null,
      null,
      ["id", "first_name", "last_name"],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch staff");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result.map((s: any) => ({
      id: s.id,
      name: `${s.first_name} ${s.last_name}`,
    }));
  } catch (error: any) {
    console.error("Fetch staff failed:", error);
    throw error;
  }
}