import { trytonApiCall,getCurrentTenantId  } from "@/lib/utils";
const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";

export async function fetchStudentsIncidentsReports({
  classId,
  sectionId,
  session_type,
}: {
  classId?: number;
  sectionId?: number;
  session_type?: string;
}) {
  const tenantId = getCurrentTenantId();
  const domain: any[] = [];
  if (classId) domain.push(["class_", "=", classId]);
  if (sectionId) domain.push(["section", "=", sectionId]);
  if (session_type) {
    domain.push(["session_type", "=", session_type]);
  }
  const offset = 0;
  const limit = null;
  const body = {
    method: "model.school.student.incident.generate_student_incident_report",
    params: [
      classId || null, // class_id (optional, null for all classes)
      sectionId || null, // section_id (optional, null for all sections) // session_type: "current" or "all"
      session_type,
      null,
      tenantId || null,
      {}, // search_term (optional): search by student name or admission number
    ],
  };
  const response = await trytonApiCall(body);
  console.log(response);
  // Fetch total count using correct model

  return {
    result: response || [],
  };
}
export async function fetchStudentsBehaviourReports({
  classId,
  sectionId,
  session_type,
  point_filter_type,
  point
}: {
  classId?: number;
  sectionId?: number;
  session_type?: string;
  point_filter_type?: string;
  point?: number;
}) {
  const domain: any[] = [];
  if (classId) domain.push(["class_", "=", classId]);
  if (sectionId) domain.push(["section", "=", sectionId]);
  if (point_filter_type) {
    domain.push(["point_filter_type", "=", point_filter_type]);
  }
  if (session_type) {
    domain.push(["session_type", "=", session_type]);
  }
  if (point) {
    domain.push(["point", "=", point]);
  }
  const offset = 0;
  const limit = null;
  const body = {
    method:
      "model.school.student.incident.generate_student_behaviour_rank_report",
    // API to list incidents for students with counts and points

    params: [
      classId || null,
      sectionId || null,
      session_type || null,
      point_filter_type || null,
      point || null,
      null,
      {},
    ],
  };
  const response = await trytonApiCall(body);
  console.log(response);
  // Fetch total count using correct model

  return {
    result: response || [],
  };
}
export async function fetchClassWiseRanksReports({
  classId,
  sectionId,
  session_type,
  point_filter_type,
}: {
  classId?: number;
  sectionId?: number;
  session_type?: string;
  point_filter_type?: string;
}) {
  const domain: any[] = [];
  if (classId) domain.push(["class_", "=", classId]);
  if (sectionId) domain.push(["section", "=", sectionId]);
  if (point_filter_type) {
    domain.push(["point_filter_type", "=", point_filter_type]);
  }
  if (session_type) {
    domain.push(["session_type", "=", session_type]);
  }
  const offset = 0;
  const limit = null;
  console.log("Hello");
  const body = {
    method: "model.school.student.incident.generate_class_wise_rank_report", // API to rank classes based on student points
    params: [
      null,
      {
        session_type: "current", // Session type filter
        // Optional: "search_term": "Class name keyword"
      },
    ],
  };
  const response = await trytonApiCall(body);
  console.log(response);
  // Fetch total count using correct model

  return {
    result: response || [],
  };
}
export async function fetchClassSectionWiseRanksReports({
  classId,
  sectionId,
  session_type,
  point_filter_type,
}: {
  classId?: number;
  sectionId?: number;
  session_type?: string;
  point_filter_type?: string;
}) {
  const domain: any[] = [];
  if (classId) domain.push(["class_", "=", classId]);
  if (sectionId) domain.push(["section", "=", sectionId]);
  if (point_filter_type) {
    domain.push(["point_filter_type", "=", point_filter_type]);
  }
  if (session_type) {
    domain.push(["session_type", "=", session_type]);
  }
  const offset = 0;
  const limit = null;
  console.log("Hello");
  const body = {
    method:
      "model.school.student.incident.generate_class_section_wise_rank_report",
    params: [
      null,

      {
        session_type: "current", // Session type filter
        // Optional: "search_term": "Class name keyword"
      }, // search_term (optional): search by class-section name
    ],
  };
  const response = await trytonApiCall(body);
  console.log(response);
  // Fetch total count using correct model

  return {
    result: response || [],
  };
}
export async function fetchHouseWiseRanksReports({
  classId,
  sectionId,
  session_type,
  point_filter_type,
}: {
  classId?: number;
  sectionId?: number;
  session_type?: string;
  point_filter_type?: string;
}) {
  const domain: any[] = [];
  if (classId) domain.push(["class_", "=", classId]);
  if (sectionId) domain.push(["section", "=", sectionId]);
  if (point_filter_type) {
    domain.push(["point_filter_type", "=", point_filter_type]);
  }
  if (session_type) {
    domain.push(["session_type", "=", session_type]);
  }
  const offset = 0;
  const limit = null;
  console.log("Hello");
  const body = {
    method: "model.school.student.incident.generate_house_wise_rank_report",

    params: [
      null,

      {
        session_type: "current", // Session type filter
        // Optional: "search_term": "Class name keyword"
      }, // search_term (optional): search by class-section name
    ],
  };
  const response = await trytonApiCall(body);
  console.log(response);
  // Fetch total count using correct model

  return {
    result: response || [],
  };
}
export async function fetchIncidentsReports({
  session_type,
}: {
  session_type?: string;
}) {
  const body = {
    id: 1,
    method: "model.school.student.incident.generate_incident_wise_report", // API to list incidents with student counts per incident type
    params: [
      null,

      {
        session_type: session_type, // Session type filter
        // Optional: "search_term": "Incident title keyword"
      },
    ],
  };
  const response = await trytonApiCall(body);
  console.log(response);
  // Fetch total count using correct model

  return {
    result: response || [],
  };
}
