import { trytonApiCall, fileToBase64 } from "@/lib/utils";

import { getCurrentTenantId } from "@/lib/utils";

const tenantId = getCurrentTenantId();

///// ========== MANAGE ALUMNI APIs =============== /////////////////


// Types for Alumni data
export interface AlumniSession {
  id: number;
  name: string;
  start_date?: string;
  end_date?: string;
}

export interface AlumniStudent {
  student_id: number;
  admission_no: string;
  student_name: string;
  gender?: string;
  date_of_birth?: string;
  father_name?: string;
  national_id_number?: string;
  pass_out_session_id?: number;
  pass_out_session_name?: string;
  pass_out_class_id?: number;
  pass_out_class_name?: string;
  pass_out_section_id?: number;
  pass_out_section_name?: string;
  class_section?: string;
  current_phone?: string;
  current_email?: string;
  occupation?: string;
  address?: string;
  alumni_id?: number;
  photo_url?: string;
  document_filename?: string;
  document_upload?: string;
  is_alumni: boolean;
  pass_out_session?: number;
  pass_out_class?: number;
  pass_out_section?: number;
}

export interface AlumniSearchCriteria {
  pass_out_session_id?: number;
  class_id?: number;
  section_id?: number;
  admission_no?: string;
}

export interface AlumniApiResponse {
  success: boolean;
  records: AlumniStudent[];
  total_eligible: number;
  total_alumni: number;
  total_records: number;
  offset: number;
  limit: number;
  has_more: boolean;
  message: string;
}

// Fetch pass out sessions for dropdown
export async function fetchPassOutSessions(): Promise<AlumniSession[]> {
  try {
    const body = {
      jsonrpc: "2.0",
      method: "model.school.academic.year.search_read",
      id: 106,
      params: [
        [], // domain - fetch all sessions
        0,
        null,
        [["id", "desc"]], // order by id desc
        ["id", "name", "start_date", "end_date"],
        {}
      ]
    };

    const response = await trytonApiCall(body);
    
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch sessions");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result.map((session: any) => ({
      id: session.id,
      name: session.name || `Session ${session.id}`,
      start_date: session.start_date,
      end_date: session.end_date
    }));
  } catch (error: any) {
    console.error("Failed to fetch pass out sessions:", error);
    throw error;
  }
}

// Fetch alumni by criteria (session, class, section)
export async function fetchAlumniByCriteria(
  criteria: AlumniSearchCriteria,
  tableSearch?: string,
  page: number = 1,
  pageSize: number = 10
): Promise<AlumniApiResponse> {
  try {
    const offset = (page - 1) * pageSize;
    
    const body = {
      method: "model.school.alumni.search_eligible_students",
      params: [
        {
          tenant_id : Number(tenantId),
          search: tableSearch && tableSearch.trim() !== "" ? tableSearch.trim() : null,
          pass_out_session_id: criteria.pass_out_session_id || null,
          class_id: criteria.class_id || null,
          section_id: criteria.section_id || null,
          admission_no: null,
          offset: offset,
          limit: pageSize,
          order_by: "admission_no",
          order_dir: "ASC"
        },
        {}
      ],
      id: 1
    };

    const response = await trytonApiCall(body);

    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch alumni");
    }

    return response;
  } catch (error: any) {
    console.error("Failed to fetch alumni by criteria:", error);
    throw error;
  }
}

// Fetch alumni by admission number
export async function fetchAlumniByAdmissionNumber(
  admissionNumber: string,
  tableSearch?: string,
  page: number = 1,
  pageSize: number = 10
): Promise<AlumniApiResponse> {
  try {
    const offset = (page - 1) * pageSize;
    
    const body = {
      method: "model.school.alumni.search_eligible_students",
      params: [
        {
          tenant_id : Number(tenantId),
          search: tableSearch && tableSearch.trim() !== "" ? tableSearch.trim() : null,
          pass_out_session_id: null,
          class_id: null,
          section_id: null,
          admission_no: admissionNumber && admissionNumber.trim() !== "" ? admissionNumber.trim() : null,
          offset: offset,
          limit: pageSize,
          order_by: "admission_no",
          order_dir: "ASC"
        },
        {}
      ],
      id: 1
    };

    const response = await trytonApiCall(body);

    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch alumni by admission number");
    }

    return response;
  } catch (error: any) {
    console.error("Failed to fetch alumni by admission number:", error);
    throw error;
  }
}

// Create alumni from student
export async function createAlumni(
  studentId: number,
  alumniData: {
    current_phone?: string;
    current_email?: string;
    occupation?: string;
    address?: string;
    document_filename?: string;
    document_upload?: string;
    pass_out_session?: number;
    pass_out_class?: number;
    pass_out_section?: number;
  }
): Promise<any> {
  try {
    const body = {
      method: "model.school.alumni.create",
      params: [
        [
          {
            student: studentId,
            ...alumniData
          }
        ],
        {}
      ],
    };

    const response = await trytonApiCall(body);

    if (response?.error) {
      throw new Error(response.error.message || "Failed to create alumni");
    }

    return response.result;
  } catch (error: any) {
    console.error("Failed to create alumni:", error);
    throw error;
  }
}

// Update alumni information
export async function updateAlumni(
  alumniId: number,
  updateData: {
    current_phone?: string;
    current_email?: string;
    occupation?: string;
    address?: string;
    document_filename?: string;
    document_upload?: string;
  }
): Promise<any> {
  try {
    const body = {
      method: "model.school.alumni.write",
      params: [
        [alumniId],
        {
          // id: alumniId,
          ...updateData
        },
        {}
      ],
    };

    const response = await trytonApiCall(body);

    if (response?.error) {
      throw new Error(response.error.message || "Failed to update alumni");
    }

    // Some endpoints may return null/empty on success; normalize to a success shape
    if (!response || typeof response !== "object" || typeof (response as any).result === "undefined" || (response as any).result === null) {
      return { success: true };
    }

    return (response as any).result;
  } catch (error: any) {
    console.error("Failed to update alumni:", error);
    throw error;
  }
}

// Delete alumni
export async function deleteAlumni(alumniId: number): Promise<any> {
  try {
    const body = {
      method: "model.school.alumni.delete",
      params: [
        [alumniId],
        // {
        //   alumni_id: alumniId
        // }
        {}
      ],
    };

    const response = await trytonApiCall(body);

    if (response?.error) {
      throw new Error(response.error.message || "Failed to delete alumni");
    }

        // Some endpoints may return null/empty on success; normalize to a success shape
        if (!response || typeof response !== "object" || typeof (response as any).result === "undefined" || (response as any).result === null) {
          return { success: true };
        }
    
        return (response as any).result;

    // return response.result;
  } catch (error: any) {
    console.error("Failed to delete alumni:", error);
    throw error;
  }
}




// ================= EVENTS APIS ==================== //

export async function getCalendarEvents(): Promise<any> {
  try {
    const response = await trytonApiCall({
      method: "model.school.event.get_calendar_events",
      params: [
        null,
        null,
        Number(tenantId),
        {}
      ]
    });

    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch calendar events");
    }

    return response || [];
  } catch (error: any) {
    console.error("Failed to fetch calendar events:", error);
    throw error;
  }
}

// Event form data interface
export interface EventFormData {
  eventFor: "all" | "class";
  passOutSession: string;
  classId: string;
  sections: string[];
  eventTitle: string;
  fromDate: string;
  toDate: string;
  photo: File | null;
  note: string;
  notificationMessage: string;
  email_notification: boolean;
}

function formatLocalDate(dateStr: string): string {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Create event
export async function createEvent(eventData: EventFormData): Promise<any> {
  try {
    // Convert file to base64 if photo exists
    let documentUpload = null;
    let documentFilename = null;
    
    if (eventData.photo) {
      documentUpload = await fileToBase64(eventData.photo);
      documentFilename = eventData.photo.name;
    }

    // Map form data to API payload structure
    const payload: any = {
      event_title: eventData.eventTitle,
      // from_date: eventData.fromDate ? new Date(eventData.fromDate).toISOString().split('T')[0] : null,
      // to_date: eventData.toDate ? new Date(eventData.toDate).toISOString().split('T')[0] : null,
      from_date: eventData.fromDate ? formatLocalDate(eventData.fromDate) : null,
      to_date: eventData.toDate ? formatLocalDate(eventData.toDate) : null,
      note: eventData.note,
      event_for: eventData.eventFor === "all" ? "all_alumni" : "class",
      event_notification_message : eventData.notificationMessage,
      email_notification: eventData.email_notification
    };

    // Add class-specific fields if event is for specific class
    if (eventData.eventFor === "class") {
      payload.select_class = parseInt(eventData.classId);
      payload.pass_out_session = parseInt(eventData.passOutSession);
      payload.sections = [
        ["add", eventData.sections.map(id => parseInt(id))]
      ];
    }

    // Add document fields if photo exists
    if (documentUpload && documentFilename) {
      payload.document_upload = documentUpload;
      payload.document_filename = documentFilename;
    }

    const body = {
      jsonrpc: "2.0",
      method: "model.school.event.create",
      id: 2,
      params: [
        [payload],
        {}
      ]
    };

    console.log("creating event api data : ", body)

    const response = await trytonApiCall(body);

    if (response?.error) {
      throw new Error(response.error.message || "Failed to create event");
    }

    return response?.result;
  } catch (error: any) {
    console.error("Failed to create event:", error);
    throw error;
  }
}

// Update event
export async function updateEvent(eventId: number, eventData: EventFormData, existingSections?: number[]): Promise<any> {
  try {
    // Convert file to base64 if photo exists
    let documentUpload = null;
    let documentFilename = null;
    
    if (eventData.photo) {
      documentUpload = await fileToBase64(eventData.photo);
      documentFilename = eventData.photo.name;
    }

    // Map form data to API payload structure
    const payload: any = {
      event_title: eventData.eventTitle,
      // from_date: eventData.fromDate ? new Date(eventData.fromDate).toISOString().split('T')[0] : null,
      // to_date: eventData.toDate ? new Date(eventData.toDate).toISOString().split('T')[0] : null,
      from_date: eventData.fromDate ? formatLocalDate(eventData.fromDate) : null,
      to_date: eventData.toDate ? formatLocalDate(eventData.toDate) : null, 
      note: eventData.note,
      event_for: eventData.eventFor === "all" ? "all_alumni" : "class",
      event_notification_message : eventData.notificationMessage,
      email_notification: eventData.email_notification
    };

    // Add class-specific fields if event is for specific class
    if (eventData.eventFor === "class") {
      payload.select_class = parseInt(eventData.classId);
      payload.pass_out_session = parseInt(eventData.passOutSession);
      
      // Handle sections with add/remove logic for edit mode
      if (existingSections) {
        const newSectionIds = eventData.sections.map(id => parseInt(id));
        const sectionsToAdd = newSectionIds.filter(id => !existingSections.includes(id));
        const sectionsToRemove = existingSections.filter(id => !newSectionIds.includes(id));
        
        const sectionsArray = [];
        if (sectionsToAdd.length > 0) {
          sectionsArray.push(["add", sectionsToAdd]);
        }
        if (sectionsToRemove.length > 0) {
          sectionsArray.push(["remove", sectionsToRemove]);
        }
        
        if (sectionsArray.length > 0) {
          payload.sections = sectionsArray;
        }
      } else {
        // If no existing sections, treat as add operation
        payload.sections = [
          ["add", eventData.sections.map(id => parseInt(id))]
        ];
      }
    }

    // Add document fields if photo exists
    if (documentUpload && documentFilename) {
      payload.document_upload = documentUpload;
      payload.document_filename = documentFilename;
    }

    const body = {
      jsonrpc: "2.0",
      method: "model.school.event.write",
      id: 2,
      params: [
        [eventId],
        payload,
        {}
      ]
    };

    const response = await trytonApiCall(body);

    if (response?.error) {
      throw new Error(response.error.message || "Failed to update event");
    }

    return response?.result;
  } catch (error: any) {
    console.error("Failed to update event:", error);
    throw error;
  }
}

// Delete event
export async function deleteEvent(eventId: number): Promise<any> {
  try {
    const body = {
      jsonrpc: "2.0",
      method: "model.school.event.delete",
      id: 2,
      params: [
        [eventId],
        {}
      ]
    };

    const response = await trytonApiCall(body);

    if (response?.error) {
      throw new Error(response.error.message || "Failed to delete event");
    }

            // Some endpoints may return null/empty on success; normalize to a success shape
    if (!response || typeof response !== "object" || typeof (response as any).result === "undefined" || (response as any).result === null) {
              return { success: true };
    }
        
    return (response as any)

  } catch (error: any) {
    console.error("Failed to delete event:", error);
    throw error;
  }
}



