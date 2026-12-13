import { trytonApiCall } from "@/lib/utils";

// Types
export interface Complaint {
  id?: number;
  complaint_type: number;
  source: number;
  complain_by: string;
  phone?: string;
  date?: string;
  description?: string;
  action_taken?: string;
  assigned?: string;
  note?: string;
  document_upload?: string;
  document_upload_filename?: string;
  attachment_url?: string;
  attachment_filename?: string;
  attachment_key?: string;
  active?: boolean;
  create_date?: string | Date; // Added to reflect Tryton's automatic field
}

export interface ComplaintType {
  id: number;
  name: string;
}

export interface Source {
  id: number;
  name: string;
}

// Complaint API Functions
export async function listComplaints({
  offset = 0,
  limit = 10,
}: {
  offset?: number;
  limit?: number;
} = {}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint.search_read",
    id: 1,
    params: [
      [["active", "=", true]], 
      offset, 
      limit, 
      [["create_date", "DESC"]], // Changed to sort by create_date in descending order
      [
        "id",
        "complaint_type",
        "source", 
        "complain_by",
        "phone",
        "date",
        "description",
        "action_taken",
        "assigned",
        "note",
        "attachment_url",
        "attachment_filename",
        "document_upload_filename",
        "active",
        "create_date" // Added to fetch the create_date field
      ], 
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch complaints');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    
    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.front_office.complaint.search_count",
      id: 2,
      params: [[["active", "=", true]], {}],
    };
    
    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn('Count method failed, using result length as fallback:', error);
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch complaints failed:', error);
    throw error;
  }
}

export async function getComplaintById(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint.search_read",
    id: 1,
    params: [
      [["id", "=", id]],
      0,
      1,
      [["create_date", "DESC"]], // Added to maintain consistency
      [
        "id",
        "complaint_type",
        "source",
        "complain_by",
        "phone",
        "date",
        "description",
        "action_taken",
        "assigned",
        "note",
        "document_upload",
        "document_upload_filename",
        "attachment_url",
        "attachment_filename",
        "attachment_key",
        "active",
        "create_date" // Added to fetch the create_date field
      ],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch complaint');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result[0];
  } catch (error: any) {
    console.error('Fetch complaint failed:', error);
    throw error;
  }
}

export async function createComplaint(data: Omit<Complaint, 'id'>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint.create",
    id: 1,
    params: [[{ ...data, active: data.active ?? true }], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to create complaint');
    }
    return response;
  } catch (error: any) {
    console.error('Create complaint failed:', error);
    throw error;
  }
}

export async function updateComplaint(id: number, data: Partial<Complaint>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint.write",
    id: 1,
    params: [[id], data, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to update complaint');
    }
    return response;
  } catch (error: any) {
    console.error('Update complaint failed:', error);
    throw error;
  }
}

export async function deleteComplaint(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint.delete",
    id: 1,
    params: [[id], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to delete complaint');
    }
    return response;
  } catch (error: any) {
    console.error('Delete complaint failed:', error);
    throw error;
  }
}

export async function disableComplaint(id: number) {
  return updateComplaint(id, { active: false });
}

// Get complaint types for dropdown
export async function getComplaintTypes() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint_type.search_read",
    id: 1,
    params: [
      [["active", "=", true]], 
      0, 
      null, 
      null, 
      ["id", "name"], 
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch complaint types');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result;
  } catch (error: any) {
    console.error('Fetch complaint types failed:', error);
    throw error;
  }
}

// Get sources for dropdown
export async function getSources() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.source.search_read",
    id: 1,
    params: [
      [["active", "=", true]], 
      0, 
      null, 
      null, 
      ["id", "name"], 
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch sources');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result;
  } catch (error: any) {
    console.error('Fetch sources failed:', error);
    throw error;
  }
}