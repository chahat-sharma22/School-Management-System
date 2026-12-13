import { trytonApiCall } from "@/lib/utils";

// Types
export interface PhoneCallLog {
  id?: number;
  name?: string | null; // Optional and allows null
  phone: string;
  date: string;
  description?: string;
  next_follow_up_date?: string | null;
  call_duration?: string;
  note?: string;
  call_type: string;
  active?: boolean;
  create_date?: string | Date; // Added to reflect Tryton's automatic field
}

export async function listPhoneCallLogs({
  offset = 0,
  limit = 10,
}: {
  offset?: number;
  limit?: number;
} = {}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.phone_call_log.search_read",
    id: 202,
    params: [
      [["active", "=", true]],
      offset,
      limit,
      [["create_date", "DESC"]], // Changed to sort by create_date in descending order
      [
        "id",
        "name",
        "phone",
        "call_type",
        "date",
        "next_follow_up_date",
        "description",
        "call_duration",
        "note",
        "active",
        "create_date" // Added to fetch the create_date field
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch phone call logs");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.front_office.phone_call_log.search_count",
      id: 206,
      params: [[["active", "=", true]], {}],
    };
    
    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn("Count method failed, using result length as fallback:", error);
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error("Fetch phone call logs failed:", error);
    throw error;
  }
}

export async function getPhoneCallLogById(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.phone_call_log.search_read",
    id: 202,
    params: [
      [["id", "=", id]],
      0,
      1,
      [["create_date", "DESC"]], // Added to maintain consistency
      [
        "id",
        "name",
        "phone",
        "call_type",
        "date",
        "next_follow_up_date",
        "description",
        "call_duration",
        "note",
        "active",
        "create_date" // Added to fetch the create_date field
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to fetch phone call log");
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result[0];
  } catch (error: any) {
    console.error("Fetch phone call log failed:", error);
    throw error;
  }
}

export async function createPhoneCallLog(data: Omit<PhoneCallLog, "id">) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.phone_call_log.create",
    id: 201,
    params: [[{ ...data, active: data.active ?? true }], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to create phone call log");
    }
    return response;
  } catch (error: any) {
    console.error("Create phone call log failed:", error);
    throw error;
  }
}

export async function updatePhoneCallLog(id: number, data: Partial<PhoneCallLog>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.phone_call_log.write",
    id: 203,
    params: [[id], data, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to update phone call log");
    }
    return response;
  } catch (error: any) {
    console.error("Update phone call log failed:", error);
    throw error;
  }
}

export async function deletePhoneCallLog(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.phone_call_log.delete",
    id: 204,
    params: [[id], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || "Failed to delete phone call log");
    }
    return response;
  } catch (error: any) {
    console.error("Delete phone call log failed:", error);
    throw error;
  }
}

export async function disablePhoneCallLog(id: number) {
  return updatePhoneCallLog(id, { active: false });
}