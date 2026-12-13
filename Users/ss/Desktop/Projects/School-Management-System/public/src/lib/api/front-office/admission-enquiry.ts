import { trytonApiCall } from "@/lib/utils";

// Types
export interface AdmissionEnquiry {
  id?: number;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  description?: string;
  note?: string;
  date?: string | { __class__: "date"; year: number; month: number; day: number };
  next_follow_up_date?: string | { __class__: "date"; year: number; month: number; day: number };
  last_follow_up_date?: string | { __class__: "date"; year: number; month: number; day: number };
  assigned_staff?: number | { id: number; first_name: string; last_name: string };
  reference?: number | { id: number; name: string };
  source?: number | { id: number; name: string };
  class_enquiry?: number | { id: number; name: string };
  number_of_child?: number;
  status?: "active" | "passive" | "dead" | "won" | "lost";
  active?: boolean;
  response?: string;
  created_by?: string;
  create_date?: string | Date;
}

export interface AdmissionEnquiryFollowUp {
  id?: number;
  enquiry: number;
  follow_up_date: string | { __class__: "date"; year: number; month: number; day: number };
  next_follow_up_date?: string | { __class__: "date"; year: number; month: number; day: number };
  response: string;
  note?: string;
  status_after_followup?: string;
  active?: boolean;
  followed_by?: string;
}

export async function listAdmissionEnquiries({
  offset = 0,
  limit = 10,
  filter = [["active", "=", true]],
} = {}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.admission_enquiry.search_read",
    id: 1,
    params: [
      filter,
      offset,
      limit,
      [["create_date", "DESC"]], 
      [
        "id",
        "name",
        "phone",
        "source.name",
        "class_enquiry.name",
        "date",
        "last_follow_up_date",
        "next_follow_up_date",
        "status",
        "active",
        "assigned_staff.first_name",
        "assigned_staff.last_name",
        "response",
        "created_by",
        "email",
        "address",
        "description",
        "note",
        "number_of_child",
        "reference.name",
        "create_date" 
      ],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    console.log("API Response:", response);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch enquiries');
    }
    return Array.isArray(response) ? response : [];
  } catch (error: any) {
    console.error('Fetch enquiries failed:', error);
    throw error;
  }
}

export async function getAdmissionEnquiryById(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.admission_enquiry.read",
    id: 1,
    params: [
      [id],
      [
        "name",
        "phone",
        "status",
        "class_enquiry.name",
        "source.name",
        "active",
        "email",
        "address",
        "description",
        "note",
        "number_of_child",
        "next_follow_up_date",
        "reference.name",
        "last_follow_up_date",
        "date",
        "assigned_staff.first_name",
        "assigned_staff.last_name",
        "response",
        "created_by",
        "create_date" 
      ],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch enquiry');
    }
    return Array.isArray(response) ? response[0] : response;
  } catch (error: any) {
    console.error('Fetch enquiry failed:', error);
    throw error;
  }
}

export async function createAdmissionEnquiry(data: Omit<AdmissionEnquiry, 'id'>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.admission_enquiry.create",
    id: 1,
    params: [[{ ...data, active: data.active ?? true }], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to create enquiry');
    }
    return response;
  } catch (error: any) {
    console.error('Create enquiry failed:', error);
    throw error;
  }
}

export async function updateAdmissionEnquiry(id: number, data: Partial<AdmissionEnquiry>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.admission_enquiry.write",
    id: 1,
    params: [[id], data, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to update enquiry');
    }
    return response;
  } catch (error: any) {
    console.error('Update enquiry failed:', error);
    throw error;
  }
}

export async function deleteAdmissionEnquiry(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.admission_enquiry.delete",
    id: 1,
    params: [[id], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to delete enquiry');
    }
    return response;
  } catch (error: any) {
    console.error('Delete enquiry failed:', error);
    throw error;
  }
}

export async function disableAdmissionEnquiry(id: number) {
  return updateAdmissionEnquiry(id, { active: false });
}

export async function createAdmissionEnquiryFollowUp(data: Omit<AdmissionEnquiryFollowUp, 'id'>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.admission_enquiry_followup.create",
    id: 201,
    params: [
      [{
        enquiry: data.enquiry,
        follow_up_date: data.follow_up_date,
        next_follow_up_date: data.next_follow_up_date || null,
        response: data.response,
        note: data.note || null,
        status_after_followup: data.status_after_followup || "active",
        active: data.active ?? true,
      }],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to create follow-up');
    }
    return response;
  } catch (error: any) {
    console.error('Create follow-up failed:', error);
    throw error;
  }
}

export async function getAdmissionEnquiryFollowUps(enquiryId: number, followUpIds?: number[]) {
  const domain = followUpIds && followUpIds.length > 0 
    ? [["id", "in", followUpIds]]
    : [["enquiry", "=", enquiryId]];

  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.admission_enquiry_followup.search_read",
    id: 203,
    params: [
      [["enquiry", "=", enquiryId],
      ["is_deleted", "=", false]],
      0,
      null,
      [["create_date", "DESC"]], 
      ["id", "enquiry", "response", "note", "follow_up_date", "followed_by", "create_date"],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (!Array.isArray(response)) {
      throw new Error("Invalid response format: Expected an array");
    }
    const validResponse: AdmissionEnquiryFollowUp[] = response.map((item: any) => ({
      id: item.id,
      enquiry: item.enquiry,
      response: item.response || "",
      note: item.note || "",
      follow_up_date: item.follow_up_date || null,
      followed_by: item.followed_by || undefined,
    }));
    return validResponse;
  } catch (error: any) {
    console.error("Fetch follow-ups failed:", error);
    throw new Error(error.message || "Failed to fetch follow-ups");
  }
}

export async function deleteAdmissionEnquiryFollowUp(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.admission_enquiry_followup.write",
    id: 205,
    params: [[id], { is_deleted: true }, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to delete follow-up');
    }
    return response;
  } catch (error: any) {
    console.error('Delete follow-up failed:', error);
    throw error;
  }
}