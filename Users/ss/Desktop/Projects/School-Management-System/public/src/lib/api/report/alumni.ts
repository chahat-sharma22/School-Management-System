import { trytonApiCall, fileToBase64 } from "@/lib/utils";

///// ========== MANAGE ALUMNI APIs =============== /////////////////


// Types for Alumni data
export interface AlumniSession {
  id: number;
  name: string;
  start_date?: string;
  end_date?: string;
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
        ["id", "name", "start_date", "end_date", "session"],
        {}
      ]
    };

    const response = await trytonApiCall(body);
    
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch sessions");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result
  } catch (error: any) {
    console.error("Failed to fetch pass out sessions:", error);
    throw error;
  }
}

export async function fetchAlumniReport(selectedPassOutSession: number, 
    selectedClass: number, selectedSection: number, search: string
    // selectedClassId: number, selectedSectionId: number, offset: number,limit: number, searchQuery: string
){
  try {
    const body = {
        "method": "model.school.alumni.reports.get_alumni_report",
        "params": [
            {
                "pass_out_session_id": selectedPassOutSession,
                "class_id": selectedClass,
                "section_id": selectedSection,
                "search_text": search ?? "",
                "offset": 0,
                "limit": 25
            },
            {}
        ],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
  } catch (error) {
    console.error("Faild to fetch pass out session report: ", error)
    throw error;
  }
}