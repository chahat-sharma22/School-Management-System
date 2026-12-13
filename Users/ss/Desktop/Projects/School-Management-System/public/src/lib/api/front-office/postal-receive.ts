import { trytonApiCall } from "@/lib/utils";

// Types
export interface PostalReceive {
  id: number;
  reference_no: string;
  from_title: string;
  address: string;
  note: string;
  to_title: string;
  date: string;
  active: boolean;
  attachment_url?: string;
  attachment_filename?: string;
  attachment_key?: string;
  create_date?: string | Date; // Added to reflect Tryton's automatic field
}

export async function listPostalReceives({
  offset = 0,
  limit = 10,
}: {
  offset?: number;
  limit?: number;
} = {}) {
  const domain: any[] = [["active", "=", true]];

  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.postal_receive.search_read",
    id: 1,
    params: [
      domain,
      offset,
      limit,
      [["create_date", "DESC"]], // Changed to sort by create_date in descending order
      [
        "id",
        "reference_no",
        "from_title",
        "to_title",
        "date",
        "address",
        "note",
        "active",
        "attachment_url",
        "attachment_filename",
        "attachment_key",
        "create_date" // Added to fetch the create_date field
      ],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch postal receives');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    
    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.front_office.postal_receive.search_count",
      id: 2,
      params: [domain, {}],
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
    console.error('Fetch postal receives failed:', error);
    throw error;
  }
}

export async function getPostalReceiveById(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.postal_receive.search_read",
    id: 1,
    params: [
      [["id", "=", id]],
      0,
      1,
      [["create_date", "DESC"]], // Added to maintain consistency
      [
        "id",
        "reference_no",
        "from_title",
        "to_title",
        "date",
        "address",
        "note",
        "active",
        "attachment_url",
        "attachment_filename",
        "attachment_key",
        "create_date" // Added to fetch the create_date field
      ],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch postal receive');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    return result[0];
  } catch (error: any) {
    console.error('Fetch postal receive failed:', error);
    throw error;
  }
}

export async function createPostalReceive(data: {
  reference_no: string;
  from_title: string;
  address: string;
  note: string;
  to_title: string;
  date: string;
  document_upload?: string;
  document_upload_filename?: string;
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.postal_receive.create",
    id: 1,
    params: [
      [{ ...data, active: true }],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to create postal receive');
    }
    return response;
  } catch (error: any) {
    console.error('Create postal receive failed:', error);
    throw error;
  }
}

export async function updatePostalReceive(id: number, data: {
  reference_no?: string;
  from_title?: string;
  address?: string;
  note?: string;
  to_title?: string;
  date?: string;
  document_upload?: string;
  document_upload_filename?: string;
  active?: boolean;
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.postal_receive.write",
    id: 1,
    params: [
      [id],
      data,
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to update postal receive');
    }
    return response;
  } catch (error: any) {
    console.error('Update postal receive failed:', error);
    throw error;
  }
}

export async function deletePostalReceive(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.postal_receive.delete",
    id: 1,
    params: [
      [id],
      {}
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to delete postal receive');
    }
    return response;
  } catch (error: any) {
    console.error('Delete postal receive failed:', error);
    throw error;
  }
}

export async function disablePostalReceive(id: number) {
  return updatePostalReceive(id, { active: false });
}